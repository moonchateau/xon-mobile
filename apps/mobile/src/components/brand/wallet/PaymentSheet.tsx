/** The "Selesaikan pembayaran" sheet of Top Up (simulated payment: QR / VA number / e-wallet redirect). */
import { Copy } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { Button, Card, Divider, Ic, Row, Sheet, Txt } from '@/components/ui';
import { colors } from '@/theme/tokens';
import { rupiah } from '@xon/shared/format';

export type TopUpMethod = { id: string; label: string; em: string; group: string };

const QR = 150;
const QR_BORDER = 8;
const CELL = 10;
const CELLS = Math.ceil((QR - QR_BORDER * 2) / CELL);

/** The mockup's checkerboard QR placeholder (`repeating-conic-gradient` in a 10px grid, 8px white frame). */
function QrPlaceholder() {
  const inner = QR - QR_BORDER * 2;
  const rects = [];
  for (let r = 0; r < CELLS; r++) for (let c = 0; c < CELLS; c++) if ((r + c) % 2 === 1) rects.push(<Rect key={r * CELLS + c} x={c * CELL} y={r * CELL} width={CELL} height={CELL} fill={colors.bg} />);
  return (
    <View style={styles.qr}>
      <View style={{ width: inner, height: inner, overflow: 'hidden', backgroundColor: colors.white }}>
        <Svg width={inner} height={inner}>
          {rects}
        </Svg>
      </View>
    </View>
  );
}

export function PaymentSheet({ open, onClose, method, amount, busy, onPaid, onCopy }: { open: boolean; onClose: () => void; method: TopUpMethod; amount: number; busy?: boolean; onPaid: () => void; onCopy: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Selesaikan pembayaran" subtitle="Bayar sebelum 23:59 hari ini">
      <Card flat style={styles.center}>
        <Txt v="small" w={700} color="muted" center>
          {method.label}
        </Txt>
        {method.id === 'qris' ? (
          <QrPlaceholder />
        ) : method.id.startsWith('va') ? (
          <Row gap={10} style={styles.va}>
            <Txt v="px" size={19} w={700} style={styles.vaNo}>
              8808 1234 5678
            </Txt>
            <Pressable accessibilityRole="button" accessibilityLabel="Salin" onPress={onCopy}>
              <Ic icon={Copy} size={18} color="teal" />
            </Pressable>
          </Row>
        ) : (
          <Txt v="small" center style={styles.redirect}>
            Kamu akan diarahkan ke aplikasi {method.label}.
          </Txt>
        )}
        <Divider />
        <Row between>
          <Txt v="small" w={700} color="muted">
            Total bayar
          </Txt>
          <Txt v="h3" color="primary">
            {rupiah(amount)}
          </Txt>
        </Row>
      </Card>
      <Button block title="Saya Sudah Bayar" disabled={busy} onPress={onPaid} style={styles.mt16} />
      <Txt v="xs" color="muted" center style={styles.mt8}>
        Demo: pembayaran langsung dianggap berhasil
      </Txt>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'stretch' },
  qr: { width: QR, height: QR, alignSelf: 'center', marginVertical: 12, borderRadius: 10, borderWidth: QR_BORDER, borderColor: colors.white, overflow: 'hidden', backgroundColor: colors.white },
  va: { justifyContent: 'center', marginTop: 8 },
  vaNo: { letterSpacing: 19 * 0.06 },
  redirect: { marginTop: 8 },
  mt8: { marginTop: 8 },
  mt16: { marginTop: 16 },
});
