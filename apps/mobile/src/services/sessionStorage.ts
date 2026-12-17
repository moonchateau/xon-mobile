/**
 * Keeps the server login between starts. The token goes into the phone's keychain /
 * keystore (expo-secure-store), which the web doesn't have. It's stored with the
 * server's address and only ever given back for that same server.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { Session } from '@xon/shared/client';

const KEY = 'xon-session';
const store =
  Platform.OS === 'web'
    ? { get: AsyncStorage.getItem, set: AsyncStorage.setItem, remove: AsyncStorage.removeItem }
    : { get: SecureStore.getItemAsync, set: SecureStore.setItemAsync, remove: SecureStore.deleteItemAsync };

export async function loadSession(url: string): Promise<Session | null> {
  try {
    const saved = JSON.parse((await store.get(KEY)) ?? 'null') as { url: string; session: Session } | null;
    return saved?.url === url ? saved.session : null;
  } catch {
    return null;
  }
}

export async function saveSession(url: string, session: Session | null): Promise<void> {
  try {
    await (session ? store.set(KEY, JSON.stringify({ url, session })) : store.remove(KEY));
  } catch {
    // Logging in again at the next start is the worst that happens
  }
}
