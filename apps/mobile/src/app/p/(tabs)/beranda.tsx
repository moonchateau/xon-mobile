/**
 * Port of src/screens/player/Beranda.jsx — player home tab: greeting, KYC
 * nudge, balance hero, level, streak + daily missions, invites, ongoing
 * quests, nearby carousel, saving target, feed picks and locked quests.
 */
import { router, type Href } from 'expo-router';
import { ArrowUpRight, Bell, Check, ChevronRight, Clock, Flame, Lock, Mail, ShieldAlert, Target } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { HScroll, QuestCard, QuestCover, QuestFeatureCard, useFeatureCardWidth } from '@/components/quest/QuestCard';
import { Avatar, Badge, Button, Card, CheckRow, Divided, Glass, Hero, IconButton, Ic, ListIc, Row, Screen, SectionHead, Stack, Tier, Txt, XpTag, Grow, ProgressBar } from '@/components/ui';
import { RULES, badgeById, levelIdx, levelOf, nextLevelOf } from '@xon/shared/mock';
import { useMe, usePlayerFinance, useQuestHelpers, useStore, useUnread } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { labelSisaHari, ribuan, rupiah, rupiahSingkat, sapaan } from '@xon/shared/format';

const go = (to: string) => router.push(to as Href);

export default function Beranda() {
  const { state } = useStore();
  const { player } = useMe();
  const fin = usePlayerFinance();
  const { filled, myParticipation, brandOf } = useQuestHelpers();
  const unread = useUnread('player');
  const cardW = useFeatureCardWidth();
  const lvl = levelOf(player.xp);
  const next = nextLevelOf(player.xp);
  const kycOk = player.kyc?.status === 'lolos';
  const title = badgeById(player.titleBadge ?? '');

  const live = state.quests.filter((q) => q.status === 'aktif' && !brandOf(q).blocked);
  const open = live.filter((q) => !myParticipation(q.id) && filled(q) < q.slots);
  const reachable = open.filter((q) => levelIdx(q.minLevel) <= levelIdx(lvl.id));
  const nearby = reachable.filter((q) => !q.online && q.distanceKm != null && q.distanceKm < 20).sort((a, b) => a.distanceKm! - b.distanceKm!);
  const forYou = reachable.filter((q) => (player.interests || []).includes(q.category)).sort((a, b) => b.reward - a.reward);
  const locked = open.filter((q) => levelIdx(q.minLevel) > levelIdx(lvl.id)).sort((a, b) => levelIdx(a.minLevel) - levelIdx(b.minLevel));
  const ongoing = state.participations.filter((p) => p.playerId === player.id && ['berjalan', 'ditolak'].includes(p.status) && !p.final);
  const invites = state.invites.filter((i) => i.playerId === player.id && i.status === 'terkirim');
  const streak = player.streak || { days: 0, total: 0, bonus: false };
  const t = fin.target;
  const tPct = t ? Math.min(100, Math.round((fin.targetSaved / t.amount) * 100)) : 0;

  return (
    <Screen bottom="nav" pad>
      {/* Header */}
      <Row style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Profil" onPress={() => go('/p/profil')}>
          <Avatar name={player.name} color={player.color} size={44} />
        </Pressable>
        <Grow>
          <Txt v="small" w={700} color="muted">
            {sapaan()},
          </Txt>
          <Row gap={6}>
            <Txt v="h3">{player.name.split(' ')[0]}</Txt>
            {title ? <Txt>{title.emoji}</Txt> : null}
          </Row>
        </Grow>
        <Tier xp={player.xp} />
        <IconButton icon={Bell} solid dot={unread > 0} label="Notifikasi" onPress={() => go('/p/notifikasi')} />
      </Row>

      {!kycOk ? (
        <Card row outline="primary" style={styles.mb12} onPress={() => go('/p/kyc')}>
          <ListIc icon={ShieldAlert} bg="primary50" color="primary" />
          <Grow>
            <Txt v="small" w={700}>
              {player.kyc?.status === 'ditolak' ? 'Verifikasi ditolak' : 'Verifikasi identitas dulu'}
            </Txt>
            <Txt v="xs" color="ink2" strut>
              {player.kyc?.status === 'ditolak' ? player.kyc.note : 'Saat ini kamu hanya bisa melihat quest. Verifikasi KTP + selfie untuk mulai ambil quest.'}
            </Txt>
          </Grow>
          <ChevronRight size={18} color={colors.muted} />
        </Card>
      ) : null}

      {/* Saldo */}
      <Hero>
        <Txt v="small" w={700} color="ink2">
          Saldo reward
        </Txt>
        <Row between style={styles.mt4}>
          <Txt size={28} w={800} ls={-0.02}>
            {rupiah(fin.balance)}
          </Txt>
          <Button title="Tarik" size="sm" iconRight={ArrowUpRight} iconSize={15} onPress={() => go('/p/tarik')} />
        </Row>
        <Row gap={8} style={styles.mt16}>
          <Glass style={styles.flex}>
            <Txt v="xs" color="ink2">
              Bulan ini
            </Txt>
            <Txt w={700}>{rupiahSingkat(fin.thisMonth)}</Txt>
          </Glass>
          <Glass style={styles.flex}>
            <Txt v="xs" color="ink2">
              Pending
            </Txt>
            <Txt w={700}>{rupiahSingkat(fin.pending)}</Txt>
          </Glass>
        </Row>
      </Hero>

      {/* Level */}
      <Card style={styles.mt12} onPress={() => go('/p/level')}>
        <Row between>
          <Row gap={6} style={styles.shrink}>
            <Tier xp={player.xp} />
            <Txt v="px" size={12.5}>
              {ribuan(player.xp)} XP
            </Txt>
          </Row>
          {next ? (
            <Txt v="xs" w={700} color="muted" style={styles.shrink}>
              {ribuan(next.min - player.xp)} XP lagi ke {next.emoji} {next.name}
            </Txt>
          ) : (
            <Txt v="xs" w={700} color="teal">
              Level tertinggi!
            </Txt>
          )}
        </Row>
        <View style={styles.mt12}>
          <ProgressBar value={player.xp - lvl.min} max={(next?.min || player.xp) - lvl.min || 1} pixel variant="teal" />
        </View>
        <Row between style={styles.mt8}>
          <Txt v="xs" w={700} color="muted">
            Reputasi {player.reputation}/100
          </Txt>
          {locked.length > 0 && next ? (
            <Row gap={4} style={styles.shrink}>
              <Ic icon={Lock} size={12} color="primary" />
              <Txt v="xs" w={700} color="primary" style={styles.shrink}>
                {locked.filter((q) => q.minLevel === next.id).length} quest menunggu di {next.name}
              </Txt>
            </Row>
          ) : null}
        </Row>
      </Card>

      {/* Daily & streak */}
      <Card style={styles.mt12}>
        <Row between>
          <Row gap={6}>
            <Flame size={17} color={colors.warning} />
            <Txt v="small" w={700}>
              Streak {streak.days} hari
            </Txt>
          </Row>
          <Badge tone={streak.bonus ? 'success' : 'warning'}>{streak.bonus ? `Bonus +${RULES.streakBonusXp} XP aktif` : `${Math.min(streak.total, RULES.streakQuests)}/${RULES.streakQuests} quest sempurna`}</Badge>
        </Row>
        {!streak.bonus ? (
          <View style={styles.mt8}>
            <ProgressBar value={streak.total} max={RULES.streakQuests} thin />
          </View>
        ) : null}
        <View style={styles.divider} />
        <Txt v="xs" w={700} color="muted" style={styles.missions}>
          MISI HARIAN
        </Txt>
        <Divided dashed>
          {state.dailies.map((d) => (
            <CheckRow key={d.id} state={d.done ? 'ok' : 'wait'} icon={d.done ? <Check size={13} strokeWidth={3} color={colors.success} /> : null} right={<XpTag xp={d.xp} />}>
              <Txt color={d.done ? 'muted' : undefined} style={d.done && styles.strike}>
                {d.title}
              </Txt>
            </CheckRow>
          ))}
        </Divided>
      </Card>

      {/* Undangan */}
      {invites.length > 0 ? (
        <>
          <SectionHead title="✉️ Undangan Khusus" />
          <Stack>
            {invites.map((i) => {
              const q = state.quests.find((x) => x.id === i.questId)!;
              return (
                <Card key={i.id} row outline="teal" onPress={() => go(`/p/quest/${q.id}`)}>
                  <ListIc icon={Mail} bg="teal50" color="teal" iconSize={19} />
                  <Grow>
                    <Txt v="xs" w={700} color="muted" strut>
                      {brandOf(q).name} mengundangmu
                    </Txt>
                    <Txt v="small" w={700} numberOfLines={1}>
                      {q.title}
                    </Txt>
                  </Grow>
                  <Txt v="small" w={700}>
                    {rupiahSingkat(q.reward)}
                  </Txt>
                </Card>
              );
            })}
          </Stack>
        </>
      ) : null}

      {/* Quest berjalan */}
      {ongoing.length > 0 ? (
        <>
          <SectionHead title="Lanjutkan Quest" action="Lihat semua" onAction={() => router.navigate('/p/quest')} />
          <Stack>
            {ongoing.slice(0, 2).map((p) => {
              const q = state.quests.find((x) => x.id === p.questId)!;
              const done = p.progress.filter(Boolean).length;
              return (
                <Card key={p.id} onPress={() => go(`/p/kerja/${p.id}`)}>
                  <Row>
                    <QuestCover quest={q} size={42} />
                    <Grow>
                      <Txt size={14} w={700} numberOfLines={1}>
                        {q.title}
                      </Txt>
                      <Row gap={4} style={styles.mt4}>
                        {p.status === 'ditolak' ? (
                          <Txt v="xs" w={700} color="danger">
                            ✕ Ditolak — kirim ulang
                          </Txt>
                        ) : (
                          <>
                            <Ic icon={Clock} size={12} color="muted" />
                            <Txt v="xs" w={700} color="muted">
                              Slot terkunci · {labelSisaHari(q.endDate)}
                            </Txt>
                          </>
                        )}
                      </Row>
                    </Grow>
                    <ChevronRight size={18} color={colors.muted} />
                  </Row>
                  <Row gap={10} style={styles.mt12}>
                    <Grow>
                      <ProgressBar value={done} max={p.progress.length} variant="success" thin />
                    </Grow>
                    <Txt v="xs" w={700}>
                      {done}/{p.progress.length} tugas
                    </Txt>
                  </Row>
                </Card>
              );
            })}
          </Stack>
        </>
      ) : null}

      {/* Terdekat */}
      {nearby.length > 0 ? (
        <>
          <SectionHead title="📍 Di Sekitarmu" action="Lihat peta" onAction={() => go('/p/jelajah?mode=peta')} />
          <HScroll snap={cardW + 12}>
            {nearby.map((q) => (
              <QuestFeatureCard key={q.id} quest={q} />
            ))}
          </HScroll>
        </>
      ) : null}

      {/* Target */}
      {t ? (
        <Card row style={styles.mt16} onPress={() => go('/p/target')}>
          <Txt size={26}>{t.emoji}</Txt>
          <Grow>
            <Row between>
              <Row gap={4} style={styles.shrink}>
                <Target size={13} color={colors.teal} />
                <Txt v="small" w={700} style={styles.shrink}>
                  {t.name}
                </Txt>
              </Row>
              <Txt v="xs" w={700} color="primary">
                {tPct}%
              </Txt>
            </Row>
            <View style={styles.mt8}>
              <ProgressBar value={fin.targetSaved} max={t.amount} thin />
            </View>
          </Grow>
          <ChevronRight size={18} color={colors.muted} />
        </Card>
      ) : null}

      {/* Untukmu */}
      <SectionHead title="🎯 Sesuai Minatmu" action="Jelajah" onAction={() => router.navigate('/p/jelajah')} />
      <Stack>
        {(forYou.length ? forYou : reachable).slice(0, 3).map((q) => (
          <QuestCard key={q.id} quest={q} lockable />
        ))}
      </Stack>

      {/* Terkunci */}
      {locked.length > 0 ? (
        <>
          <SectionHead title="🔒 Target Berikutnya" action="Syarat level" onAction={() => go('/p/level')} />
          <Stack>
            {locked.slice(0, 2).map((q) => (
              <QuestCard key={q.id} quest={q} lockable showSlots={false} />
            ))}
          </Stack>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 12, paddingBottom: 16 },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mb12: { marginBottom: 12 },
  divider: { height: 1, backgroundColor: colors.line, marginTop: 12 },
  missions: { marginTop: 8, marginBottom: 8 },
  strike: { textDecorationLine: 'line-through' },
});
