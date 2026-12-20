/*
 * Belinga Localisation — © 2026 Samuel OLO OLO — Tous droits réservés.
 * Voir LICENCE.
 */
/*
 * etoile.js (v2.40) — ouverture « cinéma » de la page logistique.
 * 1. Une étoile filante traverse l'écran avec une traînée d'étincelles et vient se poser au centre.
 * 2. Elle grossit et brille de plus en plus fort, puis ÉCLATE : flash, onde de choc et gerbe d'étincelles
 *    aux couleurs du Gabon (vert, jaune, bleu) et or.
 * 3. Les rubriques de la page jaillissent du point d'explosion, se dispersent et se posent à leur place.
 * Utilisation : window.LocEtoile.jouer(selecteurDesRubriques). Touchez l'écran pour passer.
 * Rien si la personne a demandé « moins d'animations » sur son téléphone / ordinateur.
 */
(function () {
  'use strict';
  var COULEURS = ['#009E60', '#FCD116', '#3A75C4', '#FFFFFF', '#FFD27A', '#FFE9A8'];
  var ARRIVEE = 1150, CHARGE = 450, ECLAT = ARRIVEE + CHARGE, FIN = ECLAT + 2400;
  var enCours = false;

  function rubriques(sel) {
    return Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (e) {
      var r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top < window.innerHeight && r.bottom > 0;
    }).slice(0, 24);
  }

  function jouer(sel) {
    var reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (enCours || reduit || !Element.prototype.animate) return;
    var cv = document.createElement('canvas');
    if (!cv.getContext) return;
    enCours = true;
    var W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9999;pointer-events:auto;cursor:pointer';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var g = cv.getContext('2d'); g.scale(dpr, dpr);
    var cx = W / 2, cy = Math.min(H * 0.45, H / 2);
    var depart = { x: W + 60, y: -60 }, ctrl = { x: W * 0.15, y: H * 0.05 };
    var particules = [], t0 = performance.now(), eclate = false, anims = [];

    /* Les rubriques : cachées au centre jusqu'à l'explosion, puis projetées à leur place */
    rubriques(sel).forEach(function (e) {
      var r = e.getBoundingClientRect();
      var dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      var dist = Math.sqrt(dx * dx + dy * dy), rot = (Math.random() * 2 - 1) * 28;
      anims.push(e.animate([
        { opacity: 0, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.04) rotate(' + rot + 'deg)' },
        { opacity: 1, offset: 0.55, transform: 'translate(' + (-dx * 0.07) + 'px,' + (-dy * 0.07) + 'px) scale(1.05) rotate(' + (-rot * 0.12) + 'deg)' },
        { opacity: 1, offset: 0.8, transform: 'translate(' + (dx * 0.015) + 'px,' + (dy * 0.015) + 'px) scale(.985)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 1500, delay: ECLAT + 120 + Math.min(650, dist * 0.6), easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
    });

    function bezier(k) {
      var u = 1 - k;
      return { x: u * u * depart.x + 2 * u * k * ctrl.x + k * k * cx, y: u * u * depart.y + 2 * u * k * ctrl.y + k * k * cy };
    }
    function etincelle(x, y, vx, vy, vie, taille, couleur, trainee) {
      particules.push({ x: x, y: y, px: x, py: y, vx: vx, vy: vy, vie: vie, max: vie, t: taille, c: couleur, tr: trainee });
    }
    function dessinerEtoile(x, y, r, angle, eclat) {
      g.save(); g.translate(x, y); g.rotate(angle);
      var halo = g.createRadialGradient(0, 0, 0, 0, 0, r * 4.2);
      halo.addColorStop(0, 'rgba(255,248,220,' + (0.85 * eclat) + ')');
      halo.addColorStop(0.25, 'rgba(252,209,22,' + (0.45 * eclat) + ')');
      halo.addColorStop(1, 'rgba(252,209,22,0)');
      g.fillStyle = halo; g.beginPath(); g.arc(0, 0, r * 4.2, 0, Math.PI * 2); g.fill();
      [[r * 3.1, r * 0.22, 0], [r * 1.7, r * 0.16, Math.PI / 4]].forEach(function (b) {   // 4 grandes branches + 4 petites
        g.save(); g.rotate(b[2]); g.fillStyle = '#FFFBEA'; g.shadowColor = '#FCD116'; g.shadowBlur = r * 1.4;
        for (var i = 0; i < 4; i++) {
          g.beginPath(); g.moveTo(0, -b[0]); g.quadraticCurveTo(b[1], -b[1], 0, 0); g.quadraticCurveTo(-b[1], -b[1], 0, -b[0]); g.fill();
          g.rotate(Math.PI / 2);
        }
        g.restore();
      });
      g.fillStyle = '#FFFFFF'; g.shadowColor = '#FFFFFF'; g.shadowBlur = r; g.beginPath(); g.arc(0, 0, r * 0.42, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    function exploser() {
      eclate = true;
      for (var i = 0; i < 190; i++) {
        var a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 12;
        etincelle(cx, cy, Math.cos(a) * v, Math.sin(a) * v, 50 + Math.random() * 60, 1.2 + Math.random() * 2.4, COULEURS[i % COULEURS.length], true);
      }
      for (var j = 0; j < 40; j++) {   // petites étoiles scintillantes plus lentes
        var b = Math.random() * Math.PI * 2, w = 1 + Math.random() * 4;
        etincelle(cx, cy, Math.cos(b) * w, Math.sin(b) * w, 80 + Math.random() * 50, 2 + Math.random() * 2, '#FFF6D0', false);
      }
    }
    var fini = false;
    function terminer() {
      if (fini) return; fini = true;
      anims.forEach(function (a) { try { a.finish(); } catch (e) { /* déjà fini */ } });
      cv.remove(); enCours = false;
    }
    cv.addEventListener('click', terminer);

    function image(t) {
      if (fini) return;
      var e = t - t0;
      g.clearRect(0, 0, W, H);
      // Fond de nuit qui s'efface après l'explosion
      var fond = e < ECLAT ? 1 : Math.max(0, 1 - (e - ECLAT) / 900);
      if (fond > 0) {
        var ciel = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.8);
        ciel.addColorStop(0, 'rgba(0,60,40,' + (0.9 * fond) + ')'); ciel.addColorStop(1, 'rgba(0,14,10,' + (0.97 * fond) + ')');
        g.fillStyle = ciel; g.fillRect(0, 0, W, H);
      }
      if (e < ECLAT) {
        var k = Math.min(1, e / ARRIVEE), lisse = 1 - Math.pow(1 - k, 3), p = bezier(lisse);
        var charge = e > ARRIVEE ? (e - ARRIVEE) / CHARGE : 0;
        var r = (7 + 9 * lisse) * (1 + charge * 0.9 + Math.sin(e / 45) * 0.06 * charge);
        if (k < 1) for (var n = 0; n < 4; n++) etincelle(p.x, p.y, (Math.random() - 0.3) * 1.4, (Math.random() - 0.7) * 1.4, 26 + Math.random() * 22, 0.8 + Math.random() * 1.8, COULEURS[(Math.random() * COULEURS.length) | 0], false);
        else if (Math.random() < 0.6) { var a0 = Math.random() * Math.PI * 2; etincelle(p.x + Math.cos(a0) * r * 5, p.y + Math.sin(a0) * r * 5, -Math.cos(a0) * 2.2, -Math.sin(a0) * 2.2, 18, 1.4, '#FFE9A8', false); }   // l'énergie converge
        dessinerEtoile(p.x, p.y, r, e / (260 - 180 * charge), 0.8 + charge * 0.6);
      } else if (!eclate) exploser();
      if (eclate) {
        var d = e - ECLAT;
        if (d < 260) { g.fillStyle = 'rgba(255,252,235,' + (0.85 * (1 - d / 260)) + ')'; g.fillRect(0, 0, W, H); }   // flash
        if (d < 900) {   // onde de choc
          var q = d / 900, rayon = q * Math.max(W, H) * 0.9;
          g.strokeStyle = 'rgba(252,209,22,' + (0.8 * (1 - q)) + ')'; g.lineWidth = 14 * (1 - q) + 1;
          g.beginPath(); g.arc(cx, cy, rayon, 0, Math.PI * 2); g.stroke();
          g.strokeStyle = 'rgba(0,158,96,' + (0.6 * (1 - q)) + ')'; g.lineWidth = 6 * (1 - q) + 1;
          g.beginPath(); g.arc(cx, cy, rayon * 0.72, 0, Math.PI * 2); g.stroke();
        }
      }
      // Étincelles
      g.globalCompositeOperation = 'lighter';
      for (var i = particules.length - 1; i >= 0; i--) {
        var s = particules[i];
        s.px = s.x; s.py = s.y; s.x += s.vx; s.y += s.vy; s.vx *= 0.955; s.vy = s.vy * 0.955 + 0.06; s.vie--;
        if (s.vie <= 0) { particules.splice(i, 1); continue; }
        var al = s.vie / s.max;
        if (s.tr) { g.strokeStyle = s.c; g.globalAlpha = al; g.lineWidth = s.t; g.lineCap = 'round'; g.beginPath(); g.moveTo(s.px - s.vx * 2, s.py - s.vy * 2); g.lineTo(s.x, s.y); g.stroke(); }
        else { g.fillStyle = s.c; g.globalAlpha = al * (0.6 + 0.4 * Math.sin(s.vie / 3)); g.beginPath(); g.arc(s.x, s.y, s.t * al + 0.3, 0, Math.PI * 2); g.fill(); }
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (e > ECLAT + 300) cv.style.pointerEvents = 'none';   // les rubriques sont déjà touchables
      if (e < FIN || particules.length) requestAnimationFrame(image); else terminer();
    }
    requestAnimationFrame(image);
    setTimeout(terminer, FIN + 2500);   // sécurité
  }
  window.LocEtoile = { jouer: jouer };
})();
