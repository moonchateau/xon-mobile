import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Chip, Field, Input, Sheet, Stars, Txt } from '@/components/ui';
import { bannerInk } from '@/theme/tokens';
import { rupiah } from '@xon/shared/format';

const QUICK_TAGS = ['Tepat waktu', 'Kualitas bagus', 'Sesuai brief', 'Kreatif', 'Profesional'];
const RATING_LABEL = ['', 'Buruk', 'Kurang', 'Cukup', 'Bagus', 'Sempurna!'];

/** "Setujui & beri rating" sheet of Tinjau Bukti. `onPay` gets the rating and the final comment. */
export function ApproveSheet({ open, onClose, playerName, reward, onPay }: { open: boolean; onClose: () => void; playerName: string; reward: number; onPay: (rating: number, comment: string) => void }) {
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState(['Kualitas bagus']);
  const [comment, setComment] = useState('');
  const first = playerName.split(' ')[0];
  return (
    <Sheet open={open} onClose={onClose} title="Setujui & beri rating" subtitle={`Rating 1–5 untuk ${first}. Rating sempurna menjaga streak bonus XP player.`}>
      <View style={styles.center}>
        <Stars value={rating} size={36} onChange={setRating} large />
        <Txt pixel w={400} color="primary" style={styles.label}>
          {RATING_LABEL[rating]}
        </Txt>
      </View>
      <View style={styles.tags}>
        {QUICK_TAGS.map((t) => (
          <Chip key={t} active={tags.includes(t)} style={styles.chip} onPress={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>
            {t}
          </Chip>
        ))}
      </View>
      <Field label="Komentar (opsional)" style={styles.mt16}>
        <Input multiline style={styles.minH70} placeholder="Ceritakan kualitas hasil kerjanya…" value={comment} onChangeText={setComment} />
      </Field>
      <Card flat row style={styles.pay}>
        <Txt v="small" w={700} color={bannerInk.success}>
          Dibayar dari escrow ke {first}
        </Txt>
        <Txt v="h3" color="success">
          {rupiah(reward)}
        </Txt>
      </Card>
      <Button variant="success" block style={styles.mt16} title="Setujui, Bayar & Kirim Rating" onPress={() => onPay(rating, [comment.trim(), tags.join(' · ')].filter(Boolean).join('\n'))} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // The mockup's `mt8` collapses into the sheet subtitle's 16px bottom margin, so no top margin here.
  center: { alignItems: 'center' },
  label: { marginTop: 8 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 16 },
  chip: { height: 32 },
  mt16: { marginTop: 16 },
  minH70: { minHeight: 70 },
  pay: { justifyContent: 'space-between' },
});
