/** Port of src/screens/brand/Profil.jsx — brand profile, reputation, player ratings, account menu and demo mode. */
import { router, type Href } from 'expo-router';
import { BarChart3, Bell, Building2, HelpCircle, KeyRound, LogOut, MapPin, Package, RefreshCw, Repeat, ShieldCheck, Star, UserSearch, Users } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { MenuItem } from '@/components/menu/MenuItem';
import { Avatar, Badge, Banner, BrandName, Card, Grow, Ic, MenuGroup, ProgressBar, Row, Screen, SectionHead, Stack, Stars, StatusBadge, Txt } from '@/components/ui';
import { packageById } from '@xon/shared/mock';
import { HOME_OF, resetTo } from '@/navigation/routes';
import { useBrandSubmissions, useMe, useQuestHelpers, useStore } from '@/store/AppStore';
import { colors, shadows } from '@/theme/tokens';
import { tanggal } from '@xon/shared/format';

const go = (to: string) => router.push(to as Href);

export default function BrandProfil() {
  const { state, api, attempt, demo, source, showToast } = useStore();
  /** Switching accounts needs mock data or a development server; only mock data can start over from here. */
  const isMock = source.kind === 'mock';
  const { brand, brandId } = useMe();
  const subs = useBrandSubmissions();
  const { playerOf } = useQuestHelpers();
  const pkg = packageById(brand.package);
  const mine = state.quests.filter((q) => q.brandId === brandId);
  const hired = new Set(subs.map((p) => p.playerId)).size;
  const ratings = subs
    .filter((p) => p.brandRating)
    .sort((a, b) => new Date(b.brandRating!.date || b.paidAt!).getTime() - new Date(a.brandRating!.date || a.paidAt!).getTime());
  const avg = ratings.length ? ratings.reduce((s, p) => s + p.brandRating!.rating, 0) / ratings.length : brand.rating;
  const soon = () => showToast('Fitur ini segera hadir', 'info');
  const kyb = brand.kyb?.status;

  return (
    <Screen bottom="nav">
      <View style={[styles.head, { backgroundImage: `linear-gradient(160deg, ${brand.color}55, ${colors.surface} 70%)` }]}>
        <Txt v="h1">Profil Brand</Txt>
      </View>
      <View style={styles.pad}>
        <Card style={styles.profile}>
          <View style={styles.avatar}>
            <Avatar name={brand.name} color={brand.color} size={80} square />
          </View>
          <View style={[styles.center, styles.mt8]}>
            <BrandName brand={brand} size="h3" />
          </View>
          <Txt v="small" w={700} color="muted" style={styles.mt4}>
            {brand.industry}
          </Txt>
          <Row gap={4} style={[styles.center, styles.mt4]}>
            <Ic icon={MapPin} size={12} color="muted" />
            <Txt v="xs" w={700} color="muted">
              {brand.city}
            </Txt>
          </Row>
          <Row gap={6} style={[styles.center, styles.mt12]}>
            <StatusBadge status={kyb || 'belum'} label={kyb === 'lolos' ? '✓ Brand Terverifikasi' : undefined} />
            <Badge tone="primary" icon={Package}>
              {pkg.name}
            </Badge>
          </Row>
          {brand.bio ? (
            <Txt v="small" color="ink2" lh={1.55} center style={styles.mt12}>
              {brand.bio}
            </Txt>
          ) : null}
          <View style={styles.divider} />
          <Row style={styles.around}>
            <View style={styles.stat}>
              <Txt v="h2">{mine.length}</Txt>
              <Txt v="xs" w={700} color="muted">
                Quest
              </Txt>
            </View>
            <View style={styles.stat}>
              <Txt v="h2">{hired}</Txt>
              <Txt v="xs" w={700} color="muted">
                Player
              </Txt>
            </View>
            <View style={styles.stat}>
              <Row gap={4}>
                <Ic icon={Star} size={16} fill={colors.primary} color="primary" />
                <Txt v="h2">{avg ? avg.toFixed(1) : '–'}</Txt>
              </Row>
              <Txt v="xs" w={700} color="muted">
                Rating
              </Txt>
            </View>
          </Row>
        </Card>

        {/* Reputasi */}
        <SectionHead
          title="Reputasi Brand"
          right={
            <Txt v="px" color={brand.reputation === 0 ? 'danger' : 'teal'}>
              {brand.reputation}/100
            </Txt>
          }
        />
        <Card>
          <ProgressBar value={brand.reputation} max={100} variant={brand.reputation < 30 ? 'danger' : 'teal'} />
          <Txt v="xs" color="muted" lh={1.5} style={styles.mt12}>
            Rating dua arah: player menilai brand setelah quest selesai. Brand dengan rating buruk turun peringkat. Jika reputasi mencapai 0, brand mendapat label <Txt w={700} color="danger">BAD BRAND</Txt> dan reward minimal quest dinaikkan.
          </Txt>
          {brand.badBrand ? (
            <Banner tone="danger" style={styles.mt12}>
              <Txt>⚠️</Txt>
              <Txt style={styles.flex}>Label BAD BRAND sedang aktif pada brand kamu.</Txt>
            </Banner>
          ) : null}
        </Card>

        {ratings.length > 0 ? (
          <>
            <SectionHead title="Rating dari Player" />
            <Stack>
              {ratings.slice(0, 3).map((p) => {
                const w = playerOf(p.playerId);
                const q = state.quests.find((x) => x.id === p.questId)!;
                return (
                  <Card key={p.id}>
                    <Row>
                      <Avatar name={w.name} color={w.color} size={34} />
                      <Grow style={styles.minW0}>
                        <Txt v="small" w={700}>
                          {w.name}
                        </Txt>
                        <Txt v="xs" color="muted" numberOfLines={1}>
                          {q.title}
                        </Txt>
                      </Grow>
                      <Stars value={p.brandRating!.rating} size={12} />
                    </Row>
                    {p.brandRating!.comment ? (
                      <Txt v="small" color="ink2" style={styles.mt8}>
                        {`"${p.brandRating!.comment}"`}
                      </Txt>
                    ) : null}
                    {p.brandRating!.date ? (
                      <Txt v="xs" color="muted" style={styles.mt8}>
                        {tanggal(p.brandRating!.date)}
                      </Txt>
                    ) : null}
                  </Card>
                );
              })}
            </Stack>
          </>
        ) : null}

        <SectionHead title="Akun Brand" />
        <MenuGroup>
          <MenuItem icon={ShieldCheck} label="Verifikasi Usaha (KYB)" sub={kyb === 'lolos' ? 'Brand Terverifikasi' : kyb === 'diproses' ? 'Sedang ditinjau admin' : 'Belum lengkap'} bg="teal50" color="teal" onPress={() => go('/b/kyb')} />
          <MenuItem icon={Package} label="Paket" sub={`${pkg.name} · ${pkg.filters.join(', ')}`} bg="primary50" color="primary" onPress={() => go('/b/paket')} />
          <MenuItem icon={BarChart3} label="Laporan" sub="Rekap hasil, biaya & bukti · ekspor PDF" onPress={() => go('/b/laporan')} />
          <MenuItem icon={UserSearch} label="Cari & Undang Player" sub={pkg.invite ? 'Tersedia di paket kamu' : 'Paket Bisnis'} onPress={() => go('/b/player')} />
          <MenuItem icon={KeyRound} label="Keamanan & 2FA" sub="Autentikasi 2 langkah aktif" onPress={soon} />
          <MenuItem icon={Users} label="Anggota Tim" onPress={soon} />
          <MenuItem icon={Building2} label="Informasi Brand" onPress={() => go('/b/kyb')} />
          <MenuItem icon={Bell} label="Notifikasi" onPress={() => go('/b/notifikasi')} />
          <MenuItem icon={HelpCircle} label="Pusat Bantuan" onPress={soon} />
        </MenuGroup>

        <SectionHead title={isMock || source.dev ? 'Mode Demo' : 'Sesi'} />
        <MenuGroup>
          {isMock || source.dev ? (
            <MenuItem
              icon={Repeat}
              label="Ganti ke Mode Player"
              bg="primary50"
              color="primary"
              onPress={async () => {
                if (await attempt(demo.switchRole({ role: 'player' }))) resetTo(HOME_OF.player);
              }}
            />
          ) : null}
          {isMock ? (
            <MenuItem
              icon={RefreshCw}
              label="Reset Data Demo"
              onPress={() => {
                demo.reset();
                showToast('Data demo sudah direset');
              }}
            />
          ) : null}
          <MenuItem
            icon={LogOut}
            label="Keluar"
            danger
            onPress={async () => {
              await api.logout();
              resetTo('/peran');
            }}
          />
        </MenuGroup>
        <Txt v="xs" color="muted" center style={styles.mt20}>
          XON untuk Brand v0.2 · Mockup
        </Txt>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { backgroundColor: colors.surface, paddingTop: 18, paddingHorizontal: 16, paddingBottom: 66, borderBottomWidth: 2, borderBottomColor: colors.line },
  pad: { paddingHorizontal: 16, marginTop: -50 },
  profile: { alignItems: 'center', boxShadow: shadows.card },
  avatar: { marginTop: -39, borderRadius: 24, borderWidth: 4, borderColor: colors.surface },
  center: { justifyContent: 'center', alignItems: 'center' },
  flex: { flex: 1 },
  minW0: { minWidth: 0 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt20: { marginTop: 20 },
  divider: { alignSelf: 'stretch', height: 1, backgroundColor: colors.line, marginVertical: 14 },
  around: { alignSelf: 'stretch', justifyContent: 'space-around', alignItems: 'flex-start' },
  stat: { alignItems: 'center' },
});
