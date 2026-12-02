/* SakuKu service worker — menyimpan file aplikasi agar bisa dibuka tanpa internet.
   Data keuangan TIDAK pernah disimpan di sini; data ada di IndexedDB perangkat. */
const VERSION = 'sakuku-v1.2.0';
const SHELL = [
  './',
  './index.html',
  './css/style.css',
  './js/scan.js',
  './js/ocr-worker.js',
  './js/app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // tidak pernah menyentuh situs lain
  // Halaman lain di situs yang sama (mis. ulang-tahun/) bukan bagian aplikasi: jangan disentuh.
  if (url.pathname.startsWith(new URL('./ulang-tahun/', self.registration.scope).pathname)) return;

  // Halaman: coba jaringan dulu (agar pembaruan cepat masuk), jatuh ke cache saat offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // File statis: cache dulu, lalu perbarui di belakang layar.
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
