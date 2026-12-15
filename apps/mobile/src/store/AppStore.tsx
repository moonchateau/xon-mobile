/**
 * Port of AppStoreProvider + hooks from d:\id-jobstreet\src\store\AppStore.jsx.
 *
 * Differences from the mockup, all mobile plumbing:
 * - State lives in a small external store (read with useSyncExternalStore), so
 *   `getState()` is current right after a dispatch — the API layer needs that.
 * - Storage is AsyncStorage (async): the provider hydrates first and
 *   `useStoreReady()` tells the root layout when to hide the splash.
 * - Screens change data through `api` (XonApi), not `dispatch`. The admin
 *   simulator and demo controls are separate and only used by the dev menu.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';

import type { AppState, Role } from '@xon/shared/types';
import { services as simulated, servicesFor, type Services } from '@/services';
import { useDeviceMode } from '@/services/deviceMode';
import { createAdminSimulator, createDemoControls, createLocalApi } from '@/services/api/local';
import type { AdminSimulator, DemoControls, XonApi } from '@xon/shared/api';
import { loadState, saveState } from './persist';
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

const SAVE_DEBOUNCE_MS = 250;
const AUTO_APPROVE_EVERY_MS = 60000;
const TOAST_MS = 2600;

/* ---------- Provider ---------- */

type StoreValue = {
  state: AppState;
  api: XonApi;
  admin: AdminSimulator;
  demo: DemoControls;
  services: Services;
  toast: Toast | null;
  showToast: (msg: string, kind?: ToastKind) => void;
  ready: boolean;
};

const StoreCtx = createContext<StoreValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createStore(seed()));
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Hydrate once: stored data if any, otherwise keep the fresh seed.
  useEffect(() => {
    let alive = true;
    loadState().then((stored) => {
      if (!alive) return;
      if (stored) store.dispatch({ type: 'HYDRATE', state: stored });
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [store]);

  // Persist after changes (debounced), and immediately when the app is backgrounded.
  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = store.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(() => saveState(store.getState()), SAVE_DEBOUNCE_MS);
    });
    const sub = RNAppState.addEventListener('change', (s) => {
      if (s !== 'active') {
        clearTimeout(timer);
        saveState(store.getState());
      }
    });
    saveState(store.getState());
    return () => {
      clearTimeout(timer);
      unsub();
      sub.remove();
    };
  }, [store, ready]);

  // Proof not reviewed within 48 h with clean checks passes automatically
  // (on open and every minute) — a server job once there is a backend.
  useEffect(() => {
    if (!ready) return;
    store.dispatch({ type: 'AUTO_APPROVE_DUE' });
    const t = setInterval(() => store.dispatch({ type: 'AUTO_APPROVE_DUE' }), AUTO_APPROVE_EVERY_MS);
    return () => clearInterval(t);
  }, [store, ready]);

  const showToast = useCallback((msg: string, kind: ToastKind = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, kind, key: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const api = useMemo(() => createLocalApi({ dispatch: store.dispatch, getState: store.getState, autoCheck: simulated.autoCheck }), [store]);
  const admin = useMemo(() => createAdminSimulator(store.dispatch), [store]);
  const demo = useMemo(() => createDemoControls(store.dispatch), [store]);
  const mode = useDeviceMode();
  const services = useMemo(() => servicesFor(mode), [mode]);

  const value = useMemo<StoreValue>(
    () => ({ state, api, admin, demo, services, toast, showToast, ready }),
    [state, api, admin, demo, services, toast, showToast, ready],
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

/** Admin queues — used by the dev menu to simulate admin decisions. */
export function useAdminStats() {
  const { state } = useStore();
  return useMemo(() => selectAdminStats(state), [state]);
}

export function useUnread(role: Role) {
  const { state } = useStore();
  return selectUnread(state, role);
}
