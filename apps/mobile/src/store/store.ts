/**
 * Minimal external store around the reducer. React reads it with
 * useSyncExternalStore (AppStore.tsx); the API layer reads `getState()`,
 * which is current immediately after `dispatch`. No React Native imports, so
 * it also runs in Node (scripts/parity).
 */
import type { AppState } from '@xon/shared/types';
import type { Action } from '@xon/shared/actions';
import { reducer } from '@xon/shared/reducer';

export type Store = {
  getState: () => AppState;
  dispatch: (a: Action) => void;
  subscribe: (fn: () => void) => () => void;
};

export function createStore(initial: AppState): Store {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    getState: () => state,
    dispatch: (a) => {
      const next = reducer(state, a);
      if (next === state) return;
      state = next;
      listeners.forEach((l) => l());
    },
    subscribe: (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}
