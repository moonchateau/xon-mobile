/**
 * Port of src/screens/brand/BuatQuest.jsx — create a quest (`/b/buat`) or edit
 * an existing one (`/b/buat/[id]`) in five steps; UMKM templates skip to step 3.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { ShieldAlert, Sparkles, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import {
  Avatar,
  Badge,
  Banner,
  BrandName,
  Button,
  Card,
  CheckRow,
  Chip,
  Chips,
  CtaBar,
  DateField,
  Divider,
  Empty,
  Field,
  Grid,
  Input,
  Kv,
  Link,
  MapView,
  Pressy,
  Rise,
  Row,
  Screen,
  Select,
  SelectTile,
  Sheet,
  Stack,
  Stepper,
  Steps,
  Tier,
  TopBar,
  Txt,
  XpTag,
} from '@/components/ui';
import { CITIES, DIFFICULTY_LABEL, KATEGORI, LEVELS, PROOF_TYPES, RULES, TEMPLATES, XP_BY_DIFFICULTY, kategoriById, moderate, packageById } from '@xon/shared/mock';
import type { KategoriId, ProofNeed, Quest } from '@xon/shared/types';
import { showSuccess } from '@/navigation/routes';
import { useHardwareBack } from '@/navigation/useHardwareBack';
import { useBrandFinance, useMe, useQuestHelpers, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { angka, durasi, hariIni, ribuan, rupiah, rupiahSingkat, tanggal, toInputDate } from '@xon/shared/format';
import { ListEditor } from './ListEditor';

const STEPS = ['Info', 'Tugas & Bukti', 'Lokasi & Kuota', 'Reward & Escrow', 'Tinjau'];

/** The form's fields; an edited quest brings its other fields along and they're saved back unchanged. */
type Form = Omit<Quest, 'id' | 'brandId' | 'status' | 'xp' | 'createdAt' | 'baseFilled' | 'funded' | 'category' | 'goal' | 'proofExample' | 'playerFilter'> & {
  category: KategoriId | '';
  goal: string;
  proofExample: string;
  playerFilter: { city: string; minRating: number };
};

const CONTOH: Partial<Form> = {
  title: 'Foto Estetik Interior Gerai Baru Kopi Senja',
  goal: 'Mengumpulkan konten UGC untuk pembukaan gerai baru',
  category: 'konten',
  description: 'Kami membuka gerai baru di Jatinegara! Kunjungi gerai, ambil foto interior dan menu yang estetik, lalu unggah ke Instagram dengan caption menarik.',
  online: false,
  location: 'Kopi Senja Jatinegara',
  radius: 150,
  objectives: ['Kunjungi gerai Kopi Senja Jatinegara', 'Ambil min. 5 foto interior & menu', 'Unggah 1 post carousel di Instagram', 'Tag @kopisenja.id dan lokasi gerai'],
  requirements: ['Akun Instagram publik (min. 500 pengikut)', 'Domisili Jakarta Timur atau sekitarnya'],
  proof: { photo: true, video: false, gps: true, text: false, link: true },
  proofExample: 'Foto interior di dalam gerai (GPS aktif) + tautan post carousel Instagram yang sudah tayang.',
  slots: 6,
  reward: 125000,
  difficulty: 'sedang',
  durationMin: 60,
};

const blankForm = (): Form => ({
  title: '',
  goal: '',
  category: '',
  description: '',
  online: false,
  location: '',
  radius: 150,
  objectives: [],
  requirements: [],
  proof: { photo: true, video: false, gps: true, text: false, link: false },
  proofExample: '',
  startDate: hariIni(0),
  endDate: hariIni(14),
  durationMin: 30,
  slots: 5,
  minLevel: 'bronze',
  difficulty: 'mudah',
  reward: 0,
  playerFilter: { city: '', minRating: 0 },
  mapPos: null,
  distanceKm: null,
});

/** `id` = the quest being edited; an unknown id simply opens the create flow. */
export function BuatQuest({ id }: { id?: string }) {
  const { api, attempt, showToast } = useStore();
  const { brand, brandId } = useMe();
  const { quest: getQuest } = useQuestHelpers();
  const fin = useBrandFinance();
  const params = useLocalSearchParams<{ template?: string }>();
  const existing = id ? getQuest(id) : null;
  const pkg = packageById(brand.package);

  const [step, setStep] = useState(existing ? 0 : -1);
  const [fromTemplate, setFromTemplate] = useState(false);
  const [showTemplates, setShowTemplates] = useState(params.template === '1');
  const [exitSheet, setExitSheet] = useState(false);
  const [f, setF] = useState<Form>(() => (existing ? ({ ...blankForm(), ...existing } as Form) : blankForm()));
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));

  const back = () => {
    if (step > 0 && !(fromTemplate && step === 2)) setStep(step - 1);
    else if (fromTemplate && step === 2) {
      setFromTemplate(false);
      setStep(-1);
      setShowTemplates(true);
    } else if (step === 0 && !existing) setStep(-1);
    else setExitSheet(true);
  };
  useHardwareBack(step >= 0, back);

  /* ---------- Gate: wajib lolos KYB ---------- */
  if (brand.kyb?.status !== 'lolos')
    return (
      <Screen topBar={<TopBar title="Buat Quest" />}>
        <Empty
          emoji="🛡️"
          title="Verifikasi usaha dulu"
          text={
            brand.kyb?.status === 'diproses'
              ? 'Pengajuan KYB kamu sedang ditinjau Admin XON. Setelah lolos, kamu mendapat badge Brand Terverifikasi dan bisa memasang quest.'
              : 'Brand wajib lolos verifikasi usaha (NIB, NPWP, akta) dan kepemilikan merek sebelum memasang quest.'
          }
          action={<Button title="Lihat Status KYB" onPress={() => router.push('/b/kyb')} />}
        />
      </Screen>
    );

  const minReward = brand.badBrand ? RULES.badBrandMinReward : RULES.minReward;
  const total = f.slots * f.reward;
  const fee = Math.round(total * RULES.feeRate);
  const grand = total + fee;
  const enough = fin.balance >= grand;
  const quotaFull = fin.activeCount >= fin.quota && (!existing || !['aktif', 'ditinjau_admin'].includes(existing.status));
  const violations = moderate([f.title, f.goal, f.description, ...f.objectives, ...f.requirements].join(' '));
  const proofCount = Object.values(f.proof).filter(Boolean).length;
  const k = f.category ? kategoriById(f.category) : null;
  const badDates = new Date(f.endDate) < new Date(f.startDate);

  const valid = [
    f.title.trim().length >= 5 && f.goal.trim().length >= 5 && !!f.category && f.description.trim().length >= 10,
    f.objectives.length > 0 && f.requirements.length > 0 && proofCount > 0 && f.proofExample.trim().length >= 5,
    (f.online || (!!f.location.trim() && !!f.radius)) && f.slots > 0 && !badDates,
    f.reward >= minReward,
    enough && violations.length === 0 && !quotaFull,
  ];

  const applyTemplate = (t: (typeof TEMPLATES)[number]) => {
    setF((s) => ({
      ...s,
      title: `${t.title} — ${brand.name}`,
      goal: t.goal ?? '',
      category: t.category,
      description: t.description,
      online: t.online,
      location: t.online ? 'Online' : brand.city,
      objectives: t.objectives,
      requirements: t.requirements,
      proof: t.proof,
      proofExample: t.proofExample ?? '',
      reward: Math.max(t.reward, minReward),
      difficulty: t.difficulty,
      durationMin: t.durationMin,
      slots: t.slots,
      template: t.id,
    }));
    setFromTemplate(true);
    setStep(2);
  };

  const save = async (status: Quest['status']) => {
    const quest = {
      baseFilled: 0,
      createdAt: new Date().toISOString(),
      funded: false,
      ...f,
      mapPos: f.online ? null : f.mapPos || { x: 38 + Math.round(Math.random() * 24), y: 28 + Math.round(Math.random() * 20) },
      distanceKm: f.online ? null : (f.distanceKm ?? Math.round((1 + Math.random() * 3) * 10) / 10),
      category: f.category as KategoriId,
      location: f.online ? 'Online' : f.location,
      xp: XP_BY_DIFFICULTY[f.difficulty],
      id: existing?.id,
      brandId,
      status,
    };
    const saved = await attempt(api.saveQuest({ quest }));
    if (!saved) return;
    const { questId } = saved.value;
    if (status === 'draf') {
      showToast('Quest disimpan sebagai draf');
      router.replace({ pathname: '/b/quest', params: { tab: 'draf' } });
      return;
    }
    const first = !brand.firstQuestApproved;
    showSuccess({
      emoji: first ? '🕵️' : '📢',
      title: first ? 'Dikirim untuk ditinjau admin' : 'Quest tayang!',
      text: first
        ? `Ini quest pertamamu, jadi Admin XON meninjaunya dulu sebelum tayang. Escrow ${rupiah(total)} sudah terkunci dan dikembalikan jika quest ditolak.`
        : `"${quest.title}" sudah tayang. Escrow ${rupiah(total)} terkunci dan reward otomatis dibayarkan ke player saat bukti disetujui.`,
      primary: { label: 'Kelola Quest', to: `/b/quest/${questId}` },
      secondary: { label: 'Kembali ke Beranda', to: '/b/beranda' },
      confetti: !first,
    });
  };

  /* ---------- Pilih cara mulai ---------- */
  if (step === -1)
    return (
      <Screen bottom="nav" topBar={<TopBar title="Buat Quest Baru" onBack={() => router.back()} />}>
        <View style={styles.pad}>
          {!showTemplates ? (
            <>
              <Txt color="ink2" lh={1.55} style={styles.mb16}>
                Mau mulai dari mana?
              </Txt>
              <RoleCard emoji="⚡" tint={colors.teal50} title="Template UMKM" text="Siap pakai, selesai dalam 3 langkah. Cocok untuk usaha kecil." onPress={() => setShowTemplates(true)} style={styles.mb12} />
              <RoleCard emoji="✏️" title="Buat dari awal" text="Atur semua detail: tujuan, tugas, radius, level, kriteria bukti." onPress={() => setStep(0)} />
            </>
          ) : (
            <>
              <Row between style={styles.mb12}>
                <Txt w={700}>Pilih template</Txt>
                <Link onPress={() => setStep(0)}>Buat dari awal</Link>
              </Row>
              <Stack>
                {TEMPLATES.map((t) => (
                  <Card key={t.id} onPress={() => applyTemplate(t)}>
                    <Row>
                      <View style={styles.tplEmoji}>
                        <Txt size={22}>{t.emoji}</Txt>
                      </View>
                      <View style={styles.grow}>
                        <Txt w={700}>{t.name}</Txt>
                        <Txt v="xs" color="muted">
                          {t.goal}
                        </Txt>
                      </View>
                    </Row>
                    <Row between style={styles.mt12}>
                      <Txt v="xs" w={700} color="muted" style={styles.grow}>
                        {t.online ? '🌐 Online' : '📍 Di lokasi'} · ±{durasi(t.durationMin)} · {t.slots} slot
                      </Txt>
                      <Txt v="xs" w={700} color="primary">
                        mulai {rupiahSingkat(t.reward)}
                      </Txt>
                    </Row>
                  </Card>
                ))}
              </Stack>
            </>
          )}
          <Banner tone="info" style={styles.mt16}>
            <Txt>ℹ️</Txt>
            <Txt style={styles.grow}>
              Quest aktif: <Txt w={700}>{fin.activeCount}</Txt> dari kuota <Txt w={700}>{fin.quota === Infinity ? '∞' : fin.quota}</Txt> (paket {pkg.name} & kelengkapan KYB).
            </Txt>
          </Banner>
        </View>
      </Screen>
    );

  const visibleSteps = fromTemplate ? [2, 3, 4] : [0, 1, 2, 3, 4];
  const pos = visibleSteps.indexOf(step);

  return (
    <Screen
      bottom="cta"
      topBar={
        <TopBar
          title={existing ? 'Edit Draf Quest' : fromTemplate ? 'Template UMKM' : 'Buat Quest Baru'}
          variant="surface"
          onBack={back}
          right={
            step === 0 && !existing ? (
              <Button
                size="sm"
                variant="soft"
                icon={Sparkles}
                title="Isi contoh"
                onPress={() => {
                  setF((s) => ({ ...s, ...CONTOH }));
                  showToast('Formulir diisi dengan contoh', 'info');
                }}
              />
            ) : null
          }
        />
      }
      footer={
        <CtaBar>
          {step === 4 ? (
            <>
              <Button variant="ghost" title="Draf" onPress={() => save('draf')} />
              <Button style={styles.grow} disabled={!valid[4]} title={brand.firstQuestApproved ? 'Danai Escrow & Tayangkan' : 'Danai & Kirim ke Admin'} onPress={() => save('aktif')} />
            </>
          ) : (
            <Button style={styles.grow} disabled={!valid[step]} title={`Lanjut · ${STEPS[step + 1]}`} onPress={() => setStep(step + 1)} />
          )}
        </CtaBar>
      }>
      <View style={styles.stepsBox}>
        <Steps count={visibleSteps.length} current={pos} />
        <Row between style={styles.mt8}>
          <Txt v="xs" w={700} color="primary">
            Langkah {pos + 1} dari {visibleSteps.length}
          </Txt>
          <Txt v="xs" w={700} color="muted">
            {STEPS[step]}
          </Txt>
        </Row>
      </View>

      <View style={styles.pad18}>
        <Rise key={step}>
          {step === 0 ? (
            <>
              <Field label="Judul quest">
                <Input placeholder="Contoh: Review menu baru di gerai kami" value={f.title} onChangeText={(v) => set('title', v)} />
              </Field>
              <Field label="Tujuan">
                <Input placeholder="Contoh: Meningkatkan awareness menu baru" value={f.goal} onChangeText={(v) => set('goal', v)} />
              </Field>
              <Field label="Kategori">
                <Grid cols={2} gap={8}>
                  {KATEGORI.map((c) => (
                    <SelectTile key={c.id} active={f.category === c.id} icon={<Txt size={20}>{c.emoji}</Txt>} onPress={() => set('category', c.id)}>
                      {c.label}
                    </SelectTile>
                  ))}
                </Grid>
              </Field>
              <Field label="Deskripsi">
                <Input multiline placeholder="Jelaskan apa yang harus dilakukan player dan hasil yang kamu harapkan…" value={f.description} onChangeText={(v) => set('description', v)} />
              </Field>
              <Banner tone="warning">
                <View style={styles.noShrink}>
                  <ShieldAlert size={16} color={colors.warning} />
                </View>
                <Txt style={styles.grow}>Dilarang: judi, pinjol ilegal, MLM, konten dewasa, dan meminta player membayar di muka. Quest seperti ini otomatis terblokir.</Txt>
              </Banner>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <Field label="Rincian tugas" style={styles.mb20}>
                <Txt v="xs" color="muted" style={styles.taskHint}>
                  Player mencentang setiap tugas sebagai progres.
                </Txt>
                <ListEditor items={f.objectives} onChange={(v) => set('objectives', v)} placeholder="Tambah tugas…" numbered />
              </Field>
              <Field label="Syarat player" style={styles.mb20}>
                <ListEditor items={f.requirements} onChange={(v) => set('requirements', v)} placeholder="Tambah syarat…" />
              </Field>
              <Field label="Kriteria bukti" hint="Foto & video hanya bisa diambil langsung dari kamera. Waktu tercatat otomatis.">
                <Grid cols={2} gap={8}>
                  {PROOF_TYPES.map((t) => (
                    <SelectTile key={t.id} active={!!f.proof[t.id as keyof ProofNeed]} disabled={t.id === 'gps' && f.online} icon={<Txt>{t.emoji}</Txt>} onPress={() => set('proof', { ...f.proof, [t.id]: !f.proof[t.id as keyof ProofNeed] })}>
                      {t.label}
                    </SelectTile>
                  ))}
                </Grid>
              </Field>
              <Field label="Contoh bukti yang diharapkan">
                <Input multiline style={styles.proofEx} placeholder="Contoh: Foto produk di dalam toko + tautan ulasan yang sudah tayang" value={f.proofExample} onChangeText={(v) => set('proofExample', v)} />
              </Field>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Field label="Lokasi">
                <Grid cols={2} gap={8} style={styles.mb8}>
                  <SelectTile active={!f.online} onPress={() => setF((s) => ({ ...s, online: false, proof: { ...s.proof, gps: true }, location: s.location === 'Online' ? '' : s.location }))}>
                    📍 Di lokasi
                  </SelectTile>
                  <SelectTile active={f.online} onPress={() => setF((s) => ({ ...s, online: true, proof: { ...s.proof, gps: false } }))}>
                    🌐 Online
                  </SelectTile>
                </Grid>
                {!f.online ? (
                  <>
                    <Input placeholder="Nama tempat / alamat (tempat umum)" value={f.location === 'Online' ? '' : f.location} onChangeText={(v) => set('location', v)} />
                    <Txt v="small" w={700} style={styles.radiusLabel}>
                      Radius bukti GPS
                    </Txt>
                    <Chips wrap>
                      {[50, 100, 150, 300, 500].map((r) => (
                        <Chip key={r} active={f.radius === r} onPress={() => set('radius', r)}>
                          {`${r} m`}
                        </Chip>
                      ))}
                    </Chips>
                    <View style={styles.mt12}>
                      <MapView height={150} me={null} pins={[{ id: 'x', x: 50, y: 48, label: '📍' }]} radius={{ x: 50, y: 50, size: Math.min(180, 30 + f.radius / 3) }} legend={`Radius ${f.radius} m`} />
                    </View>
                    <Txt v="xs" color="muted" style={styles.mt8}>
                      Quest offline hanya boleh di tempat umum demi keselamatan player.
                    </Txt>
                  </>
                ) : null}
              </Field>
              <Row>
                <Field label="Mulai" style={styles.grow}>
                  <DateField title="Tanggal mulai" value={toInputDate(f.startDate)} onChange={(v) => v && set('startDate', new Date(v).toISOString())} />
                </Field>
                <Field label="Deadline" style={styles.grow}>
                  <DateField title="Deadline" value={toInputDate(f.endDate)} onChange={(v) => v && set('endDate', new Date(v).toISOString())} />
                </Field>
              </Row>
              {badDates ? (
                <Txt v="xs" color="danger" style={styles.dateErr}>
                  Deadline harus setelah tanggal mulai.
                </Txt>
              ) : null}
              <Field label="Estimasi durasi pengerjaan">
                <Chips wrap>
                  {[15, 30, 60, 120, 240, 480].map((m) => (
                    <Chip key={m} active={f.durationMin === m} onPress={() => set('durationMin', m)}>
                      {durasi(m)}
                    </Chip>
                  ))}
                </Chips>
              </Field>
              <Field label="Kuota (slot player)" hint="Slot terkunci untuk player yang mengambil sampai deadline.">
                <Stepper value={`${f.slots} player`} onDec={() => set('slots', Math.max(1, f.slots - 1))} onInc={() => set('slots', Math.min(100, f.slots + 1))} />
              </Field>
              <Field label="Level minimum player">
                <Grid cols={2} gap={8}>
                  {LEVELS.map((l) => (
                    <SelectTile key={l.id} active={f.minLevel === l.id} onPress={() => set('minLevel', l.id)}>
                      {`${l.emoji} ${l.name}`}
                    </SelectTile>
                  ))}
                </Grid>
              </Field>
              <Field label={`Filter player (paket ${pkg.name})`}>
                <Select
                  value={f.playerFilter.city}
                  placeholder="Semua kota"
                  title="Filter kota"
                  options={[{ value: '', label: 'Semua kota' }, ...CITIES.map((c) => ({ value: c as string, label: c as string }))]}
                  onChange={(v) => set('playerFilter', { ...f.playerFilter, city: v })}
                />
                {pkg.filters.includes('Rating minimum') ? (
                  <Chips wrap style={styles.mt8}>
                    {[0, 4, 4.5, 4.8].map((r) => (
                      <Chip key={r} active={f.playerFilter.minRating === r} onPress={() => set('playerFilter', { ...f.playerFilter, minRating: r })}>
                        {r ? `Rating ≥ ${String(r).replace('.', ',')}` : 'Semua rating'}
                      </Chip>
                    ))}
                  </Chips>
                ) : (
                  <Pressable accessibilityRole="link" onPress={() => router.push('/b/paket')}>
                    <Txt size={12} w={500} color="teal" style={styles.hint}>
                      Filter rating & badge tersedia di paket Pro/Bisnis →
                    </Txt>
                  </Pressable>
                )}
              </Field>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <Field label="Tingkat kesulitan (menentukan XP)">
                <Grid cols={3} gap={8}>
                  {(Object.keys(XP_BY_DIFFICULTY) as (keyof typeof XP_BY_DIFFICULTY)[]).map((d) => (
                    <SelectTile key={d} active={f.difficulty === d} style={styles.diffTile} onPress={() => set('difficulty', d)}>
                      <Txt>{DIFFICULTY_LABEL[d]}</Txt>
                      <XpTag xp={XP_BY_DIFFICULTY[d]} />
                    </SelectTile>
                  ))}
                </Grid>
              </Field>
              <Field
                label="Reward per player"
                hint={
                  <Txt size={12} w={500} color={f.reward && f.reward < minReward ? 'danger' : 'muted'}>
                    Minimal {rupiah(minReward)}
                    {brand.badBrand ? ' (dinaikkan karena label BAD BRAND)' : ''}
                  </Txt>
                }>
                <Input
                  prefix="Rp"
                  error={!!f.reward && f.reward < minReward}
                  style={styles.rewardBox}
                  inputStyle={styles.rewardText}
                  keyboardType="number-pad"
                  inputMode="numeric"
                  placeholder="0"
                  value={f.reward ? ribuan(f.reward) : ''}
                  onChangeText={(v) => set('reward', angka(v))}
                />
              </Field>
              <Chips style={styles.mtN6}>
                {[30000, 50000, 100000, 150000, 250000].map((v) => (
                  <Chip key={v} active={f.reward === v} onPress={() => set('reward', v)}>
                    {rupiahSingkat(v)}
                  </Chip>
                ))}
              </Chips>
              <Card style={styles.mt20}>
                <Txt v="small" w={700} style={styles.mb8}>
                  Rincian dana
                </Txt>
                <Kv k="Reward × kuota" v={`${rupiah(f.reward)} × ${f.slots}`} />
                <Kv k="🔒 Escrow terkunci" v={rupiah(total)} />
                <Kv k={`Biaya layanan (${Math.round(RULES.feeRate * 100)}%)`} v={rupiah(fee)} />
                <Divider style={styles.divider10} />
                <Row between>
                  <Txt w={700}>Total dibayar</Txt>
                  <Txt v="h2" color="primary">
                    {rupiah(grand)}
                  </Txt>
                </Row>
                <Row between style={styles.mt8}>
                  <Txt v="xs" w={700} color="muted">
                    Saldo brand
                  </Txt>
                  <Txt v="xs" w={700} color={enough ? 'success' : 'danger'}>
                    {rupiah(fin.balance)}
                  </Txt>
                </Row>
              </Card>
              {!enough ? (
                <Banner tone="warning" style={styles.mt12}>
                  <Txt>⚠️</Txt>
                  <Txt style={styles.grow}>
                    Saldo kurang {rupiah(grand - fin.balance)}.{' '}
                    <Txt w={700} style={styles.underline} onPress={() => router.push('/b/topup')}>
                      Top up via transfer/VA/e-wallet
                    </Txt>
                  </Txt>
                </Banner>
              ) : null}
              <Banner tone="teal" style={styles.mt12}>
                <Txt>🔒</Txt>
                <Txt style={styles.grow}>Dana dikunci per quest di mitra pembayaran berlisensi sampai quest selesai. Saat bukti disetujui, reward otomatis dibayarkan ke player. Sisa slot dikembalikan saat quest ditutup.</Txt>
              </Banner>
            </>
          ) : null}

          {step === 4 ? (
            <>
              <Card style={styles.previewCard}>
                <View style={[styles.previewBand, { backgroundImage: `linear-gradient(135deg, ${k?.color}33, ${k?.color}0d)` }]}>
                  <Txt size={38}>{k?.emoji}</Txt>
                </View>
                <View style={styles.previewBody}>
                  <Row>
                    <Avatar name={brand.name} color={brand.color} size={26} square />
                    <BrandName brand={brand} size="xs" />
                    <Badge tone="primary" style={styles.mlAuto}>
                      {k?.label}
                    </Badge>
                  </Row>
                  <Txt v="h3" style={styles.mt12}>
                    {f.title}
                  </Txt>
                  <Txt v="small" color="ink2" style={styles.mt4}>
                    🎯 {f.goal}
                  </Txt>
                  <Grid cols={2} gap={10} style={styles.mt12}>
                    {[
                      ['Reward', rupiah(f.reward)],
                      ['XP', `+${XP_BY_DIFFICULTY[f.difficulty]} XP`],
                      ['Kuota', `${f.slots} player`],
                      ['Deadline', tanggal(f.endDate)],
                      ['Lokasi', f.online ? 'Online' : `${f.location} · ${f.radius} m`],
                      ['Durasi', `±${durasi(f.durationMin)}`],
                    ].map(([a, b]) => (
                      <View key={a} style={styles.tile}>
                        <Txt size={11.5} w={600} color="muted">
                          {a}
                        </Txt>
                        <Txt size={13.5} w={800} numberOfLines={1} style={styles.mt4}>
                          {b}
                        </Txt>
                      </View>
                    ))}
                  </Grid>
                  <Row wrap gap={6} style={styles.mt12}>
                    <Tier level={f.minLevel} />
                    {PROOF_TYPES.filter((t) => f.proof[t.id as keyof ProofNeed]).map((t) => (
                      <Badge key={t.id} tone="teal">
                        {`${t.emoji} ${t.label}`}
                      </Badge>
                    ))}
                  </Row>
                </View>
              </Card>

              <Card style={styles.mt12}>
                <Txt v="small" w={700} style={styles.mb8}>
                  Moderasi otomatis
                </Txt>
                {violations.length === 0 ? (
                  <CheckRow state="ok">Tidak ada konten terlarang terdeteksi</CheckRow>
                ) : (
                  <Banner tone="danger">
                    <Txt>⛔</Txt>
                    <Txt style={styles.grow}>
                      <Txt w={700}>Quest diblokir otomatis:</Txt> terdeteksi {violations.join(', ')}. Ubah judul/deskripsi/tugas.{' '}
                      <Txt w={700} style={styles.underline} onPress={() => setStep(fromTemplate ? 2 : 0)}>
                        Perbaiki
                      </Txt>
                    </Txt>
                  </Banner>
                )}
                {quotaFull ? (
                  <Banner tone="warning" style={styles.mt8}>
                    <Txt>📦</Txt>
                    <Txt style={styles.grow}>
                      Kuota quest aktif penuh ({fin.activeCount}/{fin.quota}).{' '}
                      <Txt w={700} style={styles.underline} onPress={() => router.push('/b/paket')}>
                        Upgrade paket
                      </Txt>{' '}
                      atau lengkapi KYB.
                    </Txt>
                  </Banner>
                ) : null}
              </Card>

              {(
                [
                  ['Tugas', f.objectives, fromTemplate ? null : 1],
                  ['Syarat', f.requirements, fromTemplate ? null : 1],
                ] as const
              ).map(([label, items, s]) => (
                <Card key={label} style={styles.mt12}>
                  <Row between style={styles.mb8}>
                    <Txt v="small" w={700}>
                      {label} ({items.length})
                    </Txt>
                    {s !== null ? <Link onPress={() => setStep(s)}>Ubah</Link> : null}
                  </Row>
                  <Stack gap={8}>
                    {items.map((o, i) => (
                      <Txt key={i} size={14} color="ink2" lh={1.5}>
                        • {o}
                      </Txt>
                    ))}
                  </Stack>
                </Card>
              ))}

              <Card style={styles.mt12}>
                <Kv k="Total dibayar (escrow + biaya)" v={rupiah(grand)} color="primary" />
                <Kv k="Saldo setelahnya" v={rupiah(fin.balance - grand)} color={enough ? undefined : 'danger'} />
              </Card>
              {!brand.firstQuestApproved ? (
                <Banner tone="info" style={styles.mt12}>
                  <Txt>🕵️</Txt>
                  <Txt style={styles.grow}>Ini quest pertamamu. Admin XON meninjaunya dulu sebelum tayang (biasanya &lt; 24 jam).</Txt>
                </Banner>
              ) : null}
            </>
          ) : null}
        </Rise>
      </View>

      <Sheet open={exitSheet} onClose={() => setExitSheet(false)} title="Keluar dari pembuatan quest?" subtitle="Perubahan yang belum disimpan akan hilang.">
        <Stack gap={12}>
          <Button
            block
            variant="soft"
            title="Simpan sebagai Draf"
            disabled={!f.title.trim() || !f.category}
            onPress={() => {
              setExitSheet(false);
              save('draf');
            }}
          />
          <Button block variant="dangerSoft" icon={Trash2} iconSize={16} title="Buang & Keluar" onPress={() => router.back()} />
        </Stack>
      </Sheet>
    </Screen>
  );
}

/** `.role-card` — big tappable "start from…" option. */
function RoleCard({ emoji, tint, title, text, onPress, style }: { emoji: string; tint?: string; title: string; text: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressy onPress={onPress} style={[styles.role, style]}>
      <View style={[styles.roleEm, tint ? { backgroundColor: tint } : null]}>
        <Txt size={28}>{emoji}</Txt>
      </View>
      <View style={styles.grow}>
        <Txt v="h3">{title}</Txt>
        <Txt v="small" color="ink2" strut>
          {text}
        </Txt>
      </View>
    </Pressy>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16 },
  pad18: { paddingHorizontal: 16, paddingTop: 18 },
  stepsBox: { backgroundColor: colors.surface, paddingTop: 4, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  grow: { flex: 1 },
  noShrink: { flexShrink: 0 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mt20: { marginTop: 20 },
  mtN6: { marginTop: -6 },
  mb8: { marginBottom: 8 },
  mb20: { marginBottom: 20 },
  mb12: { marginBottom: 12 },
  mb16: { marginBottom: 16 },
  mlAuto: { marginLeft: 'auto' },
  underline: { textDecorationLine: 'underline' },
  hint: { marginTop: 6 },
  taskHint: { marginTop: -2, marginBottom: 12 },
  radiusLabel: { marginTop: 12, marginBottom: 8 },
  dateErr: { marginTop: -8, marginBottom: 12 },
  proofEx: { minHeight: 80 },
  diffTile: { flexDirection: 'column', gap: 4 },
  rewardBox: { height: 58 },
  rewardText: { fontSize: 20, fontWeight: '800' },
  divider10: { marginVertical: 10 },
  role: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 2, borderColor: colors.line, borderRadius: 16, padding: 16, backgroundColor: colors.surface },
  roleEm: { width: 56, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexShrink: 0, backgroundColor: colors.surface2 },
  tplEmoji: { width: 46, height: 46, borderRadius: 13, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  previewCard: { padding: 0, overflow: 'hidden' },
  previewBand: { padding: 16, alignItems: 'flex-start' },
  previewBody: { padding: 16 },
  tile: { backgroundColor: colors.surface2, borderRadius: 12, padding: 12 },
});
