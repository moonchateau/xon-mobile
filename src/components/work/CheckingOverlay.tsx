/**
 * "Cek otomatis…" overlay shown while a proof is checked before it goes to the
 * brand (Kerjakan.jsx `CheckingOverlay`): the steps tick off one by one
 * (550 ms each), then `onDone` fires after 450 ms. Not dismissable.
 */
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CheckDot, Divided, Row, Spinner, Txt } from '@/components/ui';
import { colors } from '@/theme/tokens';

export function CheckingOverlay({ items, onDone }: { items: string[]; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n < items.length) {
      const t = setTimeout(() => setN(n + 1), 550);
      return () => clearTimeout(t);
    }
    const t = setTimeout(onDone, 450);
    return () => clearTimeout(t);
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => {}}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
          <Txt v="h3" pixel w={700}>
            Cek otomatis…
          </Txt>
          <Txt v="small" color="muted" style={styles.sub}>
            Bukti diperiksa sebelum dikirim ke brand.
          </Txt>
          <Divided dashed>
            {items.map((it, i) => (
              <Row key={it} style={styles.row}>
                {i < n ? <CheckDot state="ok" /> : i === n ? <Spinner /> : <CheckDot state="wait" />}
                <View style={styles.grow}>
                  <Txt size={13} w={600} color={i > n ? 'muted' : undefined}>
                    {it}
                  </Txt>
                </View>
                {i < n ? (
                  <Txt v="xs" w={700} color="success">
                    Lolos
                  </Txt>
                ) : null}
              </Row>
            ))}
          </Divided>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.backdrop, justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopWidth: 2, borderColor: colors.line, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingTop: 24, paddingHorizontal: 20 },
  sub: { marginBottom: 12 },
  row: { paddingVertical: 8 },
  grow: { flex: 1 },
});
