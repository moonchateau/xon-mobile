import { Send, ShieldCheck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Avatar, Badge, Button, FileRow, Grid, Ic, Row, Sheet, Stack, Tier, Txt, Stars } from '@/components/ui';
import { LEVELS, badgeById, kategoriById, levelIdx, levelOf } from '@xon/shared/mock';
import type { Participation, Player, Quest } from '@xon/shared/types';
import { colors } from '@/theme/tokens';
import { rupiah } from '@xon/shared/format';

/** Player detail + "Undang ke quest" sheet of Cari Player. */
export function InviteSheet({
  player,
  completed,
  quests,
  invited,
  participations,
  filled,
  onClose,
  onInvite,
}: {
  player: Player | null;
  completed: number;
  quests: Quest[];
  invited: (questId: string) => boolean;
  participations: Participation[];
  filled: (q: Quest) => number;
  onClose: () => void;
  onInvite: (q: Quest) => void;
}) {
  /** Why a quest can't be offered to this player (null = can invite). */
  const reason = (q: Quest) => {
    if (!player) return null;
    if (invited(q.id)) return 'invited';
    if (participations.some((p) => p.questId === q.id && p.playerId === player.id)) return 'Sudah mengambil';
    if (filled(q) >= q.slots) return 'Slot penuh';
    if (levelIdx(levelOf(player.xp).id) < levelIdx(q.minLevel)) return `Min. level ${LEVELS[levelIdx(q.minLevel)].name}`;
    return null;
  };
  const rating = player?.rating ? String(player.rating).replace('.', ',') : '-';
  return (
    <Sheet open={!!player} onClose={onClose} title={player ? player.name : ''}>
      {player ? (
        <>
          <Row style={styles.mb12}>
            <Avatar name={player.name} color={player.color} size={56} />
            <View style={styles.flex}>
              <Txt v="small" color="muted">
                {player.city}
              </Txt>
              <Row gap={6} style={styles.mt4}>
                <Tier xp={player.xp} />
                <Stars value={player.rating} />
              </Row>
            </View>
          </Row>
          <Grid cols={3} style={styles.mb12}>
            <Tile v={player.reputation} k="Reputasi" teal />
            <Tile v={rating} k="Rating" />
            <Tile v={completed} k="Quest selesai" />
          </Grid>
          <Row gap={6} style={styles.mb8}>
            <Ic icon={ShieldCheck} size={15} color="success" />
            <Txt v="small" color="muted">
              Identitas terverifikasi (KYC)
            </Txt>
          </Row>
          {player.interests?.length > 0 ? (
            <Txt v="small" color="muted" style={styles.mb8}>
              Minat: {player.interests.map((i) => kategoriById(i).label).join(', ')}
            </Txt>
          ) : null}
          <Row wrap gap={6} style={styles.mb16}>
            {player.badges?.length ? (
              player.badges.map((id) => {
                const b = badgeById(id);
                return b ? (
                  <Badge key={id} tone="neutral">
                    {b.emoji} {b.name}
                  </Badge>
                ) : null;
              })
            ) : (
              <Txt v="xs" color="muted">
                Belum ada badge
              </Txt>
            )}
          </Row>
          <Txt v="small" w={700} style={styles.mb8}>
            Undang ke quest
          </Txt>
          {quests.length === 0 ? (
            <Txt v="small" color="muted">
              Kamu belum punya quest yang sedang tayang.
            </Txt>
          ) : (
            <Stack gap={8}>
              {quests.map((q) => {
                const r = reason(q);
                return (
                  <FileRow key={q.id} style={styles.fileRow}>
                    <View style={styles.flex}>
                      <Txt w={600} numberOfLines={1}>{q.title}</Txt>
                      <Txt v="xs" w={600} color="muted" strut={13}>
                        {rupiah(q.reward)} · {LEVELS[levelIdx(q.minLevel)].name}+
                      </Txt>
                    </View>
                    {r === 'invited' ? (
                      <Badge tone="success">Terkirim ✓</Badge>
                    ) : r ? (
                      <Txt v="xs" w={600} color="muted">
                        {r}
                      </Txt>
                    ) : (
                      <Button size="sm" icon={Send} iconSize={13} title="Undang" onPress={() => onInvite(q)} />
                    )}
                  </FileRow>
                );
              })}
            </Stack>
          )}
        </>
      ) : null}
    </Sheet>
  );
}

/** `.stat` with a pixel-font value. */
function Tile({ v, k, teal }: { v: string | number; k: string; teal?: boolean }) {
  return (
    <View style={styles.tile}>
      <Txt pixel w={400} color={teal ? 'teal' : undefined}>
        {v}
      </Txt>
      <Txt v="xs" color="muted">
        {k}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  mt4: { marginTop: 4 },
  mb8: { marginBottom: 8 },
  mb12: { marginBottom: 12 },
  mb16: { marginBottom: 16 },
  fileRow: { borderWidth: 1, borderColor: colors.line },
  tile: { flexGrow: 1, backgroundColor: colors.surface, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: colors.line },
});
