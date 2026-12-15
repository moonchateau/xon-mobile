/**
 * `<input class="input" type="date">` — a date field. Value is 'YYYY-MM-DD'
 * (like the mockup's input value).
 *
 * - Android: the system date dialog (DateTimePickerAndroid).
 * - iOS: the inline calendar in a sheet.
 * - Web: a real `<input type="date">`, so screenshots match the mockup.
 * @react-native-community/datetimepicker ships in Expo Go.
 */
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Calendar } from 'lucide-react-native';
import { createElement, useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { fontFamilyFor } from '@/theme/fonts';
import { colors } from '@/theme/tokens';
import { Button } from './Button';
import { Sheet } from './Overlay';
import { Ic, Txt } from './Txt';

export type DateFieldProps = {
  /** 'YYYY-MM-DD' ('' = empty). */
  value: string;
  onChange: (v: string) => void;
  /** Earliest / latest selectable day, 'YYYY-MM-DD'. */
  min?: string;
  max?: string;
  placeholder?: string;
  title?: string;
  style?: StyleProp<ViewStyle>;
};

const pad = (n: number) => String(n).padStart(2, '0');
/** Local calendar day ↔ 'YYYY-MM-DD' (no UTC shift). */
export const toYmd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromYmd = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
/** 'DD/MM/YYYY' as shown on the phone. */
const shown = (s: string) => (s ? s.split('-').reverse().join('/') : '');

export function DateField({ value, onChange, min, max, placeholder = 'Pilih tanggal', title = 'Pilih tanggal', style }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(() => (value ? fromYmd(value) : new Date()));

  if (Platform.OS === 'web') {
    return createElement('input', {
      type: 'date',
      value,
      min,
      max,
      onChange: (e: { target: { value: string } }) => onChange(e.target.value),
      style: webInput,
    });
  }

  const current = value ? fromYmd(value) : new Date();
  const bounds = { minimumDate: min ? fromYmd(min) : undefined, maximumDate: max ? fromYmd(max) : undefined };
  const openPicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        ...bounds,
        onChange: (e, d) => {
          if (e.type === 'set' && d) onChange(toYmd(d));
        },
      });
    } else {
      setDraft(current);
      setOpen(true);
    }
  };

  return (
    <>
      <Pressable onPress={openPicker} style={[styles.box, style]} accessibilityRole="button" accessibilityLabel={title}>
        <Txt size={15} color={value ? 'ink' : 'placeholder'} style={styles.grow}>
          {value ? shown(value) : placeholder}
        </Txt>
        <Ic icon={Calendar} size={18} color="muted" />
      </Pressable>
      {Platform.OS === 'ios' ? (
        <Sheet open={open} onClose={() => setOpen(false)} title={title}>
          <View style={styles.center}>
            <DateTimePicker value={draft} mode="date" display="inline" themeVariant="dark" accentColor={colors.primary} {...bounds} onChange={(_, d) => d && setDraft(d)} />
          </View>
          <Button
            block
            title="Simpan"
            onPress={() => {
              onChange(toYmd(draft));
              setOpen(false);
            }}
          />
        </Sheet>
      ) : null}
    </>
  );
}

// The mockup's `.input` on a native date input (styles.css; `color-scheme: dark` on :root).
const webInput = {
  boxSizing: 'border-box',
  width: '100%',
  height: 50,
  padding: '0 14px',
  borderRadius: 12,
  border: `1.5px solid ${colors.line}`,
  background: colors.surface2,
  color: colors.ink,
  fontFamily: fontFamilyFor(400),
  fontSize: 15,
  outline: 'none',
  colorScheme: 'dark',
  margin: 0,
};

const styles = StyleSheet.create({
  box: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface2,
  },
  grow: { flex: 1 },
  center: { alignItems: 'center', marginBottom: 12 },
});
