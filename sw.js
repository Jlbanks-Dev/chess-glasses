// Cache the app and Stockfish first, one file at a time. The glasses
// connection is slow, so parallel downloads and the Maia model must not
// block offline play. Maia caches itself when first used online.
const cacheName = 'display-chess-20261230-2';
const files = [
  './',
  'index.html',
  'app.js?v=20261230-2',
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

async function report(message) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const client of clients) client.postMessage(message);
}

self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const failed = [];
      for (const [index, file] of files.entries()) {
        try {
          await cache.add(new Request(new URL(file, self.registration.scope), { cache: 'reload' }));
        } catch {
          failed.push(file);
        }
        await report({ type: 'offline-progress', done: index + 1, total: files.length, file });
      }
      if (failed.length) throw new Error('Offline cache failed: ' + failed.join(', '));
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