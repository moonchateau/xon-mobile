import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Chip, Input, Sheet } from '@/components/ui';
import { REJECT_REASONS } from '@xon/shared/mock';

/** "Tolak bukti" sheet of Tinjau Bukti. `onReject` gets reason and note joined as in the mockup. */
export function RejectSheet({ open, onClose, onReject }: { open: boolean; onClose: () => void; onReject: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  return (
    <Sheet open={open} onClose={onClose} title="Tolak bukti" subtitle="Wajib sertakan alasan. Player bisa kirim ulang atau mengajukan sengketa ke Admin XON.">
      <View style={styles.reasons}>
        {REJECT_REASONS.map((t) => (
          <Chip key={t} active={reason === t} style={styles.chip} onPress={() => setReason(t)}>
            {t}
          </Chip>
        ))}
      </View>
      <Input multiline placeholder="Detail tambahan agar player bisa memperbaiki…" value={note} onChangeText={setNote} />
      <Button variant="danger" block style={styles.mt16} title="Tolak dengan Alasan" disabled={!reason} onPress={() => onReject([reason, note.trim()].filter(Boolean).join(' — '))} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  chip: { height: 32 },
  mt16: { marginTop: 16 },
});
