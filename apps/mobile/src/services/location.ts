/**
 * GPS. Two implementations of the same interface:
 * - `simulatedLocation` — the mockup's fake: a fix after 1.1 s at a fixed spot
 *   in East Jakarta, always 38 m from the quest.
 * - `expoLocation` — the phone's GPS through expo-location, with mock-location
 *   detection (Android reports `mocked` for fake-GPS apps).
 * `src/services/index.ts` picks one from the device mode (dev menu).
 */
import * as Location from 'expo-location';

import type { Quest } from '@xon/shared/types';
import { delay } from './delay';

export type GeoFix = {
  lat: number;
  lng: number;
  accuracyM: number;
  /** "lat, lng" as stamped on proof photos. */
  label: string;
  /** True if the OS reports a mock-location provider (anti-fraud). */
  mocked: boolean;
  ts: string;
};

/** `estimated`: the quest has no coordinates yet, so the distance is the simulated one. */
export type RadiusCheck = { ok: boolean; distM: number; estimated?: boolean };

export type LocationErrorCode = 'denied' | 'off' | 'mocked' | 'unavailable';

/** Thrown by `getFix()`; `message` is ready to show to the player. */
export class LocationError extends Error {
  constructor(
    public code: LocationErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export interface LocationService {
  /** Ask for permission if needed and return one position fix. Throws LocationError. */
  getFix(): Promise<GeoFix>;
  /** Is the fix inside the quest's GPS radius? */
  checkRadius(quest: Pick<Quest, 'radius' | 'location' | 'coords'>, fix: GeoFix): Promise<RadiusCheck>;
}

/** Values from the mockup (screens/player/Kerjakan.jsx). */
export const SIMULATED_GPS = { lat: -6.1944, lng: 106.889, label: '-6.1944, 106.8890', distM: 38 };

export const gpsLabel = (lat: number, lng: number) => `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

export const simulatedLocation: LocationService = {
  async getFix() {
    await delay(1100);
    return {
      lat: SIMULATED_GPS.lat,
      lng: SIMULATED_GPS.lng,
      accuracyM: 12,
      label: SIMULATED_GPS.label,
      mocked: false,
      ts: new Date().toISOString(),
    };
  },
  async checkRadius() {
    return { ok: true, distM: SIMULATED_GPS.distM };
  },
};

/** Great-circle distance in metres. */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const expoLocation: LocationService = {
  async getFix() {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      throw new LocationError('denied', 'Izin lokasi ditolak. Aktifkan di Pengaturan HP untuk mengirim bukti GPS.');
    }
    if (!(await Location.hasServicesEnabledAsync())) {
      throw new LocationError('off', 'GPS di HP mati. Nyalakan lokasi lalu coba lagi.');
    }
    let pos: Location.LocationObject;
    try {
      pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    } catch {
      throw new LocationError('unavailable', 'Sinyal GPS tidak ditemukan. Coba di tempat terbuka.');
    }
    if (pos.mocked) {
      throw new LocationError('mocked', 'Aplikasi lokasi palsu terdeteksi. Matikan untuk melanjutkan.');
    }
    const { latitude: lat, longitude: lng, accuracy } = pos.coords;
    return { lat, lng, accuracyM: Math.round(accuracy ?? 0), label: gpsLabel(lat, lng), mocked: false, ts: new Date(pos.timestamp).toISOString() };
  },
  async checkRadius(quest, fix) {
    // The mock quests have no coordinates yet; until they do, use the mockup's distance.
    if (!quest.coords) return { ok: true, distM: SIMULATED_GPS.distM, estimated: true };
    const distM = Math.round(distanceM(fix, quest.coords));
    return { ok: distM <= quest.radius, distM };
  },
};
