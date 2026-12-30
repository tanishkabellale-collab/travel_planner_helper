const CACHE_NAME = "safargo-offline-v1";
const PRECACHE_URLS = [
  "/features/my-travel-kit",
  "/features/women-safety",
  "/api/safety/helplines",
];

const CACHEABLE_PREFIXES = [
  "/features/my-travel-kit",
  "/features/women-safety",
  "/features/currency-helper",
  "/features/visa-checker",
  "/features/flight-assist",
  "/features/travel-insurance",
  "/api/safety/helplines",
  "/api/visas",
  "/api/flights/rights",
  "/api/insurance/policies",
  "/api/fx",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: "reload" })).catch(() => undefined),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  const isTarget = CACHEABLE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix));
  if (!isTarget) return;

  // Network-first with offline cache fallback so users always get fresh official rules when online.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => undefined);
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        return new Response("Offline — open this page once while connected to cache it.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }),
  );
});
