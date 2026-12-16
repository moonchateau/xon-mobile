/**
 * Requests the app's screens don't let you make. Each must be refused with the
 * right code and leave the database exactly as it was.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { RULES } from '@xon/shared/mock';
import { seed } from '@xon/shared/reducer';

import { readState, writeState, type DataState } from '../src/db/state';
import { buildServer } from '../src/server';
import { createTestDb, newQuestBody, proofBody } from './helpers';

type Write = 'POST' | 'PUT' | 'PATCH' | 'DELETE';
const START = new Date('2026-12-13T03:30:00.000Z');

describe('refusals', () => {
  let t: Awaited<ReturnType<typeof createTestDb>>;
  let app: Awaited<ReturnType<typeof buildServer>>;
  beforeAll(async () => {
    t = await createTestDb();
    vi.useFakeTimers({ toFake: ['Date'], now: START });
    app = await buildServer({ db: t.db, dev: true });
  });
  afterAll(async () => {
    vi.useRealTimers();
    await app.close();
    await t.close();
  });

  /** Reset to the demo data, with changes. */
  const given = async (change: (s: DataState) => void = () => {}) => {
    const { auth: _auth, ...data } = seed();
    change(data);
    await writeState(t.db, data);
  };
  beforeEach(() => given());

  const send = (actor: string | null, method: 'GET' | Write, url: string, payload?: object) =>
    app.inject({ method, url: `/v1${url}`, headers: actor ? { 'x-dev-actor': actor } : {}, payload });

  async function refused(actor: string | null, method: Write, url: string, body: object | undefined, status: number, code: string, details?: object) {
    const before = await readState(t.db);
    const res = await send(actor, method, url, body);
    const { error } = res.json<{ error?: { code: string; details?: object } }>();
    expect({ status: res.statusCode, code: error?.code }, `${method} ${url}: ${res.body}`).toEqual({ status, code });
    if (details) expect(error?.details).toMatchObject(details);
    expect(await readState(t.db)).toEqual(before);
  }
  const quest = (s: DataState, id: string) => s.quests.find((q) => q.id === id)!;
  const work = (s: DataState, id: string) => s.participations.find((p) => p.id === id)!;

  it('asks who you are, and checks the role', async () => {
    await refused(null, 'POST', '/quests/q17/take', undefined, 401, 'unauthorized');
    await refused('player', 'POST', '/quests/q17/take', undefined, 401, 'unauthorized');
    await refused('brand:b1', 'POST', '/quests/q17/take', undefined, 403, 'forbidden');
    await refused('player:w1', 'POST', '/admin/quests/q16/takedown', { note: 'x' }, 403, 'forbidden');
    await refused('player:w1', 'POST', '/brand/topups', { amount: 1_000_000, method: 'QRIS' }, 403, 'forbidden');
    await refused('player:nobody', 'POST', '/quests/q17/take', undefined, 404, 'not_found');
  });

  it('ignores x-dev-actor and has no simulated endpoints outside development mode', async () => {
    const prod = await buildServer({ db: t.db });
    const headers = { 'x-dev-actor': 'admin' };
    const admin = await prod.inject({ method: 'POST', url: '/v1/admin/quests/q16/takedown', headers, payload: { note: 'x' } });
    expect(admin.statusCode).toBe(401);
    const simulated = [
      ['POST', '/brand/topups'],
      ['PUT', '/me/kyc'],
      ['POST', '/brand/verifications'],
      ['POST', '/participations/p1/proof'],
      ['POST', '/dev/auto-approve'],
    ] as const;
    for (const [method, url] of simulated) expect((await prod.inject({ method, url: `/v1${url}`, headers, payload: {} })).statusCode, url).toBe(404);
    await prod.close();
  });

  it("keeps other people's quests and work out of reach", async () => {
    await refused('player:w2', 'POST', '/participations/p1/objectives/2/toggle', undefined, 404, 'not_found');
    await refused('player:w2', 'DELETE', '/participations/p1', undefined, 404, 'not_found');
    await refused('brand:b2', 'POST', '/participations/p6/approve', { rating: 5 }, 404, 'not_found');
    await refused('brand:b2', 'POST', '/quests/q1/close', undefined, 404, 'not_found');
    await refused('brand:b2', 'PUT', '/quests/q13', newQuestBody(), 404, 'not_found');
    await refused('brand:b2', 'PUT', '/quests/q1', newQuestBody(), 404, 'not_found');
    await refused('player:w2', 'POST', '/notifications/n5/read', undefined, 404, 'not_found');
    // q13 is a draft of b1
    expect((await send('brand:b2', 'GET', '/quests/q13')).statusCode).toBe(404);
    expect((await send(null, 'GET', '/quests/q13')).statusCode).toBe(404);
    expect((await send('brand:b1', 'GET', '/quests/q13')).statusCode).toBe(200);
  });

  it('taking a quest', async () => {
    const no = (questId: string, player: string, reason: string) => refused(`player:${player}`, 'POST', `/quests/${questId}/take`, undefined, 409, 'cannot_take', { reason });
    await no('q11', 'w2', 'closed');
    await no('q1', 'w1', 'taken');
    await no('q17', 'w12', 'blocked');
    await no('q17', 'w11', 'kyc');
    await no('q14', 'w1', 'level');
    await given((s) => void (quest(s, 'q17').baseFilled = 15));
    await no('q17', 'w1', 'full');
    await given((s) => void (s.brands.b1.blocked = true));
    await no('q17', 'w1', 'closed');
    await given((s) => {
      const taken = new Set(s.participations.filter((p) => p.playerId === 'w1').map((p) => p.questId));
      const others = s.quests.filter((q) => !taken.has(q.id) && q.id !== 'q17').slice(0, RULES.dailyQuestLimit);
      s.participations.push(...others.map((q, i) => ({ ...work(s, 'p1'), id: `today${i}`, questId: q.id, takenAt: new Date().toISOString() })));
    });
    await no('q17', 'w1', 'limit');
  });

  it('working on a quest', async () => {
    await refused('player:w1', 'POST', '/participations/p1/proof', proofBody(), 409, 'objectives_open');
    await refused('player:w1', 'POST', '/participations/p1/objectives/99/toggle', undefined, 404, 'not_found');
    await refused('player:w2', 'POST', '/participations/p6/objectives/0/toggle', undefined, 409, 'wrong_status');
    await refused('player:w2', 'DELETE', '/participations/p6', undefined, 409, 'wrong_status');
    await refused('player:w2', 'POST', '/participations/p6/dispute', { reason: 'Belum ditolak kok.' }, 409, 'wrong_status');
    await refused('player:w2', 'POST', '/participations/p6/brand-rating', { rating: 5 }, 409, 'wrong_status');

    await given((s) => {
      work(s, 'p1').progress = work(s, 'p1').progress.map(() => true);
      quest(s, 'q1').proof = { photo: true, video: true, gps: true, text: true, link: true };
    });
    const empty = { photos: [], video: null, text: '', link: '', gps: { ok: false, distM: 900 } };
    await refused('player:w1', 'POST', '/participations/p1/proof', empty, 409, 'proof_incomplete', { missing: ['photo', 'video', 'gps', 'text', 'link'] });

    // An admin's decision against the player is final
    await given((s) => void (work(s, 'p11').final = true));
    await refused('player:w6', 'POST', '/participations/p11/dispute', { reason: 'Saya tidak setuju.' }, 409, 'wrong_status');
    await refused('player:w6', 'POST', '/participations/p11/proof', proofBody(), 409, 'wrong_status');
  });

  it('paying or rating twice', async () => {
    await refused('brand:b1', 'POST', '/participations/p8/approve', { rating: 5 }, 409, 'wrong_status');
    await refused('brand:b1', 'POST', '/participations/p9/reject', { reason: 'x' }, 409, 'wrong_status');
    await given((s) => void (work(s, 'p8').brandRating = { rating: 5, comment: '' }));
    await refused('player:w4', 'POST', '/participations/p8/brand-rating', { rating: 1 }, 409, 'already_rated');
  });

  it('withdrawing', async () => {
    const bca = 'BCA •••• 4521';
    const no = (amount: number, code: string, player = 'w1', bank = bca) => refused(`player:${player}`, 'POST', '/me/withdrawals', { amount, bank }, 409, code);
    await no(49_999, 'below_minimum');
    await no(1_550_001, 'insufficient_balance');
    await no(100_000, 'unknown_wallet', 'w1', 'BCA •••• 9999');
    await no(100_000, 'kyc_required', 'w11');
    await no(100_000, 'blocked', 'w12');
    await refused('player:w1', 'POST', '/me/withdrawals', { amount: -100_000, bank: bca }, 400, 'bad_request');
    await refused('player:w1', 'POST', '/me/withdrawals', { amount: 100_000.5, bank: bca }, 400, 'bad_request');
    await given((s) => {
      quest(s, 'q4').reward = 20_000_000;
      s.withdrawals.push({ id: 'wdx', playerId: 'w1', amount: RULES.dailyWithdrawLimit - 60_000, bank: bca, date: new Date().toISOString(), status: 'berhasil' });
    });
    await no(60_001, 'daily_limit');
  });

  it('publishing a quest', async () => {
    const no = (change: object, code: string, details?: object, brand = 'b1') => refused(`brand:${brand}`, 'POST', '/quests', { ...newQuestBody(), ...change }, 409, code, details);
    await no({}, 'kyb_required', undefined, 'b7');
    await no({}, 'insufficient_balance', { balance: 0, needed: 630_000 }, 'b2');
    await no({ reward: 24_999 }, 'reward_too_low');
    await no({ description: 'Silakan transfer dulu untuk aktivasi akun' }, 'moderation', { violations: ['Meminta bayar di muka'] });
    await no({ objectives: [], goal: '', endDate: '2026-12-01T00:00:00.000Z' }, 'incomplete', { fields: ['goal', 'objectives', 'endDate'] });
    await refused('brand:b1', 'PUT', '/quests/q1', newQuestBody(), 409, 'wrong_status'); // already live
    await given((s) => void (s.brands.b1.badBrand = true));
    await no({ reward: 49_999 }, 'reward_too_low', { minReward: 50_000 });
    await given((s) => void (s.brands.b1.package = 'starter'));
    const active = seed().quests.filter((q) => q.brandId === 'b1' && q.status === 'aktif').length;
    await no({}, 'quota_full', { activeCount: active, quota: 3 });
  });

  it("ignores fields a brand doesn't decide when publishing", async () => {
    const res = await send('brand:b1', 'POST', '/quests', { ...newQuestBody(), funded: true, xp: 9999, brandId: 'b2', baseFilled: -50 });
    expect(res.statusCode).toBe(201);
    const after = await readState(t.db);
    expect(quest(after, res.json<{ questId: string }>().questId)).toMatchObject({ brandId: 'b1', xp: 5, baseFilled: 0 });
    const paid = after.brandTx.filter((x) => x.brandId === 'b1' && x.label.includes(newQuestBody().title)).map((x) => x.amount);
    expect(paid.sort((a, b) => a - b)).toEqual([-600_000, -30_000]);
  });

  it("shows an admin's note only to the brand it's about", async () => {
    await send('admin', 'POST', '/admin/quests/q16/takedown', { note: 'Penipuan' });
    const note = async (actor: string | null) => (await send(actor, 'GET', '/quests/q16')).json<{ adminNote?: string }>().adminNote;
    expect([await note(null), await note('player:w1'), await note('brand:b1')]).toEqual([undefined, undefined, undefined]);
    expect([await note('brand:b6'), await note('admin')]).toEqual(['Penipuan', 'Penipuan']);
  });

  it('closing twice, which would refund twice', async () => {
    expect((await send('brand:b1', 'POST', '/quests/q1/close')).statusCode).toBe(204);
    await refused('brand:b1', 'POST', '/quests/q1/close', undefined, 409, 'wrong_status');
    await refused('admin', 'POST', '/admin/quests/q1/takedown', { note: 'x' }, 409, 'wrong_status');
    await refused('brand:b1', 'DELETE', '/quests/q1', undefined, 409, 'has_history');
    await refused('brand:b1', 'DELETE', '/quests/q2', undefined, 409, 'wrong_status');
  });

  it('brand account', async () => {
    await refused('brand:b1', 'POST', '/brand/topups', { amount: 99_999, method: 'QRIS' }, 409, 'below_minimum');
    await refused('brand:b1', 'PUT', '/brand/package', { package: 'bisnis' }, 409, 'same_package');
    await refused('brand:b2', 'PUT', '/brand/package', { package: 'bisnis' }, 409, 'insufficient_balance');
    await refused('brand:b1', 'PATCH', '/brand', { kyb: { status: 'diproses' } }, 409, 'wrong_status');
    await refused('brand:b7', 'PATCH', '/brand', { kyb: { status: 'lolos' } }, 400, 'bad_request');
    await refused('brand:b7', 'PATCH', '/brand', { kyb: { profileComplete: true }, website: 'x.id', address: ' ' }, 409, 'incomplete');
    // Reputation, package, … aren't the brand's to set
    const { b1 } = (await readState(t.db)).brands;
    const res = await send('brand:b1', 'PATCH', '/brand', { reputation: 100, package: 'pro', firstQuestApproved: true, bio: 'Baru' });
    expect(res.statusCode).toBe(204);
    expect((await readState(t.db)).brands.b1).toEqual({ ...b1, bio: 'Baru' });
  });

  it('inviting', async () => {
    const no = (questId: string, playerId: string, code: string, brand = 'b1') => refused(`brand:${brand}`, 'POST', `/quests/${questId}/invites`, { playerId }, 409, code);
    await no('q5', 'w4', 'package_required', 'b2');
    await no('q4', 'w4', 'wrong_status');
    await no('q17', 'w12', 'player_unavailable');
    await no('q1', 'w1', 'already_taken');
    expect((await send('brand:b1', 'POST', '/quests/q17/invites', { playerId: 'w4' })).statusCode).toBe(201);
    await no('q17', 'w4', 'already_invited');
  });

  it('player account', async () => {
    const kyc = { status: 'lolos', name: 'Dimas', nik: '3175', dob: '2000-01-01', liveness: 97, bank: { type: 'bank', label: 'BCA', number: '1', name: 'Dimas' } };
    await refused('player:w1', 'PUT', '/me/kyc', kyc, 409, 'already_verified');
    await refused('player:w11', 'PUT', '/me/kyc', { ...kyc, dob: '2010-01-01' }, 409, 'too_young');
    await refused('player:w1', 'PUT', '/me/title-badge', { badge: 'tidak-ada' }, 409, 'badge_locked');
    const { w1 } = (await readState(t.db)).players;
    expect((await send('player:w1', 'PATCH', '/me/profile', { xp: 99_999, reputation: 100, city: 'Bogor' })).statusCode).toBe(204);
    expect((await readState(t.db)).players.w1).toEqual({ ...w1, city: 'Bogor' });
  });

  it('admin decisions that were already made', async () => {
    const no = (url: string, body: object, code = 'wrong_status') => refused('admin', 'POST', `/admin${url}`, body, 409, code);
    await no('/brands/b1/kyb-decision', { approve: false });
    await no('/players/w1/kyc-decision', { approve: false });
    await no('/quests/q1/decision', { approve: false, note: 'x' });
    await no('/quests/q1/dismiss-reports', {}, 'no_open_reports');
    await no('/disputes/d0/resolve', { winner: 'brand', note: 'x' });
    await no('/fraud-flags/f4/action', { action: 'blokir' });
    await no('/fraud-flags/f1/appeal-decision', { accept: true }, 'no_appeal');
  });

  it('daily missions start over the next day', async () => {
    expect((await send('player:w1', 'POST', '/quests/q17/take')).statusCode).toBe(201);
    const done = async () => (await readState(t.db)).dailies.filter((d) => d.done).map((d) => d.id);
    expect(await done()).toEqual(['d-checkin', 'd-take']);
    vi.setSystemTime(START.getTime() + 24 * 3_600_000);
    expect(await done()).toEqual(['d-checkin']);
    vi.setSystemTime(START);
  });
});
