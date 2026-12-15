/**
 * The one place that picks implementations. Swap a simulated service for a
 * real one here and every screen follows. GPS follows the device mode
 * (dev menu): real expo-location on a phone, the mockup's fake on web. The
 * camera preview itself lives in components/camera/LiveCamera (it has to
 * render), which follows the same mode.
 */
import { simulatedAutoCheck, type AutoCheckService } from './autoCheck';
import { simulatedBrandVerification, type BrandVerificationService } from './brandVerification';
import { simulatedCamera, type CameraService } from './camera';
import type { DeviceMode } from './deviceMode';
import { simulatedIdentity, type IdentityService } from './identity';
import { expoLocation, simulatedLocation, type LocationService } from './location';

export type Services = {
  /** 'asli' = real GPS + camera, 'simulasi' = the mockup's fakes. */
  mode: DeviceMode;
  location: LocationService;
  camera: CameraService;
  identity: IdentityService;
  brandVerification: BrandVerificationService;
  autoCheck: AutoCheckService;
};

const common = {
  camera: simulatedCamera,
  identity: simulatedIdentity,
  brandVerification: simulatedBrandVerification,
  autoCheck: simulatedAutoCheck,
};

export const servicesFor = (mode: DeviceMode): Services => ({
  ...common,
  mode,
  location: mode === 'asli' ? expoLocation : simulatedLocation,
});

/** Simulated set, for code outside React (tests, parity). */
export const services: Services = servicesFor('simulasi');

export type { AdminSimulator, DemoControls, XonApi } from '@xon/shared/api';
