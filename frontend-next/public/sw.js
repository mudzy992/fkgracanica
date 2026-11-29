const CACHE_NAME = 'fk-gracanica-next-v1';
const PRECACHE = ['/offline.html', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-512-maskable.png'];
const IMMUTABLE_PREFIX = '/_next/static/';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => (key === 'fk-gracanica-v3' || key.startsWith('fk-gracanica-next-')) && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function isApiPath(pathname) {
  return pathname.startsWith('/api/');
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isApiPath(url.pathname)) return;

  // Navigation and HTML are network-only. Never store personalized server
  // responses; use a small static offline document when navigation fails.
  if (request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(fetch(request).catch(async () => (await caches.match('/offline.html')) || Response.error()));
    return;
  }

  // Cache only immutable Next build assets. Dynamic uploads and user/media
  // endpoints are deliberately excluded to avoid stale or private content.
  if (!url.pathname.startsWith(IMMUTABLE_PREFIX)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    const cacheControl = response.headers.get('cache-control') || '';
    if (response.ok && !response.headers.has('set-cookie') && /(?:public|immutable)/i.test(cacheControl)) {
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
