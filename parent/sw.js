const PARENT_CACHE = 'sitabutr-parent-v3';
const PARENT_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  '../shared/sb-client.js',
  '../shared/security.js',
  '../shared/i18n-engine.js',
  '../assets/campus-bg.webp',
  '../assets/school-logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PARENT_CACHE).then((cache) => cache.addAll(PARENT_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('sitabutr-parent-') && key !== PARENT_CACHE)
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

  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(PARENT_CACHE).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((m) => m || (event.request.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
