/**
 * Port of src/screens/player/Level.jsx — level ladder, XP rules, reputation,
 * streak + daily missions, badges (tap to set as title) and locked quests.
 */
import { router, type Href } from 'expo-router';
import { Check, Flame, Lock } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { QuestCard } from '@/components/quest/QuestCard';
import { Badge, BadgeTile, Banner, Button, Card, CheckRow, Divided, Grid, Grow, Hero, Kv, ListIc, ListItem, MenuGroup, ProgressBar, Row, Screen, SectionHead, Stack, Stat, Tier, TopBar, Txt, XpTag } from '@/components/ui';
import { BADGES, LEVELS, RULES, XP_BY_DIFFICULTY, levelIdx, levelOf, nextLevelOf } from '@xon/shared/mock';
import { useMe, useQuestHelpers, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { ribuan } from '@xon/shared/format';

export default function Level() {
  const { state, api, attempt, showToast } = useStore();
  const { player, playerId } = useMe();
  const { brandOf } = useQuestHelpers();
  const lvl = levelOf(player.xp);
  const next = nextLevelOf(player.xp);
  const myIdx = levelIdx(lvl.id);
  const streak = player.streak || { days: 0, total: 0, bonus: false };
  const mine = state.participations.filter((p) => p.playerId === playerId);
  const approved = mine.filter((p) => p.status === 'selesai').length;
  const rejected = mine.filter((p) => p.status === 'ditolak').length;
  const passRate = approved + rejected ? Math.round((approved / (approved + rejected)) * 100) : 100;
  const ratings = mine.filter((p) => p.review).map((p) => p.review!.rating);
  const avgRating = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '–';
  const locked = state.quests.filter((q) => q.status === 'aktif' && !brandOf(q).blocked && levelIdx(q.minLevel) > myIdx).sort((a, b) => levelIdx(a.minLevel) - levelIdx(b.minLevel));
  const toNext = next ? next.min - player.xp : 0;

  return (
    <Screen bottom="nav" topBar={<TopBar title="Level & Reputasi" />} pad>
      {/* Level saat ini */}
      <Hero tone="teal">
        <Txt size={52} center>
          {lvl.emoji}
        </Txt>
        <Txt v="h1" size={26} center style={styles.mt8}>
          {lvl.name.toUpperCase()}
        </Txt>
        <Txt v="px" color="teal" center style={styles.mt4}>
          {ribuan(player.xp)} XP
        </Txt>
        {next ? (
          <>
            <View style={styles.mt16}>
              <ProgressBar value={player.xp - lvl.min} max={next.min - lvl.min} pixel variant="teal" />
            </View>
            <Row between style={styles.mt8}>
              <Txt v="xs" w={700} color="ink2">
                {ribuan(lvl.min)}
              </Txt>
              <Txt v="xs" w={700}>
                {next.emoji} {next.name} di {ribuan(next.min)} XP
              </Txt>
            </Row>
          </>
        ) : (
          <Txt v="small" center style={styles.mt12}>
            Kamu sudah di level tertinggi. Pertahankan reputasimu!
          </Txt>
        )}
      </Hero>

      {next ? (
        <Card outline="primary" style={styles.mt12}>
          <Txt v="small" w={700}>
            Syarat naik ke {next.name}
          </Txt>
          <View style={styles.mt8}>
            <Divided dashed>
              <CheckRow state="wait" right={<Txt v="xs" w={700} color="muted">≈ {Math.ceil(toNext / XP_BY_DIFFICULTY.sedang)} quest</Txt>}>
                <Txt>
                  Kumpulkan <Txt w={800}>{ribuan(toNext)} XP</Txt> lagi
                </Txt>
              </CheckRow>
              <CheckRow state="ok" icon={<Check size={13} strokeWidth={3} color={colors.success} />}>
                Akun terverifikasi & tidak sedang diblokir
              </CheckRow>
            </Divided>
          </View>
          <Txt v="xs" color="muted" style={styles.mt8}>
            Membuka: {next.perk}.
          </Txt>
        </Card>
      ) : null}

      {/* Tangga level */}
      <SectionHead title="Tingkatan" />
      <MenuGroup>
        {LEVELS.map((l, i) => {
          const st = i < myIdx ? 'done' : i === myIdx ? 'now' : 'lock';
          return (
            <ListItem key={l.id} style={st === 'lock' && styles.dim}>
              <ListIc bg="surface2">
                <Txt size={20}>{l.emoji}</Txt>
              </ListIc>
              <Grow>
                <Row gap={6}>
                  <Tier level={l.id} />
                  <Txt v="xs" w={700} color="muted">
                    {ribuan(l.min)} XP
                  </Txt>
                </Row>
                <Txt v="xs" color="ink2" style={styles.mt4}>
                  {l.perk}
                </Txt>
              </Grow>
              {st === 'done' ? <Check size={18} color={colors.success} /> : st === 'now' ? <Badge tone="primary">Saat ini</Badge> : <Lock size={16} color={colors.muted} />}
            </ListItem>
          );
        })}
      </MenuGroup>

      {/* Aturan XP */}
      <Card style={styles.mt12}>
        <Txt v="small" w={700} style={styles.mb8}>
          Cara dapat XP
        </Txt>
        {Object.entries(XP_BY_DIFFICULTY).map(([d, xp]) => (
          <Kv key={d} k={`Quest lolos · ${d}`} v={<XpTag xp={xp} />} />
        ))}
        <Kv k="Bonus streak (per quest sempurna)" v={<XpTag xp={RULES.streakBonusXp} />} />
        <Kv k="Membatalkan quest" v={`−${RULES.cancelXpPenalty} XP`} color="danger" />
      </Card>

      {/* Reputasi */}
      <SectionHead
        title="Reputasi"
        right={
          <Txt v="px" color="teal">
            {player.reputation}/100
          </Txt>
        }
      />
      <Card>
        <ProgressBar value={player.reputation} max={100} variant={player.reputation < 60 ? 'danger' : 'teal'} />
        <Grid cols={3} gap={10} style={styles.mt12}>
          <Stat v={avgRating} k="Rating brand" />
          <Stat v={`${passRate}%`} k="Tingkat lolos" />
          <Stat v={approved} k="Quest lolos" />
        </Grid>
        <Txt v="xs" color="muted" lh={1.5} style={styles.mt12}>
          Rating dari brand dan tingkat lolos memengaruhi skor. Pembatalan (−{RULES.cancelRepPenalty}) atau penolakan (−{RULES.rejectRepPenalty}) berulang menurunkan skor.
        </Txt>
      </Card>

      {/* Streak */}
      <SectionHead title="Daily Quest & Streak" />
      <Card>
        <Row>
          <ListIc icon={Flame} bg="warning50" color="warning" />
          <Grow>
            <Txt w={700}>Streak {streak.days} hari</Txt>
            <Txt v="xs" color="muted">
              {Math.min(streak.total, RULES.streakQuests)}/{RULES.streakQuests} quest dengan skor sempurna
            </Txt>
          </Grow>
          <Badge tone={streak.bonus ? 'success' : 'neutral'}>{streak.bonus ? 'Bonus aktif' : 'Belum aktif'}</Badge>
        </Row>
        <View style={styles.mt12}>
          <ProgressBar value={streak.total} max={RULES.streakQuests} pixel />
        </View>
        <Banner tone="primary" style={styles.mt12}>
          <Txt>📜</Txt>
          <Txt style={styles.flex}>
            Beruntun {RULES.streakDays} hari dan total {RULES.streakQuests} quest dengan skor sempurna (bintang 5) → hari ke-4 dan seterusnya <Txt w={800}>+{RULES.streakBonusXp} XP</Txt> per quest. Jika ada skor tidak sempurna, kembali normal.
          </Txt>
        </Banner>
        <Txt v="xs" w={700} color="muted" style={styles.missions}>
          MISI HARIAN
        </Txt>
        <Divided dashed>
          {state.dailies.map((d) => (
            <CheckRow key={d.id} state={d.done ? 'ok' : 'wait'} icon={d.done ? <Check size={13} strokeWidth={3} color={colors.success} /> : null} right={<XpTag xp={d.xp} />}>
              <Txt color={d.done ? 'muted' : undefined}>{d.title}</Txt>
            </CheckRow>
          ))}
        </Divided>
      </Card>

      {/* Badge */}
      <SectionHead
        title="Badge"
        right={
          <Txt v="xs" w={700} color="muted">
            Ketuk badge untuk jadikan title
          </Txt>
        }
      />
      <Card>
        <Grid cols={4} gap={6} rowGap={14}>
          {BADGES.map((b) => {
            const owned = (player.badges || []).includes(b.id);
            return (
              <BadgeTile
                key={b.id}
                emoji={b.emoji}
                label={b.name}
                off={!owned}
                highlight={player.titleBadge === b.id ? 'teal' : undefined}
                onPress={() => {
                  if (!owned) return showToast(`Terkunci: ${b.desc}`, 'info');
                  attempt(api.setTitleBadge({ playerId, badge: b.id }), { block: false });
                  showToast(`"${b.name}" jadi title di profilmu`);
                }}
              />
            );
          })}
        </Grid>
      </Card>

      {/* Quest terkunci */}
      {locked.length > 0 ? (
        <>
          <SectionHead title="🔒 Quest Terkunci (Target)" />
          <Stack>
            {locked.map((q) => (
              <QuestCard key={q.id} quest={q} lockable showSlots={false} />
            ))}
          </Stack>
          <Button title="Cari quest untuk kumpulkan XP" variant="soft" block style={styles.mt12} onPress={() => router.push('/p/jelajah?urut=reward' as Href)} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dim: { opacity: 0.7 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mb8: { marginBottom: 8 },
  missions: { marginTop: 12, marginBottom: 8 },
});
