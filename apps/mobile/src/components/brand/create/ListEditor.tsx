import { Check, Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FileRow, Input, Txt } from '@/components/ui';
import { colors } from '@/theme/tokens';

/** BuatQuest's list editor: rows of numbered / checked items with a remove button, and an add field. */
export function ListEditor({ items, onChange, placeholder, numbered }: { items: string[]; onChange: (v: string[]) => void; placeholder: string; numbered?: boolean }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    if (!draft.trim()) return;
    onChange([...items, draft.trim()]);
    setDraft('');
  };
  return (
    <>
      {items.map((it, i) => (
        <FileRow key={i} style={styles.item}>
          <View style={[styles.marker, { backgroundColor: numbered ? colors.primary50 : colors.success50 }]}>
            {numbered ? (
              <Txt pixel size={11} w={400} color="primary">
                {i + 1}
              </Txt>
            ) : (
              <Check size={13} strokeWidth={3} color={colors.success} />
            )}
          </View>
          <Txt w={500} lh={1.45} style={styles.text}>
            {it}
          </Txt>
          <Pressable accessibilityRole="button" accessibilityLabel="Hapus" onPress={() => onChange(items.filter((_, j) => j !== i))}>
            <X size={16} color={colors.muted} />
          </Pressable>
        </FileRow>
      ))}
      <View style={styles.add}>
        <Input style={styles.text} placeholder={placeholder} value={draft} onChangeText={setDraft} onSubmitEditing={add} returnKeyType="done" submitBehavior="submit" />
        <Pressable accessibilityRole="button" accessibilityLabel="Tambah" onPress={add} style={styles.addBtn}>
          <Plus size={20} color={colors.primaryInk} />
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  item: { alignItems: 'flex-start', marginBottom: 8 },
  marker: { width: 22, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  text: { flex: 1 },
  add: { flexDirection: 'row', gap: 8 },
  addBtn: { width: 50, height: 50, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
