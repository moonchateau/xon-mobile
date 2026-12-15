import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { colors } from '@/theme/tokens';

type BarVariant = 'primary' | 'teal' | 'success' | 'danger';
const FILL: Record<BarVariant, string> = { primary: colors.primary, teal: colors.teal, success: colors.success, danger: colors.danger };

/** `repeating-linear-gradient(90deg, c 0 8px, stripe 8px 10px)`, tiled 10px wide. */
const pixelFill = (c: string, stripe: string): ViewStyle => ({
  backgroundImage: `linear-gradient(90deg, ${c} 0px, ${c} 8px, ${stripe} 8px, ${stripe} 10px)`,
  backgroundSize: '10px 100%',
  backgroundRepeat: 'repeat-x',
});

/** Animates to new values like the CSS `transition`, but starts at the first value without animating. */
function useEased(target: number, duration: number) {
  const v = useState(() => new Animated.Value(target))[0];
  useEffect(() => {
    Animated.timing(v, { toValue: target, duration, easing: Easing.bezier(0.25, 0.1, 0.25, 1), useNativeDriver: false }).start();
  }, [v, target, duration]);
  return v;
}

/**
 * `.bar` — 8px track (6px `thin`) with a rounded fill. `pixel` gives the
 * striped yellow/teal fill (`.bar.pixel`, `.bar.pixel.teal`).
 */
export function ProgressBar({ value, max = 100, variant = 'primary', pixel, thin, style }: { value: number; max?: number; variant?: BarVariant; pixel?: boolean; thin?: boolean; style?: StyleProp<ViewStyle> }) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  const w = useEased(pct, 500);
  const fill: ViewStyle = pixel
    ? variant === 'teal'
      ? pixelFill(colors.teal, colors.tealStripe)
      : pixelFill(colors.primary, colors.primaryStripe)
    : { backgroundColor: FILL[variant] };
  return (
    <View style={[styles.bar, thin && styles.thin, style]}>
      <Animated.View style={[styles.fill, fill, { width: w.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }]} />
    </View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
// Animated SVG props leak `collapsable` into the DOM on web, so the web build draws the arc statically.
const ArcCircle = (Platform.OS === 'web' ? Circle : AnimatedCircle) as typeof AnimatedCircle;

/**
 * `.ring` — circular progress (SVG), label centred inside. `gradient` draws
 * the stroke as a diagonal two-colour gradient (the Target screen's ring).
 */
export function Ring({
  value,
  max = 100,
  size = 120,
  stroke = 12,
  color = colors.primary,
  gradient,
  track = colors.surface3,
  children,
}: {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  color?: string;
  gradient?: readonly [string, string];
  track?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / (max || 1)));
  const p = useEased(pct, 800);
  return (
    <View style={[styles.ring, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.ringSvg}>
        {gradient ? (
          <Defs>
            <LinearGradient id="ring-g" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={gradient[0]} />
              <Stop offset="100%" stopColor={gradient[1]} />
            </LinearGradient>
          </Defs>
        ) : null}
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <ArcCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={gradient ? 'url(#ring-g)' : color}
          strokeWidth={stroke}
          strokeLinecap="butt"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={Platform.OS === 'web' ? c * (1 - pct) : p.interpolate({ inputRange: [0, 1], outputRange: [c, 0] })}
        />
      </Svg>
      <View style={styles.ringLabel}>{children}</View>
    </View>
  );
}

/** `.steps` — form progress: one segment per step, filled up to `current`. */
export function Steps({ count, current, style }: { count: number; current: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.steps, style]}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.step, i <= current && styles.stepOn]} />
      ))}
    </View>
  );
}

/** `.dots` — onboarding pager; the active dot stretches to 24px. */
export function Dots({ count, index, style }: { count: number; index: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.dots, style]}>
      {Array.from({ length: count }, (_, i) => (
        <Dot key={i} on={i === index} />
      ))}
    </View>
  );
}

function Dot({ on }: { on: boolean }) {
  const v = useEased(on ? 1 : 0, 250);
  return (
    <Animated.View
      style={[
        styles.dot,
        {
          width: v.interpolate({ inputRange: [0, 1], outputRange: [8, 24] }),
          backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: [colors.surface3, colors.primary] }),
        },
      ]}
    />
  );
}

/** `.spinner` — 18px ring with a teal arc, one turn per 0.8s (`still` stops it, for screenshots). */
export function Spinner({ size = 18, still, style }: { size?: number; still?: boolean; style?: StyleProp<ViewStyle> }) {
  const spin = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spin, still]);
  return (
    <Animated.View
      style={[
        styles.spinner,
        { width: size, height: size, borderRadius: size / 2 },
        { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  bar: { height: 8, borderRadius: 3, backgroundColor: colors.surface3, overflow: 'hidden' },
  thin: { height: 6 },
  fill: { height: '100%', borderRadius: 3 },
  ring: { alignItems: 'center', justifyContent: 'center' },
  ringSvg: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
  ringLabel: { alignItems: 'center' },
  steps: { flexDirection: 'row', gap: 6 },
  step: { flex: 1, height: 5, borderRadius: 2, backgroundColor: colors.surface3 },
  stepOn: { backgroundColor: colors.primary },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: { height: 8, borderRadius: 2 },
  spinner: { borderWidth: 2.5, borderColor: colors.surface3, borderTopColor: colors.teal, flexShrink: 0 },
});
