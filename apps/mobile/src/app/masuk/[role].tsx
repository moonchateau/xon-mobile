/**
 * Port of src/screens/auth/Masuk.jsx — player: phone + OTP (or `?baru=1` to
 * register); brand: email + password + 2FA. Admin XON logs in on its own web
 * app, so `/masuk/admin` goes back to the role choice.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { KeyRound, ShieldCheck, Smartphone } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge, Banner, Button, CodeInput, Field, Input, ListIc, Screen, TopBar, Txt } from '@/components/ui';
import { HOME_OF, resetTo } from '@/navigation/routes';
import { useHardwareBack } from '@/navigation/useHardwareBack';
import { useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';

const META = {
  player: { badge: '🎮 Player', tone: 'primary' },
  brand: { badge: '🏢 Brand', tone: 'teal' },
} as const;

type Step = 'cred' | 'otp' | '2fa';

export default function Masuk() {
  const { role, baru } = useLocalSearchParams<{ role: string; baru?: string }>();
  if (role !== 'player' && role !== 'brand') return <Redirect href="/peran" />;
  return <Login role={role} isNew={role === 'player' && baru === '1'} />;
}

function Login({ role, isNew }: { role: 'player' | 'brand'; isNew: boolean }) {
  const { api, showToast } = useStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('cred');
  const [phone, setPhone] = useState(isNew ? '' : '812 3456 7890');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('ops@kopisenja.id');
  const [pass, setPass] = useState('rahasia123');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const meta = META[role];
  const backToCred = () => {
    setStep('cred');
    setCode('');
  };
  useHardwareBack(step !== 'cred', backToCred);

  const finish = async () => {
    setBusy(true);
    try {
      if (role === 'player' && isNew) {
        await api.registerPlayer({ name: name.trim(), phone: '0' + phone.replace(/\s/g, ''), code });
        resetTo('/p/minat');
      } else if (role === 'player') {
        await api.loginPlayer({ phone: '0' + phone.replace(/\s/g, ''), code });
        showToast('Selamat datang kembali, Dimas!');
        resetTo(HOME_OF.player);
      } else {
        await api.loginBrand({ email: email.trim(), password: pass, code });
        showToast('Selamat datang, Kopi Senja!');
        resetTo(HOME_OF.brand);
      }
    } finally {
      setBusy(false);
    }
  };

  const sendOtp = () => {
    api.requestOtp({ phone: '0' + phone.replace(/\s/g, '') });
    setStep('otp');
  };

  return (
    <Screen
      topBar={<TopBar title="" onBack={step !== 'cred' ? backToCred : undefined} backTo={step === 'cred' ? '/peran' : undefined} />}
      contentStyle={styles.fill}>
      <View style={styles.body}>
        <Badge tone={meta.tone} style={styles.self}>
          {meta.badge}
        </Badge>

        {/* ---------- Player: HP + OTP ---------- */}
        {role === 'player' && step === 'cred' ? (
          <>
            <Txt v="h1" style={styles.mt12}>
              {isNew ? 'Daftar Player' : 'Masuk'}
            </Txt>
            <Txt color="ink2" lh={1.55} style={styles.mt8mb16}>
              Satu akun untuk satu nomor HP. Kode OTP dikirim lewat SMS/WhatsApp.
            </Txt>
            {isNew ? (
              <Field label="Nama panggilan">
                <Input placeholder="Contoh: Ayu" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" />
              </Field>
            ) : null}
            <Field label="Nomor HP">
              <Input
                prefix="+62"
                prefixColor="ink"
                prefixWidth={52}
                value={phone}
                placeholder="812 xxxx xxxx"
                onChangeText={setPhone}
                keyboardType="phone-pad"
                inputMode="tel"
                autoComplete="tel"
              />
            </Field>
            <Button block title="Kirim Kode OTP" style={styles.mt8} disabled={phone.replace(/\D/g, '').length < 9 || (isNew && !name.trim())} onPress={sendOtp} />
            <Txt v="small" color="muted" center style={styles.mt20}>
              {isNew ? (
                <>
                  Sudah punya akun?{' '}
                  <Txt w={700} color="teal" onPress={() => router.setParams({ baru: '' })}>
                    Masuk
                  </Txt>
                </>
              ) : (
                <>
                  Belum punya akun?{' '}
                  <Txt
                    w={700}
                    color="teal"
                    onPress={() => {
                      setPhone('');
                      router.setParams({ baru: '1' });
                    }}>
                    Daftar sebagai player baru
                  </Txt>
                </>
              )}
            </Txt>
            {isNew ? (
              <Banner tone="info" style={styles.mt16}>
                <Txt>🪪</Txt>
                <Txt style={styles.grow}>
                  Setelah daftar kamu akan diminta verifikasi identitas (KTP + selfie, usia 18+) sebelum bisa mengambil quest dan menarik reward.
                </Txt>
              </Banner>
            ) : null}
          </>
        ) : null}

        {role === 'player' && step === 'otp' ? (
          <>
            <Txt v="h1" style={styles.mt12}>
              Kode OTP
            </Txt>
            <Txt color="ink2" style={styles.mt8mb16}>
              Dikirim ke <Txt w={700}>+62 {phone}</Txt>
            </Txt>
            <CodeInput value={code} onChange={setCode} autoFocus />
            <Txt v="xs" color="muted" center style={styles.mt8}>
              Demo: masukkan 6 digit angka apa saja
            </Txt>
            <Button block title={`Verifikasi & ${isNew ? 'Daftar' : 'Masuk'}`} style={styles.mt20} disabled={code.length < 6 || busy} onPress={finish} />
            <Txt v="small" color="muted" center style={styles.mt16}>
              Belum terima kode?{' '}
              <Txt w={700} color="teal">
                Kirim ulang (0:42)
              </Txt>
            </Txt>
          </>
        ) : null}

        {/* ---------- Brand: email + password + 2FA ---------- */}
        {role === 'brand' && step === 'cred' ? (
          <>
            <Txt v="h1" style={styles.mt12}>
              Masuk Brand
            </Txt>
            <Txt color="ink2" lh={1.55} style={styles.mt8mb16}>
              Gunakan email resmi brand kamu.
            </Txt>
            <Field label="Email">
              <Input value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            </Field>
            <Field label="Kata sandi">
              <Input value={pass} onChangeText={setPass} secureTextEntry autoCapitalize="none" autoComplete="current-password" />
            </Field>
            <Button block title="Lanjut" style={styles.mt8} disabled={!email.includes('@') || pass.length < 6} onPress={() => setStep('2fa')} />
            <Txt v="small" color="muted" center style={styles.mt20}>
              Brand baru?{' '}
              <Txt w={700} color="teal" onPress={() => router.push('/daftar/brand')}>
                Daftar & verifikasi usaha (KYB)
              </Txt>
            </Txt>
          </>
        ) : null}

        {role === 'brand' && step === '2fa' ? (
          <>
            <View style={styles.mt16}>
              <ListIc icon={KeyRound} size={56} iconSize={26} bg="teal50" color="teal" />
            </View>
            <Txt v="h1" style={styles.mt12}>
              Verifikasi 2 Langkah
            </Txt>
            <Txt color="ink2" lh={1.55} style={styles.mt8mb16}>
              Masukkan 6 digit kode dari aplikasi authenticator kamu.
            </Txt>
            <CodeInput value={code} onChange={setCode} autoFocus />
            <Txt v="xs" color="muted" center style={styles.mt8}>
              Demo: masukkan 6 digit angka apa saja
            </Txt>
            <Button block title="Verifikasi & Masuk" style={styles.mt20} disabled={code.length < 6 || busy} onPress={finish} />
            <View style={[styles.row, styles.mt16]}>
              <Smartphone size={14} color={colors.muted} />
              <Txt v="small" color="muted">
                2FA wajib untuk akun brand & admin
              </Txt>
            </View>
          </>
        ) : null}
      </View>

      <View style={[styles.footer, { paddingBottom: 24 + insets.bottom }]}>
        <ShieldCheck size={15} color={colors.success} />
        <Txt v="xs" color="muted">
          Data terenkripsi · sesuai UU PDP
        </Txt>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 4 },
  self: { alignSelf: 'flex-start' },
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 16 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mt20: { marginTop: 20 },
  mt8mb16: { marginTop: 8, marginBottom: 16 },
});
