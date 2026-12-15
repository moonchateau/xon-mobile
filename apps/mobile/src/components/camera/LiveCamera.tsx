/**
 * The in-app camera for proof photos/videos and KYC (no gallery uploads).
 *
 * Device mode 'asli': a live expo-camera preview inside the mockup's `.camera`
 * frame, with the permission prompt in the frame. Mode 'simulasi': the
 * mockup's frame with its emoji content (`fallback`), so web screenshots
 * match. The parent drives captures through the ref:
 *
 *   const cam = useRef<LiveCameraHandle>(null);
 *   <LiveCamera ref={cam} fallback={<Txt size={46}>📷</Txt>} onReady={setReady} />
 *   const uri = await cam.current?.takePhoto();   // null in simulated mode
 *
 * Only mount one at a time (Android allows a single preview).
 */
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { Linking, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Progress';
import { CameraFrame } from '@/components/ui/Scene';
import { Txt } from '@/components/ui/Txt';
import { useDeviceMode } from '@/services/deviceMode';

export type LiveCameraHandle = {
  /** Take a photo; the file URI, or null if there is no live camera. */
  takePhoto(): Promise<string | null>;
  /** Start recording; resolves with the file URI when `stop()` is called or `maxSec` passes. */
  record(maxSec: number): Promise<string | null>;
  stop(): void;
};

export type LiveCameraProps = {
  ref?: Ref<LiveCameraHandle>;
  facing?: 'back' | 'front';
  /** Record video (asks for the microphone too; records muted if refused). */
  video?: boolean;
  /** Oval selfie guide instead of the rectangle. */
  face?: boolean;
  frameStyle?: StyleProp<ViewStyle>;
  stamp?: ReactNode;
  /** Simulated mode: what the mockup shows inside the frame. */
  fallback?: ReactNode;
  /** Drawn over the live preview (prompts, a captured photo…). */
  overlay?: ReactNode;
  /** Live mode: called with true once the preview can capture. Simulated mode is always ready. */
  onReady?: (ready: boolean) => void;
  style?: StyleProp<ViewStyle>;
};

export function LiveCamera(props: LiveCameraProps) {
  const mode = useDeviceMode();
  if (mode === 'simulasi') {
    const { face, stamp, fallback, overlay, frameStyle, style } = props;
    return (
      <CameraFrame face={face} stamp={stamp} frameStyle={frameStyle} style={style}>
        {fallback}
        {overlay}
      </CameraFrame>
    );
  }
  return <Live {...props} />;
}

function Live({ ref, facing = 'back', video, face, frameStyle, stamp, overlay, onReady, style }: LiveCameraProps) {
  const [cam, requestCam] = useCameraPermissions();
  const [mic, requestMic] = useMicrophonePermissions();
  const view = useRef<CameraView>(null);
  const [failed, setFailed] = useState('');

  useImperativeHandle(ref, () => ({
    async takePhoto() {
      const pic = await view.current?.takePictureAsync({ quality: 0.6 });
      return pic?.uri ?? null;
    },
    async record(maxSec) {
      const res = await view.current?.recordAsync({ maxDuration: maxSec });
      return res?.uri ?? null;
    },
    stop() {
      try {
        view.current?.stopRecording();
      } catch {
        /* not recording */
      }
    },
  }));

  const ask = async () => {
    const res = await requestCam();
    if (res.granted && video && !mic?.granted) await requestMic();
  };

  let content: ReactNode;
  let underlay: ReactNode = null;
  if (!cam) {
    content = <Spinner />;
  } else if (!cam.granted) {
    content = (
      <View style={styles.prompt}>
        <Txt v="small" color="ink2" center>
          {cam.canAskAgain ? 'XON butuh akses kamera untuk mengambil bukti langsung (galeri dinonaktifkan).' : 'Akses kamera ditolak. Izinkan dari Pengaturan HP.'}
        </Txt>
        <Button size="sm" variant="softTeal" title={cam.canAskAgain ? 'Izinkan kamera' : 'Buka Pengaturan'} onPress={cam.canAskAgain ? ask : () => Linking.openSettings()} />
      </View>
    );
  } else if (failed) {
    content = (
      <Txt v="small" color="danger" center style={styles.prompt}>
        {failed}
      </Txt>
    );
  } else {
    underlay = (
      <CameraView
        ref={view}
        style={StyleSheet.absoluteFill}
        facing={facing}
        mode={video ? 'video' : 'picture'}
        mute={video ? !mic?.granted : undefined}
        onCameraReady={() => onReady?.(true)}
        onMountError={(e) => {
          setFailed(e.message || 'Kamera tidak bisa dibuka.');
          onReady?.(false);
        }}
      />
    );
    content = overlay;
  }

  return (
    <CameraFrame face={face} stamp={underlay ? stamp : null} underlay={underlay} noFrame={!underlay} frameStyle={frameStyle} style={style}>
      {content}
    </CameraFrame>
  );
}

const styles = StyleSheet.create({
  prompt: { paddingHorizontal: 24, gap: 12, alignItems: 'center' },
});
