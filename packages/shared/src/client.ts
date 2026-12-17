/**
 * XonApi against the server (apps/api), the counterpart of the app's local mock.
 *
 * The local store stays what the screens read. This client calls the endpoint, then
 * fetches what the account may see (GET /v1/state) and puts that in the store, so
 * balances, slots and labels come from the server and nothing is calculated twice.
 * Small toggles are applied locally first, to react at once.
 *
 * No React Native or Node imports: the API's tests run this same code against the
 * real server (apps/api/test/client.test.ts).
 */
import type { Action } from './actions';
import type { AdminSimulator, DemoControls, OtpSent, XonApi } from './api';
import { DEMO_BRAND, DEMO_PLAYER, seedDailies } from './mock';
import type { AiAssist, AppState, Auth, AutoChecks, Brand, Player, Snapshot } from './types';

/** Something the user should hear about; `message` is Indonesian text to show. */
export class ApiError extends Error {
  constructor(
    /** The server's reason (`cannot_take`, `wrong_code`, …), or `offline`. */
    readonly code: string,
    message: string,
    readonly status = 0,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Who is signed in. Without a token the account is only named, which a development server accepts. */
export type Session = { role: 'player' | 'brand'; id: string; token?: string };

/** The part of `fetch` used here. Reject when there's no answer in time. */
export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body?: string }) => Promise<{ status: number; text(): Promise<string> }>;

type Deps = {
  /** Server address without a path, e.g. http://192.168.1.5:3000 */
  url: string;
  getState: () => AppState;
  dispatch: (a: Action) => void;
  fetch: FetchLike;
  session: Session | null;
  /** Called with every change, to keep the session for the next start. */
  onSession: (s: Session | null) => void;
  /** The server ended the session: ask the user to log in again. */
  onExpired: (message: string) => void;
};

export type ServerClient = ReturnType<typeof createServerClient>;

const OFFLINE = 'Tidak bisa terhubung ke server. Periksa koneksi internetmu.';

/** Stand-ins for the account that isn't signed in, so `useMe()` always has both. */
const noPlayer = (id: string): Player => ({ id, name: '—', city: '', interests: [], color: '#64748B', xp: 0, reputation: 0, rating: 0, badges: [], kyc: { status: 'belum' } });
const noBrand = (id: string): Brand => ({ id, name: '—', industry: '', city: '', color: '#64748B', rating: 0, reputation: 0, package: 'starter', firstQuestApproved: false, totalQuests: 0, kyb: { status: 'belum' } });

/** App state for `auth` holding `data`, or nothing yet. */
export function serverState(auth: Auth, data?: Snapshot): AppState {
  return {
    quests: [],
    participations: [],
    disputes: [],
    fraudFlags: [],
    reports: [],
    invites: [],
    withdrawals: [],
    targets: {},
    dailies: seedDailies().map((d) => ({ ...d, done: false })),
    brandTx: [],
    notifs: [],
    adminLog: [],
    ...data,
    players: { [auth.playerId]: noPlayer(auth.playerId), ...data?.players },
    brands: { [auth.brandId]: noBrand(auth.brandId), ...data?.brands },
    auth,
  };
}

export const SIGNED_OUT: Auth = { loggedIn: false, role: null, onboarded: false, playerId: DEMO_PLAYER, brandId: DEMO_BRAND };

export function createServerClient({ url, getState, dispatch, fetch, session: saved, onSession, onExpired }: Deps) {
  let session = saved;
  const setSession = (s: Session | null) => {
    session = s;
    version++;
    lastAnswer = null;
    onSession(s);
  };

  /* ---------- Requests ---------- */

  async function send<T = void>(method: string, path: string, body?: object, as: Session | 'admin' | null = session): Promise<T> {
    const headers: Record<string, string> = {};
    if (body) headers['content-type'] = 'application/json';
    if (as === 'admin') headers['x-dev-actor'] = 'admin';
    else if (as?.token) headers.authorization = `Bearer ${as.token}`;
    else if (as) headers['x-dev-actor'] = `${as.role}:${as.id}`;

    let status: number;
    let text: string;
    try {
      const res = await fetch(url + path, { method, headers, body: body && JSON.stringify(body) });
      status = res.status;
      text = await res.text();
    } catch {
      throw new ApiError('offline', OFFLINE);
    }
    if (status < 300) return (text ? JSON.parse(text) : undefined) as T;

    const error = errorFrom(status, text);
    if (status === 401 && as && as !== 'admin' && as === session) {
      setSession(null);
      dispatch({ type: 'LOGOUT' });
      onExpired(error.message);
    }
    throw error;
  }

  /* ---------- Keeping the store up to date ---------- */

  /** Goes up whenever an answer that's still on its way may be out of date. */
  let version = 0;
  let writing = 0;
  let lastAnswer: string | null = null;
  let syncing: Promise<void> | null = null;
  let queue: Promise<unknown> = Promise.resolve();

  async function refresh(): Promise<void> {
    while (session) {
      const asked = version;
      const who = session;
      const result = await send<Snapshot>('GET', '/v1/state').then(
        (data) => ({ data }),
        (error: unknown) => ({ error }),
      );
      if (session !== who || asked !== version || writing) {
        await queue; // Out of date already: changes are under way, or somebody else logged in. Ask again
        continue;
      }
      if ('error' in result) throw result.error;
      const { data } = result;
      const answer = JSON.stringify(data);
      if (answer === lastAnswer) return; // Same as before: don't redraw everything
      const auth: Auth = { ...getState().auth, loggedIn: true, onboarded: true, role: who.role, [who.role === 'player' ? 'playerId' : 'brandId']: who.id };
      dispatch({ type: 'HYDRATE', state: serverState(auth, data) });
      lastAnswer = answer;
      return;
    }
  }
  /** Fetch the account's data. Calls during a fetch share it. */
  const sync = () => (syncing ??= refresh().finally(() => (syncing = null)));

  /**
   * Change something, then refresh. Changes go out one after the other. `now` is the
   * same change for the local store, to show before the server has answered.
   */
  async function write<T = void>(job: () => Promise<T>, now?: Action): Promise<T> {
    const before = getState();
    if (now) {
      dispatch(now);
      lastAnswer = null;
    }
    const shown = getState();
    writing++;
    version++;
    const run = queue.then(job);
    queue = run.catch(() => {});
    try {
      return await run;
    } catch (e) {
      if (now && getState() === shown) dispatch({ type: 'HYDRATE', state: before });
      throw e;
    } finally {
      writing--;
      version++;
      // The change itself went through or not; a failed refresh is made up for by the next one
      await sync().catch(() => {});
    }
  }

  /* ---------- Session ---------- */

  let otp: (OtpSent & { phone: string; otpId: string; resendAfter: number; sentAt: number }) | null = null;

  /** Start using a session, once its data is here. */
  async function start(next: Session): Promise<void> {
    const previous = session;
    await queue;
    setSession(next);
    try {
      await sync();
      if (session !== next) throw new ApiError('session_expired', 'Sesi berakhir. Masuk lagi untuk melanjutkan.', 401);
    } catch (e) {
      if (session === next) setSession(previous);
      throw e;
    }
  }
  const withOtp = <T>(phone: string, job: (otpId: string) => Promise<T>) => {
    if (otp?.phone !== phone) throw new ApiError('code_expired', 'Kode sudah tidak berlaku. Minta kode baru.');
    return job(otp.otpId);
  };
  const playerName = (id: string) => getState().players[id].name;
  const brandName = (id: string) => getState().brands[id].name;
  const me = (role: 'player' | 'brand') => getState().auth[role === 'player' ? 'playerId' : 'brandId'];

  const api: XonApi = {
    completeOnboarding: async () => dispatch({ type: 'ONBOARDED' }),
    requestOtp: async ({ phone }) => {
      // Back and forth between the screens: the code on its way still counts
      const left = otp?.phone === phone ? Math.ceil(otp.resendAfter - (Date.now() - otp.sentAt) / 1000) : 0;
      if (otp && left > 0) return { resendAfter: left, devCode: otp.devCode };
      const sent = await send<{ otpId: string; resendAfter: number; devCode?: string }>('POST', '/v1/auth/otp', { phone }, null);
      otp = { ...sent, phone, sentAt: Date.now() };
      return { resendAfter: sent.resendAfter, devCode: sent.devCode };
    },
    loginPlayer: async ({ phone, code }) => {
      const { token, playerId } = await withOtp(phone, (otpId) => send<{ token: string; playerId: string }>('POST', '/v1/auth/player/login', { otpId, code }, null));
      otp = null;
      await start({ role: 'player', id: playerId, token });
      return { playerId, name: playerName(playerId) };
    },
    registerPlayer: async ({ name, phone, code }) => {
      const { token, playerId } = await withOtp(phone, (otpId) => send<{ token: string; playerId: string }>('POST', '/v1/auth/player/register', { otpId, code, name }, null));
      otp = null;
      await start({ role: 'player', id: playerId, token });
      return { playerId };
    },
    loginBrand: async (login) => {
      const { token, brandId } = await send<{ token: string; brandId: string }>('POST', '/v1/auth/brand/login', login, null);
      await start({ role: 'brand', id: brandId, token });
      return { brandId, name: brandName(brandId) };
    },
    setupTwoFA: ({ email }) => send('POST', '/v1/auth/brand/2fa-setup', { email }, null),
    checkTwoFA: (totp) => send('POST', '/v1/auth/brand/2fa-check', totp, null),
    registerBrand: async ({ brand, login }) => {
      const { token, brandId } = await send<{ token: string; brandId: string }>('POST', '/v1/auth/brand/register', { ...brand, ...login }, null);
      await start({ role: 'brand', id: brandId, token });
      return { brandId };
    },
    logout: async () => {
      const ended = session;
      setSession(null);
      dispatch({ type: 'LOGOUT' });
      // Also without a connection you're logged out here
      if (ended?.token) void send('POST', '/v1/auth/logout', undefined, ended).catch(() => {});
    },

    /* Player */
    setProfile: ({ data }) => write(() => send('PATCH', '/v1/me/profile', data)),
    setKyc: ({ kyc }) => write(() => send('PUT', '/v1/me/kyc', kyc)),
    togglePush: (i) => write(() => send('POST', '/v1/me/push/toggle', { key: i.key }), { type: 'TOGGLE_PUSH', ...i }),
    setTitleBadge: (i) => write(() => send('PUT', '/v1/me/title-badge', { badge: i.badge }), { type: 'SET_TITLE_BADGE', ...i }),
    takeQuest: ({ questId }) => write(() => send<{ pid: string }>('POST', `/v1/quests/${questId}/take`)),
    toggleObjective: (i) => write(() => send('POST', `/v1/participations/${i.pid}/objectives/${i.index}/toggle`), { type: 'TOGGLE_OBJECTIVE', ...i }),
    // The pictures themselves stay on the phone until there are uploads (phase 5)
    submitProof: ({ pid, proof }) =>
      write(() =>
        send<{ checks: AutoChecks; ai: AiAssist }>('POST', `/v1/participations/${pid}/proof`, { ...proof, photos: proof.photos.map(({ uri: _uri, ...photo }) => photo) }),
      ),
    cancelParticipation: ({ pid }) => write(() => send('DELETE', `/v1/participations/${pid}`)),
    openDispute: ({ pid, reason }) => write(() => send<{ disputeId: string }>('POST', `/v1/participations/${pid}/dispute`, { reason })),
    rateBrand: ({ pid, rating, comment }) => write(() => send('POST', `/v1/participations/${pid}/brand-rating`, { rating, comment })),
    reportQuest: ({ questId, reason, note }) => write(() => send('POST', `/v1/quests/${questId}/reports`, { reason, note })),
    withdraw: ({ amount, bank }) => write(() => send('POST', '/v1/me/withdrawals', { amount, bank })),
    setTarget: ({ target }) => write(() => send('PUT', '/v1/me/target', target)),

    /* Brand */
    updateBrand: ({ data }) =>
      write(async () => {
        const { twoFA, kyb: { ownership, ...kyb } = {}, ...profile } = data;
        // What somebody has to check goes another way than what a brand may just fill in
        if (ownership || twoFA !== undefined) await send('POST', '/v1/brand/verifications', { ownership, twoFA });
        if (Object.keys(profile).length || Object.keys(kyb).length) await send('PATCH', '/v1/brand', { ...profile, ...(Object.keys(kyb).length && { kyb }) });
      }),
    saveQuest: ({ quest: { id, ...quest } }) => write(() => send<{ questId: string }>(id ? 'PUT' : 'POST', id ? `/v1/quests/${id}` : '/v1/quests', quest)),
    closeQuest: ({ questId }) => write(() => send('POST', `/v1/quests/${questId}/close`)),
    deleteQuest: ({ questId }) => write(() => send('DELETE', `/v1/quests/${questId}`)),
    approveWork: ({ pid, rating, comment }) => write(() => send('POST', `/v1/participations/${pid}/approve`, { rating, comment })),
    rejectWork: ({ pid, reason }) => write(() => send('POST', `/v1/participations/${pid}/reject`, { reason })),
    topup: ({ amount, method }) => write(() => send('POST', '/v1/brand/topups', { amount, method })),
    setPackage: (i) => write(() => send('PUT', '/v1/brand/package', { package: i.package })),
    invitePlayer: ({ questId, playerId }) => write(() => send('POST', `/v1/quests/${questId}/invites`, { playerId })),

    /* Notifications */
    readNotifs: (i) => write(() => send('POST', '/v1/notifications/read-all'), { type: 'READ_NOTIFS', ...i }),
    readNotif: (i) => write(() => send('POST', `/v1/notifications/${i.id}/read`), { type: 'READ_NOTIF', ...i }),
  };

  /** Only a development server takes these: it believes whoever says to be the admin. */
  const decide = (path: string, body: object) => write(() => send('POST', `/v1/admin/${path}`, body, 'admin'));
  const admin: AdminSimulator = {
    kybDecision: ({ brandId, ...d }) => decide(`brands/${brandId}/kyb-decision`, d),
    kycDecision: ({ playerId, ...d }) => decide(`players/${playerId}/kyc-decision`, d),
    questDecision: ({ questId, ...d }) => decide(`quests/${questId}/decision`, d),
    takedownQuest: ({ questId, ...d }) => decide(`quests/${questId}/takedown`, d),
    dismissReports: ({ questId, ...d }) => decide(`quests/${questId}/dismiss-reports`, d),
    resolveDispute: ({ disputeId, ...d }) => decide(`disputes/${disputeId}/resolve`, d),
    fraudAction: ({ flagId, ...d }) => decide(`fraud-flags/${flagId}/action`, d),
    appealDecision: ({ flagId, ...d }) => decide(`fraud-flags/${flagId}/appeal-decision`, d),
  };

  const demo: DemoControls = {
    switchRole: ({ role }) => (role === 'admin' ? Promise.reject(new ApiError('forbidden', 'Admin XON punya web sendiri')) : start({ role, id: me(role) })),
    useDemoAccounts: async () => {
      if (session) await start({ role: session.role, id: session.role === 'player' ? DEMO_PLAYER : DEMO_BRAND });
      dispatch({ type: 'HYDRATE', state: serverState({ ...getState().auth, playerId: DEMO_PLAYER, brandId: DEMO_BRAND }, getState()) });
    },
    restart: async () => {
      setSession(null);
      dispatch({ type: 'RESTART' });
    },
    reset: () => Promise.reject(new ApiError('not_supported', 'Data di server direset dari PC: npm run db:reset -w apps/api')),
    runAutoApprove: () => write(() => send('POST', '/v1/dev/auto-approve', undefined, 'admin')),
  };

  return {
    api,
    admin,
    demo,
    sync,
    isSignedIn: () => !!session,
    /** Everything on a development server, for the dev menu's admin queues. */
    adminState: async (): Promise<AppState> => ({ ...(await send<Snapshot>('GET', '/v1/dev/state', undefined, 'admin')), auth: getState().auth }),
  };
}

/** Is there an XON server at this address, and is it a development server? */
export async function checkServer(url: string, fetch: FetchLike): Promise<{ dev: boolean }> {
  let health: { ok?: boolean; db?: string; dev?: boolean };
  try {
    const res = await fetch(`${url}/health`, { method: 'GET', headers: {} });
    health = JSON.parse(await res.text()) as typeof health;
  } catch {
    throw new ApiError('offline', 'Server tidak ditemukan di alamat ini.');
  }
  if (health.db === 'down') throw new ApiError('db_down', 'Server jalan, tapi databasenya tidak bisa dihubungi.');
  if (!health.ok) throw new ApiError('not_xon', 'Ada server di alamat ini, tapi bukan server XON.');
  return { dev: !!health.dev };
}

function errorFrom(status: number, text: string): ApiError {
  let code = 'internal';
  let message = '';
  try {
    ({ code, message } = (JSON.parse(text) as { error: { code: string; message: string } }).error);
  } catch {
    // Not from our server (a proxy's error page, say)
  }
  // These are for developers, in English
  if (status >= 500 && status !== 503) message = '';
  if (status === 400) message = 'Ada isian yang tidak valid. Periksa lagi.';
  if (status === 404) message = 'Data tidak ditemukan, atau fitur ini belum tersedia di server.';
  return new ApiError(code, message || 'Server bermasalah. Coba lagi nanti.', status);
}
