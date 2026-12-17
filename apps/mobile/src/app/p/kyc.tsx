/**
 * Port of src/screens/player/Kyc.jsx — identity verification: intro with
 * consent, 4 steps (Foto KTP / Data KTP / Selfie / Rekening), result, and the
 * status view for players who already did it. The checks run through
 * `services.identity` (simulated, with the mockup's timers); the KTP photo and
 * selfie use the real camera in device mode 'asli' (components/kyc).
 */
import { router } from 'expo-router';
import { Check, CreditCard, Eye, Lock, ScanFace, ShieldCheck, Smartphone, UserX } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { KtpCapture } from '@/components/kyc/KtpCapture';
import { SelfieCapture } from '@/components/kyc/SelfieCapture';
import { Wait } from '@/components/kyc/Wait';
import {
  Banner,
  Button,
  Card,
  CheckItem,
  CheckRow,
  Chip,
  Chips,
  Confetti,
  CtaBar,
  DateField,
  Divided,
  Field,
  Ic,
  InfoTile,
  Input,
  Kv,
  ListIc,
  ListItem,
  Pop,
  Rise,
  Row,
  Screen,
  StatusBadge,
  Steps,
  Txt,
  TopBar,
} from '@/components/ui';
import { BANKS, RULES } from '@xon/shared/mock';
import type { Player } from '@xon/shared/types';
import { useHardwareBack } from '@/navigation/useHardwareBack';
import { useMe, useStore } from '@/store/AppStore';
import { colors, kycScene } from '@/theme/tokens';
import { tanggal, usia } from '@xon/shared/format';

const STEPS = ['Foto KTP', 'Data KTP', 'Selfie', 'Rekening'];
const EWALLETS: readonly string[] = ['GoPay', 'OVO', 'DANA'];

type Run = 'idle' | 'checking' | 'done';

/** Halaman status jika sudah pernah KYC */
function KycStatus({ player }: { player: Player }) {
  const k = player.kyc;
  return (
    <Screen bottom="nav" topBar={<TopBar title="Verifikasi Identitas" />}>
      <View style={styles.pad}>
        <Card style={styles.statusCard}>
          <Txt size={52}>{k.status === 'lolos' ? '✅' : k.status === 'diproses' ? '⏳' : '⛔'}</Txt>
          <Txt v="h2" center style={styles.mt8}>
            {k.status === 'lolos' ? 'Identitas terverifikasi' : k.status === 'diproses' ? 'Sedang ditinjau admin' : 'Verifikasi ditolak'}
          </Txt>
          <View style={styles.mt8}>
            <StatusBadge status={k.status} />
          </View>
          {k.note ? (
            <Txt v="small" color="ink2" center style={styles.mt12}>
              {k.note}
            </Txt>
          ) : null}
        </Card>
        {k.status === 'lolos' ? (
          <Card style={styles.mt12}>
            <Kv k="NIK" v={k.nik} />
            <Kv k="Tanggal lahir" v={k.dob ? `${tanggal(k.dob)} (${usia(k.dob)} th)` : '-'} />
            <Kv k="Liveness" v={`Cocok ${k.liveness}%`} color="success" />
            {k.bank ? <Kv k="Rekening/e-wallet" v={`${k.bank.label} ${k.bank.number} · ${k.bank.name}`} /> : null}
          </Card>
        ) : null}
        <Banner tone="teal" style={styles.mt12}>
          <Ic icon={Lock} size={16} />
          <Txt style={styles.grow}>Foto KTP & selfie disimpan terenkripsi, aksesnya terbatas dan tercatat di audit log, dengan retensi sesuai UU PDP.</Txt>
        </Banner>
        {k.status === 'lolos' ? <Button block title="Cari Quest" style={styles.mt20} onPress={() => router.navigate('/p/jelajah')} /> : null}
      </View>
    </Screen>
  );
}

export default function Kyc() {
  const { api, attempt, services } = useStore();
  const { player, playerId } = useMe();
  const live = services.mode === 'asli';
  const [step, setStep] = useState(-1); // -1 intro, 0..3 langkah, 4 hasil
  const [consent, setConsent] = useState(false);
  const [ktpShot, setKtpShot] = useState(false);
  const [ktpUri, setKtpUri] = useState<string | null>(null);
  const [nik, setNik] = useState('');
  const [fullName, setFullName] = useState(player.name);
  const [dob, setDob] = useState('');
  const [nikCheck, setNikCheck] = useState<Run>('idle');
  const [liveStep, setLiveStep] = useState(0); // 0 belum, 1-3 instruksi, 4 cocok
  const [selfieUri, setSelfieUri] = useState<string | null>(null);
  const [bank, setBank] = useState('BCA');
  const [acct, setAcct] = useState('');
  const [acctCheck, setAcctCheck] = useState<Run>('idle');
  const [owner, setOwner] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const [result, setResult] = useState<'lolos' | 'ditolak' | null>(null);
  // A newer check (or an edit that invalidates it) makes an older answer stale.
  const nikRun = useRef(0);
  const acctRun = useRef(0);

  const goBack = () => setStep(step - 1);
  useHardwareBack(step >= 0 && step < 4, goBack);

  if (player.kyc?.status && player.kyc.status !== 'belum' && result === null) return <KycStatus player={player} />;

  const age = usia(dob);
  const underage = age < RULES.minAge;
  const nikDone = nikCheck === 'done';
  const acctDone = acctCheck === 'done';

  const resetNik = () => {
    nikRun.current++;
    setNikCheck('idle');
  };
  const resetAcct = () => {
    acctRun.current++;
    setAcctCheck('idle');
  };

  const capture = async (uri: string | null) => {
    const scan = await services.identity.scanKtp();
    setNik(scan.nik);
    setDob(scan.dob);
    if (scan.name) setFullName(scan.name);
    resetNik();
    setKtpUri(uri);
    setKtpShot(true);
  };

  const checkNik = async () => {
    const run = ++nikRun.current;
    setNikCheck('checking');
    await services.identity.checkNik({ nik, name: fullName, dob });
    if (nikRun.current === run) setNikCheck('done');
  };

  const startLiveness = async () => {
    setLiveStep(1);
    await services.identity.runLiveness(setLiveStep);
    setLiveStep(4);
  };

  const checkAcct = async () => {
    const run = ++acctRun.current;
    setAcctCheck('checking');
    const r = await services.identity.checkBankAccount({ bank, number: acct, ktpName: fullName, simulateMismatch: mismatch });
    if (acctRun.current !== run) return;
    setOwner(r.ownerName);
    setAcctCheck('done');
  };

  /** Back to the form when it couldn't be saved. */
  const send = async (kyc: Parameters<typeof api.setKyc>[0]['kyc']) => {
    const from = step;
    if (await attempt(api.setKyc({ playerId, kyc }))) return;
    setResult(null);
    setStep(from);
  };
  const finish = async () => {
    const digits = nik.replace(/\s/g, '');
    const kyc = {
      status: 'lolos' as const,
      name: fullName,
      nik: digits.slice(0, 4) + '••••••••' + digits.slice(-4),
      dob,
      liveness: 97,
      bank: { type: EWALLETS.includes(bank) ? ('ewallet' as const) : ('bank' as const), label: bank, number: '•••• ' + acct.replace(/\D/g, '').slice(-4), name: fullName },
      verifiedAt: new Date().toISOString(),
    };
    // Show the result first, so the status view never flashes in between.
    setResult('lolos');
    setStep(4);
    await send(kyc);
  };
  const reject = async () => {
    setResult('ditolak');
    setStep(4);
    await send({ status: 'ditolak', name: fullName, dob, note: `Usia ${age} tahun. Usia minimal ${RULES.minAge} tahun.` });
  };

  /* ---------- Hasil ---------- */
  if (step === 4)
    return (
      <Screen scroll={false}>
        {result === 'lolos' ? <Confetti /> : null}
        <View style={styles.center}>
          <Pop>
            <View style={[styles.resultIc, { borderColor: result === 'lolos' ? kycScene.okLine : kycScene.failLine }]}>
              {result === 'lolos' ? <Txt size={52}>🛡️</Txt> : <Ic icon={UserX} size={46} color="danger" />}
            </View>
          </Pop>
          <Txt v="h1" size={21} center>
            {result === 'lolos' ? 'Verifikasi berhasil!' : 'Akun ditolak'}
          </Txt>
          <Txt color="ink2" lh={1.6} center style={styles.resultText}>
            {result === 'lolos'
              ? 'Identitasmu sudah terverifikasi. Sekarang kamu bisa mengambil quest dan menarik reward ke rekening/e-wallet atas namamu.'
              : `Berdasarkan data KTP, usiamu ${age} tahun. XON hanya untuk pengguna berusia minimal ${RULES.minAge} tahun.`}
          </Txt>
        </View>
        <View style={styles.resultCta}>
          {result === 'lolos' ? (
            <Button block title="Mulai Ambil Quest" onPress={() => router.replace('/p/jelajah')} />
          ) : (
            <Button block variant="ghost" title="Kembali" onPress={() => router.replace('/p/beranda')} />
          )}
        </View>
      </Screen>
    );

  /* ---------- Intro ---------- */
  if (step === -1)
    return (
      <Screen
        bottom="cta"
        topBar={<TopBar title="" backTo="/p/beranda" />}
        footer={
          <CtaBar style={styles.introCta}>
            <Button block title="Mulai Verifikasi" disabled={!consent} onPress={() => setStep(0)} />
            <Pressable accessibilityRole="button" onPress={() => router.replace('/p/beranda')} style={styles.later}>
              <Txt size={15} w={700} color="muted">
                Nanti saja, lihat quest dulu
              </Txt>
            </Pressable>
          </CtaBar>
        }>
        <View style={styles.pad}>
          {player.isNew ? <Steps count={3} current={1} style={styles.mb16} /> : null}
          <Txt v="h1">Verifikasi identitas</Txt>
          <Txt color="ink2" lh={1.55} style={styles.mt8}>
            Wajib untuk keamanan semua pengguna. Prosesnya ±2 menit.
          </Txt>
          <Card style={styles.mt16}>
            <Divided>
              {(
                [
                  [Smartphone, 'Nomor HP + OTP', 'Satu akun per nomor & perangkat', true],
                  [CreditCard, 'Foto KTP', 'NIK dicek ke sumber resmi lewat mitra'],
                  [ScanFace, 'Selfie liveness', 'Dicocokkan dengan foto KTP'],
                  [Eye, `Usia minimal ${RULES.minAge} tahun`, 'Di bawah itu, akun ditolak'],
                  [ShieldCheck, 'Rekening / e-wallet', 'Harus atas nama yang sama dengan KTP'],
                ] as const
              ).map(([icon, t, d, done]: readonly [typeof Check, string, string, boolean?], i) => (
                <ListItem key={i}>
                  <ListIc bg={done ? 'success50' : 'surface2'} color={done ? 'success' : 'teal'} iconSize={18}>
                    <Ic icon={done ? Check : icon} size={18} strokeWidth={done ? 3 : undefined} />
                  </ListIc>
                  <View style={styles.grow}>
                    <Txt v="small" w={700}>
                      {t}
                    </Txt>
                    <Txt v="xs" color="muted" strut>
                      {d}
                    </Txt>
                  </View>
                </ListItem>
              ))}
            </Divided>
          </Card>
          <View style={styles.tiles}>
            <InfoTile k="Belum KYC" v={<Txt size={14.5} w={600}>👀 Hanya bisa melihat quest</Txt>} style={styles.tile} />
            <InfoTile k="Lolos KYC" v={<Txt size={14.5} w={600}>✅ Ambil quest & tarik dana</Txt>} style={[styles.tile, { borderColor: colors.success300 }]} />
          </View>
          <View style={styles.mt12}>
            <CheckItem on={consent} onPress={() => setConsent(!consent)} textStyle={{ w: 500 }}>
              Saya setuju data KTP & selfie diproses untuk verifikasi, disimpan terenkripsi sesuai UU PDP, dan dapat saya minta hapus.
            </CheckItem>
          </View>
        </View>
      </Screen>
    );

  /* ---------- Langkah 0–3 ---------- */
  const canNext = [ktpShot, nikDone && !underage && fullName.trim().length > 0, liveStep === 4, acctDone && !mismatch][step];

  return (
    <Screen
      bottom="cta"
      topBar={<TopBar title="Verifikasi Identitas" onBack={goBack} />}
      footer={
        <CtaBar>
          {step === 1 && nikDone && underage ? (
            <Button variant="danger" title="Lanjutkan" style={styles.grow} onPress={reject} />
          ) : (
            <Button title={step === 3 ? 'Selesaikan Verifikasi' : 'Lanjut'} style={styles.grow} disabled={!canNext} onPress={() => (step === 3 ? finish() : setStep(step + 1))} />
          )}
        </CtaBar>
      }>
      <View style={styles.stepHead}>
        <Steps count={4} current={step} />
        <Row between style={styles.mt8}>
          <Txt v="xs" w={700} color="primary">
            Langkah {step + 1} dari 4
          </Txt>
          <Txt v="xs" w={700} color="muted">
            {STEPS[step]}
          </Txt>
        </Row>
      </View>

      <Rise key={step} style={styles.pad}>
        {step === 0 ? (
          <>
            <Txt v="h2">Foto KTP</Txt>
            <Txt v="small" color="ink2" style={styles.sub}>
              Pastikan seluruh KTP terlihat, tidak buram, dan tidak terkena pantulan cahaya.
            </Txt>
            <KtpCapture
              live={live}
              shot={ktpShot}
              photoUri={ktpUri}
              nik={nik}
              fullName={fullName}
              onCapture={capture}
              onRetake={() => {
                setKtpShot(false);
                setKtpUri(null);
              }}
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Txt v="h2">Periksa data KTP</Txt>
            <Txt v="small" color="ink2" style={styles.sub}>
              Data dibaca otomatis dari foto. Perbaiki jika ada yang keliru.
            </Txt>
            <Field label="NIK">
              <Input
                value={nik}
                onChangeText={(v) => {
                  setNik(v);
                  resetNik();
                }}
              />
            </Field>
            <Field label="Nama sesuai KTP">
              <Input value={fullName} onChangeText={setFullName} />
            </Field>
            <Field label="Tanggal lahir" hint="Demo: ubah tahun lahir ke 2010 untuk melihat penolakan usia di bawah 18.">
              <DateField
                value={dob}
                title="Tanggal lahir"
                onChange={(v) => {
                  setDob(v);
                  resetNik();
                }}
              />
            </Field>
            {nikCheck === 'idle' ? (
              <Button block variant="softTeal" title="Cek NIK ke sumber resmi" onPress={checkNik} />
            ) : (
              <Card flat>
                <Wait running={nikCheck === 'checking'}>
                  <Divided dashed>
                    <CheckRow state="ok">NIK valid & sesuai nama</CheckRow>
                    <CheckRow state={underage ? 'fail' : 'ok'} icon={underage ? <Txt>✕</Txt> : undefined}>
                      {`Usia ${age} tahun ${underage ? `— di bawah ${RULES.minAge} tahun` : ''}`}
                    </CheckRow>
                  </Divided>
                </Wait>
              </Card>
            )}
            {nikDone && underage ? (
              <Banner tone="danger" style={styles.mt12}>
                <Txt>⛔</Txt>
                <Txt style={styles.grow}>Usia minimal {RULES.minAge} tahun. Akun akan ditolak.</Txt>
              </Banner>
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Txt v="h2">Selfie liveness</Txt>
            <Txt v="small" color="ink2" style={styles.sub}>
              Ikuti instruksi di layar untuk memastikan kamu orang asli, lalu wajahmu dicocokkan dengan foto KTP.
            </Txt>
            <SelfieCapture live={live} step={liveStep} photoUri={selfieUri} onStart={startLiveness} onPhoto={setSelfieUri} />
            {liveStep === 4 ? (
              <Banner tone="success" style={styles.mt12}>
                <Ic icon={Check} size={16} strokeWidth={3} />
                <Txt style={styles.grow}>Liveness lolos · wajah cocok dengan foto KTP (97%)</Txt>
              </Banner>
            ) : null}
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Txt v="h2">Rekening untuk tarik reward</Txt>
            <Txt v="small" color="ink2" style={styles.sub}>
              Rekening atau e-wallet <Txt w={700}>harus atas nama yang sama</Txt> dengan KTP ({fullName}).
            </Txt>
            <Chips>
              {BANKS.map((b) => (
                <Chip
                  key={b}
                  active={bank === b}
                  onPress={() => {
                    setBank(b);
                    resetAcct();
                  }}>
                  {b}
                </Chip>
              ))}
            </Chips>
            <Field label={EWALLETS.includes(bank) ? 'Nomor HP e-wallet' : 'Nomor rekening'}>
              <Input
                inputMode="numeric"
                keyboardType="number-pad"
                placeholder="Contoh: 1234567890"
                value={acct}
                onChangeText={(v) => {
                  setAcct(v);
                  resetAcct();
                }}
              />
            </Field>
            {acctCheck === 'idle' ? (
              <Button block variant="softTeal" title="Cek nama pemilik" disabled={acct.replace(/\D/g, '').length < 6} onPress={checkAcct} />
            ) : (
              <Card flat>
                <Wait running={acctCheck === 'checking'}>
                  <Kv k="Nama pemilik" v={owner} />
                  <CheckRow state={mismatch ? 'fail' : 'ok'} icon={mismatch ? <Txt>✕</Txt> : undefined}>
                    {mismatch ? 'Nama tidak sama dengan KTP — tidak dapat digunakan' : 'Nama sama dengan KTP'}
                  </CheckRow>
                </Wait>
              </Card>
            )}
            <Pressable
              accessibilityRole="button"
              style={styles.demo}
              onPress={() => {
                setMismatch(!mismatch);
                resetAcct();
              }}>
              <Txt v="xs" color="muted" style={styles.underline}>
                Demo: {mismatch ? 'gunakan nama yang sama' : 'simulasikan nama berbeda'}
              </Txt>
            </Pressable>
          </>
        ) : null}
      </Rise>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16 },
  grow: { flex: 1 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mt20: { marginTop: 20 },
  mb16: { marginBottom: 16 },
  statusCard: { paddingTop: 24, alignItems: 'center' },
  introCta: { flexDirection: 'column', alignItems: 'stretch', gap: 6 },
  later: { height: 36, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 12 },
  tile: { flex: 1 },
  stepHead: { paddingHorizontal: 16, paddingBottom: 14 },
  sub: { marginTop: 4, marginBottom: 16 },
  demo: { alignSelf: 'flex-start', marginTop: 12 },
  underline: { textDecorationLine: 'underline' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 32, paddingHorizontal: 24 },
  resultIc: { width: 104, height: 104, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2, borderWidth: 2, marginBottom: 22 },
  resultText: { marginTop: 12, maxWidth: 310 },
  resultCta: { paddingHorizontal: 16, paddingBottom: 28 },
});
