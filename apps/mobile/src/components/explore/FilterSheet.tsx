import { StyleSheet, View } from 'react-native';

import { Button, Chip, Grid, Row, SelectTile, Sheet, Txt } from '@/components/ui';
import { LEVELS } from '@xon/shared/mock';

export const URUTAN = [
  { id: 'terdekat', label: 'Terdekat' },
  { id: 'reward', label: 'Reward tertinggi' },
  { id: 'tenggat', label: 'Segera berakhir' },
  { id: 'terbaru', label: 'Terbaru' },
] as const;
export type Urut = (typeof URUTAN)[number]['id'];

const JARAK = [
  { id: 'semua', label: 'Semua' },
  { id: '1', label: '≤ 1 km' },
  { id: '5', label: '≤ 5 km' },
  { id: '15', label: '≤ 15 km' },
  { id: 'online', label: 'Online saja' },
];
const REWARD = [
  { id: 0, label: 'Semua' },
  { id: 50000, label: '≥ Rp50 rb' },
  { id: 150000, label: '≥ Rp150 rb' },
  { id: 500000, label: '≥ Rp500 rb' },
];
const DURASI = [
  { id: 'semua', label: 'Semua' },
  { id: '30', label: '≤ 30 menit' },
  { id: '120', label: '≤ 2 jam' },
  { id: 'long', label: '> 2 jam' },
];

export type Filters = { jarak: string; reward: number; durasi: string; level: string };
export const NO_FILTERS: Filters = { jarak: 'semua', reward: 0, durasi: 'semua', level: 'semua' };

const GROUPS = [
  ['Jarak', 'jarak', JARAK],
  ['Reward', 'reward', REWARD],
  ['Durasi', 'durasi', DURASI],
] as const;

const LEVEL_OPTS: { id: string; name: string; emoji?: string }[] = [{ id: 'semua', name: 'Semua' }, { id: 'bisa', name: '✓ Bisa saya ambil' }, ...LEVELS];

/** "Urutkan & Filter" sheet of Jelajah. */
export function FilterSheet({ open, onClose, urut, onUrut, f, onF, count }: { open: boolean; onClose: () => void; urut: Urut; onUrut: (u: Urut) => void; f: Filters; onF: (f: Filters) => void; count: number }) {
  return (
    <Sheet open={open} onClose={onClose} title="Urutkan & Filter">
      <Label top={12}>Urutkan</Label>
      <Grid cols={2} gap={8}>
        {URUTAN.map((u) => (
          <SelectTile key={u.id} active={urut === u.id} onPress={() => onUrut(u.id)}>
            {u.label}
          </SelectTile>
        ))}
      </Grid>
      {GROUPS.map(([label, key, opts]) => (
        <View key={key}>
          <Label top={16}>{label}</Label>
          <View style={styles.wrap}>
            {opts.map((o) => (
              <Chip key={o.id} active={f[key] === o.id} onPress={() => onF({ ...f, [key]: o.id })}>
                {o.label}
              </Chip>
            ))}
          </View>
        </View>
      ))}
      <Label top={16}>Level minimum</Label>
      <View style={styles.wrap}>
        {LEVEL_OPTS.map((l) => (
          <Chip key={l.id} active={f.level === l.id} onPress={() => onF({ ...f, level: l.id })}>
            {l.emoji ? `${l.emoji} ${l.name}` : l.name}
          </Chip>
        ))}
      </View>
      <Row style={styles.actions}>
        <Button variant="ghost" title="Reset" onPress={() => onF(NO_FILTERS)} />
        <Button title={`Tampilkan ${count} quest`} style={styles.grow} onPress={onClose} />
      </Row>
    </Sheet>
  );
}

function Label({ top, children }: { top: number; children: string }) {
  return (
    <Txt v="small" w={700} style={{ marginTop: top, marginBottom: 8 }}>
      {children}
    </Txt>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actions: { marginTop: 20 },
  grow: { flex: 1 },
});
