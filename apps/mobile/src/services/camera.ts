/**
 * In-app camera for proof photos/videos. Proof must come from the live camera
 * (no gallery uploads) and carries a timestamp + GPS stamp. The mockup only
 * fakes file names. A real implementation would use expo-camera
 * (CameraView.takePictureAsync / recordAsync) and return the file URI.
 */
import type { ProofPhoto } from '@xon/shared/types';

export type CaptureKind = 'photo' | 'video';

export type CapturedVideo = { name: string; ts: string; uri?: string };

export interface CameraService {
  /** True if the app may open the camera (asks for permission if needed). */
  ensurePermission(): Promise<boolean>;
  /** `index` is how many items of this kind already exist, for naming. */
  takePhoto(opts: { index: number; gpsLabel: string }): Promise<ProofPhoto>;
  recordVideo(opts: { index: number }): Promise<CapturedVideo>;
}

export const simulatedCamera: CameraService = {
  async ensurePermission() {
    return true;
  },
  // Same names and stamps as Kerjakan.jsx `snap()`.
  async takePhoto({ index, gpsLabel }) {
    return { name: `foto-${index + 1}.jpg`, ts: new Date().toISOString(), gps: gpsLabel };
  },
  async recordVideo({ index }) {
    return { name: `video-${index + 1}.mp4`, ts: new Date().toISOString() };
  },
};
