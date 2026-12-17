/**
 * Port of src/screens/brand/TinjauBukti.jsx — brand reviews a submission: player,
 * proof, map, automatic checks, task progress; approve & pay with a rating, or reject.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Check, ChevronRight, Link2, RotateCcw } from 'lucide-react-native';
import { useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { ApproveSheet } from '@/components/brand/review/ApproveSheet';
import { PlayerSummary } from '@/components/brand/review/PlayerSummary';
import { RejectSheet } from '@/components/brand/review/RejectSheet';
import { AutoChecks, Banner, Button, Card, CheckItem, CtaBar, Divided, Divider, Empty, Kv, ProgressBar, ProofThumbs, Row, Screen, SectionHead, Stars, StatusBadge, TopBar, Txt, MapView } from '@/components/ui';
import { showSuccess } from '@/navigation/routes';
import { useMe, useQuestHelpers, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { labelSisaJam, rupiah, tanggal, tanggalJam } from '@xon/shared/format';

/** Button icon with the mockup's `strokeWidth={3}` check mark. */
const BoldCheck = (props: ComponentProps<typeof Check>) => <Check {...props} strokeWidth={3} />;

export default function TinjauBukti() {
  const { pid } = useLocalSearchParams<{ pid: string }>();
  const { state, api, attempt, showToast } = useStore();
  const { brandId } = useMe();
  const { participation, quest: getQuest, playerOf } = useQuestHelpers();
  const [approve, setApprove] = useState(false);
  const [reject, setReject] = useState(false);
  const p = participation(pid);
  const q = p ? getQuest(p.questId) : undefined;

  if (!p || !q || q.brandId !== brandId)
    return (
      <Screen topBar={<TopBar title="Review Bukti" />}>
        <Empty emoji="🤔" title="Data tidak ditemukan" />
      </Screen>
    );

  const w = playerOf(p.playerId);
  const done = p.progress.filter(Boolean).length;
  const completed = state.participations.filter((x) => x.playerId === w.id && x.status === 'selesai').length;
  const flagged = !!p.checks && Object.values(p.checks).includes('gagal');
  const dispute = p.disputeId ? state.disputes.find((d) => d.id === p.disputeId) : null;
  // Posisi GPS player relatif terhadap radius (simulasi)
  const dist = p.proof?.gps?.distM ?? 0;
  const offset = Math.min(30, (dist / Math.max(q.radius, 1)) * 12);
  const toQuest = () => router.push({ pathname: '/b/quest/[id]', params: { id: q.id } });

  const pay = async (rating: number, comment: string) => {
    const done = await attempt(api.approveWork({ pid: p.id, rating, comment }));
    setApprove(false);
    if (!done) return;
    const next = state.participations.find((x) => x.id !== p.id && x.questId === q.id && x.status === 'ditinjau');
    showSuccess({
      emoji: '💸',
      title: 'Disetujui & dibayar!',
      text: `${rupiah(q.reward)} dari escrow otomatis dibayarkan ke ${w.name}, beserta rating ${rating} bintang darimu.`,
      primary: next ? { label: 'Review Bukti Berikutnya', to: `/b/tinjau/${next.id}` } : { label: 'Kembali ke Quest', to: `/b/quest/${q.id}` },
      secondary: { label: 'Ke Beranda', to: '/b/beranda' },
      confetti: true,
    });
  };

  const doReject = async (reason: string) => {
    const done = await attempt(api.rejectWork({ pid: p.id, reason }));
    setReject(false);
    if (!done) return;
    showToast('Bukti ditolak. Player bisa kirim ulang atau ajukan sengketa.', 'info');
  };

  return (
    <Screen
      pad
      bottom={p.status === 'ditinjau' ? 'cta' : 'nav'}
      topBar={<TopBar title="Review Bukti" backTo={`/b/quest/${q.id}`} />}
      footer={
        p.status === 'ditinjau' ? (
          <CtaBar>
            <Button variant="ghost" icon={RotateCcw} iconSize={16} title="Tolak" onPress={() => setReject(true)} />
            <Button variant="success" icon={BoldCheck} style={styles.flex} title="Setujui & Bayar" onPress={() => setApprove(true)} />
          </CtaBar>
        ) : null
      }>
      <PlayerSummary player={w} completed={completed} onMessage={() => showToast('Fitur chat segera hadir', 'info')} />

      <Card row onPress={toQuest} style={styles.mt12}>
        <View style={styles.flexMin}>
          <Txt v="xs" w={700} color="muted">
            Quest · {rupiah(q.reward)}
          </Txt>
          <Txt v="small" w={700} numberOfLines={1}>
            {q.title}
          </Txt>
        </View>
        <StatusBadge status={p.status} />
        <ChevronRight size={18} color={colors.muted} />
      </Card>

      {p.status === 'ditinjau' ? (
        <Banner tone={flagged ? 'danger' : 'info'} style={styles.mt12}>
          <Txt>{flagged ? '⚠️' : '⏱️'}</Txt>
          <View style={styles.flex}>
            {flagged ? (
              <Txt>
                <Txt w={700}>Cek otomatis menemukan masalah.</Txt> Bukti ini tidak akan lolos otomatis — mohon review manual.
              </Txt>
            ) : (
              <Txt>
                Cek otomatis bersih. Jika tidak direview, bukti <Txt w={700}>otomatis lolos {labelSisaJam(p.autoApproveAt ?? '')}</Txt>.
              </Txt>
            )}
          </View>
        </Banner>
      ) : null}
      {p.status === 'berjalan' ? (
        <Banner tone="info" style={styles.mt12}>
          <Txt>🛠️</Txt>
          <Txt style={styles.flex}>Player masih mengerjakan quest. Slot terkunci sampai {tanggal(q.endDate)}.</Txt>
        </Banner>
      ) : null}
      {p.status === 'ditolak' ? (
        <Banner tone="warning" style={styles.mt12}>
          <Txt>↩️</Txt>
          <View style={styles.flex}>
            <Txt w={700}>{p.final ? 'Ditolak final (keputusan admin)' : 'Ditolak — menunggu kirim ulang'}</Txt>
            <Txt style={styles.mt4}>Alasan: &quot;{p.rejectReason}&quot;</Txt>
          </View>
        </Banner>
      ) : null}
      {dispute ? (
        <Card outline="danger" style={styles.mt12}>
          <Row between>
            <Txt v="small" w={700}>
              ⚖️ Sengketa
            </Txt>
            <StatusBadge status={dispute.status} label={dispute.status === 'terbuka' ? `SLA ${labelSisaJam(dispute.slaDue)}` : dispute.winner === 'player' ? 'Player menang' : 'Brand menang'} />
          </Row>
          <Txt v="small" color="ink2" lh={1.5} style={styles.mt8}>
            Alasan player: &quot;{dispute.reason}&quot;
          </Txt>
          {dispute.note ? (
            <Txt v="small" style={styles.mt8}>
              Keputusan admin: {dispute.note}
            </Txt>
          ) : null}
        </Card>
      ) : null}

      {/* Bukti */}
      {p.proof ? (
        <>
          <SectionHead
            title="Bukti"
            right={
              <Txt v="xs" w={700} color="muted">
                {p.submittedAt ? tanggalJam(p.submittedAt) : ''}
              </Txt>
            }
          />
          <Card>
            <ProofThumbs photos={p.proof.photos} video={p.proof.video} />
            {p.proof.text ? (
              <View style={styles.note}>
                <Txt v="xs" w={700} color="muted">
                  Keterangan
                </Txt>
                <Txt v="small" lh={1.5} style={styles.mt4}>
                  {p.proof.text}
                </Txt>
              </View>
            ) : null}
            {p.proof.link ? (
              <Row gap={4} style={styles.mt12}>
                <Link2 size={14} color={colors.teal} />
                <Txt v="small" color="teal" style={styles.shrink}>
                  {p.proof.link}
                </Txt>
              </Row>
            ) : null}
          </Card>
        </>
      ) : null}

      {/* Peta */}
      {p.proof?.gps && q.mapPos ? (
        <>
          <SectionHead
            title="Peta Lokasi"
            right={
              <Txt v="xs" w={700} color={p.proof.gps.ok ? 'success' : 'danger'}>
                {dist >= 1000 ? `${String((dist / 1000).toFixed(1)).replace('.', ',')} km` : `${dist} m`} dari titik
              </Txt>
            }
          />
          <Card style={styles.mapCard}>
            <MapView
              height={160}
              pins={[{ id: 'q', x: q.mapPos.x, y: q.mapPos.y, label: '📍' }]}
              radius={{ x: q.mapPos.x, y: q.mapPos.y + 2, size: 70 }}
              me={{ x: Math.min(95, q.mapPos.x + offset), y: Math.min(92, q.mapPos.y + 2 + offset / 2) }}
              legend={`● player · radius ${q.radius} m`}
            />
          </Card>
        </>
      ) : null}

      {/* Cek otomatis */}
      {p.checks ? (
        <>
          <SectionHead title="Verifikasi Otomatis" />
          <Card>
            <AutoChecks checks={p.checks} ai={p.ai} />
          </Card>
        </>
      ) : null}

      <SectionHead
        title="Progres Tugas"
        right={
          <Txt v="small" w={700} color="success">
            {done}/{p.progress.length}
          </Txt>
        }
      />
      <Card style={styles.listCard}>
        <View style={styles.listBar}>
          <ProgressBar value={done} max={p.progress.length} variant="success" thin />
        </View>
        <Divided>
          {q.objectives.map((o, i) => (
            <CheckItem key={i} on={!!p.progress[i]}>
              <Txt size={14} w={600} lh={1.45} color={p.progress[i] ? undefined : 'muted'} style={styles.checkTxt}>
                {o}
              </Txt>
            </CheckItem>
          ))}
        </Divided>
      </Card>

      {p.status === 'selesai' ? (
        <>
          <SectionHead title="Pembayaran & Rating" />
          <Card>
            <Kv k={p.autoApproved ? 'Lolos otomatis' : p.adminApproved ? 'Disetujui admin' : 'Dibayar'} v={`${rupiah(q.reward)} · ${p.paidAt ? tanggal(p.paidAt) : ''}`} color="success" />
            {p.review ? (
              <>
                <Divider />
                <Txt v="xs" w={700} color="muted">
                  Rating kamu untuk player
                </Txt>
                <Stars value={p.review.rating} size={16} />
                <Txt v="small" color="ink2" style={styles.mt8}>
                  {p.review.comment}
                </Txt>
              </>
            ) : (
              <Txt v="xs" color="muted" style={styles.mt8}>
                Tidak ada rating (lolos otomatis / keputusan admin).
              </Txt>
            )}
            {p.brandRating ? (
              <>
                <Divider />
                <Txt v="xs" w={700} color="muted">
                  Rating player untuk brand kamu
                </Txt>
                <Stars value={p.brandRating.rating} size={16} />
                {p.brandRating.comment ? (
                  <Txt v="small" color="ink2" style={styles.mt8}>
                    {p.brandRating.comment}
                  </Txt>
                ) : null}
              </>
            ) : null}
          </Card>
        </>
      ) : null}

      <ApproveSheet open={approve} onClose={() => setApprove(false)} playerName={w.name} reward={q.reward} onPay={pay} />
      <RejectSheet open={reject} onClose={() => setReject(false)} onReject={doReject} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexMin: { flex: 1, minWidth: 0 },
  shrink: { flexShrink: 1 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  note: { marginTop: 12, backgroundColor: colors.surface2, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12 },
  mapCard: { padding: 10 },
  listCard: { paddingVertical: 6 },
  listBar: { paddingTop: 6, paddingBottom: 4 },
  checkTxt: { flex: 1, paddingTop: 1 },
});
