/**
 * Camera sheet for proof photos / videos (Kerjakan.jsx camera sheet).
 * 'simulasi': the mockup's emoji frame + fake file names. 'asli': live preview
 * through LiveCamera; the photo keeps its file URI, a video only keeps its name
 * (`Proof.video` is a string).
 */
import { useEffect, useRef, useState } from 'react';

import { LiveCamera, type LiveCameraHandle } from '@/components/camera/LiveCamera';
import { Button, Sheet, Txt } from '@/components/ui';
import type { ProofPhoto } from '@xon/shared/types';
import { SIMULATED_GPS } from '@/services/location';
import { useStore } from '@/store/AppStore';
import { tanggalJam } from '@xon/shared/format';

export type CameraKind = 'photo' | 'video';

type BodyProps = {
  kind: CameraKind;
  /** ISO time shown on the stamp. */
  nowIso: string;
  /** Label of the current GPS fix, if there is one. */
  gpsLabel: string | null;
  /** Ask the parent for a GPS fix ('asli', none yet). */
  onNeedFix: () => void;
  photoCount: number;
  onPhoto: (p: ProofPhoto) => void;
  onVideo: (name: string) => void;
};

export function CameraSheet({ kind, onClose, ...rest }: Omit<BodyProps, 'kind'> & { kind: CameraKind | null; onClose: () => void }) {
  return (
    <Sheet open={!!kind} onClose={onClose} title={kind === 'video' ? 'Rekam video' : 'Ambil foto'}>
      {kind ? <CameraBody kind={kind} {...rest} /> : null}
    </Sheet>
  );
}

function CameraBody({ kind, nowIso, gpsLabel, onNeedFix, photoCount, onPhoto, onVideo }: BodyProps) {
  const { services, showToast } = useStore();
  const live = services.mode === 'asli';
  const cam = useRef<LiveCameraHandle>(null);
  const [ready, setReady] = useState(!live);
  const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState(false);
  const [secs, setSecs] = useState(0);
  const gone = useRef(false);
  const gpsText = live ? (gpsLabel ?? 'GPS tidak tersedia') : SIMULATED_GPS.label;

  useEffect(() => {
    if (live && !gpsLabel) onNeedFix();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!rec) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [rec]);
  // Closing the sheet while recording stops it and drops the result.
  useEffect(() => {
    const handle = cam;
    return () => {
      gone.current = true;
      handle.current?.stop();
    };
  }, []);

  const shoot = async () => {
    setBusy(true);
    try {
      const uri = (await cam.current?.takePhoto()) ?? null;
      if (live && !uri) {
        showToast('Foto gagal diambil. Coba lagi.', 'error');
        return;
      }
      const ph = await services.camera.takePhoto({ index: photoCount, gpsLabel: live && !gpsLabel ? 'GPS tidak tersedia' : gpsText });
      onPhoto(uri ? { ...ph, uri } : ph);
    } catch {
      showToast('Foto gagal diambil. Coba lagi.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const record = async () => {
    if (!live) {
      onVideo((await services.camera.recordVideo({ index: photoCount })).name);
      return;
    }
    setSecs(0);
    setRec(true);
    let uri: string | null = null;
    try {
      uri = (await cam.current?.record(30)) ?? null;
    } catch {
      uri = null;
    }
    setRec(false);
    if (gone.current) return;
    if (!uri) {
      showToast('Video gagal direkam. Coba lagi.', 'error');
      return;
    }
    onVideo((await services.camera.recordVideo({ index: photoCount })).name);
  };

  return (
    <>
      <LiveCamera
        ref={cam}
        facing="back"
        video={kind === 'video'}
        stamp={`${tanggalJam(nowIso)} · 📍 ${gpsText}`}
        fallback={<Txt size={46}>{kind === 'video' ? '🎥' : '📷'}</Txt>}
        onReady={setReady}
      />
      {kind === 'video' ? (
        <Button block style={{ marginTop: 16 }} disabled={!ready} title={rec ? `■ Berhenti (${secs}s)` : '● Rekam 30 detik'} onPress={rec ? () => cam.current?.stop() : record} />
      ) : (
        <Button block style={{ marginTop: 16 }} disabled={!ready || busy} title="📸 Jepret" onPress={shoot} />
      )}
    </>
  );
}
