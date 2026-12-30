// Keep the previous release usable until the entire offline bundle is ready.
const cacheName = 'display-chess-20261230-1';
const files = [
  './',
  'index.html',
  'app.js?v=styles-2',
  'art.js',
  'collection.js',
  'finishes.js',
  'display.js',
  'pieces.js',
  'sounds.js',
  'chess-rules.js',
  'trainer.js',
  'review-game.js',
  'tabletop.css',
  'club.css',
  'manifest.webmanifest?v=icons-20260916',
  'favicon-32.png?v=icons-20260916',
  'favicon.png?v=icons-20260916',
  'apple-touch-icon.png?v=icons-20260916',
  'display-icon.png',
  '.well-known/meta-wearables-manifest.json',
  'favicon-192.png',
  'favicon-512.png',
  'icon-512.png',
  'engine/worker.js',
  'engine/stockfish-18-lite-single.js',
  'engine/worker.wasm',
  ...'game stockfish maia maia-net maia-worker puzzles puzzle-sets puzzles-data academy progress openings openings-data text settings pgn review'
    .split(' ')
    .map((n) => 'compass/' + n + '.js'),
];
// Maia is large and not everyone uses it. Cache it if there is room,
// but do not let it block offline play for everyone else.
const optionalFiles = ['engine/maia3-5m-int8.bin'];
self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(
        files.map((f) => new Request(new URL(f, self.registration.scope), { cache: 'reload' })),
      );
      for (const f of optionalFiles) {
        try {
          await cache.add(new Request(new URL(f, self.registration.scope), { cache: 'reload' }));
        } catch {
          // Not enough room for Maia. Stockfish offline play still works.
        }
      }
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      await self.clients.claim();
      for (const name of await caches.keys())
        if (name.startsWith('display-chess-') && name !== cacheName) await caches.delete(name);
    })(),
  ),
);
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      const response = await fetch(e.request);
      if (response.ok) {
        try {
          await cache.put(e.request, response.clone());
        } catch {
          // Cache full. The app still works online.
        }
      }
return response;
    })(),
  );
});
