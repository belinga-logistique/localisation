/* Belinga Roster Chauffeur 2.0 — situation des chauffeurs (calculs + tableau web imprimable en PDF).
   Fonctionne dans le navigateur (window.LocSituation) et dans Node (module.exports).
   Repos (version 2.5) : 7 jours jusqu'à 14 jours sur site, puis 1 jour de repos en plus par jour au-delà
   (15 j → 8 j, 21 j → 14 j, 28 j → 21 j…). */
(function (racine) {
  'use strict';

  const LIEUX = {
    belinga:    { nom: 'Site Belinga',   groupe: 'site' },
    makokou:    { nom: 'Makokou',        groupe: 'site' },
    ikei:       { nom: 'Ikei Boka Boka', groupe: 'site' },
    booue:      { nom: 'Booué',          groupe: 'site' },
    batouala:   { nom: 'Batouala',       groupe: 'site' },
    libreville: { nom: 'Libreville',     groupe: 'poste' },
    dispo_makokou: { nom: 'Disponible à Makokou', groupe: 'poste' },   // 3.6 : disponible à Makokou, sans dates
    retour_site: { nom: 'Disponible pour retourner sur site', groupe: 'poste' },   // 2.23 : fin d'un repos long (rotation de plus de 14 jours)   // 2.13 : en poste à Libreville, sans dates
    repos:      { nom: 'En repos',       groupe: 'repos' },
    conge:      { nom: 'En congé',       groupe: 'conge' },
    maladie:    { nom: 'En congé maladie', groupe: 'conge' },   // 2.21 : nombre de jours accordés
    absence:    { nom: 'Absence autorisée', groupe: 'conge' },  // 2.21 : nombre de jours accordés
  };
  const SITES = ['belinga', 'makokou', 'ikei', 'booue', 'batouala'];
  /* Version 2.7 : lieux où le chauffeur doit ÊTRE sur place pour signaler sa position (mêmes valeurs que
     loc_parametres 'v2_sites' et 'v2_precision_max_m' dans la base, qui fait foi). Repos et congé : pas de contrôle. */
  const ZONES_GPS = {
    belinga:    { lat: 1.09386,  lng: 13.19919, rayon_km: 25 },
    makokou:    { lat: 0.56191,  lng: 12.8525,  rayon_km: 20 },
    ikei:       { lat: 0.91817,  lng: 13.69665, rayon_km: 20 },
    booue:      { lat: -0.10157, lng: 11.94815, rayon_km: 20 },
    batouala:   { lat: 0.81,     lng: 13.4311,  rayon_km: 20 },
    libreville: { lat: 0.3901,   lng: 9.4544,   rayon_km: 20 },
  };
  const PRECISION_MAX_M = 5000;   // 2.55 : la « position approximative » d'Android 12+ donne ± 2 à 3 km
  const distanceKm = (lat1, lon1, lat2, lon2) => {
    const r = (x) => x * Math.PI / 180;
    const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
  };
  /** Contrôle GPS (v2.7) : null si la position est acceptée (ou lieu non contrôlé), sinon le message à afficher. */
  function controleGps(lieu, gps) {
    const z = ZONES_GPS[lieu];
    if (!z) return null;
    const nom = LIEUX[lieu].nom;
    if (!gps || gps.latitude == null || gps.longitude == null)
      return `Position GPS introuvable. Activez la localisation (GPS) du téléphone et autorisez-la pour Belinga Roster Chauffeur, puis recommencez une fois à ${nom}.`;
    if (gps.precision_m != null && gps.precision_m > PRECISION_MAX_M)
      return `Position GPS trop imprécise (± ${Math.round(gps.precision_m)} m). Dans les Paramètres : Applications → Chrome → Autorisations → Position, activez « Utiliser la position exacte ». Puis mettez-vous à découvert et recommencez.`;
    const d = distanceKm(gps.latitude, gps.longitude, z.lat, z.lng);
    if (d > z.rayon_km)
      return `Vous êtes à ${Math.round(d)} km de ${nom}. Vous devez être sur place pour signaler « ${nom} ». Si vous n'y êtes pas, choisissez votre vraie position.`;
    return null;
  }
  const SEUIL_LONG = 21, REPOS_COURT = 7, REPOS_LONG = 14, SEUIL_MAJORE = 14;

  const jour = (s) => { const [a, m, j] = String(s).slice(0, 10).split('-').map(Number); return Date.UTC(a, m - 1, j); };
  const joursEntre = (a, b) => Math.round((jour(b) - jour(a)) / 864e5);
  const ajouter = (s, n) => new Date(jour(s) + n * 864e5).toISOString().slice(0, 10);
  const fr = (s) => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—';
  const frCourt = (s) => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '—';
  const reposDu = (joursSite) => (joursSite > SEUIL_MAJORE ? joursSite - SEUIL_MAJORE + REPOS_COURT : REPOS_COURT);
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Situation calculée d'un chauffeur à la date « aujourdhui » (AAAA-MM-JJ). */
  function situation(c, aujourdhui) {
    const lieu = LIEUX[c.lieu];
    if (!lieu) return { groupe: 'inconnu' };
    if (lieu.groupe === 'site') {
      const jours = c.debut_site ? Math.max(0, joursEntre(c.debut_site, aujourdhui)) : null;
      // Version 2.2 : date de sortie prévue -> durée du séjour, repos prévu et décompte jusqu'à la sortie
      if (c.debut_site && c.fin_site) {
        const duree = Math.max(1, joursEntre(c.debut_site, c.fin_site)), reste = joursEntre(aujourdhui, c.fin_site);
        return { groupe: 'site', jours, duree, sortie: c.fin_site, reste, depasse: reste < 0, repos: reposDu(duree),
                 long_le: ajouter(c.debut_site, SEUIL_LONG), part: Math.min(1, Math.max(0, jours / duree)) };
      }
      return { groupe: 'site', jours, duree: null, sortie: null, reste: null, depasse: false, repos: jours == null ? null : reposDu(jours),
               long_le: c.debut_site ? ajouter(c.debut_site, SEUIL_LONG) : null,
               part: jours == null ? 0 : Math.min(1, jours / SEUIL_LONG) };
    }
    if (lieu.groupe === 'poste') return { groupe: 'poste', disponible: false };
    if (lieu.groupe === 'repos') {
      const travailles = c.debut_site && c.arrivee ? Math.max(0, joursEntre(c.debut_site, c.arrivee)) : null;
      const repos = travailles == null ? null : reposDu(travailles);
      // Version 2.5 : départ sur site proposé = arrivée + repos dû (7 jours + 1 par jour au-delà de 14 jours sur site) ; une date choisie (depart_site) l'emporte
      const propose = repos == null ? null : ajouter(c.arrivee, repos);
      const reprise = c.depart_site || propose;
      const reel = reprise && c.arrivee ? joursEntre(c.arrivee, reprise) : null;
      const reste = reprise ? joursEntre(aujourdhui, reprise) : null;
      return { groupe: 'repos', ville: !!c.chauffeur_ville, travailles, repos, propose, reprise, reel, reste, disponible: reste != null && reste <= 0,
               part: reel ? Math.min(1, Math.max(0, (reel - reste) / reel)) : 0 };
    }
    const total = c.debut_conge && c.fin_conge ? Math.max(1, joursEntre(c.debut_conge, c.fin_conge)) : null;
    const reste = c.fin_conge ? joursEntre(aujourdhui, c.fin_conge) : null;
    return { groupe: 'conge', total, reste, reprise: c.fin_conge || null, disponible: reste != null && reste <= 0,
             part: total ? Math.min(1, Math.max(0, (total - reste) / total)) : 0 };
  }

  /* ---------- Tableau web (style diapositives) ---------- */
  const CSS = `
  .sit { --foret:#00553A; --vert:#00704A; --terre:#8A6A00; --terre-t:#4A3A00; --violet:#2557A0; --rouge:#B01818; --doux:#3C453E; --ligne:#C9D2CB;
         font-family: Calibri, "Segoe UI", system-ui, sans-serif; color:#1F2937; }
  .sit .diapo { background:#fff; border-radius:14px; border:1px solid #C3CDC4; box-shadow:0 3px 12px rgba(0,40,20,.12); padding:32px 40px 22px; margin:0 auto 22px; max-width:1180px; }
  .sit .couv { background:linear-gradient(90deg, #009E60 0 33.34%, #FCD116 33.34% 66.67%, #3A75C4 66.67% 100%) bottom / 100% 8px no-repeat, var(--foret); color:#fff; }
  .sit h2 { font-size:34px; margin:0; color:var(--foret); font-weight:800; }
  .sit .couv h2 { color:#fff; font-size:40px; }
  .sit .sous { font-size:16px; color:var(--doux); margin:6px 0 20px; }
  .sit .couv .sous { color:#CDEBDC; font-size:18px; }
  .sit .chiffres { display:grid; grid-template-columns:repeat(6,1fr); gap:14px; }
  .sit .chiffre { border-radius:12px; padding:14px 18px; }
  .sit .chiffre b { display:block; font-size:50px; line-height:1.05; }
  .sit .chiffre span { font-size:15px; }
  .sit .c-site { background:#C8EEDA; color:#004D32; } .sit .c-repos { background:#FFEB99; color:#4A3A00; }
  .sit .c-conge { background:#D3E1F7; color:#183565; } .sit .c-poste { background:#E0F2FE; color:#075985; } .sit .c-dispo { background:#CCFBF1; color:#134E4A; outline:3px solid #5EEAD4; }
  .sit .dispo-txt { color:#0F766E; font-weight:700; } .sit .h-dispo { color:#0F766E; } .sit .c-inconnu { background:#FCD3D3; color:#7A1414; }
  .sit .graphe { display:flex; align-items:flex-end; gap:14px; height:170px; margin-top:24px; }
  .sit .graphe div { flex:1; min-width:0; text-align:center; font-size:14px; color:#E3F5EC; display:flex; flex-direction:column; justify-content:flex-end; height:100%; overflow-wrap:anywhere; }
  .sit .graphe i { display:block; background:#FCD116; border-radius:6px 6px 0 0; margin:4px 18% 6px; min-height:3px; }
  .sit .graphe em { font-style:normal; color:#fff; font-weight:700; }
  .sit .total { text-align:right; color:#CDEBDC; font-size:13px; margin-top:8px; }
  .sit table { width:100%; border-collapse:collapse; font-size:15px; }
  .sit th { text-align:left; font-size:12.5px; color:#1F2A22; font-weight:800; padding:7px 8px; border-bottom:2px solid #9FB0A3; background:#EEF3EF; }
  .sit td { padding:9px 8px; border-bottom:1px solid #E1E7E2; } .sit tbody tr:nth-child(even) td { background:#F1F5F2; }
  .sit td.nom { font-weight:700; }
  .sit .piste { height:13px; background:#D3D9D4; border-radius:7px; overflow:hidden; min-width:140px; }
  .sit .piste i { display:block; height:100%; border-radius:7px; background:var(--vert); }
  .sit .piste.long i, .sit .piste.repos i { background:var(--terre); } .sit .piste.conge i { background:var(--violet); }
  .sit .piste.retard i { background:var(--rouge); }
  .sit .piste.dl { position:relative; height:22px; border-radius:11px; box-shadow:inset 0 1px 3px rgba(0,0,0,.18); min-width:150px; }
  .sit .piste.dl i { position:relative; overflow:hidden; border-radius:11px; min-width:22px; animation:sit-remplir 1.6s cubic-bezier(.2,.8,.2,1) both; }
  .sit .piste.dl i::before { content:""; position:absolute; inset:0; background:repeating-linear-gradient(-45deg, rgba(255,255,255,.30) 0 9px, rgba(255,255,255,0) 9px 18px); background-size:25.46px 25.46px; animation:sit-raies .9s linear infinite; }
  .sit .piste.dl i::after { content:""; position:absolute; top:0; bottom:0; width:45%; left:-45%; background:linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.55), rgba(255,255,255,0)); animation:sit-reflet 2.2s ease-in-out infinite; }
  .sit .piste.dl .pct { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:12.5px; font-weight:800; color:#10231A; text-shadow:0 0 3px #fff, 0 0 3px #fff, 0 0 6px #fff; font-variant-numeric:tabular-nums; }
  @keyframes sit-remplir { from { width:0; } }
  @keyframes sit-raies { from { background-position:0 0; } to { background-position:25.46px 0; } }
  @keyframes sit-reflet { 0% { left:-45%; } 70%, 100% { left:110%; } }
  @media (prefers-reduced-motion: reduce) { .sit .piste.dl i, .sit .piste.dl i::before, .sit .piste.dl i::after { animation:none; } } .sit .retard-txt { color:var(--rouge); font-weight:700; }
  .sit .ok-txt { color:var(--vert); font-weight:700; } .sit .att-txt { color:var(--terre-t); font-weight:700; }
  .sit td.signale { font-size:13px; white-space:nowrap; line-height:1.35; } .sit .gps { font-weight:600; font-size:12px; }
  .sit .pied { font-size:12px; color:var(--doux); margin-top:12px; display:flex; justify-content:space-between; }
  .sit .couv .pied { color:#CDEBDC; }
  .sit .vide { color:var(--doux); font-style:italic; padding:10px 0; }
  /* 2.49 : thème Midnight Navy & Teal */
  .sit { --foret:#0F1B2D; --vert:#0B8578; --violet:#22385A; --doux:#475467; color:#0F1B2D; font-family:"Plus Jakarta Sans", Calibri, "Segoe UI", system-ui, sans-serif; }
  .sit .diapo { border-color:#D5DEE6; box-shadow:0 3px 12px rgba(8,40,60,.10); }
  .sit .couv { background:linear-gradient(90deg, #0B8578, #5FD3C2) bottom / 100% 8px no-repeat, linear-gradient(180deg, #22385A, #0F1B2D); }
  .sit .couv .sous, .sit .total, .sit .couv .pied { color:#B9CBD9; }
  .sit .graphe div { color:#DCE6EE; } .sit .graphe i { background:linear-gradient(180deg, #5FD3C2, #14A896); }
  .sit .c-site { background:#D2EFEA; color:#06594F; }
  .sit th { color:#0F1B2D; border-bottom-color:#B7C4D0; background:#EEF2F6; }
  .sit td { border-bottom-color:#E4E9EE; } .sit tbody tr:nth-child(even) td { background:#F6F8FA; }
  .sit .piste { background:#E3E9EE; }
  .sit .piste.dl i { background:linear-gradient(180deg, #5FD3C2 0%, #14A896 50%, #0B8578 100%); }
  .sit .piste.dl .pct { color:#0F1B2D; }
  .sit .diapo { border-radius:24px; border:0; box-shadow:0 10px 28px rgba(8,40,60,.10); }
  .sit .chiffre { border-radius:20px; }
  @media (max-width: 760px) {
    .sit .diapo { padding:18px 14px; } .sit h2 { font-size:24px; } .sit .couv h2 { font-size:28px; }
    .sit .chiffres { grid-template-columns:repeat(2,1fr); } .sit .chiffre b { font-size:36px; }
    /* 2.42 : sur téléphone, le graphique passe en barres horizontales (une ligne par lieu) pour rester dans la carte */
    .sit .graphe { flex-direction:column; align-items:stretch; height:auto; gap:7px; margin-top:20px; }
    .sit .graphe div { flex-direction:row; align-items:center; justify-content:flex-start; height:auto; text-align:left; gap:8px; font-size:13px; }
    .sit .graphe span { order:1; flex:0 0 42%; line-height:1.2; }
    .sit .graphe i { order:2; height:14px !important; width:calc(var(--p) * .45); min-width:3px; margin:0; border-radius:0 6px 6px 0; flex:none; }
    .sit .graphe em { order:3; min-width:1.5em; }
    .sit .defile { overflow-x:auto; } .sit table { min-width:640px; }
  }
  @media print {
    @page { size: A4 landscape; margin: 10mm; }
    body * { visibility:hidden; } .sit, .sit * { visibility:visible; }
    .sit { position:absolute; left:0; top:0; width:100%; }
    .sit .diapo { box-shadow:none; border-radius:0; max-width:none; margin:0; padding:6mm 4mm; break-after:page; }
    .sit .diapo:last-child { break-after:auto; }
    .sit * { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    .sit thead { display:table-header-group; } .sit tr { break-inside:avoid; }
    .sit .defile { overflow:visible; } .sit table { min-width:0; }
    .sit .piste.dl i, .sit .piste.dl i::before, .sit .piste.dl i::after { animation:none !important; }
  }`;

  function nomComplet(c) { return `${(c.nom || '').toUpperCase()} ${c.prenom || ''}`.trim(); }
  const barre = (part, classe) => `<div class="piste ${classe || ''}"><i style="width:${Math.round(part * 100)}%"></i></div>`;
  // 2.44 : séjour sur site — barre « téléchargement » animée avec le pourcentage (comme côté chauffeur)
  const barreSite = (part, classe) => { const pct = Math.max(0, Math.min(100, Math.round((Number(part) || 0) * 100)));
    return `<div class="piste dl ${classe || ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i><span class="pct">${pct} %</span></div>`; };
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  /** Jour et heure du Gabon (UTC+1) d'un horodatage ISO. */
  const gabon = (iso) => { const d = new Date(new Date(iso).getTime() + 36e5).toISOString(); return { jour: d.slice(0, 10), heure: d.slice(11, 16).replace(':', ' h ') }; };
  /** Dernier signalement d'un chauffeur sur site : quand + contrôle GPS. */
  /** 2.25 : pourquoi le chauffeur a changé de position automatiquement (d'après le motif enregistré par le serveur) */
  function raisonAuto(motif) {
    const m = motif || '';
    if (/travail à Libreville/.test(m)) return 'après sa semaine de travail à Libreville';
    if (/^Fin de congé maladie/.test(m)) return 'fin de congé maladie';
    if (/^Fin d'absence/.test(m)) return "fin d'absence autorisée";
    if (/^Fin de congé/.test(m)) return 'fin de congé';
    return 'fin de repos';
  }
  function signale(c, auj) {
    if (!c.horodatage) return '—';
    // 2.22 : bascule automatique en fin de repos : pas un pointage du chauffeur
    if (c.automatique) return `<span class="att-txt">🔄 automatique</span><br><span class="gps att-txt">à confirmer</span>`;
    const g = gabon(c.horodatage), ecart = joursEntre(g.jour, auj);
    const quand = ecart === 0 ? `<span class="ok-txt">auj. ${g.heure}</span>` : ecart === 1 ? `<span class="att-txt">hier ${g.heure}</span>`
      : `<span class="retard-txt">il y a ${ecart} j</span>`;
    if (c.saisie_logistique) return `${quand}<br><span class="gps att-txt">✏️ saisie logistique</span>`;
    const gps = !c.gps ? '<span class="gps att-txt">sans GPS</span>'
      : c.distance_km != null && c.rayon_km != null && Number(c.distance_km) > Number(c.rayon_km)
        ? `<span class="gps retard-txt">⚠️ à ${Math.round(c.distance_km)} km</span>` : '<span class="gps ok-txt">📍 vérifiée</span>';
    const lib = c.statut && STATUTS[c.statut];
    const st = lib && c.statut_le && gabon(c.statut_le).jour === auj
      ? `<br><span class="gps ${c.statut === 'disponible' ? 'ok-txt' : 'att-txt'}">${lib.icone} ${lib.court}${c.statut === 'disponible' ? ' ' + gabon(c.statut_le).heure : ''}</span>` : '';
    return `${quand}<br>${gps}${st}${c.corrige_le ? '<br><span class="gps" style="color:#6D28D9">✏️ corrigée</span>' : ''}`;
  }

  /** HTML complet du tableau. donnees = { aujourdhui, heure, chauffeurs:[…] } */
  function tableau(donnees) {
    const auj = donnees.aujourdhui;
    const quand = `${fr(auj)}${donnees.heure ? ' à ' + donnees.heure : ''}`;
    const pied = (n) => `<div class="pied"><span>Belinga Roster Chauffeur · situation au ${esc(quand)} (heure du Gabon)</span><span>${n}</span></div>`;
    const liste = (donnees.chauffeurs || []).map(c => ({ c, s: situation(c, auj) }));
    // Fin de repos / congé (aujourd'hui ou avant), pas encore revenus sur site : comptés avec les disponibles à Libreville
    const nb = (g) => liste.filter(x => x.s.groupe === g && !x.s.disponible).length;
    const nbDispo = liste.filter(x => x.s.disponible).length;
    const parLieu = (k) => liste.filter(x => x.c.lieu === k);
    let page = 1;
    const out = [];

    const cles = Object.keys(LIEUX);
    const max = Math.max(1, ...cles.map(k => parLieu(k).length));
    out.push(`<section class="diapo couv"><h2>Situation des chauffeurs</h2>
      <div class="sous">Site de Belinga et sous-sites · ${esc(quand)}</div>
      <div class="chiffres">
        <div class="chiffre c-site"><b>${nb('site')}</b><span>En activité sur site</span></div>
        <div class="chiffre c-repos"><b>${nb('repos')}</b><span>En repos</span></div>
        <div class="chiffre c-conge"><b>${nb('conge')}</b><span>En congé, maladie ou absence</span></div>
        <div class="chiffre c-dispo"><b>${nb('poste') - parLieu('dispo_makokou').length + nbDispo}</b><span>Disponibles à Libreville pour travailler${nbDispo ? `<br><small>dont ${nbDispo} fin de repos / congé</small>` : ''}</span></div>
        <div class="chiffre c-poste"><b>${parLieu('dispo_makokou').length}</b><span>Disponibles à Makokou</span></div>
        <div class="chiffre c-inconnu"><b>${nb('inconnu')}</b><span>Sans pointage</span></div>
      </div>
      <div class="graphe">${cles.map(k => { const n = parLieu(k).length;
        const pct = Math.round(n / max * 100);
        return `<div style="--p:${pct}%"><em>${n}</em><i style="height:${pct}%"></i><span>${esc(LIEUX[k].nom)}</span></div>`; }).join('')}</div>
      <div class="total">Total : ${pluriel(liste.length, 'chauffeur')}</div>${pied(1)}</section>`);

    function diapo(titre, sous, entetes, lignes, classe = '') {
      page++;
      out.push(`<section class="diapo${classe ? ' ' + classe : ''}"><h2>${esc(titre)}</h2><div class="sous">${sous}</div>` +
        (lignes.length ? `<div class="defile"><table><thead><tr>${entetes.map(e => `<th>${e}</th>`).join('')}</tr></thead><tbody>${lignes.join('')}</tbody></table></div>`
                       : '<div class="vide">Aucun chauffeur.</div>') + pied(page) + '</section>');
    }

    SITES.forEach(k => {
      // Sorties les plus proches en premier (sans date de sortie : à la fin)
      const l = parLieu(k).sort((a, b) => (a.s.reste ?? 999) - (b.s.reste ?? 999) || (b.s.jours ?? -1) - (a.s.jours ?? -1));
      const sorties3 = l.filter(x => x.s.reste != null && x.s.reste >= 0 && x.s.reste <= 3).length;
      const depasses = l.filter(x => x.s.depasse).length;
      const pasAuj = l.filter(x => !x.c.horodatage || gabon(x.c.horodatage).jour !== auj).length;
    diapo(LIEUX[k].nom, `${pluriel(l.length, 'chauffeur')} en activité · ${sorties3} sortie${sorties3 > 1 ? 's' : ''} dans les 3 jours`
      + (depasses ? ` · <span class="retard-txt">${depasses} date${depasses > 1 ? 's' : ''} de sortie dépassée${depasses > 1 ? 's' : ''}</span>` : '')
      + (pasAuj ? ` · <span class="att-txt">${pasAuj} pas encore signalé${pasAuj > 1 ? 's' : ''} aujourd'hui</span>` : ''),
        ['Nom et prénom', 'Matr.', 'Entré le', 'Sortie prévue', 'Jours', 'Décompte jusqu\'à la sortie', 'Repos prévu', 'Signalé'],
        l.map(x => `<tr><td class="nom">${esc(nomComplet(x.c))}</td><td>${esc(x.c.matricule)}</td><td>${fr(x.c.debut_site)}</td>
          <td class="${x.s.depasse ? 'retard-txt' : ''}">${x.s.sortie ? `${fr(x.s.sortie)}<br><small>${x.s.reste > 0 ? 'J-' + x.s.reste : x.s.reste === 0 ? "aujourd'hui" : 'dépassée'}</small>` : '<span class="att-txt">non indiquée</span>'}</td>
          <td>${x.s.jours ?? '—'}${x.s.duree ? ' / ' + x.s.duree : ''}</td><td>${barreSite(x.s.part, x.s.depasse ? 'retard' : x.s.repos > REPOS_COURT ? 'long' : '')}</td>
          <td>${x.s.repos == null ? '—' : x.s.repos + ' jours'}</td><td class="signale">${signale(x.c, auj)}</td></tr>`));
    });

    // 2.20 : une seule rubrique « Disponibles à Libreville pour travailler » : les chauffeurs qui ont pointé
    // « Disponible à Libreville » + ceux dont le repos ou le congé est terminé (marqués « Fin de repos » / « Fin de congé »).
    const poste = liste.filter(x => x.s.groupe === 'poste' && x.c.lieu !== 'dispo_makokou').sort((a, b) => nomComplet(a.c).localeCompare(nomComplet(b.c), 'fr'));
    const finRepos = liste.filter(x => x.s.disponible).sort((a, b) => a.s.reste - b.s.reste || nomComplet(a.c).localeCompare(nomComplet(b.c), 'fr'));
    const nbDispoTotal = poste.length + finRepos.length;
    diapo('✅ Disponibles à Libreville pour travailler', `${pluriel(nbDispoTotal, 'chauffeur')} disponible${nbDispoTotal > 1 ? 's' : ''}`
        + (() => { const auto = poste.filter(x => x.c.automatique).length, pt = poste.length - auto, rs = poste.filter(x => x.c.lieu === 'retour_site').length;
            return ` · ${pt} ${pt > 1 ? 'ont' : 'a'} pointé` + (auto ? ` · ${auto} passé${auto > 1 ? 's' : ''} automatiquement en fin de repos` : '')
              + (rs ? ` · <b>${rs} prêt${rs > 1 ? 's' : ''} à retourner sur site</b>` : ''); })()
        + ` · ${finRepos.length} fin de repos / congé (à affecter)`,
      ['Nom et prénom', 'Matr.', 'Téléphone', 'Situation', 'Depuis', 'Signalé'],
      poste.map(x => `<tr><td class="nom">${esc(nomComplet(x.c))}</td><td>${esc(x.c.matricule)}</td><td>${esc(x.c.telephone || '')}</td>
        <td>${x.c.lieu === 'retour_site' ? '<b>Disponible pour retourner sur site</b>' : 'Disponible à Libreville'}${x.c.automatique ? `<br><small class="dispo-txt">${raisonAuto(x.c.corrige_motif)} · passé automatiquement</small>` : ''}</td><td>${x.c.automatique ? fr(gabon(x.c.horodatage).jour) : '—'}</td><td class="signale">${signale(x.c, auj)}</td></tr>`)
      .concat(finRepos.map(x => `<tr><td class="nom">${esc(nomComplet(x.c))}</td><td>${esc(x.c.matricule)}</td><td>${esc(x.c.telephone || '')}</td>
        <td class="dispo-txt">${x.s.groupe !== 'conge' ? (x.c.repos_makokou ? 'Fin de repos à Makokou' : 'Fin de repos') : x.c.lieu === 'maladie' ? 'Fin de congé maladie' : x.c.lieu === 'absence' ? "Fin d'absence" : 'Fin de congé'}<br><small>${x.s.groupe === 'conge' ? `${x.s.total ?? '—'} j` : x.s.ville ? `chauffeur de ville · ${x.s.reel} j` : `chauffeur de site · ${x.s.reel ?? x.s.repos} j`} · fini le ${fr(x.s.reprise)}</small></td>
        <td class="dispo-txt">${x.s.reste === 0 ? "aujourd'hui" : `${-x.s.reste} jour${x.s.reste < -1 ? 's' : ''}`}</td>
        <td class="signale">${signale(x.c, auj)}</td></tr>`)), 'dispo');

    // 3.6 : disponibles à Makokou
    const mkk = parLieu('dispo_makokou').sort((a, b) => nomComplet(a.c).localeCompare(nomComplet(b.c), 'fr'));
    diapo('✅ Disponibles à Makokou', `${pluriel(mkk.length, 'chauffeur')} disponible${mkk.length > 1 ? 's' : ''}`,
      ['Nom et prénom', 'Matr.', 'Téléphone', 'Depuis', 'Signalé'],
      mkk.map(x => `<tr><td class="nom">${esc(nomComplet(x.c))}</td><td>${esc(x.c.matricule)}</td><td>${esc(x.c.telephone || '')}</td><td>${x.c.horodatage ? fr(gabon(x.c.horodatage).jour) : '—'}</td><td class="signale">${signale(x.c, auj)}</td></tr>`), 'dispo');

    const repos = liste.filter(x => x.s.groupe === 'repos' && !x.s.disponible).sort((a, b) => (a.s.reste ?? 99) - (b.s.reste ?? 99));
    diapo('Repos', `${pluriel(repos.length, 'chauffeur')} en repos · repos de 7 jours jusqu'à 14 jours sur site, puis 1 jour de plus par jour au-delà`,
      ['Nom et prénom', 'Type', 'Arrivé le', 'Jours sur site', 'Repos', 'Décompte du repos', 'Départ sur site'],
      repos.map(x => { const r = x.s.reste != null && x.s.reste < 0;
        return `<tr><td class="nom">${esc(nomComplet(x.c))}</td><td>${x.s.ville ? 'Chauffeur de ville' : 'Chauffeur de site'}</td><td>${fr(x.c.arrivee)}<br><small>à ${x.c.repos_makokou ? 'Makokou' : 'Libreville'}</small></td>
          <td>${x.s.ville ? '—' : x.s.travailles ?? '—'}</td><td>${x.s.ville ? (x.s.reel != null ? x.s.reel + ' j' : '—') : x.s.repos == null ? (x.s.reel != null ? x.s.reel + ' j' : '—') : x.s.reel != null && x.s.reel !== x.s.repos ? `${x.s.reel} j <small>(dû : ${x.s.repos})</small>` : x.s.repos + ' j'}</td><td>${x.s.ville ? '<small style="color:#6B7280">pas de décompte</small>' : barre(x.s.part, r ? 'retard' : 'repos')}</td>
          <td class="${r && !x.s.ville ? 'retard-txt' : ''}">${x.s.ville ? '— <small>(reste en ville)</small>' : x.s.reprise ? `${frCourt(x.s.reprise)} · ${x.s.reste > 0 ? 'J-' + x.s.reste : x.s.reste === 0 ? "aujourd'hui" : 'dépassée'}` : '—'}</td></tr>`; }));

    const conges = liste.filter(x => x.s.groupe === 'conge' && !x.s.disponible).sort((a, b) => (a.s.reste ?? 99) - (b.s.reste ?? 99));
    diapo('Congés, congés maladie et absences', `${pluriel(conges.length, 'chauffeur')} en congé, en congé maladie ou en absence autorisée`,
      ['Nom et prénom', 'Type', 'Du', 'Au', 'Décompte', 'Reste'],
      conges.map(x => { const r = x.s.reste != null && x.s.reste < 0;
        return `<tr><td class="nom">${esc(nomComplet(x.c))}</td><td>${x.c.lieu === 'maladie' ? 'Congé maladie' : x.c.lieu === 'absence' ? 'Absence autorisée' : 'Congé'} <small>(${x.s.total ?? '—'} j)</small></td><td>${fr(x.c.debut_conge)}</td><td>${fr(x.c.fin_conge)}</td>
          <td>${barre(x.s.part, r ? 'retard' : 'conge')}</td>
          <td class="${r ? 'retard-txt' : ''}">${x.s.reste == null ? '—' : x.s.reste > 0 ? x.s.reste + ' jours' : x.s.reste === 0 ? "retour aujourd'hui" : 'dépassé'}</td></tr>`; }));

    const inconnus = liste.filter(x => x.s.groupe === 'inconnu').sort((a, b) => nomComplet(a.c).localeCompare(nomComplet(b.c), 'fr'));
    diapo('Sans pointage', `${pluriel(inconnus.length, 'chauffeur')} n'ont pas encore signalé leur position · à relancer`,
      ['Nom et prénom', 'Matr.', 'Téléphone', 'Dernier pointage'],
      inconnus.map(x => `<tr><td class="nom">${esc(nomComplet(x.c))}</td><td>${esc(x.c.matricule)}</td><td>${esc(x.c.telephone)}</td>
        <td>${x.c.dernier ? fr(x.c.dernier) : 'jamais'}</td></tr>`));

    return `<div class="sit">${out.join('\n')}</div>`;
  }

  /** 2.26 : lignes du tableau Google Sheets / Excel (une ligne par chauffeur actif, triées par rubrique puis par nom).
      donnees = { aujourdhui, chauffeurs:[chauffeur à plat avec lieu, dates, horodatage, automatique, corrige_motif, push] } */
  const RUBRIQUES = ['Sur site', 'Disponible à Libreville pour travailler', 'Disponible à Makokou', 'Disponible pour retourner sur site',
    'Fin de repos / congé (à affecter)', 'En repos', 'Congé, maladie ou absence', 'Sans pointage'];
  function lignesExport(donnees) {
    const auj = donnees.aujourdhui, frv = (d) => d ? fr(d) : '';
    const tel = (t) => { const d = String(t || '').replace(/\D/g, ''); return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 7)} ${d.slice(7)}` : d; };
    const lignes = (donnees.chauffeurs || []).map(k => {
      const L = LIEUX[k.lieu], s = L ? situation(k, auj) : { groupe: 'inconnu' };
      let rubrique = 'Sans pointage', debut = '', fin = '', jours = '', reste = '', detail = '';
      if (s.groupe === 'site') {
        rubrique = 'Sur site'; debut = frv(k.debut_site); fin = frv(s.sortie); jours = s.jours ?? ''; reste = s.reste ?? '';
        detail = s.sortie ? (s.depasse ? 'Date de sortie dépassée' : `Repos prévu : ${s.repos} jours`) : 'Date de sortie non indiquée';
      } else if (s.groupe === 'poste') {
        rubrique = k.lieu === 'retour_site' || k.lieu === 'dispo_makokou' ? L.nom : 'Disponible à Libreville pour travailler';
        detail = k.automatique ? `${raisonAuto(k.corrige_motif)} · passé automatiquement (à confirmer)` : '';
      } else if (s.groupe === 'repos') {
        rubrique = s.disponible ? 'Fin de repos / congé (à affecter)' : 'En repos';
        debut = frv(k.arrivee); fin = frv(s.reprise); jours = s.reel ?? s.repos ?? ''; reste = s.reste ?? '';
        detail = k.chauffeur_ville ? 'Chauffeur de ville' : s.travailles != null ? `${s.travailles} jours sur site` : 'Chauffeur de site';
        if (k.repos_makokou) detail += ' · repos à Makokou';
      } else if (s.groupe === 'conge') {
        rubrique = s.disponible ? 'Fin de repos / congé (à affecter)' : 'Congé, maladie ou absence';
        debut = frv(k.debut_conge); fin = frv(k.fin_conge); jours = s.total ?? ''; reste = s.reste ?? '';
      }
      const g = k.horodatage ? gabon(k.horodatage) : null;
      return { rubrique, valeurs: [rubrique, (k.nom || '').toUpperCase(), k.prenom || '', k.matricule || '', tel(k.telephone), L ? L.nom : '',
        debut, fin, jours, reste, detail, g ? `${fr(g.jour)} ${g.heure}${k.automatique ? ' (automatique)' : ''}` : 'jamais', k.push ? 'Oui' : 'Non'] };
    });
    lignes.sort((a, b) => RUBRIQUES.indexOf(a.rubrique) - RUBRIQUES.indexOf(b.rubrique) || a.valeurs[1].localeCompare(b.valeurs[1], 'fr'));
    return { entetes: ['Rubrique', 'Nom', 'Prénom', 'Matricule', 'Téléphone', 'Position', 'Début', 'Fin / sortie / reprise', 'Jours', 'Reste (jours)', 'Détail', 'Dernier pointage', 'Alarmes'],
             rubriques: RUBRIQUES, lignes: lignes.map(l => l.valeurs) };
  }

  /* 2.45 : statut du jour (chauffeurs de Libreville : 4 choix ; sur site : disponible / en mission) */
  const STATUTS = {
    disponible:   { icone: '🟢', libelle: 'Disponible',    court: 'dispo' },
    mission:      { icone: '🚗', libelle: 'En mission',    court: 'en mission' },
    repos_ville:  { icone: '😴', libelle: 'Jour de repos', court: 'jour de repos' },
    indisponible: { icone: '🟠', libelle: 'Indisponible',  court: 'indisponible' },
  };
  /** Jours sans mission (jour du Gabon) depuis la dernière mission ; null si aucune mission enregistrée. */
  function joursSansMission(derniereMission, aujourdhui) {
    if (!derniereMission) return null;
    const j = (() => { const d = new Date(new Date(derniereMission).getTime() + 36e5).toISOString(); return d.slice(0, 10); })();
    return Math.max(0, joursEntre(j, aujourdhui));
  }
  const api = { STATUTS, joursSansMission, lignesExport, raisonAuto, LIEUX, SITES, ZONES_GPS, PRECISION_MAX_M, distanceKm, controleGps, SEUIL_LONG, SEUIL_MAJORE, REPOS_COURT, REPOS_LONG, situation, reposDu, joursEntre, ajouter, fr, frCourt, esc, tableau, nomComplet, gabon, CSS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.LocSituation = api;
})(typeof window !== 'undefined' ? window : globalThis);
