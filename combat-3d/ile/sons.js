// Les sons de l'île, tous fabriqués par le code (Web Audio) : la voix de chaque créature, les attaques des familles, la brume, la marche, les cristaux.
// Aucune dépendance : sonsIle(contexte, sortie, réverbe) rend { nom: (t, …) => … }, t = l'instant du départ. Le jeu les appelle avec son('cri', 'braisille', 'joie').
// Une voix : des syllabes [début, durée, hauteurs (en multiples de la voix de base), voyelles], passées dans trois filtres qui imitent une bouche.
const VOYELLES = { a: [850, 1400, 2800], e: [530, 1850, 2600], i: [310, 2350, 3100], o: [480, 900, 2500], ou: [330, 780, 2300], u: [310, 1750, 2300] };
//   base : hauteur (Hz); bouche : taille (1 = grande, 1.6 = toute petite); roule : vitesse du « rrr » [Hz, force]; vib : tremblement [Hz, demi-tons]; air : souffle; doux : 0 (nasillard) à 1 (rond)
export const VOIX = {
  braisille: { base: 620, bouche: 1.55, air: .1, doux: .3, s: [[0, .09, [1, 1.45], 'ii'], [.12, .22, [1.6, 1.75, 1.1], 'iou']] },
  chandelou: { base: 470, bouche: 1.45, air: .1, doux: .75, s: [[0, .3, [1, 1.08, 1.3], 'ouo']] },
  flaminou: { base: 430, bouche: 1.3, air: .05, doux: .35, s: [[0, .14, [.75, .95], 'ouou', [27, .7]], [.13, .4, [1.05, 1.4, 1.25, .8], 'iaou']] },
  salabraise: { base: 400, bouche: 1.3, air: .12, doux: .3, s: [[0, .24, [.7, .85], 'oe', [42, .85]], [.25, .1, [1.4, 1.9], 'ei'], [.38, .1, [1.4, 1.9], 'ei']] },
  brasier: { base: 118, bouche: .85, air: .16, doux: 0.2, s: [[0, .95, [.85, 1.25, 1.2, .75], 'oaaou', [24, .5]]] },
  bullou: { base: 460, bouche: 1.5, air: .02, doux: .85, s: [[0, .11, [.8, 1.5], 'ouou'], [.15, .11, [.95, 1.75], 'ouou'], [.32, .2, [1.2, 1.1, 1.5], 'oui']] },
  medubulle: { base: 560, bouche: 1.5, air: .06, doux: .95, vib: [6, .7], s: [[0, .5, [1, .85, 1.5], 'ououi']] },
  loutronde: { base: 690, bouche: 1.4, air: .05, doux: .4, s: [[0, .1, [1, 1.5, 1.2], 'oui'], [.14, .1, [1.05, 1.6, 1.25], 'oui'], [.29, .18, [1.1, 1.75, 1.3], 'oui']] },
  poulecume: { base: 540, bouche: 1.2, air: .12, doux: .3, vib: [11, 1.6], s: [[0, .75, [1.2, 1.75, 1.5, 1.2, .8], 'iiie']] },
  tortulagon: { base: 104, bouche: .8, air: .05, doux: 0.45, s: [[0, .85, [.9, 1.05, 1.1, .85], 'ouoou'], [.9, .35, [1, .8], 'oou']] },
  pousselin: { base: 780, bouche: 1.6, air: .05, doux: .5, s: [[0, .08, [1, 1.35], 'ii'], [.14, .1, [1.2, 1.7], 'ii']] },
  champidou: { base: 330, bouche: 1.4, air: .04, doux: .85, s: [[0, .13, [1, 1.3, .9], 'ouou'], [.18, .24, [1.25, 1.5, 1], 'ouo']] },
  ecurfeuille: { base: 860, bouche: 1.5, air: .3, doux: .25, s: [[0, .06, [1, 1.3], 'ui'], [.1, .06, [1, 1.3], 'ui'], [.2, .06, [1.05, 1.35], 'ui'], [.31, .14, [1.1, 1.6, 1.2], 'ui']] },
  faonfeuille: { base: 520, bouche: 1.25, air: .08, doux: .45, vib: [9, .8], s: [[0, .42, [1, 1.15, .95], 'eee']] },
  bosquison: { base: 98, bouche: .8, air: .08, doux: 0.35, s: [[0, 1, [.85, 1.1, 1.12, .8], 'ououe']] },
  givrou: { base: 740, bouche: 1.6, air: .16, doux: .5, s: [[0, .08, [1.3, 1.15], 'ii'], [.12, .08, [1.2, 1.05], 'ii'], [.24, .08, [1.1, .95], 'ii'], [.36, .13, [1, 1.35], 'ii']] },
  manchogivre: { base: 420, bouche: 1.4, air: .06, doux: .1, s: [[0, .13, [1, 1.2, .9], 'oua'], [.19, .2, [1.05, 1.45, 1.1], 'oua']] },
  frimousse: { base: 820, bouche: 1.55, air: .1, doux: .7, s: [[0, .1, [1, 1.4, 1.2], 'ui'], [.2, .16, [1.1, 1.55, 1.3], 'ui']] },
  oursigel: { base: 235, bouche: 1.15, air: .1, doux: .5, s: [[0, .18, [1, 1.3], 'oua'], [.22, .38, [1.2, 1.35, .8], 'aou', [22, .3]]] },
  mammogivre: { base: 185, bouche: .95, air: .1, doux: 0, s: [[0, .2, [.8, 1.1], 'ae'], [.22, .7, [1.2, 1.85, 1.95, 1.5], 'eae']] },
  nebulin: { base: 590, bouche: 1.55, air: .08, doux: .85, vib: [5, .4], s: [[0, .2, [1, 1.12], 'ouou'], [.22, .32, [1.5, 1.68, 1.5], 'ui']] },
  hiboulune: { base: 330, bouche: 1.35, air: .12, doux: 1, s: [[0, .17, [1, 1.06, .98], 'ouou'], [.27, .46, [1.12, 1.2, .95], 'ouou']] },
  astrenard: { base: 560, bouche: 1.3, air: .06, doux: .3, s: [[0, .09, [1.1, 1.6], 'ii'], [.14, .34, [1.2, 1.55, .85], 'iaou']] },
  moutonebule: { base: 340, bouche: 1.2, air: .06, doux: .4, vib: [8, .9], s: [[0, .6, [1, 1.12, 1.05, .9], 'eee']] },
  stellagon: { base: 92, bouche: .8, air: .1, doux: 0.3, s: [[0, 1.05, [.85, 1.2, 1.3, .8], 'oaou', [19, .4]]] },
  vaporel: { base: 400, bouche: 1.2, air: .45, doux: .6, s: [[0, .5, [1.1, 1.8, .9], 'uiou']] },
  lunamaree: { base: 200, bouche: 1.05, air: .1, doux: .45, s: [[0, .28, [.7, .85], 'ouou', [23, .75]], [.26, .5, [1, 1.45, .8], 'aou']] },
  comelion: { base: 145, bouche: .95, air: .14, doux: 0.15, s: [[0, .8, [.9, 1.45, 1.25, .75], 'aaou', [26, .55]]] },
  perceneige: { base: 350, bouche: 1.05, air: .12, doux: .8, vib: [5, .3], s: [[0, .7, [1, 1.5, 1.5, 1.25], 'oueou']] },
  brumaro: { base: 150, bouche: 1, air: .14, doux: 0.6, vib: [5, .5], s: [[0, .5, [1, 1.3, 1.1], 'ououo'], [.55, .5, [1.1, 1.35, .95], 'ouou']] },
};
const FAMILLE = { braisille: 'feu', chandelou: 'feu', flaminou: 'feu', salabraise: 'feu', brasier: 'feu', bullou: 'eau', medubulle: 'eau', loutronde: 'eau', poulecume: 'eau', tortulagon: 'eau', pousselin: 'plante', champidou: 'plante', ecurfeuille: 'plante', faonfeuille: 'plante', bosquison: 'plante', givrou: 'glace', manchogivre: 'glace', frimousse: 'glace', oursigel: 'glace', mammogivre: 'glace', nebulin: 'etoile', hiboulune: 'etoile', astrenard: 'etoile', moutonebule: 'etoile', stellagon: 'etoile', vaporel: 'feu', lunamaree: 'eau', comelion: 'etoile', perceneige: 'glace' };
// humeurs : hauteur, vitesse, volume, combien de fois. « triste » : dans la brume, plus grave, plus lent, étouffé
const HUMEURS = { salut: { h: 1, v: 1, g: 1 }, joie: { h: 1.13, v: .8, g: 1, encore: 1.09 }, triste: { h: .82, v: 1.45, g: .8, pente: .78, sourd: 900 }, touche: { h: 1.18, v: .5, g: .75, court: 1 }, attaque: { h: 1.04, v: .72, g: 1.1, rage: 1 } };
const lireVoyelles = s => s.match(/ou|a|e|i|o|u/g).map(v => VOYELLES[v]);

// Les filtres font résonner certaines voix plus que d'autres : correction en dB, mesurée avec scripts/ile/mesurer-sons.py, pour que toutes s'entendent aussi bien
const NIVEAU_VOIX = { braisille: 4.3, chandelou: -2.6, flaminou: -2.7, brasier: 10.5, bullou: -3.0, medubulle: -4.4, loutronde: 4.9, poulecume: 4.9, tortulagon: 10.5, pousselin: 6.2, champidou: -3.3, ecurfeuille: 7.2, faonfeuille: -4.4, bosquison: 10.5, givrou: 4.4, manchogivre: -1.3, frimousse: 2.9, oursigel: 4.2, hiboulune: -2.6, astrenard: -5.9, moutonebule: 5.4, stellagon: 10.5, vaporel: 2.3, lunamaree: 2.3, comelion: 8.6, perceneige: -4.9, brumaro: 6.5 };

export function sonsIle(ctx, sortie, reverbe) {
  const al = (a, b) => a + Math.random() * (b - a), n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate); { const d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  let plus = 1; const fort = (k, f) => (...a) => { const p = plus; plus = p * k; try { return f(...a); } finally { plus = p; } }; // fort(2, f) : le même son, deux fois plus fort
  const sort = (g = 1, rev = 0, pan = 0) => { const x = ctx.createGain(); x.gain.value = g * plus; let y = x; if (pan && ctx.createStereoPanner) { y = ctx.createStereoPanner(); y.pan.value = pan; x.connect(y); } y.connect(sortie); if (rev && reverbe) { const r = ctx.createGain(); r.gain.value = rev; y.connect(r); r.connect(reverbe); } return x; };
  const env = (t, d, g, a = .005) => { const x = ctx.createGain(); x.gain.setValueAtTime(.0001, t); x.gain.exponentialRampToValueAtTime(g, t + Math.min(a, d * .9)); x.gain.exponentialRampToValueAtTime(.0001, t + d); return x; };
  function ton(t, d, { type = 'sine', f = 440, f2 = f, g = .2, a = .005, rev = 0, pan = 0, vers = null } = {}) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); const e = env(t, d, g, a); o.connect(e); e.connect(vers || sort(1, rev, pan)); o.start(t); o.stop(t + d + .05); }
  function vent(t, d, { type = 'bandpass', f = 1000, f2 = f, fm = null, q = 1, g = .3, a = .01, rev = 0, pan = 0 } = {}) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (fm) { b.frequency.exponentialRampToValueAtTime(fm, t + d * .5); } b.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); const e = env(t, d, g, a); s.connect(b); b.connect(e); e.connect(sort(1, rev, pan)); s.start(t, Math.random()); s.stop(t + d + .05); }
  // ---------- petites matières des éléments ----------
  const goutte = (t, f = al(420, 900), g = .07, pan = al(-.3, .3)) => ton(t, .075, { f, f2: f * al(1.7, 2.4), g, a: .004, rev: .25, pan });
  const braise = (t, g = .09) => vent(t, al(.012, .03), { type: 'highpass', f: al(2200, 5000), g, a: .002, pan: al(-.4, .4) });
  const feuille = (t, g = .1) => vent(t, al(.04, .09), { f: al(2600, 5200), q: 1.4, g, a: .012, pan: al(-.4, .4) });
  const grelot = (t, g = .05, f = al(2600, 5600)) => { ton(t, al(.18, .4), { f, g, a: .002, rev: .5, pan: al(-.4, .4) }); ton(t, .12, { f: f * 2.42, g: g * .35, a: .002 }); };
  const eclat = (t, g = .04, f = [1568, 1760, 2093, 2349, 2637, 3136, 3520][Math.random() * 7 | 0]) => { ton(t, al(.35, .7), { type: 'triangle', f, g, a: .008, rev: .7, pan: al(-.5, .5) }); };
  const MATIERE = { feu: (t, k) => { for (let i = 0; i < 5 * k; i++) braise(t + al(0, .3 * k)); }, eau: (t, k) => { for (let i = 0; i < 2 * k; i++) goutte(t + al(0, .3 * k), undefined, .045); }, plante: (t, k) => { for (let i = 0; i < 4 * k; i++) feuille(t + al(0, .28 * k), .05); }, glace: (t, k) => { for (let i = 0; i < 3 * k; i++) grelot(t + al(0, .3 * k), .025); }, etoile: (t, k) => { for (let i = 0; i < 3 * k; i++) eclat(t + al(0, .3 * k), .022); } };
  // ---------- la voix ----------
  function syllabe(t, V, H, [, d0, hauteurs, voy, roule], h, v, g, cible) {
    const d = Math.max(.05, d0 * v), N = 48, f = new Float32Array(N), pts = hauteurs.length > 1 ? hauteurs : [hauteurs[0], hauteurs[0]], vib = V.vib || [0, 0];
    for (let i = 0; i < N; i++) { const x = i / (N - 1) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(x)), r = x - k, m = pts[k] + (pts[k + 1] - pts[k]) * r * r * (3 - 2 * r), p = i / (N - 1); f[i] = V.base * h * m * (H.pente ? 1 + (H.pente - 1) * p : 1) * 2 ** (vib[1] / 12 * Math.sin(2 * Math.PI * vib[0] * p * d) * Math.min(1, p * 4)); }
    const bouche = V.bouche, l = lireVoyelles(voy), e = ctx.createGain(), pic = g; e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(pic, t + Math.min(.03, d * .25)); e.gain.setValueAtTime(pic, t + d * .55); e.gain.exponentialRampToValueAtTime(.0008, t + d); e.connect(cible);
    let tete = e; const R = roule || (H.rage ? [30, .35] : null); if (R) { const m = ctx.createGain(), lfo = ctx.createOscillator(), a = ctx.createGain(); m.gain.value = 1 - R[1] / 2; a.gain.value = R[1] / 2; lfo.type = 'triangle'; lfo.frequency.value = R[0]; lfo.connect(a); a.connect(m.gain); m.connect(e); lfo.start(t); lfo.stop(t + d + .05); tete = m; }
    const src = [['sawtooth', 1 - .75 * V.doux], ['triangle', .5 + .5 * V.doux], ...(V.base < 240 ? [['sawtooth', .55, 2]] : [])].map(([type, gg, oct = 1]) => { const o = ctx.createOscillator(), x = ctx.createGain(); o.type = type; o.frequency.setValueCurveAtTime(oct > 1 ? f.map(y => y * oct) : f, t, d); // les grosses voix sont doublées à l'octave : un petit haut-parleur ne rend pas 100 Hz
      x.gain.value = gg; o.connect(x); o.start(t); o.stop(t + d + .02); return x; });
    const air = ctx.createBufferSource(), ag = ctx.createGain(); air.buffer = buf; air.loop = true; ag.gain.value = V.air * .8; air.connect(ag); air.start(t, Math.random()); air.stop(t + d + .02); src.push(ag);
    [0, 1, 2].forEach(k => { const b = ctx.createBiquadFilter(), x = ctx.createGain(); b.type = 'bandpass'; b.Q.value = [4, 6, 7][k]; x.gain.value = [1.5, 1, .45][k] * (k ? 1 - .6 * V.doux : 1); b.frequency.setValueAtTime(l[0][k] * bouche, t); l.forEach((F, i) => i && b.frequency.linearRampToValueAtTime(F[k] * bouche, t + d * i / (l.length - 1))); src.forEach(s => s.connect(b)); b.connect(x); x.connect(tete); });
    const corps = ctx.createBiquadFilter(), cg = ctx.createGain(); corps.type = 'lowpass'; corps.frequency.value = Math.max(700, V.base * 2.6); cg.gain.value = .16 + .34 * V.doux; src.slice(0, 2).forEach(s => s.connect(corps)); corps.connect(cg); cg.connect(tete); return d;
  }
  function cri(t, id, humeur = 'salut', { eveil = false, force = 1, pan = 0 } = {}) {
    const V = VOIX[id], H = HUMEURS[humeur] || HUMEURS.salut; if (!V) return 0; const h = H.h * (eveil ? .86 : 1) * al(.97, 1.03), v = H.v * (eveil ? 1.12 : 1), petit = V.base > 300, g = .2 * H.g * force * 10 ** ((NIVEAU_VOIX[id] || 0) / 20);
    let cible = sort(1, (humeur === 'triste' ? .5 : .16) + (eveil ? .14 : 0), pan); if (H.sourd) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = H.sourd * (petit ? 1.6 : 1); b.connect(cible); cible = b; }
    const S = H.court ? V.s.slice(-1) : V.s, t0 = S[0][0]; let fin = 0; const dire = (d, hh) => S.forEach(s => { const a = d + (s[0] - t0) * v; fin = Math.max(fin, a + syllabe(t + a, V, H, s, h * hh, v, g, cible)); }); dire(0, 1); if (H.encore && fin < .75) dire(fin + .05, H.encore);
    if (humeur !== 'triste' && MATIERE[FAMILLE[id]]) MATIERE[FAMILLE[id]](t, (petit ? 1 : 2) * (eveil ? 1.8 : 1) * force); if (eveil && humeur === 'joie') [0, .07, .14].forEach((d, i) => eclat(t + d, .035 * force, [1568, 2093, 2637][i])); return fin;
  }
  // ---------- les attaques : l'élément s'envole, puis touche la brume ----------
  const LANCE = {
    feu: (t, g) => { vent(t, .42, { f: 420, fm: 1300, f2: 700, q: .8, g: .2 * g, a: .14 }); vent(t + .05, .34, { type: 'highpass', f: 2400, g: .05 * g, a: .12 }); for (let i = 0; i < 12; i++) braise(t + al(0, .45), .1 * g); },
    eau: (t, g) => { for (let i = 0; i < 9; i++) goutte(t + i * .035, 320 + i * 70 + al(-40, 40), .085 * g); vent(t, .4, { f: 700, f2: 2400, q: .8, g: .13 * g, a: .15 }); },
    plante: (t, g) => { for (let i = 0; i < 14; i++) feuille(t + i * .03, .15 * g); vent(t, .42, { f: 900, f2: 3200, q: 1.2, g: .13 * g, a: .16 }); ton(t, .16, { type: 'triangle', f: 210, f2: 330, g: .12 * g }); },
    glace: (t, g) => { for (let i = 0; i < 9; i++) grelot(t + i * .034, .05 * g, 2200 + i * 380); vent(t, .4, { type: 'highpass', f: 4500, g: .07 * g, a: .16 }); },
    etoile: (t, g) => { [1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637].forEach((f, i) => eclat(t + i * .038, .05 * g, f)); ton(t, .42, { f: 500, f2: 1900, g: .04 * g, a: .2, rev: .4 }); },
  }, TOUCHE = {
    feu: (t, g) => { ton(t, .3, { f: 150, f2: 55, g: .42 * g }); vent(t, .45, { type: 'lowpass', f: 1500, f2: 240, g: .36 * g, rev: .25 }); for (let i = 0; i < 9; i++) braise(t + al(0, .4), .11 * g); },
    eau: (t, g) => { vent(t, .32, { f: 1500, f2: 600, q: .6, g: .36 * g, a: .012, rev: .25 }); ton(t, .16, { f: 260, f2: 95, g: .26 * g }); for (let i = 0; i < 7; i++) goutte(t + .05 + al(0, .3), al(500, 1200), .07 * g); },
    plante: (t, g) => { ton(t, .1, { type: 'triangle', f: 420, f2: 260, g: .24 * g }); ton(t, .16, { f: 180, f2: 85, g: .3 * g }); for (let i = 0; i < 12; i++) feuille(t + al(0, .32), .17 * g); },
    glace: (t, g) => { vent(t, .12, { type: 'highpass', f: 3200, g: .2 * g, a: .003 }); ton(t, .14, { f: 240, f2: 100, g: .24 * g }); for (let i = 0; i < 12; i++) grelot(t + al(0, .28), .055 * g); },
    etoile: (t, g) => { ton(t, .22, { f: 220, f2: 90, g: .28 * g }); for (let i = 0; i < 9; i++) eclat(t + al(0, .3), .055 * g); vent(t, .3, { type: 'highpass', f: 5000, g: .06 * g, rev: .4 }); },
  };
  // ---------- la brume du chaos : du vent qui gémit, jamais effrayant ----------
  const gemir = (t, d, f, g, monte = 1) => { for (const k of [1, 1.503]) { const o = ctx.createOscillator(), b = ctx.createBiquadFilter(), e = env(t, d, g / k, d * .4), l = ctx.createOscillator(), a = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * k, t); o.frequency.exponentialRampToValueAtTime(f * k * monte, t + d); l.frequency.value = 4.6; a.gain.value = f * .02; l.connect(a); a.connect(o.frequency); b.type = 'lowpass'; b.frequency.value = 700; o.connect(b); b.connect(e); e.connect(sort(1, .55)); o.start(t); l.start(t); o.stop(t + d + .05); l.stop(t + d + .05); } };
  const S = {
    cri, lance: fort(2.3, (t, f, grand) => (LANCE[f] || LANCE.etoile)(t, grand ? 1.15 : .85)), touche: fort(2.2, (t, f, grand) => (TOUCHE[f] || TOUCHE.etoile)(t, grand ? 1.2 : .85)),
    brumeArrive: fort(3.6, t => { vent(t, 1.3, { f: 240, fm: 620, f2: 300, q: 2.2, g: .34, a: .5, rev: .4 }); vent(t + .15, 1.1, { f: 900, fm: 1500, f2: 700, q: 5, g: .1, a: .5, rev: .5, pan: .4 }); gemir(t + .1, 1.2, 165, .07, .84); }),
    brumeSouffle: fort(3.2, t => { vent(t, .6, { f: 380, fm: 1100, f2: 420, q: 1.6, g: .36, a: .22, rev: .3 }); vent(t + .06, .5, { f: 1600, f2: 800, q: 4, g: .08, a: .2, pan: -.4 }); gemir(t, .6, 196, .05, .8); }),
    brumeElan: fort(3.2, t => { vent(t, 1.1, { f: 200, f2: 1500, q: 2.4, g: .3, a: .85, rev: .3 }); for (let i = 0; i < 6; i++) vent(t + i * .17, .16, { f: 500 + i * 190, f2: 900 + i * 230, q: 4, g: .07 + i * .018, a: .07, pan: i % 2 ? .5 : -.5 }); gemir(t, 1.1, 130, .07, 1.6); }),
    brumeRafale: fort(2.4, t => { vent(t, .95, { f: 300, fm: 1500, f2: 260, q: 1, g: .6, a: .2, rev: .35 }); vent(t + .1, .7, { type: 'lowpass', f: 420, f2: 90, g: .5, a: .12 }); gemir(t, .9, 220, .08, .6); }),
    brumeTouche: (t, grand) => { vent(t, .16, { f: 520, f2: 260, q: .8, g: grand ? .5 : .3 }); ton(t, grand ? .34 : .22, { f: grand ? 120 : 150, f2: 50, g: grand ? .55 : .32 }); vent(t, grand ? .4 : .22, { type: 'lowpass', f: 900, f2: 180, g: grand ? .4 : .24, rev: .2 }); },
    brumeRecule: fort(3.4, (t, k = .5) => { vent(t, .45 + .3 * k, { f: 500, f2: 2600 + 1200 * k, q: 1.3, g: .16 + .14 * k, a: .06, rev: .45 }); gemir(t, .4 + .2 * k, 210, .035, 1.5); }),
    brumeLibre: fort(1.6, t => { vent(t, .5, { f: 400, f2: 5200, q: .9, g: .32, a: .38, rev: .4 }); vent(t + .48, 1.3, { type: 'highpass', f: 2400, f2: 7000, g: .13, a: .03, rev: .7 }); [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => ton(t + .48 + i * .045, 1.3, { type: 'triangle', f, g: .04, a: .01, rev: .8, pan: i % 2 ? .35 : -.35 })); ton(t + .47, .5, { f: 130, f2: 50, g: .3 }); }),
    brumeRepos: fort(3.8, t => { vent(t, .7, { f: 260, fm: 420, f2: 200, q: 3, g: .15, a: .35 }); ton(t + .75, .28, { f: 520, f2: 880, g: .035, a: .06 }); }),
    protege: fort(2.6, t => { [1175, 1760].forEach((f, i) => ton(t + i * .05, .5, { f, g: .06, a: .004, rev: .6 })); vent(t, .18, { type: 'highpass', f: 3500, g: .05 }); }),
    efficace: fort(2.2, t => { [784, 1175, 1568].forEach((f, i) => ton(t + i * .07, .32, { type: 'triangle', f, g: .09, a: .004, rev: .4 })); for (let i = 0; i < 4; i++) eclat(t + .2 + i * .05, .03); }),
    courage: fort(2.6, t => { [523, 659, 784].forEach((f, i) => ton(t + i * .09, .45, { type: 'triangle', f, g: .07, a: .02, rev: .5 })); }),
    miam: fort(3.2, t => { for (let i = 0; i < 4; i++) { vent(t + i * .13, .07, { f: al(1300, 2300), q: 1.2, g: .3, a: .004 }); ton(t + i * .13, .05, { f: 260, f2: 160, g: .1 }); } ton(t + .6, .13, { f: 230, f2: 480, g: .16, a: .02 }); }),
    pas: fort(1.7, (t, lourd, petit) => petit ? ton(t, .1, { f: 330 * al(.92, 1.08), f2: 540, g: .11, a: .008 }) : (ton(t, lourd ? .14 : .07, { f: lourd ? 88 : 150, f2: lourd ? 45 : 85, g: lourd ? .36 : .22 }), vent(t, .05, { f: al(700, 1300), q: .8, g: lourd ? .12 : .08 }))),
    pulsation: fort(2.4, (t, k = 0) => { ton(t, .55, { f: 90 * 1.18 ** k, f2: 50, g: .3 }); [523, 587, 698, 784][k] && ton(t, .7, { type: 'triangle', f: [523, 587, 698, 784][k], g: .07, a: .03, rev: .7 }); vent(t, .5, { f: 500 + 400 * k, f2: 1800 + 900 * k, q: 2, g: .08 + .03 * k, a: .3, rev: .4 }); }),
    cristal: fort(1.4, (t, f) => { const b = { feu: 523, eau: 587, plante: 659, glace: 784, etoile: 880 }[f] || 659; [1, 1.5, 2, 2.76, 4].forEach((k, i) => ton(t, 2.4 - i * .3, { f: b * k, g: [.13, .08, .08, .035, .025][i], a: .003, rev: .8 })); vent(t, .9, { type: 'highpass', f: 5000, g: .06, rev: .7 }); if (MATIERE[f]) MATIERE[f](t + .1, 2.5); }),
  };
  return S;
}
export const NOMS_SONS = ['cri', 'lance', 'touche', 'brumeArrive', 'brumeSouffle', 'brumeElan', 'brumeRafale', 'brumeTouche', 'brumeRecule', 'brumeLibre', 'brumeRepos', 'protege', 'efficace', 'courage', 'miam', 'pas', 'pulsation', 'cristal'];
