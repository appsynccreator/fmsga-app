/* FMSGA Service Worker v2.0
 * Perubahan dari v1:
 *  - Strategi NETWORK-FIRST untuk file milik shell (index.html, manifest, ikon, dll):
 *    selalu ambil versi terbaru dari GitHub; cache hanya dipakai saat offline.
 *    (v1 memakai cache-first sehingga shell lama tersimpan terus dan tidak pernah ter-update.)
 *  - Nama cache dinaikkan ke v2 agar cache lama terhapus saat aktivasi.
 *  - Permintaan lintas-origin (Apps Script, Google Fonts, CDN) tidak disentuh service worker.
 */
const CACHE = 'fmsga-v2';
const SHELL = ['./'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Hanya file milik shell (same-origin). Apps Script, fonts, CDN: langsung ke jaringan.
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./') : undefined))
      )
  );
});
