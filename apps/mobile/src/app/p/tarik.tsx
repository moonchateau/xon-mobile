/** Port of src/screens/player/TarikSaldo.jsx — withdraw to a KYC-matched e-wallet/bank. */
import { router } from 'expo-router';
import { Check, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Chip, Chips, CtaBar, Divider, Empty, Field, Grow, Ic, Input, Kv, Pressy, Radio, Row, Screen, Sheet, Stack, TopBar, Txt } from '@/components/ui';
import { RULES } from '@xon/shared/mock';
import { showSuccess } from '@/navigation/routes';
import { useMe, usePlayerFinance, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { angka, ribuan, rupiah } from '@xon/shared/format';

export default function TarikSaldo() {
  const { api, attempt, showToast } = useStore();
  const { player, playerId } = useMe();
  const { balance, withdrawnToday } = usePlayerFinance();
  const wallets = player.wallets || [];
  const remainingToday = Math.max(0, RULES.dailyWithdrawLimit - withdrawnToday);
  const maxAmount = Math.min(balance, remainingToday);
  const [amount, setAmount] = useState(Math.min(maxAmount, 500000));
  const [method, setMethod] = useState(wallets[0]?.id);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const m = wallets.find((x) => x.id === method);

  if (player.kyc?.status !== 'lolos')
    return (
      <Screen topBar={<TopBar title="Tarik Saldo" />}>
        <Empty
          emoji="🪪"
          title="Verifikasi identitas dulu"
          text="Penarikan hanya untuk akun yang lolos KYC, ke rekening/e-wallet atas nama yang sama dengan KTP."
          action={<Button title="Verifikasi Sekarang" onPress={() => router.push('/p/kyc')} />}
        />
      </Screen>
    );

  const error =
    amount < RULES.minWithdraw ? `Minimal penarikan ${rupiah(RULES.minWithdraw)}` : amount > balance ? 'Jumlah melebihi saldo' : amount > remainingToday ? `Melebihi sisa batas harian (${rupiah(remainingToday)})` : '';

  const submit = async () => {
    if (!m || busy) return;
    setBusy(true);
    const done = await attempt(api.withdraw({ playerId, amount, bank: `${m.label} ${m.sub}` }));
    if (!done) return setBusy(false);
    showSuccess({
      emoji: '💸',
      title: 'Penarikan diproses!',
      text: `${rupiah(amount)} dikirim ke ${m.label} ${m.sub} a.n. ${m.name}. Biasanya masuk dalam hitungan menit.`,
      primary: { label: 'Kembali ke Dompet', to: '/p/dompet' },
    });
  };

  return (
    <Screen
      bottom="cta"
      topBar={<TopBar title="Tarik Saldo" />}
      footer={
        <CtaBar>
          <Button title={`Tarik ${rupiah(amount)}`} style={styles.grow} disabled={!!error || !m} onPress={() => setConfirm(true)} />
        </CtaBar>
      }>
      <View style={styles.pad}>
        <Card>
          <Kv k="Saldo tersedia" v={rupiah(balance)} />
          <Kv k="Sisa batas tarik hari ini" v={rupiah(remainingToday)} color="teal" />
        </Card>

        <Field label="Jumlah penarikan" hint={error || 'Gratis biaya admin'} style={styles.mt20}>
          <Input
            prefix="Rp"
            error={!!error}
            keyboardType="number-pad"
            style={styles.amountBox}
            inputStyle={styles.amountText}
            value={amount ? ribuan(amount) : ''}
            onChangeText={(v) => setAmount(angka(v))}
          />
        </Field>
        <Chips style={styles.chips}>
          {[100000, 250000, 500000].map((v) => (
            <Chip key={v} active={amount === v} onPress={() => setAmount(v)}>
              {rupiah(v)}
            </Chip>
          ))}
          <Chip active={amount === maxAmount} onPress={() => setAmount(maxAmount)}>
            Maksimal
          </Chip>
        </Chips>

        <Txt v="small" w={700} style={styles.tarikKe}>
          Tarik ke
        </Txt>
        <Stack gap={12}>
          {wallets.map((x) => {
            const on = method === x.id;
            return (
              <Pressy key={x.id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setMethod(x.id)} pressedScale={0.985} style={[styles.card, on && styles.cardOn]}>
                <Txt size={24}>{x.em}</Txt>
                <Grow>
                  <Txt w={700}>
                    {x.label}{' '}
                    <Txt size={12.5} color="muted">
                      {x.sub}
                    </Txt>
                  </Txt>
                  <Row gap={4}>
                    <Ic icon={Check} size={12} strokeWidth={3} color="success" />
                    <Txt v="xs" color="success" style={styles.shrink}>
                      a.n. {x.name} · sesuai KTP
                    </Txt>
                  </Row>
                </Grow>
                <Radio on={on} />
              </Pressy>
            );
          })}
          <Button block variant="soft" icon={Plus} iconSize={17} title="Tambah rekening / e-wallet" onPress={() => showToast('Tambah rekening: nama pemilik akan dicek harus sama dengan KTP', 'info')} />
        </Stack>
      </View>

      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Konfirmasi penarikan">
        {m ? (
          <Card flat style={styles.mt12}>
            <Kv k="Jumlah" v={rupiah(amount)} />
            <Kv k="Biaya admin" v="Gratis" />
            <Kv k="Tujuan" v={`${m.label} ${m.sub}`} />
            <Kv k="Atas nama" v={m.name} />
            <Divider style={styles.divider} />
            <Row between>
              <Txt w={700}>Diterima</Txt>
              <Txt v="h3" color="success">
                {rupiah(amount)}
              </Txt>
            </Row>
          </Card>
        ) : null}
        <Button block title="Konfirmasi & Tarik" disabled={busy} onPress={submit} style={styles.mt16} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16 },
  grow: { flex: 1 },
  shrink: { flexShrink: 1 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mt20: { marginTop: 20 },
  amountBox: { height: 60 },
  amountText: { fontSize: 22, fontWeight: '800' },
  chips: { marginTop: -4 },
  tarikKe: { marginTop: 24, marginBottom: 8 },
  divider: { marginVertical: 8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 16, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.surface },
  cardOn: { borderColor: colors.primary, backgroundColor: colors.primary50 },
});
