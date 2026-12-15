/**
 * Real or simulated device features (GPS + camera).
 *
 * - 'asli'     — expo-location and expo-camera (default on a phone).
 * - 'simulasi' — the mockup's fakes: fixed GPS 38 m from the quest, emoji
 *                viewfinder (default on web, so screenshots match the mockup,
 *                and handy for testing without walking to a quest location).
 *
 * Switched from the hidden dev menu. Kept apart from the app data so
 * "Reset data" doesn't change it.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

export type DeviceMode = 'asli' | 'simulasi';

const KEY = 'xon-device-mode';
const DEFAULT: DeviceMode = Platform.OS === 'web' ? 'simulasi' : 'asli';

let mode: DeviceMode = DEFAULT;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

AsyncStorage.getItem(KEY)
  .then((v) => {
    if ((v === 'asli' || v === 'simulasi') && v !== mode) {
      mode = v;
      emit();
    }
  })
  .catch(() => {});

export const getDeviceMode = () => mode;

export function setDeviceMode(m: DeviceMode) {
  mode = m;
  emit();
  AsyncStorage.setItem(KEY, m).catch(() => {});
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useDeviceMode(): DeviceMode {
  return useSyncExternalStore(subscribe, getDeviceMode, getDeviceMode);
}
