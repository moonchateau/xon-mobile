import { router, type Href } from 'expo-router';
import { Children, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance, type StyleProp, type ViewStyle } from 'react-native';
import { CalendarDays, Clock, Globe, Lock, MapPin, Users } from 'lucide-react-native';

import { Badge, BrandName, StatusBadge, Tag, Tier, XpTag } from '@/components/ui/Badge';
import { Grow, Row } from '@/components/ui/Box';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/Progress';
import { Ic, Inherit, Txt } from '@/components/ui/Txt';
import { kategoriById, levelIdx, levelOf } from '@xon/shared/mock';
import type { Quest } from '@xon/shared/types';
import { useMe, useQuestHelpers } from '@/store/AppStore';
import { radius } from '@/theme/tokens';
import { durasi, labelSisaHari, rupiah } from '@xon/shared/format';

/** `.qcover` — category emoji on a tint of the category colour. */
export function QuestCover({ quest, size = 52 }: { quest: Pick<Quest, 'category'>; size?: number }) {
  const k = kategoriById(quest.category);
  return (
    <View style={[styles.cover, { width: size, height: size, backgroundColor: k.color + '22', borderColor: k.color + '44' }]}>
      <Txt size={size * 0.5}>{k.emoji}</Txt>
    </View>
  );
}

/** Filled / total slots with a progress bar; turns red when 2 or fewer remain. */
export function SlotInfo({ quest, compact }: { quest: Quest; compact?: boolean }) {
  const { filled } = useQuestHelpers();
  const f = Math.min(filled(quest), quest.slots);
  const left = quest.slots - f;
  return (
    <View style={!compact && styles.mt12}>
      <Row between style={styles.slotHead}>
        <Row gap={4}>
          <Inherit size={11.5} w={700} color="muted">
            <Ic icon={Users} size={13} />
            <Txt>
              {f}/{quest.slots} slot terisi
            </Txt>
          </Inherit>
        </Row>
        <Txt size={11.5} w={700} color={left === 0 ? 'muted' : left <= 2 ? 'danger' : 'teal'}>
          {left === 0 ? 'Penuh' : left <= 2 ? `Sisa ${left} slot!` : `${left} slot tersisa`}
        </Txt>
      </Row>
      <ProgressBar value={f} max={quest.slots} variant={left <= 2 ? 'danger' : 'primary'} pixel={left > 2} thin />
    </View>
  );
}

/** "Online", or distance + area. */
export function LocationTag({ quest }: { quest: Quest }) {
  return quest.online ? (
    <Tag icon={Globe}>Online</Tag>
  ) : (
    <Tag icon={MapPin}>
      {quest.distanceKm != null ? `${String(quest.distanceKm).replace('.', ',')} km · ` : ''}
      {quest.location}
    </Tag>
  );
}

/** Opens a route that may not exist yet in the typed route table. */
const go = (to: string) => router.push(to as Href);

/**
 * The quest card used in every feed. `lockable`: on the player side, veil it
 * with a lock when the player's level is too low. Tapping opens `to`
 * (default: the player's quest detail).
 */
export function QuestCard({ quest, to, status, showSlots = true, right, lockable, onPress }: { quest: Quest; to?: string; status?: string; showSlots?: boolean; right?: ReactNode; lockable?: boolean; onPress?: () => void }) {
  const { brandOf } = useQuestHelpers();
  const { player } = useMe();
  const brand = brandOf(quest);
  const locked = !!lockable && !!player && levelIdx(levelOf(player.xp).id) < levelIdx(quest.minLevel);

  return (
    <Card onPress={onPress ?? (() => go(to ?? `/p/quest/${quest.id}`))} style={styles.qcard} accessibilityLabel={quest.title}>
      <Row top>
        <QuestCover quest={quest} />
        <Grow>
          <Row between gap={6}>
            <View style={styles.brandSlot}>
              <Inherit color="muted">
                <BrandName brand={brand} size="xs" />
              </Inherit>
            </View>
            {status ? <StatusBadge status={status} /> : right}
          </Row>
          <Txt size={15} w={700} lh={1.35} numberOfLines={2} style={styles.mt4}>
            {quest.title}
          </Txt>
        </Grow>
      </Row>
      <View style={styles.meta}>
        <LocationTag quest={quest} />
        <Tag icon={CalendarDays}>{labelSisaHari(quest.endDate)}</Tag>
        <Tag icon={Clock}>±{durasi(quest.durationMin)}</Tag>
      </View>
      <Row between style={styles.mt12}>
        <Price value={quest.reward} suffix="reward" />
        <Row gap={6}>
          {quest.minLevel !== 'bronze' ? <Tier level={quest.minLevel} /> : null}
          <XpTag xp={quest.xp} />
        </Row>
      </Row>
      {showSlots ? <SlotInfo quest={quest} /> : null}
      {locked ? (
        <View style={styles.veil} pointerEvents="none">
          <Badge tone="neutral" style={styles.lockBadge}>
            <Ic icon={Lock} size={13} />
            <Txt size={12}>Terkunci · butuh level</Txt>
            <Tier level={quest.minLevel} />
          </Badge>
        </View>
      ) : null}
    </Card>
  );
}

/** `.price` — 16px heavy amount with an optional small muted suffix. */
export function Price({ value, suffix }: { value: number; suffix?: string }) {
  return (
    <Txt size={16} w={800}>
      {rupiah(value)}
      {suffix ? (
        <Txt size={11.5} w={600} color="muted">
          {' '}
          {suffix}
        </Txt>
      ) : null}
    </Txt>
  );
}

/**
 * `.hscroll` — horizontal carousel that bleeds to the screen edges. With
 * `snap` (card width + gap) it copies `scroll-snap-type: x mandatory`: every
 * card snaps flush to the left edge, so the first one starts scrolled past
 * the 16px padding, as in the mockup.
 */
export function HScroll({ children, snap, style }: { children: ReactNode; snap?: number; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<ScrollViewInstance>(null);
  const [view, setView] = useState(0);
  const [content, setContent] = useState(0);
  const max = Math.max(0, content - view);
  const count = Children.toArray(children).length;
  const offsets = snap && view ? Array.from({ length: count }, (_, i) => Math.min(PAD + i * snap, max)) : undefined;
  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToOffsets={offsets}
      decelerationRate={snap ? 'fast' : undefined}
      onLayout={(e) => {
        setView(e.nativeEvent.layout.width);
        if (snap) ref.current?.scrollTo({ x: PAD, animated: false });
      }}
      onContentSizeChange={(w) => setContent(w)}
      style={[styles.hscroll, style]}
      contentContainerStyle={styles.hscrollInner}>
      {children}
    </ScrollView>
  );
}

/** `.hscroll` side padding (the carousel bleeds out of the 16px screen padding). */
const PAD = 16;

/**
 * Width of a `.feature-card`. The CSS says 250px, but `.card.tap { width: 100% }`
 * wins on specificity, so in the mockup each card spans the padded screen width.
 */
export function useFeatureCardWidth() {
  return useWindowDimensions().width - 32;
}

/** `.feature-card` — carousel card for nearby quests: tinted emoji band, then brand, title, reward. */
export function QuestFeatureCard({ quest, onPress }: { quest: Quest; onPress?: () => void }) {
  const { brandOf, filled } = useQuestHelpers();
  const width = useFeatureCardWidth();
  const k = kategoriById(quest.category);
  const left = quest.slots - filled(quest);
  return (
    <Card onPress={onPress ?? (() => go(`/p/quest/${quest.id}`))} style={[styles.feature, { width }]} accessibilityLabel={quest.title}>
      <View style={[styles.band, { backgroundImage: `linear-gradient(135deg, ${k.color}33, ${k.color}0d)` }]}>
        <Txt size={38}>{k.emoji}</Txt>
        <Badge tone={left <= 2 ? 'danger' : 'neutral'} style={styles.bandBadge}>
          {`${String(quest.distanceKm).replace('.', ',')} km`}
        </Badge>
      </View>
      <View style={styles.featureBody}>
        <Txt size={11.5} w={700} color="muted" numberOfLines={1}>
          {brandOf(quest).name}
        </Txt>
        <Txt size={14} w={700} numberOfLines={2} style={[styles.mt4, styles.featureTitle]}>
          {quest.title}
        </Txt>
        <Row between style={styles.mt8}>
          <Price value={quest.reward} />
          <XpTag xp={quest.xp} />
        </Row>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  cover: { borderRadius: 13, alignItems: 'center', justifyContent: 'center', flexShrink: 0, borderWidth: 1 },
  slotHead: { marginBottom: 6 },
  qcard: { padding: 14 },
  brandSlot: { minWidth: 0, flexShrink: 1 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10 },
  veil: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.md,
    backgroundColor: 'rgba(18, 24, 41, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockBadge: { height: 30, gap: 6, alignSelf: 'center' },
  hscroll: { marginHorizontal: -16, flexGrow: 0 },
  hscrollInner: { gap: 12, paddingTop: 2, paddingHorizontal: 16, paddingBottom: 8 },
  feature: { padding: 0, overflow: 'hidden' },
  band: { height: 80, flexDirection: 'row', alignItems: 'flex-end', paddingVertical: 12, paddingHorizontal: 14 },
  bandBadge: { position: 'absolute', top: 12, right: 12 },
  featureBody: { paddingTop: 12, paddingHorizontal: 14, paddingBottom: 14 },
  featureTitle: { minHeight: 38 },
});
