/* Keeps the whole app on the phone, so it opens without signal. The build fills in VERSION and FILES. */
const VERSION = '566e2e443585', FILES = ["app-only.css", "app.css", "fonts/archivo-latin-ext.woff2", "fonts/archivo-latin.woff2", "fonts/archivo.css", "icons/icon-180.png", "./", "js/app.js", "js/backup.js", "js/charts.js", "js/engine.js", "js/figure.js", "js/garmin.js", "js/home.js", "js/importer.js", "js/indoors.js", "js/library.js", "js/measure.js", "js/plan.js", "js/progress.js", "js/sample.js", "js/session.js", "js/store.js", "js/ui.js", "js/views.js", "js/wall.js", "manifest.json", "vendor/preact-htm.js"];
const CACHE = 'jump-coach-' + VERSION, HOME = new URL('./', self.location).href, WANTED = new Set(FILES.map(f => new URL(f, self.location).href));

// A copy with nothing left over from how it travelled. Browsers refuse to open a page from a copy that was redirected on the way.
const plain = async r => new Response(await r.blob(), { status: 200, headers: { 'content-type': r.headers.get('content-type') || '' } });

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await Promise.all(FILES.map(async f => { const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw new Error(`${f}: ${r.status}`); await c.put(new URL(f, self.location).href, await plain(r)); }));
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('jump-coach-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  const key = e.request.mode === 'navigate' ? HOME : u.origin + u.pathname; if (!WANTED.has(key)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(key); if (hit) return hit;
    const r = await fetch(e.request.mode === 'navigate' ? key : e.request); if (r.ok) await c.put(key, await plain(r.clone())); return r; // the phone cleared its copy: get it again
  })());
});
