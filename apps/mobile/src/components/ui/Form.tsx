import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, TextInput, View, type TextStyle, type StyleProp, type TextInputInstance, type TextInputProps, type ViewStyle } from 'react-native';
import { Check, Minus, Plus, Search as SearchIcon } from 'lucide-react-native';
import type { Weight } from '@/theme/fonts';

import { fontFamilyFor } from '@/theme/fonts';
import { colors, type ColorName } from '@/theme/tokens';
import { Pressy } from './Box';
import { Sheet } from './Overlay';
import { Ic, Inherit, Txt, type IconComponent, isTextLike } from './Txt';

/** `.field` — label above a control, optional hint below. */
export function Field({ label, hint, children, style }: { label?: ReactNode; hint?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.field, style]}>
      {label != null ? (
        <Txt size={13} w={700} style={styles.label}>
          {label}
        </Txt>
      ) : null}
      {children}
      {hint != null ? (
        <Txt size={12} w={500} color="muted" style={styles.hint}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

export type InputProps = TextInputProps & {
  /** `.input-wrap .prefix` — e.g. "Rp" or "+62". */
  prefix?: string;
  /** `.input-wrap .suffix` — e.g. "km" or "slot". */
  suffix?: string;
  error?: boolean;
  /** `textarea.input` — 100px tall, wraps. */
  multiline?: boolean;
  /** Prefix colour (muted by default; the phone field's "+62" is ink). */
  prefixColor?: ColorName;
  /** Where the text starts when there's a prefix (`.with-prefix` padding, 44 by default). */
  prefixWidth?: number;
  style?: StyleProp<ViewStyle>;
  /** Extra style for the text itself (size, letter-spacing, alignment). */
  inputStyle?: StyleProp<TextStyle>;
};

/**
 * `.input` — 50px field with the yellow focus ring. The border, background
 * and ring sit on a wrapper; the prefix ("Rp"), the text field and the suffix
 * are laid out side by side inside it. (Android doesn't reliably keep a
 * TextInput's own padding when its style changes on focus, so text could
 * slide under an overlaid prefix.) Tapping the prefix/suffix focuses the field.
 */
export function Input({ prefix, suffix, error, multiline, prefixColor = 'muted', prefixWidth = 44, style, inputStyle, onFocus, onBlur, ...rest }: InputProps) {
  const [focus, setFocus] = useState(false);
  const ref = useRef<TextInputInstance>(null);
  return (
    <Pressable
      accessible={false}
      onPress={() => ref.current?.focus()}
      style={[styles.field2, multiline ? styles.textareaBox : styles.inputBox, focus && styles.focus, error && styles.error, multiline && styles.textareaWrap, style]}>
      {prefix != null ? (
        <View style={[styles.prefixBox, { width: prefixWidth }]} pointerEvents="none">
          <Txt w={700} size={15} color={prefixColor}>
            {prefix}
          </Txt>
        </View>
      ) : null}
      <TextInput
        {...rest}
        ref={ref}
        multiline={multiline}
        placeholderTextColor={colors.placeholder}
        selectionColor={colors.primary}
        cursorColor={colors.primary}
        underlineColorAndroid="transparent"
        onFocus={(e) => {
          setFocus(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          onBlur?.(e);
        }}
        style={[styles.inputText, multiline ? styles.textarea : styles.singleLine, prefix != null && styles.noLeft, suffix != null && styles.noRight, inputStyle]}
      />
      {suffix != null ? (
        <View style={styles.suffixBox} pointerEvents="none">
          <Txt w={600} size={13} color="muted">
            {suffix}
          </Txt>
        </View>
      ) : null}
    </Pressable>
  );
}

/**
 * `.input.center` for one-time codes: big, bold, widely spaced digits
 * (`font-size: 26px; letter-spacing: .5em; font-weight: 800; height: 62px` on
 * the login screen). Keeps digits only, up to 6.
 */
export function CodeInput({
  value,
  onChange,
  size = 26,
  ls = 0.5,
  height = 62,
  w = 800,
  autoFocus,
  style,
}: {
  value: string;
  onChange: (v: string) => void;
  size?: number;
  /** letter-spacing in em */
  ls?: number;
  height?: number;
  w?: Weight;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Input
      value={value}
      onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 6))}
      maxLength={6}
      keyboardType="number-pad"
      inputMode="numeric"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      autoFocus={autoFocus}
      placeholder="••••••"
      style={[{ height }, style]}
      inputStyle={{ fontFamily: fontFamilyFor(w), fontSize: size, letterSpacing: ls * size, textAlign: 'center' }}
    />
  );
}

/**
 * `select.input` (appearance: none) — looks like an input; tapping opens a
 * sheet listing the options.
 */
export function Select<T extends string>({
  value,
  options,
  placeholder,
  title,
  onChange,
  style,
}: {
  value: T | '';
  options: readonly T[] | readonly { value: T; label: string }[];
  placeholder: string;
  title?: string;
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const [open, setOpen] = useState(false);
  const opts = options.map((o) => (typeof o === 'string' ? { value: o as T, label: o as string } : o));
  const current = opts.find((o) => o.value === value);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title ?? placeholder}
        onPress={() => setOpen(true)}
        style={[styles.field2, styles.inputBox, styles.selectBox, open && styles.focus, style]}>
        <Txt size={15} numberOfLines={1} style={styles.flex}>
          {current ? current.label : placeholder}
        </Txt>
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        {opts.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => {
                onChange(o.value);
                setOpen(false);
              }}
              style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}>
              <Txt size={15} w={on ? 700 : 500} color={on ? 'primary' : 'ink'} style={styles.flex}>
                {o.label}
              </Txt>
              {on ? <Check size={18} strokeWidth={3} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </Sheet>
    </>
  );
}

/** `.search` — search box with a leading magnifier; `right` holds e.g. a clear button. */
export function Search({ style, right, ...rest }: TextInputProps & { style?: StyleProp<ViewStyle>; right?: ReactNode }) {
  return (
    <View style={[styles.search, style]}>
      <SearchIcon size={18} color={colors.muted} />
      <TextInput {...rest} placeholderTextColor={colors.placeholder} selectionColor={colors.primary} cursorColor={colors.primary} style={styles.searchInput} />
      {right}
    </View>
  );
}

/** `.stepper` — − value + control. */
export function Stepper({ value, onDec, onInc, style }: { value: ReactNode; onDec: () => void; onInc: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.stepper, style]}>
      <StepBtn icon={Minus} label="Kurangi" onPress={onDec} />
      <Txt w={800} size={16} center style={styles.stepVal}>
        {value}
      </Txt>
      <StepBtn icon={Plus} label="Tambah" onPress={onInc} />
    </View>
  );
}

function StepBtn({ icon: Icon, label, onPress }: { icon: IconComponent; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.stepBtn, pressed && styles.stepBtnOn]}>
      <Icon size={20} color={colors.primary} />
    </Pressable>
  );
}

/** `.select-tile` — option tile (use inside `<Grid cols={2|3} gap={8}>`). */
export function SelectTile({ active, disabled, onPress, icon, children, style }: { active?: boolean; disabled?: boolean; onPress?: () => void; icon?: ReactNode; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressy
      onPress={onPress}
      disabled={disabled}
      pressedScale={1}
      accessibilityState={{ selected: !!active, disabled: !!disabled }}
      style={[styles.tile, active && styles.tileOn, disabled && styles.off, style]}>
      <Inherit size={13} w={600} color={active ? 'primary' : 'ink2'}>
        {icon}
        {isTextLike(children) ? <Txt style={styles.flex}>{children}</Txt> : children}
      </Inherit>
    </Pressy>
  );
}

/**
 * `.upload` — dashed capture / upload button (yellow, or `teal`): optional
 * icon on its own line, a bold label and an optional smaller note.
 */
export function Upload({ tone = 'primary', icon, iconSize = 26, note, onPress, children, style }: { tone?: 'primary' | 'teal'; icon?: IconComponent; iconSize?: number; note?: ReactNode; onPress?: () => void; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const teal = tone === 'teal';
  return (
    <Pressy onPress={onPress} pressedScale={1} style={[styles.upload, teal && styles.uploadTeal, style]}>
      <Inherit size={14} w={700} color={teal ? 'teal' : 'primary'}>
        {icon ? (
          // An inline SVG with margin-bottom 4 sits on the baseline; the 14px font's descent adds 3px.
          <View style={styles.uploadIc}>
            <Ic icon={icon} size={iconSize} />
          </View>
        ) : null}
        {isTextLike(children) ? <Txt center>{children}</Txt> : children}
        {note != null ? (
          <Txt size={11.5} w={500} center style={styles.uploadNote}>
            {note}
          </Txt>
        ) : null}
      </Inherit>
    </Pressy>
  );
}

/** `.file-row` — an attached file. */
export function FileRow({ icon, children, right, style }: { icon?: IconComponent; children?: ReactNode; right?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.fileRow, style]}>
      <Inherit size={13} w={600}>
        {icon ? <Ic icon={icon} size={18} /> : null}
        {isTextLike(children) ? (
          <Txt numberOfLines={1} style={styles.flex}>
            {children}
          </Txt>
        ) : (
          children
        )}
        {right}
      </Inherit>
    </View>
  );
}

/** `.toggle` — iOS-style switch (teal when on), knob slides in 0.2s. */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label?: string }) {
  const v = useState(() => new Animated.Value(on ? 1 : 0))[0];
  useEffect(() => {
    Animated.timing(v, { toValue: on ? 1 : 0, duration: 200, useNativeDriver: false }).start();
  }, [on, v]);
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onChange}
      style={styles.toggleHit}>
      <Animated.View style={[styles.toggle, { backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: [colors.surface3, colors.teal] }) }]}>
        <Animated.View
          style={[
            styles.knob,
            {
              left: v.interpolate({ inputRange: [0, 1], outputRange: [3, 21] }),
              backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: [colors.ink2, colors.white] }),
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

/** `.checkbox` — 24px square, green with a check when on. */
export function Checkbox({ on }: { on: boolean }) {
  return <View style={[styles.checkbox, on && styles.checkboxOn]}>{on ? <Check size={15} strokeWidth={3} color={colors.successInk} /> : null}</View>;
}

/**
 * `.check-item` — a checkbox row. Strings become `.txt` (14px semibold;
 * struck through when `done`). Wrap several in `<Divided>` for the separators.
 */
export function CheckItem({ on, done, onPress, children, textStyle }: { on: boolean; done?: boolean; onPress?: () => void; children: ReactNode; textStyle?: { size?: number; w?: 500 | 600 } }) {
  const body =
    isTextLike(children) ? (
      <Txt
        size={textStyle?.size ?? 14}
        w={textStyle?.w ?? 600}
        lh={1.45}
        color={done ? 'muted' : undefined}
        style={[styles.checkTxt, done && styles.strike]}>
        {children}
      </Txt>
    ) : (
      children
    );
  const inner = (
    <>
      <Checkbox on={on} />
      {body}
    </>
  );
  if (!onPress) return <View style={styles.checkItem}>{inner}</View>;
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={styles.checkItem}>
      {inner}
    </Pressable>
  );
}

/** `.radio` */
export function Radio({ on }: { on: boolean }) {
  return <View style={[styles.radio, on && styles.radioOn]}>{on ? <View style={styles.radioDot} /> : null}</View>;
}

const inputText = { fontFamily: fontFamilyFor(400), fontSize: 15, color: colors.ink };
/** Web only: the mockup's `outline: none` (RN's types don't list `none`, Chrome draws a focus ring for `auto`). */
const noOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as TextStyle;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  field: { marginBottom: 16 },
  label: { marginBottom: 7 },
  hint: { marginTop: 6 },
  // The `.input` box: border, background, focus ring.
  field2: { flexDirection: 'row', borderRadius: 12, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface2 },
  inputBox: { height: 50, alignItems: 'center' },
  textareaBox: { minHeight: 100, alignItems: 'stretch' },
  // A <textarea> sits on the text baseline, leaving the 16px font's descent (~4px) below it.
  textareaWrap: { marginBottom: 4 },
  inputText: { ...inputText, flex: 1, minWidth: 0, margin: 0, borderWidth: 0, backgroundColor: 'transparent', ...noOutline },
  // CSS padding 0 14px inside the 1.5px border.
  singleLine: { height: '100%', paddingVertical: 0, paddingLeft: 14, paddingRight: 14 },
  textarea: { paddingTop: 12, paddingBottom: 12, paddingLeft: 14, paddingRight: 14, lineHeight: 22.5, textAlignVertical: 'top' },
  noLeft: { paddingLeft: 0 },
  noRight: { paddingRight: 8 },
  // Prefix at 14px from the outer edge, text at 44px inside the border (`.with-prefix`).
  prefixBox: { width: 44, paddingLeft: 12.5, alignSelf: 'center' },
  // Suffix at 14px from the outer edge.
  suffixBox: { paddingRight: 12.5, alignSelf: 'center' },
  selectBox: { paddingHorizontal: 12.5 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  optionPressed: { opacity: 0.7 },
  focus: { borderColor: colors.primary, boxShadow: `0px 0px 0px 4px ${colors.primary50}` },
  error: { borderColor: colors.danger },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  searchInput: { ...inputText, fontSize: 14.5, flex: 1, minWidth: 0, height: '100%', paddingVertical: 0, paddingHorizontal: 0, ...noOutline },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: 12,
    backgroundColor: colors.surface2,
    height: 50,
    overflow: 'hidden',
  },
  stepBtn: { width: 50, height: '100%', alignItems: 'center', justifyContent: 'center' },
  stepBtnOn: { backgroundColor: colors.primary50 },
  stepVal: { flex: 1 },
  tile: {
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tileOn: { borderColor: colors.primary, backgroundColor: colors.primary50 },
  off: { opacity: 0.4 },
  upload: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.primary100,
    backgroundColor: colors.primary50,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
  },
  uploadIc: { marginBottom: 7 },
  uploadNote: { opacity: 0.8 },
  uploadTeal: { borderColor: colors.teal300, backgroundColor: colors.teal50 },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.surface2,
  },
  toggleHit: { flexShrink: 0 },
  toggle: { width: 46, height: 28, borderRadius: 14 },
  knob: { position: 'absolute', top: 3, width: 22, height: 22, borderRadius: 11 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.control,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkboxOn: { backgroundColor: colors.success, borderColor: colors.success },
  checkItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 12 },
  checkTxt: { flex: 1, paddingTop: 1 },
  strike: { textDecorationLine: 'line-through' },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.control,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioOn: { borderColor: colors.primary },
  radioDot: { width: 11, height: 11, borderRadius: 5.5, backgroundColor: colors.primary },
});
