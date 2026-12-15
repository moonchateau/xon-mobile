/**
 * Port of src/screens/player/Jelajah.jsx — search, category chips, sort and
 * filter sheet, list mode and (simulated) map mode. `kat`, `urut` and `mode`
 * live in the URL, like the mockup (Beranda links here with them).
 */
import { router, useLocalSearchParams } from 'expo-router';
import { List, Map, SlidersHorizontal, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FilterSheet, NO_FILTERS, URUTAN, type Filters, type Urut } from '@/components/explore/FilterSheet';
import { QuestCard } from '@/components/quest/QuestCard';
import { Badge, Chip, Chips, Empty, MapView, Rise, Row, Screen, Search, Stack, Txt } from '@/components/ui';
import { KATEGORI, levelIdx, levelOf } from '@xon/shared/mock';
import { useMe, useQuestHelpers, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { rupiahSingkat } from '@xon/shared/format';

type Mode = 'daftar' | 'peta';

export default function Jelajah() {
  const { state } = useStore();
  const { player } = useMe();
  const { myParticipation, brandOf, filled } = useQuestHelpers();
  const params = useLocalSearchParams<{ kat?: string; urut?: string; mode?: string }>();
  const [q, setQ] = useState('');
  const [sheet, setSheet] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [f, setF] = useState<Filters>(NO_FILTERS);
  const kat = params.kat || 'semua';
  const urut = (URUTAN.some((u) => u.id === params.urut) ? params.urut : 'terdekat') as Urut;
  const mode: Mode = params.mode === 'peta' ? 'peta' : 'daftar';
  const myLvl = levelIdx(levelOf(player.xp).id);

  const setParam = (k: 'kat' | 'urut' | 'mode', v: string, def: string) => router.setParams({ [k]: !v || v === def ? undefined : v });

  const list = useMemo(() => {
    let r = state.quests.filter((x) => x.status === 'aktif' && !brandOf(x).blocked);
    if (kat !== 'semua') r = r.filter((x) => x.category === kat);
    if (f.jarak === 'online') r = r.filter((x) => x.online);
    else if (f.jarak !== 'semua') r = r.filter((x) => !x.online && x.distanceKm != null && x.distanceKm <= Number(f.jarak));
    if (f.reward) r = r.filter((x) => x.reward >= f.reward);
    if (f.durasi === '30') r = r.filter((x) => x.durationMin <= 30);
    if (f.durasi === '120') r = r.filter((x) => x.durationMin <= 120);
    if (f.durasi === 'long') r = r.filter((x) => x.durationMin > 120);
    if (f.level === 'bisa') r = r.filter((x) => levelIdx(x.minLevel) <= myLvl);
    else if (f.level !== 'semua') r = r.filter((x) => x.minLevel === f.level);
    if (q.trim()) {
      const s = q.toLowerCase();
      r = r.filter((x) => x.title.toLowerCase().includes(s) || brandOf(x).name.toLowerCase().includes(s));
    }
    const dist = (x: (typeof r)[number]) => (x.online ? 999 : (x.distanceKm ?? 500));
    const time = (d: string) => new Date(d).getTime();
    const sorters = {
      terdekat: (a: (typeof r)[number], b: (typeof r)[number]) => dist(a) - dist(b),
      reward: (a: (typeof r)[number], b: (typeof r)[number]) => b.reward - a.reward,
      tenggat: (a: (typeof r)[number], b: (typeof r)[number]) => time(a.endDate) - time(b.endDate),
      terbaru: (a: (typeof r)[number], b: (typeof r)[number]) => time(b.createdAt) - time(a.createdAt),
    };
    return [...r].sort(sorters[urut]);
  }, [state.quests, kat, q, urut, f, brandOf, myLvl]);

  const activeFilters = [f.jarak !== 'semua', f.reward > 0, f.durasi !== 'semua', f.level !== 'semua'].filter(Boolean).length;
  const mapPins = list
    .filter((x) => x.mapPos)
    .map((x) => ({ id: x.id, x: x.mapPos!.x, y: x.mapPos!.y, label: rupiahSingkat(x.reward).replace('Rp', ''), dim: levelIdx(x.minLevel) > myLvl }));
  const selQuest = list.find((x) => x.id === sel);

  return (
    <Screen bottom="nav" pad>
      <Row between style={styles.head}>
        <View>
          <Txt v="h1">Jelajah Quest</Txt>
          <Txt v="small" color="muted" style={styles.mt4}>
            📍 {player.city || 'Jakarta'} · {list.length} quest
          </Txt>
        </View>
        <View style={styles.tabs}>
          <ModeTab icon={List} label="Daftar" on={mode === 'daftar'} onPress={() => setParam('mode', 'daftar', 'daftar')} />
          <ModeTab icon={Map} label="Peta" on={mode === 'peta'} onPress={() => setParam('mode', 'peta', 'daftar')} />
        </View>
      </Row>

      <Row gap={8}>
        <Search
          style={styles.grow}
          placeholder="Cari quest atau brand…"
          value={q}
          onChangeText={setQ}
          right={
            q ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Hapus" onPress={() => setQ('')}>
                <X size={16} color={colors.muted} />
              </Pressable>
            ) : null
          }
        />
        <Pressable accessibilityRole="button" accessibilityLabel="Filter" onPress={() => setSheet(true)} style={styles.filterBtn}>
          <SlidersHorizontal size={19} color={colors.ink} />
          {activeFilters > 0 ? <View style={styles.dot} /> : null}
        </Pressable>
      </Row>

      <Chips>
        <Chip active={kat === 'semua'} onPress={() => setParam('kat', 'semua', 'semua')}>
          Semua
        </Chip>
        {KATEGORI.map((k) => (
          <Chip key={k.id} active={kat === k.id} onPress={() => setParam('kat', k.id, 'semua')}>
            {`${k.emoji} ${k.label}`}
          </Chip>
        ))}
      </Chips>

      {mode === 'peta' ? (
        <>
          <View style={styles.mt12}>
            <MapView pins={mapPins} selected={sel} onSelect={setSel} tall legend="● Kamu · angka = reward (rb)" />
          </View>
          {selQuest ? (
            <Rise key={sel} style={styles.mt12}>
              <QuestCard quest={selQuest} lockable />
            </Rise>
          ) : (
            <Txt v="small" color="muted" center style={styles.mt12}>
              Ketuk pin untuk melihat quest. Quest online tidak tampil di peta.
            </Txt>
          )}
        </>
      ) : (
        <>
          <Row between style={styles.listHead}>
            <Txt v="small" w={700} color="muted">
              {list.length} quest ditemukan
            </Txt>
            <Pressable accessibilityRole="button" onPress={() => setSheet(true)}>
              <Txt v="small" w={700} color="teal">
                {URUTAN.find((u) => u.id === urut)!.label} ▾
              </Txt>
            </Pressable>
          </Row>
          {list.length === 0 ? (
            <Empty emoji="🔍" title="Quest tidak ditemukan" text="Coba ubah kata kunci atau filter." />
          ) : (
            <Stack>
              {list.map((x) => {
                const mine = myParticipation(x.id);
                const full = filled(x) >= x.slots;
                return <QuestCard key={x.id} quest={x} lockable right={mine ? <Badge tone="teal">Diambil</Badge> : full ? <Badge tone="neutral">Penuh</Badge> : null} />;
              })}
            </Stack>
          )}
        </>
      )}

      <FilterSheet open={sheet} onClose={() => setSheet(false)} urut={urut} onUrut={(u) => setParam('urut', u, 'terdekat')} f={f} onF={setF} count={list.length} />
    </Screen>
  );
}

/** Icon-only `.tab` (42×34) of the list / map switch. */
function ModeTab({ icon: Icon, label, on, onPress }: { icon: typeof List; label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress} style={[styles.modeTab, on && styles.modeTabOn]}>
      <Icon size={17} color={on ? colors.ink : colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  mt4: { marginTop: 4 },
  mt12: { marginTop: 12 },
  head: { paddingTop: 14, paddingBottom: 12 },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 3, gap: 4 },
  modeTab: { width: 42, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  modeTabOn: { backgroundColor: colors.surface3 },
  filterBtn: { width: 48, height: 48, borderRadius: 12, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 8, right: 9, width: 9, height: 9, borderRadius: 4.5, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.surface2 },
  listHead: { marginTop: 16, marginBottom: 12 },
});
