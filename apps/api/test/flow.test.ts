/**
 * Every endpoint, called over HTTP the way the app will, next to the same action
 * in the app's reducer. After each call the database must equal the app's state,
 * which checks what each route sends to the engine (ids, defaults, dates).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { Action } from '@xon/shared/actions';
import { simulateAutoChecks } from '@xon/shared/autoCheck';
import { reducer, seed } from '@xon/shared/reducer';
import type { AppState, Quest } from '@xon/shared/types';

import { readState, writeState } from '../src/db/state';
import { DEV_2FA_CODE } from '../src/login/credentials';
import { newTotpSecret } from '../src/login/crypto';
import { LOAD } from '../src/rules/load';
import { buildServer } from '../src/server';
import { comparable, createTestDb, newQuestBody, proofBody } from './helpers';

type Method = 'POST' | 'PUT' | 'PATCH' | 'DELETE';

describe('every endpoint does what the app does', () => {
  let t: Awaited<ReturnType<typeof createTestDb>>;
  let app: Awaited<ReturnType<typeof buildServer>>;
  let state: AppState;
  let checkDailies = true;
  const covered = new Set<string>();
  const now = () => new Date().toISOString();

  beforeAll(async () => {
    t = await createTestDb();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-13T03:30:00.000Z') });
    state = seed();
    const { auth: _auth, ...data } = state;
    await writeState(t.db, data);
    app = await buildServer({ db: t.db, dev: true });
  });
  afterAll(async () => {
    vi.useRealTimers();
    await app.close();
    await t.close();
  });

  /** Call the API, apply the same action to the app state, compare. Returns the response body. */
  async function call<R = undefined>(actor: string | null, method: Method, url: string, body: object | undefined, action: Action | ((res: R) => Action)): Promise<R> {
    const res = await app.inject({ method, url: `/v1${url}`, headers: actor ? { 'x-dev-actor': actor } : {}, payload: body });
    expect(res.statusCode, `${method} ${url}: ${res.body}`).toBeLessThan(300);
    const json = (res.body ? res.json() : undefined) as R;

    const a = typeof action === 'function' ? action(json) : action;
    covered.add(a.type);
    state = { ...reducer(state, a), auth: state.auth }; // stay on the demo account, whose missions are compared
    const { auth: _auth, ...expected } = state;
    const actual = await readState(t.db);
    if (!checkDailies) actual.dailies = expected.dailies;
    expect(comparable(actual), `after ${method} ${url}`).toEqual(comparable(expected));
    return json;
  }
  const questFrom = (body: ReturnType<typeof newQuestBody>, id: string, brandId: string): Quest => ({ ...body, id, brandId, xp: 5, baseFilled: 0, funded: false, createdAt: now() });

  it('publish → take → proof → approve → rate', async () => {
    const body = newQuestBody();
    const { questId } = await call<{ questId: string }>('brand:b1', 'POST', '/quests', body, (r) => ({ type: 'SAVE_QUEST', quest: questFrom(body, r.questId, 'b1') }));
    const { pid } = await call<{ pid: string }>('player:w1', 'POST', `/quests/${questId}/take`, undefined, (r) => ({ type: 'TAKE_QUEST', questId, playerId: 'w1', pid: r.pid }));
    for (let index = 0; index < body.objectives.length; index++)
      await call('player:w1', 'POST', `/participations/${pid}/objectives/${index}/toggle`, undefined, { type: 'TOGGLE_OBJECTIVE', pid, index });
    const proof = proofBody();
    await call<object>('player:w1', 'POST', `/participations/${pid}/proof`, proof, (r) => {
      expect(r).toEqual(simulateAutoChecks(body.proof));
      return { type: 'SUBMIT_PROOF', pid, proof: { ...proof, ts: now() }, ...simulateAutoChecks(body.proof) };
    });
    // w1's 30th perfect rating: the streak bonus kicks in
    await call('brand:b1', 'POST', `/participations/${pid}/approve`, { rating: 5, comment: 'Mantap!' }, { type: 'APPROVE_WORK', pid, rating: 5, comment: 'Mantap!' });
    expect(state.participations.find((p) => p.id === pid)?.xpEarned).toBe(7);
    await call('player:w1', 'POST', `/participations/${pid}/brand-rating`, { rating: 2, comment: 'Lambat' }, { type: 'RATE_BRAND', pid, rating: 2, comment: 'Lambat' });
  });

  it('reject → dispute → admin decides', async () => {
    await call('brand:b1', 'POST', '/participations/p6/reject', { reason: 'Foto buram' }, { type: 'REJECT_WORK', pid: 'p6', reason: 'Foto buram' });
    const reason = 'Fotonya jelas, mohon dicek.';
    const { disputeId } = await call<{ disputeId: string }>('player:w2', 'POST', '/participations/p6/dispute', { reason }, (r) => ({ type: 'OPEN_DISPUTE', pid: 'p6', reason, id: r.disputeId }));
    await call('admin', 'POST', `/admin/disputes/${disputeId}/resolve`, { winner: 'player', note: 'Valid' }, { type: 'RESOLVE_DISPUTE', disputeId, winner: 'player', note: 'Valid' });
    await call('admin', 'POST', '/admin/disputes/d1/resolve', { winner: 'brand', note: 'GPS jauh' }, { type: 'RESOLVE_DISPUTE', disputeId: 'd1', winner: 'brand', note: 'GPS jauh' });
  });

  it('player account', async () => {
    await call('player:w1', 'DELETE', '/participations/p1', undefined, { type: 'CANCEL_PARTICIPATION', pid: 'p1' });
    const data = { city: 'Depok', interests: ['konten' as const] };
    await call('player:w1', 'PATCH', '/me/profile', data, { type: 'SET_PROFILE', playerId: 'w1', data });
    await call('player:w1', 'POST', '/me/push/toggle', { key: 'promo' }, { type: 'TOGGLE_PUSH', playerId: 'w1', key: 'promo' });
    const badge = state.players.w1.badges[0];
    await call('player:w1', 'PUT', '/me/title-badge', { badge }, { type: 'SET_TITLE_BADGE', playerId: 'w1', badge });
    const target = { name: 'Motor', emoji: '🛵', amount: 15_000_000, deadline: '2027-06-01T02:00:00.000Z', createdAt: '2026-12-13T03:30:00.000Z' };
    await call('player:w1', 'PUT', '/me/target', target, { type: 'SET_TARGET', playerId: 'w1', target });
    await call('player:w1', 'POST', '/me/withdrawals', { amount: 120_000, bank: 'BCA •••• 4521' }, { type: 'WITHDRAW', playerId: 'w1', amount: 120_000, bank: 'BCA •••• 4521' });
    await call('player:w1', 'POST', '/quests/q16/reports', { reason: 'Meminta bayar di muka' }, { type: 'REPORT_QUEST', questId: 'q16', playerId: 'w1', reason: 'Meminta bayar di muka', note: '' });
  });

  it('new player: register, rejected and passed KYC', async () => {
    const who = { name: 'Rani Kusuma', phone: '081299990000' };
    const otp = await app.inject({ method: 'POST', url: '/v1/auth/otp', payload: { phone: '+62 812-9999-0000' } });
    const { otpId, devCode } = otp.json<{ otpId: string; devCode: string }>();
    const body = { name: who.name, otpId, code: devCode };
    const { playerId } = await call<{ playerId: string }>(null, 'POST', '/auth/player/register', body, (r) => ({ type: 'REGISTER_PLAYER', id: r.playerId, ...who }));
    const young = { status: 'ditolak' as const, name: 'Rani Kusuma', dob: '2010-02-01', note: 'Usia 16 tahun.' };
    await call(`player:${playerId}`, 'PUT', '/me/kyc', young, { type: 'SET_KYC', playerId, kyc: young });
    const bank = { type: 'ewallet' as const, label: 'DANA', number: '•••• 7788', name: 'Rani K.' };
    const ok = { status: 'lolos' as const, name: 'Rani K.', nik: '3175••••••••0007', dob: '2000-05-14', liveness: 97, bank };
    await call(`player:${playerId}`, 'PUT', '/me/kyc', ok, { type: 'SET_KYC', playerId, kyc: { ...ok, verifiedAt: now() } });
  });

  it('new brand: KYB rejected, resubmitted, approved; first quest reviewed by an admin', async () => {
    const profile = { name: 'Roti Bakar Mas Joko', industry: 'UMKM · Makanan', city: 'Depok', email: 'joko@rotibakar.id', phone: '0812 1111 2222', color: '#7C3AED', bio: '' };
    const kyb = {
      docs: { nib: true, npwp: true, akta: true },
      pic: { name: 'Joko Susilo', kyc: true },
      agency: false,
      letterOfAuthority: false,
      ownership: { method: 'instagram', value: '@rotibakarmasjoko', verified: false },
    };
    const { brandId } = await call<{ brandId: string }>(null, 'POST', '/auth/brand/register', { ...profile, kyb, password: 'rahasia123', totp: { secret: newTotpSecret(), code: DEV_2FA_CODE } }, (r) => ({
      type: 'REGISTER_BRAND',
      brand: { ...profile, twoFA: true, id: r.brandId, kyb: { ...kyb, status: 'diproses', profileComplete: false, submittedAt: now() } },
    }));
    const me = `brand:${brandId}`;
    await call('admin', 'POST', `/admin/brands/${brandId}/kyb-decision`, { approve: false, note: 'NIB buram' }, { type: 'KYB_DECISION', brandId, approve: false, note: 'NIB buram' });
    await call(me, 'PATCH', '/brand', { kyb: { status: 'diproses' } }, { type: 'UPDATE_BRAND', brandId, data: { kyb: { status: 'diproses', note: '', submittedAt: now() } } });
    const ownership = { ...kyb.ownership, verified: true };
    await call(me, 'POST', '/brand/verifications', { ownership }, { type: 'UPDATE_BRAND', brandId, data: { kyb: { ownership } } });
    const site = { website: 'rotibakar.id', address: 'Jl. Margonda 1', kyb: { profileComplete: true } };
    await call(me, 'PATCH', '/brand', site, { type: 'UPDATE_BRAND', brandId, data: site });
    await call('admin', 'POST', `/admin/brands/${brandId}/kyb-decision`, { approve: true }, { type: 'KYB_DECISION', brandId, approve: true });
    await call(me, 'POST', '/brand/topups', { amount: 5_000_000, method: 'QRIS' }, { type: 'TOPUP', brandId, amount: 5_000_000, method: 'QRIS' });

    const draft = { ...newQuestBody(), status: 'draf' as const };
    const { questId } = await call<{ questId: string }>(me, 'POST', '/quests', draft, (r) => ({ type: 'SAVE_QUEST', quest: questFrom(draft, r.questId, brandId) }));
    const final = { ...draft, status: 'aktif' as const, reward: 40_000, slots: 5 };
    await call(me, 'PUT', `/quests/${questId}`, final, { type: 'SAVE_QUEST', quest: questFrom(final, questId, brandId) });
    expect(state.quests.find((q) => q.id === questId)?.status).toBe('ditinjau_admin');
    await call('admin', 'POST', `/admin/quests/${questId}/decision`, { approve: false, note: 'Tagar' }, { type: 'QUEST_DECISION', questId, approve: false, note: 'Tagar' });
    await call('admin', 'POST', '/admin/quests/q15/decision', { approve: true }, { type: 'QUEST_DECISION', questId: 'q15', approve: true });
  });

  it('brand: packages, invites, closing and deleting', async () => {
    await call('brand:b1', 'POST', '/quests/q3/invites', { playerId: 'w4' }, { type: 'INVITE_PLAYER', questId: 'q3', playerId: 'w4' });
    await call<{ pid: string }>('player:w4', 'POST', '/quests/q3/take', undefined, (r) => ({ type: 'TAKE_QUEST', questId: 'q3', playerId: 'w4', pid: r.pid }));
    expect(state.invites[0].status).toBe('diterima');
    await call('brand:b1', 'PUT', '/brand/package', { package: 'pro' }, { type: 'SET_PACKAGE', brandId: 'b1', package: 'pro' });
    await call('brand:b1', 'POST', '/quests/q1/close', undefined, { type: 'CLOSE_QUEST', questId: 'q1' });
    await call('brand:b1', 'DELETE', '/quests/q13', undefined, { type: 'DELETE_QUEST', questId: 'q13' });
  });

  it('admin: moderation, identity and fraud', async () => {
    await call('admin', 'POST', '/admin/quests/q16/takedown', { note: 'Bayar di muka' }, { type: 'TAKEDOWN_QUEST', questId: 'q16', note: 'Bayar di muka' });
    await call('player:w1', 'POST', '/quests/q18/reports', { reason: 'Lainnya', note: 'Aneh' }, { type: 'REPORT_QUEST', questId: 'q18', playerId: 'w1', reason: 'Lainnya', note: 'Aneh' });
    await call('admin', 'POST', '/admin/quests/q18/dismiss-reports', { note: 'Aman' }, { type: 'DISMISS_REPORTS', questId: 'q18', note: 'Aman' });
    await call('admin', 'POST', '/admin/brands/b8/kyb-decision', { approve: false, note: 'Tiruan', block: true }, { type: 'KYB_DECISION', brandId: 'b8', approve: false, note: 'Tiruan', block: true });
    await call('admin', 'POST', '/admin/players/w13/kyc-decision', { approve: false, note: 'Di bawah umur' }, { type: 'KYC_DECISION', playerId: 'w13', approve: false, note: 'Di bawah umur' });
    await call('admin', 'POST', '/admin/fraud-flags/f1/action', { action: 'blokir', note: 'Mock GPS' }, { type: 'FRAUD_ACTION', flagId: 'f1', action: 'blokir', note: 'Mock GPS' });
    await call('admin', 'POST', '/admin/fraud-flags/f5/appeal-decision', { accept: true, note: 'Video valid' }, { type: 'APPEAL_DECISION', flagId: 'f5', accept: true, note: 'Video valid' });
  });

  it('inbox, and auto-approve after 48 hours', async () => {
    const { id } = state.notifs.find((n) => n.to === 'w1' && !n.read && /^n\d$/.test(n.id))!; // a seeded one: new ones get other ids on the server
    await call('player:w1', 'POST', `/notifications/${id}/read`, undefined, { type: 'READ_NOTIF', id });
    await call('brand:b1', 'POST', '/notifications/read-all', undefined, { type: 'READ_NOTIFS', role: 'brand', to: 'b1' });
    vi.setSystemTime(Date.now() + 48 * 3_600_000);
    checkDailies = false; // a new day: the server's missions start over
    await call(null, 'POST', '/dev/auto-approve', undefined, { type: 'AUTO_APPROVE_DUE' });
    expect(state.participations.filter((p) => p.autoApproved).map((p) => p.id)).toContain('p2');
    // p7 failed the duplicate-photo check, so it keeps waiting for the brand
    expect(state.participations.find((p) => p.id === 'p7')?.status).toBe('ditinjau');
  });

  it('left no action untested', () => {
    expect([...covered].sort()).toEqual(Object.keys(LOAD).sort());
  });
});
