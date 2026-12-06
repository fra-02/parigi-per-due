const prefix = 'paris-a-deux:' + self.registration.scope + ':';
const cacheName = prefix + '__BUILD_ID__';
const files = /* ASSET_LIST */ [];
const urls = files.map(file => new URL(file, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(urls.map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (!url.href.startsWith(self.registration.scope)) return;
  const key = event.request.mode === 'navigate' ? urls[1] : url.href;
  if (!urls.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(key) || fetch(event.request);
  })());
});

self.addEventListener('message', event => {
  if (event.data !== 'offline-status') return;
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const stored = new Set((await cache.keys()).map(request => request.url));
    event.ports[0]?.postMessage(urls.length > 0 && urls.every(url => stored.has(url)));
  })());
});
