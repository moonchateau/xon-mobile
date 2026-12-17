/** Port of src/screens/brand/TopUp.jsx — choose an amount and method, simulated payment, then top up the wallet. */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PaymentSheet, type TopUpMethod } from '@/components/brand/wallet/PaymentSheet';
import { Button, Card, CtaBar, Field, Grid, Grow, Input, Pressy, Radio, Row, Screen, SelectTile, Stack, TopBar, Txt } from '@/components/ui';
import { showSuccess } from '@/navigation/routes';
import { useBrandFinance, useMe, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { angka, ribuan, rupiah, rupiahSingkat } from '@xon/shared/format';

const METHODS: TopUpMethod[] = [
  { id: 'va-bca', label: 'Virtual Account BCA', em: '🏦', group: 'Transfer / Virtual Account' },
  { id: 'va-mandiri', label: 'Virtual Account Mandiri', em: '🏦', group: 'Transfer / Virtual Account' },
  { id: 'va-bri', label: 'Virtual Account BRI', em: '🏦', group: 'Transfer / Virtual Account' },
  { id: 'qris', label: 'QRIS', em: '📱', group: 'E-wallet & QRIS' },
  { id: 'gopay', label: 'GoPay', em: '💚', group: 'E-wallet & QRIS' },
  { id: 'ovo', label: 'OVO', em: '💜', group: 'E-wallet & QRIS' },
];

export default function TopUp() {
  const { api, attempt, showToast } = useStore();
  const { brandId } = useMe();
  const { balance } = useBrandFinance();
  const [amount, setAmount] = useState(2500000);
  const [method, setMethod] = useState('va-bca');
  const [pay, setPay] = useState(false);
  const [busy, setBusy] = useState(false);
  const m = METHODS.find((x) => x.id === method)!;

  const done = async () => {
    if (busy) return;
    setBusy(true);
    if (!(await attempt(api.topup({ brandId, amount, method: m.label })))) return setBusy(false);
    showSuccess({
      emoji: '💰',
      title: 'Top up berhasil!',
      text: `Saldo ${rupiah(amount)} siap dipakai untuk mendanai escrow quest.`,
      primary: { label: 'Buat Quest Sekarang', to: '/b/buat' },
      secondary: { label: 'Ke Dompet', to: '/b/dompet' },
    });
  };

  return (
    <Screen
      bottom="cta"
      topBar={<TopBar title="Top Up Saldo" />}
      footer={
        <CtaBar>
          <Button title={`Top Up ${rupiah(amount)}`} style={styles.grow} disabled={amount < 100000} onPress={() => setPay(true)} />
        </CtaBar>
      }>
      <View style={styles.pad}>
        <Card row style={styles.between}>
          <Txt v="small" w={700} color="muted">
            Saldo saat ini
          </Txt>
          <Txt w={700}>{rupiah(balance)}</Txt>
        </Card>

        <Field label="Nominal top up" hint="Minimal top up Rp100.000" style={styles.mt20}>
          <Input prefix="Rp" keyboardType="number-pad" style={styles.amountBox} inputStyle={styles.amountText} value={amount ? ribuan(amount) : ''} onChangeText={(v) => setAmount(angka(v))} />
        </Field>
        <Grid cols={2} gap={8}>
          {[1000000, 2500000, 5000000, 10000000].map((v) => (
            <SelectTile key={v} active={amount === v} onPress={() => setAmount(v)}>
              <Txt w={800} center style={styles.grow}>
                {rupiahSingkat(v)}
              </Txt>
            </SelectTile>
          ))}
        </Grid>

        {['Transfer / Virtual Account', 'E-wallet & QRIS'].map((g) => (
          <View key={g}>
            <Txt v="small" w={700} style={styles.group}>
              {g}
            </Txt>
            <Stack gap={8}>
              {METHODS.filter((x) => x.group === g).map((x) => {
                const on = method === x.id;
                return (
                  <Pressy key={x.id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setMethod(x.id)} pressedScale={0.985} style={[styles.card, on && styles.cardOn]}>
                    <Row gap={14}>
                      <Txt size={22}>{x.em}</Txt>
                      <Grow>
                        <Txt v="small" w={700}>
                          {x.label}
                        </Txt>
                      </Grow>
                      <Radio on={on} />
                    </Row>
                  </Pressy>
                );
              })}
            </Stack>
          </View>
        ))}
      </View>

      <PaymentSheet open={pay} onClose={() => setPay(false)} method={m} amount={amount} busy={busy} onPaid={done} onCopy={() => showToast('Nomor VA disalin', 'info')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16 },
  grow: { flex: 1 },
  between: { justifyContent: 'space-between', alignItems: 'center' },
  mt20: { marginTop: 20 },
  group: { marginTop: 24, marginBottom: 8 },
  amountBox: { height: 60 },
  amountText: { fontSize: 22, fontWeight: '800' },
  card: { padding: 14, borderRadius: 16, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.surface },
  cardOn: { borderColor: colors.primary, backgroundColor: colors.primary50 },
});
