/**
 * Port of src/screens/brand/CariPlayer.jsx — find players (Paket Bisnis): filters by city, level,
 * rating, badge and interest, player cards and an invite sheet. Locked view for lower packages.
 */
import { router } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { InviteSheet } from '@/components/brand/players/InviteSheet';
import { PlayerCard } from '@/components/brand/players/PlayerCard';
import { Button, Card, Chip, Chips, Empty, Hero, Ic, Row, Screen, Select, SectionHead, Stack, TopBar, Txt } from '@/components/ui';
import { BADGES, CITIES, KATEGORI, LEVELS, levelIdx, levelOf, packageById } from '@xon/shared/mock';
import { useMe, useQuestHelpers, useStore } from '@/store/AppStore';

const RATINGS = [0, 4, 4.5, 4.8];
const PERKS = ['Filter player: kota, level, rating, badge & minat', 'Undang player langsung ke quest aktif', 'Kuota hingga 50 quest aktif'];

export default function CariPlayer() {
  const { brand, brandId } = useMe();
  const { state, api, attempt, showToast } = useStore();
  const { filled } = useQuestHelpers();
  const [city, setCity] = useState('');
  const [level, setLevel] = useState(0);
  const [rating, setRating] = useState(0);
  const [minat, setMinat] = useState('');
  const [badge, setBadge] = useState('');
  const [sel, setSel] = useState<string | null>(null);

  const pkg = packageById(brand.package);

  const players = useMemo(
    () =>
      Object.values(state.players)
        .filter((p) => !p.blocked && p.kyc?.status === 'lolos')
        .filter((p) => !city || p.city === city)
        .filter((p) => levelIdx(levelOf(p.xp).id) >= level)
        .filter((p) => (p.rating || 0) >= rating)
        .filter((p) => !minat || p.interests?.includes(minat as never))
        .filter((p) => !badge || p.badges?.includes(badge))
        .sort((a, b) => b.reputation - a.reputation),
    [state.players, city, level, rating, minat, badge],
  );

  if (!pkg.invite) {
    return (
      <Screen pad bottom="nav" topBar={<TopBar title="Cari & Undang Player" />} contentStyle={styles.pt8}>
        <Hero>
          <Txt size={40}>🔒</Txt>
          <Txt v="h1" style={styles.mt8}>
            Fitur Paket Bisnis
          </Txt>
          <Txt v="small" color="ink2" lh={1.55} style={styles.mt8}>
            Temukan player berprestasi lewat profil reputasi publik, filter berdasarkan kota, level, rating dan minat, lalu undang langsung ke quest-mu.
          </Txt>
          <Txt v="xs" color="ink2" style={styles.mt12}>
            Paket kamu sekarang: <Txt w={700}>{pkg.name}</Txt>
          </Txt>
          <Button block style={styles.mt16} title="Lihat Paket Bisnis" onPress={() => router.push('/b/paket')} />
        </Hero>
        <Card style={styles.mt16}>
          <Row>
            <Ic icon={Lock} size={16} color="muted" />
            <Txt v="small" w={700}>
              Yang kamu dapat di Bisnis
            </Txt>
          </Row>
          <View style={styles.mt8}>
            {PERKS.map((t) => (
              <Row key={t} top gap={0}>
                <Txt v="small" color="ink2" lh={1.7} style={styles.bullet}>
                  •
                </Txt>
                <Txt v="small" color="ink2" lh={1.7} style={styles.flex}>
                  {t}
                </Txt>
              </Row>
            ))}
          </View>
        </Card>
      </Screen>
    );
  }

  const player = sel ? state.players[sel] : null;
  const done = player ? state.participations.filter((p) => p.playerId === player.id && p.status === 'selesai').length : 0;
  const myQuests = state.quests.filter((q) => q.brandId === brandId && q.status === 'aktif');
  const invited = (qid: string) => !!player && state.invites.some((i) => i.questId === qid && i.playerId === player.id);

  return (
    <Screen pad bottom="nav" topBar={<TopBar title="Cari & Undang Player" />} contentStyle={styles.pt8}>
      <Row gap={8}>
        <Select value={city} title="Kota" placeholder="Semua kota" style={styles.sel} onChange={setCity} options={[{ value: '', label: 'Semua kota' }, ...CITIES.map((c) => ({ value: c, label: c }))]} />
        <Select value={String(level)} title="Level" placeholder="Semua level" style={styles.sel} onChange={(v) => setLevel(Number(v))} options={LEVELS.map((l, i) => ({ value: String(i), label: i ? `Min. ${l.name}` : 'Semua level' }))} />
      </Row>
      <Row gap={8} style={styles.mt8}>
        <Select value={String(rating)} title="Rating" placeholder="Semua rating" style={styles.sel} onChange={(v) => setRating(Number(v))} options={RATINGS.map((r) => ({ value: String(r), label: r ? `Rating ≥ ${String(r).replace('.', ',')}` : 'Semua rating' }))} />
        <Select value={badge} title="Badge" placeholder="Semua badge" style={styles.sel} onChange={setBadge} options={[{ value: '', label: 'Semua badge' }, ...BADGES.map((b) => ({ value: b.id, label: `${b.emoji} ${b.name}` }))]} />
      </Row>
      <Chips>
        <Chip active={!minat} onPress={() => setMinat('')}>
          Semua minat
        </Chip>
        {KATEGORI.map((k) => (
          <Chip key={k.id} active={minat === k.id} onPress={() => setMinat(minat === k.id ? '' : k.id)}>
            {`${k.emoji} ${k.label}`}
          </Chip>
        ))}
      </Chips>

      <SectionHead title={`${players.length} player ditemukan`} />
      {players.length === 0 ? (
        <Empty emoji="🔍" title="Tidak ada player cocok" text="Longgarkan filter untuk melihat lebih banyak player." />
      ) : (
        <Stack>
          {players.map((p) => (
            <PlayerCard key={p.id} player={p} onPress={() => setSel(p.id)} />
          ))}
        </Stack>
      )}

      <InviteSheet
        player={player}
        completed={done}
        quests={myQuests}
        invited={invited}
        participations={state.participations}
        filled={filled}
        onClose={() => setSel(null)}
        onInvite={async (q) => {
          if (!player) return;
          if (await attempt(api.invitePlayer({ questId: q.id, playerId: player.id }))) showToast('Undangan terkirim');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pt8: { paddingTop: 8 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  sel: { flex: 1, height: 44 },
  bullet: { width: 18 },
});
