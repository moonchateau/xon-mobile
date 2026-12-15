/**
 * Hidden ways into the dev menu (`/dev`), which stands in for the mockup's
 * "Panel Demo" sidebar:
 *
 * - `DevGesture` — hold two fingers on the screen for ~1 second, anywhere in the app.
 * - `DevLongPress` — long-press the XON logo (splash, onboarding, role choice).
 *
 * On the web build open http://localhost:8081/dev directly.
 */
import { router, usePathname, type Href } from 'expo-router';
import { useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme/tokens';

const HOLD_MS = 900;

function openDevMenu(pathname: string) {
  if (pathname.startsWith('/dev')) return;
  router.push('/dev' as Href);
}

/** Wraps the whole app; watches touches without taking them from the screens. */
export function DevGesture({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const clear = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
  };
  const onTouchStart = (e: GestureResponderEvent) => {
    if (e.nativeEvent.touches.length >= 2 && !timer.current) timer.current = setTimeout(() => openDevMenu(pathname), HOLD_MS);
  };
  const onTouchEnd = (e: GestureResponderEvent) => {
    if (e.nativeEvent.touches.length < 2) clear();
  };
  return (
    <View style={styles.root} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onTouchCancel={clear}>
      {children}
    </View>
  );
}

/** Long-press target (no visual feedback, so it stays hidden). */
export function DevLongPress({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const pathname = usePathname();
  return (
    <Pressable accessible={false} delayLongPress={800} onLongPress={() => openDevMenu(pathname)} style={style}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
