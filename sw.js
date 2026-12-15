// Offline support: serve from cache, refresh the cache in the background so the next launch gets updates.
const CACHE = 'glint-v1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/site.css',
  'js/main.js', 'js/shell.js', 'js/profile.js', 'js/store.js', 'js/util.js',
  'js/games/index.js', 'js/games/poly.js', 'js/games/angle.js', 'js/games/area.js', 'js/games/beat.js',
  'js/games/change.js', 'js/games/cut.js', 'js/games/glimpse.js', 'js/games/mirror.js', 'js/games/path.js',
  'js/games/pattern.js', 'js/games/sudoku.js', 'js/games/track.js', 'js/games/turn.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith('http')) return;
  const net = fetch(e.request).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  });
  e.respondWith(caches.match(e.request).then(hit => hit || net));
  e.waitUntil(net.catch(() => {}));
});
