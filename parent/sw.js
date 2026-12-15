const PARENT_CACHE = 'sitabutr-parent-v4';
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

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (_e) {
    data = { title: 'แจ้งเตือนระบบผู้ปกครอง', body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'โรงเรียนสีตบุตรบำรุง (ผู้ปกครอง)';
  const targetUrl = data.url || (data.data && data.data.url) || './';
  const unreadCount = Number(data.unreadCount || (data.data && data.data.unreadCount) || 1);
  const options = {
    body: data.body || 'มีแจ้งเตือนใหม่เกี่ยวกับบุตรหลานของท่าน',
    icon: '../assets/school-logo.png',
    badge: '../assets/school-logo.png',
    vibrate: [200, 100, 200],
    tag: data.tag || ('sitabutr-parent-' + Date.now()),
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
