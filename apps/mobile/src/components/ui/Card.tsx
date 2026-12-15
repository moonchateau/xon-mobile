import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { bannerInk, colors, radius, type ColorName } from '@/theme/tokens';
import { Pressy } from './Box';
import { Inherit, Ic, Txt, type IconComponent, isTextLike } from './Txt';

type Outline = 'primary' | 'teal' | 'danger';
const OUTLINE: Record<Outline, string> = { primary: colors.primary100, teal: colors.teal300, danger: colors.danger300 };

export type CardProps = {
  children?: ReactNode;
  /** `.card.flat` — surface-2, no border. */
  flat?: boolean;
  /** `.card.outline-*` — 2px tinted border. */
  outline?: Outline;
  /** `.card.row` — lay children out horizontally (10px gap). */
  row?: boolean;
  /** Makes it a `.card.tap`: shrinks to 0.985 and darkens the border while pressed. */
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** `.card` — surface panel, 14px radius, 16px padding, 1px line border. */
export function Card({ children, flat, outline, row, onPress, disabled, accessibilityLabel, style }: CardProps) {
  const base: StyleProp<ViewStyle> = [
    styles.card,
    flat && styles.flat,
    outline && { borderWidth: 2, borderColor: OUTLINE[outline] },
    row && styles.row,
  ];
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressy
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      pressedScale={0.985}
      style={(pressed) => [base, pressed && styles.pressed, style]}>
      {children}
    </Pressy>
  );
}

/** `.glass` — translucent panel used inside heroes. */
export function Glass({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.glass, style]}>{children}</View>;
}

export type BannerTone = keyof typeof bannerInk;
const BANNER_BG: Record<BannerTone, ColorName> = {
  warning: 'warning50',
  info: 'info50',
  success: 'success50',
  primary: 'primary50',
  teal: 'teal50',
  danger: 'danger50',
};

/**
 * `.banner.*` — tinted notice. Strings become 13px text in the banner's ink;
 * other children inherit that style (use `Txt` / `Ic`).
 */
export function Banner({ tone = 'info', icon, children, column, style }: { tone?: BannerTone; icon?: IconComponent; children?: ReactNode; column?: boolean; style?: StyleProp<ViewStyle> }) {
  const ink = bannerInk[tone];
  return (
    <View style={[styles.banner, { backgroundColor: colors[BANNER_BG[tone]] }, column && styles.bannerCol, style]}>
      <Inherit size={13} w={500} lh={1.45} color={ink}>
        {icon ? (
          <View style={styles.bannerIc}>
            <Ic icon={icon} size={18} />
          </View>
        ) : null}
        {isTextLike(children) ? <Txt style={styles.bannerText}>{children}</Txt> : children}
      </Inherit>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
  },
  flat: { backgroundColor: colors.surface2, borderColor: 'transparent' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pressed: { borderColor: colors.surface3 },
  glass: {
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassLine,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  banner: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  bannerCol: { flexDirection: 'column', gap: 4 },
  // The icon sits on the first text line (18px icon on a ~19px line).
  bannerIc: { paddingTop: 0.5 },
  bannerText: { flex: 1 },
});
