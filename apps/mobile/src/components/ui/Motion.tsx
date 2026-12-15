/**
 * Ports of the mockup's CSS keyframes (styles.css): `.anim-pop`, `.anim-rise`,
 * and the `blink` step animation. Built on RN Animated so they run in Expo Go.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

const native = Platform.OS !== 'web';

type MotionProps = { children?: ReactNode; delay?: number; style?: StyleProp<ViewStyle> };

/** `.anim-pop` — scale .6 → 1.08 → 1 with fade-in, 0.5s. */
export function Pop({ children, delay = 0, style }: MotionProps) {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(t, {
      toValue: 1,
      duration: 500,
      delay,
      easing: Easing.bezier(0.2, 0.9, 0.3, 1),
      useNativeDriver: native,
    }).start();
  }, [t, delay]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: t,
          transform: [{ scale: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.6, 1.08, 1] }) }],
        },
      ]}>
      {children}
    </Animated.View>
  );
}

/** `.anim-rise` — slide up 12px with fade-in, 0.4s ease. */
export function Rise({ children, delay = 0, style }: MotionProps) {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(t, {
      toValue: 1,
      duration: 400,
      delay,
      easing: Easing.ease,
      useNativeDriver: native,
    }).start();
  }, [t, delay]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: t,
          transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
        },
      ]}>
      {children}
    </Animated.View>
  );
}

/** `animation: blink 1s step-end infinite` — visible half the period, hidden the other half. */
export function Blink({ children, delay = 0, period = 1000, style }: MotionProps & { period?: number }) {
  const o = useState(() => new Animated.Value(1))[0];
  useEffect(() => {
    // Visibility is derived from time since mount (like a CSS animation), so
    // timer jitter can't accumulate into drift.
    const half = period / 2;
    const start = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const e = Date.now() - start;
      const since = e - delay;
      o.setValue(since < 0 || since % period < half ? 1 : 0);
      const next = since < 0 ? half - since : half - (since % half);
      timer = setTimeout(tick, next + 1);
    };
    tick();
    return () => clearTimeout(timer);
  }, [o, delay, period]);
  return <Animated.View style={[style, { opacity: o }]}>{children}</Animated.View>;
}
