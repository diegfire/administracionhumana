const CACHE_NAME = 'kiosco-facil-v18';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=18',
  './app.js?v=18',
  './manifest.json',
  './icon.svg',
  './vendor/zxing.min.js?v=18',
  './data/seed_productos.json',
  './data/clientes_kiosco.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const isSameOrigin = event.request.url.startsWith(self.location.origin);
  const netReq = isSameOrigin ? new Request(event.request, { cache: 'no-cache' }) : event.request;
  event.respondWith(
    fetch(netReq)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});
