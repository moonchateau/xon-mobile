/**
 * Where the app's data comes from, chosen in the hidden dev menu:
 *
 * - 'mock'   the mockup's sample data, on this phone only (default).
 * - 'server' the XON API (apps/api), usually on the PC that runs `npm run api`.
 *
 * Kept apart from the app data, like the device mode. `null` until the stored
 * choice has been read.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useSyncExternalStore } from 'react';

export type DataSource = {
  kind: 'mock' | 'server';
  /** Server address, also remembered while on mock data. Empty = suggest one. */
  url: string;
  /** A development server: offers the demo accounts, simulates SMS and checks. */
  dev: boolean;
};

const KEY = 'xon-data-source';
const DEFAULT: DataSource = { kind: 'mock', url: '', dev: false };
const API_PORT = 3000;

let source: DataSource | null = null;
const listeners = new Set<() => void>();
const set = (s: DataSource) => {
  source = s;
  listeners.forEach((l) => l());
};

AsyncStorage.getItem(KEY)
  .then((raw) => set({ ...DEFAULT, ...(raw ? (JSON.parse(raw) as Partial<DataSource>) : null) }))
  .catch(() => set(DEFAULT));

export function setDataSource(s: DataSource) {
  set(s);
  AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getSource = () => source;
export const useDataSource = () => useSyncExternalStore(subscribe, getSource, getSource);

/** The API on the PC that serves the app: same address as Expo's dev server, other port. */
export function suggestedServerUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host || 'localhost'}:${API_PORT}`;
}

/** What somebody types → an address to use: adds http:// and drops a trailing slash. Null if it can't be one. */
export function cleanServerUrl(input: string): string | null {
  const s = input.trim().replace(/\/+$/, '');
  const url = /^https?:\/\//i.test(s) ? s : `http://${s}`;
  return /^https?:\/\/[^\s/:]+(:\d+)?$/i.test(url) ? url : null;
}
