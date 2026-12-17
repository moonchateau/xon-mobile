/**
 * Port of src/screens/player/DetailQuest.jsx — quest detail, the "take quest"
 * confirmation sheet (→ success screen) and the report sheet.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Check, CheckCircle2, Clock, Flag, Lock, Share2, ShieldAlert, Star, Users, Wallet, Zap } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { SlotInfo } from '@/components/quest/QuestCard';
import { Avatar, Avatars, Badge, Banner, BrandName, Bullet, Button, Card, Checkbox, CtaBar, Empty, Field, Grid, Grow, Ic, IconButton, Inherit, Input, Kv, MapView, Pop, ProofThumbs, Row, Screen, SectionHead, Sheet, Stack, Chip, Tier, Timeline, TlItem, TopBar, Txt, XpTag, type IconComponent } from '@/components/ui';
import { DIFFICULTY_LABEL, PROOF_TYPES, REPORT_REASONS, RULES, kategoriById } from '@xon/shared/mock';
import { showSuccess } from '@/navigation/routes';
import { useMe, useQuestHelpers, useStore } from '@/store/AppStore';
import { colors, detailStatusBar, scene, shadows } from '@/theme/tokens';
import { durasi, labelSisaHari, rupiah, tanggal } from '@xon/shared/format';

const AGREE = ['Saya memenuhi semua syarat quest ini', 'Saya setuju S&K XON dan memberi hak pakai konten kepada brand'];

export default function DetailQuest() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api, attempt, showToast } = useStore();
  const { player, playerId } = useMe();
  const { quest: getQuest, participantsOf, myParticipation, canTake, takenToday, brandOf, playerOf, invitedTo } = useQuestHelpers();
  const [sheet, setSheet] = useState(false);
  const [report, setReport] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [agree, setAgree] = useState([false, false]);
  const quest = getQuest(id);

  if (!quest || quest.status === 'takedown')
    return (
      <Screen topBar={<TopBar title="Quest" />}>
        <Empty emoji={quest ? '🚫' : '🤔'} title={quest ? 'Quest sudah diturunkan' : 'Quest tidak ditemukan'} text={quest ? 'Quest ini melanggar kebijakan dan sudah diturunkan oleh Admin XON.' : undefined} />
      </Screen>
    );

  const k = kategoriById(quest.category);
  const brand = brandOf(quest);
  const mine = myParticipation(quest.id);
  const check = canTake(quest);
  const invited = invitedTo(quest.id);
  const people = participantsOf(quest.id)
    .map((p) => playerOf(p.playerId))
    .filter((x) => !!x);
  const streakBonus = player.streak?.bonus ? RULES.streakBonusXp : 0;

  const take = async () => {
    const done = await attempt(api.takeQuest({ questId: quest.id, playerId }));
    setSheet(false);
    if (!done) return;
    const { pid } = done.value;
    showSuccess({
      emoji: '🔒',
      title: 'Slot terkunci untukmu!',
      text: `Selesaikan "${quest.title}" sebelum ${tanggal(quest.endDate)}. Kirim bukti dari kamera dengan GPS aktif.`,
      extra: [`+${quest.xp} XP`, rupiah(quest.reward)],
      primary: { label: 'Mulai Kerjakan', to: `/p/kerja/${pid}` },
      secondary: { label: 'Kembali ke Beranda', to: '/p/beranda' },
      confetti: true,
    });
  };

  const sendReport = async () => {
    if (!(await attempt(api.reportQuest({ questId: quest.id, playerId, reason, note })))) return;
    setReport(false);
    setReason('');
    setNote('');
    showToast('Laporan terkirim ke Admin XON');
  };

  let cta;
  if (mine) cta = <Button title="Lihat Progres Saya" style={styles.flex} onPress={() => router.push({ pathname: '/p/kerja/[pid]', params: { pid: mine.id } })} />;
  else if (!check.ok && check.reason === 'kyc') cta = <Button variant="teal" icon={ShieldAlert} iconSize={17} title="Verifikasi untuk Ambil" style={styles.flex} onPress={() => router.push('/p/kyc')} />;
  else if (!check.ok && check.reason === 'level')
    cta = <Button variant="ghost" icon={Lock} iconSize={16} title={`Butuh level ${quest.minLevel[0].toUpperCase() + quest.minLevel.slice(1)}`} style={styles.flex} onPress={() => router.push('/p/level')} />;
  else if (!check.ok) cta = <Button variant="ghost" disabled title={check.label} style={styles.flex} />;
  else cta = <Button title="Ambil Quest" style={styles.flex} onPress={() => setSheet(true)} />;
  const lvlLocked = !mine && !check.ok && check.reason === 'level';
  const kycLocked = !check.ok && check.reason === 'kyc';

  return (
    <Screen
      bottom="cta"
      statusBarBg={detailStatusBar}
      footer={
        <CtaBar>
          <View style={styles.reward}>
            <Txt v="xs" w={700} color="muted">
              Reward
            </Txt>
            <Txt size={18} w={800}>
              {rupiah(quest.reward)}
            </Txt>
          </View>
          {cta}
        </CtaBar>
      }>
      <View style={[styles.hero, { backgroundImage: `linear-gradient(180deg, ${k.color}30, transparent)` }]}>
        <TopBar
          title=""
          variant="clear"
          right={
            <>
              <IconButton icon={Flag} size={18} solid label="Laporkan quest" onPress={() => setReport(true)} />
              <IconButton icon={Share2} size={18} solid label="Bagikan" onPress={() => showToast('Tautan quest disalin', 'info')} />
            </>
          }
        />
        <Pop style={styles.emoji}>
          <Txt size={64}>{k.emoji}</Txt>
        </Pop>
      </View>

      <View style={styles.pad}>
        <Card style={{ boxShadow: shadows.card }}>
          <Row>
            <Avatar name={brand.name} color={brand.color} size={38} square />
            <Grow>
              <BrandName brand={brand} />
              <Row gap={4}>
                <Inherit size={11.5} color="muted">
                  <Ic icon={Star} size={11} fill={colors.primary} color={colors.primary} />
                  <Txt>
                    {brand.rating || '–'} · Reputasi {brand.reputation}
                  </Txt>
                </Inherit>
              </Row>
            </Grow>
          </Row>
          <Txt v="h2" lh={1.3} style={styles.mt12}>
            {quest.title}
          </Txt>
          <Row wrap gap={6} style={styles.mt12}>
            <Badge tone="primary">{`${k.emoji} ${k.label}`}</Badge>
            <Tier level={quest.minLevel} />
            <Badge tone="neutral">{DIFFICULTY_LABEL[quest.difficulty]}</Badge>
            {mine ? <Badge tone="success">✓ Sudah kamu ambil</Badge> : null}
          </Row>
        </Card>

        {invited ? (
          <Banner tone="teal" style={styles.mt12}>
            <Txt>✉️</Txt>
            <Txt style={styles.flex}>
              <Txt w={700}>Kamu diundang khusus</Txt> oleh {brand.name} berdasarkan profil reputasimu.
            </Txt>
          </Banner>
        ) : null}
        {brand.badBrand ? (
          <Banner tone="danger" style={styles.mt12}>
            <Txt>⚠️</Txt>
            <Txt style={styles.flex}>
              <Txt w={700}>BAD BRAND:</Txt> reputasi brand ini 0 karena rating buruk dari player. Reward minimal untuk brand ini dinaikkan menjadi {rupiah(RULES.badBrandMinReward)}.
            </Txt>
          </Banner>
        ) : null}
        {lvlLocked ? (
          <Banner tone="primary" style={styles.mt12}>
            <Ic icon={Lock} size={16} />
            <Txt style={styles.flex}>
              Quest ini terkunci untuk level <Txt w={700}>{quest.minLevel}</Txt>. Jadikan target: lihat syarat naik level di halaman Level.
            </Txt>
          </Banner>
        ) : null}
        {kycLocked ? (
          <Banner tone="info" style={styles.mt12}>
            <Txt>🪪</Txt>
            <Txt style={styles.flex}>Akun belum terverifikasi: kamu hanya bisa melihat quest. Verifikasi KTP + selfie untuk mengambilnya.</Txt>
          </Banner>
        ) : null}

        <Grid cols={2} gap={10} style={styles.mt12}>
          <Tile icon={Wallet} k="Reward">
            <Txt color="primary">{rupiah(quest.reward)}</Txt>
          </Tile>
          <Tile icon={Zap} k="XP">
            <XpTag xp={quest.xp + streakBonus} />
            {streakBonus ? (
              <Txt v="xs" w={400} color="muted">
                {' '}
                (incl. streak)
              </Txt>
            ) : null}
          </Tile>
          <Tile icon={Clock} k="Deadline" size={13.5} sub={labelSisaHari(quest.endDate)}>
            {tanggal(quest.endDate)}
          </Tile>
          <Tile icon={Users} k="Estimasi durasi" size={13.5}>
            ±{durasi(quest.durationMin)}
          </Tile>
        </Grid>

        <Card style={styles.mt12}>
          <SlotInfo quest={quest} compact />
          {people.length > 0 ? (
            <Row style={styles.mt12}>
              <Avatars>
                {people.slice(0, 5).map((w) => (
                  <Avatar key={w!.id} name={w!.name} color={w!.color} size={26} />
                ))}
              </Avatars>
              <Txt v="xs" w={700} color="muted">
                {people.length} player sudah bergabung
              </Txt>
            </Row>
          ) : null}
        </Card>

        <SectionHead title="Lokasi" right={!quest.online ? <Txt v="xs" w={700} color="muted">Radius {quest.radius} m</Txt> : undefined} />
        {quest.online ? (
          <Card row>
            <Txt size={24}>🌐</Txt>
            <Txt v="small" color="ink2" style={styles.flex}>
              {quest.location}. Tidak perlu datang ke lokasi.
            </Txt>
          </Card>
        ) : (
          <Card style={styles.mapCard}>
            {quest.mapPos ? (
              <MapView height={170} pins={[{ id: quest.id, x: quest.mapPos.x, y: quest.mapPos.y, label: '📍' }]} radius={{ x: quest.mapPos.x, y: quest.mapPos.y + 2, size: 70 }} />
            ) : (
              <View style={[styles.noMap, scene.map]}>
                <Badge tone="neutral">{`Di luar area peta · ${quest.distanceKm} km`}</Badge>
              </View>
            )}
            <Row style={styles.where}>
              <Grow>
                <Txt v="small" w={700}>
                  {quest.location}
                </Txt>
                <Txt v="xs" color="muted">
                  {quest.distanceKm != null ? `${String(quest.distanceKm).replace('.', ',')} km dari lokasimu` : ''}
                </Txt>
              </Grow>
            </Row>
            <Banner tone="info" style={styles.safe}>
              <Txt>🛡️</Txt>
              <Txt style={styles.flex}>Quest offline hanya di tempat umum. Bukti hanya diterima jika GPS berada di dalam radius {quest.radius} m.</Txt>
            </Banner>
          </Card>
        )}

        {quest.goal ? (
          <>
            <SectionHead title="Tujuan" />
            <Txt size={14} lh={1.6} color="ink2">
              🎯 {quest.goal}
            </Txt>
          </>
        ) : null}

        <SectionHead title="Deskripsi" />
        <Txt size={14} lh={1.65} color="ink2">
          {quest.description}
        </Txt>

        <SectionHead title="Rincian Tugas" />
        <Card>
          <Stack gap={8}>
            {quest.objectives.map((o, i) => (
              <Bullet key={i} bg="primary50" color="primary" marker={<Txt pixel w={400}>{i + 1}</Txt>}>
                {o}
              </Bullet>
            ))}
          </Stack>
        </Card>

        <SectionHead title="Syarat" />
        <Card>
          <Stack gap={8}>
            {quest.requirements.map((r, i) => (
              <Bullet key={i} bg="success50" color="success" marker={<Check size={13} strokeWidth={3} color={colors.success} />}>
                {r}
              </Bullet>
            ))}
          </Stack>
        </Card>

        <SectionHead title="Kriteria & Contoh Bukti" />
        <Card>
          <Row wrap gap={6}>
            {PROOF_TYPES.filter((t) => quest.proof[t.id as keyof typeof quest.proof]).map((t) => (
              <Badge key={t.id} tone="teal" style={styles.proofBadge}>{`${t.emoji} ${t.label}`}</Badge>
            ))}
          </Row>
          {quest.proofExample ? (
            <Row top gap={12} style={styles.mt12}>
              <View style={styles.thumb}>
                <ProofThumbs photos={[{ name: 'contoh.jpg', ts: quest.startDate, gps: 'contoh' }]} />
              </View>
              <Grow>
                <Txt v="xs" w={700} color="muted">
                  CONTOH BUKTI
                </Txt>
                <Txt v="small" color="ink2" lh={1.5} style={styles.mt4}>
                  {quest.proofExample}
                </Txt>
              </Grow>
            </Row>
          ) : null}
        </Card>

        <SectionHead title="Alur Quest" />
        <Card>
          <Timeline>
            <TlItem state={mine ? 'done' : undefined} title="Ambil quest — slot terkunci untukmu" desc={`Sampai deadline ${tanggal(quest.endDate)}`} />
            <TlItem state={mine?.status === 'berjalan' ? 'now' : undefined} title="Kirim bukti" desc="Foto/video kamera, GPS & waktu tercatat otomatis" />
            <TlItem title="Cek otomatis" desc="Radius GPS, waktu, hash foto duplikat" />
            <TlItem title="Review brand (maks. 48 jam)" desc="Tidak direview 48 jam → otomatis lolos jika cek bersih" />
            <TlItem title="Reward cair ke dompet" desc={`${rupiah(quest.reward)} + ${quest.xp} XP`} />
          </Timeline>
        </Card>

        <SectionHead title="Tentang Brand" />
        <Card>
          <Row>
            <Avatar name={brand.name} color={brand.color} size={44} square />
            <Grow>
              <BrandName brand={brand} />
              <Txt v="xs" color="muted">
                {brand.city} · {brand.totalQuests} quest dibuka
              </Txt>
            </Grow>
            {brand.kyb?.status === 'lolos' ? <Badge tone="teal">Terverifikasi</Badge> : null}
          </Row>
          <Txt v="small" color="ink2" lh={1.55} style={styles.mt12}>
            {brand.bio}
          </Txt>
        </Card>

        <Pressable accessibilityRole="button" onPress={() => setReport(true)} style={styles.reportBtn}>
          <Flag size={15} color={colors.danger} />
          <Txt size={15} w={700} color="danger">
            Laporkan quest ini
          </Txt>
        </Pressable>
      </View>

      {/* Ambil quest */}
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Ambil quest ini?" subtitle="Slot akan terkunci untukmu sampai deadline.">
        <Card flat>
          <Kv k="Reward" v={rupiah(quest.reward)} color="primary" />
          <Kv k="XP" v={`+${quest.xp + streakBonus} XP`} color="teal" />
          <Kv k="Slot terkunci sampai" v={tanggal(quest.endDate)} />
          <Kv k="Kuota quest hari ini" v={`${takenToday + 1}/${RULES.dailyQuestLimit}`} />
        </Card>
        <Banner tone="warning" style={styles.mt12}>
          <Txt>⚠️</Txt>
          <Txt style={styles.flex}>
            Membatalkan quest akan menurunkan reputasi (−{RULES.cancelRepPenalty}) dan XP (−{RULES.cancelXpPenalty}).
          </Txt>
        </Banner>
        {AGREE.map((t, i) => (
          <Pressable key={i} accessibilityRole="checkbox" accessibilityState={{ checked: agree[i] }} onPress={() => setAgree(agree.map((v, j) => (j === i ? !v : v)))} style={styles.agree}>
            <Checkbox on={agree[i]} />
            <Txt size={13.5} w={600} lh={1.45} style={styles.agreeTxt}>
              {t}
            </Txt>
          </Pressable>
        ))}
        <Button block icon={CheckCircle2} title="Ya, Ambil & Kunci Slot" style={styles.mt12} disabled={!agree.every(Boolean)} onPress={take} />
      </Sheet>

      {/* Laporkan */}
      <Sheet open={report} onClose={() => setReport(false)} title="Laporkan quest" subtitle="Laporan diteruskan ke Admin XON. Quest yang terbukti melanggar akan diturunkan dengan cepat.">
        <View style={styles.reasons}>
          {REPORT_REASONS.map((r) => (
            <Chip key={r} active={reason === r} onPress={() => setReason(r)}>
              {r}
            </Chip>
          ))}
        </View>
        <Field label="Keterangan (opsional)" style={styles.mt16}>
          <Input multiline style={styles.note} placeholder="Contoh: admin meminta transfer biaya aktivasi…" value={note} onChangeText={setNote} />
        </Field>
        <Button block variant="danger" title="Kirim Laporan" disabled={!reason} onPress={sendReport} />
      </Sheet>
    </Screen>
  );
}

/** `.info-tile` with a value line (`.v`) and an optional muted line below it. */
function Tile({ icon, k, size = 14.5, sub, children }: { icon: IconComponent; k: string; size?: number; sub?: string; children: ReactNode }) {
  return (
    <View style={styles.tile}>
      <Row gap={5}>
        <Inherit size={11.5} w={600} color="muted">
          <Ic icon={icon} size={13} />
          <Txt>{k}</Txt>
        </Inherit>
      </Row>
      <Txt size={size} w={800} style={styles.mt4}>
        {children}
      </Txt>
      {sub ? (
        <Txt v="xs" color="muted">
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12, flexGrow: 1 },
  flex: { flex: 1 },
  pad: { paddingHorizontal: 16, marginTop: -40 },
  hero: { paddingBottom: 52 },
  emoji: { alignSelf: 'center', paddingTop: 64 },
  reward: { minWidth: 0 },
  mt4: { marginTop: 4 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mapCard: { padding: 10 },
  noMap: { height: 120, borderRadius: 14, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  where: { marginTop: 12, paddingHorizontal: 4, paddingBottom: 4 },
  safe: { margin: 4, marginTop: 8 },
  proofBadge: { height: 28 },
  thumb: { width: 84, flexShrink: 0 },
  reportBtn: { height: 44, marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  agree: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 10 },
  agreeTxt: { flex: 1, paddingTop: 1 },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: { minHeight: 80 },
});
