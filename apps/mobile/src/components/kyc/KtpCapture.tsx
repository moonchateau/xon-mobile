/**
 * Step 1 "Foto KTP": the `.camera` frame + capture button.
 *
 * 'simulasi': the mockup's frame with the stylised KTP card after "Ambil Foto KTP".
 * 'asli': the live back camera with the same guide; after the shot the frame
 * shows the real photo (the stylised card would only hide it behind made-up
 * data). The fields of step 2 are prefilled from `services.identity.scanKtp()` by the parent.
 */
import { Image } from 'expo-image';
import { Camera } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LiveCamera, type LiveCameraHandle } from '@/components/camera/LiveCamera';
import { Button, CameraFrame, Pop, Txt } from '@/components/ui';
import { scene, kycScene } from '@/theme/tokens';

export function KtpCapture({
  live,
  shot,
  photoUri,
  nik,
  fullName,
  onCapture,
  onRetake,
}: {
  /** Device mode 'asli' (real camera). */
  live: boolean;
  shot: boolean;
  photoUri: string | null;
  nik: string;
  fullName: string;
  /** Called with the photo URI ('asli') or null ('simulasi'). */
  onCapture: (uri: string | null) => void;
  onRetake: () => void;
}) {
  const cam = useRef<LiveCameraHandle>(null);
  const [ready, setReady] = useState(!live);
  const [busy, setBusy] = useState(false);

  const take = async () => {
    if (!live) return onCapture(null);
    setBusy(true);
    try {
      const uri = await cam.current?.takePhoto();
      if (uri) onCapture(uri);
    } catch {
      // Camera hiccup: stay on the preview so the player can try again.
    }
    setBusy(false);
  };
  const retake = () => {
    setReady(!live);
    onRetake();
  };

  return (
    <>
      {live && shot && photoUri ? (
        <CameraFrame underlay={<Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} contentFit="cover" />} noFrame />
      ) : (
        <LiveCamera
          ref={cam}
          facing="back"
          onReady={setReady}
          frameStyle={shot ? styles.noFrame : undefined}
          fallback={
            shot ? (
              <Pop style={styles.card}>
                <Txt v="xs" w={700} color={kycScene.ktpInk}>
                  PROVINSI DKI JAKARTA
                </Txt>
                <Txt v="xs" color={kycScene.ktpInk} style={styles.mt4}>
                  NIK: {nik}
                </Txt>
                <Txt v="xs" w={700} color={kycScene.ktpInk} style={styles.mt2}>
                  {fullName.toUpperCase()}
                </Txt>
                <View style={styles.photo} />
              </Pop>
            ) : (
              <Txt v="small" color="muted">
                Arahkan kamera ke KTP
              </Txt>
            )
          }
          overlay={
            live ? (
              <View style={styles.hint}>
                <Txt v="small" color="white">
                  Arahkan kamera ke KTP
                </Txt>
              </View>
            ) : null
          }
        />
      )}
      <Button
        block
        variant={shot ? 'ghost' : 'teal'}
        icon={Camera}
        title={shot ? 'Foto ulang' : 'Ambil Foto KTP'}
        disabled={!shot && (!ready || busy)}
        onPress={shot ? retake : take}
        style={styles.mt12}
      />
    </>
  );
}

const styles = StyleSheet.create({
  mt2: { marginTop: 2 },
  mt4: { marginTop: 4 },
  mt12: { marginTop: 12 },
  noFrame: { display: 'none' },
  // The stylised KTP: 78% wide, 1.6 aspect, blue gradient, photo square on the right.
  card: { width: '78%', aspectRatio: 1.6, borderRadius: 10, backgroundImage: kycScene.ktpBg, padding: 12 },
  photo: { position: 'absolute', right: 12, top: 26, width: '26%', aspectRatio: 0.8, backgroundColor: kycScene.ktpPhoto, borderRadius: 4 },
  hint: { position: 'absolute', bottom: 12, backgroundColor: scene.stamp, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
});
