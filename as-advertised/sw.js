/* Newest version when there is signal, the saved copy when there is not (or when it is too slow). No build step: just list new files here. */
const CACHE = 'as-advertised', FILES = ['./', 'game.css', 'manifest.json', 'js/main.js', 'js/sim.js', 'js/milestones.js', 'js/bot.js', 'js/view.js', 'js/sound.js', 'vendor/three.module.min.js', 'fonts/lilita-one.woff2', 'icons/icon-180.png', 'icons/icon-192.png'];
const HOME = new URL('./', self.location).href;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return;
  const key = e.request.mode === 'navigate' ? HOME : u.origin + u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(key);
    const fresh = fetch(e.request).then(async r => { if (r.ok && !r.redirected) await c.put(key, r.clone()); return r; });
    if (!hit) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return Promise.race([fresh.catch(() => hit), new Promise(ok => setTimeout(ok, 2500, hit))]);
  })());
});
