/**
 * Dev-only data inspector (phase 2). Shows the ported store working on the
 * device: live selector output, the README demo flow run through XonApi, and
 * persistence (kill the app and reopen — the numbers stay). Opened from the
 * hidden dev menu (/dev).
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, ButtonRow } from '@/components/ui/Button';
import { Txt } from '@/components/ui/Txt';
import { levelOf, TEMPLATES, XP_BY_DIFFICULTY } from '@xon/shared/mock';
import { useAdminStats, useBrandFinance, useMe, usePlayerFinance, useQuestHelpers, useStore, useUnread } from '@/store/AppStore';
import { colors, radius } from '@/theme/tokens';
import { hariIni, rupiah, ribuan } from '@xon/shared/format';

function Row({ k, v }: { k: string; v: string | number }) {
  return (
    <View style={styles.kv}>
      <Txt size={13} w={600} color="muted">
        {k}
      </Txt>
      <Txt size={13} w={700} style={styles.kvValue}>
        {String(v)}
      </Txt>
    </View>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Txt v="h3" style={styles.cardTitle}>
        {title}
      </Txt>
      {children}
    </View>
  );
}

export default function DataInspector() {
  const insets = useSafeAreaInsets();
  const { state, api, attempt, demo, showToast } = useStore();
  const { player, brand } = useMe();
  const pf = usePlayerFinance();
  const bf = useBrandFinance();
  const admin = useAdminStats();
  const { canTake, quest } = useQuestHelpers();
  const unreadP = useUnread('player');
  const unreadB = useUnread('brand');
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const lvl = levelOf(player.xp);
  const q17 = quest('q17');
  const take = q17 ? canTake(q17) : null;

  /** README demo flow, steps 1–5, through the API exactly as the screens will call it. */
  const runDemoFlow = async () => {
    setBusy(true);
    const out: string[] = [];
    const xpBefore = player.xp;
    const balBefore = pf.balance;
    try {
      // Template-only fields (its own id, emoji, name) aren't part of a quest.
      const { id: templateId, emoji: _emoji, name: _name, ...t } = TEMPLATES[0];
      // 000000 also works on a development server
      await api.loginBrand({ email: 'ops@kopisenja.id', password: 'rahasia123', code: '000000' });
      const { questId } = await api.saveQuest({
        quest: {
          ...t,
          template: templateId,
          brandId: 'b1',
          status: 'aktif',
          funded: false,
          baseFilled: 0,
          createdAt: new Date().toISOString(),
          mapPos: { x: 50, y: 40 },
          distanceKm: 1.6,
          location: 'Kopi Senja Pulomas',
          radius: 150,
          minLevel: 'bronze',
          startDate: hariIni(0),
          endDate: hariIni(14),
          xp: XP_BY_DIFFICULTY[t.difficulty],
        },
      });
      out.push(`1. Brand membuat quest ${questId} (escrow ${rupiah(t.slots * t.reward)})`);
      const { devCode = '000000' } = await api.requestOtp({ phone: '081234567890' });
      await api.loginPlayer({ phone: '081234567890', code: devCode });
      const { pid } = await api.takeQuest({ questId, playerId: 'w1' });
      out.push(`2. Dimas mengambil quest → ${pid}`);
      for (let i = 0; i < t.objectives.length; i++) await api.toggleObjective({ pid, index: i });
      const res = await api.submitProof({
        pid,
        proof: { photos: [{ name: 'foto-1.jpg', ts: new Date().toISOString(), gps: '-6.1944, 106.8890' }], video: null, text: '', link: 'maps.app.goo.gl/x', gps: { ok: true, distM: 38 }, ts: new Date().toISOString() },
      });
      out.push(`3. Bukti terkirim, AI ${res.ai.score}/100`);
      await api.approveWork({ pid, rating: 5, comment: 'Ulasannya bagus!' });
      out.push('4. Kopi Senja menyetujui (★5)');
      await api.rateBrand({ pid, rating: 5, comment: '' });
      out.push('5. Dimas memberi rating ke brand');
      showToast('Alur demo selesai');
    } catch (e) {
      out.push('✗ ' + String(e));
    }
    setBusy(false);
    setLog([...out, `Sebelumnya: XP ${ribuan(xpBefore)} · saldo ${rupiah(balBefore)}`]);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, paddingHorizontal: 16, gap: 12 }}>
      <View style={styles.head}>
        <Txt v="topbar" style={styles.grow}>
          Data (fase 2)
        </Txt>
        <Button title="Kit" size="sm" variant="ghost" onPress={() => router.push('/dev/kit')} />
        <Button title="Tema" size="sm" variant="ghost" onPress={() => router.push('/dev/tema')} />
      </View>

      <Card title="Sesi">
        <Row k="Login" v={state.auth.loggedIn ? `ya · ${state.auth.role}` : 'tidak'} />
        <Row k="Player aktif" v={`${player.name} (${state.auth.playerId})`} />
        <Row k="Brand aktif" v={`${brand.name} (${state.auth.brandId})`} />
      </Card>

      <Card title={`Player · ${player.name}`}>
        <Row k="XP / level" v={`${ribuan(player.xp)} · ${lvl.emoji} ${lvl.name}`} />
        <Row k="Streak" v={`${player.streak?.days ?? 0} hari · ${player.streak?.total ?? 0} sempurna${player.streak?.bonus ? ' · bonus +2' : ''}`} />
        <Row k="Saldo" v={rupiah(pf.balance)} />
        <Row k="Tertunda" v={`${rupiah(pf.pending)} (${pf.pendingList.length} quest)`} />
        <Row k="Bulan ini" v={rupiah(pf.thisMonth)} />
        <Row k="Notif belum dibaca" v={unreadP} />
        <Row k="Bisa ambil q17?" v={take ? (take.ok ? 'ya' : take.label) : '-'} />
      </Card>

      <Card title={`Brand · ${brand.name}`}>
        <Row k="Saldo" v={rupiah(bf.balance)} />
        <Row k="Escrow tertahan" v={rupiah(bf.held)} />
        <Row k="Dibayarkan" v={rupiah(bf.paidOut)} />
        <Row k="Quest aktif / kuota" v={`${bf.activeCount} / ${bf.quota === Infinity ? '∞' : bf.quota}`} />
        <Row k="Notif belum dibaca" v={unreadB} />
      </Card>

      <Card title="Antrean admin (disimulasikan)">
        <Row k="KYB / KYC / quest" v={`${admin.kybQueue.length} / ${admin.kycQueue.length} / ${admin.questQueue.length}`} />
        <Row k="Sengketa terbuka" v={admin.openDisputes.length} />
        <Row k="Laporan / flag fraud" v={`${admin.openReports.length} / ${admin.openFlags.length}`} />
      </Card>

      <Card title="Total data">
        <Row k="Quest / partisipasi" v={`${state.quests.length} / ${state.participations.length}`} />
        <Row k="Notifikasi / transaksi brand" v={`${state.notifs.length} / ${state.brandTx.length}`} />
      </Card>

      <Button title={busy ? 'Menjalankan…' : 'Jalankan alur demo'} block disabled={busy} onPress={runDemoFlow} />
      <ButtonRow>
        <Button title="Auto-approve 48 jam" variant="softTeal" size="sm" onPress={async () => (await attempt(demo.runAutoApprove())) && showToast('Auto-approve dijalankan', 'info')} />
        <Button title="Reset data" variant="dangerSoft" size="sm" onPress={async () => (await attempt(demo.reset())) && (setLog([]), showToast('Data demo sudah direset'))} />
      </ButtonRow>

      {log.length ? (
        <Card title="Log">
          {log.map((l, i) => (
            <Txt key={i} v="small" color="ink2" style={styles.logLine}>
              {l}
            </Txt>
          ))}
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  grow: { flex: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 16 },
  cardTitle: { marginBottom: 6 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
  kvValue: { textAlign: 'right', flexShrink: 1 },
  logLine: { marginTop: 4, lineHeight: 18 },
});
