import { Star } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Avatar, Card, Ic, Row, Tier, Txt } from '@/components/ui';
import { badgeById } from '@xon/shared/mock';
import type { Player } from '@xon/shared/types';
import { colors } from '@/theme/tokens';

/** One result row of Cari Player. */
export function PlayerCard({ player: p, onPress }: { player: Player; onPress: () => void }) {
  const tb = badgeById(p.titleBadge ?? '');
  return (
    <Card row onPress={onPress}>
      <Avatar name={p.name} color={p.color} size={46} />
      <View style={styles.flex}>
        <Row gap={6}>
          <Txt w={700} numberOfLines={1} style={styles.shrink}>
            {p.name}
          </Txt>
          {tb ? <Txt>{tb.emoji}</Txt> : null}
        </Row>
        <Txt v="xs" color="muted" style={styles.mt4}>
          {p.city}
        </Txt>
        <Row gap={6} wrap style={styles.mt4}>
          <Tier xp={p.xp} />
          <Row gap={4}>
            <Ic icon={Star} size={12} color="primary" fill={colors.primary} strokeWidth={0} />
            <Txt v="xs" w={700}>
              {p.rating ? String(p.rating).replace('.', ',') : '-'}
            </Txt>
          </Row>
        </Row>
      </View>
      <View style={styles.right}>
        <Txt pixel w={400} size={15} color="teal">
          {p.reputation}
        </Txt>
        <Txt v="xs" color="muted">
          reputasi
        </Txt>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  mt4: { marginTop: 4 },
  right: { alignItems: 'flex-end' },
});
