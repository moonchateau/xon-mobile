/** Port of src/screens/brand/Laporan.jsx — report summary of all quests, or the breakdown of one quest (`id`). */
import { router, type Href } from 'expo-router';
import { Download } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { QuestCover } from '@/components/quest/QuestCard';
import { Avatar, Button, Card, CtaBar, Divider, Empty, Grid, Grow, Kv, ProofThumbs, ProgressBar, Row, Screen, SectionHead, Stack, Stars, StatusBadge, TopBar, Txt } from '@/components/ui';
import { RULES } from '@xon/shared/mock';
import type { Quest } from '@xon/shared/types';
import { useBrandFinance, useMe, useQuestHelpers, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { rupiah, tanggal } from '@xon/shared/format';

const LIVE = ['aktif', 'ditinjau_admin'];

/** `.stat` tile with the label above the value (Laporan's own order). */
function Tile({ k, v, size = 16, color }: { k: string; v: string | number; size?: number; color?: string }) {
  return (
    <View style={styles.stat}>
      <Txt v="xs" color="muted">
        {k}
      </Txt>
      <Txt v="px" size={size} color={color}>
        {v}
      </Txt>
    </View>
  );
}

export function Laporan({ id }: { id?: string }) {
  const { brandId } = useMe();
  const { state, showToast } = useStore();
  const fin = useBrandFinance();
  const { participantsOf, playerOf } = useQuestHelpers();

  const mine = state.quests.filter((q) => q.brandId === brandId);
  const done = (q: Quest) => participantsOf(q.id).filter((p) => p.status === 'selesai');
  const feeOf = (q: Quest) => (q.funded ? Math.round(q.slots * q.reward * RULES.feeRate) : 0);
  const refundOf = (q: Quest) => state.brandTx.filter((t) => t.brandId === brandId && t.type === 'refund' && t.label.endsWith(q.title)).reduce((s, t) => s + t.amount, 0);
  const exportPdf = () => showToast('Laporan PDF diunduh (simulasi)', 'info');

  /* ---------- Rincian per quest ---------- */
  if (id) {
    const q = mine.find((x) => x.id === id);
    if (!q)
      return (
        <Screen topBar={<TopBar title="Laporan Quest" />}>
          <Empty emoji="📄" title="Quest tidak ditemukan" text="Laporan hanya tersedia untuk quest milik brand kamu." action={<Button title="Ke Laporan" onPress={() => router.replace('/b/laporan' as Href)} />} />
        </Screen>
      );
    const parts = participantsOf(q.id);
    const ok = done(q);
    const rejected = parts.filter((p) => p.status === 'ditolak' || p.status === 'sengketa').length;
    const decided = ok.length + rejected;
    const approvalRate = decided ? Math.round((ok.length / decided) * 100) : null;
    const rated = ok.filter((p) => p.review?.rating);
    const avg = rated.length ? rated.reduce((s, p) => s + p.review!.rating, 0) / rated.length : 0;
    const paid = ok.length * q.reward;
    const fee = feeOf(q);
    const live = LIVE.includes(q.status);
    const remaining = live ? Math.max(0, q.slots - ok.length) * q.reward : 0;
    const refund = refundOf(q);
    const withChecks = parts.filter((p) => p.checks);
    const clean = withChecks.filter((p) => !Object.values(p.checks!).includes('gagal')).length;
    const checkStat = (k: 'gps' | 'waktu' | 'duplikat') => {
      const rel = withChecks.filter((p) => p.checks![k] && p.checks![k] !== 'n/a');
      return { total: rel.length, pass: rel.filter((p) => p.checks![k] === 'lolos').length };
    };

    return (
      <Screen
        bottom="cta"
        topBar={<TopBar title="Laporan Quest" />}
        footer={
          <CtaBar>
            <Button icon={Download} title="Ekspor PDF" style={styles.grow} onPress={exportPdf} />
          </CtaBar>
        }>
        <View style={styles.pad}>
          <Card>
            <Row>
              <QuestCover quest={q} />
              <Grow>
                <Txt w={700} lh={1.3}>
                  {q.title}
                </Txt>
                <Row style={styles.mt4}>
                  <StatusBadge status={q.status} />
                  <Txt v="xs" color="muted">
                    {tanggal(q.startDate)} – {tanggal(q.endDate)}
                  </Txt>
                </Row>
              </Grow>
            </Row>
            <Row between style={styles.mt16}>
              <Txt v="xs" w={700}>
                Selesai vs slot
              </Txt>
              <Txt v="xs" w={700}>
                {ok.length}/{q.slots}
              </Txt>
            </Row>
            <View style={styles.mt8}>
              <ProgressBar value={ok.length} max={q.slots} variant="teal" />
            </View>
          </Card>

          <Grid cols={3} style={styles.mt12}>
            <View style={styles.stat}>
              <Txt v="px" color="teal">
                {approvalRate === null ? '-' : approvalRate + '%'}
              </Txt>
              <Txt v="xs" color="muted">
                Approval rate
              </Txt>
            </View>
            <View style={styles.stat}>
              <Txt v="px">{avg ? avg.toFixed(1).replace('.', ',') : '-'}</Txt>
              <Txt v="xs" color="muted">
                Rating diberi
              </Txt>
            </View>
            <View style={styles.stat}>
              <Txt v="px">{parts.length}</Txt>
              <Txt v="xs" color="muted">
                Peserta
              </Txt>
            </View>
          </Grid>

          <SectionHead title="Rincian Biaya" />
          <Card>
            <Kv k={`Reward ${rupiah(q.reward)} × ${ok.length} selesai`} v={rupiah(paid)} />
            <Kv k={`Biaya layanan ${Math.round(RULES.feeRate * 100)}%`} v={rupiah(fee)} />
            <Kv k={live ? 'Escrow masih ditahan' : 'Refund sisa escrow'} v={rupiah(live ? remaining : refund)} color={live ? undefined : 'success'} />
            <Divider />
            <Kv
              k={
                <Txt w={700} color="ink">
                  Total biaya
                </Txt>
              }
              v={rupiah(paid + fee)}
            />
          </Card>

          <SectionHead title="Cek Otomatis" />
          <Card>
            {withChecks.length === 0 ? (
              <Txt v="small" color="muted">
                Belum ada bukti yang dicek.
              </Txt>
            ) : (
              <>
                <Kv k="Bukti bersih (semua cek lolos)" v={`${clean}/${withChecks.length}`} />
                {(
                  [
                    ['gps', 'Radius GPS'],
                    ['waktu', 'Waktu'],
                    ['duplikat', 'Foto duplikat'],
                  ] as const
                ).map(([k, l]) => {
                  const s = checkStat(k);
                  return (
                    <View key={k} style={styles.mt8}>
                      <Row between style={styles.mb8}>
                        <Txt v="xs" w={700} color="muted">
                          {l}
                        </Txt>
                        <Txt v="xs" w={700}>
                          {s.total ? `${s.pass}/${s.total} lolos` : 'Tidak diperlukan'}
                        </Txt>
                      </Row>
                      {s.total > 0 ? <ProgressBar value={s.pass} max={s.total} variant={s.pass === s.total ? 'success' : 'danger'} thin /> : null}
                    </View>
                  );
                })}
              </>
            )}
          </Card>

          <SectionHead
            title="Hasil bukti terkumpul"
            right={
              <Txt v="xs" w={700} color="muted">
                {ok.length}
              </Txt>
            }
          />
          {ok.length === 0 ? (
            <Empty emoji="🖼️" title="Belum ada hasil" text="Bukti yang kamu setujui akan terkumpul di sini." />
          ) : (
            <Stack>
              {ok.map((p) => {
                const pl = playerOf(p.playerId);
                const pr = p.proof;
                return (
                  <Card key={p.id}>
                    <Row style={styles.mb12}>
                      <Avatar name={pl.name} color={pl.color} size={34} />
                      <Grow>
                        <Txt v="small" w={700}>
                          {pl.name}
                        </Txt>
                      </Grow>
                      {p.review?.rating ? <Stars value={p.review.rating} /> : null}
                    </Row>
                    {pr ? (
                      <>
                        <ProofThumbs photos={pr.photos} video={pr.video} />
                        {pr.link ? (
                          <Txt v="small" color="teal" style={styles.mt8}>
                            🔗 {pr.link}
                          </Txt>
                        ) : null}
                        {pr.text ? (
                          <Txt v="small" color="ink2" lh={1.5} style={styles.mt8}>
                            “{pr.text}”
                          </Txt>
                        ) : null}
                      </>
                    ) : (
                      <Txt v="xs" color="muted">
                        Tanpa lampiran tersimpan.
                      </Txt>
                    )}
                  </Card>
                );
              })}
            </Stack>
          )}
        </View>
      </Screen>
    );
  }

  /* ---------- Ringkasan ---------- */
  const rows = mine.map((q) => ({ q, ok: done(q).length }));
  const totalDone = rows.reduce((s, r) => s + r.ok, 0);
  const totalFee = mine.reduce((s, q) => s + feeOf(q), 0);
  const totalRefund = state.brandTx.filter((t) => t.brandId === brandId && t.type === 'refund').reduce((s, t) => s + t.amount, 0);

  return (
    <Screen
      bottom={24}
      topBar={<TopBar title="Laporan" right={<Button size="sm" variant="soft" icon={Download} iconSize={14} title="Ekspor PDF" onPress={exportPdf} />} />}>
      <View style={styles.pad}>
        <Grid cols={2}>
          <Tile k="Quest dibuat" v={mine.length} size={20} />
          <Tile k="Bukti disetujui" v={totalDone} size={20} color="teal" />
          <Tile k="Reward dibayar" v={rupiah(fin.paidOut)} />
          <Tile k="Biaya layanan" v={rupiah(totalFee)} />
          <Tile k="Escrow ditahan" v={rupiah(fin.held)} />
          <Tile k="Refund" v={rupiah(totalRefund)} color="success" />
        </Grid>

        <SectionHead title="Per Quest" />
        {rows.length === 0 ? (
          <Empty emoji="📊" title="Belum ada quest" text="Buat quest pertamamu untuk melihat laporan." />
        ) : (
          <Stack>
            {rows.map(({ q, ok }) => (
              <Card key={q.id} onPress={() => router.push({ pathname: '/b/laporan/[id]', params: { id: q.id } })}>
                <Row>
                  <QuestCover quest={q} size={44} />
                  <Grow>
                    <Txt v="small" w={700} numberOfLines={1}>
                      {q.title}
                    </Txt>
                    <Txt v="xs" color="muted" style={styles.mt4}>
                      {rupiah(q.reward)} / player
                    </Txt>
                  </Grow>
                  <StatusBadge status={q.status} />
                </Row>
                <Row between style={styles.rowStat}>
                  <Txt v="xs" w={700} color="muted">
                    Selesai
                  </Txt>
                  <Txt v="xs" w={700}>
                    {ok}/{q.slots}
                  </Txt>
                </Row>
                <ProgressBar value={ok} max={q.slots} variant="teal" thin />
              </Card>
            ))}
          </Stack>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16, paddingTop: 8 },
  grow: { flex: 1 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mb8: { marginBottom: 8 },
  mb12: { marginBottom: 12 },
  rowStat: { marginTop: 12, marginBottom: 8 },
  stat: { backgroundColor: colors.surface, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: colors.line, flexGrow: 1 },
});
