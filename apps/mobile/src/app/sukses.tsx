/**
 * Port of src/screens/shared/Sukses.jsx. The mockup passes what to show as
 * router state; here it travels as JSON in the `d` param (see `showSuccess`).
 */
import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge, Button, Confetti, Pop, Rise, Screen, Stack, SuccessIcon, Txt } from '@/components/ui';
import type { SuccessState } from '@/navigation/routes';

function parse(d?: string): SuccessState | null {
  try {
    return d ? (JSON.parse(d) as SuccessState) : null;
  } catch {
    return null;
  }
}

export default function Sukses() {
  const { d } = useLocalSearchParams<{ d?: string }>();
  const insets = useSafeAreaInsets();
  const s = parse(d);
  if (!s) return <Redirect href="/" />;

  return (
    <Screen scroll={false}>
      {s.confetti ? <Confetti /> : null}
      <View style={styles.center}>
        <Pop>
          <SuccessIcon emoji={s.emoji || '✅'} />
        </Pop>
        <Rise delay={100}>
          <Txt v="h1" size={21} lh={1.3} center>
            {s.title}
          </Txt>
        </Rise>
        <Rise delay={200} style={styles.text}>
          <Txt color="ink2" lh={1.6} center>
            {s.text}
          </Txt>
        </Rise>
        {s.extra ? (
          <Rise delay={300} style={styles.extra}>
            {s.extra.map((x) => (
              <Badge key={x} tone="teal" style={styles.extraBadge}>
                <Txt size={12.5}>{x}</Txt>
              </Badge>
            ))}
          </Rise>
        ) : null}
      </View>
      <Stack style={[styles.pad, { paddingBottom: 28 + insets.bottom }]}>
        {s.primary ? <Button block title={s.primary.label} onPress={() => router.replace(s.primary!.to as Href)} /> : null}
        {s.secondary ? <Button block variant="ghost" title={s.secondary.label} onPress={() => router.replace(s.secondary!.to as Href)} /> : null}
      </Stack>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 32, paddingHorizontal: 24 },
  text: { marginTop: 12, maxWidth: 320 },
  extra: { flexDirection: 'row', gap: 8, marginTop: 20 },
  extraBadge: { height: 30 },
  pad: { paddingHorizontal: 16 },
});
