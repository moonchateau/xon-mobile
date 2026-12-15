/** Port of src/screens/brand/Dompet.jsx — brand balance, escrow summary, ledger and rewards paid to players. */
import { router } from 'expo-router';
import { FileText, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar, Banner, Button, Empty, Grid, Grow, Hero, IconButton, InfoTile, ListItem, MenuGroup, Row, Screen, SegTabs, Txt } from '@/components/ui';
import { TxRow } from '@/components/wallet/TxRow';
import { useBrandFinance, useBrandSubmissions, useQuestHelpers, useStore } from '@/store/AppStore';
import { rupiah, rupiahSingkat, tanggal } from '@xon/shared/format';

const TYPE_LABEL: Record<string, string> = { topup: 'Top up', escrow: 'Escrow terkunci', fee: 'Biaya layanan', refund: 'Pengembalian escrow', paket: 'Paket' };

export default function BrandDompet() {
  const { state, showToast } = useStore();
  const fin = useBrandFinance();
  const subs = useBrandSubmissions();
  const { playerOf } = useQuestHelpers();
  const [tab, setTab] = useState<'mutasi' | 'bayar'>('mutasi');
  const payouts = subs
    .filter((p) => p.status === 'selesai')
    .map((p) => ({ p, quest: state.quests.find((q) => q.id === p.questId), player: playerOf(p.playerId) }))
    .filter((x) => x.quest && x.player)
    .sort((a, b) => new Date(b.p.paidAt!).getTime() - new Date(a.p.paidAt!).getTime());

  return (
    <Screen bottom="nav" pad>
      <Row between style={styles.title}>
        <Txt v="h1">Dompet Brand</Txt>
        <IconButton solid icon={FileText} size={19} label="Unduh laporan" onPress={() => showToast('Laporan keuangan PDF diunduh (simulasi)', 'info')} />
      </Row>

      <Hero>
        <Txt v="small" w={700} color="ink2">
          Saldo tersedia
        </Txt>
        <Txt size={30} w={800} ls={-0.02} style={styles.mt4}>
          {rupiah(fin.balance)}
        </Txt>
        <Button size="sm" icon={Plus} title="Top Up (Transfer / VA / E-wallet)" style={styles.mt16} onPress={() => router.push('/b/topup')} />
      </Hero>

      <Grid cols={2} style={styles.mt12}>
        <InfoTile k="🔒 Escrow terkunci" v={rupiahSingkat(fin.held)} sub="Untuk slot quest yang tayang" />
        <InfoTile k="✅ Reward dibayarkan" v={rupiahSingkat(fin.paidOut)} sub={`${payouts.length} pembayaran otomatis`} />
      </Grid>
      <Banner tone="teal" style={styles.mt12}>
        <Txt>🏦</Txt>
        <Txt style={styles.grow}>Dana dikelola mitra pembayaran berlisensi. Escrow dikunci per quest; reward otomatis dibayar saat bukti disetujui. Semua mutasi tercatat di ledger.</Txt>
      </Banner>

      <SegTabs
        style={styles.tabs}
        value={tab}
        onChange={setTab}
        items={[
          { key: 'mutasi', label: 'Mutasi Saldo' },
          { key: 'bayar', label: 'Reward ke Player' },
        ]}
      />

      {tab === 'mutasi' ? (
        fin.tx.length === 0 ? (
          <Empty emoji="🧾" title="Belum ada mutasi" text="Top up saldo untuk mulai mendanai quest." />
        ) : (
          <MenuGroup>
            {fin.tx.map((t) => (
              <TxRow key={t.id} tx={{ ...t, type: t.amount > 0 ? 'in' : 'out', sub: TYPE_LABEL[t.type] }} />
            ))}
          </MenuGroup>
        )
      ) : payouts.length === 0 ? (
        <Empty emoji="💸" title="Belum ada pembayaran" />
      ) : (
        <MenuGroup>
          {payouts.map(({ p, quest, player }) => (
            <ListItem key={p.id} onPress={() => router.push({ pathname: '/b/tinjau/[pid]', params: { pid: p.id } })}>
              <Avatar name={player.name} color={player.color} size={40} />
              <Grow>
                <Txt v="small" w={700}>
                  {player.name}
                </Txt>
                <Txt v="xs" color="muted" numberOfLines={1}>
                  {quest!.title} · {tanggal(p.paidAt!)}
                  {p.autoApproved ? ' · otomatis' : ''}
                </Txt>
              </Grow>
              <View style={styles.noShrink}>
                <Txt v="small" w={700}>
                  {rupiah(quest!.reward)}
                </Txt>
              </View>
            </ListItem>
          ))}
        </MenuGroup>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { paddingVertical: 14 },
  grow: { flex: 1 },
  noShrink: { flexShrink: 0 },
  mt4: { marginTop: 4 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  tabs: { marginTop: 20, marginBottom: 12 },
});
