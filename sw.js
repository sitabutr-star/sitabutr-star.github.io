const CACHE_NAME = 'sitabutr-star-v5';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './shared/sb-client.js',
  './shared/security.js',
  './shared/theme-sky.css',
  './shared/i18n-engine.js',
  './shared/sso-bridge.js',
  './assets/campus-bg.webp',
  './assets/school-logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('sitabutr-star-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/parent/')) return; // Parent PWA manages its own scope

  // Network-First (no-store) for all same-origin assets so every device stays 100% live
  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((m) => m || (event.request.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
