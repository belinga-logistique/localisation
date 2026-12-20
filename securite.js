/*
 * Belinga Localisation — © 2026 Samuel OLO OLO — Tous droits réservés.
 * Voir LICENCE.
 */
/*
 * securite.js (v2.31) — commun à l'application chauffeur et à la page logistique.
 * 1. À chaque ouverture : message sécurité HSE plein écran pendant 10 secondes (touchez pour passer).
 * 2. Ensuite, chaque rubrique de l'écran tombe du haut et se pose l'une après l'autre : l'application se construit.
 * La page indique quelles rubriques animer dans window.SECU_CIBLES (sélecteur CSS), avant de charger ce fichier.
 */
(function () {
  'use strict';
  var DUREE = 10000;
  var css = `/* 2.28 : message sécurité (HSE) à chaque ouverture de l'application — 2.30 : 10 secondes */
#msg-securite { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 22px;
  background: #00593A; color: #fff; transition: opacity .45s ease; }
#msg-securite.part { opacity: 0; pointer-events: none; }
#msg-securite .carte-secu { width: 100%; max-width: 420px; text-align: center; animation: secu-entre .5s ease-out both; }
#msg-securite .bandeau-secu { display: inline-block; background: #FCD116; color: #3B2F00; font-weight: 800; letter-spacing: .06em;
  font-size: 13px; padding: 6px 14px; border-radius: 999px; text-transform: uppercase; }
#msg-securite .icone-secu { font-size: 74px; line-height: 1; margin: 22px 0 10px; filter: drop-shadow(0 6px 12px rgba(0,0,0,.25)); }
#msg-securite h2 { color: #fff; font-size: 1.55rem; line-height: 1.2; margin: 6px 0 10px; }
#msg-securite p { font-size: 1.08rem; line-height: 1.45; margin: 0 auto; max-width: 360px; color: #ECFDF5; }
#msg-securite .signature-secu { margin-top: 22px; font-size: .85rem; color: #BBF7D0; }
#msg-securite .temps-secu { height: 5px; background: rgba(255,255,255,.25); border-radius: 99px; overflow: hidden; margin: 18px auto 0; max-width: 260px; }
#msg-securite .temps-secu i { display: block; height: 100%; width: 100%; background: #FCD116; transform-origin: left; animation: secu-temps 10s linear forwards; }
@keyframes secu-entre { from { opacity: 0; transform: translateY(18px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes secu-temps { from { transform: scaleX(1); } to { transform: scaleX(0); } }
@media (prefers-reduced-motion: reduce) { #msg-securite .carte-secu, #msg-securite .temps-secu i { animation: none; } }
`;
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var M = [
    ['🚗', 'Ceinture attachée', 'Avant de démarrer, tout le monde attache sa ceinture, à l\'avant comme à l\'arrière. Même pour un court trajet.'],
    ['📵', 'Téléphone : zéro au volant', 'Pas d\'appel, pas de message, pas de WhatsApp en roulant. Arrêtez-vous en lieu sûr pour téléphoner.'],
    ['🐢', 'Respectez les limites de vitesse', 'Sur le site comme sur la route nationale : la vitesse affichée est un maximum, pas un objectif.'],
    ['😴', 'Fatigue = danger', 'Paupières lourdes, bâillements ? Arrêtez-vous et reposez-vous. Faites une pause toutes les 2 heures de conduite.'],
    ['🍺', 'Zéro alcool, zéro drogue', 'Tolérance zéro avant et pendant le service. Ni alcool, ni drogue, ni médicament qui endort.'],
    ['🔎', 'Tour du véhicule avant de partir', 'Pneus, freins, feux, niveaux, essuie-glaces, trousse de secours : contrôlez avant chaque départ et signalez toute anomalie.'],
    ['↔️', 'Gardez vos distances', 'Laissez au moins 3 secondes avec le véhicule devant, et doublez la distance sur la latérite, la pluie ou la poussière.'],
    ['🌧️', 'Route mouillée, conduite adaptée', 'Pluie, boue, latérite glissante : ralentissez, allumez vos feux et évitez les freinages brusques.'],
    ['🛡️', 'Conduite défensive', 'Anticipez les erreurs des autres. Regardez loin devant, contrôlez vos rétroviseurs et restez maître de votre véhicule.'],
    ['🚧', 'Sur le site, les engins ont la priorité', 'Restez visible, gardez vos distances avec les engins miniers et attendez le signal avant de passer.'],
    ['🦺', 'Portez vos EPI', 'Gilet haute visibilité, chaussures de sécurité, casque et lunettes : vos équipements de protection vous protègent quand vous descendez du véhicule.'],
    ['🐒', 'Attention aux animaux et aux piétons', 'Dans les villages et en forêt, réduisez la vitesse : un enfant, un piéton ou un animal peut traverser à tout moment.'],
    ['🚙', 'En convoi, restez en contact', 'Gardez l\'ordre et la distance du convoi, et signalez tout arrêt par radio au chef de convoi.'],
    ['🔦', 'Conduite de nuit', 'Évitez de rouler de nuit hors autorisation. Si vous devez le faire : feux propres, vitesse réduite et vigilance renforcée.'],
    ['🅿️', 'Stationnez en marche arrière', 'Garez-vous prêt à repartir, frein à main serré, moteur coupé, clés retirées et véhicule bien en vue.'],
    ['🗣️', 'Signalez les dangers et les incidents', 'Un presque-accident aujourd\'hui peut éviter un accident demain. Signalez-le tout de suite à votre superviseur et au HSE.'],
    ['🛑', 'Stop si ce n\'est pas sûr', 'Vous avez le droit et le devoir d\'arrêter une tâche ou un trajet dangereux. Personne ne vous le reprochera.'],
    ['🧯', 'Connaissez votre trousse d\'urgence', 'Extincteur, triangle, trousse de secours, numéro d\'urgence de la logistique : vérifiez qu\'ils sont à bord et que vous savez vous en servir.'],
    ['💧', 'Hydratez-vous', 'La chaleur fatigue et ralentit les réflexes. Gardez de l\'eau à bord et buvez régulièrement pendant le service.'],
    ['👨‍👩‍👧', 'On vous attend à la maison', 'Chaque trajet compte. Conduisez prudemment : votre famille vous attend ce soir.']
  ];
  var dernier = -1;
  try { dernier = Number(localStorage.getItem('loc.secu.dernier')); } catch (e) { /* stockage indisponible */ }
  var i = Math.floor(Math.random() * M.length);
  if (i === dernier) i = (i + 1) % M.length;
  try { localStorage.setItem('loc.secu.dernier', String(i)); } catch (e) { /* ignoré */ }

  var el = document.createElement('div');
  el.id = 'msg-securite'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-label', 'Message sécurité');
  el.innerHTML = '<div class="carte-secu"><span class="bandeau-secu">⚠️ Message sécurité · HSE</span>'
    + '<div class="icone-secu"></div><h2></h2><p></p><div class="temps-secu"><i></i></div>'
    + '<div class="signature-secu">Logistique Fortescue Belinga · Zéro accident</div></div>';
  el.querySelector('.icone-secu').textContent = M[i][0];
  el.querySelector('h2').textContent = M[i][1];
  el.querySelector('p').textContent = M[i][2];
  document.body.insertBefore(el, document.body.firstChild);

  var reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Construction de l'écran : les rubriques tombent du haut et se posent l'une après l'autre. */
  function poserRubriques() {
    if (reduit || !Element.prototype.animate) return;
    var sel = window.SECU_CIBLES || 'header, main > *';
    var liste = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (e) {
      if (e.id === 'msg-securite' || e.tagName === 'SCRIPT') return false;
      var r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top < window.innerHeight * 1.4;
    }).slice(0, 16);
    // 2.32 : chaque rubrique tombe du haut et se pose avec un petit rebond (« boum »), l'une après l'autre :
    // l'application se construit sous les yeux de l'utilisateur.
    liste.forEach(function (e, n) {
      e.animate([
        { opacity: 0, transform: 'translateY(-180px)', easing: 'cubic-bezier(.55,0,1,.45)' },   // chute
        { opacity: 1, transform: 'translateY(0) scale(1.02, .94)', offset: .62, easing: 'ease-out' },  // impact
        { opacity: 1, transform: 'translateY(-10px) scale(.99, 1.02)', offset: .8, easing: 'ease-in' }, // rebond
        { opacity: 1, transform: 'none' }                                                          // posé
      ], { duration: 650, delay: 380 + n * 200, fill: 'backwards' });
    });
  }

  var fini = false;
  function fermer() {
    if (fini) return; fini = true;
    el.classList.add('part');
    poserRubriques();
    setTimeout(function () { el.remove(); }, 500);
  }
  setTimeout(fermer, DUREE);
  el.addEventListener('click', fermer);
})();
