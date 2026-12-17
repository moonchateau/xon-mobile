import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { CheckCircle2, Info, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore, type ToastKind } from '@/store/AppStore';
import { colors, scene, shadows } from '@/theme/tokens';
import { Txt } from './Txt';

/**
 * `.sheet` — bottom sheet over a dimmed backdrop. Slides up (0.28s) on open;
 * closes instantly like the mockup. Tapping the backdrop or Android back calls `onClose`.
 */
export function Sheet({ open, onClose, title, subtitle, children }: { open: boolean; onClose: () => void; title?: ReactNode; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <Modal visible={open} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      {open ? (
        <SheetBody onClose={onClose} title={title} subtitle={subtitle}>
          {children}
        </SheetBody>
      ) : null}
    </Modal>
  );
}

function SheetBody({ onClose, title, subtitle, children }: { onClose: () => void; title?: ReactNode; subtitle?: ReactNode; children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const fade = useState(() => new Animated.Value(0))[0];
  const up = useState(() => new Animated.Value(0))[0];
  const [h, setH] = useState(0);

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 200, easing: Easing.ease, useNativeDriver: true }).start();
  }, [fade]);
  useEffect(() => {
    if (h) Animated.timing(up, { toValue: 1, duration: 280, easing: Easing.bezier(0.2, 0.9, 0.3, 1), useNativeDriver: true }).start();
  }, [h, up]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: fade }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Tutup" />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav} pointerEvents="box-none">
        <Animated.View
          onLayout={(e) => setH(e.nativeEvent.layout.height)}
          style={[
            styles.sheet,
            { maxHeight: height * 0.88, paddingBottom: 20 + insets.bottom },
            { opacity: h ? 1 : 0, transform: [{ translateY: up.interpolate({ inputRange: [0, 1], outputRange: [h || height, 0] }) }] },
          ]}>
          <View style={styles.grabber} />
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={styles.sheetScroll}>
            {title != null ? (
              <Txt size={18} w={800} style={styles.sheetTitle}>
                {title}
              </Txt>
            ) : null}
            {subtitle != null ? (
              <Txt v="small" color="muted" lh={1.5} style={styles.sheetSub}>
                {subtitle}
              </Txt>
            ) : null}
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
      {/* The sheet is a separate native window, so these are drawn here too. */}
      <BusyHost />
      <ToastHost />
    </View>
  );
}

const TOAST_ICON = {
  info: <Info size={18} color={colors.info} />,
  error: <X size={18} color={colors.danger} />,
  success: <CheckCircle2 size={18} color={colors.success} />,
} as const;

/** `.toast` — dark pill with a status icon. */
export function ToastView({ msg, kind = 'success', style }: { msg: string; kind?: ToastKind; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.toast, style]}>
      {TOAST_ICON[kind]}
      <Txt size={13.5} w={600} style={styles.toastText}>
        {msg}
      </Txt>
    </View>
  );
}

/** Shows the store's current toast near the top of the screen; rises in over 0.25s. */
export function ToastHost() {
  const { toast } = useStore();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return <RisingToast key={toast.key} msg={toast.msg} kind={toast.kind} top={insets.top + 56} />;
}

function RisingToast({ msg, kind, top }: { msg: string; kind: ToastKind; top: number }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 250, easing: Easing.ease, useNativeDriver: true }).start();
  }, [v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.toastPos, { top, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>
      <ToastView msg={msg} kind={kind} />
    </Animated.View>
  );
}

const SHOW_SPINNER_MS = 400;

/** While an `attempt` waits for the server: takes the taps, and shows a spinner when it takes a while. */
export function BusyHost() {
  const { busy } = useStore();
  return busy ? <Waiting /> : null;
}

function Waiting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SHOW_SPINNER_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <View style={[StyleSheet.absoluteFill, styles.waiting, slow && styles.backdrop]} accessibilityLabel="Memproses" accessibilityRole="progressbar">
      {slow ? <ActivityIndicator size="large" color={colors.primary} /> : null}
    </View>
  );
}

/** A small note above the tab bar while the server can't be reached: what's on screen may be old. */
export function OfflineBar() {
  const { offline, state } = useStore();
  const insets = useSafeAreaInsets();
  if (!offline || !state.auth.loggedIn) return null;
  return (
    <View pointerEvents="none" style={[styles.offline, { bottom: insets.bottom + 88 }]}>
      <Txt v="xs" w={700} color="danger" center>
        Tidak terhubung ke server · menampilkan data terakhir
      </Txt>
    </View>
  );
}

/** `.confetti` — pieces fall and spin for ~2–3s (success screens). */
export function Confetti({ count = 40 }: { count?: number }) {
  // Random once per mount, like the mockup's useMemo.
  const [pieces] = useState(() =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 600,
        dur: 1800 + Math.random() * 1600,
        color: scene.confetti[i % scene.confetti.length],
      })),
  );
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.confetti]}>
      {pieces.map((p, i) => (
        <Piece key={i} {...p} />
      ))}
    </View>
  );
}

function Piece({ left, delay, dur, color }: { left: number; delay: number; dur: number; color: string }) {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: dur, delay, easing: Easing.linear, useNativeDriver: true }).start();
  }, [t, dur, delay]);
  return (
    <Animated.View
      style={[
        styles.piece,
        {
          left: `${left}%`,
          backgroundColor: color,
          opacity: t.interpolate({ inputRange: [0, 1], outputRange: [1, 0.8] }),
          transform: [
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, 900] }) },
            { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '540deg'] }) },
          ],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  waiting: { alignItems: 'center', justifyContent: 'center', zIndex: 60 },
  offline: { position: 'absolute', alignSelf: 'center', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.page, borderWidth: 1, borderColor: colors.danger, zIndex: 50 },
  backdrop: { backgroundColor: colors.backdrop },
  kav: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderColor: colors.line,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingTop: 10,
    paddingHorizontal: 20,
  },
  sheetScroll: { flexGrow: 0 },
  grabber: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.surface3, alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { marginBottom: 4 },
  sheetSub: { marginBottom: 16 },
  toastPos: { position: 'absolute', left: 16, right: 16, zIndex: 80 },
  toast: {
    backgroundColor: colors.page,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    boxShadow: shadows.toast,
  },
  toastText: { flex: 1 },
  confetti: { overflow: 'hidden', zIndex: 2 },
  piece: { position: 'absolute', top: -12, width: 8, height: 8 },
});
