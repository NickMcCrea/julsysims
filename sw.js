// Keeps the game playable offline once it has been opened. Bump the number when the list of files changes.
const CACHE = 'julsysims-v4';
const FILES = ['./', './index.html', './manifest.webmanifest',
  './src/main.js', './src/view.js', './src/camera.js', './src/ground.js', './src/houses.js', './src/alive.js', './src/sprites.js', './src/audio.js', './src/sim.js', './src/path.js', './src/world.js', './src/catalog.js', './src/life.js', './src/village.js', './src/cottage.js', './src/goals.js', './src/style.css',
  './assets/fonts/fredoka-600.woff2', './assets/fonts/fredoka-700.woff2', './assets/icons/icon-192.png', './assets/icons/icon-512.png',
  './assets/sprites/house.webp', './assets/sprites/house.json', './assets/sprites/furniture.webp', './assets/sprites/furniture.json', './assets/sprites/garden.webp', './assets/sprites/garden.json',
  './assets/sprites/extras.webp', './assets/sprites/extras.json', './assets/sprites/harvest.webp', './assets/sprites/harvest.json',
  './assets/sprites/nature.webp', './assets/sprites/nature.json', './assets/sprites/cottage.webp', './assets/sprites/cottage.json', './assets/sprites/roof.webp',
  './assets/sprites/ground_grass.webp', './assets/sprites/ground_autumn.webp', './assets/sprites/ground_winter.webp', './assets/sprites/ground_dirt.webp',
  './assets/sprites/village.webp', './assets/sprites/village.json', './assets/sprites/westie.webp', './assets/sprites/westie.json', './assets/sprites/bunny.webp', './assets/sprites/bunny.json', './assets/sprites/cat.webp', './assets/sprites/cat.json',
  './assets/sprites/bear.webp', './assets/sprites/bear.json', './assets/sprites/fox.webp', './assets/sprites/fox.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  // Other games on the same address have their own caches: only clear out our own old ones.
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('julsysims-') && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Network first, so a new version shows up next time there is signal; the saved copy is for when there is none.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }))));
});
