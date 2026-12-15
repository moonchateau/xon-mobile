/**
 * Step 3 "Selfie liveness": the face-guide frame with the liveness prompts.
 *
 * 'simulasi': the mockup's emoji face. 'asli': the live front camera with the
 * same prompts drawn over it; once matched, a photo is taken and frozen in the
 * frame. The check itself (`services.identity.runLiveness`) is simulated and
 * run by the parent; `onStart` resolves when it has finished.
 */
import { Image } from 'expo-image';
import { ScanFace } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LiveCamera, type LiveCameraHandle } from '@/components/camera/LiveCamera';
import { Button, CameraFrame, Txt } from '@/components/ui';
import { colors, scene } from '@/theme/tokens';

const PROMPT = ['', 'HADAP KAMERA', 'KEDIPKAN MATA', 'TENGOK KE KANAN', 'COCOK 97%'];
const FACE = ['🙂', '🙂', '😌', '🙂', '😊'];

export function SelfieCapture({
  live,
  step,
  photoUri,
  onStart,
  onPhoto,
}: {
  /** Device mode 'asli' (real camera). */
  live: boolean;
  /** 0 not started, 1–3 prompts, 4 matched. */
  step: number;
  photoUri: string | null;
  onStart: () => Promise<void>;
  onPhoto: (uri: string) => void;
}) {
  const cam = useRef<LiveCameraHandle>(null);
  const [ready, setReady] = useState(!live);
  const matched = step === 4;
  const frame = matched ? styles.solid : undefined;

  const stamp = step > 0 ? (
    <View style={styles.stampBox} pointerEvents="none">
      <View style={styles.stamp}>
        <Txt pixel w={400} size={11} color="white">
          {PROMPT[step]}
        </Txt>
      </View>
    </View>
  ) : null;

  const start = async () => {
    await onStart();
    if (!live) return;
    try {
      const uri = await cam.current?.takePhoto();
      if (uri) onPhoto(uri);
    } catch {
      // No photo is fine: the live preview stays with the "cocok" state.
    }
  };

  return (
    <>
      {live && matched && photoUri ? (
        <CameraFrame face frameStyle={frame} underlay={<Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} contentFit="cover" />}>
          {stamp}
        </CameraFrame>
      ) : (
        <LiveCamera
          ref={cam}
          facing="front"
          face
          onReady={setReady}
          frameStyle={frame}
          fallback={
            <Txt size={64} style={{ opacity: step ? 1 : 0.35 }}>
              {FACE[step]}
            </Txt>
          }
          overlay={stamp}
        />
      )}
      {matched ? null : (
        <Button block variant="teal" icon={ScanFace} title={step > 0 ? 'Merekam…' : 'Mulai Selfie'} disabled={step > 0 || !ready} onPress={start} style={styles.mt12} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  mt12: { marginTop: 12 },
  solid: { borderColor: colors.success, borderStyle: 'solid' },
  // `.stamp` centred at the bottom (left: 50%; translateX(-50%); bottom: 12).
  stampBox: { position: 'absolute', left: 0, right: 0, bottom: 12, alignItems: 'center' },
  stamp: { backgroundColor: scene.stamp, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 4 },
});
