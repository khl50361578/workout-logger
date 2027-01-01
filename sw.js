const CACHE_NAME = 'workout-logger-v3-20270101i';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/haruddi-180.png',
  './icons/haruddi-192.png',
  './icons/haruddi-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never cache Google Apps Script sync endpoints
  if (url.hostname.includes('script.google.com') || url.hostname.includes('script.googleusercontent.com')) {
    return;
  }
  if (url.searchParams.has('check')) return; // 버전 확인은 항상 네트워크로
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache' }) : req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
  }
});
