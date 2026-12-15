/** Port of src/screens/player/QuestSaya.jsx — the player's quests in three tabs. */
import { router } from 'expo-router';
import { ChevronRight, Clock, Star } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { QuestCover } from '@/components/quest/QuestCard';
import { Banner, BrandName, Button, Card, Empty, Grow, Ic, Inherit, ProgressBar, Row, Screen, SegTabs, Stack, Stars, StatusBadge, Txt, XpTag } from '@/components/ui';
import type { ParticipationStatus } from '@xon/shared/types';
import { useMe, useQuestHelpers, useStore } from '@/store/AppStore';
import { bannerInk, colors } from '@/theme/tokens';
import { labelSisaHari, labelSisaJam, rupiah, tanggalPendek, waktuLalu } from '@xon/shared/format';

const TABS: { id: 'aktif' | 'tinjau' | 'selesai'; label: string; match: ParticipationStatus[] }[] = [
  { id: 'aktif', label: 'Berjalan', match: ['berjalan', 'ditolak'] },
  { id: 'tinjau', label: 'Ditinjau', match: ['ditinjau', 'sengketa'] },
  { id: 'selesai', label: 'Selesai', match: ['selesai'] },
];

export default function QuestSaya() {
  const { state } = useStore();
  const { playerId } = useMe();
  const { brandOf } = useQuestHelpers();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('aktif');
  const mine = state.participations.filter((p) => p.playerId === playerId);
  const current = TABS.find((t) => t.id === tab)!;
  const when = (p: (typeof mine)[number]) => new Date(p.paidAt || p.submittedAt || p.takenAt).getTime();
  const list = mine.filter((p) => current.match.includes(p.status)).sort((a, b) => when(b) - when(a));

  return (
    <Screen bottom="nav" pad>
      <View style={styles.head}>
        <Txt v="h1">Quest Saya</Txt>
        <Txt v="small" color="muted" style={styles.mt4}>
          Riwayat & progres semua quest kamu
        </Txt>
      </View>
      <SegTabs
        style={styles.tabs}
        value={tab}
        onChange={setTab}
        items={TABS.map((t) => {
          const c = mine.filter((p) => t.match.includes(p.status)).length;
          return { key: t.id, label: t.label, count: c > 0 ? c : undefined };
        })}
      />

      {list.length === 0 ? (
        <Empty
          emoji={tab === 'aktif' ? '🧭' : tab === 'tinjau' ? '⏳' : '🏆'}
          title={tab === 'aktif' ? 'Belum ada quest berjalan' : tab === 'tinjau' ? 'Tidak ada yang ditinjau' : 'Belum ada quest selesai'}
          text={tab === 'aktif' ? 'Ambil quest pertamamu dan mulai kumpulkan XP!' : 'Bukti yang kamu kirim akan muncul di sini.'}
          action={tab === 'aktif' ? <Button title="Jelajah Quest" onPress={() => router.navigate('/p/jelajah')} /> : undefined}
        />
      ) : (
        <Stack>
          {list.map((p) => {
            const q = state.quests.find((x) => x.id === p.questId)!;
            const done = p.progress.filter(Boolean).length;
            return (
              <Card key={p.id} onPress={() => router.push({ pathname: '/p/kerja/[pid]', params: { pid: p.id } })} accessibilityLabel={q.title}>
                <Row top>
                  <QuestCover quest={q} size={46} />
                  <Grow>
                    <Row between gap={6}>
                      <View style={styles.brand}>
                        <Inherit color="muted">
                          <BrandName brand={brandOf(q)} size="xs" />
                        </Inherit>
                      </View>
                      <StatusBadge status={p.status} label={p.status === 'ditolak' && p.final ? 'Ditolak final' : undefined} />
                    </Row>
                    <Txt size={14.5} w={700} lh={1.35} numberOfLines={2} style={styles.mt4}>
                      {q.title}
                    </Txt>
                  </Grow>
                </Row>

                {p.status === 'selesai' ? (
                  <Row between style={styles.paid}>
                    <View>
                      <Txt v="xs" w={700} color={bannerInk.success}>
                        {p.autoApproved ? 'Lolos otomatis' : 'Dibayar'} {tanggalPendek(p.paidAt!)}
                      </Txt>
                      <Txt w={700} color="success">
                        +{rupiah(q.reward)} <XpTag xp={p.xpEarned} />
                      </Txt>
                    </View>
                    {p.review ? <Stars value={p.review.rating} size={14} /> : null}
                  </Row>
                ) : null}
                {p.status === 'selesai' && !p.brandRating ? (
                  <Row gap={4} style={styles.mt8}>
                    <Inherit size={11.5} w={700} color="primary">
                      <Ic icon={Star} size={12} />
                      <Txt>Beri rating untuk {brandOf(q).name}</Txt>
                    </Inherit>
                  </Row>
                ) : null}
                {p.status === 'ditinjau' ? (
                  <Row between style={styles.mt12}>
                    <Txt v="xs" w={700} color="muted">
                      Dikirim {waktuLalu(p.submittedAt!)}
                    </Txt>
                    <Txt v="xs" w={700} color="teal">
                      Auto-lolos {labelSisaJam(p.autoApproveAt!)}
                    </Txt>
                  </Row>
                ) : null}
                {p.status === 'sengketa' ? (
                  <Banner tone="warning" style={styles.banner}>
                    ⚖️ Sengketa sedang ditinjau Admin XON (SLA 24 jam)
                  </Banner>
                ) : null}
                {p.status === 'berjalan' || p.status === 'ditolak' ? (
                  <>
                    {p.status === 'ditolak' ? (
                      <Banner tone="danger" style={styles.banner}>
                        <Txt>✕</Txt>
                        <Txt numberOfLines={2} style={styles.grow}>
                          {p.rejectReason}
                        </Txt>
                      </Banner>
                    ) : null}
                    <Row style={styles.mt12}>
                      <Grow>
                        <ProgressBar value={done} max={p.progress.length} variant="success" thin />
                      </Grow>
                      <Txt v="xs" w={700}>
                        {done}/{p.progress.length} tugas
                      </Txt>
                    </Row>
                    <Row between style={styles.mt8}>
                      <Row gap={4}>
                        <Inherit size={11.5} w={700} color="muted">
                          <Ic icon={Clock} size={12} />
                          <Txt>{labelSisaHari(q.endDate)}</Txt>
                        </Inherit>
                      </Row>
                      <Row gap={4}>
                        <Inherit size={11.5} w={700} color="primary">
                          <Txt>{p.status === 'ditolak' && !p.final ? 'Kirim ulang' : 'Lanjutkan'}</Txt>
                          <ChevronRight size={14} color={colors.primary} />
                        </Inherit>
                      </Row>
                    </Row>
                  </>
                ) : null}
              </Card>
            );
          })}
        </Stack>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingTop: 14, paddingBottom: 14 },
  tabs: { marginBottom: 16 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  grow: { flex: 1 },
  brand: { minWidth: 0, flexShrink: 1 },
  paid: { marginTop: 12, backgroundColor: colors.success50, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12 },
  banner: { marginTop: 12, paddingVertical: 8, paddingHorizontal: 12 },
});
