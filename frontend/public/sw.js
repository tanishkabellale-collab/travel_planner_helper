const CACHE_VERSION = 'safargo-helpnow-v2';
const PHRASE_CACHE_VERSION = 'thp-phrasebook-v1';
const ACTIVE_CACHES = new Set([CACHE_VERSION, PHRASE_CACHE_VERSION]);

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/favicon.svg',
  '/manifest.webmanifest',
  '/modules/travel-help-desk',
  '/modules/travel-help-desk/emergency-contacts',
];

// Never cache private/authenticated user data or storage documents in public caches.
function isPrivateOrSensitiveRequest(url) {
  const path = url.pathname;
  return (
    path.startsWith('/rest/v1/travel_incidents') ||
    path.startsWith('/rest/v1/travel_documents') ||
    path.startsWith('/rest/v1/user_emergency_contacts') ||
    path.startsWith('/rest/v1/travel_incident_activity') ||
    path.startsWith('/storage/v1/') ||
    path.startsWith('/auth/v1/')
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      // Cache critical app shell individually so a single non-critical route failure
      // does not abort offline installation of /index.html and icons.
      await Promise.allSettled(
        PRECACHE_URLS.map(async (targetUrl) => {
          try {
            const response = await fetch(targetUrl, { cache: 'reload' });
            if (response && response.ok) {
              await cache.put(targetUrl, response);
            }
          } catch {
            // Individual entry skipped if unavailable during install.
          }
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('safargo-helpnow-') && key !== CACHE_VERSION)
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const type = event.data && event.data.type;
  if (type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (type === 'GET_SW_STATUS' && event.ports && event.ports[0]) {
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.keys())
      .then((entries) => {
        event.ports[0].postMessage({
          cacheVersion: CACHE_VERSION,
          cachedCount: entries.length,
        });
      })
      .catch(() => {
        event.ports[0].postMessage({
          cacheVersion: CACHE_VERSION,
          cachedCount: 0,
        });
      });
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (isPrivateOrSensitiveRequest(url)) {
    return;
  }

  // Network-first for API phrase packs (preserving Feature 9 offline behavior).
  if (url.pathname.startsWith('/api/v1/phrase-packs/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(PHRASE_CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Navigation requests: network-first with cached route or SPA index.html fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && (url.pathname === '/' || url.pathname.startsWith('/modules/travel-help-desk'))) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_VERSION);
          const direct = await cache.match(request);
          if (direct) return direct;
          const fallback = await cache.match('/index.html');
          if (fallback) return fallback;
          return new Response(
            '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Safar Go — Offline Emergency Numbers</title><style>body{font-family:system-ui,sans-serif;background:#0f172a;color:#f8fafc;padding:24px;max-width:560px;margin:0 auto}h1{font-size:1.5rem}a.sos{display:block;background:#dc2626;color:#fff;text-decoration:none;text-align:center;font-weight:700;font-size:1.25rem;padding:16px;border-radius:12px;margin:16px 0}li{margin:10px 0;font-size:1.05rem}a{color:#5eead4}</style></head><body><h1>Offline Emergency Numbers (India)</h1><p>Safar Go could not load the full app while offline. Use these verified official numbers directly:</p><a class="sos" href="tel:112">Call 112 — National Emergency (ERSS)</a><ul><li><a href="tel:181">181</a> — Women Helpline (except West Bengal)</li><li><a href="tel:1930">1930</a> — National Cyber Crime Helpline</li><li><a href="tel:1363">1363</a> — Tourist Helpline (24x7)</li><li><a href="tel:139">139</a> — Indian Railways (RailMadad)</li></ul><p style="font-size:.85rem;color:#94a3b8">No automated emergency dispatch is performed by this website.</p></body></html>',
            { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        })
    );
    return;
  }

  // Static JS/CSS/font/image assets: cache-first with background network refresh (stale-while-revalidate).
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname === '/favicon.svg' ||
    url.pathname === '/manifest.webmanifest'
  ) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response.ok) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
  }
});
