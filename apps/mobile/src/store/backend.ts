/**
 * What's behind the store. The provider picks one by data source:
 * - mock: the reducer is the backend; everything is kept on the phone.
 * - server: the API is; the store holds a copy of what the account may see,
 *   refreshed after each change, when the app comes to the front and every 15 s.
 */
import { AppState as RNAppState } from 'react-native';

import type { AdminSimulator, DemoControls, XonApi } from '@xon/shared/api';
import { SIGNED_OUT, createServerClient, serverState, type Session } from '@xon/shared/client';
import { seed } from '@xon/shared/reducer';
import type { AppState } from '@xon/shared/types';
import { services as simulated } from '@/services';
import { createAdminSimulator, createDemoControls, createLocalApi } from '@/services/api/local';
import type { DataSource } from '@/services/dataSource';
import { fetchWithTimeout } from '@/services/net';
import { loadSession, saveSession } from '@/services/sessionStorage';
import { MOCK_KEY, SERVER_KEY, loadState, saveState } from './persist';
import type { Store } from './store';

const SAVE_DEBOUNCE_MS = 250;
const AUTO_APPROVE_EVERY_MS = 60000;
const REFRESH_EVERY_MS = 15000;

type Notify = {
  /** The server ended the session. */
  onExpired: (message: string) => void;
  onOffline: (offline: boolean) => void;
};

export type Backend = {
  api: XonApi;
  admin: AdminSimulator;
  demo: DemoControls;
  /** Put the stored data in the store. */
  open(): Promise<void>;
  /** Start saving and the timers; returns how to stop. Call after `open`. */
  start(notify: Notify): () => void;
  /** Everything there is, for the dev menu's admin queues. */
  adminState(): Promise<AppState>;
};

/** Saves the store after changes (debounced), and immediately when the app goes to the background or `stop` is called. */
function keepSaved(store: Store, key: string, toSave: (s: AppState) => AppState = (s) => s) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const save = () => {
    clearTimeout(timer);
    void saveState(toSave(store.getState()), key);
  };
  const unsub = store.subscribe(() => {
    clearTimeout(timer);
    timer = setTimeout(save, SAVE_DEBOUNCE_MS);
  });
  const sub = RNAppState.addEventListener('change', (s) => s !== 'active' && save());
  save();
  return () => {
    save();
    unsub();
    sub.remove();
  };
}

export function createMockBackend(store: Store): Backend {
  return {
    api: createLocalApi({ dispatch: store.dispatch, getState: store.getState, autoCheck: simulated.autoCheck }),
    admin: createAdminSimulator(store.dispatch),
    demo: createDemoControls(store.dispatch),
    open: async () => store.dispatch({ type: 'HYDRATE', state: (await loadState(MOCK_KEY)) ?? seed() }),
    start: () => {
      const stopSaving = keepSaved(store, MOCK_KEY);
      // Proof not reviewed within 48 h with clean checks passes automatically
      // (on open and every minute); with a server, that's the server's job.
      store.dispatch({ type: 'AUTO_APPROVE_DUE' });
      const t = setInterval(() => store.dispatch({ type: 'AUTO_APPROVE_DUE' }), AUTO_APPROVE_EVERY_MS);
      return () => {
        clearInterval(t);
        stopSaving();
      };
    },
    adminState: async () => store.getState(),
  };
}

export function createServerBackend(store: Store, { url }: DataSource): Backend {
  // An answer that arrives after switching to another data source must not end up in the store
  let active = false;
  let notify: Notify | null = null;
  const create = (session: Session | null) =>
    createServerClient({
      url,
      session,
      getState: store.getState,
      dispatch: (a) => {
        if (active) store.dispatch(a);
      },
      fetch: async (...request) => {
        try {
          const res = await fetchWithTimeout(...request);
          if (active) notify?.onOffline(false);
          return res;
        } catch (e) {
          if (active) notify?.onOffline(true);
          throw e;
        }
      },
      onSession: (s) => void saveSession(url, s),
      onExpired: (message) => notify?.onExpired(message),
    });
  let client = create(null);
  const refresh = () => void client.sync().catch(() => {}); // shown by the offline bar

  return {
    // `client` is replaced in `open`, so look it up with each call
    api: lateBound(() => client.api),
    admin: lateBound(() => client.admin),
    demo: lateBound(() => client.demo),
    open: async () => {
      active = true;
      const [session, saved] = await Promise.all([loadSession(url), loadState(SERVER_KEY)]);
      if (session && saved?.auth.loggedIn) {
        client = create(session);
        store.dispatch({ type: 'HYDRATE', state: saved });
      } else {
        client = create(null);
        store.dispatch({ type: 'HYDRATE', state: serverState({ ...SIGNED_OUT, onboarded: !!saved?.auth.onboarded }) });
      }
    },
    start: (n) => {
      notify = n;
      // Logged out: nobody's data stays on the phone
      const stopSaving = keepSaved(store, SERVER_KEY, (s) => (s.auth.loggedIn ? s : serverState(s.auth)));
      refresh();
      const t = setInterval(() => RNAppState.currentState === 'active' && refresh(), REFRESH_EVERY_MS);
      const sub = RNAppState.addEventListener('change', (s) => s === 'active' && refresh());
      return () => {
        active = false;
        n.onOffline(false);
        clearInterval(t);
        sub.remove();
        stopSaving();
      };
    },
    adminState: () => client.adminState(),
  };
}

const lateBound = <T extends object>(target: () => T): T => new Proxy({} as T, { get: (_, key) => target()[key as keyof T] });
