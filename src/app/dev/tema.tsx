/**
 * Dev-only theme sheet: every token, the type scale, the hero pattern and all
 * button variants on one screen. scripts/compare/theme.html renders the same
 * markup with the mockup's own styles.css so the two can be compared 1:1.
 */
import { ArrowRight, Plus, Wallet } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, ButtonRow } from '@/components/ui/Button';
import { Hero } from '@/components/ui/Hero';
import { Logo } from '@/components/ui/Logo';
import { Txt } from '@/components/ui/Txt';
import { colors, radius } from '@/theme/tokens';

const SWATCHES: [string, string][] = [
  ['bg', colors.bg],
  ['surface', colors.surface],
  ['surface-2', colors.surface2],
  ['surface-3', colors.surface3],
  ['line', colors.line],
  ['ink', colors.ink],
  ['ink-2', colors.ink2],
  ['muted', colors.muted],
  ['primary', colors.primary],
  ['teal', colors.teal],
  ['success', colors.success],
  ['warning', colors.warning],
  ['danger', colors.danger],
  ['info', colors.info],
  ['bronze', colors.bronze],
  ['platinum', colors.platinum],
];

export default function ThemeSheet() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 32 }}>
      <View style={styles.topbar}>
        <Txt v="topbar" style={styles.topbarTitle}>
          Tema XON
        </Txt>
        <Logo size={18} />
      </View>

      <View style={styles.pad}>
        <Hero>
          <Txt v="small" color="ink2">
            Saldo dompet
          </Txt>
          <Txt v="h1" style={styles.mt4}>
            Rp1.250.000
          </Txt>
          <Txt v="xs" color="ink2" style={styles.mt8}>
            Fase 1 · tema & token dari styles.css
          </Txt>
        </Hero>

        <Txt v="section" style={styles.sectionHead}>
          Warna
        </Txt>
        <View style={styles.swatchGrid}>
          {SWATCHES.map(([name, hex]) => (
            <View key={name} style={styles.swatch}>
              <View style={[styles.chipColor, { backgroundColor: hex }]} />
              <Txt v="xs" w={600} color="ink2" numberOfLines={1}>
                {name}
              </Txt>
            </View>
          ))}
        </View>

        <Txt v="section" style={styles.sectionHead}>
          Tipografi
        </Txt>
        <View style={styles.card}>
          <Txt v="h1">Judul piksel</Txt>
          <Txt v="h2" style={styles.mt8}>
            Judul h2 Inter 800
          </Txt>
          <Txt v="h3" style={styles.mt8}>
            Judul h3 Inter 700
          </Txt>
          <Txt style={styles.mt8}>Teks isi 16px Inter 400</Txt>
          <Txt v="small" color="ink2" style={styles.mt8}>
            Teks kecil 12,5px warna ink-2
          </Txt>
          <Txt v="xs" color="muted" style={styles.mt8}>
            Teks xs 11,5px warna muted
          </Txt>
          <Txt v="px" size={13} color="teal" style={styles.mt8}>
            +7 XP · PIKSEL
          </Txt>
          <Txt w={700} size={13} color="teal" style={styles.mt8}>
            Lihat semua
          </Txt>
        </View>

        <Txt v="section" style={styles.sectionHead}>
          Tombol
        </Txt>
        <View style={styles.stack}>
          <Button title="Ambil Quest" block iconRight={ArrowRight} />
          <ButtonRow>
            <Button title="Teal" variant="teal" style={styles.grow} />
            <Button title="Setujui" variant="success" style={styles.grow} />
            <Button title="Tolak" variant="danger" style={styles.grow} />
          </ButtonRow>
          <ButtonRow>
            <Button title="Soft" variant="soft" style={styles.grow} />
            <Button title="Soft teal" variant="softTeal" style={styles.grow} />
          </ButtonRow>
          <ButtonRow>
            <Button title="Ghost" variant="ghost" icon={Wallet} style={styles.grow} />
            <Button title="Hapus" variant="dangerSoft" style={styles.grow} />
          </ButtonRow>
          <ButtonRow>
            <Button title="Kecil" size="sm" icon={Plus} />
            <Button title="Teal" size="sm" variant="teal" />
            <Button title="Ghost" size="sm" variant="ghost" />
            <Button title="Nonaktif" size="sm" disabled />
          </ButtonRow>
          <Button title="Tombol nonaktif" block disabled />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    minHeight: 56,
  },
  topbarTitle: { flex: 1, paddingLeft: 6 },
  pad: { paddingHorizontal: 16 },
  sectionHead: { marginTop: 24, marginBottom: 12 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  stack: { gap: 12 },
  grow: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
  },
  swatchGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: '22%', flexGrow: 1, gap: 6 },
  chipColor: { height: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.line },
});
