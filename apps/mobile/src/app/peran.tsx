/**
 * Port of src/screens/auth/PilihPeran.jsx. The mockup's "Masuk sebagai Admin
 * XON" link is left out: Admin XON is a separate web app.
 */
import { router, type Href } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DevLongPress } from '@/components/dev/DevTrigger';
import { Button, Logo, Pressy, Radio, Screen, Stack, Txt } from '@/components/ui';
import type { AppRole } from '@/navigation/routes';
import { colors } from '@/theme/tokens';

const ROLES: { id: AppRole; emoji: string; title: string; text: string }[] = [
  { id: 'player', emoji: '🎮', title: 'Saya Player', text: 'Ambil quest dari brand, kirim bukti, kumpulkan XP, dan tarik reward ke e-wallet/bank.' },
  { id: 'brand', emoji: '🏢', title: 'Saya Brand', text: 'Buat quest, danai escrow, dan tinjau bukti dari player terverifikasi.' },
];

export default function PilihPeran() {
  const [role, setRole] = useState<AppRole>('player');
  const insets = useSafeAreaInsets();
  return (
    <Screen scroll={false}>
      <View style={styles.top}>
        <DevLongPress style={styles.logo}>
          <Logo size={36} />
        </DevLongPress>
        <Txt v="h1" style={styles.mt24}>
          Halo! 👋
        </Txt>
        <Txt color="ink2" lh={1.55} style={styles.mt8}>
          Kamu mau bergabung di XON sebagai apa?
        </Txt>
        <Stack style={styles.mt24}>
          {ROLES.map((r) => {
            const on = role === r.id;
            return (
              <Pressy
                key={r.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => setRole(r.id)}
                pressedScale={0.985}
                style={[styles.card, on && styles.cardOn]}>
                <View style={styles.em}>
                  <Txt size={28}>{r.emoji}</Txt>
                </View>
                <View style={styles.grow}>
                  <Txt v="h3">{r.title}</Txt>
                  <Txt v="small" color="ink2" lh={1.45} style={styles.mt4}>
                    {r.text}
                  </Txt>
                </View>
                <Radio on={on} />
              </Pressy>
            );
          })}
        </Stack>
      </View>
      <View style={[styles.pad, { paddingBottom: 20 + insets.bottom }]}>
        <Button block title="Lanjutkan" iconRight={ArrowRight} onPress={() => router.push(`/masuk/${role}` as Href)} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flex: 1, paddingHorizontal: 16, paddingTop: 32 },
  logo: { alignSelf: 'flex-start' },
  pad: { paddingHorizontal: 16 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 16,
    backgroundColor: colors.surface,
  },
  cardOn: { borderColor: colors.primary, backgroundColor: colors.primary50 },
  em: { width: 56, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2 },
  grow: { flex: 1, minWidth: 0 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt24: { marginTop: 24 },
});
