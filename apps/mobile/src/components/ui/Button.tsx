import type { ComponentType, ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, depth } from '@/theme/tokens';
import { Inline, splitPlacement } from './Box';
import { Txt } from './Txt';

export type ButtonVariant =
  | 'primary'
  | 'teal'
  | 'success'
  | 'danger'
  | 'soft'
  | 'softTeal'
  | 'ghost'
  | 'dangerSoft';

type IconLike = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export type ButtonProps = {
  title?: string;
  children?: ReactNode;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  block?: boolean;
  disabled?: boolean;
  icon?: IconLike;
  /** Icon after the label instead of before. */
  iconRight?: IconLike;
  /** Icon size (default 18, or 16 for `sm`). */
  iconSize?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** Background, text colour and 3D base colour for each `.btn-*` class. */
const V: Record<ButtonVariant, { bg: string; fg: string; base?: string; border?: string }> = {
  primary: { bg: colors.primary, fg: colors.primaryInk, base: depth.primary },
  teal: { bg: colors.teal, fg: colors.tealInk, base: depth.teal },
  success: { bg: colors.success, fg: colors.successInk, base: depth.success },
  danger: { bg: colors.danger, fg: colors.dangerInk, base: depth.danger },
  soft: { bg: colors.primary50, fg: colors.primary },
  softTeal: { bg: colors.teal50, fg: colors.teal },
  ghost: { bg: colors.surface2, fg: colors.ink, border: colors.line },
  dangerSoft: { bg: colors.danger50, fg: colors.danger },
};

/**
 * `.btn` — the mockup's chunky 3D button. Solid variants sit on a darker
 * base (`box-shadow: 0 4px 0`) and sink 2px when pressed; soft/ghost
 * variants shrink slightly instead.
 */
export function Button({
  title,
  children,
  variant = 'primary',
  size = 'md',
  block,
  disabled,
  icon: Icon,
  iconRight: IconRight,
  iconSize: iconSizeProp,
  onPress,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const v = V[variant];
  const sm = size === 'sm';
  const solid = !!v.base;
  // `.btn.sm.btn-primary` etc. use a neutral 3px base instead of the coloured 4px one.
  const baseColor = sm ? depth.neutral : v.base;
  const lift = sm ? 3 : 4;
  const fontSize = sm ? 13 : 15;
  const iconSize = iconSizeProp ?? (sm ? 16 : 18);

  const label =
    children ?? (title != null ? (
      <Txt w={700} size={fontSize} color={v.fg} numberOfLines={1}>
        {title}
      </Txt>
    ) : null);

  const [place, own] = block ? [undefined, style] : splitPlacement(style);
  // A button sized by flex (e.g. `flex: 1` in a ButtonRow) fills its wrapper.
  const grows = !!place && (Number(place.flex) > 0 || Number(place.flexGrow) > 0);
  const button = (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.btn,
        sm ? styles.sm : styles.md,
        { backgroundColor: v.bg },
        v.border && { borderWidth: 1, borderColor: v.border },
        block && styles.block,
        // Pressed: the face sinks 2px and the base shrinks to 2px (small buttons keep their 3px base, as in the CSS).
        solid && !disabled && { boxShadow: `0px ${pressed && !sm ? 2 : lift}px 0px ${baseColor}` },
        solid && pressed && !disabled && { transform: [{ translateY: 2 }] },
        !solid && pressed && !disabled && { transform: [{ scale: 0.97 }] },
        disabled && styles.disabled,
        own,
        grows && styles.grow,
      ]}>
      {Icon ? <Icon size={iconSize} color={v.fg} strokeWidth={2.2} /> : null}
      {typeof label === 'string' ? (
        <Txt w={700} size={fontSize} color={v.fg}>
          {label}
        </Txt>
      ) : (
        label
      )}
      {IconRight ? <IconRight size={iconSize} color={v.fg} strokeWidth={2.2} /> : null}
    </Pressable>
  );
  // `.btn` is inline-flex: content-sized unless `block`.
  return block ? button : <Inline style={place}>{button}</Inline>;
}

/** Row container for side-by-side buttons (`.row` with `gap: 10`). */
export function ButtonRow({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  md: { height: 50, paddingHorizontal: 20, borderRadius: 12 },
  sm: { height: 38, paddingHorizontal: 14, borderRadius: 10 },
  block: { alignSelf: 'stretch' },
  grow: { flexGrow: 1 },
  disabled: { opacity: 0.4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
