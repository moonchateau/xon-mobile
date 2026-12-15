import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BadgeCheck } from 'lucide-react-native';

import { LEVELS, levelOf } from '@xon/shared/mock';
import type { Brand, LevelId } from '@xon/shared/types';
import { colors, scene, type ColorName } from '@/theme/tokens';
import { Inline, Pressy, splitPlacement } from './Box';
import { Ic, Inherit, Txt, type IconComponent, isTextLike } from './Txt';

export type BadgeTone = 'primary' | 'teal' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'solidDanger';
const TONE: Record<BadgeTone, { bg: ColorName; fg: ColorName }> = {
  primary: { bg: 'primary50', fg: 'primary' },
  teal: { bg: 'teal50', fg: 'teal' },
  success: { bg: 'success50', fg: 'success' },
  warning: { bg: 'warning50', fg: 'warning' },
  danger: { bg: 'danger50', fg: 'danger' },
  info: { bg: 'info50', fg: 'info' },
  neutral: { bg: 'surface3', fg: 'ink2' },
  solidDanger: { bg: 'danger', fg: 'dangerInk' },
};

/** `.badge.*` — small rounded label (11px bold). `solidDanger` is the pixel "BAD BRAND" style. */
export function Badge({ tone = 'neutral', icon, children, style }: { tone?: BadgeTone; icon?: IconComponent; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = TONE[tone];
  const solid = tone === 'solidDanger';
  const [place, own] = splitPlacement(style);
  return (
    <Inline style={place}>
      <View style={[styles.badge, { backgroundColor: colors[t.bg] }, own]}>
        <Inherit size={11} w={700} color={t.fg} pixel={solid || undefined} ls={solid ? 0.04 : undefined}>
          {icon ? <Ic icon={icon} size={12} /> : null}
          {isTextLike(children) ? <Txt numberOfLines={1}>{children}</Txt> : children}
        </Inherit>
      </View>
    </Inline>
  );
}

/** Status → label + tone, copied from `STATUS` in ui.jsx. */
const STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  berjalan: { label: 'Dikerjakan', tone: 'info' },
  ditinjau: { label: 'Ditinjau', tone: 'warning' },
  ditolak: { label: 'Ditolak', tone: 'danger' },
  sengketa: { label: 'Sengketa', tone: 'danger' },
  selesai: { label: 'Selesai', tone: 'success' },
  aktif: { label: 'Tayang', tone: 'success' },
  draf: { label: 'Draf', tone: 'neutral' },
  ditinjau_admin: { label: 'Ditinjau Admin', tone: 'warning' },
  takedown: { label: 'Diturunkan', tone: 'danger' },
  lolos: { label: 'Terverifikasi', tone: 'success' },
  diproses: { label: 'Diproses', tone: 'warning' },
  belum: { label: 'Belum verifikasi', tone: 'neutral' },
  terbuka: { label: 'Terbuka', tone: 'warning' },
  diblokir: { label: 'Diblokir', tone: 'danger' },
  aman: { label: 'Aman', tone: 'success' },
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const s = STATUS[status] ?? { label: status, tone: 'neutral' as const };
  return <Badge tone={s.tone}>{label ?? s.label}</Badge>;
}

/** `.tag` — icon + 12px meta text (location, deadline, duration). */
export function Tag({ icon, children, style }: { icon?: IconComponent; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.tag, style]}>
      <Inherit size={12} w={600} color="ink2">
        {icon ? <Ic icon={icon} size={13} /> : null}
        {isTextLike(children) || Array.isArray(children) ? <Txt>{children}</Txt> : children}
      </Inherit>
    </View>
  );
}

/** `.tier` — Bronze/Silver/Gold/Platinum pill in the pixel font. Pass `xp` or `level`. */
export function Tier({ xp, level, short, style }: { xp?: number; level?: LevelId; short?: boolean; style?: StyleProp<ViewStyle> }) {
  const l = level ? LEVELS.find((x) => x.id === level)! : levelOf(xp ?? 0);
  const c = colors[l.id];
  const [place, own] = splitPlacement(style);
  return (
    <Inline style={place}>
      <View style={[styles.tier, { borderColor: c, backgroundColor: scene.tierBg[l.id] }, own]}>
        <Txt pixel size={11} w={400} ls={0.04} color={c} numberOfLines={1}>
          {short ? l.emoji : `${l.emoji} ${l.name}`}
        </Txt>
      </View>
    </Inline>
  );
}

/** `.xp` — "+40 XP" in teal pixel type. */
export function XpTag({ xp }: { xp: number }) {
  return (
    <Txt pixel size={12} w={400} ls={0.02} color="teal">
      +{xp} XP
    </Txt>
  );
}

/** `.chip` — filter pill; `active` turns it yellow. */
export function Chip({ active, onPress, icon, children, style }: { active?: boolean; onPress?: () => void; icon?: IconComponent; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressy
      onPress={onPress}
      pressedScale={1}
      accessibilityState={{ selected: !!active }}
      style={[styles.chip, active && styles.chipOn, style]}>
      <Inherit size={13} w={600} color={active ? 'primaryInk' : 'ink2'}>
        {icon ? <Ic icon={icon} size={15} /> : null}
        {isTextLike(children) || Array.isArray(children) ? <Txt numberOfLines={1}>{children}</Txt> : children}
      </Inherit>
    </Pressy>
  );
}

/**
 * `.chips` — a horizontally scrolling row that bleeds to the screen edges
 * (inside a 16px-padded screen). `wrap` lays them out in lines instead.
 */
export function Chips({ children, wrap, style }: { children: ReactNode; wrap?: boolean; style?: StyleProp<ViewStyle> }) {
  if (wrap) return <View style={[styles.chipsWrap, style]}>{children}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.chipsScroll, style]}
      contentContainerStyle={styles.chipsInner}>
      {children}
    </ScrollView>
  );
}

/** Brand name + teal verified check, or the "BAD BRAND" label. */
export function BrandName({ brand, size = 'small', showBad = true }: { brand?: Brand | null; size?: 'small' | 'xs' | 'h3'; showBad?: boolean }) {
  if (!brand) return null;
  const fs = size === 'xs' ? 11.5 : 12.5;
  return (
    <View style={styles.brand}>
      <Txt {...(size === 'h3' ? { v: 'h3' as const } : { size: fs, w: 700 as const })} numberOfLines={1} style={styles.shrink}>
        {brand.name}
      </Txt>
      {brand.kyb?.status === 'lolos' && !brand.badBrand ? <BadgeCheck size={14} color={colors.teal} /> : null}
      {showBad && brand.badBrand ? (
        <Badge tone="solidDanger" style={styles.badBrand}>
          <Txt size={9}>BAD BRAND</Txt>
        </Badge>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 24,
    paddingHorizontal: 8,
    borderRadius: 7,
  },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tier: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 24,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1.5,
  },
  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipsScroll: { marginHorizontal: -16, flexGrow: 0 },
  chipsInner: { gap: 8, paddingHorizontal: 16, paddingVertical: 2 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 0, flexShrink: 1 },
  shrink: { flexShrink: 1 },
  badBrand: { height: 18, paddingHorizontal: 5 },
});
