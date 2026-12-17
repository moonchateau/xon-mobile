/** Port of src/screens/auth/Splash.jsx */
import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { DevLongPress } from '@/components/dev/DevTrigger';
import { Logo } from '@/components/ui/Logo';
import { Blink, Pop, Rise } from '@/components/ui/Motion';
import { Txt } from '@/components/ui/Txt';
import { homeOf } from '@/navigation/routes';
import { useStore } from '@/store/AppStore';
import { colors, patterns } from '@/theme/tokens';

export default function Splash() {
  const { state, ready } = useStore();
  const { auth } = state;

  // After 1.5s: signed in → role home, else onboarding (first run) or role choice.
  // Read once on mount, like the mockup (its effect has no dependencies), or when the
  // data source was just changed: once its data is there.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => router.replace(auth.loggedIn ? homeOf(auth.role) : auth.onboarded ? '/peran' : '/onboarding'), 1500);
    return () => clearTimeout(t);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={styles.splash}>
      <Pop>
        <DevLongPress>
          <Logo size={64} />
        </DevLongPress>
      </Pop>
      <Rise delay={200} style={styles.mt20}>
        <Txt v="px" size={13} color="teal" center>
          AMBIL QUEST · NAIK LEVEL · DAPAT REWARD
        </Txt>
      </Rise>
      <Rise delay={350} style={[styles.dots, styles.mt24]}>
        {[0, 1, 2].map((i) => (
          <Blink key={i} delay={i * 200}>
            <View style={[styles.dot, { backgroundColor: i === 1 ? colors.teal : colors.primary }]} />
          </Blink>
        ))}
      </Rise>
    </View>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...patterns.splash,
  },
  mt20: { marginTop: 20 },
  mt24: { marginTop: 24 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8 },
});
