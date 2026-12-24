// Les cinématiques de l'île : des tableaux peints (images/histoire/) où la caméra se promène, et des scènes en 3D avec les vraies créatures.
// Tout avance avec animer(dt), comme le reste du jeu. Un clic, Entrée ou la barre d'espace : la suite. Échap ou « Passer » : la fin.
//   scène peinte : { image, apres (2e image que la brume dévoile du haut vers le bas), de et a : [x %, y %, zoom] de la caméra, grains : 'mer' | 'lueurs' | 'brume', suite : reste sur l'image d'avant }
//   scène 3D     : { theme, nuit, jouer(T) }       les deux : { texte, musique, son, titre, bouton }
const auHasard = l => l[Math.floor(Math.random() * l.length)];
export const ARRIVEE = [
  { image: 'ile-matin', de: [50, 50, 1.02], a: [47, 40, 1.2], grains: 'mer', musique: 'accueil', texte: 'Loin au large, il y a une île où vivent les élémentaires : des créatures de feu, d’eau, de feuilles, de glace et d’étoiles.' },
  { theme: 'jardin', musique: 'accueil', texte: 'Toute la journée, elles jouent, elles rient et elles comptent les nuages.', async jouer(T) {
    const [f, e, ...petits] = [['flaminou', -4.6, -1.5, -1], ['ecurfeuille', -6, -1.2, -1], ['pousselin', -2.1, .9, -1], ['braisille', -.75, 0, -1], ['bullou', .65, .1, 1], ['givrou', 2.05, .8, 1], ['nebulin', .05, 1.45, 1]].map(a => T.acteur(...a));
    (async () => { for (let s = 1; T.vivant(); s = -s) { T.aller(f, 4.4 * s, -1.5, 2.6); await T.pause(.35); await T.aller(e, 3.3 * s, -1.2, 2.6); await T.pause(.4); } })();
    for (let n = 1; T.vivant(); n++) { const c = petits[(n * 2) % petits.length]; T.geste(c, 'joie'); T.dire(c, String(n), '#fff3b0'); await T.pause(.85); }
  } },
  { image: 'ile-matin', apres: 'ile-brume', de: [50, 38, 1.14], a: [50, 52, 1.03], grains: 'brume', musique: 'sorciere', son: 'ombreLance', texte: 'Mais une nuit, une étrange brume est tombée du ciel…' },
  { theme: 'jardin', nuit: true, musique: 'sorciere', texte: 'C’est la brume du chaos. Elle mélange tout, même les nombres! Et elle rend les créatures très tristes.', async jouer(T) {
    const l = [['flaminou', 0, .1, -1], ['pousselin', -2.1, .8, -1], ['bullou', 2, .8, 1]].map(a => T.acteur(...a)); await T.pause(.7);
    for (const c of l) { if (!T.vivant()) return; T.brume(c); await T.pause(.75); }
    for (let k = 0; T.vivant(); k++) { const c = l[k % 3]; T.geste(c, 'non'); T.dire(c, ['7', '½', '−3', '0,4', '?', '25 %', '×', '9'][k % 8], '#e0c0ff'); await T.pause(.8); }
  } },
  { image: 'voilier', de: [20, 62, 1.42], a: [70, 40, 1.12], grains: 'mer', musique: 'talents', texte: 'Deux jeunes explorateurs ont vu la brume de très loin. Alors, ils ont pris la mer.' },
  { image: 'plage-navire', de: [86, 42, 1.4], a: [36, 74, 1.3], grains: 'lueurs', musique: 'vestiaire', texte: 'Sur la plage, ils ont trouvé un vieux navire volant tout brisé… et trois petits amis.' },
  { image: 'plage-navire', suite: true, de: [36, 74, 1.3], a: [50, 52, 1], grains: 'lueurs', musique: 'vestiaire', son: 'enchante', titre: 'L’île des élémentaires', texte: '« Chaque bonne réponse est une lumière dans la brume. Veux-tu nous aider? »', bouton: '🧭 Oui, j’arrive!' },
];
export function creerCinematique({ M, O, el, bt, THREE, boite, scene, vider }) {
  const VUE = { pos: new THREE.Vector3(0, 2.05, 8.6), cible: new THREE.Vector3(0, .62, 0) }, IMG = './ile/images/histoire/', lisse = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let C = null, sortie = null; const images = {};
  const charger = n => images[n] ||= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(i); i.src = IMG + n + '.webp'; });
  // ---------- les acteurs en 3D ----------
  function nettoyer() { C.tour = {}; C.brumes.splice(0).forEach(b => b.retirer()); C.acteurs.splice(0).forEach(O.retirer); }
  function theatre() {
    const moi = C, tour = C.tour = {}, vivant = () => C === moi && moi.tour === tour, si = f => (...a) => vivant() ? f(...a) : Promise.resolve();
    return { vivant, pause: M.pause, geste: si(O.geste), aller: si(O.aller),
      acteur(id, x, z, cote) { const c = O.creer(id, cote); c.racine.position.set(x, 0, z); moi.acteurs.push(c); return c; },
      dire: si((c, t, couleur) => { M.texte(O.centre(c, 1.05).add(new THREE.Vector3((Math.random() - .5) * .5, 0, 0)), t, couleur, true); return Promise.resolve(); }),
      brume(c) { const b = O.creerBrume(c); b.regler(.5); b.gronder(); M.son('ombreImpact', .5); moi.brumes.push(b); return b; } };
  }
  // ---------- les tableaux ----------
  function couche(n) { const d = el('div', 'cine-image'), i = new Image(); i.alt = ''; i.src = IMG + n + '.webp'; d.append(i); C.toile.append(d); return d; }
  function cadrer(d, [x, y, z]) { // le point (x, y) de l'image va vers le centre, sans jamais montrer le bord
    const W = C.boite.clientWidth, H = C.boite.clientHeight, w = Math.max(W, H * 16 / 9) * z, h = Math.max(H, W * 9 / 16) * z, px = Math.min(0, Math.max(W - w, W / 2 - x / 100 * w)), py = Math.min(H * .06, Math.max(H * .85 - h, H * .455 - y / 100 * h)) /* les bandes noires cachent le haut et le bas */, i = d.firstChild;
    i.style.width = w + 'px'; i.style.height = h + 'px'; i.style.transform = 'translate(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px)';
  }
  // ---------- les poussières : reflets sur la mer, lueurs dorées, volutes de brume ----------
  const GRAINS = {
    mer: { n: 22, naitre: (g, neuf) => { g.x = Math.random(); g.y = .52 + Math.random() * .42; g.r = 3 + Math.random() * 6; g.d = 1.2 + Math.random() * 1.6; g.t = neuf ? Math.random() * g.d : 0; }, dessiner: (x, g, W, H, a) => { const r = g.r * (.5 + a); x.globalAlpha = a * .9; x.fillStyle = '#fffbe0'; x.beginPath(); for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4, s = k % 2 ? r * .16 : r; x.lineTo(g.x * W + Math.cos(q) * s, g.y * H + Math.sin(q) * s); } x.fill(); } },
    lueurs: { n: 26, naitre: (g, neuf) => { g.x = Math.random(); g.y = .25 + Math.random() * .75; g.r = 4 + Math.random() * 9; g.d = 3 + Math.random() * 3; g.t = neuf ? Math.random() * g.d : 0; g.v = -.02 - Math.random() * .03; }, dessiner: (x, g, W, H, a) => rond(x, g.x * W + Math.sin(g.t * 1.6 + g.r) * 9, (g.y + g.v * g.t) * H, g.r, '255,226,140', a * .8) },
    brume: { n: 20, naitre: (g, neuf) => { g.x = Math.random() * 1.3 - .15; g.y = Math.random(); g.r = 110 + Math.random() * 150; g.d = 5 + Math.random() * 4; g.t = neuf ? Math.random() * g.d : 0; g.v = (Math.random() - .5) * .05; }, dessiner: (x, g, W, H, a) => rond(x, (g.x + g.v * g.t) * W, g.y * C.voileY * H, g.r, auPif(g), a * .3 * Math.min(1, C.voileY * 1.6)) },
  };
  const auPif = g => g.c ||= auHasard(['150,96,214', '118,70,190', '190,140,240']);
  function rond(x, px, py, r, c, a) { if (a <= 0) return; const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(' + c + ',' + a + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
  function poussieres(dt) {
    const x = C.pinceau, W = x.canvas.width, H = x.canvas.height, G = GRAINS[C.grains]; x.clearRect(0, 0, W, H); if (!G) return;
    for (const g of C.points) { g.t += dt; if (g.t > g.d) G.naitre(g, false); G.dessiner(x, g, W, H, Math.sin(Math.min(1, g.t / g.d) * Math.PI)); }
  }
  // ---------- le déroulement ----------
  const mots = t => t.split(' ').map(m => '<span>' + m + '</span>').join(' ');
  async function montrer(i) {
    const moi = C, s = C.S[i], avant = C.toile.lastChild, la = () => C === moi; C.i = i; C.pret = false; C.texte.innerHTML = ''; C.suite.classList.remove('visible'); M.musique(s.musique, 1.6);
    if (s.theme) {
      await M.tween(.45, k => { moi.voile.style.opacity = k; }); if (!la()) return; nettoyer(); C.toile.innerHTML = ''; C.grains = null; scene(s.theme, VUE, 0); C.boite.classList.toggle('nuit', !!s.nuit); s.jouer(theatre()); await M.pause(.15); if (!la()) return;
      M.tween(.6, k => { moi.voile.style.opacity = 1 - k; });
    } else if (s.suite) C.image = avant;
    else {
      const d = C.image = couche(s.image); d.style.opacity = 0; cadrer(d, s.de); C.apres = s.apres ? couche(s.apres) : null; if (C.apres) { C.apres.style.opacity = 0; cadrer(C.apres, s.de); } C.voileY = 0;
      await M.tween(i ? .8 : .1, k => { d.style.opacity = lisse(k); }); if (!la()) return; nettoyer(); C.boite.classList.remove('nuit'); [...C.toile.children].forEach(x => { if (x !== d && x !== C.apres) x.remove(); });
    }
    if (!s.theme && C.grains !== s.grains) { C.grains = s.grains; C.points = Array.from({ length: GRAINS[s.grains].n }, () => { const g = {}; GRAINS[s.grains].naitre(g, true); return g; }); }
    if (s.son) M.son(s.son); C.texte.innerHTML = '<span class="tout">' + mots(s.texte) + '</span>'; C.l = [...C.texte.firstChild.children]; C.t = 0; C.d = 2.6 + C.l.length * .36; C.pret = true;
    if (s.titre) { const t = el('div', 'cine-titre', '<b>' + s.titre + '</b><small>Une nouvelle aventure commence</small>'); C.boite.append(t); M.tween(.9, k => { t.style.opacity = lisse(k); t.style.transform = 'translate(-50%,' + (1 - lisse(k)) * -30 + '%)'; }); }
    if (s.bouton) { C.boite.querySelector('.cine-passer').remove(); const b = bt(s.bouton, 'cine-oui', () => finir()); C.boite.append(b); b.focus({ preventScroll: true }); } else C.suite.classList.add('visible');
  }
  function suivant() { if (!C || !C.pret || C.fini) return; if (C.t < C.l.length * .16) { C.t = C.l.length * .16; return; } if (C.i + 1 < C.S.length) montrer(C.i + 1); } // premier clic : tout le texte; deuxième : la suite
  async function finir() { // un éclat de lumière, puis la page suivante apparaît dessous (fondre)
    if (!C || C.fini) return; const moi = C; C.fini = true; M.son('lumiereImpact'); C.voile.style.background = '#fffdf2'; const v0 = +C.voile.style.opacity || 0; await M.tween(.45, k => { moi.voile.style.opacity = Math.max(v0, k); }); if (C !== moi) return; nettoyer(); sortie = moi.boite; C = null; sortie.replaceChildren(moi.voile); moi.ok();
  }
  async function fondre() { const b = sortie; if (!b) return; sortie = null; b.style.pointerEvents = 'none'; await M.tween(.7, k => { b.style.opacity = 1 - lisse(k); }); b.remove(); }
  function arreter() { if (C) { nettoyer(); C.boite.remove(); C = null; } if (sortie) { sortie.remove(); sortie = null; } }
  async function jouer(S) {
    arreter(); vider(); const B = el('div', 'cine'); boite().append(B); const cv = el('canvas', 'cine-grains');
    C = { S, i: 0, t: 0, d: 9, boite: B, toile: el('div', 'cine-toile'), pinceau: cv.getContext('2d'), points: [], grains: null, voileY: 0, l: [], acteurs: [], brumes: [], tour: {}, texte: el('p', 'cine-texte'), voile: el('div', 'cine-voile'), suite: bt('▸', 'cine-suite', () => suivant()), pret: false };
    const moi = C, passer = bt('Passer ⏭', 'cine-passer', () => finir()); C.suite.setAttribute('aria-label', 'La suite'); C.voile.style.opacity = 1; C.texte.setAttribute('aria-live', 'polite');
    B.append(el('div', 'cine-nuit'), C.toile, cv, C.voile, el('div', 'cine-bande haut'), el('div', 'cine-bande bas'), C.texte, C.suite, passer); B.onclick = ev => { if (!ev.target.closest('button')) suivant(); };
    cv.height = 540; cv.width = Math.round(540 * Math.max(.6, B.clientWidth / Math.max(1, B.clientHeight))); scene(S.find(s => s.theme).theme, VUE, 0);
    const fin = new Promise(ok => { C.ok = ok; }); await Promise.all([...S.flatMap(s => [s.image, s.apres]).filter(Boolean).map(charger), ...S.filter(s => s.theme).map(s => M.prechargerDecor(s.theme))]);
    if (C === moi && !C.fini) { cv.width = Math.round(540 * Math.max(.6, B.clientWidth / Math.max(1, B.clientHeight))); montrer(0); M.tween(1.2, k => { if (!moi.fini) moi.voile.style.opacity = 1 - k; }); } return fin;
  }
  function animer(dt) {
    if (!C || C.fini) return; const s = C.S[C.i]; poussieres(dt); if (!C.pret) return; C.t += dt;
    if (C.image && !s.theme) { const k = calme ? .5 : lisse(Math.min(1, C.t / (C.d + 1))), p = s.de.map((v, i) => v + (s.a[i] - v) * k); cadrer(C.image, p); if (C.apres) { cadrer(C.apres, p); C.voileY = Math.min(1.25, Math.max(0, (C.t - .5) / 3.6)); C.apres.style.opacity = 1; const m = 'linear-gradient(#000 ' + (C.voileY * 125 - 28) + '%, #0000 ' + C.voileY * 125 + '%)'; C.apres.style.maskImage = C.apres.style.webkitMaskImage = m; } }
    C.l.forEach((m, i) => { m.style.opacity = Math.max(0, Math.min(1, (C.t - i * .16) * 4)); });
    if (C.t >= C.d && !s.bouton) montrer(C.i + 1);
  }
  const touche = ev => { if (!C) return false; if (ev.key === 'Escape') { finir(); return true; } if (['Enter', ' ', 'ArrowRight'].includes(ev.key)) { if (ev.repeat) return true; if (C.pret && C.S[C.i].bouton) finir(); else suivant(); return true; } return false; };
  return { jouer, animer, arreter, fondre, touche, get etat() { return C && { i: C.i, t: C.t, d: C.d, pret: C.pret }; }, suivant };
}
