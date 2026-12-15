/** Port of src/screens/player/Dompet.jsx — balance, withdraw / target shortcuts, history and pending rewards. */
import { router } from 'expo-router';
import { ArrowUpRight, ChevronRight, Clock, ShieldAlert, TrendingUp, Trophy } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Chip, Chips, Empty, Grid, Grow, Hero, Ic, ListIc, ListItem, MenuGroup, ProgressBar, Row, Screen, SegTabs, Stat, StatusBadge, Txt } from '@/components/ui';
import { TxRow } from '@/components/wallet/TxRow';
import { RULES } from '@xon/shared/mock';
import { useMe, usePlayerFinance, useStore } from '@/store/AppStore';
import { labelSisaJam, rupiah, rupiahSingkat } from '@xon/shared/format';

const FILTERS = [
  ['semua', 'Semua'],
  ['in', 'Reward masuk'],
  ['out', 'Penarikan'],
] as const;

export default function Dompet() {
  const { state } = useStore();
  const { player } = useMe();
  const fin = usePlayerFinance();
  const [tab, setTab] = useState<'riwayat' | 'pending'>('riwayat');
  const [filter, setFilter] = useState<string>('semua');
  const done = state.participations.filter((p) => p.playerId === player.id && p.status === 'selesai').length;
  const tx = fin.tx.filter((x) => filter === 'semua' || x.type === filter);
  const kycOk = player.kyc?.status === 'lolos';
  const t = fin.target;

  return (
    <Screen bottom="nav" pad>
      <View style={styles.title}>
        <Txt v="h1">Dompet</Txt>
      </View>

      <Hero>
        <Txt v="small" w={700} color="ink2">
          Saldo tersedia
        </Txt>
        <Txt size={30} w={800} ls={-0.02} style={styles.mt4}>
          {rupiah(fin.balance)}
        </Txt>
        <Row gap={8} style={styles.mt16}>
          <Button size="sm" icon={ArrowUpRight} title="Tarik ke e-wallet/bank" style={styles.grow} onPress={() => router.push(kycOk ? '/p/tarik' : '/p/kyc')} />
          <Button size="sm" variant="ghost" title="🎯 Target" onPress={() => router.push('/p/target')} />
        </Row>
        <Txt v="xs" color="ink2" style={styles.mt12}>
          Minimum tarik {rupiah(RULES.minWithdraw)} · batas harian {rupiahSingkat(RULES.dailyWithdrawLimit)}
        </Txt>
      </Hero>

      {!kycOk ? (
        <Card row outline="primary" onPress={() => router.push('/p/kyc')} style={styles.mt12}>
          <Ic icon={ShieldAlert} size={20} color="primary" />
          <Txt v="small" style={styles.grow}>
            <Txt w={700}>Tarik dana butuh verifikasi identitas.</Txt> Rekening/e-wallet harus atas nama yang sama dengan KTP.
          </Txt>
          <Ic icon={ChevronRight} size={18} color="muted" />
        </Card>
      ) : null}

      <Grid cols={3} style={styles.mt12}>
        <Stat icon={TrendingUp} iconBg="success50" iconColor="success" vSize={15} v={rupiahSingkat(fin.totalIn)} k="Total reward" />
        <Stat icon={Clock} iconBg="warning50" iconColor="warning" vSize={15} v={rupiahSingkat(fin.pending)} k="Pending" />
        <Stat icon={Trophy} iconBg="primary50" iconColor="primary" vSize={15} v={done} k="Quest selesai" />
      </Grid>

      {t ? (
        <Card onPress={() => router.push('/p/target')} style={styles.mt12}>
          <Row>
            <Txt size={26}>{t.emoji}</Txt>
            <Grow>
              <Row between>
                <Txt v="small" w={700}>
                  {t.name}
                </Txt>
                <Txt v="xs" w={700} color="primary">
                  {Math.min(100, Math.round((fin.targetSaved / t.amount) * 100))}%
                </Txt>
              </Row>
              <View style={styles.mt8}>
                <ProgressBar value={fin.targetSaved} max={t.amount} thin />
              </View>
            </Grow>
            <Ic icon={ChevronRight} size={18} color="muted" />
          </Row>
        </Card>
      ) : null}

      <SegTabs
        style={styles.tabs}
        value={tab}
        onChange={setTab}
        items={[
          { key: 'riwayat', label: 'Riwayat' },
          { key: 'pending', label: 'Status Pending', count: fin.pendingList.length > 0 ? fin.pendingList.length : undefined },
        ]}
      />

      {tab === 'riwayat' ? (
        <>
          <Chips>
            {FILTERS.map(([id, l]) => (
              <Chip key={id} active={filter === id} onPress={() => setFilter(id)}>
                {l}
              </Chip>
            ))}
          </Chips>
          <MenuGroup>{tx.length === 0 ? <Empty emoji="🧾" title="Belum ada transaksi" /> : tx.map((x) => <TxRow key={x.id} tx={x} />)}</MenuGroup>
        </>
      ) : fin.pendingList.length === 0 ? (
        <Empty emoji="✨" title="Tidak ada reward pending" />
      ) : (
        <MenuGroup>
          {fin.pendingList.map(({ p, q }) =>
            q ? (
              <ListItem key={p.id} onPress={() => router.push({ pathname: '/p/kerja/[pid]', params: { pid: p.id } })}>
                <ListIc icon={Clock} iconSize={18} bg="warning50" color="warning" />
                <Grow>
                  <Txt v="small" w={700} numberOfLines={1}>
                    {q.title}
                  </Txt>
                  <Txt v="xs" color="muted" strut>
                    {p.status === 'ditinjau' ? `Auto-lolos ${labelSisaJam(p.autoApproveAt!)}` : p.status === 'berjalan' ? 'Belum kirim bukti' : p.status === 'sengketa' ? 'Menunggu keputusan admin' : 'Perlu kirim ulang'}
                  </Txt>
                </Grow>
                <View style={styles.right}>
                  <Txt v="small" w={700}>
                    {rupiah(q.reward)}
                  </Txt>
                  <StatusBadge status={p.status} />
                </View>
              </ListItem>
            ) : null,
          )}
        </MenuGroup>
      )}
      <Txt v="xs" color="muted" center style={styles.mt16}>
        💳 Dana reward dikelola mitra pembayaran berlisensi. Semua mutasi tercatat.
      </Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { paddingVertical: 14 },
  grow: { flex: 1 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mb12: { marginBottom: 12 },
  tabs: { marginTop: 20, marginBottom: 12 },
  right: { alignItems: 'flex-end', gap: 4 },
});
