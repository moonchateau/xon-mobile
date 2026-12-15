/** Port of src/screens/brand/QuestSaya.jsx — the brand's quests in four tabs + the proof review queue. */
import { router, useLocalSearchParams } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { QuestCard } from '@/components/quest/QuestCard';
import { Avatar, Badge, Banner, Button, Card, Empty, Grow, Row, Screen, SegTabs, Stack, StatusBadge, Tier, Txt } from '@/components/ui';
import type { Participation, QuestStatus } from '@xon/shared/types';
import { useBrandSubmissions, useMe, useQuestHelpers, useStore } from '@/store/AppStore';
import { labelSisaJam, rupiah, tanggalPendek, waktuLalu } from '@xon/shared/format';

type TabId = 'tayang' | 'tinjau' | 'draf' | 'selesai';
const TABS: { id: TabId; label: string; statuses?: QuestStatus[] }[] = [
  { id: 'tayang', label: 'Tayang', statuses: ['aktif', 'ditinjau_admin'] },
  { id: 'tinjau', label: 'Review' },
  { id: 'draf', label: 'Draf', statuses: ['draf'] },
  { id: 'selesai', label: 'Selesai', statuses: ['selesai', 'takedown', 'ditolak'] },
];

const CHECK_LABEL: Record<string, string> = { gps: 'GPS', waktu: 'Waktu' };

export default function BrandQuestSaya() {
  const { state } = useStore();
  const { brandId } = useMe();
  const subs = useBrandSubmissions();
  const { playerOf } = useQuestHelpers();
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab: TabId = TABS.some((t) => t.id === params.tab) ? (params.tab as TabId) : 'tayang';
  const mine = state.quests.filter((q) => q.brandId === brandId);
  const time = (p: Participation) => new Date(p.autoApproveAt ?? 0).getTime();
  const queue = subs
    .filter((p) => ['ditinjau', 'sengketa'].includes(p.status))
    .sort((a, b) => Number(a.status === 'sengketa') - Number(b.status === 'sengketa') || time(a) - time(b));
  const count = (t: (typeof TABS)[number]) => (t.id === 'tinjau' ? subs.filter((p) => p.status === 'ditinjau').length : mine.filter((q) => t.statuses!.includes(q.status)).length);
  const current = TABS.find((t) => t.id === tab)!;
  const list = current.statuses ? mine.filter((q) => current.statuses!.includes(q.status)) : [];

  return (
    <Screen bottom="nav" pad>
      <Row between style={styles.head}>
        <View>
          <Txt v="h1">Quest</Txt>
          <Txt v="small" color="muted" style={styles.mt4}>
            Kelola quest & antrean review bukti
          </Txt>
        </View>
        <Button size="sm" icon={Plus} iconSize={16} title="Buat" onPress={() => router.push('/b/buat')} />
      </Row>
      <SegTabs
        style={styles.tabs}
        value={tab}
        onChange={(id) => router.setParams({ tab: id === 'tayang' ? undefined : id })}
        items={TABS.map((t) => ({ key: t.id, label: t.label, count: count(t) > 0 ? count(t) : undefined }))}
      />

      {tab === 'tinjau' ? (
        queue.length === 0 ? (
          <Empty emoji="✅" title="Antrean kosong" text="Bukti baru dari player akan muncul di sini." />
        ) : (
          <Stack>
            <Banner tone="info">
              <Txt>⏱️</Txt>
              <Txt style={styles.grow}>Bukti yang tidak direview dalam 48 jam otomatis lolos jika cek otomatis bersih.</Txt>
            </Banner>
            {queue.map((p) => {
              const w = playerOf(p.playerId)!;
              const q = state.quests.find((x) => x.id === p.questId)!;
              const flagged = !!p.checks && Object.values(p.checks).includes('gagal');
              return (
                <Card key={p.id} outline={flagged ? 'danger' : undefined} onPress={() => router.push({ pathname: '/b/tinjau/[pid]', params: { pid: p.id } })} accessibilityLabel={`${w.name} ${q.title}`}>
                  <Row>
                    <Avatar name={w.name} color={w.color} size={42} />
                    <Grow style={styles.min0}>
                      <Row gap={6}>
                        <Txt v="small" w={700} numberOfLines={1} style={styles.shrink}>
                          {w.name}
                        </Txt>
                        <Tier xp={w.xp} short />
                      </Row>
                      <Txt v="xs" color="muted" numberOfLines={1}>
                        {q.title}
                      </Txt>
                    </Grow>
                    <StatusBadge status={p.status} />
                  </Row>
                  <Row wrap gap={6} style={styles.mt12}>
                    {p.checks
                      ? Object.entries(p.checks).map(([k, v]) => (
                          <Badge key={k} tone={v === 'lolos' ? 'success' : v === 'gagal' ? 'danger' : 'neutral'}>
                            {`${v === 'lolos' ? '✓' : v === 'gagal' ? '✕' : '–'} ${CHECK_LABEL[k] ?? 'Duplikat'}`}
                          </Badge>
                        ))
                      : null}
                    {p.ai ? <Badge tone="teal">{`AI ${p.ai.score}`}</Badge> : null}
                  </Row>
                  <Row between style={styles.mt12}>
                    <Txt v="xs" w={700} color="muted">
                      Dikirim {waktuLalu(p.submittedAt!)}
                    </Txt>
                    {p.status === 'sengketa' ? (
                      <Txt v="xs" w={700} color="warning">
                        Diproses admin
                      </Txt>
                    ) : flagged ? (
                      <Txt v="xs" w={700} color="danger">
                        Cek gagal · tidak auto-lolos
                      </Txt>
                    ) : (
                      <Txt v="xs" w={700} color="teal">
                        Auto-lolos {labelSisaJam(p.autoApproveAt!)}
                      </Txt>
                    )}
                  </Row>
                  <Txt v="xs" color="muted" style={styles.mt4}>
                    {rupiah(q.reward)} reward
                  </Txt>
                </Card>
              );
            })}
          </Stack>
        )
      ) : list.length === 0 ? (
        <Empty
          emoji={tab === 'draf' ? '📝' : tab === 'selesai' ? '🏁' : '📢'}
          title={tab === 'draf' ? 'Tidak ada draf' : tab === 'selesai' ? 'Belum ada quest selesai' : 'Belum ada quest tayang'}
          text="Buat quest baru untuk mulai merekrut player."
          action={<Button icon={Plus} iconSize={17} title="Buat Quest" onPress={() => router.push('/b/buat')} />}
        />
      ) : (
        <Stack>
          {list.map((q) => {
            const pc = subs.filter((p) => p.questId === q.id && p.status === 'ditinjau').length;
            return (
              <QuestCard
                key={q.id}
                quest={q}
                to={q.status === 'draf' ? `/b/buat/${q.id}` : `/b/quest/${q.id}`}
                showSlots={q.status !== 'draf'}
                right={q.status === 'draf' ? <Badge tone="neutral">{`Draf · ${tanggalPendek(q.createdAt)}`}</Badge> : pc > 0 ? <Badge tone="warning">{`${pc} perlu review`}</Badge> : <StatusBadge status={q.status} />}
              />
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
  mt12: { marginTop: 12 },
  grow: { flex: 1 },
  shrink: { flexShrink: 1 },
  min0: { minWidth: 0 },
});
