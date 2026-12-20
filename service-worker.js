/*
 * Belinga Localisation Chauffeurs — © 2026 Samuel OLO OLO — Tous droits réservés.
 * Logiciel protégé par le droit d'auteur (Accord de Bangui révisé — OAPI, Annexe VII ; droit gabonais).
 * Reproduction, modification, vente ou réutilisation interdites sans autorisation écrite de l'auteur.
 * Voir LICENCE.
 */
/*
 * Belinga Localisation — service worker (mode hors ligne)
 * ---------------------------------------------------------------------------
 * 1. Garde en mémoire l'application chauffeur : elle s'ouvre même sans réseau.
 *    Stratégie « réseau d'abord » : la dernière version est prise quand le
 *    réseau répond en moins de 4 s, sinon la copie enregistrée est utilisée.
 * 2. Les données (Supabase) et l'interface logistique ne sont JAMAIS mises
 *    en cache ici : aucune position n'est stockée par ce fichier.
 * 3. Envoi en arrière-plan (« Background Sync », Android / Chrome) : au retour
 *    du réseau, les déclarations de position en attente partent même si
 *    l'application est fermée.
 * 4. Alarme continue dès 6 h (toutes les 5 min jusqu'au pointage) et rappels envoyés par le serveur ; un toucher
 *    sur la notification ouvre l'application.
 *
 * Pour publier une nouvelle version : changer VERSION ci-dessous.
 */
'use strict';

importScripts('config.js');          // définit self.LOC_CONFIG (URL + clé publishable)

const VERSION = 'v2.47.0';   // 2.47.0 : application chauffeur en blanc et vert clair, textes noirs, police Plus Jakarta Sans, relief (3D) conservé ; 2.46.0 : application chauffeur en rouge et blanc, en relief (3D) — signalement et barre de séjour restent verts ; 2.45.0 : chauffeurs de Libreville — statut du jour (en mission, disponible, jour de repos, indisponible) + réserve de Libreville côté logistique (du plus longtemps sans mission au plus récent) ; 2.44.0 : photos des provinces qui changent à chaque ouverture avec Internet (20 photos) + barres de séjour sur site animées avec pourcentage côté logistique ; 2.43.0 : bande d'images — les 9 provinces du Gabon (photos libres Wikimedia Commons, nom de la province et du lieu) ; 2.42.0 : logistique — graphique en barres horizontales sur téléphone (ne déborde plus de la carte) ; 2.41.0 : ouverture simple en fondu (étoile et puzzle retirés) + couleurs plus contrastées (chauffeur et logistique) ; 2.40.0 : logistique — ouverture « étoile » (une étoile arrive, se pose, éclate et les rubriques jaillissent) ; 2.39.0 : barre de séjour sur site animée comme un téléchargement, avec le pourcentage ; 2.38.0 : alarme continue de 6 h supprimée ; alarme de fin de rotation (2 jours avant la sortie du site, une fois par jour dès 7 h) ; 2.37.0 : finitions — tampon du jour à chaque pointage, passage doux entre écrans, retour au toucher, chiffres qui comptent côté logistique ; 2.36.0 : bande d'images — nouvelles photos d'engins et du site ; 2.35.0 : bande d'images — photos du terrain retravaillées + 5 photos libres (Unsplash), illustrations retirées ; 2.34.0 : bande d'images défilante (7 photos du terrain + 5 illustrations) ; 2.33.0 : message sécurité + construction en puzzle seulement pour les personnes déjà connectées, pièces posées l'une après l'autre de haut en bas ; 2.32.0 : construction de l'écran : les rubriques tombent du haut et se posent l'une après l'autre ; 2.31.0 : securite.js commun (message sécurité 10 s, aussi côté logistique) + arrivée des rubriques en puzzle ; 2.30.0 : message sécurité affiché 10 secondes ; 2.29.0 : bande vert-jaune-bleu retirée, message défilant « Bonjour, c'est la logistique Belinga ! » ; 2.28.0 : message sécurité HSE de 3 secondes à chaque ouverture (20 messages en rotation) ; 2.27.0 : feuille Google Sheets reliée (mise à jour automatique) + bouton « Couper le lien » ; 2.26.0 : logistique — bouton « Google Sheets » (tableau .xlsx présenté, onglet Résumé) ; 2.25.0 : fin de congé, de congé maladie ou d'absence autorisée -> Disponible à Libreville pour travailler, automatiquement ; 2.24.0 : rotation de 14 jours = 1 semaine de repos + 1 semaine de travail à Libreville, puis passage automatique « Disponible pour retourner sur site » ; 2.23.0 : fin de repos selon la rotation — 14 jours ou moins sur site -> Disponible à Libreville pour travailler ; plus de 14 jours -> nouvelle position « Disponible pour retourner sur site » ; 2.22.0 : fin de repos -> passage automatique « Disponible à Libreville pour travailler » (à confirmer par le chauffeur, l'alarme de 6 h sonne) ; 2.21.0 : repos réservé aux chauffeurs de site (plus de choix « chauffeur de ville ») ; nouvelles positions « Congé maladie » et « Absence autorisée » (premier jour + nombre de jours accordés) ; 2.20.0 : fins de repos / congé regroupées dans « Disponibles à Libreville pour travailler » ; 2.19.0 : « En poste à Libreville » devient « Disponible à Libreville pour travailler » ; 2.18.0 : repos — chauffeur de ville : plus de décompte ni de date de départ sur site ; chauffeur de site : au choix « Nombre de jours » ou « Mes dates » (repos calculé) ; 2.17.0 : alarme continue dès 6 h (toutes les 5 min, application fermée) jusqu'au pointage du jour, aussi pour Libreville et les chauffeurs jamais pointés ; bouton « Télécharger l'application » : invitation de Chrome gardée quand le toucher est trop ancien ; 2.16.0 : « Toujours à … » en un geste (accueil et alarme), statut disponible / en mission, appel et WhatsApp directs, résumé du jour pour la coordination ; empreinte retirée ; 2.15.0 : validation du pointage par empreinte (clé d'accès WebAuthn, vérifiée par la fonction loc-empreinte) ; 2.14.0 : nouveau logo « Équateur » (montagne de fer de Belinga, route, ligne de l'Équateur, repère) ; 2.13.0 : Libreville = en poste (aucune date) ; dates de rotation seulement « En repos » (chauffeur de site / de ville) ; 2.12.0 : nouveau site d'activité « Batouala » ; 2.11.0 : à Libreville, choix « chauffeur de site » / « chauffeur de ville » (ville : nombre de jours de repos, sans dates de site) + bouton « Télécharger l'application » réparé ; 2.10.0 : couleurs du drapeau gabonais côté logistique (barre, tableau de situation, logo) ; 2.9.0 : couleurs du drapeau gabonais côté chauffeur + nouveau logo (repère aux couleurs du Gabon) ; 2.8.0 : bouton « Corriger une erreur » côté chauffeur (dernière déclaration, 7 jours) ; 2.7.0 : position GPS obligatoire et contrôlée (sites + Libreville) ; 2.6.0 : PIN provisoire du chauffeur dans chaque relance WhatsApp ; 2.5.0 : date du prochain départ sur site proposée (arrivée + 7 ou 14 jours) ; 2.4.0 : partie « Disponibles pour le travail » (repos ou congé terminé) ; 2.3.0 : bip de la logistique à chaque signalement, logistique installable sur ordinateur ; 2.2.0 : date de sortie du site (prévue), décompte jusqu'à la sortie ; 2.1.0 : relance WhatsApp et correction des positions par la logistique ; 2.0.0 : application « Belinga seulement » : un seul bouton « Signaler ma position actuelle » (Site Belinga, Makokou, Ikei Boka Boka, Booué, Libreville, repos, congé), dates de rotation, repos calculé (7 ou 14 jours), tableau de situation imprimable pour la logistique ; plus de véhicules, cartes, quartiers, HSE ni alertes. Versions 1.x : voir l'historique git.
const CACHE = 'belinga-loc-' + VERSION;
const FICHIERS_APPLI = [
  './chauffeur.html',
  './legal.html',
  './config.js',
  './situation.js',
  './securite.js',
  './finitions.js',
  './manifest.json',
  './icones/icone-192.png',
  './icones/icone-512.png',
  './icones/icone-maskable-512.png',
  './icones/apple-touch-icon.png',
  './icones/provinces/estuaire.jpg',
  './icones/provinces/haut-ogooue.jpg',
  './icones/provinces/moyen-ogooue.jpg',
  './icones/provinces/ngounie.jpg',
  './icones/provinces/nyanga.jpg',
  './icones/provinces/ogooue-ivindo.jpg',
  './icones/provinces/ogooue-lolo.jpg',
  './icones/provinces/ogooue-maritime.jpg',
  './icones/provinces/woleu-ntem.jpg',
  './polices/plus-jakarta-sans.woff2',
  './icones/provinces/estuaire-2.jpg',
  './icones/provinces/haut-ogooue-2.jpg',
  './icones/provinces/moyen-ogooue-2.jpg',
  './icones/provinces/ngounie-2.jpg',
  './icones/provinces/ngounie-3.jpg',
  './icones/provinces/ogooue-ivindo-2.jpg',
  './icones/provinces/ogooue-lolo-2.jpg',
  './icones/provinces/ogooue-lolo-3.jpg',
  './icones/provinces/ogooue-maritime-2.jpg',
  './icones/provinces/ogooue-maritime-3.jpg',
];
const DELAI_RESEAU_MS = 4000;

/* Installation : copie des fichiers de l'application */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FICHIERS_APPLI.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

/* Activation : suppression des anciennes versions */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((c) => c.startsWith('belinga-loc-') && c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

/* Requêtes : réseau d'abord (4 s max), sinon copie enregistrée */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;            // Supabase, bibliothèques : pas d'interception
  if (url.pathname.endsWith('/logistique.html')) return;      // interface logistique : toujours en ligne
  event.respondWith(reseauPuisCache(event, req));
});

async function reseauPuisCache(event, req) {
  const cache = await caches.open(CACHE);
  const reseau = fetch(req).then((rep) => {
    if (rep && rep.ok && rep.type === 'basic') cache.put(req, rep.clone());
    return rep;
  });
  event.waitUntil(reseau.catch(() => {}));   // la mise à jour continue en arrière-plan
  const delai = new Promise((_, rejeter) => setTimeout(() => rejeter(new Error('délai')), DELAI_RESEAU_MS));
  try {
    return await Promise.race([reseau, delai]);
  } catch {
    const copie = await cache.match(req, { ignoreSearch: true })
      || (req.mode === 'navigate' ? await cache.match('./chauffeur.html') : undefined);
    if (copie) return copie;
    return reseau.catch(() => new Response('Hors ligne : contenu indisponible.', {
      status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    }));
  }
}

/* ---------------------------------------------------------------------------
   Envoi des déclarations en arrière-plan
   --------------------------------------------------------------------------- */
self.addEventListener('sync', (event) => {
  if (event.tag === 'envoi-declarations') event.waitUntil(envoyerEnSerie(true));
});
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'synchroniser') event.waitUntil(envoyerEnSerie(false).catch(() => {}));
});

let chaineEnvois = Promise.resolve();
function envoyerEnSerie(relancerSiEchec) {
  const p = chaineEnvois.then(() => envoyerFile(relancerSiEchec));
  chaineEnvois = p.catch(() => {});
  return p;
}

/** Base locale partagée avec l'application (mêmes nom, version et structure). */
function ouvrirBase() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('belinga-localisation', 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('file')) db.createObjectStore('file', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('decl')) db.createObjectStore('decl', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function operation(db, store, mode, action) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const r = action(tx.objectStore(store));
    tx.oncomplete = () => resolve(r ? r.result : undefined);
    tx.onerror = () => reject(tx.error);
  });
}

/** Même préparation que dans l'application (champs internes retirés). */
function versServeur(d) {
  return {
    id: d.id, lieu: d.lieu, debut_site: d.debut_site || null, fin_site: d.fin_site || null, arrivee: d.arrivee || null, depart_site: d.depart_site || null,
    debut_conge: d.debut_conge || null, fin_conge: d.fin_conge || null,
    latitude: d.latitude ?? null, longitude: d.longitude ?? null, precision_m: d.precision_m ?? null,
    horodatage: d.horodatage, hors_ligne: !!d.hors_ligne, chauffeur_ville: !!d.chauffeur_ville,
    corrige: d.corrige || null,
  };
}

/**
 * Envoie les déclarations du chauffeur connecté.
 * relancerSiEchec = true : une erreur réseau fait échouer la promesse, ce qui
 * demande au navigateur de réessayer plus tard (Background Sync).
 */
async function envoyerFile(relancerSiEchec) {
  const CFG = self.LOC_CONFIG;
  const db = await ouvrirBase();
  const session = await operation(db, 'kv', 'readonly', (s) => s.get('session'));
  if (!session || !session.jeton || !CFG) return;
  const items = (await operation(db, 'decl', 'readonly', (s) => s.getAll()))
    .filter((d) => d.cid === session.chauffeur_id)
    .sort((a, b) => a.horodatage.localeCompare(b.horodatage))
    .slice(0, 100);
  if (!items.length) return;
  let rep;
  try {
    rep = await fetch(`${CFG.SUPABASE_URL}/rest/v1/rpc/loc_declarer`, {
      method: 'POST',
      headers: { apikey: CFG.SUPABASE_CLE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_jeton: session.jeton, p_declarations: items.map(versServeur) }),
    });
  } catch (e) {
    if (relancerSiEchec) throw e;   // pas de réseau : nouvel essai plus tard
    return;
  }
  if (!rep.ok) { if (relancerSiEchec && rep.status >= 500) throw new Error('serveur ' + rep.status); return; }
  const r = await rep.json();
  if (!r.ok) return;                // session expirée / accord retiré : la file est gardée
  await operation(db, 'decl', 'readwrite', (s) => {
    r.acceptes.forEach((id) => s.delete(id));
    r.rejetes.forEach((x) => { if (x.id) s.delete(x.id); });
  });
  const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  fenetres.forEach((c) => c.postMessage({ type: 'envoi-termine', envoyes: r.acceptes.length, rejets: r.rejetes, derniere: r.derniere || null }));
}

/* ---------------------------------------------------------------------------
   Notifications : alarme (continue dès 6 h) ou rappel envoyés par le serveur
   --------------------------------------------------------------------------- */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const url = data.url || './chauffeur.html';
  event.waitUntil((async () => {
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const appli = fenetres.find((c) => c.url.includes('chauffeur.html'));
    if (appli) { appli.postMessage({ type: data.alarme ? 'alarme' : 'rappel' }); return appli.focus(); }
    return self.clients.openWindow(url);
  })());
});

/* Le message est chiffré pour CE téléphone ; il ne contient aucune position. */
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { corps: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(d.titre || 'Belinga Localisation', {
    body: d.corps || 'Signalez votre position.',
    icon: 'icones/icone-192.png', badge: 'icones/icone-192.png',
    tag: d.tag || 'rappel-pointage', renotify: true, requireInteraction: true,
    vibrate: Array.isArray(d.vibrer) ? d.vibrer : [300, 150, 300], silent: false,
    data: { url: d.url || './chauffeur.html?rappel=1', alarme: !!d.alarme },
  }));
});
