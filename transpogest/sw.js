// TranspoGest — fonctionnement hors ligne (l'appli s'ouvre sans réseau).
const VERSION = 'tg-1.5.0';
const FICHIERS = ['./', './index.html', './manifest.json', './icone-192.png', './icone-512.png', './icone-maskable-512.png', './lib/jspdf.umd.min.js', './lib/jspdf.plugin.autotable.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('tg-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
// Réseau d'abord (toujours la dernière version), copie gardée pour l'utilisation hors ligne
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copie = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copie)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});

// Alarme de 18 h 30 : notification qui sonne, renvoyée toutes les 5 minutes par le serveur tant que la déclaration n'est pas faite
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch { m = { corps: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(m.titre || '⏰ Déclaration des passagers', {
    body: m.corps || "Vous n'avez pas encore déclaré les passagers transportés aujourd'hui.",
    icon: 'icone-192.png', badge: 'icone-192.png', tag: 'tg-alarme', renotify: true, requireInteraction: true,
    vibrate: [600, 300, 600, 300, 600], data: { url: m.url || './?alarme=1' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const cible = new URL(e.notification.data && e.notification.data.url || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const ouvert = l.find(c => c.url.startsWith(self.registration.scope));
    return ouvert ? ouvert.focus().then(c => c.navigate ? c.navigate(cible) : c) : clients.openWindow(cible);
  }));
});
