/**
 * The app's server client (@xon/shared/client) against the real server: every
 * method ends up in the local store the way the screens expect, and what goes
 * wrong comes back as a message to show.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { XonApi } from '@xon/shared/api';
import { ApiError, SIGNED_OUT, checkServer, createServerClient, serverState, type FetchLike, type Session } from '@xon/shared/client';
import { reducer, seed } from '@xon/shared/reducer';
import { selectAdminStats, selectBrandFinance, selectMe, selectPlayerFinance, selectQuestHelpers, selectUnread } from '@xon/shared/selectors';
import type { AppState } from '@xon/shared/types';

import { readState, writeState } from '../src/db/state';
import { DEV_2FA_CODE } from '../src/login/credentials';
import { createDemoLogins } from '../src/login/demo';
import { buildServer } from '../src/server';
import { createTestDb, newQuestBody, proofBody } from './helpers';

describe('server client', () => {
  let t: Awaited<ReturnType<typeof createTestDb>>;
  let app: Awaited<ReturnType<typeof buildServer>>;
  const used = new Set<string>();

  beforeAll(async () => {
    t = await createTestDb();
    app = await buildServer({ db: t.db, dev: true });
  });
  beforeEach(async () => {
    const { auth: _auth, ...data } = seed();
    await writeState(t.db, data);
    await createDemoLogins(t.db);
  });
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  /** One phone: its store, its client and the requests it made. */
  function phone(session: Session | null = null) {
    let state: AppState = serverState(SIGNED_OUT);
    const requests: string[] = [];
    const net = { down: false, before: async (_request: string) => {}, after: async (_request: string) => {} };
    const log = { session, expired: [] as string[], renders: 0 };
    const fetch: FetchLike = async (url, init) => {
      const path = url.replace('http://xon.test', '');
      const request = `${init.method} ${path}`;
      await net.before(request);
      if (net.down) throw new TypeError('Network request failed');
      requests.push(request);
      const res = await app.inject({ method: init.method as 'GET', url: path, headers: init.headers, payload: init.body });
      await net.after(request);
      return { status: res.statusCode, text: async () => res.body };
    };
    const client = createServerClient({
      url: 'http://xon.test',
      getState: () => state,
      dispatch: (a) => {
        state = reducer(state, a);
        log.renders++;
      },
      fetch,
      session,
      onSession: (s) => (log.session = s),
      onExpired: (m) => log.expired.push(m),
    });
    const api = new Proxy(client.api, {
      get: (target, key: keyof XonApi) => {
        used.add(key);
        return target[key];
      },
    });
    return { ...client, api, fetch, net, log, requests, get state() { return state; }, q: () => selectQuestHelpers(state) };
  }
  const reason = (p: Promise<unknown>) =>
    p.then(
      () => 'ok',
      (e: unknown) => (e instanceof ApiError ? e.code : Promise.reject(e as Error)),
    );
  const part = (s: AppState, pid: string) => s.participations.find((p) => p.id === pid)!;

  it('the demo flow on two phones: publish, take, proof, approve, rate', async () => {
    const brand = phone();
    const player = phone();
    expect(await brand.api.loginBrand({ email: 'ops@kopisenja.id', password: 'rahasia123', code: DEV_2FA_CODE })).toEqual({ brandId: 'b1', name: 'Kopi Senja' });
    expect(brand.state.auth).toEqual({ loggedIn: true, onboarded: true, role: 'brand', playerId: 'w1', brandId: 'b1' });
    expect(selectMe(phone().state).brand.name).toBe('—'); // nobody signed in: the accounts are there, but empty

    const { devCode, resendAfter } = await player.api.requestOtp({ phone: '081234567890' });
    expect(resendAfter).toBeGreaterThan(0);
    expect(await player.api.requestOtp({ phone: '081234567890' })).toMatchObject({ devCode }); // still the same code
    expect(player.requests.filter((r) => r === 'POST /v1/auth/otp')).toHaveLength(1);
    expect(await player.api.loginPlayer({ phone: '081234567890', code: devCode! })).toEqual({ playerId: 'w1', name: 'Dimas Pratama' });

    const before = selectBrandFinance(brand.state);
    const { questId } = await brand.api.saveQuest({ quest: { ...newQuestBody(), brandId: 'b1', xp: 5, baseFilled: 0, funded: false, createdAt: '' } });
    expect(brand.state.quests[0]).toMatchObject({ id: questId, status: 'aktif', funded: true });
    expect(selectBrandFinance(brand.state).balance).toBe(before.balance - 600_000 - 30_000);

    expect(player.q().quest(questId)).toBeUndefined();
    await player.sync();
    expect(player.q().canTake(player.q().quest(questId)!)).toEqual({ ok: true });
    const { pid } = await player.api.takeQuest({ questId, playerId: 'w1' });
    for (const index of [0, 1, 2]) await player.api.toggleObjective({ pid, index });
    const { checks } = await player.api.submitProof({ pid, proof: { ...proofBody(), photos: [{ ...proofBody().photos[0], uri: 'file:///hp/foto-1.jpg' }], ts: '' } });
    expect(checks.gps).toBe('lolos');
    expect(part(player.state, pid)).toMatchObject({ status: 'ditinjau', progress: [true, true, true] });

    await brand.sync();
    expect(part(brand.state, pid).proof?.photos[0].uri).toBeUndefined(); // a path on somebody's phone means nothing here
    await brand.api.approveWork({ pid, rating: 5, comment: 'Bagus' });
    expect(part(brand.state, pid).status).toBe('selesai');

    const balance = selectPlayerFinance(player.state).balance;
    const unread = selectUnread(player.state, 'player');
    await player.sync();
    expect(selectPlayerFinance(player.state).balance).toBe(balance + 30_000);
    expect(selectUnread(player.state, 'player')).toBeGreaterThan(unread);
    await player.api.readNotif({ id: player.state.notifs[0].id });
    expect(player.state.notifs[0].read).toBe(true);
    await player.api.readNotifs({ role: 'player', to: 'w1' });
    expect(selectUnread(player.state, 'player')).toBe(0);
    await player.api.rateBrand({ pid, rating: 4, comment: '' });
    expect(part(player.state, pid).brandRating?.rating).toBe(4);
  });

  it("the rest of the player's actions", async () => {
    const c = phone({ role: 'player', id: 'w1' });
    await c.sync();
    const me = () => c.state.players.w1;
    await c.api.setProfile({ playerId: 'w1', data: { city: 'Depok', interests: ['ulasan'] } });
    expect(me()).toMatchObject({ city: 'Depok', interests: ['ulasan'] });
    const push = me().push!.promo;
    await c.api.togglePush({ playerId: 'w1', key: 'promo' });
    expect(me().push!.promo).toBe(!push);
    const badge = me().badges.find((b) => b !== me().titleBadge)!;
    await c.api.setTitleBadge({ playerId: 'w1', badge });
    expect(me().titleBadge).toBe(badge);
    await c.api.setTarget({ playerId: 'w1', target: { name: 'Motor', emoji: '🛵', amount: 5_000_000, deadline: '2027-06-01T00:00:00.000Z', createdAt: new Date().toISOString() } });
    expect(c.state.targets.w1.name).toBe('Motor');
    const { balance } = selectPlayerFinance(c.state);
    await c.api.withdraw({ playerId: 'w1', amount: 50_000, bank: `${me().wallets![0].label} ${me().wallets![0].sub}` });
    expect(selectPlayerFinance(c.state).balance).toBe(balance - 50_000);

    const quest = c.state.quests.find((q) => c.q().canTake(q).ok)!;
    await c.api.reportQuest({ questId: quest.id, playerId: 'w1', reason: 'Lainnya', note: '' });
    const { pid } = await c.api.takeQuest({ questId: quest.id, playerId: 'w1' });
    expect(c.q().myParticipation(quest.id)?.id).toBe(pid);
    await c.api.cancelParticipation({ pid });
    expect(c.q().myParticipation(quest.id)).toBeUndefined();
  });

  it("the rest of the brand's actions, with the admin's decisions", async () => {
    const c = phone({ role: 'brand', id: 'b1' });
    const player = phone();
    await c.sync();
    const me = () => c.state.brands.b1;

    await c.api.topup({ brandId: 'b1', amount: 5_000_000, method: 'BCA' });
    await c.api.setPackage({ brandId: 'b1', package: 'pro' });
    expect(me().package).toBe('pro');
    await c.api.setPackage({ brandId: 'b1', package: 'bisnis' });
    await c.api.updateBrand({ brandId: 'b1', data: { website: 'kopisenja.id', address: 'Jl. Pulomas 1', kyb: { profileComplete: true, ownership: { method: 'domain', value: 'kopisenja.id', verified: true } }, twoFA: true } });
    expect(me()).toMatchObject({ website: 'kopisenja.id', twoFA: true, kyb: { profileComplete: true, ownership: { value: 'kopisenja.id', verified: true } } });

    const body = { ...newQuestBody(), brandId: 'b1', xp: 5, baseFilled: 0, funded: false, createdAt: '' };
    const { questId: draft } = await c.api.saveQuest({ quest: { ...body, status: 'draf' } });
    expect(await c.api.saveQuest({ quest: { ...c.q().quest(draft)!, title: 'Judul baru' } })).toEqual({ questId: draft });
    expect(c.q().quest(draft)?.title).toBe('Judul baru');
    await c.api.deleteQuest({ questId: draft });
    expect(c.q().quest(draft)).toBeUndefined();

    const { questId } = await c.api.saveQuest({ quest: body });
    // Register a new player, who gets invited and whose work is rejected
    const { devCode } = await player.api.requestOtp({ phone: '081399990000' });
    const { playerId } = await player.api.registerPlayer({ name: 'Ayu', phone: '081399990000', code: devCode! });
    await player.api.setKyc({ playerId, kyc: { status: 'lolos', name: 'Ayu Lestari', nik: '3175••••••••0007', dob: '2000-05-14', liveness: 97, bank: { type: 'bank', label: 'BCA', number: '•••• 1234', name: 'Ayu Lestari' } } });
    await c.sync();
    expect(c.state.players[playerId]).toMatchObject({ name: 'Ayu Lestari', kyc: { status: 'lolos' } });
    await c.api.invitePlayer({ questId, playerId });
    expect(c.state.invites.some((i) => i.playerId === playerId)).toBe(true);
    await player.sync();
    expect(player.q().invitedTo(questId)).toBeDefined();
    const { pid } = await player.api.takeQuest({ questId, playerId });
    for (const index of [0, 1, 2]) await player.api.toggleObjective({ pid, index });
    await player.api.submitProof({ pid, proof: { ...proofBody(), ts: '' } });
    await c.sync();
    await c.api.rejectWork({ pid, reason: 'Foto buram' });
    await player.sync();
    const { disputeId } = await player.api.openDispute({ pid, reason: 'Fotonya jelas, silakan cek lagi' });

    expect(selectAdminStats(await c.adminState()).openDisputes.map((d) => d.id)).toContain(disputeId);
    await c.admin.resolveDispute({ disputeId, winner: 'player', note: 'Foto jelas' });
    expect(part(c.state, pid)).toMatchObject({ status: 'selesai', adminApproved: true });
    await c.api.closeQuest({ questId });
    expect(c.q().quest(questId)?.status).toBe('selesai');

    const queues = selectAdminStats(await c.adminState());
    await c.admin.kybDecision({ brandId: queues.kybQueue[0].id, approve: true, note: 'ok' });
    await c.admin.kycDecision({ playerId: queues.kycQueue[0].id, approve: true, note: 'ok' });
    await c.admin.questDecision({ questId: queues.questQueue[0].id, approve: false, note: 'tidak' });
    await c.admin.dismissReports({ questId: queues.reportedQuests[0].id, note: 'aman' });
    await player.sync();
    const bad = player.state.quests.find((q) => q.status === 'aktif')!.id;
    await c.admin.takedownQuest({ questId: bad, note: 'penipuan' });
    expect((await readState(t.db)).quests.find((q) => q.id === bad)?.status).toBe('takedown');
    const flag = queues.openFlags.find((f) => !queues.appeals.includes(f))!;
    const size = (q: typeof queues) => [q.kybQueue, q.kycQueue, q.questQueue, q.reportedQuests, q.appeals].map((x) => x.length);
    await c.admin.fraudAction({ flagId: flag.id, action: 'aman', note: '' });
    await c.admin.appealDecision({ flagId: queues.appeals[0].id, accept: true, note: '' });
    await c.demo.runAutoApprove();
    expect(size(selectAdminStats(await c.adminState()))).toEqual(size(queues).map((n) => n - 1));
  });

  it('register a brand with its authenticator', async () => {
    const c = phone();
    const { secret, url } = await c.api.setupTwoFA({ email: 'halo@kopinusa.id' });
    expect(url).toContain(secret);
    expect(await reason(c.api.checkTwoFA({ secret, code: '123456' }))).toBe('wrong_code');
    await c.api.checkTwoFA({ secret, code: DEV_2FA_CODE });
    const brand = {
      name: 'Warung Kopi Nusa', industry: 'F&B', city: 'Jakarta Selatan', email: 'halo@kopinusa.id', phone: '0812 9988 7766', color: '#B45309', bio: '', twoFA: true,
      kyb: { status: 'diproses' as const, docs: { nib: true, npwp: true, akta: true }, pic: { name: 'Sari', kyc: true }, agency: false, letterOfAuthority: false, ownership: { method: 'domain', value: '', verified: false } },
    };
    const login = { password: 'rahasia123', totp: { secret, code: DEV_2FA_CODE } };
    const { brandId } = await c.api.registerBrand({ brand, login });
    expect(selectMe(c.state).brand).toMatchObject({ id: brandId, name: 'Warung Kopi Nusa', kyb: { status: 'diproses' } });
    await c.api.logout();
    expect([c.state.auth.loggedIn, c.log.session]).toEqual([false, null]);
    expect(await reason(phone().api.registerBrand({ brand, login }))).toBe('email_taken');
  });

  it('tells why something was refused, and leaves the store right', async () => {
    const c = phone({ role: 'player', id: 'w1' });
    await c.sync();
    const taken = c.state.participations.find((p) => p.playerId === 'w1' && c.q().quest(p.questId)?.status === 'aktif')!;
    const refused = await c.api.takeQuest({ questId: taken.questId, playerId: 'w1' }).catch((e: unknown) => e);
    expect(refused).toMatchObject({ code: 'cannot_take', message: 'Sudah diambil' });
    expect(await reason(c.api.withdraw({ playerId: 'w1', amount: 999_000_000, bank: 'BCA' }))).not.toBe('ok');
    expect(await reason(c.api.setProfile({ playerId: 'w1', data: { interests: ['salah' as never] } }))).toBe('bad_request');

    // A toggle the server refuses jumps back
    const closed = c.state.participations.find((p) => p.playerId === 'w1' && p.status === 'ditinjau')!;
    const was = [...closed.progress];
    expect(await reason(c.api.toggleObjective({ pid: closed.id, index: 0 }))).toBe('wrong_status');
    expect(part(c.state, closed.id).progress).toEqual(was);
  });

  it('login mistakes', async () => {
    const c = phone();
    expect(await reason(c.api.loginPlayer({ phone: '081234567890', code: '123456' }))).toBe('code_expired'); // none asked for
    const { devCode } = await c.api.requestOtp({ phone: '081377778888' });
    expect(await reason(c.api.loginPlayer({ phone: '081377778888', code: devCode === '111111' ? '222222' : '111111' }))).toBe('wrong_code');
    expect(await reason(c.api.loginPlayer({ phone: '081377778888', code: devCode! }))).toBe('not_registered');
    // The same code then registers
    await c.api.registerPlayer({ name: 'Bima', phone: '081377778888', code: devCode! });
    expect(selectMe(c.state).player.name).toBe('Bima');
    expect(await reason(c.api.loginBrand({ email: 'ops@kopisenja.id', password: 'salah-salah', code: DEV_2FA_CODE }))).toBe('wrong_credentials');
    expect(c.state.auth.role).toBe('player'); // still logged in
  });

  it('without a connection: says so, keeps the data, undoes toggles, catches up later', async () => {
    const c = phone({ role: 'player', id: 'w1' });
    await c.sync();
    const promo = c.state.players.w1.push!.promo;
    c.net.down = true;
    expect(await reason(c.sync())).toBe('offline');
    expect(await reason(c.api.togglePush({ playerId: 'w1', key: 'promo' }))).toBe('offline');
    expect(c.state.players.w1.push!.promo).toBe(promo);
    expect([c.state.auth.loggedIn, c.log.expired]).toEqual([true, []]);
    expect(await reason(phone({ role: 'player', id: 'w1' }).sync())).toBe('ok');
    c.net.down = false;
    await c.api.togglePush({ playerId: 'w1', key: 'promo' });
    expect(c.state.players.w1.push!.promo).toBe(!promo);
    await expect(checkServer('http://xon.test', c.fetch)).resolves.toEqual({ dev: true });
    c.net.down = true;
    expect(await reason(checkServer('http://xon.test', c.fetch))).toBe('offline');
  });

  it('a session that ended logs the phone out once', async () => {
    const c = phone();
    await c.api.loginBrand({ email: 'ops@kopisenja.id', password: 'rahasia123', code: DEV_2FA_CODE });
    const token = c.log.session!.token!;
    await app.inject({ method: 'POST', url: '/v1/auth/logout', headers: { authorization: `Bearer ${token}` } });
    expect(await reason(c.api.topup({ brandId: 'b1', amount: 100_000, method: 'BCA' }))).toBe('session_expired');
    expect([c.state.auth.loggedIn, c.log.session, c.log.expired.length]).toEqual([false, null, 1]);
    expect(await reason(c.sync())).toBe('ok'); // nothing to fetch
  });

  it('an answer from before a change never overwrites it', async () => {
    const c = phone({ role: 'player', id: 'w1' });
    await c.sync();
    const promo = c.state.players.w1.push!.promo;
    // The poll's answer is on its way when the toggle is tapped
    let release = () => {};
    const held = new Promise<void>((r) => (release = r));
    let holding = true;
    c.net.after = async (r) => {
      if (holding && r === 'GET /v1/state') {
        holding = false;
        await held;
      }
    };
    const poll = c.sync();
    await new Promise((r) => setTimeout(r, 50));
    const seen: boolean[] = [];
    const change = c.api.togglePush({ playerId: 'w1', key: 'promo' });
    seen.push(c.state.players.w1.push!.promo);
    release();
    await Promise.all([poll, change]);
    seen.push(c.state.players.w1.push!.promo);
    expect(seen).toEqual([!promo, !promo]);
    // Three quick taps arrive one by one, in order
    await Promise.all([0, 1, 2].map(() => c.api.togglePush({ playerId: 'w1', key: 'promo' })));
    expect(c.state.players.w1.push!.promo).toBe(promo);
    expect((await readState(t.db)).players.w1.push!.promo).toBe(promo);
  });

  it("doesn't redraw when nothing changed, and switches demo accounts", async () => {
    const c = phone();
    await c.demo.switchRole({ role: 'player' });
    expect(selectMe(c.state).player.name).toBe('Dimas Pratama');
    const { renders } = c.log;
    await c.sync();
    expect(c.log.renders).toBe(renders);
    await c.demo.switchRole({ role: 'brand' });
    expect([c.state.auth.role, selectMe(c.state).brand.name]).toEqual(['brand', 'Kopi Senja']);
    await c.demo.useDemoAccounts();
    await c.demo.restart();
    expect([c.state.auth.loggedIn, c.state.auth.onboarded, c.isSignedIn()]).toEqual([false, false, false]);
    await c.api.completeOnboarding();
    expect(c.state.auth.onboarded).toBe(true);
    expect(await reason(c.demo.reset())).toBe('not_supported');
  });

  it('covers every method of XonApi', () => {
    expect(Object.keys(phone().api).filter((m) => !used.has(m))).toEqual([]);
  });
});
