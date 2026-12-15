import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Check, Minus, X } from 'lucide-react-native';

import type { AiAssist, AutoChecks as AutoCheckResult } from '@xon/shared/types';
import { colors, radius, type ColorName } from '@/theme/tokens';
import { Divided, Pressy } from './Box';
import { Banner } from './Card';
import { Ic, Inherit, Txt, type IconComponent, isTextLike } from './Txt';

/** `.section-head` — section title with an optional teal link (or any `right` content) on the right. */
export function SectionHead({ title, action, onAction, right, style }: { title: ReactNode; action?: string; onAction?: () => void; right?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.sectionHead, style]}>
      <Txt v="section" style={styles.shrink}>
        {title}
      </Txt>
      {action ? <Link onPress={onAction}>{action}</Link> : null}
      {right}
    </View>
  );
}

/** `.link` — teal 13px bold text button. */
export function Link({ children, onPress, size = 13 }: { children: ReactNode; onPress?: () => void; size?: number }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={8}>
      {({ pressed }) => (
        <Txt size={size} w={700} color="teal" style={pressed && styles.dim}>
          {children}
        </Txt>
      )}
    </Pressable>
  );
}

/** `.list-ic` — tinted 40px icon square at the start of a list row. */
export function ListIc({ icon, bg = 'surface2', color = 'ink', size = 40, iconSize = 20, children }: { icon?: IconComponent; bg?: ColorName | (string & {}); color?: ColorName | (string & {}); size?: number; iconSize?: number; children?: ReactNode }) {
  const c = (colors as Record<string, string>)[color] ?? color;
  return (
    <View style={[styles.listIc, { width: size, height: size, backgroundColor: (colors as Record<string, string>)[bg] ?? bg }]}>
      {icon ? <Ic icon={icon} size={iconSize} color={c} /> : <Inherit color={c}>{children}</Inherit>}
    </View>
  );
}

/** `.list-item` — a 14px-padded row (12px gap). Tappable when `onPress` is set. */
export function ListItem({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  if (!onPress) return <View style={[styles.listItem, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.listItem, pressed && styles.dim, style]}>
      {children}
    </Pressable>
  );
}

/** `.menu-group` — card of list rows with lines between them. */
export function MenuGroup({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.menuGroup, style]}>
      <Divided>{children}</Divided>
    </View>
  );
}

/** `.kv` — label / value pair, value right-aligned and bold. */
export function Kv({ k, v, color, style }: { k: ReactNode; v: ReactNode; color?: ColorName | (string & {}); style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.kv, style]}>
      <Txt size={13} w={600} color="muted">
        {k}
      </Txt>
      <Txt size={13} w={700} color={color} style={styles.kvV}>
        {v}
      </Txt>
    </View>
  );
}

/** `.bullet` — 20px marker square + 14px text. Stack several with `<Stack gap={8}>`. */
export function Bullet({ marker, bg = 'surface2', color = 'ink', children }: { marker: ReactNode; bg?: ColorName | (string & {}); color?: ColorName | (string & {}); children: ReactNode }) {
  return (
    <View style={styles.bullet}>
      <View style={[styles.bulletB, { backgroundColor: (colors as Record<string, string>)[bg] ?? bg }]}>
        <Inherit size={11} w={800} color={color}>
          {isTextLike(marker) ? <Txt>{marker}</Txt> : marker}
        </Inherit>
      </View>
      <Txt size={14} lh={1.5} color="ink2" style={styles.shrink}>
        {children}
      </Txt>
    </View>
  );
}

/** `.info-tile` — small key/value tile (use in `<Grid cols={2}>`). */
export function InfoTile({ k, v, icon, sub, style }: { k: ReactNode; v: ReactNode; icon?: IconComponent; /** Optional `.xs.muted.mt4` line under the value. */ sub?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.infoTile, style]}>
      <View style={styles.infoK}>
        <Inherit size={11.5} w={600} color="muted">
          {icon ? <Ic icon={icon} size={13} /> : null}
          <Txt>{k}</Txt>
        </Inherit>
      </View>
      <Txt size={14.5} w={800} style={styles.infoV}>
        {v}
      </Txt>
      {sub ? (
        <Txt v="xs" color="muted" style={styles.infoV}>
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

/** `.stat` — big number tile with an optional tinted icon (use in `<Grid cols={3}>`). */
export function Stat({ v, k, icon, iconBg = 'surface2', iconColor = 'ink', vSize = 20, onPress, style }: { vSize?: number; v: ReactNode; k: ReactNode; icon?: IconComponent; iconBg?: ColorName | (string & {}); iconColor?: ColorName | (string & {}); onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const body = (
    <>
      {icon ? (
        <View style={[styles.statIc, { backgroundColor: (colors as Record<string, string>)[iconBg] ?? iconBg }]}>
          <Ic icon={icon} size={16} color={iconColor} />
        </View>
      ) : null}
      <Txt size={vSize} w={800} ls={-0.02}>
        {v}
      </Txt>
      <Txt size={11.5} w={600} color="muted" style={styles.statK}>
        {k}
      </Txt>
    </>
  );
  if (!onPress) return <View style={[styles.stat, style]}>{body}</View>;
  return (
    <Pressy onPress={onPress} pressedScale={0.985} style={[styles.stat, style]}>
      {body}
    </Pressy>
  );
}

type TlState = 'done' | 'now' | 'fail' | undefined;
type TlItemProps = { state?: TlState; title: ReactNode; desc?: ReactNode; last?: boolean; children?: ReactNode };

/** `.timeline` — vertical line with square markers. */
export function Timeline({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const list = Children.toArray(children).filter(isValidElement) as ReactElement<TlItemProps>[];
  return (
    <View style={[styles.timeline, style]}>
      <View style={styles.tlLine} />
      {list.map((c, i) => cloneElement(c, { last: i === list.length - 1 }))}
    </View>
  );
}

/** `.tl-item` — `done` (green), `now` (yellow ring), `fail` (red) or pending. */
export function TlItem({ state, title, desc, last, children }: TlItemProps) {
  return (
    <View style={[styles.tlItem, last && styles.tlLast]}>
      <View
        style={[
          styles.tlMark,
          state === 'done' && { borderColor: colors.success, backgroundColor: colors.success },
          state === 'now' && { borderColor: colors.primary, boxShadow: `0px 0px 0px 4px ${colors.primary50}` },
          state === 'fail' && { borderColor: colors.danger, backgroundColor: colors.danger },
        ]}
      />
      <Txt size={13.5} w={700}>
        {title}
      </Txt>
      {desc != null ? (
        <Txt size={12} color="muted" style={styles.tlD}>
          {desc}
        </Txt>
      ) : null}
      {children}
    </View>
  );
}

export type CheckState = 'ok' | 'fail' | 'na' | 'wait';
const DOT: Record<CheckState, { bg: ColorName; fg: ColorName }> = {
  ok: { bg: 'success50', fg: 'success' },
  fail: { bg: 'danger50', fg: 'danger' },
  na: { bg: 'surface3', fg: 'muted' },
  wait: { bg: 'surface3', fg: 'muted' },
};

/** `.check-dot` — 22px status square (✓ / ✕ / – / empty). `icon` overrides the default glyph. */
export function CheckDot({ state, icon }: { state: CheckState; icon?: ReactNode }) {
  const d = DOT[state];
  const fg = colors[d.fg];
  const glyph =
    icon !== undefined ? icon : state === 'ok' ? <Check size={14} strokeWidth={3} color={fg} /> : state === 'fail' ? <X size={14} strokeWidth={3} color={fg} /> : state === 'na' ? <Minus size={14} color={fg} /> : null;
  return (
    <View style={[styles.checkDot, { backgroundColor: colors[d.bg] }]}>
      <Inherit color={fg}>{glyph}</Inherit>
    </View>
  );
}

/** `.check-row` — status dot, label, optional right side. Wrap several in `<Divided dashed>`. */
export function CheckRow({ state, icon, children, right }: { state: CheckState; icon?: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.checkRow}>
      <CheckDot state={state} icon={icon} />
      <View style={styles.grow}>
        <Inherit size={13} w={600}>
          {isTextLike(children) ? <Txt>{children}</Txt> : children}
        </Inherit>
      </View>
      {right}
    </View>
  );
}

const CHECK_LABEL = {
  gps: ['Radius GPS', 'Lokasi berada di dalam radius quest'],
  waktu: ['Waktu', 'Diambil dalam periode quest'],
  duplikat: ['Hash foto duplikat', 'Foto tidak pernah dipakai sebelumnya'],
} as const;

/** Results of the automatic proof checks (+ AI assist score), as on the review screens. */
export function AutoChecks({ checks, ai, compact }: { checks?: AutoCheckResult | null; ai?: AiAssist | null; compact?: boolean }) {
  if (!checks) return null;
  return (
    <View>
      <Divided dashed>
        {(Object.keys(CHECK_LABEL) as (keyof typeof CHECK_LABEL)[]).map((k) => {
          const [label, desc] = CHECK_LABEL[k];
          const v = checks[k] || 'n/a';
          const state: CheckState = v === 'lolos' ? 'ok' : v === 'gagal' ? 'fail' : 'na';
          return (
            <CheckRow
              key={k}
              state={state}
              right={
                <Txt size={11.5} w={700} color={state === 'ok' ? 'success' : state === 'fail' ? 'danger' : 'muted'}>
                  {state === 'ok' ? 'Lolos' : state === 'fail' ? 'Gagal' : '—'}
                </Txt>
              }>
              <Txt>{label}</Txt>
              {!compact ? (
                <Txt size={11.5} w={500} color="muted">
                  {v === 'n/a' ? 'Tidak diperlukan untuk quest ini' : desc}
                </Txt>
              ) : null}
            </CheckRow>
          );
        })}
      </Divided>
      {ai ? (
        <Banner tone="teal" column style={styles.aiBanner}>
          <View style={styles.aiHead}>
            <Txt w={700}>🤖 Bantuan verifikasi AI</Txt>
            <Txt pixel w={400} ls={0.02}>
              {ai.score}/100
            </Txt>
          </View>
          {ai.notes.map((n, i) => (
            <Txt key={i} size={11.5}>
              • {n}
            </Txt>
          ))}
        </Banner>
      ) : null}
    </View>
  );
}

/** `.empty` — centred emoji, title, text and optional action. */
export function Empty({ emoji = '📭', title, text, action }: { emoji?: string; title: ReactNode; text?: ReactNode; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Txt size={48} style={styles.emptyEm} center>
        {emoji}
      </Txt>
      <Txt size={16} w={800} center>
        {title}
      </Txt>
      {text ? (
        <Txt size={13.5} color="muted" lh={1.5} center style={styles.emptyP}>
          {text}
        </Txt>
      ) : null}
      {action ? <View style={styles.emptyAction}>{action}</View> : null}
    </View>
  );
}

/** `.tabs` / `.seg` — segmented control; `count` adds a yellow counter. */
export function SegTabs<K extends string>({ items, value, onChange, style }: { items: { key: K; label: ReactNode; count?: number; icon?: IconComponent }[]; value: K; onChange: (k: K) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.tabs, style]}>
      {items.map((t) => {
        const on = t.key === value;
        return (
          <Pressable key={t.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(t.key)} style={[styles.tab, on && styles.tabOn]}>
            <Inherit size={12.5} w={700} color={on ? 'ink' : 'muted'}>
              {t.icon ? <Ic icon={t.icon} size={15} /> : null}
              {typeof t.label === 'string' ? <Txt numberOfLines={1}>{t.label}</Txt> : t.label}
              {t.count != null ? (
                <View style={styles.count}>
                  <Txt size={10.5} color="primaryInk">
                    {t.count}
                  </Txt>
                </View>
              ) : null}
            </Inherit>
          </Pressable>
        );
      })}
    </View>
  );
}

/** `.cat` — category tile: tinted 52px icon square + label. */
export function Cat({ emoji, label, bg, active, onPress }: { emoji: string; label: string; bg?: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressy onPress={onPress} pressedScale={0.95} style={styles.cat}>
      <View style={[styles.catIc, bg ? { backgroundColor: bg } : null, active && styles.catOn]}>
        <Txt size={24}>{emoji}</Txt>
      </View>
      <Txt size={11} w={600} color={active ? 'primary' : 'ink2'} lh={1.25} center>
        {label}
      </Txt>
    </Pressy>
  );
}

/** `.badge-tile` — achievement badge; `off` greys it out. */
export function BadgeTile({ emoji, label, off, onPress, highlight }: { emoji: string; label: ReactNode; off?: boolean; onPress?: () => void; highlight?: boolean | 'teal' }) {
  return (
    <Pressy onPress={onPress} pressedScale={0.95} style={styles.badgeTile}>
      <View style={[styles.badgeIc, highlight && styles.badgeHi, highlight === 'teal' && styles.badgeHiTeal, off && styles.badgeOff]}>
        <Txt size={26}>{emoji}</Txt>
      </View>
      <Txt size={11} w={700} color={off ? 'muted' : 'ink2'} center>
        {label}
      </Txt>
    </Pressy>
  );
}

/** `.success-ic` — the big emoji square on success screens. */
export function SuccessIcon({ emoji, style }: { emoji: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.successIc, style]}>
      <Txt size={52}>{emoji}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  shrink: { flexShrink: 1 },
  grow: { flex: 1, minWidth: 0 },
  dim: { opacity: 0.7 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 12, gap: 10 },
  listIc: { borderRadius: 11, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  menuGroup: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
  kvV: { textAlign: 'right', flexShrink: 1 },
  bullet: { flexDirection: 'row', gap: 10 },
  bulletB: { width: 20, height: 20, borderRadius: 5, alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 },
  infoTile: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12, flexGrow: 1 },
  infoK: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  infoV: { marginTop: 4 },
  stat: { backgroundColor: colors.surface, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: colors.line, flexGrow: 1 },
  statIc: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statK: { marginTop: 2 },
  timeline: { paddingLeft: 26 },
  tlLine: { position: 'absolute', left: 8, top: 8, bottom: 8, width: 2, backgroundColor: colors.line },
  tlItem: { paddingBottom: 14 },
  tlLast: { paddingBottom: 0 },
  tlMark: {
    position: 'absolute',
    left: -24,
    top: 4,
    // `::before` isn't covered by `* { box-sizing: border-box }`: 14px + 3px border each side.
    width: 20,
    height: 20,
    borderRadius: 3,
    backgroundColor: colors.surface,
    borderWidth: 3,
    borderColor: colors.control,
  },
  tlD: { marginTop: 2 },
  checkDot: { width: 22, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  aiBanner: { marginTop: 8 },
  aiHead: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' },
  empty: { paddingVertical: 36, paddingHorizontal: 24, alignItems: 'center' },
  emptyEm: { marginBottom: 10 },
  emptyP: { marginTop: 6 },
  emptyAction: { marginTop: 16 },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 4, gap: 4 },
  tab: { flex: 1, height: 36, borderRadius: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  tabOn: { backgroundColor: colors.surface3 },
  count: { backgroundColor: colors.primary, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  cat: { alignItems: 'center', gap: 6 },
  catIc: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  catOn: { borderColor: colors.primary },
  badgeTile: { alignItems: 'center', gap: 6 },
  badgeIc: { width: 58, height: 58, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2, borderWidth: 2, borderColor: colors.primary100 },
  badgeHi: { borderColor: colors.primary },
  badgeHiTeal: { borderColor: colors.teal, boxShadow: `0 0 0 3px ${colors.teal50}` },
  badgeOff: { opacity: 0.35, borderColor: colors.line, filter: 'grayscale(1)' },
  successIc: {
    width: 104,
    height: 104,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface2,
    borderWidth: 2,
    borderColor: colors.primary100,
    marginBottom: 22,
  },
});
