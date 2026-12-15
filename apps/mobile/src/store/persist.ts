/**
 * Saves the whole store to AsyncStorage — the mobile stand-in for the
 * mockup's localStorage ('xon-mockup-v1'). Wrapped in a versioned envelope so
 * a future shape change can discard old data instead of crashing.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppState } from '@xon/shared/types';

const STORAGE_KEY = 'xon-mobile-v1';
const VERSION = 1;

type Envelope = { v: number; savedAt: string; state: AppState };

export async function loadState(): Promise<AppState | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const env = JSON.parse(raw) as Envelope;
    return env?.v === VERSION && env.state ? env.state : null;
  } catch {
    return null;
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    const env: Envelope = { v: VERSION, savedAt: new Date().toISOString(), state };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(env));
  } catch {
    /* ignore, like the mockup */
  }
}

export async function clearState(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
