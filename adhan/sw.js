/* Newest version when there is signal, the saved copy when there is not (or when it is too slow). No build step: list new files here. */
const CACHE = 'adhan-app', FILES = ['./', 'app.css', 'manifest.json', 'js/app.js', 'js/data.js', 'js/notify.js', 'js/player.js', 'js/times.js', 'vendor/adhan.js', 'icons/icon-180.png', 'icons/icon-192.png'];
const HOME = new URL('./', self.location).href;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Prayer notifications from an Adhan Hub. Newer iPhones show them without asking this file.
self.addEventListener('push', e => {
  let n = {}; try { n = e.data.json().notification || {}; } catch (x) { /* show something anyway: phones stop notifications that stay silent */ }
  e.waitUntil(self.registration.showNotification(n.title || 'Prayer time', { body: n.body || '', tag: 'prayer', renotify: true, icon: 'icons/icon-192.png' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(all => { const open = all.find(c => c.url.startsWith(HOME)); return open ? open.focus() : self.clients.openWindow(HOME); }));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return; // recitations go straight to the phone
  const key = e.request.mode === 'navigate' ? HOME : u.origin + u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(key);
    const fresh = fetch(e.request).then(async r => { if (r.ok && !r.redirected) await c.put(key, r.clone()); return r; });
    if (!hit) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return Promise.race([fresh.then(r => r.ok ? r : hit, () => hit), new Promise(ok => setTimeout(ok, 2500, hit))]);
  })());
});
