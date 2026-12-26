const CACHE_NAME = 'sitabutr-star-v50';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './portal/portal.css',
  './portal/portal-app.js',
  './manifest.json',
  './shared/sb-client.js',
  './shared/e-sign.js',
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
  if (url.pathname.includes('my-timetable.html') || url.pathname.includes('/functions/v1/')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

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

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (_e) {
    data = { title: 'แจ้งเตือนระบบงานเจ้าหน้าที่', body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'โรงเรียนสีตบุตรบำรุง';
  const targetUrl = data.url || (data.data && data.data.url) || './';
  const unreadCount = Number(data.unreadCount || (data.data && data.data.unreadCount) || 1);
  const options = {
    body: data.body || 'มีแจ้งเตือนใหม่จากระบบโรงเรียนสีตบุตรบำรุง',
    icon: './assets/school-logo.png',
    badge: './assets/school-logo.png',
    vibrate: [200, 100, 200],
    tag: data.tag || ('sitabutr-staff-' + Date.now()),
    renotify: true,
    silent: false,
    timestamp: data.timestamp || Date.now(),
    data: { url: targetUrl, unreadCount },
  };
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, options),
      (self.navigator && typeof self.navigator.setAppBadge === 'function')
        ? self.navigator.setAppBadge(unreadCount).catch(() => {})
        : Promise.resolve(),
    ]),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    Promise.all([
      (self.navigator && typeof self.navigator.clearAppBadge === 'function')
        ? self.navigator.clearAppBadge().catch(() => {})
        : Promise.resolve(),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.focus();
            if ('navigate' in client) client.navigate(targetUrl).catch(() => {});
            return;
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
      }),
    ]),
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    try {
      const appServerKey = event.oldSubscription && event.oldSubscription.options && event.oldSubscription.options.applicationServerKey;
      if (!appServerKey) return;
      const newSub = await self.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey,
      });
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clients) {
        client.postMessage({ type: 'PUSH_SUB_CHANGED', subscription: newSub.toJSON() });
      }
    } catch (_e) {}
  })());
});
