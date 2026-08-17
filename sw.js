const CACHE = 'fieldpunch-v2'; // bumped so every installed device drops its old cache
                                // (v1 had a bug where /api/kv and /api/kv-list responses
                                // got cached and could be served back as stale "synced" data)
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

// Network-first for the app shell so updates land quickly; fall back to cache when offline.
// Live data calls (/api/kv, /api/kv-list, and the raw Netlify Functions path) are NEVER
// intercepted or cached here — they must always hit the network fresh, otherwise the admin
// dashboard and rep records can silently serve stale data back as if it synced correctly.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/.netlify/functions/')) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
