import { router, type Href } from 'expo-router';
import type { ReactNode, RefObject } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance, type StyleProp, type ViewStyle } from 'react-native';
import { ArrowLeft, Plus } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, ctaFade, depth } from '@/theme/tokens';
import { Pressy } from './Box';
import { Txt, type IconComponent } from './Txt';

export type ScreenProps = {
  children?: ReactNode;
  /** Sticky header (usually a `TopBar`). It stays put while the content scrolls, like `position: sticky`. */
  topBar?: ReactNode;
  /** Pinned below the content (usually a `CtaBar`, which floats over it). */
  footer?: ReactNode;
  /** Bottom padding: `nav` = `.pb-nav` (24), `cta` = `.pb-cta` (110, clears a CtaBar), or a number. */
  bottom?: 'nav' | 'cta' | number;
  /** `.pad` — 16px side padding on the content. */
  pad?: boolean;
  /** Colour behind the status bar (`useStatusBar` in the mockup). */
  statusBarBg?: string;
  /** Set false for screens that lay themselves out (e.g. a full-height success screen). */
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  scrollRef?: RefObject<ScrollViewInstance | null>;
};

/**
 * One phone screen: status-bar strip, scrolling content (`.screen`) with an
 * optional sticky top bar, and an optional footer.
 */
export function Screen({ children, topBar, footer, bottom, pad, statusBarBg = colors.bg, scroll = true, contentStyle, scrollRef }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const pb = bottom === 'nav' ? 24 : bottom === 'cta' ? 110 + insets.bottom : (bottom ?? 0);
  return (
    <View style={styles.screen}>
      <View style={{ height: insets.top, backgroundColor: statusBarBg }} />
      {scroll ? (
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: pb, flexGrow: 1 }}
          stickyHeaderIndices={topBar ? [0] : undefined}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {topBar ?? null}
          <View style={[pad && styles.pad, contentStyle]}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[styles.flex, { paddingBottom: pb }]}>
          {topBar}
          <View style={[styles.flex, pad && styles.pad, contentStyle]}>{children}</View>
        </View>
      )}
      {footer}
    </View>
  );
}

/** Back navigation like the mockup: explicit handler, explicit target, history, or home. */
export function goBack({ onBack, backTo }: { onBack?: () => void; backTo?: string } = {}) {
  if (onBack) return onBack();
  if (backTo) return router.navigate(backTo as Href);
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * `.topbar` — back button, title, right-hand actions. `surface` adds a panel
 * background with a bottom line; `clear` floats transparently over a hero
 * (render it inside the content instead of as `Screen.topBar`).
 */
export function TopBar({ title, back = true, right, variant, onBack, backTo }: { title?: ReactNode; back?: boolean; right?: ReactNode; variant?: 'surface' | 'clear'; onBack?: () => void; backTo?: string }) {
  return (
    <View style={[styles.topbar, variant === 'surface' && styles.topbarSurface, variant === 'clear' && styles.topbarClear]}>
      {back ? <IconButton icon={ArrowLeft} size={21} solid={variant === 'clear'} label="Kembali" onPress={() => goBack({ onBack, backTo })} /> : null}
      <Txt v="topbar" numberOfLines={1} style={[styles.title, { paddingLeft: back ? 0 : 6 }]}>
        {title}
      </Txt>
      {right}
    </View>
  );
}

/** `.icon-btn` — 40px square icon button; `solid` gives it a panel; `dot` shows the red unread dot. */
export function IconButton({ icon: Icon, size = 20, solid, dot, label, onPress, color = colors.ink }: { icon: IconComponent; size?: number; solid?: boolean; dot?: boolean; label: string; onPress?: () => void; color?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, solid && styles.iconBtnSolid, pressed && !solid && styles.iconBtnPressed]}>
      <Icon size={size} color={color} />
      {dot ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

export type NavItem = { key: string; label: string; icon: IconComponent; active?: boolean; badge?: number; onPress: () => void };

/**
 * `.bottomnav` — tab bar. Brand screens put the yellow "+" (`.nav-fab`) in
 * the middle: pass `fab`, it's inserted after the first half of the items.
 */
export function BottomNav({ items, fab }: { items: NavItem[]; fab?: { label: string; onPress: () => void } }) {
  const insets = useSafeAreaInsets();
  const half = Math.ceil(items.length / 2);
  const cells = items.map((it) => <NavCell key={it.key} item={it} />);
  if (fab) cells.splice(half, 0, <NavFab key="fab" {...fab} />);
  return <View style={[styles.nav, { paddingBottom: 10 + insets.bottom }]}>{cells}</View>;
}

function NavCell({ item }: { item: NavItem }) {
  const { icon: Icon, active, badge } = item;
  const c = active ? colors.primary : colors.muted;
  return (
    <Pressable accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{ selected: !!active }} onPress={item.onPress} style={styles.navItem}>
      <Icon size={22} color={c} strokeWidth={active ? 2.4 : 1.9} />
      <Txt size={10.5} w={600} color={c}>
        {item.label}
      </Txt>
      {badge ? (
        <View style={styles.navBadge}>
          <Txt size={10} w={700} color="white">
            {badge}
          </Txt>
        </View>
      ) : null}
    </Pressable>
  );
}

function NavFab({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <View style={styles.navItem}>
      <Pressy
        onPress={onPress}
        accessibilityLabel={label}
        pressedScale={1}
        duration={80}
        style={(pressed) => [styles.fab, { boxShadow: `0px ${pressed ? 2 : 4}px 0px ${depth.primary}` }, pressed && styles.fabDown]}>
        <Plus size={26} strokeWidth={2.8} color={colors.primaryInk} />
      </Pressy>
    </View>
  );
}

/** `.cta-bar` — bottom action bar that fades the content out behind it. */
export function CtaBar({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.cta, { paddingBottom: 14 + insets.bottom }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  pad: { paddingHorizontal: 16 },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    minHeight: 56,
    backgroundColor: colors.bg,
    zIndex: 10,
  },
  topbarSurface: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line },
  topbarClear: { backgroundColor: 'transparent', position: 'absolute', left: 0, right: 0, top: 0 },
  title: { flex: 1 },
  iconBtn: { width: 40, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  iconBtnSolid: { backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.line },
  iconBtnPressed: { backgroundColor: 'rgba(255, 255, 255, 0.06)' },
  dot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.danger,
    borderWidth: 2,
    borderColor: colors.surface2,
  },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 8,
    paddingHorizontal: 6,
    zIndex: 20,
  },
  navItem: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 4 },
  navBadge: {
    position: 'absolute',
    top: 0,
    left: '50%',
    marginLeft: 6,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  fab: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
    borderWidth: 4,
    borderColor: colors.surface,
  },
  fabDown: { transform: [{ translateY: 2 }] },
  cta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 14,
    paddingHorizontal: 16,
    backgroundImage: ctaFade,
    zIndex: 15,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
});
