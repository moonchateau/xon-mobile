import { useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';

/**
 * Android back button inside a multi-step screen: while `active`, back runs
 * `onBack` (e.g. previous step) instead of leaving the screen. Skipped on web,
 * which has no BackHandler (React Native Web logs an error for every listener).
 */
export function useHardwareBack(active: boolean, onBack: () => void) {
  useEffect(() => {
    if (!active || Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [active, onBack]);
}
