/** Port of src/screens/brand/Paket.jsx — current package, quota, and upgrade / downgrade with a balance check. */
import { router } from 'expo-router';
import { Check, X } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Banner, Button, Card, Divider, Hero, Ic, Kv, ProgressBar, Row, Screen, Sheet, Stack, TopBar, Txt } from '@/components/ui';
import { KYB_TIERS, PACKAGES, kybScore, packageById } from '@xon/shared/mock';
import { useBrandFinance, useMe, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { rupiah } from '@xon/shared/format';

type Pkg = (typeof PACKAGES)[number];

export default function Paket() {
  const { brand, brandId } = useMe();
  const { api, attempt, showToast } = useStore();
  const fin = useBrandFinance();
  const [target, setTarget] = useState<Pkg | null>(null);
  const [busy, setBusy] = useState(false);

  const cur = packageById(brand.package);
  const curIdx = PACKAGES.findIndex((p) => p.id === cur.id);
  const tier = [...KYB_TIERS].reverse().find((t) => kybScore(brand) >= t.min);
  const kybLimit = tier ? tier.limit : 0;
  const enough = target ? fin.balance >= target.price : true;

  const confirm = async () => {
    if (!target || busy) return;
    setBusy(true);
    const done = await attempt(api.setPackage({ brandId, package: target.id }));
    setBusy(false);
    if (!done) return;
    showToast(`Paket ${target.name} aktif`);
    setTarget(null);
  };

  return (
    <Screen topBar={<TopBar title="Paket Brand" />} bottom={24}>
      <View style={styles.pad}>
        <Hero>
          <Txt v="xs" w={700} color="ink2">
            Paket kamu saat ini
          </Txt>
          <Txt v="h1" style={styles.mt4}>
            {cur.name}
          </Txt>
          <Row between style={styles.mt16}>
            <Txt v="xs" w={700}>
              Quest aktif terpakai
            </Txt>
            <Txt v="xs" w={700}>
              {fin.activeCount}/{fin.quota}
            </Txt>
          </Row>
          <View style={styles.mt8}>
            <ProgressBar value={fin.activeCount} max={fin.quota || 1} variant={fin.activeCount >= fin.quota ? 'danger' : 'teal'} />
          </View>
          <Txt v="xs" color="ink2" lh={1.5} style={styles.mt12}>
            Kuota efektif = yang terkecil antara kuota paket ({cur.activeQuota}) dan batas tingkat KYB ({kybLimit === Infinity ? 'tanpa batas' : kybLimit}).
          </Txt>
        </Hero>

        <Stack style={styles.mt16}>
          {PACKAGES.map((p, i) => {
            const isCur = p.id === cur.id;
            return (
              <Card key={p.id} outline={isCur ? 'primary' : undefined}>
                <Row between>
                  <Row>
                    <View style={[styles.swatch, { backgroundColor: colors[p.color] }]} />
                    <Txt v="h3">{p.name}</Txt>
                    {isCur ? <Badge tone="primary">Paket aktif</Badge> : null}
                  </Row>
                  <View style={styles.right}>
                    <Txt v="px" size={15}>
                      {p.price ? rupiah(p.price) : 'Gratis'}
                    </Txt>
                    {p.price > 0 ? (
                      <Txt v="xs" color="muted">
                        / bulan
                      </Txt>
                    ) : null}
                  </View>
                </Row>
                <Divider />
                <Kv k="Kuota quest aktif" v={`${p.activeQuota} quest`} />
                <Kv k="Durasi posting" v={`${p.durationDays} hari`} />
                <Kv k="Filter pemain" v={p.filters.join(', ')} />
                <Kv k="Undang player langsung" v={<Ic icon={p.invite ? Check : X} size={16} color={p.invite ? 'success' : 'muted'} />} />
                {!isCur ? <Button block variant={i > curIdx ? 'primary' : 'ghost'} title={i > curIdx ? `Upgrade ke ${p.name}` : `Turun ke ${p.name}`} style={styles.mt12} onPress={() => setTarget(p)} /> : null}
              </Card>
            );
          })}
        </Stack>
        <Txt v="xs" color="muted" center lh={1.5} style={styles.mt16}>
          Biaya paket dipotong dari saldo dompet brand dan berlaku 1 bulan.
        </Txt>
      </View>

      <Sheet open={!!target} onClose={() => setTarget(null)} title={target ? `Ganti ke paket ${target.name}?` : ''}>
        {target ? (
          <>
            <Card flat style={styles.mb12}>
              <Kv k="Biaya" v={target.price ? rupiah(target.price) : 'Gratis'} />
              <Kv k="Saldo dompet" v={rupiah(fin.balance)} />
              <Kv k="Kuota quest aktif" v={target.activeQuota} />
            </Card>
            {PACKAGES.findIndex((p) => p.id === target.id) < curIdx && fin.activeCount > Math.min(target.activeQuota, kybLimit) ? (
              <Banner tone="warning" style={styles.mb12}>
                Quest aktif kamu melebihi kuota baru. Quest berjalan tetap lanjut, tapi kamu tidak bisa memasang quest baru sampai di bawah kuota.
              </Banner>
            ) : null}
            {!enough ? (
              <Banner tone="danger" style={styles.mb12}>
                Saldo tidak cukup. Top up minimal {rupiah(target.price - fin.balance)} dulu.
              </Banner>
            ) : null}
            {enough ? <Button block title="Konfirmasi" disabled={busy} onPress={confirm} /> : <Button block title="Top Up Saldo" onPress={() => router.push('/b/topup')} />}
            <Button block variant="ghost" title="Batal" style={styles.mt8} onPress={() => setTarget(null)} />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16, paddingTop: 8 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mb12: { marginBottom: 12 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  right: { alignItems: 'flex-end' },
});
