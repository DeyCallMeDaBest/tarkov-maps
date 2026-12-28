/* Service worker v2 — app files and game data: network first (so updates land immediately), cached copy when offline.
   Map imagery / icons / Leaflet: cache first. GET only. */
const SHELL = 'tkm-shell-v2', ART = 'tkm-art-v2';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k !== SHELL && k !== ART).map(k => caches.delete(k)));
  await self.clients.claim();
})()); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin){
    e.respondWith((async () => {
      const cache = await caches.open(SHELL);
      try{ const r = await fetch(req); if (r && r.ok) cache.put(req, r.clone()); return r; }
      catch(err){ const c = await cache.match(req, {ignoreSearch: url.pathname.endsWith('.json') ? false : true}); if (c) return c; throw err; }
    })());
  }else if (/assets\.tarkov\.dev|cdnjs\.cloudflare\.com/.test(url.hostname)){
    e.respondWith((async () => {
      const cache = await caches.open(ART);
      const c = await cache.match(req); if (c) return c;
      const r = await fetch(req); if (r && (r.ok || r.type === 'opaque')) cache.put(req, r.clone()); return r;
    })());
  }
});
