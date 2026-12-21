/*
 * Belinga Localisation — © 2026 Samuel OLO OLO — Tous droits réservés. Voir LICENCE.
 *
 * finitions.js (v2.37, 2.52 : effet « bouton appuyé » sur tout ce qu'on touche) — dernières touches, communes aux deux pages. Uniquement du mouvement qui RÉPOND
 * à une action de la personne (rien qui bouge tout seul), et tout s'arrête si le téléphone demande
 * moins d'animations (prefers-reduced-motion).
 *  - Chauffeur : « tampon du jour » quand la position est enregistrée (comme la fiche de pointage
 *    qu'on tamponne), petite vibration ; passage doux d'un écran à l'autre ; retour au toucher des boutons.
 *  - Logistique : les chiffres de la page de garde comptent jusqu'à leur valeur à chaque actualisation.
 */
(function () {
  'use strict';
  var reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var anim = !reduit && !!Element.prototype.animate;
  var chauffeur = !!document.getElementById('e-confirme');

  var css = [
    /* retour au toucher et focus clavier visibles partout */
    '.btn, .gros, .type-btn, button { -webkit-tap-highlight-color: transparent; }',
    '.btn:active, .type-btn:active, .btn-menu:active { transform: scale(.97); filter: brightness(.95); }',
    '.btn, .type-btn, .gros { transition: transform .12s ease, filter .12s ease, box-shadow .12s ease; }',
    ':focus-visible { outline: 3px solid #14A896; outline-offset: 2px; }',
    /* tampon du jour */
    '.tampon-jour { width: 168px; height: 168px; margin: 4px auto 10px; display: block; color: #0B8578; }',
    '.tampon-jour .encre { fill: none; stroke: currentColor; }',
    '.tampon-jour text { fill: currentColor; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-weight: 800; }',
    '#e-confirme .ok-rond.remplace { display: none; }',
    '@media (prefers-reduced-motion: reduce) { .btn:active, .type-btn:active { transform: none; } }'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function vibrer(motif) { try { if (navigator.vibrate) navigator.vibrate(motif); } catch (e) { /* ignoré */ } }

  /* ------------------------------------------------------ Chauffeur */
  if (chauffeur) {
    var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    function tampon() {
      var g = new Date(Date.now() + 3600 * 1000);   // heure du Gabon (UTC+1)
      var date = g.getUTCDate() + ' ' + MOIS[g.getUTCMonth()];
      var heure = String(g.getUTCHours()).padStart(2, '0') + ' h ' + String(g.getUTCMinutes()).padStart(2, '0');
      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 200 200'); svg.setAttribute('class', 'tampon-jour'); svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', 'Position enregistrée le ' + JOURS[g.getUTCDay()] + ' ' + date + ' à ' + heure);
      svg.innerHTML =
        '<defs><path id="arc-haut" d="M34 100 A66 66 0 0 1 166 100"/><path id="arc-bas" d="M26 100 A74 74 0 0 0 174 100"/></defs>' +
        '<g transform="rotate(-11 100 100)">' +
        '<circle class="encre" cx="100" cy="100" r="92" stroke-width="5"/>' +
        '<circle class="encre" cx="100" cy="100" r="80" stroke-width="1.6"/>' +
        '<text font-size="14" letter-spacing="2"><textPath href="#arc-haut" startOffset="50%" text-anchor="middle">LOGISTIQUE BELINGA</textPath></text>' +
        '<text font-size="12" letter-spacing="1.8"><textPath href="#arc-bas" startOffset="50%" text-anchor="middle">POSITION POINTÉE</textPath></text>' +
        '<path class="encre" d="M76 82 L93 99 L126 64" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<text x="100" y="124" font-size="17" text-anchor="middle">' + date + '</text>' +
        '<text x="100" y="140" font-size="12" text-anchor="middle">' + heure + '</text>' +
        '</g>';
      return svg;
    }
    var ecranConfirme = document.getElementById('e-confirme');
    var vu = ecranConfirme.hidden;
    new MutationObserver(function () {
      var visible = !ecranConfirme.hidden;
      if (visible && vu) {
        var carte = ecranConfirme.querySelector('.carte');
        var ancien = carte.querySelector('.tampon-jour'); if (ancien) ancien.remove();
        var rond = carte.querySelector('.ok-rond'); if (rond) rond.classList.add('remplace');
        var t = tampon(); carte.insertBefore(t, carte.firstChild);
        vibrer([18, 60, 40]);
        if (anim) {
          // le tampon descend, frappe la fiche, l'encre se pose ; la carte encaisse le coup
          t.animate([
            { transform: 'scale(2.4) rotate(14deg)', opacity: 0 },
            { transform: 'scale(.92) rotate(0deg)', opacity: 1, offset: .62 },
            { transform: 'scale(1.03)', opacity: 1, offset: .8 },
            { transform: 'scale(1)', opacity: 1 }
          ], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' });
          t.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 700, delay: 330, easing: 'ease-out' });
          carte.animate([
            { transform: 'translateY(0)' }, { transform: 'translateY(3px) scale(.995)', offset: .66 }, { transform: 'translateY(0)' }
          ], { duration: 520, easing: 'ease-out' });
        }
      }
      vu = !visible;
    }).observe(ecranConfirme, { attributes: true, attributeFilter: ['hidden'] });

    /* passage doux d'un écran à l'autre (après une action de la personne seulement) */
    var pret = false;
    setTimeout(function () { pret = true; }, 1500);
    document.querySelectorAll('.ecran').forEach(function (e) {
      var cache = e.hidden;
      new MutationObserver(function () {
        if (cache && !e.hidden && pret && anim && document.getElementById('msg-securite') === null) {
          e.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
        cache = e.hidden;
      }).observe(e, { attributes: true, attributeFilter: ['hidden'] });
    });

    /* petite vibration au toucher des grands boutons d'action */
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('.gros, #btn-toujours');
      if (b && !b.disabled) vibrer(10);
    }, true);
  }


  /* ------------------------------------------------------ 2.52 : effet « bouton appuyé » partout
     Tout ce qu'on peut toucher (boutons, tuiles, onglets, liens, cases, rubriques…) s'enfonce
     quand le doigt appuie, puis remonte avec un petit rebond, avec une onde à l'endroit du toucher.
     Si le doigt glisse (défilement), l'effet s'annule tout de suite. */
  (function () {
    var SEL = 'button, a[href], [role="button"], [role="tab"], label, summary, select, ' +
              'input[type="checkbox"], input[type="radio"], input[type="button"], input[type="submit"], ' +
              '.btn, .gros, .hero, .statut-btn, .type-btn, .btn-menu, .toujours, .corriger, .tab, .puce, [data-vue], [onclick]';
    var css2 = [
      '.appuye { transform: scale(.955) translateY(1px) !important; filter: brightness(.9) saturate(1.05) !important;',
      '  box-shadow: inset 0 3px 9px rgba(0,0,0,.22), 0 1px 1px rgba(0,0,0,.06) !important; transition: transform .07s ease, filter .07s ease, box-shadow .07s ease !important; }',
      '.relache { animation: rebond-touche .26s cubic-bezier(.3,1.6,.5,1); }',
      '@keyframes rebond-touche { 0% { transform: scale(.955); } 60% { transform: scale(1.025); } 100% { transform: scale(1); } }',
      '.onde-touche { position: fixed; z-index: 9999; pointer-events: none; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%;',
      '  background: rgba(20,168,150,.35); box-shadow: 0 0 0 2px rgba(20,168,150,.35); animation: onde-touche .45s ease-out forwards; }',
      '@keyframes onde-touche { from { transform: scale(1); opacity: 1; } to { transform: scale(6); opacity: 0; } }',
      '@media (prefers-reduced-motion: reduce) { .appuye { transform: none !important; } .relache, .onde-touche { animation: none; display: none; } }'
    ].join('\n');
    var st2 = document.createElement('style'); st2.textContent = css2; document.head.appendChild(st2);

    function cible(t) {
      if (!t || !t.closest) return null;
      if (t.closest('#msg-securite')) return null;
      var c = t.closest(SEL);
      if (!c) {   // autre élément cliquable (curseur « main »), 4 niveaux au plus
        for (var e = t, n = 0; e && e !== document.body && n < 4; e = e.parentElement, n++) {
          if (getComputedStyle(e).cursor === 'pointer') { c = e; break; }
        }
      }
      if (!c || c.disabled || c.getAttribute('aria-disabled') === 'true') return null;
      if (c.matches('input[type="text"], input[type="tel"], input[type="number"], input[type="password"], input[type="email"], input[type="date"], textarea')) return null;
      /* une case ou un bouton radio : on enfonce plutôt son étiquette si elle existe */
      if (c.matches('input[type="checkbox"], input[type="radio"]') && c.closest('label')) c = c.closest('label');
      return c;
    }

    var actif = null, x0 = 0, y0 = 0, t0 = 0, minuteur = null;
    function lacher(annule) {
      if (!actif) return;
      var el = actif; actif = null;
      var reste = Math.max(0, 110 - (performance.now() - t0));   // un tapotement rapide se voit quand même
      clearTimeout(minuteur);
      minuteur = setTimeout(function () {
        el.classList.remove('appuye');
        if (!annule && anim) {
          el.classList.remove('relache'); void el.offsetWidth; el.classList.add('relache');
          setTimeout(function () { el.classList.remove('relache'); }, 300);
        }
      }, annule ? 0 : reste);
      if (!annule) vibrer(8);
    }
    document.addEventListener('pointerdown', function (ev) {
      if (ev.button !== undefined && ev.button !== 0) return;
      var c = cible(ev.target);
      if (!c) return;
      if (actif && actif !== c) actif.classList.remove('appuye');
      actif = c; x0 = ev.clientX; y0 = ev.clientY; t0 = performance.now();
      clearTimeout(minuteur);
      c.classList.remove('relache');
      c.classList.add('appuye');
      if (anim) {
        var o = document.createElement('span');
        o.className = 'onde-touche'; o.style.left = ev.clientX + 'px'; o.style.top = ev.clientY + 'px';
        document.body.appendChild(o);
        setTimeout(function () { o.remove(); }, 500);
      }
    }, { capture: true, passive: true });
    document.addEventListener('pointermove', function (ev) {
      if (actif && (Math.abs(ev.clientX - x0) > 10 || Math.abs(ev.clientY - y0) > 10)) lacher(true);
    }, { capture: true, passive: true });
    document.addEventListener('pointerup', function () { lacher(false); }, true);
    document.addEventListener('pointercancel', function () { lacher(true); }, true);
    window.addEventListener('blur', function () { lacher(true); });
  })();

  /* ------------------------------------------------------ Logistique */
  var situation = !chauffeur && document.getElementById('situation');
  if (situation) {
    var derniers = {};
    new MutationObserver(function () {
      if (!anim) return;
      situation.querySelectorAll('.couv .chiffre b').forEach(function (b, i) {
        var fin = parseInt(b.textContent, 10);
        if (isNaN(fin) || derniers[i] === fin) { derniers[i] = fin; return; }
        var debut = derniers[i] == null ? 0 : derniers[i]; derniers[i] = fin;
        var t0 = performance.now(), duree = 900;
        (function pas(t) {
          var k = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - k, 3);
          b.textContent = String(Math.round(debut + (fin - debut) * e));
          if (k < 1) requestAnimationFrame(pas);
        })(t0);
      });
    }).observe(situation, { childList: true });
  }
})();

/* ---------------------------------------------------------------------------
   2.56 : bouton QR (partager / installer l'application) + bouton rouge de veille.
   - QR : affiche le code du lien chauffeur, à scanner avec l'appareil photo d'un collègue.
   - Veille : bouton rouge ⏻ ; mise en veille automatique après 1 minute sans toucher l'écran.
     Écran sombre avec un gros bouton rouge : on le touche pour rallumer.
   --------------------------------------------------------------------------- */
(function () {
  var LIEN = 'https://belinga-logistique.github.io/localisation/chauffeur.html';
  var DELAI_VEILLE = 60000;
  var css = document.createElement('style');
  css.textContent = [
    '.bv-dock{position:fixed;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:9000;display:flex;flex-direction:column;gap:10px}',
    '.bv-rond{width:48px;height:48px;border-radius:50%;border:0;display:grid;place-items:center;font-size:22px;cursor:pointer;box-shadow:0 6px 16px rgba(8,40,60,.28);-webkit-tap-highlight-color:transparent}',
    '.bv-qr{background:#fff;color:#0F1B2D;border:2px solid #0B8578}',
    '.bv-on{background:radial-gradient(circle at 35% 30%,#ff5a5a,#C62828 60%,#8E0000);color:#fff}',
    '.bv-on svg,.bv-gros svg{display:block}',
    '.bv-voile{position:fixed;inset:0;z-index:9500;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;text-align:center;padding:24px}',
    '.bv-voile[hidden]{display:none}',
    '.bv-veille{background:radial-gradient(circle at 50% 40%,#123049,#07131F 70%);color:#B9C9D8;animation:bv-entree .5s ease}',
    '@keyframes bv-entree{from{opacity:0}to{opacity:1}}',
    '.bv-gros{width:128px;height:128px;border-radius:50%;border:0;cursor:pointer;color:#fff;background:radial-gradient(circle at 35% 30%,#ff6b6b,#D32F2F 55%,#7F0000);box-shadow:0 0 0 8px rgba(211,47,47,.18),0 0 40px rgba(255,60,60,.55);animation:bv-pouls 2s ease-in-out infinite}',
    '@keyframes bv-pouls{50%{box-shadow:0 0 0 16px rgba(211,47,47,.08),0 0 60px rgba(255,60,60,.8)}}',
    '.bv-heure{font-size:46px;font-weight:800;color:#fff;letter-spacing:1px}',
    '.bv-qrfond{background:rgba(7,19,31,.82)}',
    '.bv-carte{background:#fff;color:#0F1B2D;border-radius:22px;padding:20px;max-width:340px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,.35)}',
    '.bv-carte img{width:100%;max-width:260px;display:block;margin:10px auto;image-rendering:pixelated}',
    '.bv-carte h3{margin:0 0 4px;font-size:18px}.bv-carte p{margin:6px 0;font-size:13.5px;line-height:1.4}',
    '.bv-ligne{display:flex;gap:8px;margin-top:12px}.bv-ligne button{flex:1;padding:12px;border-radius:12px;border:0;font-weight:700;font-size:14px;cursor:pointer}',
    '.bv-p{background:#0B8578;color:#fff}.bv-s{background:#E8EEF3;color:#0F1B2D}',
    '@media (prefers-reduced-motion:reduce){.bv-gros,.bv-veille{animation:none}}'
  ].join('');
  document.head.appendChild(css);

  var ICONE = '<svg width="%" height="%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.3 7.2a8 8 0 1 0 11.4 0"/></svg>';
  var dock = document.createElement('div'); dock.className = 'bv-dock';
  dock.innerHTML = '<button type="button" class="bv-rond bv-qr" aria-label="Code QR de l\'application">▦</button>'
    + '<button type="button" class="bv-rond bv-on" aria-label="Mettre l\'application en veille">' + ICONE.replace(/%/g, 24) + '</button>';
  var veille = document.createElement('div'); veille.className = 'bv-voile bv-veille'; veille.hidden = true;
  veille.innerHTML = '<div class="bv-heure"></div><div>Application en veille</div>'
    + '<button type="button" class="bv-gros" aria-label="Rallumer l\'application">' + ICONE.replace(/%/g, 64) + '</button>'
    + '<div style="font-size:13px;opacity:.8">Touchez le bouton rouge pour rallumer</div>';
  var qr = document.createElement('div'); qr.className = 'bv-voile bv-qrfond'; qr.hidden = true;
  qr.innerHTML = '<div class="bv-carte"><h3>📲 Installer Belinga Loc</h3>'
    + '<p>Le collègue ouvre l\'<b>appareil photo</b> de son téléphone, vise ce code, puis ouvre le lien dans <b>Chrome</b>.</p>'
    + '<img src="icones/qr-chauffeur.png" alt="Code QR du lien de l\'application chauffeur">'
    + '<p style="font-size:12px;color:#55677A;word-break:break-all;text-align:center">' + LIEN + '</p>'
    + '<div class="bv-ligne"><button type="button" class="bv-s" data-copier>Copier le lien</button><button type="button" class="bv-p" data-fermer>Fermer</button></div></div>';
  function poser() {
    document.body.appendChild(dock); document.body.appendChild(qr); document.body.appendChild(veille);
  }
  if (document.body) poser(); else document.addEventListener('DOMContentLoaded', poser);

  function heure() { var d = new Date(); veille.firstChild.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  var minuteur = null, horloge = null;
  function endormir() {
    if (!veille.hidden) return;
    qr.hidden = true; heure(); veille.hidden = false; horloge = setInterval(heure, 15000);
  }
  function reveiller() {
    veille.hidden = true; clearInterval(horloge); armer();
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
  }
  function armer() { clearTimeout(minuteur); minuteur = setTimeout(endormir, DELAI_VEILLE); }
  ['pointerdown', 'keydown', 'scroll', 'touchstart', 'input'].forEach(function (t) {
    window.addEventListener(t, function () { if (veille.hidden) armer(); }, { passive: true, capture: true });
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && veille.hidden) armer(); });
  armer();

  dock.lastChild.addEventListener('click', function (e) { e.stopPropagation(); endormir(); });
  dock.firstChild.addEventListener('click', function () { qr.hidden = false; });
  veille.querySelector('.bv-gros').addEventListener('click', reveiller);
  qr.addEventListener('click', function (e) {
    if (e.target === qr || e.target.hasAttribute('data-fermer')) qr.hidden = true;
    if (e.target.hasAttribute('data-copier')) {
      var b = e.target;
      (navigator.clipboard ? navigator.clipboard.writeText(LIEN) : Promise.reject()).then(function () { b.textContent = '✅ Lien copié'; },
        function () { prompt('Copiez ce lien :', LIEN); });
    }
  });
})();
