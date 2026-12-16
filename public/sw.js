/* Service worker de Regulando Emociones: deja la app lista para usarse sin internet.
 * scripts/build-web.mjs rellena la ruta base, la versión y la lista de archivos al compilar. */

const BASE = '__BASE__';
const CACHE = 'regulando-__VERSION__';
const PRECACHE = __PRECACHE__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('regulando-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Solo se atiende lo propio; WhatsApp y cualquier otro sitio pasan directo.
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;

  // Navegación (abrir la app o cualquier ruta como /kit): siempre la app guardada.
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match(BASE + 'index.html').then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE).then((cache) => cache.put(BASE + 'index.html', copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || network;
      }),
    );
    return;
  }

  // Archivos (JS, íconos, fuentes): primero el caché, luego la red.
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
