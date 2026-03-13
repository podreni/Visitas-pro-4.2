// ============================================================
//  PRODENI v4.2 — Service Worker
//  Caché offline + Sincronización mejorada
// ============================================================

const CACHE_NAME = 'prodeni-v4.2';
const SYNC_TAG   = 'prodeni-sync';

const CACHE_FILES = [
  './',
  './index.html',
  './tecnico.html',
  './admin.html',
  './session.js',
  './manifest.json',
  './Logo.png',
  './Logo_sin_fondo.png',
  './icon-192.png',
  './icon-512.png',
  'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(CACHE_FILES.map(url => cache.add(url).catch(() => {})))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.hostname.includes('script.google.com')) {
    e.respondWith(fetch(e.request).catch(() =>
      new Response(JSON.stringify({ status: 'error', message: 'Sin conexión' }),
        { headers: { 'Content-Type': 'application/json' } })
    ));
    return;
  }
  e.respondWith(
    caches.match(e.request).then(cached => {
      const networkFetch = fetch(e.request).then(res => {
        if (res.ok && e.request.method === 'GET') {
          caches.open(CACHE_NAME).then(c => c.put(e.request, res.clone()));
        }
        return res;
      }).catch(() => null);
      return cached || networkFetch || caches.match('./index.html');
    })
  );
});

self.addEventListener('sync', e => {
  if (e.tag === SYNC_TAG) e.waitUntil(syncPending());
});

async function syncPending() {
  const clients = await self.clients.matchAll();
  clients.forEach(client => client.postMessage({ type: 'FORCE_SYNC' }));
}

self.addEventListener('message', e => {
  if (e.data?.type === 'SAVE_CONFIG') {
    // Guardar configuración si es necesario
  }
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});