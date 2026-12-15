import { Children, createContext, use, useMemo, type ComponentType, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { colors, type ColorName } from '@/theme/tokens';
import { fontFamilyFor, toWeight, type Weight } from '@/theme/fonts';
import { type, type TypeName } from '@/theme/typography';

/** Text style a parent hands down to nested text, like CSS inheritance. */
export type TextInherit = { size: number; weight: Weight; color: string; pixel: boolean; ls?: number; lh?: number };

const BODY: TextInherit = { size: type.body.size, weight: type.body.weight, color: colors.ink, pixel: false };
const TextCtx = createContext<TextInherit>(BODY);

/** Resolves a token name (`'muted'`) or passes a colour string through. */
export const resolveColor = (c: ColorName | (string & {})) => (colors as Record<string, string>)[c] ?? c;

export type InheritProps = {
  size?: number;
  w?: Weight;
  color?: ColorName | (string & {});
  pixel?: boolean;
  ls?: number;
  lh?: number;
  children?: ReactNode;
};

/**
 * Sets the text style for everything inside, like a CSS class on a wrapper
 * (`<div class="xs muted bold">`). Nested `Txt` and `Ic` pick it up unless
 * they set their own.
 */
export function Inherit({ size, w, color, pixel, ls, lh, children }: InheritProps) {
  const parent = use(TextCtx);
  const value = useMemo<TextInherit>(
    () => ({
      size: size ?? parent.size,
      weight: w ?? parent.weight,
      color: color ? resolveColor(color) : parent.color,
      pixel: pixel ?? parent.pixel,
      ls: ls ?? parent.ls,
      lh: lh ?? parent.lh,
    }),
    [parent, size, w, color, pixel, ls, lh],
  );
  return <TextCtx value={value}>{children}</TextCtx>;
}

/** The inherited text style (colour, size…), e.g. for icons that follow `currentColor`. */
export const useTextStyle = () => use(TextCtx);

export type TxtProps = TextProps & {
  /** Type-scale preset from styles.css (`h1`, `h2`, `small`, `px`…). Without it, text inherits from its parent. */
  v?: TypeName;
  /** Font weight; overrides the preset. */
  w?: Weight;
  size?: number;
  /** Token name (`'muted'`, `'teal'`…) or any colour string. */
  color?: ColorName | (string & {});
  /** Use the Silkscreen pixel font. */
  pixel?: boolean;
  /** letter-spacing in em, like the CSS. */
  ls?: number;
  /** line-height as a multiple of the font size. */
  lh?: number;
  center?: boolean;
  /**
   * CSS line-box strut: inline text inside a block keeps at least the block's
   * line height (`<b class="small">` in a 16px div gets ~19.4px lines, not 15px).
   * `true` = a 16px body parent, or pass the parent's font size.
   */
  strut?: boolean | number;
};

/** Inter's `line-height: normal` (ascender + descender, no line gap). */
export const NORMAL_LH = 1.21;
const ASC = 0.96875;
const DESC = 0.2421875;

/**
 * Line box of inline text inside a `parent`-px block. Browsers round the
 * strut's ascent and descent separately (16px Inter → 16 + 4 = 20px), and the
 * text sits on the strut's baseline, so shift the glyphs down to match.
 */
function strutStyle(parent: number, t: TextInherit): TextStyle {
  const a = Math.round(parent * ASC);
  const box = a + Math.round(parent * DESC);
  const own = (t.lh ?? NORMAL_LH) * t.size;
  if (own >= box) return {};
  const baseline = (box - t.size * NORMAL_LH) / 2 + t.size * ASC;
  return { lineHeight: box, position: 'relative', top: a - baseline };
}

/**
 * The only text primitive in the app. It maps weight → font family (needed for
 * custom fonts on Android), converts em letter-spacing, and inherits size,
 * weight and colour from the nearest `Txt` / `Inherit` like CSS does
 * (default: body text in ink). A `fontWeight` / `fontSize` in `style` is honoured.
 */
export function Txt({ v, w, size, color, pixel, ls, lh, center, strut, style, children, ...rest }: TxtProps) {
  const parent = use(TextCtx);
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const { fontWeight, fontSize, color: styleColor, ...restStyle } = flat;

  // A preset resets the inherited style (like a class that sets every property); otherwise inherit.
  const preset = v ? (type[v] as { size: number; weight: Weight; pixel?: boolean; ls?: number; lh?: number }) : null;
  const base: TextInherit = preset
    ? { size: preset.size, weight: preset.weight, pixel: preset.pixel ?? false, ls: preset.ls, lh: preset.lh, color: parent.color }
    : parent;

  const resolved: TextInherit = {
    size: fontSize ?? size ?? base.size,
    weight: fontWeight != null ? toWeight(fontWeight) : (w ?? base.weight),
    pixel: pixel ?? base.pixel,
    ls: ls ?? base.ls,
    lh: lh ?? base.lh,
    color: color ? resolveColor(color) : ((styleColor as string | undefined) ?? base.color),
  };

  return (
    <Text
      {...rest}
      style={[
        styles.base,
        {
          fontFamily: fontFamilyFor(resolved.weight, resolved.pixel),
          fontSize: resolved.size,
          color: resolved.color,
        },
        resolved.ls != null && { letterSpacing: resolved.ls * resolved.size },
        resolved.lh != null && { lineHeight: resolved.lh * resolved.size },
        strut != null && strut !== false && strutStyle(strut === true ? 16 : strut, resolved),
        center && styles.center,
        restStyle,
      ]}>
      <TextCtx value={resolved}>{children}</TextCtx>
    </Text>
  );
}

export type IconComponent = ComponentType<{ size?: number; color?: string; strokeWidth?: number; fill?: string }>;

/**
 * True if `n` is only text: a string, a number, or several of them
 * (`Dalam radius · {d} m` is three children). Kit components wrap such children
 * in <Txt>; bare text inside a View crashes on Android ("Text strings must be
 * rendered within a <Text> component"), though the web build only warns.
 */
export function isTextLike(n: ReactNode): boolean {
  if (typeof n === 'string' || typeof n === 'number') return true;
  if (!Array.isArray(n)) return false;
  const parts = Children.toArray(n);
  return parts.length > 0 && parts.every((c) => typeof c === 'string' || typeof c === 'number');
}

/** A lucide icon that follows the surrounding text colour (CSS `currentColor`). */
export function Ic({ icon: Icon, size = 16, color, strokeWidth, fill }: { icon: IconComponent; size?: number; color?: ColorName | (string & {}); strokeWidth?: number; fill?: string }) {
  const t = use(TextCtx);
  // Only pass what's set: an explicit `fill={undefined}` overrides lucide's `fill="none"`
  // and react-native-svg then fills closed shapes (clock face, map pin) black.
  const extra = { ...(strokeWidth != null ? { strokeWidth } : null), ...(fill != null ? { fill } : null) };
  return <Icon size={size} color={color ? resolveColor(color) : t.color} {...extra} />;
}

const styles = StyleSheet.create({
  base: Platform.select({
    android: { includeFontPadding: false },
    default: {},
  }) as TextStyle,
  center: { textAlign: 'center' },
});
