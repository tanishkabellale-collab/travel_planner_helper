/**
 * Explicit, consent-only browser geolocation helper.
 * Never tracks continuously or requests permission without a user click.
 */

export type LocationStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'denied'
  | 'unavailable'
  | 'timeout'
  | 'unsupported';

export interface SafetyCoordinates {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  capturedAt: string;
}

export interface LocationResult {
  status: LocationStatus;
  coords: SafetyCoordinates | null;
  message: string | null;
}

export const LOCATION_STALE_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes

export function isLocationStale(
  coords: SafetyCoordinates | null,
  nowMs: number = Date.now()
): boolean {
  if (!coords?.capturedAt) return true;
  const ts = Date.parse(coords.capturedAt);
  if (Number.isNaN(ts)) return true;
  return nowMs - ts > LOCATION_STALE_THRESHOLD_MS;
}

export function formatCoordinatesText(coords: SafetyCoordinates): string {
  const lat = coords.latitude.toFixed(6);
  const lng = coords.longitude.toFixed(6);
  const acc =
    coords.accuracyMeters !== null && Number.isFinite(coords.accuracyMeters)
      ? ` (±${Math.round(coords.accuracyMeters)}m)`
      : '';
  return `${lat}, ${lng}${acc}`;
}

export function buildShareableMapUrl(coords: SafetyCoordinates): string {
  const lat = coords.latitude.toFixed(6);
  const lng = coords.longitude.toFixed(6);
  return `https://www.openstreetmap.org/?mlat=${encodeURIComponent(lat)}&mlon=${encodeURIComponent(lng)}#map=16/${encodeURIComponent(lat)}/${encodeURIComponent(lng)}`;
}

export function buildShareableLocationMessage(coords: SafetyCoordinates): string {
  const text = formatCoordinatesText(coords);
  const url = buildShareableMapUrl(coords);
  return `My current location (shared via Safar Go Help Now): ${text} — ${url}`;
}

export function mapGeolocationError(error: { code?: number; message?: string } | null | undefined): LocationResult {
  const code = error?.code;
  if (code === 1) {
    return {
      status: 'denied',
      coords: null,
      message:
        'Location permission was denied. Enable location access in your browser settings or describe your nearest landmark.',
    };
  }
  if (code === 3) {
    return {
      status: 'timeout',
      coords: null,
      message:
        'Location request timed out. Move to an open area if indoors and tap Retry Location.',
    };
  }
  return {
    status: 'unavailable',
    coords: null,
    message:
      'GPS location is currently unavailable on this device. You can still call emergency services and describe your landmark.',
  };
}

export function requestCurrentLocation(
  options: { timeoutMs?: number; enableHighAccuracy?: boolean } = {}
): Promise<LocationResult> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve({
      status: 'unsupported',
      coords: null,
      message: 'Geolocation is not supported by this browser.',
    });
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          status: 'ready',
          coords: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracyMeters:
              typeof position.coords.accuracy === 'number' ? position.coords.accuracy : null,
            capturedAt: new Date().toISOString(),
          },
          message: null,
        });
      },
      (err) => {
        resolve(mapGeolocationError(err));
      },
      {
        enableHighAccuracy: options.enableHighAccuracy ?? true,
        timeout: options.timeoutMs ?? 10000,
        maximumAge: 0,
      }
    );
  });
}
