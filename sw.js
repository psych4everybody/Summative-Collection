/* Keeps the portal and the encrypted test files available if a device reloads while offline.
   ping.txt is never cached: the page uses it to tell whether the device is really online. */
const V = 'sa-20261128071916-13e6';

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(V)
      .then((c) => c.addAll(['./', 'index.html', 'bundles.json']))
      .catch(() => {})
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) { if (k !== V) await caches.delete(k); }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'precache' && Array.isArray(e.data.urls)) {
    e.waitUntil(caches.open(V).then((c) => c.addAll(e.data.urls)).catch(() => {}));
  }
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (u.pathname.endsWith('/ping.txt')) {
    e.respondWith(fetch(r, { cache: 'no-store' }));
    return;
  }
  e.respondWith(
    fetch(r)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(V).then((c) => c.put(r, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(r, { ignoreSearch: true }).then((m) => m || (r.mode === 'navigate' ? caches.match('index.html') : undefined))
      )
  );
});
