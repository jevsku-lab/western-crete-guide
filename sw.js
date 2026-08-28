const CACHE = "western-crete-shell-v6";
const MEDIA_SHELL = ["./assets/media/afrata.jpg", "./assets/media/antikristo.jpg", "./assets/media/anydri.jpg", "./assets/media/beehives.jpg", "./assets/media/bougatsa.jpg", "./assets/media/boureki.jpg", "./assets/media/chaniaMarket.jpg", "./assets/media/charma.jpg", "./assets/media/cheesePlate.jpg", "./assets/media/cheeseStorage.jpg", "./assets/media/dakos.jpg", "./assets/media/deliana.jpg", "./assets/media/fish.jpg", "./assets/media/gialiskari.jpg", "./assets/media/graviera.jpg", "./assets/media/honeyYogurt.jpg", "./assets/media/imbros.jpg", "./assets/media/kissamosMuseum.jpg", "./assets/media/komolithi.jpg", "./assets/media/loutro.jpg", "./assets/media/oliveGrove.jpg", "./assets/media/phalasarna.jpg", "./assets/media/theriso.jpg", "./assets/media/typography.jpg", "./assets/media/vineyard.jpg", "./assets/media/zucchiniFlowers.jpg"];
const APP_SHELL = ["./", "./index.html", "./styles.css", "./app.js", "./favicon.svg", "./manifest.webmanifest", "./data/guide-data.js", "./data/media-data.js", ...MEDIA_SHELL];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    await Promise.allSettled(APP_SHELL.map((url) => cache.add(url)));
  }).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match(event.request).then((cached) => cached || (event.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});
