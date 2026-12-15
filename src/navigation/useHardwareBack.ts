import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/**
 * Android back button inside a multi-step screen: while `active`, back runs
 * `onBack` (e.g. previous step) instead of leaving the screen.
 */
export function useHardwareBack(active: boolean, onBack: () => void) {
  useEffect(() => {
    if (!active) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [active, onBack]);
}
