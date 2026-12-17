/**
 * Port of AppStoreProvider + hooks from d:\id-jobstreet\src\store\AppStore.jsx.
 *
 * Differences from the mockup, all mobile plumbing:
 * - State lives in a small external store (read with useSyncExternalStore), so
 *   `getState()` is current right after a dispatch — the API layer needs that.
 * - Storage is AsyncStorage (async): the provider hydrates first and
 *   `useStoreReady()` tells the root layout when to hide the splash.
 * - Screens change data through `api` (XonApi), not `dispatch`, wrapped in
 *   `attempt` where it matters whether it worked. The admin simulator and demo
 *   controls are separate and only used by the dev menu.
 * - Behind the store is mock data or the server (backend.ts), by data source.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';

import type { AppState, Role } from '@xon/shared/types';
import { servicesFor, type Services } from '@/services';
import { useDataSource, type DataSource } from '@/services/dataSource';
import { useDeviceMode } from '@/services/deviceMode';
import type { AdminSimulator, DemoControls, XonApi } from '@xon/shared/api';
import { ApiError } from '@xon/shared/client';
import { createMockBackend, createServerBackend, type Backend } from './backend';
import { seed } from '@xon/shared/reducer';
import {
  selectAdminStats,
  selectBrandFinance,
  selectBrandSubmissions,
  selectMe,
  selectPlayerFinance,
  selectQuestHelpers,
  selectUnread,
} from '@xon/shared/selectors';
import { createStore } from './store';

export type ToastKind = 'success' | 'info' | 'error';
export type Toast = { msg: string; kind: ToastKind; key: number };

const TOAST_MS = 2600;
const MOCK: DataSource = { kind: 'mock', url: '', dev: false };

/* ---------- Provider ---------- */

type StoreValue = {
  state: AppState;
  api: XonApi;
  admin: AdminSimulator;
  demo: DemoControls;
  services: Services;
  toast: Toast | null;
  showToast: (msg: string, kind?: ToastKind) => void;
  /**
   * Wait for an api call. When it fails, the reason is shown as a toast and the
   * answer is null: `const done = await attempt(api.takeQuest(…)); if (!done) return;`
   * Meanwhile the screen doesn't take taps, so nothing is sent twice; `block: false`
   * is for small things that don't need waiting for.
   */
  attempt: <T>(job: Promise<T>, opts?: { block?: boolean }) => Promise<{ value: T } | null>;
  /** An `attempt` is waiting for the server. */
  busy: boolean;
  source: DataSource;
  /** The server didn't answer the last request. */
  offline: boolean;
  adminState: Backend['adminState'];
  ready: boolean;
};

const StoreCtx = createContext<StoreValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createStore(seed()));
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, setPending] = useState(0);
  const [offline, setOffline] = useState(false);

  const showToast = useCallback((msg: string, kind: ToastKind = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, kind, key: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const stored = useDataSource(); // null until read from storage
  const source = stored ?? MOCK;
  const backend = useMemo(
    () => (source.kind === 'server' ? createServerBackend(store, source) : createMockBackend(store)),
    [store, source],
  );

  // Open the backend: its stored data goes into the store. Again when the data source changes.
  const [opened, setOpened] = useState<Backend | null>(null);
  const ready = !!stored && opened === backend;
  useEffect(() => {
    if (!stored) return;
    let alive = true;
    let stop: (() => void) | undefined;
    backend.open().then(() => {
      if (!alive) return;
      stop = backend.start({ onExpired: (m) => showToast(m, 'error'), onOffline: setOffline });
      setOpened(backend);
    });
    return () => {
      alive = false;
      stop?.();
    };
  }, [backend, stored, showToast]);

  const isServer = source.kind === 'server';
  const attempt = useCallback<StoreValue['attempt']>(
    async (job, { block = true } = {}) => {
      const blocking = block && isServer; // mock data answers at once
      if (blocking) setPending((n) => n + 1);
      try {
        return { value: await job };
      } catch (e) {
        if (!(e instanceof ApiError)) console.error(e);
        showToast(e instanceof ApiError ? e.message : 'Terjadi kesalahan. Coba lagi.', 'error');
        return null;
      } finally {
        if (blocking) setPending((n) => n - 1);
      }
    },
    [isServer, showToast],
  );

  const mode = useDeviceMode();
  const services = useMemo(() => servicesFor(mode), [mode]);
  const busy = pending > 0;

  const value = useMemo<StoreValue>(
    () => ({ state, api: backend.api, admin: backend.admin, demo: backend.demo, adminState: backend.adminState, services, toast, showToast, attempt, busy, source, offline, ready }),
    [state, backend, services, toast, showToast, attempt, busy, source, offline, ready],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreCtx);
  if (!v) throw new Error('useStore must be used inside <AppStoreProvider>');
  return v;
}

export const useApi = () => useStore().api;
export const useStoreReady = () => useStore().ready;

/* =========================================================
   Selectors — same names as the mockup's hooks
   ========================================================= */

/** Current accounts */
export function useMe() {
  const { state } = useStore();
  return useMemo(() => selectMe(state), [state]);
}

export function useQuestHelpers() {
  const { state } = useStore();
  return useMemo(() => selectQuestHelpers(state), [state]);
}

export function usePlayerFinance(playerId?: string) {
  const { state } = useStore();
  return useMemo(() => selectPlayerFinance(state, playerId), [state, playerId]);
}

export function useBrandFinance(brandId?: string) {
  const { state } = useStore();
  return useMemo(() => selectBrandFinance(state, brandId), [state, brandId]);
}

/** Submissions on the current brand's quests */
export function useBrandSubmissions(brandId?: string) {
  const { state } = useStore();
  return useMemo(() => selectBrandSubmissions(state, brandId), [state, brandId]);
}

/** Admin queues in the app's own data (mock mode has everything there). */
export function useAdminStats() {
  const { state } = useStore();
  return useMemo(() => selectAdminStats(state), [state]);
}

/**
 * Everything an admin sees, for the dev menu's simulator. On the server that's more
 * than the app holds, so it's fetched; `reload` after a decision.
 */
export function useAdminView() {
  const { state, source, adminState } = useStore();
  const [fetched, setFetched] = useState<AppState | null>(null);
  const [error, setError] = useState('');
  const remote = source.kind === 'server';
  const reload = useCallback(async () => {
    if (!remote) return;
    await adminState().then(
      (s) => {
        setFetched(s);
        setError('');
      },
      (e: unknown) => setError(e instanceof ApiError ? e.message : String(e)),
    );
  }, [remote, adminState]);
  useEffect(() => {
    void reload();
  }, [reload]);
  const all = remote ? fetched : state;
  const stats = useMemo(() => selectAdminStats(all ?? state), [all, state]);
  return { all: all ?? state, stats, error, reload };
}

export function useUnread(role: Role) {
  const { state } = useStore();
  return selectUnread(state, role);
}
