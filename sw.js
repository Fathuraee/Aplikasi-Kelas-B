// Selalu ambil versi terbaru, cache hanya dipakai saat offline
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const salin = r.clone(); caches.open('kelas').then(c => c.put(e.request, salin)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
