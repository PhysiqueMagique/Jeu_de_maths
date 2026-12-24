// Les énigmes de l'île (une par lieu) et les problèmes du feu de camp, 10 niveaux chacun. Aucun affichage : se teste avec Node.
// Les rencontres font calculer; les énigmes font construire, placer et estimer avec la même notion. Jamais de chrono, deux essais par manche.
//   enigme(famille, niveau, rnd) → { type, titre, texte, …données, solution, etapes }   verifier(E, reponse) → { bon, indice }
//   probleme(niveau, rnd) → la même forme qu'une question de calculs.js (réponse : un nombre)
import { fra } from './calculs.js';
const ent = (r, a, b) => a + Math.floor(r() * (b - a + 1)), un = (r, l) => l[Math.floor(r() * l.length)], melanger = (r, l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const pgcd = (a, b) => b ? pgcd(b, a % b) : a, nb = x => String(Math.round(x * 1000) / 1000).replace('.', ',').replace('-', '−'), simple = (n, d) => { const g = pgcd(n, d); return [n / g, d / g]; };
export const frTexte = (n, d) => { const [a, b] = simple(n, d), e = Math.floor(a / b), r = a - e * b; return !r ? '' + e : (e ? e + ' et ' : '') + fra(r, b); };
export const TITRES = { feu: 'Nourrir le feu', eau: 'La cloche de plongée', plante: 'La graine magique', glace: 'La glissade', etoile: 'La constellation' };

// ---------- 🔥 choisir les braises dont la somme fait exactement la cible ----------
// [dénominateurs permis, cible en douzièmes, nombre de braises de la solution, nombre de braises en trop, jauge visible]
const FEU = [
  { d: [2, 4], cible: [1, 1], k: [2, 3], plus: 1, jauge: true }, { d: [2, 4, 8], cible: [1, 1], k: [2, 3], plus: 2, jauge: true }, { d: [3, 6], cible: [1, 1], k: [2, 4], plus: 2, jauge: true }, { d: [2, 4, 8], cible: [3, 4], k: [2, 3], plus: 2, jauge: true },
  { d: [2, 5, 10], cible: [1, 1], k: [2, 4], plus: 2, num: 2, jauge: true }, { d: [2, 3, 6], cible: [1, 1], k: [2, 4], plus: 2, num: 2 }, { d: [2, 4, 8], cible: [1, 1], k: [3, 4], plus: 2, num: 3 }, { d: [2, 4, 8], cible: [3, 2], k: [3, 4], plus: 2, num: 3 },
  { d: [2, 3, 6], cible: [2, 1], k: [3, 5], plus: 2, num: 5 }, { d: [2, 3, 4, 6, 12], cible: [1, 1], k: [3, 4], plus: 3, num: 5 },
];
function feu(n, r) {
  const X = FEU[n - 1], D = X.d.reduce((a, b) => a * b / pgcd(a, b)), but = X.cible[0] * D / X.cible[1], poss = X.d.flatMap(d => Array.from({ length: Math.min(X.num || 1, d - 1) }, (_, i) => [i + 1, d]).filter(([a, b]) => pgcd(a, b) === 1));
  for (;;) {
    const k = ent(r, ...X.k), sol = []; let reste = but; while (sol.length < k && reste > 0) { const p = poss.filter(([a, b]) => a * D / b <= reste && (sol.length < k - 1 || a * D / b === reste)); if (!p.length) break; const x = un(r, p); sol.push(x); reste -= x[0] * D / x[1]; }
    if (reste || sol.length !== k || (n > 2 && new Set(sol.map(String)).size < 2)) continue;
    const plus = Array.from({ length: X.plus }, () => un(r, poss)), l = melanger(r, [...sol.map(s => [s, true]), ...plus.map(s => [s, false])]);
    return { type: 'braises', texte: 'Choisis les braises qui font exactement <b>' + frTexte(...X.cible) + '</b>.', pieces: l.map(x => x[0]), cible: X.cible, jauge: !!X.jauge, commun: D, solution: l.map((x, i) => x[1] ? i : -1).filter(i => i >= 0),
      etapes: ['On peut tout écrire en ' + NOM_D(D) + '.', sol.map(([a, b]) => fra(a, b) + (b === D ? '' : ' = ' + fra(a * D / b, D))).join(' &nbsp; '), sol.map(([a, b]) => a * D / b).join(' + ') + ' = ' + but + ' ' + NOM_D(D) + ', donc ' + frTexte(...X.cible) + '.'] };
  }
}
const NOM_D = d => ({ 2: 'demis', 3: 'tiers', 4: 'quarts', 6: 'sixièmes', 8: 'huitièmes', 10: 'dixièmes', 12: 'douzièmes' })[d] || d + 'es';

// ---------- 💧 arrêter la cloche à la bonne profondeur ----------
// a, b : les bouts de la corde; pas : une graduation; gros : les graduations avec un nombre; cran : la précision de la cloche
const EAU = [
  r => ({ a: 0, b: 1, pas: .1, gros: .5, cran: .1, v: ent(r, 1, 9) / 10 }), r => ({ a: 0, b: 2, pas: .1, gros: 1, cran: .1, v: ent(r, 11, 19) / 10 }), r => { const a = ent(r, 1, 6); return { a, b: a + 2, pas: .1, gros: 1, cran: .1, v: a + ent(r, 3, 19) / 10 }; },
  r => ({ a: 0, b: 5, pas: .5, gros: 1, cran: .25, v: ent(r, 0, 4) + un(r, [.25, .75]) }), r => { const a = ent(r, 1, 8); return { a, b: a + 1, pas: .1, gros: .5, cran: .05, v: a + ent(r, 1, 9) / 10 + .05 }; }, r => { const a = ent(r, 1, 80) / 10; return { a, b: a + .2, pas: .01, gros: .1, cran: .01, v: a + ent(r, 2, 19) / 100 }; },
  r => { const a = ent(r, 1, 80) / 10, k = ent(r, 1, 9); return { a, b: a + .1, pas: .01, gros: .1, cran: .01, v: a + k / 100 }; }, r => { const v = ent(r, 1, 3) + un(r, [.5, .25, .75, .2, .4, .6, .8]), [n, d] = simple(Math.round((v % 1) * 100), 100); return { a: 0, b: 5, pas: .1, gros: 1, cran: .05, v, dit: Math.floor(v) + ' et ' + fra(n, d) + ' m' }; },
  r => { const x = ent(r, 11, 28) / 10, y = ent(r, 12, 19) / 10; return { a: 2, b: 5, pas: .1, gros: 1, cran: .1, v: x + y, dit: nb(x) + ' m, puis encore ' + nb(y) + ' m plus bas' }; }, r => { const x = ent(r, 6, 9), y = ent(r, 115, 385) / 100, a = Math.floor((x - y) * 10 + 1e-9) / 10 - ent(r, 0, 1) / 10; return { a, b: a + .2, pas: .01, gros: .1, cran: .01, v: x - y, dit: nb(x) + ' m, puis on remonte de ' + nb(y) + ' m' }; },
];
function eau(n, r) {
  const X = EAU[n - 1](r), v = Math.round(X.v * 1000) / 1000, a = Math.round(X.a * 100) / 100, b = Math.round(X.b * 100) / 100, k = Math.floor((v - a) / X.pas + 1e-6), bas = Math.round((a + k * X.pas) * 1000) / 1000, haut = Math.round((bas + X.pas) * 1000) / 1000;
  return { type: 'cloche', texte: 'Arrête la cloche à <b>' + (X.dit || nb(v) + ' m') + '</b>.', a, b, pas: X.pas, gros: X.gros, cran: X.cran, solution: v, etapes: [...(X.dit ? ['C’est ' + nb(v) + ' m.'] : []), 'Un petit trait vaut ' + nb(X.pas) + ' m.', Math.abs(bas - v) < 1e-6 ? nb(v) + ' est ' + (Math.round((v - a) / X.pas)) + ' petit' + (Math.round((v - a) / X.pas) > 1 ? 's traits' : ' trait') + ' sous ' + nb(a) + '.' : nb(v) + ' est entre ' + nb(bas) + ' et ' + nb(haut) + '.'] };
}

// ---------- 🌿 fabriquer un nombre avec les graines ----------
const PLANTE = [{ k: 3, max: 9, ops: '+', cible: [6, 20], use: 2 }, { k: 3, max: 9, ops: '+-', cible: [3, 20], use: 3 }, { k: 4, max: 12, ops: '+-', cible: [8, 30], use: 3 }, { k: 3, max: 9, ops: '+×', cible: [12, 50], use: 3 }, { k: 3, max: 9, ops: '-×', cible: [10, 60], use: 3 },
  { k: 4, max: 9, ops: '+-×', cible: [15, 60], use: 3 }, { k: 4, max: 10, ops: '+-×', cible: [20, 90], use: 4 }, { k: 4, max: 12, ops: '+÷×', cible: [5, 40], use: 3, div: true }, { k: 4, max: 12, ops: '+-×÷', cible: [10, 80], use: 4, div: true }, { k: 5, max: 12, ops: '+-×÷', cible: [30, 120], use: 4 }];
export const operer = (a, o, b) => { const v = o === '+' ? a + b : o === '-' ? a - b : o === '×' ? a * b : b ? a / b : NaN; return Number.isInteger(v) && v >= 0 ? v : null; }; // null : opération impossible (reste, ou sous zéro)
function plante(n, r) {
  const X = PLANTE[n - 1];
  for (;;) {
    const l = Array.from({ length: X.k }, () => ent(r, 1 + (n > 3), X.max)), ordre = melanger(r, l.map((_, i) => i)).slice(0, X.use), pas = []; let v = l[ordre[0]], ok = true;
    for (const i of ordre.slice(1)) { const o = un(r, [...X.ops]), w = operer(v, o, l[i]); if (w === null || w === v || !w) { ok = false; break; } pas.push(nb(v) + ' ' + (o === '-' ? '−' : o) + ' ' + l[i] + ' = ' + w); v = w; }
    if (!ok || v < X.cible[0] || v > X.cible[1] || l.includes(v) || (X.ops.includes('×') && !pas.some(p => /[×÷]/.test(p))) || (X.div && !pas.some(p => p.includes('÷'))) || (n > 1 && new Set(l).size < l.length)) continue;
    if (n >= 3) { let facile = false; for (let i = 0; i < l.length; i++) for (let j = 0; j < l.length; j++) if (i !== j) for (const o of X.ops) if (operer(l[i], o, l[j]) === v) facile = true; if (facile) continue; } // deux graines ne doivent pas suffire
    return { type: 'graine', texte: 'Fabrique <b>' + v + '</b> avec ces nombres.', aide: 'Tu n’es pas obligé de tous les prendre.', nombres: l, ops: ['+', '-', '×', '÷'].filter(o => X.ops.includes(o)), cible: v, solution: pas, etapes: ['Une façon d’y arriver :', ...pas] };
  }
}

// ---------- ❄️ choisir les poussées pour s'arrêter pile sur la cible ----------
const GLACE = [{ m: 5, k: 2, plus: 1, p: 4 }, { m: 8, k: 2, plus: 1, p: 6 }, { m: 10, k: 2, plus: 2, p: 8 }, { m: 10, k: 2, plus: 2, p: 9, zero: true }, { m: 10, k: 3, plus: 1, p: 9 }, { m: 10, k: 3, plus: 2, p: 9, zero: true }, { m: 20, k: 3, plus: 2, p: 14, zero: true }, { m: 20, k: 3, plus: 3, p: 16, zero: true }, { m: 50, k: 3, plus: 3, p: 35, dix: true, zero: true }, { m: 20, k: 4, plus: 2, p: 15, zero: true }];
const signe = x => (x < 0 ? '−' : '+') + Math.abs(x);
function glace(n, r) {
  const X = GLACE[n - 1], u = X.dix ? 5 : 1, pousse = () => { let x; do x = ent(r, -X.p / u, X.p / u) * u; while (!x); return x; };
  for (;;) {
    const a = ent(r, -X.m / u, X.m / u) * u, sol = Array.from({ length: X.k }, pousse), but = a + sol.reduce((s, x) => s + x, 0); let p = a, dehors = false; for (const x of sol) { p += x; if (Math.abs(p) > X.m) dehors = true; }
    if (dehors || but === a || (n < 3 ? a >= 0 && but >= 0 : a >= 0 && but >= 0 && a + sol[0] >= 0) || (X.zero && a * but >= 0) || !sol.some(x => x < 0) || !sol.some(x => x > 0)) continue;
    const l = melanger(r, [...sol.map(x => [x, true]), ...Array.from({ length: X.plus }, () => [pousse(), false])]), v = l.map(x => x[0]); if (v.includes(but - a) || new Set(v).size < v.length || v.some((x, i) => v.some((y, j) => j > i && x + y === 0))) continue; // jamais une seule poussée qui suffit
    let q = a; const et = sol.map(x => { const t = nb(q) + ' ' + (x < 0 ? '− ' : '+ ') + Math.abs(x) + ' = ' + nb(q + x); q += x; return t; });
    return { type: 'glissade', texte: 'Pars de <b>' + nb(a) + '</b> et arrête-toi sur <b>' + nb(but) + '</b>.', depart: a, cible: but, bout: X.m, cartes: v, solution: l.map((x, i) => x[1] ? i : -1).filter(i => i >= 0), etapes: ['On prend ' + sol.map(signe).join(', ') + '.', ...et] };
  }
}

// ---------- ⭐ allumer exactement le bon pourcentage du ciel ----------
const ETOILE = [r => [10, ent(r, 1, 9) * 10], r => [ent(r, 1, 5) * 10, un(r, [50, 50, 10, 100])], r => [20, ent(r, 1, 9) * 10], r => [ent(r, 2, 10) * 4, un(r, [25, 75])], r => [un(r, [30, 40, 50]), ent(r, 1, 9) * 10], r => [20, ent(r, 0, 9) * 10 + 5], r => [25, ent(r, 1, 24) * 4], r => [un(r, [40, 60]), un(r, [5, 15, 35, 45, 55, 65, 85])], r => [un(r, [60, 80]), un(r, [5, 15, 25, 35, 45, 55, 65, 85])], r => [un(r, [40, 60, 80]), un(r, [15, 35, 45, 55, 65, 85, 95])]];
function etoile(n, r) {
  let [t, p] = ETOILE[n - 1](r), deja = 0; const v = t * p / 100; if (n >= 8 && r() < .5) deja = un(r, [10, 20, 25, 30, 50].filter(x => x < p && t * x % 100 === 0)) || 0;
  const dix = t / 10, ok5 = p % 10 === 5 && Number.isInteger(dix), et = t === 25 ? ['25 étoiles pour 100 % : chaque étoile vaut 4 %.', p + ' ÷ 4 = ' + v] : p === 50 ? ['50 %, c’est la moitié : ' + t + ' ÷ 2 = ' + v + '.'] : p === 100 ? ['100 %, c’est tout le ciel.'] : p === 25 || p === 75 ? ['25 %, c’est le quart : ' + t + ' ÷ 4 = ' + t / 4 + '.', ...(p === 75 ? ['75 % : 3 × ' + t / 4 + ' = ' + v + '.'] : [])] : ['10 % de ' + t + ' = ' + nb(dix) + '.', ...(ok5 ? ['5 %, c’est la moitié : ' + nb(dix / 2) + '.'] : []), p + ' % = ' + v + ' étoiles.'];
  return { type: 'constellation', texte: 'Allume exactement <b>' + p + ' %</b> du ciel.', aide: deja ? 'Il y a déjà ' + deja + ' % du ciel allumé.' : 'Le ciel a ' + t + ' étoiles.', total: t, deja: t * deja / 100, pourcent: p, solution: v, etapes: et };
}
const FABRIQUES = { feu, eau, plante, glace, etoile };
export function enigme(famille, niveau, rnd = Math.random) { const E = FABRIQUES[famille](Math.max(1, Math.min(10, niveau)), rnd); E.famille = famille; E.niveau = niveau; E.titre = TITRES[famille]; return E; }
export function verifier(E, rep) {
  if (E.type === 'braises') { const s = rep.reduce((t, i) => t + E.pieces[i][0] * E.commun / E.pieces[i][1], 0), but = E.cible[0] * E.commun / E.cible[1]; return { bon: s === but, indice: s > but ? 'C’est trop : ça fait ' + frTexte(s, E.commun) + '.' : s ? 'Pas tout à fait : ça fait ' + frTexte(s, E.commun) + '.' : 'Choisis des braises.' }; }
  if (E.type === 'cloche') { const d = rep - E.solution; return { bon: Math.abs(d) < E.cran / 2 - 1e-9, indice: 'La cloche est à ' + nb(rep) + ' m : ' + (d > 0 ? 'trop bas.' : 'pas assez profond.') }; }
  if (E.type === 'graine') return { bon: rep === E.cible, indice: 'On cherche ' + E.cible + '. Essaie autrement!' };
  if (E.type === 'glissade') { const p = E.depart + rep.reduce((s, i) => s + E.cartes[i], 0); return { bon: p === E.cible, indice: 'Tu t’arrêtes à ' + nb(p) + ', mais la cible est à ' + nb(E.cible) + '.' }; }
  const v = rep; return { bon: v === E.solution, indice: v > E.solution ? 'C’est trop d’étoiles.' : 'Il manque des étoiles.' };
}

// ---------- ⛺ les problèmes du feu de camp ----------
const P = (texte, bonne, unite, etapes, eq) => ({ texte, rep: { type: 'nombre', bonne, unite }, etapes, eq: eq + '-?' });
const PROBLEMES = [
  [r => { const a = ent(r, 4, 11), b = ent(r, 3, 9); return P('Braisille ramasse ' + a + ' branches et Bullou en ramasse ' + b + '. Combien de branches ont-ils pour le feu?', a + b, 'branches', [a + ' + ' + b + ' = ' + (a + b)], a + '+' + b); }, r => { const a = ent(r, 10, 19), b = ent(r, 3, 9); return P('Il y a ' + a + ' guimauves dans le sac. L’équipe en mange ' + b + '. Combien en reste-t-il?', a - b, 'guimauves', [a + ' − ' + b + ' = ' + (a - b)], a + '-' + b); }],
  [r => { const a = ent(r, 24, 58), b = ent(r, 13, 39); return P('On marche ' + a + ' minutes le matin et ' + b + ' minutes l’après-midi. Combien de minutes en tout?', a + b, 'minutes', [a + ' + ' + b + ' = ' + (a + b)], a + '+' + b); }, r => { const a = ent(r, 41, 95), b = ent(r, 14, 38); return P('Loutronde a ' + a + ' coquillages. Elle en donne ' + b + ' à Pousselin. Combien lui en reste-t-il?', a - b, 'coquillages', [a + ' − ' + b + ' = ' + (a - b)], a + '-' + b); }],
  [r => { const a = ent(r, 3, 9), b = ent(r, 3, 8); return P('Chaque créature mange ' + a + ' baies. Combien de baies faut-il pour ' + b + ' créatures?', a * b, 'baies', [b + ' × ' + a + ' = ' + a * b], a + '*' + b); }, r => { const a = ent(r, 3, 6), b = ent(r, 4, 9); return P('La tente a ' + a + ' rangées de ' + b + ' étoiles brodées. Combien d’étoiles en tout?', a * b, 'étoiles', [a + ' × ' + b + ' = ' + a * b], a + '*' + b); }],
  [r => { const k = ent(r, 3, 8), q = ent(r, 3, 9); return P(k * q + ' guimauves sont partagées également entre ' + k + ' amis. Combien chacun en reçoit-il?', q, 'guimauves', [k * q + ' ÷ ' + k + ' = ' + q], k * q + '/' + k); }, r => { const k = ent(r, 4, 9), q = ent(r, 4, 9); return P('On range ' + k * q + ' bûches en piles de ' + k + '. Combien de piles?', q, 'piles', [k * q + ' ÷ ' + k + ' = ' + q], k * q + '/' + k); }],
  [r => { const a = ent(r, 3, 8), b = ent(r, 4, 9), c = ent(r, 5, 15); return P('On a ' + a + ' paquets de ' + b + ' biscuits. L’équipe en mange ' + Math.min(c, a * b - 1) + '. Combien en reste-t-il?', a * b - Math.min(c, a * b - 1), 'biscuits', [a + ' × ' + b + ' = ' + a * b, a * b + ' − ' + Math.min(c, a * b - 1) + ' = ' + (a * b - Math.min(c, a * b - 1))], a + '*' + b + '-' + Math.min(c, a * b - 1)); }, r => { const a = ent(r, 3, 7), b = ent(r, 5, 9), c = ent(r, 6, 20); return P('Un foulard coûte ' + c + ' perles et une friandise coûte ' + b + ' perles. Combien pour un foulard et ' + a + ' friandises?', c + a * b, 'perles', [a + ' × ' + b + ' = ' + a * b, a * b + ' + ' + c + ' = ' + (a * b + c)], c + '+' + a + '*' + b); }],
  [r => { const k = ent(r, 3, 6), q = ent(r, 4, 9), a = ent(r, 5, k * q - 5); return P('Flaminou trouve ' + a + ' braises et Écurfeuille en trouve ' + (k * q - a) + '. Elles sont partagées également entre ' + k + ' créatures. Combien chacune en reçoit-elle?', q, 'braises', [a + ' + ' + (k * q - a) + ' = ' + k * q, k * q + ' ÷ ' + k + ' = ' + q], '(' + a + '+' + (k * q - a) + ')/' + k); }, r => { const a = ent(r, 12, 25), b = ent(r, 3, 6); return P('On a ' + a * b + ' m de corde. Il faut ' + b + ' cordes de la même longueur. Combien mesure chaque corde?', a, 'm', [a * b + ' ÷ ' + b + ' = ' + a], a * b + '/' + b); }],
  [r => { const k = ent(r, 4, 8), q = ent(r, 3, 8), s = ent(r, 1, k - 1), t = k * q + s; return P(t + ' créatures veulent traverser. Le radeau en porte ' + k + ' à la fois. Combien de voyages faut-il?', q + 1, 'voyages', [t + ' ÷ ' + k + ' = ' + q + ' reste ' + s, 'Il faut un voyage de plus pour les ' + s + ' dernières : ' + (q + 1) + '.'], 'Math.ceil(' + t + '/' + k + ')'); }, r => { const k = ent(r, 4, 9), q = ent(r, 4, 9), s = ent(r, 1, k - 1), t = k * q + s; return P('Il faut ' + k + ' fleurs pour une couronne. Combien de couronnes complètes peut-on faire avec ' + t + ' fleurs?', q, 'couronnes', [t + ' ÷ ' + k + ' = ' + q + ' reste ' + s, 'Le reste ne suffit pas pour une autre couronne.'], 'Math.floor(' + t + '/' + k + ')'); }],
  [r => { const a = ent(r, 12, 38) / 10, k = ent(r, 3, 6); return P('Chaque créature boit ' + nb(a) + ' L d’eau par jour. Combien de litres pour ' + k + ' créatures?', Math.round(a * k * 10) / 10, 'L', [Math.round(a * 10) + ' dixièmes × ' + k + ' = ' + Math.round(a * 10 * k) + ' dixièmes', 'Donc ' + nb(a * k) + ' L.'], a + '*' + k); }, r => { const a = ent(r, 15, 48) / 10, b = ent(r, 12, 39) / 10; return P('Le sentier mesure 10 km. On a marché ' + nb(a) + ' km, puis ' + nb(b) + ' km. Combien de kilomètres reste-t-il?', Math.round((10 - a - b) * 10) / 10, 'km', [nb(a) + ' + ' + nb(b) + ' = ' + nb(a + b), '10 − ' + nb(a + b) + ' = ' + nb(10 - a - b)], '10-' + a + '-' + b); }],
  [r => { const d = un(r, [3, 4, 5, 6]), n = ent(r, 2, d - 1), p = ent(r, 3, 9), t = d * p; return P('Le sac contient ' + t + ' baies. L’équipe en mange les ' + fra(n, d) + '. Combien de baies reste-t-il?', t - n * p, 'baies', [t + ' ÷ ' + d + ' = ' + p + ', et ' + n + ' × ' + p + ' = ' + n * p + ' baies mangées', t + ' − ' + n * p + ' = ' + (t - n * p)], t + '-' + n + '*' + t + '/' + d); }, r => { const c = ent(r, 3, 12) * 20, p = un(r, [10, 20, 25, 50]); return P('Un équipement coûte ' + c + ' perles. Aujourd’hui, il est à ' + p + ' % de rabais. Quel est son nouveau prix?', c - c * p / 100, 'perles', [p + ' % de ' + c + ' = ' + c * p / 100, c + ' − ' + c * p / 100 + ' = ' + (c - c * p / 100)], c + '-' + c + '*' + p + '/100'); }],
  [r => { const a = un(r, [2, 3, 4]), m = ent(r, 2, 4), k = ent(r, 3, 8) * a, u = k / a; return P('Pour ' + a + ' créatures, la soupe demande ' + k + ' champignons. Combien en faut-il pour ' + (a + m) + ' créatures?', u * (a + m), 'champignons', ['Pour 1 créature : ' + k + ' ÷ ' + a + ' = ' + u, u + ' × ' + (a + m) + ' = ' + u * (a + m)], k + '/' + a + '*' + (a + m)); }, r => { const L = ent(r, 6, 14), l = ent(r, 3, L - 1), p = ent(r, 2, 5); return P('L’enclos est un rectangle de ' + L + ' m sur ' + l + ' m. La clôture coûte ' + p + ' perles le mètre. Combien coûte toute la clôture?', 2 * (L + l) * p, 'perles', ['Le tour : ' + L + ' + ' + l + ' + ' + L + ' + ' + l + ' = ' + 2 * (L + l) + ' m', 2 * (L + l) + ' × ' + p + ' = ' + 2 * (L + l) * p], '2*(' + L + '+' + l + ')*' + p); }],
];
export function probleme(niveau, rnd = Math.random) { const q = un(rnd, PROBLEMES[Math.max(1, Math.min(10, niveau)) - 1])(rnd); return { ...q, famille: 'camp', palier: niveau, court: '', visuel: '' }; }
