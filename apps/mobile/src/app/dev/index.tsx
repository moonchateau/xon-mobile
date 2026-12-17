/**
 * Hidden dev menu — replaces the mockup's desktop "Panel Demo" and stands in
 * for the Admin XON web app (out of scope here): switch role, restart, reset
 * data, go back to the demo accounts, and make the admin decisions the
 * Player/Brand flows wait on (KYB, KYC, first quest, reports, disputes, fraud).
 *
 * Open it by holding two fingers on the screen for ~1s, long-pressing the XON
 * logo, or (web) visiting /dev.
 */
import { router, type Href } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  Badge,
  Banner,
  Button,
  Card,
  Chip,
  Chips,
  Divided,
  Field,
  IconButton,
  Input,
  Kv,
  ListItem,
  MenuGroup,
  Screen,
  SectionHead,
  SegTabs,
  Sheet,
  StatusBadge,
  Toggle,
  Txt,
} from '@/components/ui';
import { DataSourceCard } from '@/components/dev/DataSourceCard';
import { DEMO_BRAND, DEMO_PLAYER } from '@xon/shared/mock';
import { HOME_OF, resetTo, type AppRole } from '@/navigation/routes';
import { setDeviceMode, useDeviceMode } from '@/services/deviceMode';
import { useAdminView, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { tanggal } from '@xon/shared/format';

/** Rejection reasons, from the mockup's admin screens (KybDetail.jsx, KycDetail.jsx). */
const KYB_REASONS = ['Dokumen tidak lengkap', 'Dokumen tidak terbaca', 'Kepemilikan merek tidak terbukti', 'Surat kuasa tidak ada', 'Dicurigai akun tiruan'];
const KYC_REASONS = ['Usia di bawah 18 tahun', 'Liveness tidak lolos', 'Data KTP tidak sesuai', 'Dugaan akun ganda'];

/** A decision that needs a note (and maybe a reason) before it's sent. */
type Pending = {
  title: string;
  subtitle?: string;
  reasons?: string[];
  /** Rejections and takedowns need a reason or a note. */
  required?: boolean;
  placeholder?: string;
  /** KYB rejection can also block the brand. */
  blockOption?: boolean;
  confirm: string;
  danger?: boolean;
  run: (note: string, block: boolean) => void;
};

export default function DevMenu() {
  const { state, api, attempt, admin, demo, source, showToast } = useStore();
  const { all, stats: st, error, reload } = useAdminView();
  const [pending, setPending] = useState<Pending | null>(null);

  const { auth } = state;
  const role = auth.loggedIn && (auth.role === 'player' || auth.role === 'brand') ? auth.role : null;
  const player = state.players[auth.playerId];
  const brand = state.brands[auth.brandId];
  const usingDemo = auth.playerId === DEMO_PLAYER && auth.brandId === DEMO_BRAND;
  const quest = (id: string) => all.quests.find((q) => q.id === id);
  const queueCount = st.kybQueue.length + st.kycQueue.length + st.questQueue.length + st.reportedQuests.length + st.openDisputes.length + st.openFlags.length + st.appeals.length;

  const close = () => (router.canGoBack() ? router.back() : resetTo(role ? HOME_OF[role] : '/'));
  const isMock = source.kind === 'mock';
  const switchTo = async (r: AppRole) => {
    if (await attempt(demo.switchRole({ role: r }))) resetTo(HOME_OF[r]);
  };
  /** Wait for an admin decision, then say so. */
  const settle = async (job: Promise<void>, done: string) => {
    if (!(await attempt(job))) return;
    showToast(done);
    await reload();
  };

  return (
    <Screen
      bottom={32}
      topBar={
        <View style={styles.top}>
          <Txt v="topbar" style={styles.grow}>
            Menu Dev
          </Txt>
          <IconButton icon={X} size={21} label="Tutup" onPress={close} />
        </View>
      }>
      <View style={styles.pad}>
        <Banner tone="info">
          {`Pengganti Panel Demo di mockup. Buka dengan menahan dua jari ±1 detik di layar mana pun, atau tekan lama logo XON. ${isMock ? 'Semua data hanya simulasi dan tersimpan di HP ini.' : 'Data berasal dari server.'}`}
        </Banner>

        {/* ---------- Mock data or the server ---------- */}
        <SectionHead title="Sumber data" />
        <DataSourceCard key={source.kind} />

        {/* ---------- Session ---------- */}
        <SectionHead title="Sesi" />
        <Card>
          <SegTabs<AppRole | 'none'>
            items={[
              { key: 'player', label: '🎮 Player' },
              { key: 'brand', label: '🏢 Brand' },
            ]}
            value={role ?? 'none'}
            onChange={(k) => k !== 'none' && switchTo(k)}
          />
          <View style={styles.mt12}>
            <Kv k="Status" v={role ? `Masuk sebagai ${role === 'player' ? 'player' : 'brand'}` : 'Belum masuk'} />
            <Kv k="Akun player" v={`${player?.name ?? '-'} (${auth.playerId})`} />
            <Kv k="Akun brand" v={`${brand?.name ?? '-'} (${auth.brandId})`} />
            {brand?.kyb ? <Kv k="KYB brand" v={<StatusBadge status={brand.kyb.status} />} /> : null}
            {player?.kyc ? <Kv k="KYC player" v={<StatusBadge status={player.kyc.status} />} /> : null}
          </View>
          <View style={styles.actions}>
            <Button
              size="sm"
              variant="ghost"
              title="⟲ Ke awal"
              onPress={() => {
                demo.restart();
                resetTo('/');
              }}
            />
            {!usingDemo ? (
              <Button
                size="sm"
                variant="softTeal"
                title="Akun demo"
                onPress={async () => {
                  if (!(await attempt(demo.useDemoAccounts()))) return;
                  if (role) resetTo(HOME_OF[role]);
                  showToast('Kembali ke akun demo', 'info');
                }}
              />
            ) : null}
            {isMock ? (
              <Button
                size="sm"
                variant="dangerSoft"
                title="Reset data"
                onPress={() => {
                  demo.reset();
                  if (role) resetTo(HOME_OF[role]);
                  showToast('Data demo sudah direset');
                }}
              />
            ) : null}
            {role ? (
              <Button
                size="sm"
                variant="ghost"
                title="Keluar"
                onPress={() => {
                  api.logout();
                  resetTo('/peran');
                }}
              />
            ) : null}
          </View>
        </Card>

        {/* ---------- Admin XON simulator ---------- */}
        <SectionHead title="Simulasi Admin XON" right={queueCount ? <Badge tone="warning">{`${queueCount} menunggu`}</Badge> : null} />
        <Txt v="small" color="muted" lh={1.5} style={styles.mb12}>
          Keputusan ini nanti dibuat tim XON di web Admin. Di sini kamu bisa memicunya untuk menguji alur player & brand.
        </Txt>

        {error ? (
          <Banner tone="danger" style={styles.mb12}>
            {error}
          </Banner>
        ) : null}

        <Queue title="Verifikasi usaha (KYB)" empty="Tidak ada pengajuan KYB.">
          {st.kybQueue.map((b) => (
            <Item
              key={b.id}
              title={b.name}
              sub={`${b.industry}${b.kyb?.submittedAt ? ' · ' + tanggal(b.kyb.submittedAt) : ''}`}
              approve={() => {
                settle(admin.kybDecision({ brandId: b.id, approve: true, note: 'Dokumen lengkap & valid.' }), `${b.name} kini Brand Terverifikasi`);
              }}
              reject={() =>
                setPending({
                  title: `Tolak KYB ${b.name}`,
                  reasons: KYB_REASONS,
                  required: true,
                  placeholder: 'Tambahkan catatan untuk brand…',
                  blockOption: true,
                  confirm: 'Tolak pengajuan',
                  danger: true,
                  run: (note, block) => {
                    settle(admin.kybDecision({ brandId: b.id, approve: false, note, block }), block ? `${b.name} ditolak & diblokir` : `Pengajuan ${b.name} ditolak`);
                  },
                })
              }
            />
          ))}
        </Queue>

        <Queue title="Verifikasi identitas player (KYC)" empty="Tidak ada pengajuan KYC.">
          {st.kycQueue.map((p) => (
            <Item
              key={p.id}
              title={p.name}
              sub={`${p.phone}${p.kyc?.liveness != null ? ` · liveness ${p.kyc.liveness}%` : ''}`}
              approve={() => {
                settle(admin.kycDecision({ playerId: p.id, approve: true, note: 'Data identitas diverifikasi manual.' }), `KYC ${p.name} disetujui`);
              }}
              reject={() =>
                setPending({
                  title: `Tolak KYC ${p.name}`,
                  reasons: KYC_REASONS,
                  required: true,
                  placeholder: 'Catatan untuk player…',
                  confirm: 'Tolak KYC',
                  danger: true,
                  run: (note) => {
                    settle(admin.kycDecision({ playerId: p.id, approve: false, note }), `KYC ${p.name} ditolak`);
                  },
                })
              }
            />
          ))}
        </Queue>

        <Queue title="Quest pertama brand" empty="Tidak ada quest yang menunggu tinjauan.">
          {st.questQueue.map((q) => (
            <Item
              key={q.id}
              title={q.title}
              sub={all.brands[q.brandId]?.name}
              approve={() => {
                settle(admin.questDecision({ questId: q.id, approve: true, note: 'Quest memenuhi pedoman XON.' }), 'Quest disetujui & tayang');
              }}
              reject={() =>
                setPending({
                  title: 'Tolak quest',
                  subtitle: q.title,
                  required: true,
                  placeholder: 'Contoh: meminta bayar di muka, melanggar pedoman…',
                  confirm: 'Tolak quest',
                  danger: true,
                  run: (note) => {
                    settle(admin.questDecision({ questId: q.id, approve: false, note }), 'Quest ditolak, escrow dikembalikan ke brand');
                  },
                })
              }
            />
          ))}
        </Queue>

        <Queue title="Laporan quest" empty="Tidak ada laporan terbuka.">
          {st.reportedQuests.map((q) => {
            const n = st.openReports.filter((r) => r.questId === q.id);
            return (
              <Item
                key={q.id}
                title={q.title}
                sub={`${n.length} laporan · ${n[0]?.reason ?? ''}`}
                approveLabel="Abaikan"
                rejectLabel="Turunkan"
                approve={() => {
                  settle(admin.dismissReports({ questId: q.id, note: 'Laporan tidak terbukti melanggar pedoman.' }), 'Laporan diabaikan');
                }}
                reject={() =>
                  setPending({
                    title: 'Turunkan quest',
                    subtitle: q.title,
                    required: true,
                    placeholder: 'Contoh: meminta bayar di muka, melanggar pedoman…',
                    confirm: 'Turunkan quest',
                    danger: true,
                    run: (note) => {
                      settle(admin.takedownQuest({ questId: q.id, note }), 'Quest diturunkan');
                    },
                  })
                }
              />
            );
          })}
        </Queue>

        <Queue title="Sengketa" empty="Tidak ada sengketa terbuka.">
          {st.openDisputes.map((d) => {
            const part = all.participations.find((p) => p.id === d.pid);
            const q = part ? quest(part.questId) : undefined;
            const pl = part ? all.players[part.playerId] : undefined;
            const decide = (winner: 'player' | 'brand') =>
              setPending({
                title: winner === 'player' ? 'Menangkan player' : 'Menangkan brand',
                subtitle: `${q?.title ?? d.pid} · ${d.reason}`,
                required: true,
                placeholder: 'Dasar pertimbangan admin…',
                confirm: 'Simpan keputusan',
                run: (note) => {
                  settle(admin.resolveDispute({ disputeId: d.id, winner, note }), 'Keputusan tercatat di audit log');
                },
              });
            return (
              <Item
                key={d.id}
                title={q?.title ?? d.pid}
                sub={`${pl?.name ?? '-'} · dibuka oleh ${d.openedBy}`}
                approveLabel="Player menang"
                rejectLabel="Brand menang"
                approve={() => decide('player')}
                reject={() => decide('brand')}
              />
            );
          })}
        </Queue>

        <Queue title="Flag anti-fraud" empty="Tidak ada flag terbuka.">
          {st.openFlags.map((f) => {
            const pl = all.players[f.playerId];
            const decide = (action: 'aman' | 'blokir') =>
              setPending({
                title: action === 'blokir' ? `Blokir ${pl?.name ?? f.playerId}` : 'Tandai aman',
                subtitle: f.detail,
                placeholder: 'Dasar keputusan…',
                confirm: action === 'blokir' ? 'Blokir player' : 'Tandai aman',
                danger: action === 'blokir',
                run: (note) => {
                  settle(admin.fraudAction({ flagId: f.id, action, note }), action === 'blokir' ? `${pl?.name} diblokir` : 'Flag ditandai aman');
                },
              });
            return (
              <Item
                key={f.id}
                title={`${pl?.name ?? f.playerId} · ${f.type}`}
                sub={`Risiko ${f.severity} · ${f.detail}`}
                approveLabel="Aman"
                rejectLabel="Blokir"
                approve={() => decide('aman')}
                reject={() => decide('blokir')}
              />
            );
          })}
        </Queue>

        <Queue title="Banding blokir" empty="Tidak ada banding.">
          {st.appeals.map((f) => {
            const pl = all.players[f.playerId];
            const decide = (accept: boolean) =>
              setPending({
                title: accept ? 'Terima banding' : 'Tolak banding',
                subtitle: f.appeal?.text,
                placeholder: 'Dasar keputusan…',
                confirm: accept ? 'Terima banding' : 'Tolak banding',
                danger: !accept,
                run: (note) => {
                  settle(admin.appealDecision({ flagId: f.id, accept, note }), accept ? 'Banding diterima, blokir dicabut' : 'Banding ditolak');
                },
              });
            return <Item key={f.id} title={pl?.name ?? f.playerId} sub={f.appeal?.text} approveLabel="Terima" approve={() => decide(true)} reject={() => decide(false)} />;
          })}
        </Queue>

        {/* ---------- System ---------- */}
        <SectionHead title="Sistem" />
        <Button
          block
          variant="softTeal"
          title="Jalankan auto-approve 48 jam"
          onPress={async () => {
            if (!(await attempt(demo.runAutoApprove()))) return;
            showToast('Auto-approve dijalankan', 'info');
            await reload();
          }}
        />
        <Txt v="xs" color="muted" lh={1.5} style={styles.mt8}>
          Bukti yang tidak ditinjau brand dalam 48 jam dan lolos cek otomatis disetujui sendiri (biasanya tugas server).
        </Txt>

        {/* ---------- Device features ---------- */}
        <SectionHead title="GPS & kamera" />
        <DeviceModeCard />

        {/* ---------- Developer tools ---------- */}
        <SectionHead title="Alat developer" />
        <MenuGroup>
          <ToolLink title="Data & alur demo" sub="Isi store, selector, alur README lewat API" href="/dev/data" />
          <ToolLink title="Komponen" sub="Galeri component kit (pembanding mockup)" href="/dev/kit" />
          <ToolLink title="Tema" sub="Warna, tipografi, tombol" href="/dev/tema" />
        </MenuGroup>
      </View>

      <DecisionSheet pending={pending} onClose={() => setPending(null)} />
    </Screen>
  );
}

/** Real phone GPS/camera, or the mockup's fakes (for testing away from a quest location). */
function DeviceModeCard() {
  const mode = useDeviceMode();
  return (
    <Card>
      <SegTabs
        items={[
          { key: 'asli', label: 'Asli (HP)' },
          { key: 'simulasi', label: 'Simulasi' },
        ]}
        value={mode}
        onChange={setDeviceMode}
      />
      <Txt v="xs" color="muted" lh={1.5} style={styles.mt8}>
        {mode === 'asli'
          ? 'GPS dan kamera HP dipakai sungguhan (izin diminta saat pertama dipakai). Quest contoh belum punya koordinat, jadi jarak ke lokasi quest masih simulasi.'
          : 'Seperti mockup: GPS tetap 38 m dari lokasi quest, kamera berupa bingkai contoh. Verifikasi KYC selalu simulasi.'}
      </Txt>
    </Card>
  );
}

function Queue({ title, empty, children }: { title: string; empty: string; children: ReactNode[] }) {
  const has = children.length > 0;
  return (
    <Card style={styles.queue}>
      <View style={styles.queueHead}>
        <Txt v="small" w={700} style={styles.grow}>
          {title}
        </Txt>
        {has ? <Badge tone="warning">{children.length}</Badge> : null}
      </View>
      {has ? (
        <Divided>{children}</Divided>
      ) : (
        <Txt v="xs" color="muted">
          {empty}
        </Txt>
      )}
    </Card>
  );
}

function Item({
  title,
  sub,
  approve,
  reject,
  approveLabel = 'Setujui',
  rejectLabel = 'Tolak',
}: {
  title: string;
  sub?: string;
  approve: () => void;
  reject: () => void;
  approveLabel?: string;
  rejectLabel?: string;
}) {
  return (
    <View style={styles.item}>
      <Txt size={13.5} w={700}>
        {title}
      </Txt>
      {sub ? (
        <Txt v="xs" color="muted" numberOfLines={2} style={styles.mt4}>
          {sub}
        </Txt>
      ) : null}
      <View style={styles.itemActions}>
        <Button size="sm" variant="softTeal" title={approveLabel} onPress={approve} style={styles.grow} />
        <Button size="sm" variant="dangerSoft" title={rejectLabel} onPress={reject} style={styles.grow} />
      </View>
    </View>
  );
}

function ToolLink({ title, sub, href }: { title: string; sub: string; href: Href }) {
  return (
    <ListItem onPress={() => router.push(href)}>
      <View style={styles.grow}>
        <Txt size={14} w={700}>
          {title}
        </Txt>
        <Txt v="xs" color="muted" style={styles.mt4}>
          {sub}
        </Txt>
      </View>
      <Txt color="muted">›</Txt>
    </ListItem>
  );
}

function DecisionSheet({ pending, onClose }: { pending: Pending | null; onClose: () => void }) {
  return (
    <Sheet open={!!pending} onClose={onClose} title={pending?.title} subtitle={pending?.subtitle}>
      {/* Keyed so each decision starts with an empty form. */}
      {pending ? <DecisionForm key={pending.title + (pending.subtitle ?? '')} pending={pending} onClose={onClose} /> : null}
    </Sheet>
  );
}

function DecisionForm({ pending, onClose }: { pending: Pending; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [block, setBlock] = useState(false);
  const text = [reason, note.trim()].filter(Boolean).join(' — ');
  return (
    <View style={styles.form}>
      {pending.reasons ? (
        <Field label="Alasan">
          <Chips wrap>
            {pending.reasons.map((r) => (
              <Chip key={r} active={reason === r} onPress={() => setReason(reason === r ? '' : r)}>
                {r}
              </Chip>
            ))}
          </Chips>
        </Field>
      ) : null}
      <Field label="Catatan">
        <Input multiline value={note} onChangeText={setNote} placeholder={pending.placeholder} />
      </Field>
      {pending.blockOption ? (
        <View style={styles.blockRow}>
          <Txt v="small" w={600} style={styles.grow}>
            Blokir brand (akun tiruan / penipuan)
          </Txt>
          <Toggle on={block} onChange={() => setBlock(!block)} label="Blokir brand" />
        </View>
      ) : null}
      <Button
        block
        variant={pending.danger ? 'danger' : 'primary'}
        title={pending.confirm}
        disabled={pending.required && !text}
        onPress={() => {
          pending.run(text, block);
          onClose();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56, paddingVertical: 10, paddingLeft: 18, paddingRight: 12, backgroundColor: colors.bg },
  pad: { paddingHorizontal: 16 },
  grow: { flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  queue: { marginBottom: 10 },
  queueHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  item: { paddingVertical: 10 },
  itemActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  form: { paddingTop: 12 },
  blockRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mb12: { marginBottom: 12 },
});
