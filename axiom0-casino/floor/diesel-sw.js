'use strict';
// Offline play for Start Yo Diesel only. Its scope is the game's own page, so the casino's service
// worker, sign-in and ledgers are never touched. Online always wins; the cache is the fallback.
const CACHE = 'diesel-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('diesel-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
// The first visit loads before this worker is in charge, so the page sends its file list to keep.
self.addEventListener('message', (e) => {
  if (e.data?.t !== 'keep' || !Array.isArray(e.data.urls)) return;
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(e.data.urls.filter(own).map((u) => c.add(u)))));
});
function own(u) { const x = new URL(u, self.location.origin); return x.origin === self.location.origin && x.pathname.startsWith('/casino-floor/'); }
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !own(e.request.url) || e.request.headers.has('range')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try { const r = await fetch(e.request); if (r.status === 200) await c.put(e.request, r.clone()); return r; }
    catch { return (await c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' })) || Response.error(); }
  })());
});
