/** Port of src/screens/brand/KelolaQuest.jsx — manage one quest: stats, escrow, players, close sheet. */
import { router, useLocalSearchParams } from 'expo-router';
import { BarChart3, CalendarDays, ChevronDown, ChevronRight, MoreVertical, Share2, Star, UserPlus, XCircle } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LocationTag, QuestCover } from '@/components/quest/QuestCard';
import { Avatar, Badge, Banner, Button, Card, Chip, Chips, CtaBar, Divider, Empty, Grid, Grow, Ic, IconButton, Inherit, ListIc, ListItem, MenuGroup, ProgressBar, Row, Screen, SectionHead, Sheet, StatusBadge, Tag, Tier, TopBar, Txt, XpTag } from '@/components/ui';
import { PROOF_TYPES, kategoriById, packageById } from '@xon/shared/mock';
import type { ParticipationStatus } from '@xon/shared/types';
import { useMe, useQuestHelpers, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { labelSisaHari, labelSisaJam, rupiah, tanggalPendek, waktuLalu } from '@xon/shared/format';

type FilterId = 'semua' | 'ditinjau' | 'berjalan' | 'sengketa' | 'selesai';
const FILTERS: { id: FilterId; label: string; match?: ParticipationStatus[] }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'ditinjau', label: 'Perlu review', match: ['ditinjau'] },
  { id: 'berjalan', label: 'Dikerjakan', match: ['berjalan', 'ditolak'] },
  { id: 'sengketa', label: 'Sengketa', match: ['sengketa'] },
  { id: 'selesai', label: 'Selesai', match: ['selesai'] },
];
const ORDER: Record<string, number> = { ditinjau: 0, sengketa: 1, ditolak: 2, berjalan: 3, selesai: 4 };

export default function KelolaQuest() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api, attempt, showToast } = useStore();
  const { brand, brandId } = useMe();
  const { quest: getQuest, participantsOf, filled, playerOf } = useQuestHelpers();
  const [filter, setFilter] = useState<FilterId>('semua');
  const [menu, setMenu] = useState(false);
  const [closeSheet, setCloseSheet] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const q = getQuest(id);

  if (!q || q.brandId !== brandId)
    return (
      <Screen topBar={<TopBar title="Kelola Quest" backTo="/b/quest" />}>
        <Empty emoji="🤔" title="Quest tidak ditemukan" />
      </Screen>
    );

  const parts = participantsOf(q.id);
  const by = (arr: ParticipationStatus[]) => parts.filter((p) => arr.includes(p.status));
  const counts = Object.fromEntries(FILTERS.filter((f) => f.match).map((f) => [f.id, by(f.match!).length])) as Record<FilterId, number>;
  const current = FILTERS.find((f) => f.id === filter)!;
  const list = [...(current.match ? by(current.match) : parts)].sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  const f = filled(q);
  const paid = counts.selesai * q.reward;
  const escrow = q.slots * q.reward;
  const k = kategoriById(q.category);
  const live = q.status === 'aktif';
  const canInvite = packageById(brand!.package).invite && live;
  const toReview = by(['ditinjau']);

  const close = async () => {
    const done = await attempt(api.closeQuest({ questId: q.id }));
    setCloseSheet(false);
    if (!done) return;
    showToast('Quest ditutup & sisa escrow dikembalikan');
  };

  const stats: [string, number, string][] = [
    ['Dikerjakan', counts.berjalan, colors.info],
    ['Review', counts.ditinjau, colors.warning],
    ['Sengketa', counts.sengketa, colors.danger],
    ['Selesai', counts.selesai, colors.success],
  ];

  return (
    <Screen
      bottom={live ? 'cta' : 'nav'}
      topBar={<TopBar title="Kelola Quest" backTo="/b/quest" right={<IconButton icon={MoreVertical} label="Menu" onPress={() => setMenu(true)} />} />}
      footer={
        live ? (
          <CtaBar>
            <Button variant="ghost" title="Tutup" onPress={() => setCloseSheet(true)} />
            <Button
              title={counts.ditinjau > 0 ? `Review ${counts.ditinjau} Bukti` : 'Tidak ada bukti baru'}
              disabled={counts.ditinjau === 0}
              style={styles.flex}
              onPress={() => router.push({ pathname: '/b/tinjau/[pid]', params: { pid: toReview[0].id } })}
            />
          </CtaBar>
        ) : null
      }>
      <View style={styles.pad}>
        {q.status === 'ditinjau_admin' ? (
          <Banner tone="info" style={styles.mb12}>
            <Txt>🕵️</Txt>
            <Txt style={styles.flex}>
              <Txt w={700}>Menunggu tinjauan admin.</Txt> Quest pertama brand ditinjau sebelum tayang. Escrow {rupiah(escrow)} sudah terkunci.
            </Txt>
          </Banner>
        ) : null}
        {q.status === 'ditolak' || q.status === 'takedown' ? (
          <Banner tone="danger" style={styles.mb12}>
            <Txt>⛔</Txt>
            <Txt style={styles.flex}>
              <Txt w={700}>{q.status === 'takedown' ? 'Quest diturunkan admin' : 'Quest ditolak admin'}.</Txt> {q.adminNote} Escrow yang belum terpakai sudah dikembalikan ke saldo.
            </Txt>
          </Banner>
        ) : null}

        <Card>
          <Row top>
            <QuestCover quest={q} size={50} />
            <Grow>
              <Row between gap={6}>
                <Txt v="xs" w={700} color="muted">
                  {k.label}
                </Txt>
                <StatusBadge status={q.status} />
              </Row>
              <Txt size={15.5} w={700} lh={1.35} style={styles.mt4}>
                {q.title}
              </Txt>
            </Grow>
          </Row>
          <View style={styles.qmeta}>
            <LocationTag quest={q} />
            <Tag icon={CalendarDays}>
              {tanggalPendek(q.startDate)} – {tanggalPendek(q.endDate)}
            </Tag>
          </View>
          <Divider />
          <Row between>
            <View>
              <Txt v="xs" w={700} color="muted">
                Slot terisi
              </Txt>
              <Txt v="h2">
                {Math.min(f, q.slots)}
                <Txt size={15} color="muted">
                  /{q.slots}
                </Txt>
              </Txt>
            </View>
            <View style={styles.right}>
              <Txt v="xs" w={700} color="muted">
                Deadline
              </Txt>
              <Txt w={700}>{live ? labelSisaHari(q.endDate) : '—'}</Txt>
            </View>
          </Row>
          <View style={styles.mt8}>
            <ProgressBar value={f} max={q.slots} pixel />
          </View>
        </Card>

        <Grid cols={4} style={styles.mt12}>
          {stats.map(([l, v, c]) => (
            <View key={l} style={styles.stat}>
              <Txt size={20} w={800} ls={-0.02} color={c}>
                {v}
              </Txt>
              <Txt size={11.5} w={600} color="muted" style={styles.statK}>
                {l}
              </Txt>
            </View>
          ))}
        </Grid>

        <Card style={styles.mt12}>
          <Row between>
            <Txt v="small" w={700} color="muted">
              🔒 Escrow terpakai
            </Txt>
            <Txt v="small" w={700}>
              {rupiah(paid)}{' '}
              <Txt color="muted" w={700}>
                / {rupiah(escrow)}
              </Txt>
            </Txt>
          </Row>
          <View style={styles.mt8}>
            <ProgressBar value={paid} max={escrow} variant="success" thin />
          </View>
          <Row gap={8} style={styles.mt12}>
            <Button variant="ghost" size="sm" icon={BarChart3} iconSize={15} title="Laporan" style={styles.flex} onPress={() => router.push({ pathname: '/b/laporan/[id]', params: { id: q.id } })} />
            {canInvite ? <Button variant="softTeal" size="sm" icon={UserPlus} iconSize={15} title="Undang player" style={styles.flex} onPress={() => router.push('/b/player')} /> : null}
          </Row>
        </Card>

        <Card style={styles.mt12} onPress={() => setShowDetail(!showDetail)} accessibilityLabel="Detail quest">
          <Row between>
            <Txt v="small" w={700}>
              Detail quest
            </Txt>
            <View style={showDetail ? styles.flip : undefined}>
              <Ic icon={ChevronDown} size={18} color="ink" />
            </View>
          </Row>
          {showDetail ? (
            <View style={styles.mt12}>
              <Txt v="small" color="ink2">
                🎯 {q.goal}
              </Txt>
              <Txt v="small" color="ink2" lh={1.55} style={styles.mt8}>
                {q.description}
              </Txt>
              <Row wrap gap={6} style={styles.mt12}>
                <Tier level={q.minLevel} />
                <XpTag xp={q.xp} />
                {PROOF_TYPES.filter((t) => q.proof[t.id as keyof typeof q.proof]).map((t) => (
                  <Badge key={t.id} tone="teal">
                    {`${t.emoji} ${t.label}`}
                  </Badge>
                ))}
              </Row>
              <Txt v="xs" w={700} color="muted" style={styles.lbl}>
                TUGAS
              </Txt>
              {q.objectives.map((o, i) => (
                <Txt key={i} size={14} color="ink2" lh={1.5} style={i > 0 && styles.mt8}>
                  {i + 1}. {o}
                </Txt>
              ))}
              <Txt v="xs" w={700} color="muted" style={styles.lbl}>
                SYARAT
              </Txt>
              {q.requirements.map((o, i) => (
                <Txt key={i} size={14} color="ink2" lh={1.5} style={i > 0 && styles.mt8}>
                  • {o}
                </Txt>
              ))}
            </View>
          ) : null}
        </Card>

        <SectionHead title={`Player (${parts.length})`} />
        <Chips>
          {FILTERS.map((x) => (
            <Chip key={x.id} active={filter === x.id} onPress={() => setFilter(x.id)}>
              {x.label}
              {x.match && counts[x.id] > 0 ? ` (${counts[x.id]})` : ''}
            </Chip>
          ))}
        </Chips>

        {list.length === 0 ? (
          <Card>
            <Empty emoji="👀" title={parts.length === 0 ? 'Belum ada player' : 'Tidak ada di filter ini'} text={parts.length === 0 ? 'Player yang mengambil quest ini akan muncul di sini.' : undefined} />
          </Card>
        ) : (
          <MenuGroup>
            {list.map((p) => {
              const w = playerOf(p.playerId)!;
              const done = p.progress.filter(Boolean).length;
              const flagged = !!p.checks && Object.values(p.checks).includes('gagal');
              const note =
                p.status === 'ditinjau'
                  ? flagged
                    ? null
                    : `auto-lolos ${labelSisaJam(p.autoApproveAt!)}`
                  : p.status === 'selesai'
                    ? p.autoApproved
                      ? 'lolos otomatis'
                      : 'dibayar'
                    : p.status === 'berjalan'
                      ? `${done}/${p.progress.length} tugas`
                      : p.status === 'ditolak'
                        ? 'menunggu kirim ulang'
                        : `sejak ${waktuLalu(p.submittedAt!)}`;
              return (
                <ListItem key={p.id} onPress={() => router.push({ pathname: '/b/tinjau/[pid]', params: { pid: p.id } })}>
                  <Avatar name={w.name} color={w.color} size={42} />
                  <Grow style={styles.min0}>
                    <Row between gap={6}>
                      <Txt v="small" w={700} numberOfLines={1} style={styles.shrink}>
                        {w.name}
                      </Txt>
                      <StatusBadge status={p.status} />
                    </Row>
                    <Row gap={4} style={styles.mt4}>
                      <Inherit size={11.5} color="muted">
                        <Tier xp={w.xp} short />
                        <Ic icon={Star} size={11} fill={colors.primary} color={colors.primary} />
                        <Txt>{w.rating || '–'} ·</Txt>
                        {note === null ? <Txt color="danger">cek gagal</Txt> : <Txt>{note}</Txt>}
                      </Inherit>
                    </Row>
                  </Grow>
                  <ChevronRight size={18} color={colors.muted} />
                </ListItem>
              );
            })}
          </MenuGroup>
        )}
      </View>

      <Sheet open={menu} onClose={() => setMenu(false)} title="Opsi quest">
        <MenuGroup style={styles.mt12}>
          <ListItem
            onPress={() => {
              setMenu(false);
              showToast('Tautan quest disalin', 'info');
            }}>
            <ListIc icon={Share2} bg="primary50" color="primary" size={36} iconSize={18} />
            <Txt v="small" w={700} style={styles.flex}>
              Bagikan quest
            </Txt>
          </ListItem>
          {live ? (
            <ListItem
              onPress={() => {
                setMenu(false);
                setCloseSheet(true);
              }}>
              <ListIc icon={XCircle} bg="danger50" color="danger" size={36} iconSize={18} />
              <Txt v="small" w={700} color="danger" style={styles.flex}>
                Tutup quest
              </Txt>
            </ListItem>
          ) : null}
        </MenuGroup>
      </Sheet>

      <Sheet open={closeSheet} onClose={() => setCloseSheet(false)} title="Tutup quest ini?" subtitle="Quest tidak tampil lagi untuk player baru. Escrow dari slot yang belum diambil dikembalikan ke saldo brand.">
        {counts.berjalan + counts.ditinjau > 0 ? (
          <Banner tone="warning" style={styles.mb12}>
            <Txt>⚠️</Txt>
            <Txt style={styles.flex}>{counts.berjalan + counts.ditinjau} player masih mengerjakan atau menunggu review. Slot mereka tetap dihormati.</Txt>
          </Banner>
        ) : null}
        <Card flat>
          <Row between>
            <Txt v="small" w={700} color="muted">
              Escrow dikembalikan
            </Txt>
            <Txt w={700} color="success">
              {rupiah(Math.max(0, q.slots - parts.length) * q.reward)}
            </Txt>
          </Row>
        </Card>
        <Row style={styles.mt16}>
          <Button variant="ghost" title="Batal" style={styles.flex} onPress={() => setCloseSheet(false)} />
          <Button variant="dangerSoft" title="Ya, tutup" style={styles.flex} onPress={close} />
        </Row>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16 },
  flex: { flex: 1 },
  min0: { minWidth: 0 },
  shrink: { flexShrink: 1 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mb12: { marginBottom: 12 },
  right: { alignItems: 'flex-end' },
  qmeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10 },
  stat: { backgroundColor: colors.surface, borderRadius: 14, padding: 10, borderWidth: 1, borderColor: colors.line },
  statK: { marginTop: 2 },
  flip: { transform: [{ rotate: '180deg' }] },
  lbl: { marginTop: 12, marginBottom: 8 },
});
