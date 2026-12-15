/** Port of `TxRow` (screens/player/Dompet.jsx) — one wallet transaction; the Brand wallet reuses it. */
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { Grow, ListIc, ListItem, Txt } from '@/components/ui';
import { rupiah, tanggal } from '@xon/shared/format';

export type TxRowData = { type: string; label: string; sub?: string; amount: number; date: string };

export function TxRow({ tx }: { tx: TxRowData }) {
  const isIn = tx.type === 'in' || tx.amount > 0;
  return (
    <ListItem>
      <ListIc icon={isIn ? ArrowDownLeft : ArrowUpRight} iconSize={19} bg={isIn ? 'success50' : 'danger50'} color={isIn ? 'success' : 'danger'} />
      <Grow>
        <Txt v="small" w={700} numberOfLines={1}>
          {tx.label}
        </Txt>
        <Txt v="xs" color="muted" style={styles.mt4}>
          {tx.sub ? tx.sub + ' · ' : ''}
          {tanggal(tx.date)}
        </Txt>
      </Grow>
      <Txt v="small" w={700} color={isIn ? 'success' : undefined} style={styles.nowrap}>
        {isIn ? '+' : '−'}
        {rupiah(Math.abs(tx.amount))}
      </Txt>
    </ListItem>
  );
}

const styles = StyleSheet.create({
  mt4: { marginTop: 4 },
  nowrap: { flexShrink: 0 },
});
