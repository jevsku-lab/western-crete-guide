importScripts("./data/offline-assets.js");
const CACHE = self.GUIDE_CACHE;
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(self.GUIDE_CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("western-crete-shell-") && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const response = await fetch(event.request, { signal: controller.signal });
      if (response.ok) {
        try { const cache = await caches.open(CACHE); await cache.put(event.request, response.clone()); } catch (_) { /* Network response remains usable when storage is full. */ }
      }
      return response;
    } catch (_) {
      const cache = await caches.open(CACHE);
      return await cache.match(event.request) || (event.request.mode === "navigate" ? await cache.match("./index.html") : null) || Response.error();
    } finally { clearTimeout(timer); }
  })());
});
