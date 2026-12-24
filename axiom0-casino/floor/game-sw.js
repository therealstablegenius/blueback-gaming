'use strict';
// Install support for the store pages. Each registration covers one page only, so the casino's own worker,
// sign-in and ledgers are never touched. Online always wins; saved files are the fallback.
const CACHE = 'game:' + new URL(self.registration.scope).pathname;
const own = (u) => { const x = new URL(u); return x.origin === self.location.origin && x.pathname.startsWith('/casino-floor/'); };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !own(e.request.url) || e.request.headers.has('range')) return;
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request);
      if (r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {})); }
      return r;
    } catch { return (await (await caches.open(CACHE)).match(e.request)) || Response.error(); }
  })());
});
