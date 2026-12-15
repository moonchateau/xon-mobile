/**
 * Port of src/screens/player/Kerjakan.jsx — work on a taken quest: objectives,
 * proof (GPS, camera, text, link), automatic checks, and the status views
 * (ditinjau / ditolak / sengketa / selesai) with dispute, cancel, SOS and rating.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Camera, Check, ChevronRight, Clock, Gavel, Link2, Send, Siren, Trash2, Video } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CameraSheet, type CameraKind } from '@/components/work/CameraSheet';
import { CheckingOverlay } from '@/components/work/CheckingOverlay';
import { GpsCard, type GpsState } from '@/components/work/GpsCard';
import { QuestCover } from '@/components/quest/QuestCard';
import {
  AutoChecks,
  Avatar,
  Badge,
  Banner,
  BrandName,
  Button,
  Card,
  CheckItem,
  CtaBar,
  Divided,
  Divider,
  Empty,
  Field,
  FileRow,
  Hero,
  Ic,
  Inherit,
  Input,
  Kv,
  ProgressBar,
  ProofThumbs,
  Row,
  Screen,
  SectionHead,
  Sheet,
  Stack,
  Stars,
  StatusBadge,
  TopBar,
  Txt,
  Upload,
  XpTag,
} from '@/components/ui';
import { RULES } from '@xon/shared/mock';
import type { Proof, ProofPhoto } from '@xon/shared/types';
import { showSuccess } from '@/navigation/routes';
import { LocationError, type GeoFix } from '@/services/location';
import { useMe, useQuestHelpers, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { labelSisaHari, labelSisaJam, rupiah, tanggal, tanggalJam, waktuLalu } from '@xon/shared/format';

const STEPS = ['Diambil', 'Bukti', 'Cek otomatis', 'Review', 'Reward'];

export default function Kerjakan() {
  const { pid } = useLocalSearchParams<{ pid: string }>();
  const { api, services, showToast } = useStore();
  const { playerId } = useMe();
  const { participation, quest: getQuest, brandOf } = useQuestHelpers();
  const p = participation(pid);
  const q = p ? getQuest(p.questId) : undefined;
  const [photos, setPhotos] = useState<ProofPhoto[]>([]);
  const [video, setVideo] = useState<string | null>(null);
  const [text, setText] = useState(p?.proof?.text || '');
  const [link, setLink] = useState(p?.proof?.link || '');
  const [gps, setGps] = useState<GpsState>({ phase: 'idle' });
  const [fix, setFix] = useState<GeoFix | null>(null);
  const [consent, setConsent] = useState(false);
  const [camera, setCamera] = useState<CameraKind | null>(null);
  const [nowIso, setNowIso] = useState(() => new Date().toISOString());
  const [checking, setChecking] = useState(false);
  const [cancelSheet, setCancelSheet] = useState(false);
  const [disputeSheet, setDisputeSheet] = useState(false);
  const [disputeText, setDisputeText] = useState('');
  const [sos, setSos] = useState(false);
  const [rate, setRate] = useState(5);
  const [rateText, setRateText] = useState('');

  if (!p || !q || p.playerId !== playerId)
    return (
      <Screen topBar={<TopBar title="Progres Quest" backTo="/p/quest" />}>
        <Empty emoji="🤔" title="Quest tidak ditemukan" text="Mungkin sudah dibatalkan." />
      </Screen>
    );

  const brand = brandOf(q);
  const done = p.progress.filter(Boolean).length;
  const allDone = done === p.progress.length;
  const editable = p.status === 'berjalan' || (p.status === 'ditolak' && !p.final);
  const need = q.proof;
  const proofOk = (!need.photo || photos.length > 0) && (!need.video || !!video) && (!need.gps || gps.phase === 'ok') && (!need.text || text.trim().length >= 5) && (!need.link || link.trim().length >= 5);
  const canSubmit = allDone && proofOk && consent;
  const stepIdx = { berjalan: 1, ditolak: 1, ditinjau: 3, sengketa: 3, selesai: 4 }[p.status];
  const rateCta = p.status === 'selesai' && !p.brandRating;

  /** GPS check: a fix, then the radius (simulated mode returns the mockup's 38 m after 1.1 s). */
  const detect = async () => {
    setGps({ phase: 'cari' });
    try {
      const f = await services.location.getFix();
      setFix(f);
      const r = await services.location.checkRadius(q, f);
      setGps(r.ok ? { phase: 'ok', distM: r.distM } : { phase: 'out', distM: r.distM });
    } catch (e) {
      setGps({ phase: 'error', msg: e instanceof LocationError ? e.message : 'Lokasi tidak bisa dibaca. Coba lagi.' });
    }
  };
  /** A fix just for the photo stamp (camera opened before the GPS check). */
  const needFix = async () => {
    try {
      setFix(await services.location.getFix());
    } catch {
      // The stamp falls back to "GPS tidak tersedia".
    }
  };
  const openCamera = (k: CameraKind) => {
    setNowIso(new Date().toISOString());
    setCamera(k);
  };

  const submit = () => setChecking(true);
  const afterChecks = async () => {
    const proof: Proof = { photos, video, text, link, gps: need.gps && gps.phase === 'ok' ? { ok: true, distM: gps.distM } : null, ts: new Date().toISOString() };
    try {
      const { checks } = await api.submitProof({ pid: p.id, proof });
      const clean = Object.values(checks).every((c) => c !== 'gagal');
      setChecking(false);
      showSuccess({
        emoji: '📨',
        title: 'Bukti terkirim!',
        text: `${clean ? 'Semua cek otomatis lolos.' : 'Ada cek otomatis yang tidak lolos; brand akan menilainya.'} ${brand.name} punya waktu ${RULES.autoApproveHours} jam untuk meninjau — jika tidak direview, bukti otomatis lolos.`,
        primary: { label: 'Lihat Status', to: `/p/kerja/${p.id}` },
        secondary: { label: 'Cari Quest Lain', to: '/p/jelajah' },
      });
    } catch {
      setChecking(false);
      showToast('Gagal mengirim bukti. Coba lagi.', 'error');
    }
  };

  return (
    <Screen
      pad
      bottom={editable || rateCta ? 'cta' : 'nav'}
      topBar={
        <TopBar
          title="Progres Quest"
          backTo="/p/quest"
          right={
            !q.online && ['berjalan', 'ditolak'].includes(p.status) ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Darurat" onPress={() => setSos(true)} style={styles.sos}>
                <Ic icon={Siren} size={15} color="white" />
                <Txt pixel w={400} size={13} ls={0.06} color="white">
                  SOS
                </Txt>
              </Pressable>
            ) : null
          }
        />
      }
      footer={
        editable ? (
          <CtaBar>
            <Button icon={Send} iconSize={17} title={p.status === 'ditolak' ? 'Kirim Ulang Bukti' : 'Kirim Bukti'} style={styles.flex} disabled={!canSubmit} onPress={submit} />
          </CtaBar>
        ) : rateCta ? (
          <CtaBar>
            <Button
              title="Kirim Rating untuk Brand"
              style={styles.flex}
              onPress={async () => {
                await api.rateBrand({ pid: p.id, rating: rate, comment: rateText });
                showToast('Terima kasih! Rating membantu player lain');
              }}
            />
          </CtaBar>
        ) : null
      }>
      {/* Ringkasan */}
      <Card onPress={() => router.push({ pathname: '/p/quest/[id]', params: { id: q.id } })}>
        <Row top>
          <QuestCover quest={q} size={48} />
          <View style={styles.flex}>
            <Row between gap={6}>
              <View style={styles.shrink}>
                <Inherit color="muted">
                  <BrandName brand={brand} size="xs" />
                </Inherit>
              </View>
              <StatusBadge status={p.status} label={p.final ? 'Ditolak final' : undefined} />
            </Row>
            <Txt size={15} w={700} lh={1.35} numberOfLines={2} style={styles.mt4}>
              {q.title}
            </Txt>
          </View>
        </Row>
        <Divider style={styles.dividerTight} />
        <Row between>
          <Row gap={4} style={styles.shrink}>
            <Ic icon={Clock} size={13} color="muted" />
            <Txt v="xs" w={700} color="muted" style={styles.shrink}>
              Slot terkunci sampai {tanggal(q.endDate)} · {labelSisaHari(q.endDate)}
            </Txt>
          </Row>
          <ChevronRight size={14} color={colors.teal} />
        </Row>
      </Card>

      {/* Langkah */}
      <Card style={styles.stepsCard}>
        <View style={styles.stepsRow}>
          {STEPS.slice(1).map((s, k) => (
            <View key={s} style={[styles.stepLine, { left: `${k * 20 + 10}%`, backgroundColor: k + 1 <= stepIdx ? colors.success : colors.surface3 }]} />
          ))}
          {STEPS.map((s, i) => {
            const fail = (p.status === 'ditolak' || p.status === 'sengketa') && i === 3;
            const passed = i < stepIdx || p.status === 'selesai';
            const active = i === stepIdx;
            return (
              <View key={s} style={styles.stepCol}>
                <View style={[styles.stepBox, { backgroundColor: fail ? colors.danger : passed ? colors.success : active ? colors.primary : colors.surface3 }]}>
                  {fail ? (
                    <Txt pixel w={400} size={11} color={colors.black}>
                      !
                    </Txt>
                  ) : passed ? (
                    <Check size={15} strokeWidth={3} color={colors.black} />
                  ) : (
                    <Txt pixel w={400} size={11} ls={0.02} color={active ? colors.black : 'muted'}>
                      {i + 1}
                    </Txt>
                  )}
                </View>
                <Txt size={10} w={700} color={active ? 'primary' : 'muted'} center style={styles.mt4}>
                  {s}
                </Txt>
              </View>
            );
          })}
        </View>
      </Card>

      {/* Banner status */}
      {p.status === 'ditolak' ? (
        <Card outline="danger" style={styles.mt12}>
          <Txt v="small" w={700} color="danger">
            ✕ Bukti ditolak {p.final ? '(keputusan final)' : ''}
          </Txt>
          <Txt v="small" color="ink2" lh={1.5} style={styles.mt4}>
            Alasan: &quot;{p.rejectReason}&quot;
          </Txt>
          {!p.final ? (
            <Row gap={8} style={styles.mt12}>
              <View style={styles.flex}>
                <Txt v="xs" color="muted" strut>
                  Perbaiki lalu kirim ulang di bawah, atau ajukan sengketa jika menurutmu penolakan tidak adil.
                </Txt>
              </View>
              <Button size="sm" variant="soft" icon={Gavel} title="Sengketa" onPress={() => setDisputeSheet(true)} />
            </Row>
          ) : null}
        </Card>
      ) : null}
      {p.status === 'ditinjau' ? (
        <Banner tone="info" style={styles.mt12}>
          <Txt>⏳</Txt>
          <View style={styles.flex}>
            <Txt w={700}>Menunggu review {brand.name}</Txt>
            <Txt style={styles.mt4}>
              Dikirim {waktuLalu(p.submittedAt ?? '')}. Jika tidak direview, bukti <Txt w={700}>otomatis lolos {labelSisaJam(p.autoApproveAt ?? '')}</Txt> karena cek otomatis bersih.
            </Txt>
          </View>
        </Banner>
      ) : null}
      {p.status === 'sengketa' ? (
        <Banner tone="warning" style={styles.mt12}>
          <Txt>⚖️</Txt>
          <View style={styles.flex}>
            <Txt w={700}>Sengketa sedang ditinjau Admin XON</Txt>
            <Txt style={styles.mt4}>Keputusan maksimal 24 jam sejak diajukan dan akan tercatat. Alasan penolakan brand: &quot;{p.rejectReason}&quot;</Txt>
          </View>
        </Banner>
      ) : null}

      {/* Selesai */}
      {p.status === 'selesai' ? (
        <>
          <Hero tone="success" style={styles.mt12}>
            <Txt v="small" w={700} color="ink2">
              {p.autoApproved ? 'Lolos otomatis (48 jam tanpa review) 🎉' : p.adminApproved ? 'Disetujui admin via sengketa 🎉' : 'Reward diterima 🎉'}
            </Txt>
            <Txt size={28} w={800} style={styles.mt4}>
              +{rupiah(q.reward)}
            </Txt>
            <Row gap={6} style={styles.mt8}>
              <XpTag xp={p.xpEarned} />
              {p.xpEarned > q.xp ? <Badge tone="warning">🔥 bonus streak</Badge> : null}
              <Txt v="xs" color="ink2">
                · Masuk dompet {p.paidAt ? tanggal(p.paidAt) : ''}
              </Txt>
            </Row>
          </Hero>
          {p.review ? (
            <Card style={styles.mt12}>
              <Row>
                <Avatar name={brand.name} color={brand.color} size={40} square />
                <View style={styles.flex}>
                  <Txt v="small" w={700}>
                    Rating dari {brand.name}
                  </Txt>
                  <Stars value={p.review.rating} size={15} />
                </View>
                <Txt v="h2" pixel w={400}>
                  {p.review.rating}.0
                </Txt>
              </Row>
              {p.review.comment ? (
                <Txt size={14} color="ink2" lh={1.6} style={styles.mt12}>
                  &quot;{p.review.comment}&quot;
                </Txt>
              ) : null}
            </Card>
          ) : null}
          <Card style={styles.mt12}>
            <Txt v="small" w={700}>
              Rating kamu untuk {brand.name}
            </Txt>
            <Txt v="xs" color="muted" style={styles.mt4}>
              Rating dua arah: brand dengan rating buruk turun peringkat. Jika reputasi brand mencapai 0, brand mendapat label BAD BRAND.
            </Txt>
            {p.brandRating ? (
              <Row style={styles.mt12}>
                <Stars value={p.brandRating.rating} size={18} />
                <Txt v="xs" color="muted">
                  {p.brandRating.comment}
                </Txt>
              </Row>
            ) : (
              <>
                <View style={[styles.center, styles.mt12]}>
                  <Stars value={rate} onChange={setRate} size={30} large />
                </View>
                <Input multiline style={[styles.mt12, styles.minH70]} placeholder="Bagaimana pengalamanmu dengan brand ini? (opsional)" value={rateText} onChangeText={setRateText} />
              </>
            )}
          </Card>
        </>
      ) : null}

      {/* Hasil cek otomatis untuk bukti terkirim */}
      {p.checks && ['ditinjau', 'sengketa', 'ditolak', 'selesai'].includes(p.status) ? (
        <>
          <SectionHead
            title="Bukti Terkirim"
            right={
              <Txt v="xs" w={700} color="muted">
                {p.submittedAt ? tanggalJam(p.submittedAt) : ''}
              </Txt>
            }
          />
          <Card>
            {p.proof ? <ProofThumbs photos={p.proof.photos} video={p.proof.video} /> : null}
            {p.proof?.text ? (
              <Txt v="small" color="ink2" style={styles.mt12}>
                📝 {p.proof.text}
              </Txt>
            ) : null}
            {p.proof?.link ? (
              <Row gap={4} style={styles.mt8}>
                <Ic icon={Link2} size={13} color="teal" />
                <Txt v="small" color="teal">
                  {p.proof.link}
                </Txt>
              </Row>
            ) : null}
            <Divider />
            <AutoChecks checks={p.checks} ai={p.ai} compact />
          </Card>
        </>
      ) : null}

      {/* Checklist */}
      <SectionHead
        title="Rincian Tugas"
        right={
          <Txt v="small" w={700} color="success">
            {done}/{p.progress.length}
          </Txt>
        }
      />
      <Card style={styles.listCard}>
        <View style={styles.listBar}>
          <ProgressBar value={done} max={p.progress.length} variant="success" />
        </View>
        <Divided>
          {q.objectives.map((o, i) => (
            <CheckItem key={i} on={!!p.progress[i]} done={!!p.progress[i]} onPress={editable ? () => api.toggleObjective({ pid: p.id, index: i }) : undefined}>
              {o}
            </CheckItem>
          ))}
        </Divided>
      </Card>

      {/* Form bukti */}
      {editable ? (
        <>
          <SectionHead title={p.status === 'ditolak' ? 'Kirim Ulang Bukti' : 'Kirim Bukti'} />
          {!allDone ? (
            <Banner tone="info" style={styles.mb12}>
              <Txt>🔒</Txt>
              <Txt style={styles.flex}>Centang semua tugas dulu sebelum mengirim bukti.</Txt>
            </Banner>
          ) : null}
          <View style={{ opacity: allDone ? 1 : 0.45 }} pointerEvents={allDone ? 'auto' : 'none'}>
            {q.proofExample ? (
              <Banner tone="primary" style={styles.mb12}>
                <Txt>💡</Txt>
                <View style={styles.flex}>
                  <Txt>
                    <Txt w={700}>Contoh bukti:</Txt> {q.proofExample}
                  </Txt>
                </View>
              </Banner>
            ) : null}

            {need.gps ? <GpsCard quest={q} gps={gps} onDetect={detect} /> : null}

            {need.photo ? (
              <View style={styles.mb12}>
                <Upload icon={Camera} note="Galeri dinonaktifkan · waktu & GPS tercap otomatis" onPress={() => openCamera('photo')}>
                  Ambil foto dari kamera
                </Upload>
                {photos.length > 0 ? (
                  <View style={styles.mt8}>
                    <ProofThumbs photos={photos} />
                    <Pressable accessibilityRole="button" onPress={() => setPhotos(photos.slice(0, -1))} style={styles.delPhoto}>
                      <Ic icon={Trash2} size={12} color="muted" />
                      <Txt v="xs" color="muted">
                        Hapus foto terakhir
                      </Txt>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ) : null}
            {need.video ? (
              <View style={styles.mb12}>
                {video ? (
                  <FileRow
                    right={
                      <Pressable accessibilityRole="button" accessibilityLabel="Hapus video" onPress={() => setVideo(null)}>
                        <Ic icon={Trash2} size={15} color="muted" />
                      </Pressable>
                    }>
                    <Ic icon={Video} size={18} color="teal" />
                    <Txt numberOfLines={1} style={styles.flex}>
                      {video}
                    </Txt>
                  </FileRow>
                ) : (
                  <Upload tone="teal" icon={Video} iconSize={24} onPress={() => openCamera('video')}>
                    Rekam video dari kamera
                  </Upload>
                )}
              </View>
            ) : null}
            {need.text ? (
              <Field label="Keterangan">
                <Input multiline placeholder="Tuliskan hasil pengerjaanmu…" value={text} onChangeText={setText} />
              </Field>
            ) : null}
            {need.link ? (
              <Field label="Tautan">
                <Input placeholder="https://…" value={link} onChangeText={setLink} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
              </Field>
            ) : null}
            <Card flat>
              <Kv k="Waktu (otomatis)" v={tanggalJam(nowIso)} />
            </Card>
            <View style={styles.mt8}>
              <CheckItem on={consent} onPress={() => setConsent(!consent)}>
                <Txt size={14} w={500} lh={1.45} style={styles.consentTxt}>
                  Saya memberi hak pakai konten ini kepada brand dan tidak merekam orang lain tanpa izin.
                </Txt>
              </CheckItem>
            </View>
          </View>
          {p.status === 'berjalan' ? (
            <Pressable accessibilityRole="button" onPress={() => setCancelSheet(true)} style={styles.cancel}>
              <Txt v="small" w={700} color="danger">
                Batalkan quest
              </Txt>
            </Pressable>
          ) : null}
        </>
      ) : null}

      {/* Kamera */}
      <CameraSheet
        kind={camera}
        nowIso={nowIso}
        gpsLabel={fix?.label ?? null}
        onNeedFix={needFix}
        photoCount={photos.length}
        onClose={() => setCamera(null)}
        onPhoto={(ph) => {
          setPhotos([...photos, ph]);
          setCamera(null);
          showToast('Foto tersimpan dengan cap waktu & GPS');
        }}
        onVideo={(name) => {
          setVideo(name);
          setCamera(null);
          showToast('Video direkam');
        }}
      />

      {checking ? <CheckingOverlay items={services.autoCheck.steps(need)} onDone={afterChecks} /> : null}

      {/* Batal */}
      <Sheet open={cancelSheet} onClose={() => setCancelSheet(false)} title="Batalkan quest?" subtitle={`Slot dibuka kembali untuk player lain. Penalti: reputasi −${RULES.cancelRepPenalty} dan XP −${RULES.cancelXpPenalty}.`}>
        <Row style={styles.mt8}>
          <Button variant="ghost" title="Tidak jadi" style={styles.flex} onPress={() => setCancelSheet(false)} />
          <Button
            variant="dangerSoft"
            title="Ya, batalkan"
            style={styles.flex}
            onPress={async () => {
              await api.cancelParticipation({ pid: p.id });
              showToast(`Quest dibatalkan · reputasi −${RULES.cancelRepPenalty}, XP −${RULES.cancelXpPenalty}`, 'info');
              setCancelSheet(false);
              router.replace('/p/quest');
            }}
          />
        </Row>
      </Sheet>

      {/* Sengketa */}
      <Sheet open={disputeSheet} onClose={() => setDisputeSheet(false)} title="Ajukan sengketa" subtitle="Admin XON akan meninjau bukti, alasan brand, dan penjelasanmu. Keputusan maksimal 24 jam dan bersifat final.">
        <Input multiline placeholder="Jelaskan mengapa penolakan tidak tepat…" value={disputeText} onChangeText={setDisputeText} />
        <Button
          block
          style={styles.mt16}
          title="Kirim ke Admin"
          disabled={disputeText.trim().length < 10}
          onPress={async () => {
            await api.openDispute({ pid: p.id, reason: disputeText.trim() });
            setDisputeSheet(false);
            showToast('Sengketa diajukan ke Admin XON');
          }}
        />
      </Sheet>

      {/* Darurat */}
      <Sheet open={sos} onClose={() => setSos(false)} title="Bantuan darurat" subtitle="Keselamatanmu nomor satu. Quest offline hanya boleh di tempat umum.">
        <Stack>
          <Button block variant="danger" title="📞 Telepon 112" onPress={() => showToast('Menghubungi 112… (simulasi)', 'info')} />
          <Button block variant="ghost" title="📍 Bagikan lokasi ke kontak darurat" onPress={() => showToast('Lokasi dibagikan ke kontak darurat (simulasi)', 'info')} />
          <Button
            block
            variant="ghost"
            title="🚩 Laporkan masalah keamanan di lokasi"
            onPress={() => {
              setSos(false);
              showToast('Laporan keamanan dikirim ke Admin XON');
            }}
          />
        </Stack>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1, minWidth: 0 },
  center: { alignItems: 'center' },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mb12: { marginBottom: 12 },
  minH70: { minHeight: 70 },
  dividerTight: { marginVertical: 12 },
  sos: { height: 38, paddingHorizontal: 14, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.danger },
  stepsCard: { marginTop: 12, paddingVertical: 14, paddingHorizontal: 8 },
  stepsRow: { flexDirection: 'row' },
  // `.col` (gap 4) + `.mt4` on the label.
  stepCol: { flex: 1, alignItems: 'center', gap: 4 },
  stepLine: { position: 'absolute', top: 13, width: '20%', height: 3 },
  stepBox: { width: 28, height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  listCard: { paddingVertical: 6 },
  listBar: { paddingTop: 6, paddingBottom: 4 },
  delPhoto: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  consentTxt: { flex: 1, paddingTop: 1 },
  cancel: { height: 44, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
});
