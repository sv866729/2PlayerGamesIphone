// Network first, saved copy as the fallback: a push to GitHub Pages shows up on
// the next launch with no version number to bump, and the app still opens offline.
const CACHE = '2pgames';
const SHELL = [
  './', 'manifest.webmanifest', 'css/app.css', 'icons/icon-180.png',
  'js/app.js', 'js/games.js', 'js/store.js', 'js/sound.js',
  'js/comic.js', 'js/touch.js', 'js/cards.js', 'js/solitaire.js', 'js/discs.js', 'js/words.js', 'js/clock.js', 'js/dice.js', 'fonts/bangers.woff2',
];
const PATIENCE = 2500; // ms to wait on a weak signal before using the saved copy

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;

  const fresh = fetch(request.url, { cache: 'no-cache' }).then(async (response) => {
    if (response.ok) await (await caches.open(CACHE)).put(request.url, response.clone());
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));

  event.respondWith((async () => {
    const saved = await (await caches.open(CACHE)).match(request.url, { ignoreSearch: true });
    if (!saved) return fresh;
    const timeout = new Promise((resolve) => setTimeout(resolve, PATIENCE, saved));
    return Promise.race([fresh.then((r) => (r.ok ? r : saved), () => saved), timeout]);
  })());
});
