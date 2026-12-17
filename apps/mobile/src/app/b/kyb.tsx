/**
 * Port of src/screens/brand/KybStatus.jsx — KYB status, data checklist, quest quota tiers and the
 * three "Lengkapi" sheets (brand ownership, profile, 2FA). Checks go through services.brandVerification.
 */
import { BadgeCheck, Check, Clock, Globe, ShieldAlert, ShieldCheck, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Banner, Button, Card, CheckDot, CodeInput, CtaBar, Field, FileRow, Grid, Grow, Hero, Ic, Input, ListIc, ListItem, MenuGroup, Row, Screen, SectionHead, SelectTile, Spinner, Sheet, TopBar, Txt, Upload } from '@/components/ui';
import { KYB_TIERS, brandQuota, kybScore } from '@xon/shared/mock';
import type { OwnershipMethod } from '@xon/shared/types';
import { useMe, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { tanggal } from '@xon/shared/format';

const STATUS = {
  belum: { emoji: '🔒', title: 'Belum Diverifikasi', text: 'Lengkapi data usaha agar bisa memasang quest.' },
  diproses: { emoji: '⏳', title: 'Menunggu Review Admin', text: 'Pengajuanmu sedang ditinjau tim XON, biasanya selesai dalam 1x24 jam.' },
  lolos: { emoji: '✅', title: 'Brand Terverifikasi', text: 'Badge Brand Terverifikasi sudah aktif di profil dan quest kamu.' },
  ditolak: { emoji: '⚠️', title: 'Verifikasi Ditolak', text: 'Perbaiki data sesuai catatan admin lalu kirim ulang.' },
} as const;

type Sheets = 'owner' | 'profil' | '2fa' | null;

/** Spinner + "Memeriksa…" inside a busy button. */
function Busy() {
  return (
    <>
      <Spinner />
      <Txt w={700} size={15} color="primaryInk">
        Memeriksa…
      </Txt>
    </>
  );
}

export default function KybStatus() {
  const { brand, brandId } = useMe();
  const { api, attempt, services, showToast } = useStore();
  const [sheet, setSheet] = useState<Sheets>(null);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  const k = brand.kyb;
  const st = STATUS[k?.status ?? 'belum'] ?? STATUS.belum;
  const score = kybScore(brand);
  const quota = brandQuota(brand);

  const [method, setMethod] = useState<OwnershipMethod>(k?.ownership?.method || 'domain');
  const [handle, setHandle] = useState(k?.ownership?.value || '');
  const [code] = useState(() => services.brandVerification.ownershipCode());
  const [prof, setProf] = useState({ logo: false, website: brand.website || '', address: brand.address || '' });
  const [otp, setOtp] = useState('');

  const update = (data: Parameters<typeof api.updateBrand>[0]['data']) => attempt(api.updateBrand({ brandId, data }));
  /** Run a simulated check with the busy state on; ignore the result if the screen has closed. */
  const check = async <T,>(job: () => Promise<T>, then: (r: T) => void) => {
    setBusy(true);
    const r = await job();
    if (!alive.current) return;
    setBusy(false);
    then(r);
  };

  const items: { ok: boolean; label: string; sub?: string | null; action?: () => void }[] = [
    { ok: !!k?.docs?.nib, label: 'NIB' },
    { ok: !!k?.docs?.npwp, label: 'NPWP usaha' },
    { ok: !!k?.docs?.akta, label: 'Akta pendirian' },
    { ok: !!k?.pic?.kyc, label: `KYC penanggung jawab${k?.pic?.name ? ` · ${k.pic.name}` : ''}` },
    ...(k?.agency ? [{ ok: !!k.letterOfAuthority, label: 'Surat kuasa agensi' }] : []),
    { ok: !!k?.ownership?.verified, label: 'Kepemilikan merek', sub: k?.ownership?.value ? `${k.ownership.method} · ${k.ownership.value}` : null, action: () => setSheet('owner') },
    { ok: !!k?.profileComplete, label: 'Profil lengkap (logo, website, alamat)', action: () => setSheet('profil') },
    { ok: !!brand.twoFA, label: 'Autentikasi dua langkah (2FA)', action: () => setSheet('2fa') },
  ];

  const resubmit = async () => {
    if (await update({ kyb: { status: 'diproses', note: '', submittedAt: new Date().toISOString() } })) showToast('Pengajuan dikirim ulang ke admin');
  };

  const verifyOwner = () =>
    check(
      () => services.brandVerification.verifyOwnership({ method, value: handle.trim(), code }),
      async (r) => {
        if (!(await update({ kyb: { ownership: { method, value: handle.trim(), verified: r.verified } } }))) return;
        setSheet(null);
        showToast('Kepemilikan merek terverifikasi');
      },
    );

  const saveProfile = async () => {
    if (!(await update({ website: prof.website, address: prof.address, kyb: { profileComplete: true } }))) return;
    setSheet(null);
    showToast('Profil brand dilengkapi');
  };

  const enable2fa = () =>
    check(
      () => services.brandVerification.verifyTwoFA(otp),
      async () => {
        if (!(await update({ twoFA: true }))) return;
        setOtp('');
        setSheet(null);
        showToast('2FA diaktifkan');
      },
    );

  return (
    <Screen
      bottom="cta"
      topBar={<TopBar title="Verifikasi Usaha" />}
      footer={
        k?.status === 'ditolak' ? (
          <CtaBar>
            <Button title="Perbaiki & kirim ulang" style={styles.flex} onPress={resubmit} />
          </CtaBar>
        ) : null
      }>
      <View style={styles.pad}>
        <Hero tone={k?.status === 'lolos' ? 'success' : 'primary'} style={styles.heroBox}>
          <Txt size={44}>{st.emoji}</Txt>
          <Txt v="h1" center style={styles.mt8}>
            {st.title}
          </Txt>
          <Txt v="small" color="ink2" lh={1.55} center style={styles.mt8}>
            {st.text}
          </Txt>
          {k?.status === 'lolos' && k.verifiedAt ? (
            <Row gap={4} style={styles.mt8}>
              <Ic icon={BadgeCheck} size={13} color="ink2" />
              <Txt v="xs" color="ink2">
                Terverifikasi sejak {tanggal(k.verifiedAt)}
              </Txt>
            </Row>
          ) : null}
          {k?.status === 'diproses' && k.submittedAt ? (
            <Row gap={4} style={styles.mt8}>
              <Ic icon={Clock} size={13} color="ink2" />
              <Txt v="xs" color="ink2">
                Dikirim {tanggal(k.submittedAt)}
              </Txt>
            </Row>
          ) : null}
        </Hero>

        {k?.status === 'ditolak' ? (
          <Banner tone="danger" icon={ShieldAlert} style={styles.mt12}>
            <Txt style={styles.flex}>
              <Txt w={700}>Catatan admin:</Txt> {k.note || 'Dokumen tidak dapat diverifikasi.'}
            </Txt>
          </Banner>
        ) : null}

        <SectionHead
          title="Kelengkapan Data"
          right={
            <Txt v="xs" w={700} color="muted">
              {items.filter((i) => i.ok).length}/{items.length}
            </Txt>
          }
        />
        <MenuGroup>
          {items.map((it) => (
            <ListItem key={it.label}>
              <ListIc bg={it.ok ? 'success50' : 'danger50'}>
                <Ic icon={it.ok ? Check : X} size={20} strokeWidth={3} color={it.ok ? 'success' : 'danger'} />
              </ListIc>
              <Grow>
                <Txt v="small" w={700}>
                  {it.label}
                </Txt>
                {it.sub ? (
                  <Txt v="xs" color="muted" strut>
                    {it.sub}
                  </Txt>
                ) : null}
              </Grow>
              {!it.ok && it.action ? <Button size="sm" variant="soft" title="Lengkapi" onPress={it.action} /> : null}
            </ListItem>
          ))}
        </MenuGroup>

        <SectionHead title="Kuota Quest" />
        <Card>
          <Row between>
            <View>
              <Txt v="xs" w={700} color="muted">
                Kuota quest aktifmu
              </Txt>
              <Txt v="px" size={22} color="primary">
                {quota}
              </Txt>
            </View>
            <Badge tone="teal">{`Skor KYB ${score}/3`}</Badge>
          </Row>
          <Txt v="xs" color="muted" style={styles.quotaNote}>
            Semakin lengkap semakin banyak quest. Kuota akhir = yang terkecil antara paket dan tingkat KYB.
          </Txt>
          {KYB_TIERS.map((t, i) => {
            const reached = score >= t.min;
            const current = reached && (i === KYB_TIERS.length - 1 || score < KYB_TIERS[i + 1].min);
            return (
              <Row key={t.label} style={[styles.tier, i > 0 && styles.tierLine, { opacity: reached ? 1 : 0.55 }]}>
                <CheckDot state={reached ? 'ok' : 'na'} icon={reached ? undefined : <Txt size={12}>{i + 1}</Txt>} />
                <Txt v="small" w={700} style={styles.flex}>
                  {t.label}
                </Txt>
                <Txt v="xs" w={700} color={current ? 'primary' : 'muted'}>
                  {`${t.limit === Infinity ? 'Sesuai paket' : `${t.limit} quest`}${current ? ' · kamu' : ''}`}
                </Txt>
              </Row>
            );
          })}
        </Card>

        <SectionHead title="Keamanan & Tinjauan" />
        <Card>
          <Row>
            <Ic icon={ShieldCheck} size={20} color={brand.twoFA ? 'success' : 'warning'} />
            <Grow>
              <Txt v="small" w={700}>
                2FA {brand.twoFA ? 'aktif' : 'belum aktif'}
              </Txt>
              <Txt v="xs" color="muted">
                Wajib untuk akun brand pengelola escrow.
              </Txt>
            </Grow>
          </Row>
          <View style={styles.divider} />
          <Row top>
            <Ic icon={Globe} size={20} color={brand.firstQuestApproved ? 'success' : 'teal'} />
            <Grow>
              <Txt v="small" w={700}>
                Quest pertama ditinjau admin sebelum tayang
              </Txt>
              <Txt v="xs" color="muted" lh={1.5} style={styles.mt4}>
                {brand.firstQuestApproved ? 'Quest pertamamu sudah disetujui. Quest berikutnya tayang langsung.' : 'Quest pertamamu belum disetujui. Setelah disetujui, quest berikutnya tayang langsung.'}
              </Txt>
            </Grow>
            <Badge tone={brand.firstQuestApproved ? 'success' : 'warning'}>{brand.firstQuestApproved ? 'Disetujui' : 'Belum'}</Badge>
          </Row>
        </Card>
      </View>

      <Sheet open={sheet === 'owner'} onClose={() => (busy ? undefined : setSheet(null))} title="Verifikasi Kepemilikan Merek" subtitle="Pasang kode verifikasi lalu kami cek otomatis.">
        <Grid cols={3} gap={8} style={styles.mb12}>
          {(
            [
              ['domain', 'Domain'],
              ['instagram', 'Instagram'],
              ['tiktok', 'TikTok'],
            ] as const
          ).map(([id, l]) => (
            <SelectTile key={id} active={method === id} style={styles.tileCenter} onPress={() => setMethod(id)}>
              {l}
            </SelectTile>
          ))}
        </Grid>
        <Card flat>
          <Txt v="px" color="teal" size={15}>
            {code}
          </Txt>
          <Txt v="xs" color="ink2" lh={1.5} style={styles.mt8}>
            {method === 'domain' ? 'Tambahkan sebagai DNS TXT record atau meta tag di website.' : 'Tempel di bio akun resmi kamu.'}
          </Txt>
        </Card>
        <Field label={method === 'domain' ? 'Domain website' : 'Username'} style={styles.mt12}>
          <Input autoCapitalize="none" placeholder={method === 'domain' ? 'namabrand.id' : '@namabrand'} value={handle} onChangeText={setHandle} />
        </Field>
        <Button block disabled={busy || handle.trim().length < 3} onPress={verifyOwner}>
          {busy ? <Busy /> : 'Cek verifikasi'}
        </Button>
      </Sheet>

      <Sheet open={sheet === 'profil'} onClose={() => setSheet(null)} title="Lengkapi Profil Brand" subtitle="Profil lengkap membuka kuota quest tertinggi.">
        {prof.logo ? (
          <FileRow style={styles.mb16}>
            <Ic icon={Check} size={16} color="success" />
            <Txt style={styles.flex}>logo-brand.png ✓</Txt>
          </FileRow>
        ) : (
          <Upload tone="teal" style={styles.mb16} onPress={() => setProf((p) => ({ ...p, logo: true }))}>
            Unggah logo brand
          </Upload>
        )}
        <Field label="Website">
          <Input autoCapitalize="none" keyboardType="url" placeholder="https://namabrand.id" value={prof.website} onChangeText={(v) => setProf((p) => ({ ...p, website: v }))} />
        </Field>
        <Field label="Alamat usaha">
          <Input multiline style={styles.address} placeholder="Alamat lengkap kantor / gerai utama" value={prof.address} onChangeText={(v) => setProf((p) => ({ ...p, address: v }))} />
        </Field>
        <Button block title="Simpan Profil" disabled={!prof.logo || !prof.website.trim() || !prof.address.trim()} onPress={saveProfile} />
      </Sheet>

      <Sheet open={sheet === '2fa'} onClose={() => (busy ? undefined : setSheet(null))} title="Aktifkan 2FA" subtitle="Masukkan 6 digit kode dari aplikasi authenticator.">
        <CodeInput value={otp} onChange={setOtp} size={24} ls={0.4} height={58} />
        <Txt v="xs" color="muted" style={styles.hint}>
          Demo: masukkan 6 digit angka apa saja.
        </Txt>
        <Button block disabled={otp.length < 6 || busy} onPress={enable2fa}>
          {busy ? <Busy /> : 'Aktifkan'}
        </Button>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16, paddingTop: 8 },
  /** The mockup's inline `minHeight: 76` on this textarea. */
  address: { minHeight: 76 },
  flex: { flex: 1 },
  heroBox: { alignItems: 'center' },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mb12: { marginBottom: 12 },
  mb16: { marginBottom: 16 },
  hint: { marginTop: 8, marginBottom: 16 },
  quotaNote: { marginTop: 8, marginBottom: 12 },
  tier: { paddingVertical: 8 },
  tierLine: { borderTopWidth: 1, borderTopColor: colors.line },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 14 },
  tileCenter: { justifyContent: 'center' },
});
