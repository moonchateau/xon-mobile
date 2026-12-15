/** Port of src/screens/auth/Onboarding.jsx */
import { router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DevLongPress } from '@/components/dev/DevTrigger';
import { Button, Dots, Logo, Pop, Rise, Screen, Txt } from '@/components/ui';
import { useStore } from '@/store/AppStore';
import { colors, patterns, shadows, type ColorName } from '@/theme/tokens';

type Floater = { t: string; s: Pick<TextStyle, 'top' | 'bottom' | 'left' | 'right'>; color?: ColorName };

const SLIDES: { emoji: string; title: string; text: string; floaters: Floater[] }[] = [
  {
    emoji: '🗺️',
    title: 'Temukan quest di sekitarmu',
    text: 'Lihat quest dari brand terverifikasi lewat daftar atau peta. Filter berdasarkan jarak, reward, durasi, dan level.',
    floaters: [
      { t: '📍 0,8 km · Rp50.000', s: { top: 40, left: 20 } },
      { t: 'Sisa 2 slot!', s: { bottom: 48, right: 20 }, color: 'danger' },
    ],
  },
  {
    emoji: '📸',
    title: 'Selesaikan & kirim bukti',
    text: 'Foto/video langsung dari kamera, lokasi GPS dan waktu tercatat otomatis. Reward dari escrow cair ke dompet setelah disetujui.',
    floaters: [
      { t: '✓ Radius GPS lolos', s: { top: 44, right: 20 }, color: 'success' },
      { t: '+Rp150.000', s: { bottom: 46, left: 20 }, color: 'primary' },
    ],
  },
  {
    emoji: '🏆',
    title: 'Naik level, buka quest besar',
    text: 'Kumpulkan XP dari Bronze ke Platinum, jaga streak, koleksi badge, dan buka quest dengan reward lebih besar.',
    floaters: [
      { t: '🥈 Silver → 🥇 Gold', s: { top: 42, left: 20 } },
      { t: '🔥 Streak +2 XP', s: { bottom: 50, right: 22 }, color: 'teal' },
    ],
  },
];

export default function Onboarding() {
  const [i, setI] = useState(0);
  const { api } = useStore();
  const insets = useSafeAreaInsets();
  const s = SLIDES[i];
  const last = i === SLIDES.length - 1;
  const finish = () => {
    api.completeOnboarding();
    router.replace('/peran');
  };

  return (
    <Screen scroll={false}>
      <View style={styles.head}>
        <DevLongPress>
          <Logo size={20} />
        </DevLongPress>
        {!last ? (
          <Pressable accessibilityRole="button" onPress={finish} hitSlop={8}>
            <Txt v="small" w={700} color="muted">
              Lewati
            </Txt>
          </Pressable>
        ) : null}
      </View>

      {/* `key` restarts the entry animations on every slide, like the mockup. */}
      <View key={i} style={styles.art}>
        <Pop>
          <Txt size={96}>{s.emoji}</Txt>
        </Pop>
        {s.floaters.map((f, k) => (
          <Rise key={k} delay={150 + k * 150} style={[styles.floater, f.s]}>
            <Txt v="small" w={700} color={f.color}>
              {f.t}
            </Txt>
          </Rise>
        ))}
      </View>

      <View style={styles.body}>
        <Dots count={SLIDES.length} index={i} style={styles.mb16} />
        <Rise key={'t' + i}>
          <Txt v="h1" size={22} lh={1.3} center>
            {s.title}
          </Txt>
        </Rise>
        <Rise key={'p' + i} style={styles.mt12}>
          <Txt size={14.5} lh={1.6} color="ink2" center>
            {s.text}
          </Txt>
        </Rise>
      </View>

      <View style={[styles.pad, { paddingBottom: 28 + insets.bottom }]}>
        <Button block title={last ? 'Mulai Sekarang' : 'Lanjut'} iconRight={ArrowRight} onPress={() => (last ? finish() : setI(i + 1))} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { height: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  art: {
    height: 280,
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.line,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    ...patterns.onboarding,
  },
  floater: {
    position: 'absolute',
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    boxShadow: shadows.card,
  },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 28 },
  pad: { paddingHorizontal: 16 },
  mb16: { marginBottom: 16 },
  mt12: { marginTop: 12 },
});
