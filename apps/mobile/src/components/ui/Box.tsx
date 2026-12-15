import { Children, Fragment, isValidElement, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { colors } from '@/theme/tokens';

type RowProps = ViewProps & {
  /** Default 10, like `.row`. */
  gap?: number;
  /** `.row.top` — align to the top instead of centre. */
  top?: boolean;
  /** `.between` */
  between?: boolean;
  wrap?: boolean;
};

/** `.row` — horizontal flex, centred, 10px gap. */
export function Row({ gap = 10, top, between, wrap, style, ...rest }: RowProps) {
  return (
    <View
      {...rest}
      style={[{ flexDirection: 'row', alignItems: top ? 'flex-start' : 'center', gap }, between && styles.between, wrap && styles.wrap, style]}
    />
  );
}

/**
 * Emulates `display: inline-flex`: the child keeps its own width in a column
 * (no stretching) and is centred by a row's `alignItems` like any other item.
 */
export function Inline({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.inline, style]}>{children}</View>;
}

/** Placement keys (position, margins, flex, alignSelf) that belong on a wrapper like `Inline`. */
const PLACE = ['margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical', 'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'position', 'top', 'left', 'right', 'bottom', 'zIndex'] as const;

/** Splits a style into [placement for the wrapper, the rest for the element]. */
export function splitPlacement(style: StyleProp<ViewStyle>): [ViewStyle, ViewStyle] {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = { ...flat };
  for (const k of PLACE) {
    if (flat[k] !== undefined) {
      outer[k] = flat[k];
      delete inner[k];
    }
  }
  return [outer as ViewStyle, inner as ViewStyle];
}

/** `.grow` — takes the remaining width and lets its text shrink. */
export function Grow({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[styles.grow, style]} />;
}

/** `.stack` (12px) / `.stack-sm` (8px) — vertical list with even spacing. */
export function Stack({ gap = 12, style, ...rest }: ViewProps & { gap?: number }) {
  return <View {...rest} style={[{ gap }, style]} />;
}

/** `.divider` */
export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

/** Flattens fragments and drops null/false so separators land between real items. */
function items(children: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  Children.forEach(children, (c) => {
    if (c == null || typeof c === 'boolean') return;
    if (isValidElement<{ children?: ReactNode }>(c) && c.type === Fragment) out.push(...items(c.props.children));
    else out.push(c);
  });
  return out;
}

/**
 * Puts a 1px line between items: `.list-item + .list-item`, `.check-item + .check-item`
 * (solid) and `.check-row + .check-row` (dashed).
 */
export function Divided({ children, dashed, color = colors.line }: { children: ReactNode; dashed?: boolean; color?: string }) {
  return (
    <>
      {items(children).map((c, i) =>
        i === 0 ? (
          <Fragment key={i}>{c}</Fragment>
        ) : dashed ? (
          <Fragment key={i}>
            <DashedLine color={color} />
            {c}
          </Fragment>
        ) : (
          <View key={i} style={[styles.sep, { borderTopColor: color }]}>
            {c}
          </View>
        ),
      )}
    </>
  );
}

/**
 * A 1px dashed rule. RN can't dash a single border side on every platform, so
 * this clips the top edge of a fully dashed box.
 */
export function DashedLine({ color = colors.line, style }: { color?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.dashClip, style]}>
      <View style={[styles.dashBox, { borderColor: color }]} />
    </View>
  );
}

/**
 * CSS grid with equal columns (`.info-grid`, `.stat-grid`, `.select-grid`,
 * `.cat-grid`, `.thumb-grid`). Each cell stretches to the row height.
 */
export function Grid({ cols, gap = 10, rowGap, children, style }: { cols: number; gap?: number; rowGap?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const list = items(children);
  const rows: ReactNode[][] = [];
  for (let i = 0; i < list.length; i += cols) rows.push(list.slice(i, i + cols));
  return (
    <View style={[{ gap: rowGap ?? gap }, style]}>
      {rows.map((r, i) => (
        <View key={i} style={[styles.gridRow, { gap }]}>
          {Array.from({ length: cols }, (_, j) => (
            <View key={j} style={styles.cell}>
              {r[j] ?? null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

type PressyProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle> | ((pressed: boolean) => StyleProp<ViewStyle>);
  children?: ReactNode | ((pressed: boolean) => ReactNode);
  /** `:active { transform: scale(…) }` — 1 for none. */
  pressedScale?: number;
  /** CSS transition length in ms. */
  duration?: number;
};

/**
 * A button that eases to a smaller scale while pressed, like the mockup's
 * `:active { transform: scale(…) }` with a CSS transition. `style` and
 * `children` may be functions of the pressed state (for `:active` colours).
 */
export function Pressy({ style, children, pressedScale = 0.97, duration = 120, onPressIn, onPressOut, ...rest }: PressyProps) {
  const [pressed, setPressed] = useState(false);
  const scale = useState(() => new Animated.Value(1))[0];
  const to = (v: number) => Animated.timing(scale, { toValue: v, duration, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  const s = typeof style === 'function' ? style(pressed) : style;
  const flat = (StyleSheet.flatten(s) ?? {}) as Obj;
  // Layout props stay on the Pressable; the animated view fills it.
  return (
    <Pressable
      {...rest}
      accessibilityRole={rest.accessibilityRole ?? 'button'}
      onPressIn={(e) => {
        setPressed(true);
        if (pressedScale !== 1) to(pressedScale);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        if (pressedScale !== 1) to(1);
        onPressOut?.(e);
      }}
      style={pick(flat, OUTER)}>
      <Animated.View style={[omit(flat, OUTER), pressedScale !== 1 && { transform: [{ scale }] }]}>{typeof children === 'function' ? children(pressed) : children}</Animated.View>
    </Pressable>
  );
}

const OUTER = ['margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical', 'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'width', 'minWidth', 'maxWidth', 'position', 'top', 'left', 'right', 'bottom', 'zIndex'] as const;
type Obj = Record<string, unknown>;
function pick(o: Obj, keys: readonly string[]): ViewStyle {
  const r: Obj = {};
  for (const k of keys) if (o[k] !== undefined) r[k] = o[k];
  return r as ViewStyle;
}
function omit(o: Obj, keys: readonly string[]): ViewStyle {
  const r: Obj = { ...o };
  for (const k of keys) delete r[k];
  // The inner view fills the Pressable when the outer one was sized.
  if (o.width !== undefined || o.flex !== undefined || o.flexGrow !== undefined || o.alignSelf === 'stretch') r.flexGrow = 1;
  return r as ViewStyle;
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row' },
  between: { justifyContent: 'space-between' },
  wrap: { flexWrap: 'wrap' },
  grow: { flex: 1, minWidth: 0 },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 14 },
  sep: { borderTopWidth: 1 },
  dashClip: { height: 1, overflow: 'hidden' },
  dashBox: { height: 3, marginHorizontal: -1, borderWidth: 1, borderStyle: 'dashed' },
  gridRow: { flexDirection: 'row', alignItems: 'stretch' },
  cell: { flex: 1, flexBasis: 0, minWidth: 0 },
});
