// Met en cache l'application et les textes déjà consultés (lecture hors connexion).
const C = 'mondeen-v1';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'extra.js', 'recits.js', 'lib/icons.js', 'logo.svg', 'data/icons.js', 'recits.js', 'lib/adhan.js', 'lib/amiri.woff2', 'data/index.js', 'data/q/1.js', 'data/citadelle.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./'))); });
