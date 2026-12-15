/** "Lokasi GPS" proof card: simulated map + detect button (Kerjakan.jsx). */
import { MapPin } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { Badge, Button, Card, Ic, MapView, Row, Txt } from '@/components/ui';
import type { Quest } from '@xon/shared/types';

export type GpsState = { phase: 'idle' } | { phase: 'cari' } | { phase: 'ok'; distM: number } | { phase: 'out'; distM: number } | { phase: 'error'; msg: string };

export function GpsCard({ quest, gps, onDetect }: { quest: Quest; gps: GpsState; onDetect: () => void }) {
  const ok = gps.phase === 'ok';
  const failed = gps.phase === 'out' || gps.phase === 'error';
  return (
    <Card style={styles.card}>
      <Row between style={styles.mb8}>
        <Row gap={6}>
          <Ic icon={MapPin} size={16} color="teal" />
          <Txt v="small" w={700}>
            Lokasi GPS
          </Txt>
        </Row>
        {gps.phase === 'ok' ? (
          <Badge tone="success">✓ Dalam radius · {gps.distM} m</Badge>
        ) : gps.phase === 'cari' ? (
          <Badge tone="neutral">Mencari sinyal…</Badge>
        ) : gps.phase === 'out' ? (
          <Badge tone="danger">✕ Di luar radius · {gps.distM} m</Badge>
        ) : gps.phase === 'error' ? (
          <Badge tone="danger">Gagal</Badge>
        ) : (
          <Badge tone="warning">Belum dicek</Badge>
        )}
      </Row>
      {quest.mapPos ? (
        <MapView
          height={130}
          pins={[{ id: quest.id, x: quest.mapPos.x, y: quest.mapPos.y, label: '📍' }]}
          radius={{ x: quest.mapPos.x, y: quest.mapPos.y + 2, size: 70 }}
          me={ok ? { x: quest.mapPos.x + 3, y: quest.mapPos.y + 5 } : null}
        />
      ) : null}
      {failed ? (
        <Txt v="xs" w={600} color="danger" lh={1.45} style={styles.mt8}>
          {gps.phase === 'out' ? `Kamu ${gps.distM} m dari lokasi quest (radius maksimal ${quest.radius} m). Dekati lokasi lalu coba lagi.` : gps.msg}
        </Txt>
      ) : null}
      {!ok ? <Button block size="sm" variant="softTeal" style={styles.mt8} disabled={gps.phase === 'cari'} title={gps.phase === 'cari' ? 'Mendeteksi lokasi…' : failed ? 'Coba lagi' : 'Deteksi lokasi saya'} onPress={onDetect} /> : null}
      <Txt v="xs" color="muted" style={styles.mt8}>
        Lokasi palsu (mock location) terdeteksi otomatis dan dapat menyebabkan akun diblokir.
      </Txt>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 12, marginBottom: 12 },
  mb8: { marginBottom: 8 },
  mt8: { marginTop: 8 },
});
