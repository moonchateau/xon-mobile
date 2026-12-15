import { Children, cloneElement, isValidElement, useState, type ReactElement, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Star } from 'lucide-react-native';

import { colors } from '@/theme/tokens';
import { NORMAL_LH, Txt, useTextStyle } from './Txt';

type AvatarProps = {
  name?: string;
  color?: string;
  size?: number;
  /** `.avatar.sq` — rounded square (brands). */
  square?: boolean;
  /** Set by `Avatars`: overlap the previous avatar with a surface-coloured ring. */
  stacked?: 'first' | 'rest';
  style?: StyleProp<ViewStyle>;
};

/** `.avatar` — coloured circle (or square) with up to two initials. */
export function Avatar({ name = '?', color = '#7C5CFF', size = 40, square, stacked, style }: AvatarProps) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, backgroundColor: color, borderRadius: square ? size * 0.28 : size / 2 },
        stacked && styles.ring,
        stacked === 'rest' && styles.overlap,
        style,
      ]}>
      <Txt w={800} size={size * 0.38} ls={-0.02} color="white">
        {initials}
      </Txt>
    </View>
  );
}

/** `.avatars` — overlapping row of avatars. */
export function Avatars({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const list = Children.toArray(children).filter(isValidElement) as ReactElement<AvatarProps>[];
  return <View style={[styles.avatars, style]}>{list.map((c, i) => cloneElement(c, { stacked: i === 0 ? 'first' : 'rest' }))}</View>;
}

/** `.stars` — 5-star rating; pass `onChange` to make it tappable (`large` spreads them out). */
export function Stars({ value = 0, size = 14, onChange, large }: { value?: number; size?: number; onChange?: (v: number) => void; large?: boolean }) {
  const box = useStarBox(size);
  return (
    <View style={[styles.stars, large && styles.starsLg]}>
      {[1, 2, 3, 4, 5].map((i) => {
        const on = i <= Math.round(value);
        const icon = on ? (
          <Star size={size} color={colors.primary} fill={colors.primary} strokeWidth={0} />
        ) : (
          <Star size={size} color={colors.control} fill="none" strokeWidth={1.8} />
        );
        return onChange ? (
          <StarButton key={i} label={`${i} bintang`} onPress={() => onChange(i)}>
            <View style={box}>{icon}</View>
          </StarButton>
        ) : (
          <View key={i} style={box}>
            {icon}
          </View>
        );
      })}
    </View>
  );
}

/**
 * Each star is an inline <svg> in a <span>/<button>, so it sits on the text
 * baseline of the inherited font: the box is the icon plus the font's descent
 * (18px stars in 15px text → 22px tall), with half-leading when a line-height is set.
 */
function useStarBox(size: number): ViewStyle {
  const t = useTextStyle();
  const half = t.lh ? (t.lh * t.size - t.size * NORMAL_LH) / 2 : 0;
  const above = Math.max(size, Math.round(t.size * 0.96875) + half);
  const below = Math.round(t.size * 0.2421875) + half;
  return { height: above + below, paddingTop: above - size };
}

/** `.stars button:active { transform: scale(1.25) }` with a 0.15s transition. */
function StarButton({ children, label, onPress }: { children: ReactNode; label: string; onPress: () => void }) {
  const s = useState(() => new Animated.Value(1))[0];
  const to = (v: number) => Animated.timing(s, { toValue: v, duration: 150, useNativeDriver: true }).start();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} onPressIn={() => to(1.25)} onPressOut={() => to(1)}>
      <Animated.View style={{ transform: [{ scale: s }] }}>{children}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' },
  ring: { borderWidth: 2, borderColor: colors.surface },
  overlap: { marginLeft: -8 },
  avatars: { flexDirection: 'row' },
  stars: { flexDirection: 'row', gap: 2 },
  starsLg: { gap: 10 },
});
