/**
 * Safe operational diagnostics for Help Now / Emergency SOS.
 * Never logs personal contact data, tokens, coordinates, or incident descriptions.
 */

export type ServiceWorkerState =
  | 'unsupported'
  | 'checking'
  | 'installing'
  | 'active'
  | 'update_available'
  | 'error'
  | 'dev_mode';

export interface HelpNowDiagnostics {
  isOnline: boolean;
  swState: ServiceWorkerState;
  cacheReady: boolean;
  cacheName: string | null;
  lastApiStatus: 'idle' | 'ok' | 'degraded' | 'offline' | 'error';
  lastSyncAt: string | null;
  pendingQueueCount: number;
  failedQueueCount: number;
  swError: string | null;
}

export const INITIAL_DIAGNOSTICS: HelpNowDiagnostics = Object.freeze({
  isOnline: true,
  swState: 'checking',
  cacheReady: false,
  cacheName: null,
  lastApiStatus: 'idle',
  lastSyncAt: null,
  pendingQueueCount: 0,
  failedQueueCount: 0,
  swError: null,
});

function getViteEnv(): { PROD?: boolean; DEV?: boolean } {
  return (import.meta as { env?: { PROD?: boolean; DEV?: boolean } }).env ?? {};
}

export async function inspectServiceWorkerAndCache(): Promise<{
  swState: ServiceWorkerState;
  cacheReady: boolean;
  cacheName: string | null;
  swError: string | null;
}> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return { swState: 'unsupported', cacheReady: false, cacheName: null, swError: null };
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    let cacheReady = false;
    let cacheName: string | null = null;

    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      const helpCache = keys.find((k) => k.startsWith('safargo-helpnow-')) || keys.find((k) => k.startsWith('thp-'));
      if (helpCache) {
        cacheName = helpCache;
        const cache = await caches.open(helpCache);
        const indexMatch = await cache.match('/index.html');
        cacheReady = Boolean(indexMatch);
      }
    }

    if (!registration) {
      return {
        swState: getViteEnv().PROD ? 'checking' : 'dev_mode',
        cacheReady,
        cacheName,
        swError: null,
      };
    }
    if (registration.waiting) {
      return { swState: 'update_available', cacheReady, cacheName, swError: null };
    }
    if (registration.installing) {
      return { swState: 'installing', cacheReady, cacheName, swError: null };
    }
    if (registration.active) {
      return { swState: 'active', cacheReady, cacheName, swError: null };
    }

    return { swState: 'checking', cacheReady, cacheName, swError: null };
  } catch (err) {
    return {
      swState: 'error',
      cacheReady: false,
      cacheName: null,
      swError: err instanceof Error ? err.message : 'Unable to inspect service worker state.',
    };
  }
}

export function logSafeOperationalEvent(event: string, meta: Record<string, string | number | boolean> = {}): void {
  if (getViteEnv().DEV) {
    console.info(`[HelpNow] ${event}`, meta);
  }
}
