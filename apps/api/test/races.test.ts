/**
 * Simultaneous requests against a real PostgreSQL server, because the in-memory
 * database of the other tests runs one query at a time and can't show a race.
 * `npm run test:races` runs it with the server from apps/api/.env, in its own
 * database `xon_races_test`, created and dropped here; `npm test` skips it.
 */
import { and, eq } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { seed } from '@xon/shared/reducer';
import { selectBrandFinance, selectPlayerFinance } from '@xon/shared/selectors';
import type { AppState } from '@xon/shared/types';

import { connect, MIGRATIONS_DIR } from '../src/db/client';
import { dailyCompletions } from '../src/db/schema';
import { readState, writeState } from '../src/db/state';
import { totpCode } from '../src/login/crypto';
import { DEMO_TOTP_SECRET } from '../src/login/credentials';
import { createDemoLogins, DEMO_BRAND_EMAIL, DEMO_PASSWORD } from '../src/login/demo';
import { buildServer } from '../src/server';
import { newQuestBody } from './helpers';

const DB_NAME = 'xon_races_test';
const times = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

describe.skipIf(!process.env.RACES)('simultaneous requests', () => {
  let conn: ReturnType<typeof connect>;
  let app: Awaited<ReturnType<typeof buildServer>>;
  let adminUrl: string;

  const asAdmin = async (statement: string) => {
    const client = new pg.Client({ connectionString: adminUrl });
    await client.connect();
    try {
      await client.query(statement);
    } finally {
      await client.end();
    }
  };

  beforeAll(async () => {
    const { loadConfig } = await import('../src/config');
    const url = new URL(loadConfig().DATABASE_URL);
    url.pathname = '/postgres';
    adminUrl = url.toString();
    await asAdmin(`DROP DATABASE IF EXISTS ${DB_NAME}`);
    await asAdmin(`CREATE DATABASE ${DB_NAME}`);
    url.pathname = `/${DB_NAME}`;
    conn = connect(url.toString());
    await migrate(conn.db, { migrationsFolder: MIGRATIONS_DIR });
    app = await buildServer({ db: conn.db, dev: true });
    // A cold server handles its first requests one by one, which would hide a race in the first test
    await reset();
    for (let i = 0; i < 3; i++) await tally(times(10, () => post('player:w1', '/me/withdrawals', { amount: 1, bank: '-' })));
  });
  afterAll(async () => {
    await app?.close();
    await conn?.close();
    if (adminUrl) await asAdmin(`DROP DATABASE IF EXISTS ${DB_NAME}`);
  });

  const auth = seed().auth;
  const state = async (): Promise<AppState> => ({ auth, ...(await readState(conn.db)) });
  const reset = async () => {
    const { auth: _auth, ...data } = seed();
    await writeState(conn.db, data);
  };
  beforeEach(reset);

  /** `actor` '-' = not signed in */
  const post = (actor: string, url: string, payload?: object) => app.inject({ method: 'POST', url: `/v1${url}`, headers: actor === '-' ? {} : { 'x-dev-actor': actor }, payload });
  /** How many of these came back with each status code. */
  const tally = async (requests: ReturnType<typeof post>[]) => {
    const out: Record<number, number> = {};
    for (const r of await Promise.all(requests)) out[r.statusCode] = (out[r.statusCode] ?? 0) + 1;
    return out;
  };

  it('a balance is only withdrawn once', async () => {
    // Balance 1.550.000: only one of these fits
    expect(await tally(times(8, () => post('player:w1', '/me/withdrawals', { amount: 1_000_000, bank: 'BCA •••• 4521' })))).toEqual({ 201: 1, 409: 7 });
    expect(selectPlayerFinance(await state(), 'w1').balance).toBe(550_000);
  });

  it('a reward is only paid once', async () => {
    const { xp } = (await state()).players.w2;
    expect(await tally(times(8, () => post('brand:b1', '/participations/p6/approve', { rating: 4 })))).toEqual({ 204: 1, 409: 7 });
    const after = await state();
    expect(after.players.w2.xp).toBe(xp + after.quests.find((q) => q.id === 'q1')!.xp);
    expect(after.notifs.filter((n) => n.to === 'w2' && n.icon === 'money')).toHaveLength(1);
  });

  it('a brand can only publish what its balance covers', async () => {
    // Balance 9.151.000; each costs 4.200.000 with the fee
    const body = { ...newQuestBody(), reward: 200_000 };
    expect(await tally(times(6, () => post('brand:b1', '/quests', body)))).toEqual({ 201: 2, 409: 4 });
    expect(selectBrandFinance(await state(), 'b1').balance).toBe(751_000);
  });

  it('the last slot goes to one player', async () => {
    const s = await state();
    const { slots } = s.quests.find((q) => q.id === 'q17')!;
    s.quests.find((q) => q.id === 'q17')!.baseFilled = slots - 1;
    await writeState(conn.db, s);
    const players = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'];
    expect(await tally(players.map((p) => post(`player:${p}`, '/quests/q17/take')))).toEqual({ 201: 1, 409: 7 });
  });

  it('one player takes a quest once, and one mission tick', async () => {
    expect(await tally(times(8, () => post('player:w1', '/quests/q17/take')))).toEqual({ 201: 1, 409: 7 });
    const ticks = await conn.db
      .select()
      .from(dailyCompletions)
      .where(and(eq(dailyCompletions.playerId, 'w1'), eq(dailyCompletions.dailyId, 'd-take')));
    expect(ticks).toHaveLength(1);
  });

  it('escrow is only refunded once, even with an admin takedown at the same moment', async () => {
    const before = selectBrandFinance(await state(), 'b1').balance;
    const requests = times(6, (i) => (i % 2 ? post('brand:b1', '/quests/q1/close') : post('admin', '/admin/quests/q1/takedown', { note: 'x' })));
    expect(await tally(requests)).toEqual({ 204: 1, 409: 5 });
    // q1: 8 slots of 150.000, 6 in use
    const s = await state();
    const used = s.participations.filter((p) => p.questId === 'q1').length;
    expect(selectBrandFinance(s, 'b1').balance).toBe(before + (8 - used) * 150_000);
  });

  it('a one-time code logs in or registers once, and guesses are counted', async () => {
    const ask = async (phone: string) => {
      const { otpId, devCode } = (await post('-', '/auth/otp', { phone })).json<{ otpId: string; devCode: string }>();
      return { otpId, code: devCode };
    };
    const login = await ask('081234567890');
    const results = await Promise.all(times(8, () => post('-', '/auth/player/login', login)));
    expect(results.filter((r) => r.statusCode === 200)).toHaveLength(1);

    const body = { ...(await ask('081299990000')), name: 'Rani' };
    expect(await tally(times(5, () => post('-', '/auth/player/register', body)))).toEqual({ 201: 1, 409: 4 });

    const last = await ask('081277776666');
    const guess = { ...last, code: last.code === '111111' ? '222222' : '111111' };
    const guesses = await Promise.all(times(12, () => post('-', '/auth/player/login', guess)));
    expect(guesses.filter((r) => r.json<{ error: { code: string } }>().error.code === 'wrong_code')).toHaveLength(5);
  });

  it('an authenticator code logs in once', async () => {
    await createDemoLogins(conn.db);
    const login = { email: DEMO_BRAND_EMAIL, password: DEMO_PASSWORD, code: totpCode(DEMO_TOTP_SECRET) };
    expect(await tally(times(6, () => post('-', '/auth/brand/login', login)))).toEqual({ 200: 1, 409: 5 });
  });

  it('a mix of everything neither deadlocks nor fails', async () => {
    const mix = times(10, (i) => [
      post('player:w1', '/quests/q17/take'),
      post('player:w1', '/participations/p1/objectives/2/toggle'),
      post('player:w1', '/me/withdrawals', { amount: 50_000 + i, bank: 'BCA •••• 4521' }),
      post('brand:b1', '/participations/p6/approve', { rating: 5 }),
      post('brand:b1', '/participations/p14/reject', { reason: 'Buram' }),
      post('brand:b1', '/quests/q17/invites', { playerId: 'w1' }),
      post('brand:b1', '/quests/q1/close'),
      post('brand:b1', '/brand/topups', { amount: 100_000, method: 'QRIS' }),
      post('admin', '/admin/disputes/d1/resolve', { winner: 'player', note: 'x' }),
      post('admin', '/admin/fraud-flags/f3/action', { action: 'aman' }),
      post('brand:b1', '/notifications/read-all'),
    ]).flat();
    const codes = await tally(mix);
    expect(Object.keys(codes).filter((c) => Number(c) >= 500)).toEqual([]);
  });
});
