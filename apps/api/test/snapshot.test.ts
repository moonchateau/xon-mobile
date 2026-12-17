/**
 * GET /v1/state. Two things must hold for every account: the app's selectors give
 * the same answers on the snapshot as on all data, and the snapshot holds nothing
 * private of anybody else.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { packageById } from '@xon/shared/mock';
import { seed } from '@xon/shared/reducer';
import { selectBrandFinance, selectBrandSubmissions, selectPlayerFinance, selectQuestHelpers, selectUnread } from '@xon/shared/selectors';
import type { AppState, Role, Snapshot } from '@xon/shared/types';

import { writeState } from '../src/db/state';
import { buildServer } from '../src/server';
import { createTestDb, normalise } from './helpers';

/** Every secret contains this, so finding it in an answer names the leak. */
const SECRET = 'RAHASIA';

/** The demo data, with a recognisable secret in every field that isn't for everyone. */
function withSecrets() {
  const s = seed();
  for (const p of Object.values(s.players)) {
    p.phone = `${SECRET}-hp-${p.id}`;
    p.device = `${SECRET}-device-${p.id}`;
    p.flagged = true;
    p.kyc = { ...p.kyc, nik: `${SECRET}-nik-${p.id}`, dob: '1999-01-01', name: `${SECRET}-ktp-${p.id}`, bank: { type: 'bank', label: 'BCA', number: `${SECRET}-rek-${p.id}`, name: p.name } };
    p.wallets = [{ id: 'x', label: 'BCA', sub: `${SECRET}-dompet-${p.id}`, name: p.name, em: '🏦' }];
    p.referral = { code: `${SECRET}-ref-${p.id}`, invited: 0, qualified: 0, xpEarned: 0 };
  }
  for (const b of Object.values(s.brands)) {
    b.email = `${SECRET}-email-${b.id}`;
    b.phone = `${SECRET}-hp-${b.id}`;
    b.address = `${SECRET}-alamat-${b.id}`;
    b.similarTo = `${SECRET}-mirip-${b.id}`;
    b.kyb = { ...b.kyb, note: `${SECRET}-kyb-${b.id}`, pic: { name: `${SECRET}-pic-${b.id}`, kyc: true } };
  }
  const brandOf = Object.fromEntries(s.quests.map((q) => [q.id, q.brandId]));
  for (const q of s.quests) q.adminNote = `${SECRET}-catatan-${q.brandId}`;
  for (const p of s.participations) p.rejectReason = `${SECRET}-kerja-${p.playerId}-${brandOf[p.questId]}`;
  for (const w of s.withdrawals) w.suspicious = `${SECRET}-curiga`;
  for (const n of s.notifs) n.body = `${SECRET}-notif-${n.to}`;
  for (const t of s.brandTx) t.label = `${SECRET}-tx-${t.brandId}`;
  s.invites.push({ id: 'iv1', questId: 'q5', playerId: 'w1', brandId: brandOf.q5, status: 'terkirim', date: new Date().toISOString() });
  return { state: s, brandOf };
}

describe('GET /v1/state', () => {
  let t: Awaited<ReturnType<typeof createTestDb>>;
  let app: Awaited<ReturnType<typeof buildServer>>;
  const { state: full, brandOf } = withSecrets();
  const players = Object.keys(full.players);
  const brands = Object.keys(full.brands);

  beforeAll(async () => {
    t = await createTestDb();
    const { auth: _auth, ...data } = full;
    await writeState(t.db, data);
    app = await buildServer({ db: t.db, dev: true });
  });
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  const fetchAs = async (role: 'player' | 'brand', id: string) => {
    const res = await app.inject({ method: 'GET', url: '/v1/state', headers: { 'x-dev-actor': `${role}:${id}` } });
    expect(res.statusCode, res.body).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    return { body: res.body, snapshot: res.json<Snapshot>() };
  };
  const seenBy = (role: Role, id: string, data: Snapshot): AppState => ({
    ...data,
    auth: { loggedIn: true, onboarded: true, role, playerId: role === 'player' ? id : '', brandId: role === 'brand' ? id : '' },
  });
  const secretsIn = (body: string) => [...new Set(body.match(new RegExp(`${SECRET}[\\w•-]*`, 'g')) ?? [])];

  it.each(players)('player %s: selectors agree with all data', async (id) => {
    const got = seenBy('player', id, (await fetchAs('player', id)).snapshot);
    const all = seenBy('player', id, full);

    // The quests in there lack the admin's note; the rest of them is compared below
    const finance = (s: AppState) => normalise({ ...selectPlayerFinance(s), pendingList: selectPlayerFinance(s).pendingList.map(({ p, q }) => `${p.id} ${q?.id}`).sort() });
    expect(finance(got)).toEqual(finance(all));
    expect(selectUnread(got, 'player')).toBe(selectUnread(all, 'player'));

    const a = selectQuestHelpers(got);
    const b = selectQuestHelpers(all);
    expect(a.takenToday).toBe(b.takenToday);
    const live = full.quests.filter((q) => q.status === 'aktif' && !full.brands[q.brandId].blocked).map((q) => q.id);
    const mine = full.participations.filter((p) => p.playerId === id).map((p) => p.questId);
    const invited = full.invites.filter((i) => i.playerId === id).map((i) => i.questId);
    expect(got.quests.map((q) => q.id).sort()).toEqual([...new Set([...live, ...mine, ...invited])].sort());
    for (const q of got.quests) {
      expect(a.filled(q), q.id).toBe(b.filled(q));
      expect(a.canTake(q), q.id).toEqual(b.canTake(q));
      expect(a.brandOf(q).name).toBe(b.brandOf(q).name);
      for (const p of a.participantsOf(q.id)) expect(a.playerOf(p.playerId), `${q.id} ${p.playerId}`).toBeDefined();
    }
    // Own work arrives complete
    const own = (s: AppState) => normalise(s.participations.filter((p) => p.playerId === id));
    expect(own(got)).toEqual(own(all));
  });

  it.each(brands)('brand %s: selectors agree with all data', async (id) => {
    const got = seenBy('brand', id, (await fetchAs('brand', id)).snapshot);
    const all = seenBy('brand', id, full);
    expect(normalise(selectBrandFinance(got))).toEqual(normalise(selectBrandFinance(all)));
    expect(normalise(selectBrandSubmissions(got))).toEqual(normalise(selectBrandSubmissions(all)));
    expect(selectUnread(got, 'brand')).toBe(selectUnread(all, 'brand'));
    expect(got.quests.map((q) => q.id).sort()).toEqual(all.quests.filter((q) => q.brandId === id).map((q) => q.id).sort());

    const finished = (s: AppState, player: string) => s.participations.filter((p) => p.playerId === player && p.status === 'selesai').length;
    for (const p of Object.values(got.players)) expect(finished(got, p.id), p.id).toBe(finished(all, p.id));
    for (const p of selectBrandSubmissions(got)) expect(got.players[p.playerId]).toBeDefined();

    // "Cari Player" comes with the package
    const findable = Object.values(full.players).filter((p) => !p.blocked && p.kyc.status === 'lolos');
    if (packageById(full.brands[id].package).invite) for (const p of findable) expect(got.players[p.id]).toBeDefined();
    else expect(Object.keys(got.players).every((p) => selectBrandSubmissions(all).some((x) => x.playerId === p))).toBe(true);
  });

  it.each(players)('player %s sees nothing private of others', async (id) => {
    const { body, snapshot } = await fetchAs('player', id);
    for (const s of secretsIn(body)) expect(s, `leaked to player ${id}`).toMatch(new RegExp(`-(hp|nik|ktp|rek|dompet|ref|notif)-${id}$|-kerja-${id}-`));
    expect(Object.keys(snapshot.players[id])).not.toContain('flagged');
    for (const p of Object.values(snapshot.players)) {
      if (p.id === id) continue;
      expect(p).toMatchObject({ city: '', xp: 0, kyc: { status: 'belum' } });
      expect(p.name).toMatch(/^\S+( \S\.)?$/); // no full surnames
    }
    expect([snapshot.adminLog, snapshot.fraudFlags, snapshot.reports, snapshot.brandTx]).toEqual([[], [], [], []]);
  });

  it.each(brands)('brand %s sees nothing private of others', async (id) => {
    const { body, snapshot } = await fetchAs('brand', id);
    for (const s of secretsIn(body)) expect(s, `leaked to brand ${id}`).toMatch(new RegExp(`-(hp|email|alamat|kyb|pic|notif|tx|catatan)-${id}$|-kerja-\\w+-${id}$`));
    expect(Object.keys(snapshot.brands)).toEqual([id]);
    for (const p of Object.values(snapshot.players)) expect(Object.keys(p.kyc)).toEqual(['status']);
    expect([snapshot.adminLog, snapshot.fraudFlags, snapshot.reports, snapshot.withdrawals]).toEqual([[], [], [], []]);
    expect(snapshot.targets).toEqual({});
    for (const p of snapshot.participations) expect(p.questId === '' || brandOf[p.questId] === id).toBe(true);
  });

  it('lists come newest first', async () => {
    const { snapshot } = await fetchAs('brand', 'b1');
    for (const dates of [snapshot.quests.map((q) => q.createdAt), snapshot.brandTx.map((x) => x.date), snapshot.notifs.map((n) => n.date)]) {
      expect(dates.length).toBeGreaterThan(1);
      expect(dates).toEqual([...dates].sort().reverse());
    }
  });

  it('needs a player or brand; all data is only for a development admin', async () => {
    const get = (url: string, actor?: string) => app.inject({ method: 'GET', url: `/v1${url}`, headers: actor ? { 'x-dev-actor': actor } : {} });
    expect((await get('/state')).statusCode).toBe(401);
    expect((await get('/state', 'admin')).statusCode).toBe(403);
    expect((await get('/state', 'player:nope')).statusCode).toBe(404);
    expect((await get('/dev/state', 'player:w1')).statusCode).toBe(403);
    expect((await get('/dev/state')).statusCode).toBe(401);
    const all = await get('/dev/state', 'admin');
    expect(Object.keys(all.json<Snapshot>().players).sort()).toEqual([...players].sort());

    const live = await buildServer({ db: t.db });
    expect((await live.inject({ method: 'GET', url: '/v1/dev/state', headers: { 'x-dev-actor': 'admin' } })).statusCode).toBe(404);
    expect((await live.inject({ method: 'GET', url: '/v1/state', headers: { 'x-dev-actor': 'player:w1' } })).statusCode).toBe(401);
    expect((await live.inject({ method: 'GET', url: '/health' })).json()).toEqual({ ok: true, db: 'up' });
    await live.close();
  });
});
