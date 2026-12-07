// Offline support: app shell cached on install, all surahs cached in the background,
// then everything is served cache-first. Bump VERSION when files change.
const VERSION = 'v1';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'lib/core.mjs', 'data/meta.json',
  'fonts/UthmanicHafs1Ver18.woff2'];
const SURAHS = Array.from({ length: 114 }, (_, i) => `data/s/${String(i + 1).padStart(3, '0')}.json`);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
  // Background warm-up, one file at a time so reading is never starved.
  (async () => {
    const c = await caches.open(VERSION);
    for (const u of SURAHS) {
      if (!(await c.match(u))) { try { await c.add(u); } catch {} }
    }
  })();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok) c.put(e.request, res.clone());
    return res;
  })());
});
