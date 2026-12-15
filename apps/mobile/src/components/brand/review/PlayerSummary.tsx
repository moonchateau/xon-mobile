import { MapPin, MessageCircle, ShieldCheck, Star } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Avatar, Badge, Button, Card, Ic, Row, Tier, Txt } from '@/components/ui';
import { badgeById } from '@xon/shared/mock';
import type { Player } from '@xon/shared/types';
import { colors } from '@/theme/tokens';

/** Player card on top of Tinjau Bukti: identity, tier/rating/reputation badges, city, message button. */
export function PlayerSummary({ player: w, completed, onMessage }: { player: Player; completed: number; onMessage: () => void }) {
  const title = badgeById(w.titleBadge ?? '');
  return (
    <Card>
      <Row>
        <Avatar name={w.name} color={w.color} size={52} />
        <View style={styles.flex}>
          <Row gap={6}>
            <Txt v="h3" style={styles.shrink}>
              {w.name}
            </Txt>
            {title ? <Txt v="h3">{title.emoji}</Txt> : null}
          </Row>
          <Row wrap gap={6} style={styles.mt4}>
            <Tier xp={w.xp} />
            <Badge tone="primary">
              <Ic icon={Star} size={11} fill={colors.primary} />
              <Txt> {w.rating || '–'}</Txt>
            </Badge>
            <Badge tone="neutral">Reputasi {w.reputation}</Badge>
            {w.kyc?.status === 'lolos' ? (
              <Badge tone="teal" icon={ShieldCheck}>
                KYC
              </Badge>
            ) : null}
          </Row>
        </View>
      </Row>
      <Row between style={styles.meta}>
        <Row gap={2} style={styles.shrink}>
          <Ic icon={MapPin} size={11} color="muted" />
          <Txt v="xs" w={700} color="muted">
            {w.city}
          </Txt>
        </Row>
        <Txt v="xs" w={700} color="muted">
          {completed} quest lolos
        </Txt>
      </Row>
      <Button variant="soft" size="sm" block icon={MessageCircle} style={styles.mt12} title="Kirim Pesan" onPress={onMessage} />
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  mt4: { marginTop: 4 },
  mt12: { marginTop: 12 },
  meta: { marginTop: 12 },
});
