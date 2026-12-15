/** Shortcut tile of the Brand home grid (`.cat` with a 46px tinted icon square). */
import { Pressable, StyleSheet, View } from 'react-native';

import { Ic, Txt, type IconComponent } from '@/components/ui';
import { colors } from '@/theme/tokens';

export type Shortcut = { icon: IconComponent; label: string; to: string; color: string };

export function ShortcutCard({ icon, label, color, onPress }: Shortcut & { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.cat}>
      <View style={styles.ic}>
        <Ic icon={icon} size={21} color={color} />
      </View>
      <Txt size={11} w={600} color="ink2" lh={1.25} center>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cat: { flex: 1, alignItems: 'center', gap: 6 },
  ic: { width: 46, height: 46, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
});
