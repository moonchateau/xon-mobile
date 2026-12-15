/**
 * Port of src/screens/brand/Beranda.jsx — brand home tab: greeting, KYB / BAD
 * BRAND notices, balance hero, review queue, stats, shortcuts, package,
 * live quests and recent activity.
 */
import { router, type Href } from 'expo-router';
import { BarChart3, Bell, ChevronRight, ClipboardCheck, Package, Plus, ShieldAlert, Sparkles, UserSearch, Users, Wallet, Zap } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { ShortcutCard, type Shortcut } from '@/components/brand/home/ShortcutCard';
import { QuestCard } from '@/components/quest/QuestCard';
import { Avatar, Badge, Banner, BrandName, Button, Card, Glass, Grid, Grow, Hero, IconButton, ListIc, ListItem, MenuGroup, Row, Screen, SectionHead, Stack, Stat, StatusBadge, Txt, Link, Ic } from '@/components/ui';
import { packageById } from '@xon/shared/mock';
import { useBrandFinance, useBrandSubmissions, useMe, useStore, useUnread } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { labelSisaJam, rupiah, rupiahSingkat, sapaan, waktuLalu } from '@xon/shared/format';

const go = (to: string) => router.push(to as Href);

const ACTIONS: Shortcut[] = [
  { icon: Plus, label: 'Buat Quest', to: '/b/buat', color: colors.primary },
  { icon: Sparkles, label: 'Template UMKM', to: '/b/buat?template=1', color: colors.teal },
  { icon: BarChart3, label: 'Laporan', to: '/b/laporan', color: colors.info },
  { icon: UserSearch, label: 'Cari Player', to: '/b/player', color: colors.success },
];

export default function BrandBeranda() {
  const { state } = useStore();
  const { brand, brandId } = useMe();
  const fin = useBrandFinance();
  const subs = useBrandSubmissions();
  const unread = useUnread('brand');
  const verified = brand.kyb?.status === 'lolos';
  const pkg = packageById(brand.package);

  const mine = state.quests.filter((q) => q.brandId === brandId);
  const live = mine.filter((q) => ['aktif', 'ditinjau_admin'].includes(q.status));
  const pending = subs.filter((p) => p.status === 'ditinjau').sort((a, b) => new Date(a.autoApproveAt!).getTime() - new Date(b.autoApproveAt!).getTime());
  const working = subs.filter((p) => ['berjalan', 'ditinjau', 'ditolak', 'sengketa'].includes(p.status));
  const doneCount = subs.filter((p) => p.status === 'selesai').length;
  const activity = state.notifs.filter((n) => n.role === 'brand' && n.to === brandId).slice(0, 4);

  return (
    <Screen bottom="nav" pad>
      <Row style={styles.header}>
        <Avatar name={brand.name} color={brand.color} size={44} square />
        <Grow style={styles.minW0}>
          <Txt v="small" w={700} color="muted">
            {sapaan()},
          </Txt>
          <BrandName brand={brand} size="h3" />
        </Grow>
        <IconButton icon={Bell} solid dot={unread > 0} label="Notifikasi" onPress={() => go('/b/notifikasi')} />
      </Row>

      {!verified ? (
        <Card row outline={brand.kyb?.status === 'ditolak' ? 'danger' : 'primary'} style={styles.mb12} onPress={() => go('/b/kyb')}>
          <ListIc icon={ShieldAlert} bg="primary50" color="primary" />
          <Grow>
            <Txt v="small" w={700}>
              {brand.kyb?.status === 'diproses' ? 'Verifikasi usaha sedang ditinjau admin' : brand.kyb?.status === 'ditolak' ? 'Verifikasi usaha ditolak' : 'Selesaikan verifikasi usaha (KYB)'}
            </Txt>
            <Txt v="xs" color="ink2" strut>
              Kamu baru bisa memasang quest setelah lolos KYB dan mendapat badge Brand Terverifikasi.
            </Txt>
          </Grow>
          <Ic icon={ChevronRight} size={18} color="muted" />
        </Card>
      ) : null}
      {brand.badBrand ? (
        <Banner tone="danger" style={styles.mb12}>
          <Txt>⚠️</Txt>
          <Txt style={styles.flex}>
            <Txt w={700}>Label BAD BRAND aktif.</Txt> Reputasimu 0 akibat rating buruk dari player. Peringkat quest turun dan reward minimal dinaikkan.
          </Txt>
        </Banner>
      ) : null}

      <Hero>
        <Txt v="small" w={700} color="ink2">
          Saldo brand
        </Txt>
        <Row between style={styles.mt4}>
          <Txt size={28} w={800} ls={-0.02}>
            {rupiah(fin.balance)}
          </Txt>
          <Button size="sm" icon={Plus} iconSize={15} title="Top Up" onPress={() => go('/b/topup')} />
        </Row>
        <Row gap={8} style={styles.mt16}>
          <Glass style={styles.flex}>
            <Txt v="xs" color="ink2">
              🔒 Escrow terkunci
            </Txt>
            <Txt w={700}>{rupiahSingkat(fin.held)}</Txt>
          </Glass>
          <Glass style={styles.flex}>
            <Txt v="xs" color="ink2">
              Reward dibayarkan
            </Txt>
            <Txt w={700}>{rupiahSingkat(fin.paidOut)}</Txt>
          </Glass>
        </Row>
      </Hero>

      {pending.length > 0 ? (
        <Card row outline="primary" style={styles.mt12} onPress={() => go('/b/quest?tab=tinjau')}>
          <ListIc icon={ClipboardCheck} bg="warning50" color="warning" />
          <Grow>
            <Txt v="small" w={700}>
              {pending.length} bukti menunggu review
            </Txt>
            <Txt v="xs" color="ink2" strut>
              Terdekat lolos otomatis {labelSisaJam(pending[0].autoApproveAt!)} jika tidak direview
            </Txt>
          </Grow>
          <Ic icon={ChevronRight} size={18} color="muted" />
        </Card>
      ) : null}

      <Grid cols={3} style={styles.mt12}>
        <Stat
          icon={Zap}
          iconBg="primary50"
          iconColor="primary"
          onPress={() => go('/b/paket')}
          v={
            <>
              {fin.activeCount}
              <Txt size={13} color="muted">
                /{fin.quota === Infinity ? '∞' : fin.quota}
              </Txt>
            </>
          }
          k="Quest tayang"
        />
        <Stat icon={Users} iconBg="info50" iconColor="info" v={working.length} k="Player aktif" />
        <Stat icon={Wallet} iconBg="success50" iconColor="success" v={doneCount} k="Bukti disetujui" />
      </Grid>

      <Card style={[styles.mt12, styles.shortcuts]}>
        <Row style={styles.around}>
          {ACTIONS.map((a) => (
            <ShortcutCard key={a.label} {...a} onPress={() => go(a.to)} />
          ))}
        </Row>
      </Card>

      <Card row style={styles.mt12} onPress={() => go('/b/paket')}>
        <Ic icon={Package} size={18} color={pkg.color} />
        <Grow>
          <Txt v="small">
            Paket <Txt w={700}>{pkg.name}</Txt> · filter: {pkg.filters.join(', ')}
          </Txt>
        </Grow>
        <Link onPress={() => go('/b/paket')}>Kelola</Link>
      </Card>

      <SectionHead title="Quest Tayang" action="Lihat semua" onAction={() => router.navigate('/b/quest')} />
      {live.length === 0 ? (
        <Card style={styles.center}>
          <Txt size={40}>🚀</Txt>
          <Txt w={700} style={styles.mt8}>
            Belum ada quest
          </Txt>
          <Txt v="small" color="muted" center style={styles.mt4}>
            {verified ? 'Buat quest pertamamu. Quest pertama ditinjau admin sebelum tayang.' : 'Selesaikan KYB untuk mulai memasang quest.'}
          </Txt>
          <Button title={verified ? 'Buat Quest' : 'Lihat Status KYB'} style={styles.mt12} onPress={() => go(verified ? '/b/buat' : '/b/kyb')} />
        </Card>
      ) : (
        <Stack>
          {live.slice(0, 3).map((q) => {
            const pc = subs.filter((p) => p.questId === q.id && p.status === 'ditinjau').length;
            return <QuestCard key={q.id} quest={q} to={`/b/quest/${q.id}`} right={q.status === 'ditinjau_admin' ? <StatusBadge status="ditinjau_admin" /> : pc > 0 ? <Badge tone="warning">{`${pc} perlu review`}</Badge> : <StatusBadge status="aktif" />} />;
          })}
        </Stack>
      )}

      {activity.length > 0 ? (
        <>
          <SectionHead title="Aktivitas Terbaru" action="Semua" onAction={() => go('/b/notifikasi')} />
          <MenuGroup>
            {activity.map((n) => {
              const w = Object.values(state.players).find((x) => n.title.startsWith(x.name));
              return (
                <ListItem key={n.id} onPress={() => (n.link ? go(n.link) : undefined)}>
                  {w ? (
                    <Avatar name={w.name} color={w.color} size={36} />
                  ) : (
                    <ListIc bg="surface2">
                      <Txt>🔔</Txt>
                    </ListIc>
                  )}
                  <Grow>
                    <Txt v="small" w={700} numberOfLines={2}>
                      {n.title}
                    </Txt>
                    <Txt v="xs" color="muted" numberOfLines={1}>
                      {n.body}
                    </Txt>
                  </Grow>
                  <Txt v="xs" color="muted">
                    {waktuLalu(n.date)}
                  </Txt>
                </ListItem>
              );
            })}
          </MenuGroup>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 12, paddingBottom: 16 },
  minW0: { minWidth: 0 },
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  around: { justifyContent: 'space-around', alignItems: 'center', gap: 0 },
  shortcuts: { padding: 12 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mb12: { marginBottom: 12 },
});
