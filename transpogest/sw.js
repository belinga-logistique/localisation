// TranspoGest a déménagé vers https://belinga-logistique.github.io/transpogest/ — cet ancien service worker se retire.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('tg-')).map(n => caches.delete(n))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then(l => l.forEach(c => c.navigate('https://belinga-logistique.github.io/transpogest/'))));
});
