// Travelerly Offline Service Worker
// Precaches /emergency, /helplines, and /language and immediately claims open clients.
const CACHE_NAME = "travelerly-offline-v2";
const PRECACHE_URLS = ["/emergency", "/helplines", "/language"];
const OFFLINE_PRIORITY_PATHS = new Set(["/emergency", "/helplines", "/language", "/profile"]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(
        PRECACHE_URLS.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "reload" });
            if (res.ok) await cache.put(url, res.clone());
          } catch {
            // Best-effort precache; individual failures must not block activation.
          }
        })
      );
      await self.skipWaiting();
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) {
    return;
  }

  if (req.mode === "navigate") {
    const isPriority = OFFLINE_PRIORITY_PATHS.has(url.pathname);
    if (isPriority) {
      event.respondWith(
        (async () => {
          const cache = await caches.open(CACHE_NAME);
          try {
            const netRes = await fetch(req);
            if (netRes.ok) {
              await cache.put(url.pathname, netRes.clone());
            }
            return netRes;
          } catch {
            const cachedExact = await cache.match(url.pathname);
            if (cachedExact) return cachedExact;
            const cachedFallback = await cache.match("/emergency");
            if (cachedFallback) return cachedFallback;
            return new Response(
              "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Emergency — Offline</title></head><body style='font-family:sans-serif;padding:24px;background:#0E1116;color:#F4EFE6'><h1>Emergency Helplines (India)</h1><p><a style='color:#E2A83B;font-size:24px' href='tel:112'>112 — Police, Ambulance &amp; Fire</a></p><p><a style='color:#E2A83B;font-size:24px' href='tel:181'>181 — Women Helpline</a></p><p><a style='color:#E2A83B;font-size:24px' href='tel:1363'>1363 — Tourist Helpline</a></p><p><a style='color:#E2A83B;font-size:24px' href='tel:139'>139 — Railway Helpline</a></p></body></html>",
              { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
            );
          }
        })()
      );
      return;
    }
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/images/")) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res.ok) await cache.put(req, res.clone());
        return res;
      })
    );
  }
});
