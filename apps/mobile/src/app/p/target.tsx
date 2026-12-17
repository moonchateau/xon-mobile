/** Port of src/screens/player/Target.jsx — savings target with a progress ring, milestones and a plan. */
import { router } from 'expo-router';
import { CalendarDays, Lightbulb, Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { QuestCard } from '@/components/quest/QuestCard';
import { Banner, Button, Card, Chip, Chips, DateField, Empty, Field, Grid, Grow, IconButton, Ic, InfoTile, Input, ListIc, Ring, Row, Screen, SectionHead, Sheet, Stack, TopBar, Txt } from '@/components/ui';
import type { SavingTarget } from '@xon/shared/types';
import { useMe, usePlayerFinance, useQuestHelpers, useStore } from '@/store/AppStore';
import { colors, scene } from '@/theme/tokens';
import { angka, hariIni, ribuan, rupiah, rupiahSingkat, sisaHari, tanggal, toInputDate } from '@xon/shared/format';

const EMOJIS = ['💻', '📱', '🏍️', '✈️', '🏠', '🎓', '💍', '🛟', '🎮', '📷'];

function TargetForm({ initial, onSave }: { initial?: SavingTarget; onSave: (t: SavingTarget) => void }) {
  const [emoji, setEmoji] = useState(initial?.emoji || '🎯');
  const [name, setName] = useState(initial?.name || '');
  const [amount, setAmount] = useState(initial?.amount || 0);
  const [deadline, setDeadline] = useState(toInputDate(initial?.deadline || hariIni(90)));
  return (
    <>
      <Txt v="small" w={700} style={styles.pickLabel}>
        Pilih ikon
      </Txt>
      {/* Plain fixed-size tiles: Android stretched the press-animated ones (size split over two views) in a wrapping row. */}
      <View style={styles.emojiGrid}>
        {EMOJIS.map((e) => (
          <Pressable key={e} accessibilityRole="button" accessibilityLabel={`Ikon ${e}`} onPress={() => setEmoji(e)} style={[styles.emoji, emoji === e && styles.emojiOn]}>
            <Txt size={22}>{e}</Txt>
          </Pressable>
        ))}
      </View>
      <Field label="Nama target" style={styles.mt16}>
        <Input placeholder="Contoh: Beli motor, Dana darurat" value={name} onChangeText={setName} />
      </Field>
      <Field label="Nominal target">
        <Input prefix="Rp" keyboardType="number-pad" placeholder="0" value={amount ? ribuan(amount) : ''} onChangeText={(v) => setAmount(angka(v))} />
      </Field>
      <Chips style={styles.amountChips}>
        {[1000000, 3000000, 5000000, 10000000].map((v) => (
          <Chip key={v} active={amount === v} onPress={() => setAmount(v)}>
            {rupiahSingkat(v)}
          </Chip>
        ))}
      </Chips>
      <Field label="Tenggat waktu">
        <DateField value={deadline} min={toInputDate(hariIni(1))} onChange={setDeadline} title="Tenggat waktu" />
      </Field>
      <Button
        block
        title="Simpan Target"
        disabled={!name.trim() || amount < 10000 || !deadline}
        onPress={() => onSave({ emoji, name: name.trim(), amount, deadline: new Date(deadline).toISOString(), createdAt: initial?.createdAt || new Date().toISOString() })}
      />
    </>
  );
}

export default function Target() {
  const { state, api, attempt, showToast } = useStore();
  const { playerId } = useMe();
  const fin = usePlayerFinance();
  const { canTake, brandOf } = useQuestHelpers();
  const [edit, setEdit] = useState(false);
  const t = fin.target;

  const save = async (target: SavingTarget) => {
    if (!(await attempt(api.setTarget({ playerId, target })))) return;
    setEdit(false);
    showToast('Target keuangan disimpan');
  };

  if (!t)
    return (
      <Screen topBar={<TopBar title="Target Keuangan" />}>
        <Empty
          emoji="🎯"
          title="Belum ada target"
          text="Pasang target supaya kamu tahu berapa quest yang perlu diselesaikan untuk mewujudkannya."
          action={<Button title="Buat Target" onPress={() => setEdit(true)} />}
        />
        <Sheet open={edit} onClose={() => setEdit(false)} title="Buat target baru">
          <TargetForm onSave={save} />
        </Sheet>
      </Screen>
    );

  const saved = fin.targetSaved;
  const pct = Math.min(100, Math.round((saved / t.amount) * 100));
  const remaining = Math.max(0, t.amount - saved);
  const days = Math.max(1, sisaHari(t.deadline));
  const weeks = Math.max(1, Math.ceil(days / 7));
  const perWeek = remaining / weeks;
  const questsLeft = Math.ceil(remaining / fin.avgPay);
  const onTrack = perWeek <= fin.avgPay * 1.5;
  const suggestions = state.quests
    .filter((q) => canTake(q).ok && !brandOf(q).blocked)
    .sort((a, b) => b.reward - a.reward)
    .slice(0, 2);

  return (
    <Screen
      bottom="nav"
      topBar={<TopBar title="Target Keuangan" right={<IconButton icon={Pencil} size={18} solid label="Ubah target" onPress={() => setEdit(true)} />} />}>
      <View style={styles.pad}>
        <Card style={styles.hero}>
          <Row style={styles.center}>
            <Ring value={saved} max={t.amount} size={164} stroke={14} gradient={scene.ring}>
              <Txt size={30}>{t.emoji}</Txt>
              <Txt v="h1" size={26}>
                {pct}%
              </Txt>
              <Txt v="xs" w={700} color="muted">
                tercapai
              </Txt>
            </Ring>
          </Row>
          <Txt v="h2" center style={styles.mt16}>
            {t.name}
          </Txt>
          <Row gap={4} style={[styles.center, styles.mt4]}>
            <Ic icon={CalendarDays} size={14} color="muted" />
            <Txt v="small" w={700} color="muted">
              Tenggat {tanggal(t.deadline)} · {days} hari lagi
            </Txt>
          </Row>
          <Row gap={8} style={styles.mt20}>
            <InfoTile k="Terkumpul dari reward" v={<Txt color="success">{rupiah(saved)}</Txt>} style={styles.tile} />
            <InfoTile k="Target" v={rupiah(t.amount)} style={styles.tile} />
          </Row>
        </Card>

        <Card style={styles.mt12}>
          <Txt v="small" w={700} style={styles.mb12}>
            Pencapaian
          </Txt>
          <Row between>
            {[25, 50, 75, 100].map((m) => {
              const ok = pct >= m;
              return (
                <View key={m} style={styles.ms}>
                  <View style={[styles.msIc, ok ? styles.msOn : styles.msOff]}>
                    <Txt size={20}>{m === 100 ? '🏆' : m === 75 ? '🥇' : m === 50 ? '🥈' : '🥉'}</Txt>
                  </View>
                  <Txt v="xs" w={700} color={ok ? undefined : 'muted'}>
                    {m}%
                  </Txt>
                </View>
              );
            })}
          </Row>
        </Card>

        {remaining > 0 ? (
          <Card style={styles.mt12}>
            <Row style={styles.mb12}>
              <ListIc icon={Lightbulb} iconSize={19} bg="teal50" color="teal" />
              <Grow>
                <Txt v="small" w={700}>
                  Rencana mencapai target
                </Txt>
                <Txt v="xs" color="muted">
                  Berdasarkan rata-rata reward kamu ({rupiahSingkat(fin.avgPay)})
                </Txt>
              </Grow>
            </Row>
            <Grid cols={2}>
              <InfoTile k="Kekurangan" v={rupiahSingkat(remaining)} style={styles.tileBare} />
              <InfoTile k="Per minggu" v={rupiahSingkat(perWeek)} style={styles.tileBare} />
            </Grid>
            <Banner tone={onTrack ? 'success' : 'warning'} style={styles.mt12}>
              <Txt>{onTrack ? '💪' : '⚡'}</Txt>
              <Txt style={styles.flex}>
                Selesaikan <Txt w={700}>± {questsLeft} quest lagi</Txt> dalam {weeks} minggu. {onTrack ? 'Kamu di jalur yang tepat!' : 'Naik level untuk membuka quest reward lebih besar.'}
              </Txt>
            </Banner>
          </Card>
        ) : (
          <Banner tone="success" style={styles.mt12}>
            <Txt size={20}>🎉</Txt>
            <Txt style={styles.flex}>
              <Txt w={700}>Selamat! Target tercapai.</Txt> Pasang target baru yang lebih besar.
            </Txt>
          </Banner>
        )}

        {suggestions.length > 0 && remaining > 0 ? (
          <>
            <SectionHead title="Quest untuk Percepat Targetmu" />
            <Stack gap={12}>
              {suggestions.map((q) => (
                <QuestCard key={q.id} quest={q} showSlots={false} />
              ))}
            </Stack>
            <Button block variant="soft" title="Lihat quest lainnya" style={styles.mt12} onPress={() => router.push('/p/jelajah?urut=reward')} />
          </>
        ) : null}
      </View>

      <Sheet open={edit} onClose={() => setEdit(false)} title="Ubah target">
        <TargetForm initial={t} onSave={save} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16 },
  flex: { flex: 1 },
  mt4: { marginTop: 4 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mt20: { marginTop: 20 },
  mb12: { marginBottom: 12 },
  center: { justifyContent: 'center' },
  hero: { paddingTop: 24, paddingBottom: 20 },
  tile: { flex: 1 },
  tileBare: { backgroundColor: colors.surface2, borderWidth: 0 },
  pickLabel: { marginTop: 12, marginBottom: 8 },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', alignContent: 'flex-start', gap: 8 },
  emoji: { width: 46, height: 46, borderRadius: 12, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  emojiOn: { borderColor: colors.primary, backgroundColor: colors.primary50 },
  amountChips: { marginTop: -6, marginBottom: 14 },
  ms: { alignItems: 'center', gap: 6 },
  msIc: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  msOn: { backgroundColor: colors.primary50 },
  msOff: { backgroundColor: colors.surface2, opacity: 0.45, filter: 'grayscale(1)' },
});
