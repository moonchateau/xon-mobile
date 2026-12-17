/**
 * Port of src/screens/auth/DaftarBrand.jsx — brand sign-up with KYB in six
 * steps. The PIC identity check, ownership check and 2FA go through
 * `services.brandVerification` (simulated with the mockup's timers).
 */
import { router } from 'expo-router';
import { BadgeCheck, Camera, Check, FileText, Globe, Lock, ShieldCheck, Sparkles, Upload as UploadIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import {
  Banner,
  Button,
  Card,
  CheckDot,
  CheckRow,
  Chip,
  Chips,
  CodeInput,
  Divided,
  Divider,
  Field,
  FileRow,
  Grid,
  Ic,
  Input,
  Kv,
  Pressy,
  Rise,
  Row,
  Screen,
  Select,
  SelectTile,
  Spinner,
  Steps,
  TopBar,
  Txt,
  Upload,
  CtaBar,
} from '@/components/ui';
import { CITIES, KYB_TIERS } from '@xon/shared/mock';
import type { OwnershipMethod } from '@xon/shared/types';
import { showSuccess } from '@/navigation/routes';
import { useHardwareBack } from '@/navigation/useHardwareBack';
import { useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';

const STEPS = ['Akun', 'Dokumen Usaha', 'Penanggung Jawab', 'Kepemilikan Merek', 'Keamanan', 'Tinjau & Kirim'];
// Brand avatar colours, picked by name length like the mockup.
const COLORS = ['#B45309', '#7C3AED', '#059669', '#DB2777', '#2563EB', '#CA8A04', '#DC2626'];

const EMPTY = {
  name: '',
  industry: '',
  city: '',
  phone: '',
  email: '',
  password: '',
  agency: false,
  nib: false,
  npwp: false,
  akta: false,
  picName: '',
  kyc: 0, // 0 belum · 1 KTP · 2 selfie (memproses) · 3 cocok
  letter: false,
  method: 'domain' as OwnershipMethod,
  handle: '',
  verified: false,
  skipped: false,
  otp: '',
  twoFA: false,
  consent: false,
};
type Form = typeof EMPTY;

const CONTOH: Partial<Form> = {
  name: 'Warung Kopi Nusa',
  industry: 'F&B · Kedai Kopi',
  city: 'Jakarta Selatan',
  phone: '0812 9988 7766',
  email: 'halo@kopinusa.id',
  password: 'rahasia123',
  agency: false,
};

function UploadTile({ label, desc, done, onUpload, filename }: { label: string; desc: string; done: boolean; onUpload: () => void; filename: string }) {
  return done ? (
    <FileRow style={styles.fileDone}>
      <Ic icon={FileText} size={18} color="success" />
      <View style={styles.grow}>
        <Txt>{label}</Txt>
        <Txt v="xs" w={500} color="muted">
          {filename} · terenkripsi
        </Txt>
      </View>
      <Txt v="small" w={700} color="success">
        {filename} ✓
      </Txt>
    </FileRow>
  ) : (
    <Upload tone="teal" onPress={onUpload} style={styles.uploadTile}>
      <View style={styles.uploadHead}>
        <Ic icon={UploadIcon} size={18} />
        <Txt>Unggah {label}</Txt>
      </View>
      <Txt size={11.5} w={500} center style={styles.uploadDesc}>
        {desc}
      </Txt>
    </Upload>
  );
}

export default function DaftarBrand() {
  const { api, attempt, services, showToast, source } = useStore();
  const isMock = source.kind === 'mock';
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [code] = useState(() => services.brandVerification.ownershipCode());
  /** The authenticator's key, from the server once the last-but-one step opens. The mockup prints a fixed one. */
  const [totp, setTotp] = useState({ secret: 'XON4 7K2Q', url: '' });
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));

  /** Run a check with the busy state on; ignore the result if the screen has closed. */
  const check = async <T,>(job: () => Promise<T>, then: (r: T) => void) => {
    setBusy(true);
    const r = await job();
    if (!alive.current) return;
    setBusy(false);
    then(r);
  };

  const kycNext = () => {
    if (f.kyc === 0) set('kyc', 1);
    else if (f.kyc === 1) {
      set('kyc', 2);
      check(
        () => services.brandVerification.verifyPic({ name: f.picName.trim() }),
        (r) => set('kyc', r.ok ? 3 : 1),
      );
    }
  };
  const checkOwnership = () =>
    check(
      () => services.brandVerification.verifyOwnership({ method: f.method, value: f.handle.trim(), code }),
      (r) => setF((s) => ({ ...s, verified: r.verified, skipped: false })),
    );
  const checkOtp = () =>
    check(
      () => attempt(api.checkTwoFA({ secret: totp.secret, code: f.otp })),
      (r) => set('twoFA', !!r),
    );
  /** To step 4, with a new key unless its authenticator is already set up. */
  const toSecurity = async () => {
    if (!f.twoFA && !totp.url) {
      const r = await attempt(api.setupTwoFA({ email: f.email.trim() }));
      if (!r) return;
      setTotp(r.value);
    }
    setStep(4);
  };
  const openAuthenticator = () => Linking.openURL(totp.url).catch(() => showToast('Tidak ada aplikasi authenticator di HP ini. Pasang dulu, atau salin kuncinya.', 'info'));

  const valid = [
    f.name.trim().length >= 3 && !!f.industry.trim() && !!f.city && f.phone.replace(/\D/g, '').length >= 9 && /\S+@\S+\.\S+/.test(f.email) && f.password.length >= 6,
    f.nib && f.npwp && f.akta,
    f.picName.trim().length >= 3 && f.kyc === 3 && (!f.agency || f.letter),
    f.verified,
    f.twoFA,
    f.consent,
  ];

  const back = () => {
    if (step > 0) return setStep(step - 1);
    if (router.canGoBack()) router.back();
    else router.replace('/peran');
  };
  useHardwareBack(step > 0, back);

  const submit = async () => {
    const done = await attempt(
      api.registerBrand({
        login: { password: f.password, totp: { secret: totp.secret, code: f.otp } },
        brand: {
        name: f.name.trim(),
        industry: f.industry.trim(),
        city: f.city,
        email: f.email.trim(),
        phone: f.phone,
        color: COLORS[f.name.length % COLORS.length],
        bio: '',
        kyb: {
          status: 'diproses',
          docs: { nib: f.nib, npwp: f.npwp, akta: f.akta },
          pic: { name: f.picName.trim(), kyc: f.kyc === 3 },
          agency: f.agency,
          letterOfAuthority: f.agency ? f.letter : false,
          ownership: { method: f.method, value: f.verified ? f.handle.trim() : '', verified: f.verified },
          profileComplete: false,
          submittedAt: new Date().toISOString(),
        },
        twoFA: true,
      },
      }),
    );
    if (!done) return;
    showSuccess({
      emoji: '🛡️',
      title: 'Pengajuan Terkirim!',
      text: 'Admin XON sedang meninjau pengajuan usaha kamu. Setelah lolos kamu mendapat badge Brand Terverifikasi dan bisa memasang quest. Quest pertama juga akan ditinjau admin sebelum tayang.',
      primary: { label: 'Masuk ke Beranda Brand', to: '/b/beranda' },
      confetti: true,
    });
  };

  const isSocial = f.method !== 'domain';

  return (
    <Screen
      bottom="cta"
      topBar={
        <TopBar
          title="Daftar Brand"
          variant="surface"
          onBack={back}
          right={
            step === 0 ? (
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
          {step === 3 && !f.verified ? (
            <Button
              variant="ghost"
              title="Lewati"
              disabled={busy}
              onPress={() => {
                set('skipped', true);
                toSecurity();
              }}
            />
          ) : null}
          {step === 5 ? (
            <Button title="Kirim Pengajuan" style={styles.grow} disabled={!valid[5]} onPress={submit} />
          ) : (
            <Button title={`Lanjut · ${STEPS[step + 1]}`} style={styles.grow} disabled={!valid[step] || busy} onPress={() => (step === 3 ? toSecurity() : setStep(step + 1))} />
          )}
        </CtaBar>
      }>
      <View style={styles.stepsBox}>
        <Steps count={STEPS.length} current={step} />
        <Row between style={styles.mt8}>
          <Txt v="xs" w={700} color="primary">
            Langkah {step + 1} dari {STEPS.length}
          </Txt>
          <Txt v="xs" w={700} color="muted">
            {STEPS[step]}
          </Txt>
        </Row>
      </View>

      <View style={styles.pad}>
        <Rise key={step}>
          {step === 0 ? (
            <>
              <Intro title="Akun Brand" text="Gunakan kontak resmi usaha kamu. Kami hanya menerima brand yang bisa diverifikasi." />
              <Field label="Nama brand">
                <Input placeholder="Contoh: Warung Kopi Nusa" value={f.name} onChangeText={(v) => set('name', v)} />
              </Field>
              <Field label="Industri">
                <Input placeholder="Contoh: F&B · Kedai Kopi" value={f.industry} onChangeText={(v) => set('industry', v)} />
              </Field>
              <Field label="Kota">
                <Select value={f.city} options={CITIES} placeholder="Pilih kota…" title="Kota" onChange={(v) => set('city', v)} />
              </Field>
              <Field label="No. HP resmi">
                <Input keyboardType="phone-pad" inputMode="tel" placeholder="08xx xxxx xxxx" value={f.phone} onChangeText={(v) => set('phone', v)} />
              </Field>
              <Field label="Email resmi" hint="Hindari email gratis jika punya domain sendiri.">
                <Input keyboardType="email-address" autoCapitalize="none" placeholder="halo@brandkamu.id" value={f.email} onChangeText={(v) => set('email', v)} />
              </Field>
              <Field label="Kata sandi">
                <Input secureTextEntry autoCapitalize="none" placeholder="Minimal 6 karakter" value={f.password} onChangeText={(v) => set('password', v)} />
              </Field>
              <Field label="Saya mewakili" hint={f.agency ? 'Agensi wajib melampirkan surat kuasa dari pemilik brand.' : undefined}>
                <Grid cols={2} gap={8}>
                  <SelectTile active={!f.agency} onPress={() => set('agency', false)}>
                    🏢 Brand sendiri
                  </SelectTile>
                  <SelectTile active={f.agency} onPress={() => set('agency', true)}>
                    🤝 Agensi
                  </SelectTile>
                </Grid>
              </Field>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <Intro title="Dokumen Usaha" text="Unggah dokumen legalitas usaha untuk verifikasi (KYB)." />
              <UploadTile label="NIB" desc="Nomor Induk Berusaha (PDF/JPG)" done={f.nib} filename="nib.pdf" onUpload={() => set('nib', true)} />
              <UploadTile label="NPWP Usaha" desc="NPWP badan usaha / pemilik (PDF/JPG)" done={f.npwp} filename="npwp.pdf" onUpload={() => set('npwp', true)} />
              <UploadTile label="Akta Pendirian" desc="Akta pendirian / SK Kemenkumham (PDF)" done={f.akta} filename="akta.pdf" onUpload={() => set('akta', true)} />
              <Banner tone="teal" icon={Lock} style={styles.mt12}>
                Dokumen dienkripsi dan hanya bisa dilihat tim verifikasi XON. Tidak pernah ditampilkan ke player.
              </Banner>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Intro title="Penanggung Jawab" text="Satu orang yang bertanggung jawab atas akun brand ini (PIC) dan harus lolos verifikasi identitas." />
              <Field label="Nama PIC (sesuai KTP)">
                <Input placeholder="Nama lengkap penanggung jawab" value={f.picName} onChangeText={(v) => set('picName', v)} autoCapitalize="words" />
              </Field>
              <Card>
                <Txt v="small" w={700} style={styles.mb12}>
                  Verifikasi identitas PIC (KYC)
                </Txt>
                <Divided dashed>
                  <CheckRow state={f.kyc >= 1 ? 'ok' : 'na'} icon={f.kyc >= 1 ? undefined : <StepNo n={1} />}>
                    Foto KTP
                  </CheckRow>
                  <CheckRow state={f.kyc >= 3 ? 'ok' : 'na'} icon={f.kyc >= 3 ? undefined : <StepNo n={2} />} right={f.kyc === 2 ? <Spinner /> : null}>
                    Selfie liveness
                  </CheckRow>
                  <CheckRow
                    state={f.kyc >= 3 ? 'ok' : 'na'}
                    icon={f.kyc >= 3 ? undefined : <StepNo n={3} />}
                    right={
                      f.kyc >= 3 ? (
                        <Txt v="small" w={700} color="success">
                          Cocok 97%
                        </Txt>
                      ) : null
                    }>
                    Kecocokan wajah
                  </CheckRow>
                </Divided>
                {f.kyc < 2 ? <Button block variant="softTeal" icon={Camera} iconSize={16} title={f.kyc === 0 ? 'Ambil Foto KTP' : 'Mulai Selfie Liveness'} style={styles.mt12} onPress={kycNext} /> : null}
              </Card>
              {f.agency ? (
                <View style={styles.mt16}>
                  <Txt v="small" w={700} style={styles.mb8}>
                    Surat kuasa (wajib untuk agensi)
                  </Txt>
                  <UploadTile label="Surat Kuasa" desc="Surat kuasa bermaterai dari pemilik brand (PDF)" done={f.letter} filename="surat-kuasa.pdf" onUpload={() => set('letter', true)} />
                </View>
              ) : null}
            </>
          ) : null}

          {step === 3 ? (
            <>
              <Intro title="Kepemilikan Merek" text="Buktikan kamu pemilik asli merek ini agar tidak ditiru pihak lain." />
              <Grid cols={2} gap={8} style={styles.mb16}>
                <SelectTile active={f.method === 'domain'} disabled={f.verified} icon={<Ic icon={Globe} size={18} />} onPress={() => setF((s) => ({ ...s, method: 'domain', handle: '' }))}>
                  Domain website
                </SelectTile>
                <SelectTile active={isSocial} disabled={f.verified} onPress={() => setF((s) => ({ ...s, method: 'instagram', handle: '' }))}>
                  📱 Akun sosial resmi
                </SelectTile>
              </Grid>
              {isSocial ? (
                <Chips style={styles.mb16}>
                  {(
                    [
                      ['instagram', 'Instagram'],
                      ['tiktok', 'TikTok'],
                    ] as const
                  ).map(([id, l]) => (
                    <Chip key={id} active={f.method === id} onPress={f.verified ? undefined : () => set('method', id)}>
                      {l}
                    </Chip>
                  ))}
                </Chips>
              ) : null}
              <Card flat>
                <Txt v="xs" w={700} color="muted">
                  Kode verifikasi kamu
                </Txt>
                <Txt v="px" color="teal" style={styles.mt4}>
                  {code}
                </Txt>
                <Txt v="xs" color="ink2" lh={1.55} style={styles.mt8}>
                  {isSocial
                    ? `Tempel kode ini di bio akun ${f.method === 'tiktok' ? 'TikTok' : 'Instagram'} resmi kamu, lalu masukkan username di bawah.`
                    : 'Tambahkan kode ini sebagai DNS TXT record atau meta tag di halaman utama website kamu, lalu masukkan domain di bawah.'}
                </Txt>
              </Card>
              <Field label={isSocial ? 'Username akun' : 'Domain website'} style={styles.mt16}>
                <Input
                  editable={!f.verified}
                  autoCapitalize="none"
                  keyboardType={isSocial ? 'default' : 'url'}
                  placeholder={isSocial ? '@namabrand' : 'namabrand.id'}
                  value={f.handle}
                  onChangeText={(v) => set('handle', v)}
                />
              </Field>
              {f.verified ? (
                <Banner tone="success" icon={BadgeCheck}>
                  <Txt style={styles.grow}>
                    <Txt w={700}>Terverifikasi ✓</Txt> Kode ditemukan di {f.handle}.
                  </Txt>
                </Banner>
              ) : (
                <Button block variant="teal" disabled={busy || f.handle.trim().length < 3} onPress={checkOwnership}>
                  {busy ? <Busy /> : 'Cek verifikasi'}
                </Button>
              )}
              {!f.verified ? (
                <Card style={styles.mt20}>
                  <Txt v="small" w={700}>
                    Boleh dilewati, tapi…
                  </Txt>
                  <Txt v="xs" color="muted" lh={1.5} style={styles.mt4mb12}>
                    Tanpa verifikasi merek, kamu hanya bisa memasang sedikit quest. Semakin lengkap semakin banyak quest.
                  </Txt>
                  {KYB_TIERS.map((t, i) => (
                    <Kv key={t.label} k={`${i + 1}. ${t.label}`} v={t.limit === Infinity ? 'Sesuai paket' : `Maks. ${t.limit} quest aktif`} />
                  ))}
                  <Txt v="xs" color="muted" style={styles.mt8}>
                    Kamu bisa menyelesaikannya nanti di menu Verifikasi Usaha.
                  </Txt>
                </Card>
              ) : null}
            </>
          ) : null}

          {step === 4 ? (
            <>
              <Intro title="Keamanan Akun" text="Autentikasi dua langkah (2FA) wajib untuk akun brand karena akun ini mengelola dana escrow." />
              <Card>
                <Row>
                  <ShieldCheck size={20} color={colors.teal} />
                  <Txt w={700}>Aplikasi authenticator</Txt>
                </Row>
                <Row gap={14} style={styles.mt12}>
                  {isMock ? (
                    <View style={styles.qr}>
                      <Txt size={11} w={800} color="qrInk">
                        QR
                      </Txt>
                    </View>
                  ) : null}
                  <Txt v="xs" color="ink2" lh={1.55} style={styles.grow} selectable={!isMock}>
                    {isMock ? 'Pindai kode QR dengan' : 'Tambahkan XON ke'} Google Authenticator / Authy, lalu masukkan 6 digit kode yang muncul.{'\n'}
                    <Txt color="muted">
                      Kunci manual:{' '}
                      <Txt w={700} pixel={isMock} color={isMock ? undefined : 'ink'}>
                        {isMock ? totp.secret : totp.secret.replace(/(.{4})(?=.)/g, '$1 ')}
                      </Txt>
                    </Txt>
                  </Txt>
                </Row>
                {!isMock && !f.twoFA ? <Button block size="sm" variant="softTeal" title="Buka di aplikasi authenticator" style={styles.mt12} onPress={openAuthenticator} /> : null}
              </Card>
              {f.twoFA ? (
                <Banner tone="success" icon={Check} style={styles.mt16}>
                  <Txt style={styles.grow}>
                    <Txt w={700}>2FA aktif.</Txt> Setiap login dan penarikan dana akan meminta kode.
                  </Txt>
                </Banner>
              ) : (
                <>
                  <Field label="Kode 6 digit" hint={isMock ? 'Demo: masukkan 6 digit angka apa saja.' : source.dev ? 'Server dev: 000000 juga diterima.' : undefined} style={styles.mt16}>
                    <CodeInput value={f.otp} onChange={(v) => set('otp', v)} size={24} ls={0.4} height={58} />
                  </Field>
                  <Button block variant="teal" disabled={f.otp.length < 6 || busy} onPress={checkOtp}>
                    {busy ? <Busy /> : 'Aktifkan 2FA'}
                  </Button>
                </>
              )}
            </>
          ) : null}

          {step === 5 ? (
            <>
              <Intro title="Tinjau & Kirim" text="Pastikan data sudah benar. Admin XON akan meninjau pengajuanmu." />
              <Card>
                <Kv k="Brand" v={f.name} />
                <Kv k="Industri" v={f.industry} />
                <Kv k="Kota" v={f.city} />
                <Kv k="Email" v={f.email} />
                <Kv k="No. HP" v={f.phone} />
                <Kv k="Mewakili" v={f.agency ? 'Agensi' : 'Brand sendiri'} />
                <Divider />
                <Kv k="Dokumen" v="NIB · NPWP · Akta ✓" color="success" />
                <Kv k="PIC" v={`${f.picName} · KYC ✓`} />
                {f.agency ? <Kv k="Surat kuasa" v="Terlampir ✓" color="success" /> : null}
                <Kv k="Kepemilikan merek" v={f.verified ? `${f.handle} ✓` : 'Belum diverifikasi'} color={f.verified ? 'success' : 'warning'} />
                <Kv k="2FA" v="Aktif ✓" color="success" />
              </Card>
              {!f.verified ? (
                <Banner tone="warning" style={styles.mt12}>
                  {`Kepemilikan merek dilewati, jadi kuota awalmu hanya ${KYB_TIERS[0].limit} quest aktif. Lengkapi nanti di menu Verifikasi Usaha.`}
                </Banner>
              ) : null}
              <Pressy accessibilityRole="checkbox" accessibilityState={{ checked: f.consent }} pressedScale={1} onPress={() => set('consent', !f.consent)} style={styles.consent}>
                <View style={styles.mt2}>
                  <CheckDot state={f.consent ? 'ok' : 'na'} icon={f.consent ? undefined : null} />
                </View>
                <Txt v="small" color="ink2" lh={1.55} style={styles.grow}>
                  Saya menyetujui pemrosesan data pribadi dan dokumen usaha saya oleh XON sesuai UU Pelindungan Data Pribadi (UU PDP), serta menyatakan data yang diberikan benar.
                </Txt>
              </Pressy>
            </>
          ) : null}
        </Rise>
      </View>
    </Screen>
  );
}

/** `h1.mb8` + `p.small.muted.mb16` at the top of each step. */
function Intro({ title, text }: { title: string; text: string }) {
  return (
    <>
      <Txt v="h1" style={styles.mb8}>
        {title}
      </Txt>
      <Txt v="small" color="muted" lh={1.5} style={styles.mb16}>
        {text}
      </Txt>
    </>
  );
}

/** Number inside a pending `.check-dot` (the row's 13px/600 text). */
function StepNo({ n }: { n: number }) {
  return (
    <Txt size={13} w={600}>
      {n}
    </Txt>
  );
}

/** Spinner + "Memeriksa…" inside a busy button. */
function Busy() {
  return (
    <>
      <Spinner />
      <Txt w={700} size={15} color="tealInk">
        Memeriksa…
      </Txt>
    </>
  );
}

const styles = StyleSheet.create({
  stepsBox: { backgroundColor: colors.surface, paddingTop: 4, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  pad: { paddingHorizontal: 16, paddingTop: 18 },
  grow: { flex: 1 },
  fileDone: { marginBottom: 8, borderWidth: 1, borderColor: colors.success300 },
  uploadTile: { padding: 14, marginBottom: 8 },
  uploadHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  uploadDesc: { opacity: 0.8, marginTop: 2 },
  qr: { width: 92, height: 92, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  consent: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 16 },
  mt2: { marginTop: 2 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mt20: { marginTop: 20 },
  mb8: { marginBottom: 8 },
  mb12: { marginBottom: 12 },
  mb16: { marginBottom: 16 },
  mt4mb12: { marginTop: 4, marginBottom: 12 },
});
