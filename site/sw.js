// Offline support: app shell cached on install; all surahs cached when the page sends
// 'warm' (after the first surah is on screen); everything served cache-first.
// Bump VERSION when files change.
const PREFIX = 'quran-tp-';
const VERSION = PREFIX + 'v2';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'lib/core.mjs', 'data/meta.json',
  'fonts/UthmanicHafs1Ver18.woff2'];
const SURAHS = Array.from({ length: 114 }, (_, i) => `data/s/${String(i + 1).padStart(3, '0')}.json`);
const fresh = (u) => new Request(u, { cache: 'reload' }); // bypass the HTTP cache

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map(fresh))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Sent by the page on each load; skips files already cached, so it resumes after interruptions.
self.addEventListener('message', (e) => {
  if (e.data !== 'warm') return;
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    for (const u of SURAHS) {
      if (!(await c.match(u))) { try { await c.add(fresh(u)); } catch {} }
    }
  })());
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
