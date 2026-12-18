const CACHE_NAME = "kasir-migi-v195";
const APP_SHELL = [
  "/app",
  "/pos.html",
  "/index.html",
  "/styles.css",
  "/app.js",
  "/manifest.json",
  "/offline.html",
  "/assets/favicon-migi.png",
  "/assets/logo-migi.svg",
  "/assets/logo-migi-print.png",
  "/assets/vendor/qrcode-generator.js",
  "/assets/logo-migi.png",
  "/assets/logo-miginew.png",
  "/assets/logo-miginew-transparent.png",
  "/assets/logo-paw.png",
  "/assets/logo-paw-blue-transparent.png",
  "/assets/pwa-icon-192.png",
  "/assets/pwa-icon-512.png",
  "/assets/qris-migi.jpg",
  "/photobooth/",
  "/photobooth/index.html",
  "/photobooth/style.css",
  "/photobooth/app.js",
  "/assets/phosphor.css",
  "/assets/phosphor/Phosphor.woff2",
  "/assets/phosphor/Phosphor-Fill.woff2"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Terima perintah SKIP_WAITING dari app agar SW baru langsung aktif
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => null);
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("/offline.html"))),
    );
    return;
  }

  const url = new URL(request.url);
  // File statis besar: network-first — selalu ambil versi terbaru dari server,
  // simpan ke cache, fallback ke cache hanya jika benar-benar offline.
  if (["/app", "/app.js", "/styles.css", "/pos.html"].includes(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => null);
          }
          return response;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => null);
          }
          return response;
        });
      }),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => null);
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
