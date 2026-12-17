/**
 * Saves the whole store to AsyncStorage — the mobile stand-in for the
 * mockup's localStorage ('xon-mockup-v1'). Mock data and the copy of the server's
 * data have their own key. Wrapped in a versioned envelope so a future shape
 * change can discard old data instead of crashing.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppState } from '@xon/shared/types';

export const MOCK_KEY = 'xon-mobile-v1';
export const SERVER_KEY = 'xon-server-v1';
const VERSION = 1;

type Envelope = { v: number; savedAt: string; state: AppState };

export async function loadState(key: string): Promise<AppState | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const env = JSON.parse(raw) as Envelope;
    return env?.v === VERSION && env.state ? env.state : null;
  } catch {
    return null;
  }
}

export async function saveState(state: AppState, key: string): Promise<void> {
  try {
    const env: Envelope = { v: VERSION, savedAt: new Date().toISOString(), state };
    await AsyncStorage.setItem(key, JSON.stringify(env));
  } catch {
    /* ignore, like the mockup */
  }
}
