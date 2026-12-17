/** Port of src/screens/player/Profil.jsx — profile, badges, history, ratings, referral, push settings and account menu. */
import { router } from 'expo-router';
import { Bell, Copy, CreditCard, Gift, HelpCircle, LogOut, MapPin, RefreshCw, Repeat, Share2, ShieldCheck, Star, Target, Trophy } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MenuItem } from '@/components/menu/MenuItem';
import { Avatar, Badge, Button, Card, FileRow, Grow, IconButton, Ic, Inherit, ListIc, ListItem, MenuGroup, Pressy, ProgressBar, Row, Screen, SectionHead, Sheet, Stars, Stack, StatusBadge, Tier, Toggle, Txt } from '@/components/ui';
import { badgeById, levelOf, nextLevelOf } from '@xon/shared/mock';
import type { Brand, Quest, Review } from '@xon/shared/types';
import { HOME_OF, resetTo } from '@/navigation/routes';
import { useMe, usePlayerFinance, useStore } from '@/store/AppStore';
import { colors, patterns, shadows } from '@/theme/tokens';
import { ribuan, rupiahSingkat, tanggal } from '@xon/shared/format';

const PUSH = [
  ['quest', 'Quest baru di sekitarmu'],
  ['review', 'Status review & sengketa'],
  ['wallet', 'Reward & penarikan'],
  ['promo', 'Promo & info XON'],
] as const;

type ReviewRow = Review & { id: string; quest: Quest; brand: Brand };

function ReviewCard({ r }: { r: ReviewRow }) {
  return (
    <Card>
      <Row>
        <Avatar name={r.brand.name} color={r.brand.color} size={34} square />
        <Grow>
          <Txt v="small" w={700}>
            {r.brand.name}
          </Txt>
          <Txt v="xs" color="muted" numberOfLines={1}>
            {r.quest.title}
          </Txt>
        </Grow>
        <Stars value={r.rating} size={12} />
      </Row>
      {r.comment ? (
        <Txt v="small" color="ink2" lh={1.5} style={styles.mt8}>
          {`"${r.comment}"`}
        </Txt>
      ) : null}
      <Txt v="xs" color="muted" style={styles.mt8}>
        {tanggal(r.date)}
      </Txt>
    </Card>
  );
}

export default function Profil() {
  const { state, api, attempt, demo, source, showToast } = useStore();
  /** Switching accounts needs mock data or a development server; only mock data can start over from here. */
  const isMock = source.kind === 'mock';
  const { player, playerId } = useMe();
  const fin = usePlayerFinance();
  const [allReviews, setAllReviews] = useState(false);
  const lvl = levelOf(player.xp);
  const next = nextLevelOf(player.xp);
  const mine = state.participations.filter((p) => p.playerId === playerId);
  const history = mine.filter((p) => p.status === 'selesai').sort((a, b) => new Date(b.paidAt!).getTime() - new Date(a.paidAt!).getTime());
  const reviews: ReviewRow[] = history
    .filter((p) => p.review)
    .map((p) => {
      const q = state.quests.find((x) => x.id === p.questId)!;
      return { ...p.review!, id: p.id, quest: q, brand: state.brands[q.brandId] };
    });
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const title = player.titleBadge ? badgeById(player.titleBadge) : undefined;
  const soon = () => showToast('Fitur ini segera hadir', 'info');

  return (
    <Screen bottom="nav">
      <View style={styles.head}>
        <Row between>
          <Txt v="h1">Profil</Txt>
          <IconButton icon={Share2} size={18} solid label="Bagikan profil" onPress={() => showToast('Tautan profil reputasi publik disalin', 'info')} />
        </Row>
      </View>
      <View style={styles.pad}>
        <Card style={styles.profile}>
          <View style={styles.avatar}>
            <Avatar name={player.name} color={player.color} size={80} />
          </View>
          <Row gap={6} style={[styles.center, styles.mt8]}>
            <Txt v="h2">{player.name}</Txt>
            {title ? <Txt v="h2">{title.emoji}</Txt> : null}
          </Row>
          {title ? (
            <Txt v="px" size={11.5} color="teal" style={styles.mt4}>
              {title.name.toUpperCase()}
            </Txt>
          ) : null}
          <Row gap={4} style={[styles.center, styles.mt4]}>
            <Ic icon={MapPin} size={13} color="muted" />
            <Txt v="small" w={700} color="muted">
              {player.city || 'Kota belum diatur'}
            </Txt>
          </Row>
          <Row gap={6} style={[styles.center, styles.mt12]}>
            <Tier xp={player.xp} />
            <StatusBadge status={player.kyc?.status || 'belum'} label={player.kyc?.status === 'lolos' ? '✓ KYC' : undefined} />
          </Row>
          <Pressy onPress={() => router.push('/p/level')} pressedScale={1} style={styles.xpBtn}>
            <Inherit size={11.5} w={700}>
              <Row between style={styles.xpHead}>
                <Txt pixel w={400} color="muted">
                  {ribuan(player.xp)} XP
                </Txt>
                <Txt color="teal">{next ? `${next.emoji} ${next.name} di ${ribuan(next.min)}` : 'Level maksimal'}</Txt>
              </Row>
            </Inherit>
            <ProgressBar value={player.xp - lvl.min} max={(next?.min || player.xp) - lvl.min || 1} variant="teal" pixel />
          </Pressy>
          <View style={styles.divider} />
          <Row style={styles.around}>
            <View style={styles.stat}>
              <Txt v="h2">{history.length}</Txt>
              <Txt v="xs" w={700} color="muted">
                Quest lolos
              </Txt>
            </View>
            <View style={styles.stat}>
              <Row gap={4}>
                <Ic icon={Star} size={16} fill={colors.primary} color="primary" />
                <Txt v="h2">{avg ? avg.toFixed(1) : '–'}</Txt>
              </Row>
              <Txt v="xs" w={700} color="muted">
                {reviews.length} rating
              </Txt>
            </View>
            <View style={styles.stat}>
              <Txt v="h2">{player.reputation}</Txt>
              <Txt v="xs" w={700} color="muted">
                Reputasi
              </Txt>
            </View>
          </Row>
        </Card>

        {/* Badge */}
        <SectionHead title="Badge" action="Semua" onAction={() => router.push('/p/level')} />
        {(player.badges || []).length === 0 ? (
          <Txt v="small" color="muted">
            Belum ada badge. Selesaikan quest untuk mendapatkannya!
          </Txt>
        ) : (
          <Row gap={8} wrap>
            {player.badges.map((id) => {
              const b = badgeById(id)!;
              return (
                <Badge key={id} tone={id === player.titleBadge ? 'teal' : 'neutral'} style={styles.badge}>
                  <Txt size={12}>{`${b.emoji} ${b.name}`}</Txt>
                </Badge>
              );
            })}
          </Row>
        )}

        {/* Riwayat */}
        <SectionHead title="Riwayat Quest" action="Semua" onAction={() => router.push('/p/quest')} />
        <MenuGroup>
          {history.length === 0 ? (
            <Txt v="small" color="muted" style={styles.emptyHist}>
              Belum ada quest selesai.
            </Txt>
          ) : (
            history.slice(0, 3).map((p) => {
              const q = state.quests.find((x) => x.id === p.questId)!;
              return (
                <ListItem key={p.id} onPress={() => router.push({ pathname: '/p/kerja/[pid]', params: { pid: p.id } })}>
                  <ListIc icon={Trophy} iconSize={17} bg="success50" color="success" />
                  <Grow>
                    <Txt v="small" w={700} numberOfLines={1}>
                      {q.title}
                    </Txt>
                    <Txt v="xs" color="muted" strut>
                      {state.brands[q.brandId].name} · {tanggal(p.paidAt!)}
                    </Txt>
                  </Grow>
                  <Txt pixel size={12} w={400} color="teal">
                    +{p.xpEarned}
                  </Txt>
                </ListItem>
              );
            })
          )}
        </MenuGroup>

        {/* Ulasan */}
        {reviews.length > 0 ? (
          <>
            <SectionHead title="Rating dari Brand" action="Lihat semua" onAction={() => setAllReviews(true)} />
            <ReviewCard r={reviews[0]} />
          </>
        ) : null}

        {/* Referral */}
        <SectionHead title="Ajak Teman" />
        <Card outline="teal">
          <Row>
            <ListIc icon={Gift} iconSize={19} bg="teal50" color="teal" />
            <Grow>
              <Txt v="small" w={700}>
                Bonus XP untuk kamu & teman
              </Txt>
              <Txt v="xs" color="muted">
                Diberikan setelah teman lolos KYC dan menyelesaikan quest pertama.
              </Txt>
            </Grow>
          </Row>
          <Row style={styles.mt12}>
            <FileRow style={styles.code}>
              <Txt pixel size={15} w={400} ls={0.08}>
                {player.referral?.code || '-'}
              </Txt>
            </FileRow>
            <Button size="sm" variant="teal" icon={Copy} iconSize={14} title="Salin" onPress={() => showToast('Kode referral disalin', 'info')} />
          </Row>
          <Inherit size={11.5} w={700}>
            <Row between style={styles.mt12}>
              <Txt color="muted" style={styles.shrink}>
                {player.referral?.invited || 0} diundang · {player.referral?.qualified || 0} memenuhi syarat
              </Txt>
              <Txt color="teal">+{player.referral?.xpEarned || 0} XP didapat</Txt>
            </Row>
          </Inherit>
        </Card>

        {/* Notifikasi push */}
        <SectionHead title="Notifikasi Push" />
        <MenuGroup>
          {PUSH.map(([k, l]) => (
            <ListItem key={k}>
              <Txt v="small" w={700} style={styles.flex}>
                {l}
              </Txt>
              <Toggle on={!!player.push?.[k]} onChange={() => attempt(api.togglePush({ playerId, key: k }), { block: false })} label={l} />
            </ListItem>
          ))}
        </MenuGroup>

        {/* Akun */}
        <SectionHead title="Akun" />
        <MenuGroup>
          <MenuItem icon={ShieldCheck} label="Verifikasi Identitas (KYC)" sub={player.kyc?.status === 'lolos' ? 'Terverifikasi' : 'Belum terverifikasi'} bg="teal50" color="teal" onPress={() => router.push('/p/kyc')} />
          <MenuItem icon={MapPin} label="Kota & Minat" sub={player.city || 'Belum diatur'} onPress={() => router.push('/p/minat?from=profil')} />
          <MenuItem icon={Target} label="Target Keuangan" sub={fin.target?.name || 'Belum diatur'} bg="primary50" color="primary" onPress={() => router.push('/p/target')} />
          <MenuItem icon={CreditCard} label="Rekening & E-wallet" sub={(player.wallets || []).map((w) => w.label).join(', ') || 'Belum ada'} onPress={() => router.push('/p/tarik')} />
          <MenuItem icon={Bell} label="Notifikasi" onPress={() => router.push('/p/notifikasi')} />
          <MenuItem icon={HelpCircle} label="Pusat Bantuan" onPress={soon} />
        </MenuGroup>

        <SectionHead title={isMock || source.dev ? 'Mode Demo' : 'Sesi'} />
        <MenuGroup>
          {isMock || source.dev ? (
            <MenuItem
              icon={Repeat}
              label="Ganti ke Mode Brand"
              sub="Lihat aplikasi dari sisi brand"
              bg="primary50"
              color="primary"
              onPress={async () => {
                if (await attempt(demo.switchRole({ role: 'brand' }))) resetTo(HOME_OF.brand);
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
          XON v0.2 · Mockup · Total reward {rupiahSingkat(fin.totalIn)}
        </Txt>
      </View>

      <Sheet open={allReviews} onClose={() => setAllReviews(false)} title={`Rating dari brand · ${avg.toFixed(1)} ★`}>
        <Stack gap={12} style={styles.mt12}>
          {reviews.map((r) => (
            <ReviewCard key={r.id} r={r} />
          ))}
        </Stack>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { ...patterns.profileHead, paddingTop: 18, paddingHorizontal: 16, paddingBottom: 66, borderBottomWidth: 2, borderBottomColor: colors.line },
  pad: { paddingHorizontal: 16, marginTop: -50 },
  profile: { alignItems: 'center', boxShadow: shadows.card },
  avatar: { marginTop: -39, borderRadius: 44, borderWidth: 4, borderColor: colors.surface },
  center: { justifyContent: 'center' },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt20: { marginTop: 20 },
  // The mockup's <button> is inline-block: the card font's 4px descent sits below it.
  xpBtn: { alignSelf: 'stretch', marginTop: 16, marginBottom: 4 },
  xpHead: { marginBottom: 6 },
  divider: { alignSelf: 'stretch', height: 1, backgroundColor: colors.line, marginVertical: 14 },
  around: { alignSelf: 'stretch', justifyContent: 'space-around', alignItems: 'flex-start' },
  stat: { alignItems: 'center' },
  badge: { height: 32, paddingHorizontal: 10 },
  emptyHist: { paddingVertical: 14 },
  code: { flex: 1, justifyContent: 'center' },
});
