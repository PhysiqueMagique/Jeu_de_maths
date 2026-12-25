// Calculs de l'île des dompteurs : une notion par famille (5 familles et 4 unions pour les créatures rares), 10 paliers de difficulté.
// Fichier « pur » (aucun affichage) : il se teste avec Node (scripts/tester-ile.mjs).
//   question(famille, palier, rnd) → { texte, court, visuel, rep, etapes, eq }
//   rep : { type: 'nombre', bonne, unite } | { type: 'fraction', num, den } | { type: 'choix', options, bonne }
//   court : le calcul en petit, sur la carte de la créature; corrige (facultatif) : l'image de l'explication; eq : le même calcul en JavaScript (« ? » = la réponse), pour les tests.
const ent = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const prendre = (r, l) => l[Math.floor(r() * l.length)];
export const nbFr = x => String(+(+x).toFixed(3)).replace('.', ',').replace('-', '−');
export const fra = (a, b) => '<span class="fr"><i>' + a + '</i><i>' + b + '</i></span>';
const pgcd = (a, b) => b ? pgcd(b, a % b) : a;
const N = (bonne, unite = '') => ({ type: 'nombre', bonne: +bonne.toFixed(4), unite });
const F = (num, den) => ({ type: 'fraction', num, den });
const COMP = (a, b) => ({ type: 'choix', options: ['&lt;', '=', '&gt;'], bonne: a < b - 1e-9 ? 0 : a > b + 1e-9 ? 2 : 1 });
const signe = (a, b) => a < b - 1e-9 ? '&lt;' : a > b + 1e-9 ? '&gt;' : '=';

// ---------- images (SVG) ----------
const svg = (w, h, c) => '<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif">' + c + '</svg>';
const txt = (x, y, t, taille = 22, coul = '#fff') => '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="middle" font-size="' + taille + '" font-weight="800" fill="' + coul + '">' + t + '</text>';
const FEU = { plein: '#ff8a2a', bord: '#5a2410', vide: '#fff1dc' }, EAU = { plein: '#3fa9f5', bord: '#123a5a', vide: '#e8f6ff' }, PLANTE = { plein: '#7cc04b', bord: '#26451a', vide: '#f2fadf' };
function tarte(num, den, R = 70) {
  const c = R + 6; let s = '';
  for (let i = 0; i < den; i++) {
    const a = i / den * 2 * Math.PI - Math.PI / 2, b = (i + 1) / den * 2 * Math.PI - Math.PI / 2, p = t => (c + R * Math.cos(t)).toFixed(1) + ' ' + (c + R * Math.sin(t)).toFixed(1);
    s += '<path d="M' + c + ' ' + c + ' L' + p(a) + ' A' + R + ' ' + R + ' 0 ' + (den === 1 ? 1 : 0) + ' 1 ' + p(b) + ' Z" fill="' + (i < num ? FEU.plein : FEU.vide) + '" stroke="' + FEU.bord + '" stroke-width="3" stroke-linejoin="round"/>';
  }
  return svg(2 * c, 2 * c, s);
}
const barre = (num, den, C = FEU, L = 340, y = 4, h = 46) => Array.from({ length: den }, (_, i) => '<rect x="' + (4 + i * L / den) + '" y="' + y + '" width="' + L / den + '" height="' + h + '" fill="' + (i < num ? C.plein : C.vide) + '" stroke="' + C.bord + '" stroke-width="3"/>').join('');
const uneBarre = (num, den, C) => svg(348, 54, barre(num, den, C));
const deuxBarres = (a, b, c, d) => svg(348, 118, barre(a, b) + barre(c, d, FEU, 340, 66));
// n objets rangés en « parts » groupes
function groupes(n, parts, emoji) {
  const par = n / parts, cols = Math.min(par, 6), l = cols * 34 + 16, rangs = Math.ceil(par / cols), h = rangs * 34 + 14; let s = '';
  for (let g = 0; g < parts; g++) {
    const x = 4 + g * (l + 10);
    s += '<rect x="' + x + '" y="4" width="' + l + '" height="' + h + '" rx="10" fill="#ffffff22" stroke="#ffffff88" stroke-width="2"/>';
    for (let i = 0; i < par; i++) s += txt(x + 25 + (i % cols) * 34, 4 + 24 + Math.floor(i / cols) * 34, emoji, 26);
  }
  return svg(parts * (l + 10) + 4, h + 8, s);
}
function fiole(k) { // fiole graduée en dixièmes, remplie jusqu'à k
  const y0 = 14, H = 170, y = i => y0 + H - i * H / 10; let s = '<rect x="30" y="' + y0 + '" width="80" height="' + H + '" rx="10" fill="' + EAU.vide + '"/><path d="M30 ' + y(k) + ' h80 V' + (y0 + H - 10) + ' q0 10 -10 10 h-60 q-10 0 -10 -10 Z" fill="' + EAU.plein + '"/>' +
    '<rect x="30" y="' + y0 + '" width="80" height="' + H + '" rx="10" fill="none" stroke="' + EAU.bord + '" stroke-width="5"/>';
  for (let i = 0; i <= 10; i++) s += '<line x1="110" y1="' + y(i) + '" x2="' + (i % 5 ? 122 : 130) + '" y2="' + y(i) + '" stroke="#fff" stroke-width="' + (i % 5 ? 2.5 : 4) + '"/>' + (i % 10 ? '' : txt(146, y(i), i / 10, 22));
  return svg(166, 200, s);
}
// Thermomètre de « bas » à « haut »; la colonne monte (ou descend) jusqu'à k
function thermo(k, bas = -8, haut = 6) {
  const y0 = 14, H = 168, y = i => y0 + (haut - i) * H / (haut - bas), c = k < 0 ? '#3f9be8' : '#f0654a'; let s = '<rect x="24" y="3" width="44" height="' + (H + 32) + '" rx="22" fill="#f4fbff" stroke="#1b3a58" stroke-width="4"/><circle cx="46" cy="' + (y0 + H + 24) + '" r="26" fill="' + c + '" stroke="#1b3a58" stroke-width="4"/>' +
    '<rect x="35" y="' + y(k) + '" width="22" height="' + (y0 + H + 14 - y(k)) + '" fill="' + c + '"/>';
  for (let i = bas; i <= haut; i++) { const g = i % 5 === 0; s += '<line x1="70" y1="' + y(i) + '" x2="' + (g ? 98 : 86) + '" y2="' + y(i) + '" stroke="' + (i ? '#fff' : '#ffe27a') + '" stroke-width="' + (i ? g ? 4 : 3 : 6) + '"/>' + (g ? txt(122, y(i), nbFr(i), 24, i ? '#fff' : '#ffe27a') : ''); }
  return svg(150, 236, s).replace('<svg', '<svg class="haut"');
}
// Droite des nombres : « noms » = les nombres écrits; pointe = la flèche « ? »; saut = un arc de a à b
function droite(bas, haut, noms, { pointe = null, saut = null, points = [] } = {}) {
  const L = 400, x = i => 24 + (i - bas) * (L - 48) / (haut - bas); let s = '<line x1="8" y1="66" x2="' + (L - 8) + '" y2="66" stroke="#fff" stroke-width="4" stroke-linecap="round"/>';
  for (let i = bas; i <= haut; i++) { const n = noms.includes(i); s += '<line x1="' + x(i) + '" y1="' + (n ? 54 : 59) + '" x2="' + x(i) + '" y2="' + (n ? 78 : 73) + '" stroke="' + (i ? '#fff' : '#ffe27a') + '" stroke-width="' + (i ? 3 : 5) + '"/>' + (n ? txt(x(i), 95, nbFr(i), 20, i ? '#fff' : '#ffe27a') : ''); }
  for (const p of points) s += '<circle cx="' + x(p) + '" cy="66" r="8" fill="#7fd0ff" stroke="#123a5a" stroke-width="3"/>';
  if (saut) { const [a, b] = saut.map(x), m = (a + b) / 2, d = b > a ? 1 : -1; s += '<path d="M' + a + ' 54 Q' + m + ' 2 ' + (b - 3 * d) + ' 48" fill="none" stroke="#ffb35c" stroke-width="4"/><path d="M' + (b - 13 * d) + ' 45 L' + b + ' 54 L' + (b - d) + ' 38 Z" fill="#ffb35c"/>'; }
  if (pointe !== null) s += '<path d="M' + x(pointe) + ' 50 l-9 -15 h18 Z" fill="#ffe27a"/>' + txt(x(pointe), 20, '?', 26, '#ffe27a');
  return svg(L, 110, s);
}
// Un ciel de 100 cases (10 rangées de 10) : les k premières sont allumées
function ciel(k) {
  let s = '<rect x="2" y="2" width="206" height="206" rx="10" fill="#1d2150" stroke="#ffffff66" stroke-width="3"/>';
  for (let i = 0; i < 100; i++) { const x = 5 + (i % 10) * 20 + (i % 10 > 4 ? 2 : -1), y = 5 + Math.floor(i / 10) * 20 + (i > 49 ? 2 : -1); s += i < k ? '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="18" height="18" rx="4" fill="#ffd75a"/>' : '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="16" height="16" rx="4" fill="#39407c"/>'; }
  return svg(210, 210, s);
}
// Une barre de 0 % à 100 % sur laquelle on lit aussi la quantité; « parts » égales, dont n allumées
const barrePc = (parts, n, tout) => { const L = 340; let s = ''; for (let i = 0; i < parts; i++) s += '<rect x="' + (14 + i * L / parts) + '" y="26" width="' + L / parts + '" height="42" fill="' + (i < n ? '#ffd75a' : '#39407c') + '" stroke="#14173c" stroke-width="3"/>'; return svg(368, 96, s + txt(18, 12, '0 %', 17) + txt(340, 12, '100 %', 17) + txt(14 + n * L / parts, 84, '?', 22, '#ffe27a') + (n < parts ? txt(348, 84, tout, 20) : '')); };
// Schéma en barres : le tout en haut, la partie connue et la partie cherchée en bas
function schema(tout, connu, cherche) {
  const L = 340, w = Math.max(70, Math.min(L - 70, L * (typeof connu === 'number' && typeof tout === 'number' ? connu / tout : .5)));
  const r = (x, y, l, c, t, coul) => '<rect x="' + x + '" y="' + y + '" width="' + l + '" height="40" fill="' + c + '" stroke="' + PLANTE.bord + '" stroke-width="3"/>' + txt(x + l / 2, y + 21, t, 24, coul);
  return svg(348, 92, r(4, 4, L, '#4a7a34', tout, '#fff') + r(4, 48, w, PLANTE.plein, connu, '#1c330f') + r(4 + w, 48, L - w, PLANTE.vide, cherche, '#1c330f'));
}
const Q = (court, texte, rep, etapes, eq, visuel = '') => ({ court, texte, rep, etapes, eq, visuel });
const trou = '<span class="trou">?</span>';

// ---------- 🔥 Feu : les fractions ----------
const feu = [
  r => { const d = prendre(r, [2, 3, 4, 4, 5, 6, 8]), n = ent(r, 1, d - 1), v = r() < .5 ? tarte(n, d) : uneBarre(n, d, FEU);
    return Q('Quelle fraction?', 'Quelle fraction est en feu?', F(n, d), ['Il y a ' + d + ' parts égales en tout : c’est le nombre du bas.', n + (n > 1 ? ' parts sont orange' : ' part est orange') + ' : c’est le nombre du haut.', 'La fraction est ' + fra(n, d) + '.'], n + '/' + d, v); },
  r => { const d = prendre(r, [2, 2, 3, 4]), p = ent(r, 1, d === 2 ? 8 : 5), t = d * p, nom = { 2: 'La moitié', 3: 'Le tiers', 4: 'Le quart' }[d];
    return Q(nom + ' de ' + t, nom + ' (' + fra(1, d) + ') de ' + t + ' braises, c’est combien?', N(p), ['On partage ' + t + ' en ' + d + ' groupes égaux.', t + ' ÷ ' + d + ' = ' + p], t + '/' + d + '-?', groupes(t, d, '🔥')); },
  r => { let a, b, c, d; if (r() < .5) { b = d = prendre(r, [4, 5, 6, 8]); a = ent(r, 1, b - 1); do c = ent(r, 1, d - 1); while (c === a); } else { a = c = ent(r, 1, 2); b = ent(r, a + 1, 8); do d = ent(r, a + 1, 8); while (d === b); }
    const meme = b === d;
    return Q(fra(a, b) + ' ' + trou + ' ' + fra(c, d), 'Quel signe va entre les deux fractions?<br>' + fra(a, b) + ' ' + trou + ' ' + fra(c, d), COMP(a / b, c / d), [meme ? 'Les parts ont la même grosseur : on compare le nombre de parts.' : 'Il y a autant de parts, mais plus on coupe, plus les parts sont petites.', fra(a, b) + ' ' + signe(a / b, c / d) + ' ' + fra(c, d)], a + '/' + b + '-' + c + '/' + d, deuxBarres(a, b, c, d)); },
  r => { const d = prendre(r, [3, 4, 5, 6, 8, 10]), p = ent(r, 2, 9), t = d * p;
    return Q(fra(1, d) + ' de ' + t, 'Combien font ' + fra(1, d) + ' de ' + t + '?', N(p), ['On partage ' + t + ' en ' + d + ' parts égales.', t + ' ÷ ' + d + ' = ' + p], t + '/' + d + '-?', uneBarre(1, d, FEU)); },
  r => { const b = prendre(r, [2, 3, 4, 5]), a = ent(r, 1, b - 1), k = ent(r, 2, 4), haut = r() < .7;
    return Q(fra(a, b) + ' = ' + (haut ? fra('?', b * k) : fra(a * k, '?')), 'Trouve le nombre qui manque :<br>' + fra(a, b) + ' = ' + (haut ? fra('?', b * k) : fra(a * k, '?')), N(haut ? a * k : b * k),
      [haut ? b + ' × ' + k + ' = ' + b * k + ' : le bas a été multiplié par ' + k + '.' : a + ' × ' + k + ' = ' + a * k + ' : le haut a été multiplié par ' + k + '.', 'On fait pareil ' + (haut ? 'en haut : ' + a + ' × ' + k + ' = ' + a * k : 'en bas : ' + b + ' × ' + k + ' = ' + b * k) + '.'],
      haut ? a + '/' + b + '-?/' + b * k : a + '/' + b + '-' + a * k + '/?', b * k <= 12 ? deuxBarres(a, b, a * k, b * k) : ''); },
  r => { const d = prendre(r, [5, 6, 7, 8, 9, 10]); if (r() < .5) { const a = ent(r, 1, d - 2), b = ent(r, 1, d - 1 - a);
      return Q(fra(a, d) + ' + ' + fra(b, d), 'Calcule :<br>' + fra(a, d) + ' + ' + fra(b, d) + ' =', F(a + b, d), ['Le bas ne change pas : les parts ont la même grosseur.', a + ' + ' + b + ' = ' + (a + b), 'La réponse est ' + fra(a + b, d) + '.'], a + '/' + d + '+' + b + '/' + d); }
    const a = ent(r, 2, d - 1), b = ent(r, 1, a - 1);
    return Q(fra(a, d) + ' − ' + fra(b, d), 'Calcule :<br>' + fra(a, d) + ' − ' + fra(b, d) + ' =', F(a - b, d), ['Le bas ne change pas : les parts ont la même grosseur.', a + ' − ' + b + ' = ' + (a - b), 'La réponse est ' + fra(a - b, d) + '.'], a + '/' + d + '-' + b + '/' + d); },
  r => { const d = prendre(r, [3, 4, 5, 6, 8]), a = ent(r, 2, d - 1), p = ent(r, 2, 8), t = d * p;
    return Q(fra(a, d) + ' de ' + t, 'Combien font ' + fra(a, d) + ' de ' + t + '?', N(a * p), [t + ' ÷ ' + d + ' = ' + p + ' : c’est une part.', a + ' parts : ' + a + ' × ' + p + ' = ' + a * p], a + '*' + t + '/' + d + '-?', uneBarre(a, d, FEU)); },
  r => { const d = prendre(r, [2, 3, 4, 5, 6, 8]), e = ent(r, 1, 3), n = ent(r, 1, d - 1), g = e * d + n;
    return r() < .5 ? Q(fra(g, d) + ' = ' + e + ' et ' + fra('?', d), 'Trouve le nombre qui manque :<br>' + fra(g, d) + ' = ' + e + ' et ' + fra('?', d), N(n), [e + (e > 1 ? ' entiers' : ' entier') + ', c’est ' + e + ' × ' + d + ' = ' + e * d + ' parts.', 'Il reste ' + g + ' − ' + e * d + ' = ' + n + (n > 1 ? ' parts.' : ' part.')], g + '/' + d + '-' + e + '-?/' + d)
      : Q(e + ' et ' + fra(n, d) + ' = ' + fra('?', d), 'Trouve le nombre qui manque :<br>' + e + ' et ' + fra(n, d) + ' = ' + fra('?', d), N(g), [e + (e > 1 ? ' entiers' : ' entier') + ', c’est ' + e + ' × ' + d + ' = ' + e * d + ' parts.', e * d + ' + ' + n + ' = ' + g], e + '+' + n + '/' + d + '-?/' + d); },
  r => { const [b, k] = prendre(r, [[2, 2], [2, 3], [2, 4], [2, 5], [3, 2], [4, 2], [5, 2], [3, 3]]), d = b * k, a = ent(r, 1, b - 1), plus = r() < .6 || a * k < 2, c = plus ? ent(r, 1, d - 1) : ent(r, 1, a * k - 1), n = plus ? a * k + c : a * k - c, s = plus ? ' + ' : ' − ';
    return Q(fra(a, b) + s + fra(c, d), 'Calcule :<br>' + fra(a, b) + s + fra(c, d) + ' =', F(n, d), ['On veut le même nombre en bas : ' + fra(a, b) + ' = ' + fra(a * k, d) + '.', a * k + s + c + ' = ' + n, 'La réponse est ' + fra(n, d) + '.'], a + '/' + b + (plus ? '+' : '-') + c + '/' + d); },
  r => { if (r() < .4) { const d = ent(r, 3, 9), a = ent(r, 2, d - 1), k = ent(r, 2, 5); return Q(k + ' × ' + fra(a, d), 'Calcule :<br>' + k + ' × ' + fra(a, d) + ' =', F(k * a, d), [k + ' fois ' + a + ' parts : ' + k + ' × ' + a + ' = ' + k * a, 'Le bas ne change pas : ' + fra(k * a, d) + '.'], k + '*' + a + '/' + d); }
    const [b, d] = prendre(r, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [4, 6]]), m = b * d / pgcd(b, d), a = ent(r, 1, b - 1), c = ent(r, 1, d - 1), A = a * m / b, C = c * m / d;
    return Q(fra(a, b) + ' + ' + fra(c, d), 'Calcule :<br>' + fra(a, b) + ' + ' + fra(c, d) + ' =', F(A + C, m), ['On met les deux sur ' + m + ' : ' + fra(A, m) + ' et ' + fra(C, m) + '.', A + ' + ' + C + ' = ' + (A + C), 'La réponse est ' + fra(A + C, m) + '.'], a + '/' + b + '+' + c + '/' + d); },
];

// ---------- 💧 Eau : les nombres décimaux ----------
const dx = x => Math.round(x * 10) / 10, ct = x => Math.round(x * 100) / 100;
const add = (a, b, et) => Q(nbFr(a) + ' + ' + nbFr(b), 'Calcule :<br>' + nbFr(a) + ' + ' + nbFr(b) + ' =', N(ct(a + b)), et, a + '+' + b + '-?');
const sou = (a, b, et) => Q(nbFr(a) + ' − ' + nbFr(b), 'Calcule :<br>' + nbFr(a) + ' − ' + nbFr(b) + ' =', N(ct(a - b)), et, a + '-' + b + '-?');
const dixiemes = x => Math.round(x * 10) + ' dixièmes';
const eau = [
  r => { const k = ent(r, 1, 9); return Q('Lis la fiole', 'Combien de litres d’eau y a-t-il dans la fiole?', N(k / 10, 'L'), ['La fiole de 1 litre est coupée en 10 : chaque trait vaut 0,1.', 'L’eau monte jusqu’au trait ' + k + ' : ' + nbFr(k / 10) + ' L.'], k + '/10-?', fiole(k)); },
  r => { const a = ent(r, 1, 7), b = ent(r, 1, 9 - a); return add(a / 10, b / 10, [a + ' + ' + b + ' = ' + (a + b) + ' dixièmes', 'La réponse est ' + nbFr((a + b) / 10) + '.']); },
  r => { let a, b; do { a = ent(r, 1, 25); b = ent(r, 1, 25); } while (Math.floor(a / 10) === Math.floor(b / 10) && r() < .3 || (a === b && r() < .8)); a /= 10; b /= 10;
    return Q(nbFr(a) + ' ' + trou + ' ' + nbFr(b), 'Quel signe va entre les deux nombres?<br>' + nbFr(a) + ' ' + trou + ' ' + nbFr(b), COMP(a, b), ['On compare d’abord les entiers, puis les dixièmes.', nbFr(a) + ' = ' + dixiemes(a) + ', ' + nbFr(b) + ' = ' + dixiemes(b), nbFr(a) + ' ' + signe(a, b) + ' ' + nbFr(b)], a + '-' + b); },
  r => { const e = ent(r, 1, 6), f = ent(r, 1, 5), a = ent(r, 1, 7), b = ent(r, 1, 9 - a); return add(dx(e + a / 10), dx(f + b / 10), ['Les dixièmes : ' + a + ' + ' + b + ' = ' + (a + b), 'Les entiers : ' + e + ' + ' + f + ' = ' + (e + f), 'La réponse est ' + nbFr(e + f + (a + b) / 10) + '.']); },
  r => { const e = ent(r, 0, 5), f = ent(r, 0, 4), a = ent(r, 2, 9), b = ent(r, 10 - a, 9), s = a + b; return add(dx(e + a / 10), dx(f + b / 10), ['Les dixièmes : ' + a + ' + ' + b + ' = ' + s + ', donc 1 entier et ' + (s - 10) + ' dixième' + (s - 10 > 1 ? 's' : '') + '.', 'Les entiers : ' + e + ' + ' + f + ' + 1 = ' + (e + f + 1), 'La réponse est ' + nbFr(e + f + s / 10) + '.']); },
  r => { const e = ent(r, 2, 8), f = ent(r, 0, e - 1), a = ent(r, 0, 8), b = ent(r, a + 1, 9); return sou(dx(e + a / 10), dx(f + b / 10), [a + ' dixièmes, ce n’est pas assez pour enlever ' + b + ' : on emprunte 1 entier, qui vaut 10 dixièmes.', (a + 10) + ' − ' + b + ' = ' + (a + 10 - b) + ' dixièmes, et ' + (e - 1) + ' − ' + f + ' = ' + (e - 1 - f), 'La réponse est ' + nbFr(e - f + (a - b) / 10) + '.']); },
  r => { let a = ent(r, 1, 9) / 10, b; do b = ent(r, 11, 98) / 100; while (Math.round(b * 100) % 10 === 0 || Math.abs(a - b) > .35); if (r() < .2) b = a; const inv = r() < .5, x = inv ? b : a, y = inv ? a : b, f2 = v => v.toFixed(2).replace('.', ',');
    const ecrire = v => v === a && b === a && v === y ? f2(v) : nbFr(v); return Q(nbFr(x) + ' ' + trou + ' ' + ecrire(y), 'Quel signe va entre les deux nombres?<br>' + nbFr(x) + ' ' + trou + ' ' + ecrire(y), COMP(x, y), ['On écrit les deux avec des centièmes : ' + f2(x) + ' et ' + f2(y) + '.', Math.round(x * 100) + ' centièmes ' + signe(x, y) + ' ' + Math.round(y * 100) + ' centièmes'], x + '-' + y); },
  r => { const k = prendre(r, [10, 10, 100]), z = k === 10 ? 1 : 2; if (r() < .6) { const a = ct(ent(r, 11, 999) / prendre(r, [10, 100])); return Q(nbFr(a) + ' × ' + k, 'Calcule :<br>' + nbFr(a) + ' × ' + k + ' =', N(a * k), ['Fois ' + k + ' : chaque chiffre avance de ' + z + ' place' + (z > 1 ? 's' : '') + ' vers la gauche.', 'La réponse est ' + nbFr(a * k) + '.'], a + '*' + k + '-?'); }
    const a = ent(r, 12, 480); return Q(a + ' ÷ ' + k, 'Calcule :<br>' + a + ' ÷ ' + k + ' =', N(a / k), ['Divisé par ' + k + ' : chaque chiffre recule de ' + z + ' place' + (z > 1 ? 's' : '') + ' vers la droite.', 'La réponse est ' + nbFr(a / k) + '.'], a + '/' + k + '-?'); },
  r => { const a = r() < .5 ? ent(r, 2, 9) / 10 : dx(ent(r, 1, 4) + prendre(r, [2, 3, 4, 5]) / 10), k = ent(r, 3, 8), n = Math.round(a * 10); return Q(nbFr(a) + ' × ' + k, 'Calcule :<br>' + nbFr(a) + ' × ' + k + ' =', N(dx(a * k)), [nbFr(a) + ' = ' + n + ' dixièmes', n + ' × ' + k + ' = ' + n * k + ' dixièmes', 'La réponse est ' + nbFr(n * k / 10) + '.'], a + '*' + k + '-?'); },
  r => { if (r() < .5) { const t = prendre(r, [5, 10, 20]), p = ct(ent(r, 1, t - 1) + prendre(r, [.25, .5, .75, .35, .6, .15])); return Q(t + ' $ − ' + p.toFixed(2).replace('.', ',') + ' $', 'Tu paies ' + p.toFixed(2).replace('.', ',') + ' $ avec un billet de ' + t + ' $. Combien d’argent te rend-on?', N(ct(t - p), '$'), ['On monte de ' + p.toFixed(2).replace('.', ',') + ' à ' + Math.ceil(p) + ' : ' + ct(Math.ceil(p) - p).toFixed(2).replace('.', ','), 'Puis de ' + Math.ceil(p) + ' à ' + t + ' : ' + (t - Math.ceil(p)), 'On te rend ' + ct(t - p).toFixed(2).replace('.', ',') + ' $.'], t + '-' + p + '-?'); }
    const a = ct(ent(r, 3, 9) + ent(r, 1, 9) / 100), b = dx(ent(r, 0, 2) + ent(r, 2, 9) / 10), f2 = v => v.toFixed(2).replace('.', ','); return sou(a, b, ['On écrit les deux avec des centièmes : ' + f2(a) + ' − ' + f2(b) + '.', 'On aligne les virgules, puis on soustrait.', 'La réponse est ' + nbFr(ct(a - b)) + '.']); },
];

// ---------- 🌿 Plante : le nombre manquant ----------
const T = (t, rep, et, eq, v) => Q(t, 'Quel nombre se cache sous la feuille?<br>' + t, N(rep), et, eq, v);
const plante = [
  r => { const t = ent(r, 4, 10), a = ent(r, 1, t - 1); return T(a + ' + ' + trou + ' = ' + t, t - a, ['De ' + a + ' jusqu’à ' + t + ', il faut ajouter ' + (t - a) + '.', a + ' + ' + (t - a) + ' = ' + t], a + '+?-' + t, schema(t, a, '?')); },
  r => { const t = ent(r, 11, 20), a = ent(r, 2, t - 2), g = r() < .5; return T(g ? trou + ' + ' + a + ' = ' + t : a + ' + ' + trou + ' = ' + t, t - a, [t + ' − ' + a + ' = ' + (t - a), 'On vérifie : ' + a + ' + ' + (t - a) + ' = ' + t], a + '+?-' + t, schema(t, a, '?')); },
  r => { const b = ent(r, 2, 9), c = ent(r, 2, 11), t = b + c; return r() < .5 ? T(trou + ' − ' + b + ' = ' + c, t, ['Avant d’enlever ' + b + ', il y avait plus : on remet ' + b + '.', c + ' + ' + b + ' = ' + t], '?-' + b + '-' + c, schema('?', b, c)) : T(t + ' − ' + trou + ' = ' + c, b, ['De ' + t + ', on descend jusqu’à ' + c + '.', t + ' − ' + c + ' = ' + b], t + '-?-' + c, schema(t, c, '?')); },
  r => { const t = r() < .5 ? ent(r, 3, 10) * 10 : ent(r, 31, 99), a = ent(r, 12, t - 6); return T(a + ' + ' + trou + ' = ' + t, t - a, [t + ' − ' + a + ' = ' + (t - a), 'On vérifie : ' + a + ' + ' + (t - a) + ' = ' + t], a + '+?-' + t, schema(t, a, '?')); },
  r => { const a = ent(r, 2, 10), b = ent(r, 2, 9), g = r() < .5; return T(g ? trou + ' × ' + a + ' = ' + a * b : a + ' × ' + trou + ' = ' + a * b, b, ['Combien de fois ' + a + ' dans ' + a * b + '?', a * b + ' ÷ ' + a + ' = ' + b], a + '*?-' + a * b); },
  r => { const a = ent(r, 2, 9), b = ent(r, 2, 10); return r() < .5 ? T(trou + ' ÷ ' + a + ' = ' + b, a * b, ['On fait le contraire : on multiplie.', b + ' × ' + a + ' = ' + a * b], '?/' + a + '-' + b) : T(a * b + ' ÷ ' + trou + ' = ' + b, a, ['Quel nombre fois ' + b + ' donne ' + a * b + '?', a * b + ' ÷ ' + b + ' = ' + a], a * b + '/?-' + b); },
  r => { const a = ent(r, 2, 6), x = ent(r, 2, 9), moins = r() < .35, b = moins ? ent(r, 1, a * x - 1) : ent(r, 1, 12), c = moins ? a * x - b : a * x + b; return T(a + ' × ' + trou + (moins ? ' − ' : ' + ') + b + ' = ' + c, x, ['On défait la dernière étape : ' + c + (moins ? ' + ' : ' − ') + b + ' = ' + a * x, a * x + ' ÷ ' + a + ' = ' + x], a + '*?' + (moins ? '-' : '+') + b + '-' + c); },
  r => { const a = ent(r, 2, 9), b = ent(r, 2, 9), t = a * b, c = ent(r, 1, t - 1); return T(c + ' + ' + trou + ' = ' + a + ' × ' + b, t - c, ['Les deux côtés doivent être égaux : ' + a + ' × ' + b + ' = ' + t, t + ' − ' + c + ' = ' + (t - c)], c + '+?-' + a + '*' + b); },
  r => { const a = ent(r, 2, 9), b = ent(r, 2, 9), t = a * b, x = ent(r, 3, 40); return T(t + x + ' − ' + trou + ' = ' + a + ' × ' + b, x, ['Les deux côtés doivent être égaux : ' + a + ' × ' + b + ' = ' + t, t + x + ' − ' + t + ' = ' + x], (t + x) + '-?-' + a + '*' + b); },
  r => { const a = ent(r, 2, 8), s = ent(r, 4, 12), b = ent(r, 1, s - 1), x = s - b; return T('(' + trou + ' + ' + b + ') × ' + a + ' = ' + s * a, x, ['On défait la multiplication : ' + s * a + ' ÷ ' + a + ' = ' + s, s + ' − ' + b + ' = ' + x], '(?+' + b + ')*' + a + '-' + s * a); },
];

// ---------- ❄️ Glace : les nombres négatifs ----------
const par = x => x < 0 ? '(' + x + ')' : '' + x, deg = x => nbFr(x) + ' °C', sg = n => n > 1 ? 's' : '';
const corrige = (q, v) => { q.corrige = v; return q; }; // une autre image, montrée avec l'explication seulement (celle de la question ne doit pas donner la réponse)
const G = (t, rep, et, eq, [v, vc] = ['', '']) => corrige(Q(t, 'Calcule :<br>' + t + ' =', N(rep), et, eq, v), vc);
const CINQ = [-10, -5, 0, 5, 10], ligne = (a, b) => Math.min(a, b) >= -10 && Math.max(a, b) <= 10 ? [droite(-10, 10, CINQ, { points: [a] }), droite(-10, 10, CINQ, { saut: [a, b], points: [a] })] : ['', ''];
// a, puis un saut de d (négatif : vers la gauche)
const sauter = (a, d) => { const b = a + d, v = d < 0 ? 'On recule' : 'On avance', n = Math.abs(d); return a * b < 0 ? [v + ' de ' + Math.abs(a) + ' pour arriver à 0.', 'Il reste ' + n + ' − ' + Math.abs(a) + ' = ' + (n - Math.abs(a)) + ' à faire : on arrive à ' + nbFr(b) + '.'] : ['On part de ' + nbFr(a) + '. ' + v + ' de ' + n + ' sur la droite.', 'On arrive à ' + nbFr(b) + '.']; };
const glace = [
  r => { let k; do k = r() < .75 ? ent(r, -8, -1) : ent(r, 1, 6); while (k === -5); return Q('Lis le thermomètre', 'Quelle température fait-il?', N(k, '°C'), ['Chaque trait vaut 1 degré. Le gros trait, c’est 0.', k < 0 ? 'C’est ' + -k + ' trait' + sg(-k) + ' sous 0 : on met un moins devant. ' + deg(k) : 'C’est ' + k + ' trait' + sg(k) + ' au-dessus de 0 : ' + deg(k)], par(k) + '-?', thermo(k)); },
  r => { let k, noms; const lot = r() < .5; do { k = ent(r, -10, 10); noms = lot ? [-10, 0, 10] : CINQ; } while (noms.includes(k) || (k > 0 && r() < .6)); return Q('La droite des nombres', 'Quel nombre se cache sous la flèche?', N(k), ['On part de 0 et on compte les traits vers la ' + (k < 0 ? 'gauche' : 'droite') + ' : ' + Math.abs(k) + '.', k < 0 ? 'À gauche de 0, les nombres sont négatifs : ' + nbFr(k) + '.' : 'À droite de 0, les nombres sont positifs : ' + k + '.'], par(k) + '-?', droite(-10, 10, noms, { pointe: k })); },
  r => { let a, b; do { a = ent(r, -10, 6); b = ent(r, -10, 6); } while ((a >= 0 && b >= 0) || (a === b && r() < .85)); return Q(nbFr(a) + ' ' + trou + ' ' + nbFr(b), 'Quel signe va entre les deux nombres?<br>' + nbFr(a) + ' ' + trou + ' ' + nbFr(b), COMP(a, b), ['Sur la droite des nombres, le plus petit est toujours à gauche.', a < 0 && b < 0 && a !== b ? nbFr(Math.min(a, b)) + ' est plus loin sous 0 : il fait plus froid à ' + deg(Math.min(a, b)) + '.' : a === b ? 'C’est le même nombre.' : 'Un nombre négatif est toujours plus petit qu’un nombre positif.', nbFr(a) + ' ' + signe(a, b) + ' ' + nbFr(b)], par(a) + '-' + par(b), droite(-10, 10, CINQ, { points: [a, b] })); },
  r => { let a, d; do { a = ent(r, -7, 5); d = ent(r, 2, 8) * (r() < .5 ? 1 : -1); } while (a === 0 || a + d < -8 || a + d > 6 || (a > 0 && a + d > 0)); const b = a + d; return corrige(Q(deg(a) + (d > 0 ? ', plus ' : ', moins ') + Math.abs(d), 'Il fait ' + deg(a) + '. La température ' + (d > 0 ? 'monte' : 'baisse') + ' de ' + Math.abs(d) + ' degrés. Quelle température fait-il?', N(b, '°C'), sauter(a, d).map(t => t.replace('On avance', 'On monte').replace('On recule', 'On descend').replace(' sur la droite', '')), par(a) + (d > 0 ? '+' : '-') + Math.abs(d) + '-?', thermo(a)), thermo(b)); },
  r => { const a = ent(r, -9, -1), b = r() < .7 ? ent(r, 1, 9) : ent(r, a + 1, 0), e = b - a; return corrige(Q('De ' + nbFr(a) + ' à ' + nbFr(b), 'La nuit, il fait ' + deg(a) + '. Le jour, il fait ' + deg(b) + '. De combien de degrés la température a-t-elle monté?', N(e), b > 0 ? ['De ' + nbFr(a) + ' à 0, il y a ' + -a + ' degré' + sg(-a) + '.', 'De 0 à ' + b + ', il y a ' + b + ' degré' + sg(b) + '.', -a + ' + ' + b + ' = ' + e] : ['On compte les pas de ' + nbFr(a) + ' à ' + nbFr(b) + '.', 'Il y en a ' + e + '.'], par(b) + '-' + par(a) + '-?', droite(-10, 10, CINQ, { points: [a, b] })), ligne(a, b)[1]); },
  r => { const a = ent(r, 1, 9), b = ent(r, a + 1, a + 9); return G(a + ' − ' + b, a - b, sauter(a, -b), a + '-' + b + '-?', ligne(a, a - b)); },
  r => { const a = -ent(r, 1, 10); let b; do b = ent(r, 1, 14); while (b === -a && r() < .8); return G(nbFr(a) + ' + ' + b, a + b, a + b ? sauter(a, b) : ['On avance de ' + b + ' : on arrive juste à 0.', 'Un nombre et son opposé donnent toujours 0.'], par(a) + '+' + b + '-?', ligne(a, a + b)); },
  r => { const a = ent(r, 1, 12), b = ent(r, 1, 12); if (r() < .5) return G('−' + a + ' − ' + b, -a - b, ['On est déjà sous 0, et on recule encore : on s’éloigne de 0.', a + ' + ' + b + ' = ' + (a + b) + ', donc la réponse est ' + nbFr(-a - b) + '.'], '(-' + a + ')-' + b + '-?', ligne(-a, -a - b)); const c = r() < .5 ? -a : a; return G(nbFr(c) + ' + (−' + b + ')', c - b, ['Ajouter −' + b + ', c’est comme enlever ' + b + '.', nbFr(c) + ' − ' + b + ' = ' + nbFr(c - b)], par(c) + '+(-' + b + ')-?', ligne(c, c - b)); },
  r => { const c = ent(r, 0, 2); if (!c) { const a = ent(r, 11, 49), b = ent(r, a + 5, a + 45); return G(a + ' − ' + b, a - b, ['On recule de ' + a + ' pour arriver à 0.', 'Il reste ' + b + ' − ' + a + ' = ' + (b - a) + ' à reculer : ' + nbFr(a - b) + '.'], a + '-' + b + '-?'); } const a = ent(r, 11, 60), b = ent(r, 11, 80); if (c === 1 && a !== b) return G('−' + a + ' + ' + b, b - a, b > a ? ['On avance de ' + a + ' pour arriver à 0.', 'Il reste ' + b + ' − ' + a + ' = ' + (b - a) + ' à avancer : ' + (b - a) + '.'] : ['On avance de ' + b + ', mais il manque encore ' + a + ' − ' + b + ' = ' + (a - b) + ' pour arriver à 0.', 'La réponse est ' + nbFr(b - a) + '.'], '(-' + a + ')+' + b + '-?'); return G('−' + a + ' − ' + b, -a - b, ['On s’éloigne de 0 : ' + a + ' + ' + b + ' = ' + (a + b) + '.', 'La réponse est ' + nbFr(-a - b) + '.'], '(-' + a + ')-' + b + '-?'); },
  r => { if (r() < .35) { const a = ent(r, 2, 9), k = ent(r, 2, 6); return G(k + ' × (−' + a + ')', -a * k, [k + ' fois −' + a + ' : ' + Array(k).fill('−' + a).slice(0, 3).join(' et ') + (k > 3 ? '…' : '') + '. On descend à chaque fois.', k + ' × ' + a + ' = ' + a * k + ', donc la réponse est ' + nbFr(-a * k) + '.'], k + '*(-' + a + ')-?'); } const a = ent(r, 1, 15) * (r() < .6 ? -1 : 1), b = ent(r, 2, 15); return G(nbFr(a) + ' − (−' + b + ')', a + b, ['Enlever −' + b + ' (une dette de ' + b + '), c’est comme ajouter ' + b + '.', nbFr(a) + ' + ' + b + ' = ' + nbFr(a + b)], par(a) + '-(-' + b + ')-?'); },
];

// ---------- ⭐ Étoile : les pourcentages ----------
const pc = p => p + ' %', de = (p, t, et, v) => Q(pc(p) + ' de ' + t, 'Combien font ' + pc(p) + ' de ' + t + '?', N(p * t / 100), et, p + '*' + t + '/100-?', v || '');
const etoile = [
  r => { const k = r() < .5 ? ent(r, 1, 9) * 10 : ent(r, 1, 19) * 5 + (r() < .3 ? ent(r, 1, 4) : 0); return Q('Quel pourcentage?', 'Le ciel a 100 cases. Quel pourcentage est allumé?', N(k, '%'), ['« Pour cent » veut dire « sur 100 ». Chaque rangée compte 10 cases.', k + ' cases allumées sur 100 : ' + pc(k) + '.'], k + '-?', ciel(k)); },
  r => { const k = r() < .4 ? ent(r, 1, 9) * 10 : r() < .6 ? ent(r, 1, 19) * 5 : ent(r, 11, 89); return Q('100 % − ' + pc(k), pc(k) + ' des étoiles sont allumées. Quel pourcentage est éteint?', N(100 - k, '%'), ['Toutes les étoiles ensemble, c’est 100 %.', '100 − ' + k + ' = ' + (100 - k)], '100-' + k + '-?', ciel(k)); },
  r => { const t = r() < .5 ? ent(r, 2, 10) * 2 : ent(r, 3, 20) * 10; return r() < .12 ? de(100, t, ['100 %, c’est tout.', 'Donc ' + t + '.'], barrePc(2, 2, t)) : de(50, t, ['50 %, c’est la moitié.', t + ' ÷ 2 = ' + t / 2], barrePc(2, 1, t)); },
  r => { const t = ent(r, 2, 30) * 10; return de(10, t, ['10 %, c’est une part sur 10.', t + ' ÷ 10 = ' + t / 10], barrePc(10, 1, t)); },
  r => { const t = ent(r, 2, 15) * 4 * (r() < .3 ? 5 : 1), p = r() < .65 ? 25 : 75; return de(p, t, ['25 %, c’est le quart : ' + t + ' ÷ 4 = ' + t / 4 + '.', ...(p === 75 ? ['75 %, c’est 3 quarts : 3 × ' + t / 4 + ' = ' + 3 * t / 4] : [])], barrePc(4, p / 25, t)); },
  r => { const d = prendre(r, [2, 4, 4, 5, 5, 10, 10, 20, 25, 50]), n = ent(r, 1, d - 1), k = 100 / d; return Q(fra(n, d) + ' = ? %', 'Écris la fraction en pourcentage :<br>' + fra(n, d) + ' = ' + trou + ' %', N(n * k, '%'), ['On veut 100 en bas : ' + d + ' × ' + k + ' = 100.', 'On fait pareil en haut : ' + n + ' × ' + k + ' = ' + n * k + '.', fra(n, d) + ' = ' + fra(n * k, 100) + ' = ' + pc(n * k)], n + '/' + d + '*100-?', d <= 10 ? barrePc(d, n, '') : ''); },
  r => { const p = prendre(r, [20, 30, 40, 60, 70, 80, 90]), t = ent(r, 2, 20) * 10; return de(p, t, ['10 % de ' + t + ', c’est ' + t / 10 + '.', pc(p) + ', c’est ' + p / 10 + ' fois plus : ' + p / 10 + ' × ' + t / 10 + ' = ' + p * t / 100], barrePc(10, p / 10, t)); },
  r => { const k = r() < .3 ? ent(r, 1, 9) : r() < .4 ? ent(r, 1, 9) * 10 : ent(r, 11, 99), d = nbFr(k / 100); return r() < .5 ? Q(d + ' = ? %', 'Écris en pourcentage :<br>' + d + ' = ' + trou + ' %', N(k, '%'), [d + ', c’est ' + k + ' centième' + sg(k) + '.', k + ' sur 100, c’est ' + pc(k) + '.'], k + '/100*100-?') : Q(pc(k) + ' = ?', 'Écris en nombre à virgule :<br>' + pc(k) + ' = ' + trou, N(k / 100), [pc(k) + ', c’est ' + k + ' sur 100 : ' + k + ' centième' + sg(k) + '.', 'La réponse est ' + d + '.'], k + '/100-?'); },
  r => { const p = prendre(r, [10, 20, 25, 30, 40, 50]), t = (p === 25 ? ent(r, 1, 10) * 20 : ent(r, 2, 15) * 10), x = p * t / 100, q = prendre(r, ['Un télescope', 'Une fusée', 'Une carte du ciel', 'Un globe lunaire']); return Q(t + ' $, rabais ' + pc(p), q + ' coûte ' + t + ' $. Il y a un rabais de ' + pc(p) + '. Combien paies-tu?', N(t - x, '$'), ['Le rabais : ' + pc(p) + ' de ' + t + ' = ' + nbFr(x) + '.', t + ' − ' + nbFr(x) + ' = ' + nbFr(t - x)], t + '-' + p + '*' + t + '/100-?', ''); },
  r => { if (r() < .5) { const p = prendre(r, [5, 15, 35, 45, 55, 65, 85]), t = ent(r, 1, 12) * 20; return de(p, t, ['10 % de ' + t + ' = ' + t / 10 + ', et 5 % en est la moitié : ' + t / 20 + '.', pc(p) + ', c’est ' + p / 5 + ' fois 5 % : ' + p / 5 + ' × ' + t / 20 + ' = ' + p * t / 100]); } const d = prendre(r, [20, 25, 50, 40, 200]), pas = d === 40 ? 2 : d === 200 ? 2 : 1, n = ent(r, 1, d / pas - 1) * pas, p = n * 100 / d; return Q(n + ' sur ' + d + ' = ? %', 'Tu as trouvé ' + n + ' étoiles sur ' + d + '. Quel pourcentage as-tu trouvé?', N(p, '%'), ['On cherche combien ça ferait sur 100.', d < 100 && 100 % d === 0 ? d + ' × ' + 100 / d + ' = 100, et ' + n + ' × ' + 100 / d + ' = ' + p : n + ' ÷ ' + d + ' = ' + nbFr(n / d) + ', donc ' + p + ' centièmes'], n + '/' + d + '*100-?'); },
];

// ================= Les unions : les calculs des créatures rares passent d'une notion à l'autre =================
const f2v = v => v.toFixed(2).replace('.', ','), simple = (n, d) => { const g = pgcd(n, d); return [n / g, d / g]; };
const vers = (gauche, droite, rep, et, eq, v = '', quoi = 'Trouve le nombre qui manque') => Q(gauche + ' = ' + droite, quoi + ' :<br>' + gauche + ' = ' + droite, rep, et, eq, v);
const enDec = (n, d) => { const b = d === 2 || d === 5 || d === 10 ? 10 : 100, k = b / d; return [...(k > 1 ? ['On veut ' + b + ' en bas : ' + d + ' × ' + k + ' = ' + b + '.', 'On fait pareil en haut : ' + n + ' × ' + k + ' = ' + n * k + '.'] : []), n * k + (b === 10 ? ' dixième' : ' centième') + sg(n * k) + ', ça s’écrit ' + nbFr(n / d) + '.']; };

// ---------- 🔥💧 Vapeur : fraction ↔ nombre à virgule ----------
const vapeur = [
  r => { const k = ent(r, 1, 9); return vers(fra(k, 10), trou, N(k / 10), [fra(k, 10) + ', c’est ' + k + ' dixième' + sg(k) + '.', 'Ça s’écrit ' + nbFr(k / 10) + '.'], k + '/10-?', uneBarre(k, 10, EAU), 'Écris en nombre à virgule'); },
  r => { const k = r() < .7 ? ent(r, 1, 9) : ent(r, 11, 29); return vers(nbFr(k / 10), fra('?', 10), N(k), [nbFr(k / 10) + ', c’est ' + (k > 9 ? Math.floor(k / 10) + ' entier' + sg(Math.floor(k / 10)) + ' et ' + k % 10 : k) + ' dixième' + sg(k % 10 || 1) + '.', 'En dixièmes : ' + k + '.'], k + '/10-?/10', k < 10 ? uneBarre(k, 10, EAU) : ''); },
  r => { const d = prendre(r, [2, 5, 5, 5]), n = ent(r, 1, d - 1); return r() < .6 ? vers(fra(n, d), trou, N(n / d), enDec(n, d), n + '/' + d + '-?', uneBarre(n, d, FEU), 'Écris en nombre à virgule') : vers(nbFr(n / d), fra('?', d), N(n), [nbFr(n / d) + ', c’est ' + fra(n * 10 / d, 10) + '.', 'En bas, 10 ÷ ' + 10 / d + ' = ' + d + '. En haut, ' + n * 10 / d + ' ÷ ' + 10 / d + ' = ' + n + '.'], n / d + '-?/' + d); },
  r => { let k; do k = ent(r, 1, 99); while (k % 10 === 0); return r() < .5 ? vers(fra(k, 100), trou, N(k / 100), [fra(k, 100) + ', c’est ' + k + ' centième' + sg(k) + '.', k < 10 ? 'Il faut un 0 aux dixièmes : ' + nbFr(k / 100) + '.' : 'Ça s’écrit ' + nbFr(k / 100) + '.'], k + '/100-?', '', 'Écris en nombre à virgule') : vers(nbFr(k / 100), fra('?', 100), N(k), ['Il y a deux chiffres après la virgule : ce sont des centièmes.', nbFr(k / 100) + ', c’est ' + k + ' centième' + sg(k) + '.'], k + '/100-?/100'); },
  r => { const e = r() < .5 ? 0 : ent(r, 1, 5), n = ent(r, 1, 3), a = n === 2 ? [1, 2] : [n, 4], q = a[0] / a[1]; return vers(e ? e + ' et ' + fra(...a) : fra(...a), trou, N(e + q), [n === 2 ? 'Un demi, c’est 0,5.' : 'Un quart, c’est la moitié de 0,5 : 0,25.', ...(n === 3 ? ['Trois quarts : 3 × 0,25 = 0,75.'] : []), ...(e ? ['Avec ' + (e > 1 ? 'les ' + e + ' entiers' : 'l’entier') + ' : ' + nbFr(e + q) + '.'] : [])], e + '+' + a[0] + '/' + a[1] + '-?', uneBarre(...a, FEU), 'Écris en nombre à virgule'); },
  r => { const d = prendre(r, [2, 4, 5, 10]), n = ent(r, 1, d - 1), v = n / d; let w; do w = ct(v + prendre(r, [0, .05, -.05, .1, -.1, .2, -.2, .15])); while (w <= 0 || w >= 1.1); return Q(fra(n, d) + ' ' + trou + ' ' + nbFr(w), 'Quel signe va entre les deux?<br>' + fra(n, d) + ' ' + trou + ' ' + nbFr(w), COMP(v, w), ['On écrit la fraction en nombre à virgule : ' + fra(n, d) + ' = ' + nbFr(v) + '.', nbFr(v) + ' ' + signe(v, w) + ' ' + nbFr(w)], n + '/' + d + '-' + w, uneBarre(n, d, FEU)); },
  r => { const d = prendre(r, [2, 4, 5, 5, 20, 25, 50]), n = ent(r, 1, d - 1), k = n * 100 / d, m = 100 / d; return vers(nbFr(n / d), fra('?', d), N(n), [nbFr(n / d) + ', c’est ' + k + ' centièmes : ' + fra(k, 100) + '.', 'En bas, 100 ÷ ' + m + ' = ' + d + '. En haut, ' + k + ' ÷ ' + m + ' = ' + n + '.'], n / d + '-?/' + d); },
  r => { const d = prendre(r, [20, 25, 50]), n = ent(r, 1, d - 1); return vers(fra(n, d), trou, N(n / d), enDec(n, d), n + '/' + d + '-?', '', 'Écris en nombre à virgule'); },
  r => { const d = prendre(r, [2, 4, 4, 5, 5, 10]); let n; do n = ent(r, d + 1, 4 * d - 1); while (n % d === 0); const e = Math.floor(n / d), s = n - e * d; return vers(fra(n, d), trou, N(n / d), [e * d + ' parts font ' + e + ' entier' + sg(e) + '. Il reste ' + fra(s, d) + '.', fra(s, d) + ' = ' + nbFr(s / d), 'Ensemble : ' + nbFr(n / d) + '.'], n + '/' + d + '-?', '', 'Écris en nombre à virgule'); },
  r => { const d = prendre(r, [2, 4, 5]), n = ent(r, 1, d - 1), v = n / d, plus = r() < .6; let w; do w = ent(r, 1, 19) / (r() < .5 ? 10 : 20); while (w === v || (!plus && w >= v)); const x = ct(plus ? v + w : v - w), s = plus ? ' + ' : ' − '; return Q(fra(n, d) + s + nbFr(w), 'Calcule. Écris la réponse avec une virgule :<br>' + fra(n, d) + s + nbFr(w) + ' =', N(x), [fra(n, d) + ' = ' + nbFr(v), nbFr(v) + s + nbFr(w) + ' = ' + nbFr(x)], n + '/' + d + (plus ? '+' : '-') + w + '-?'); },
];

// ---------- 💧⭐ Marée : nombre à virgule ↔ pourcentage ----------
const enPc = (k, et, v) => vers(nbFr(k / 100), trou + ' %', N(k, '%'), et, k + '/100*100-?', v, 'Écris en pourcentage'), dePc = (k, et, v) => vers(pc(k), trou, N(k / 100), et, k + '/100-?', v, 'Écris en nombre à virgule');
const maree = [
  r => { const k = ent(r, 1, 9) * 10; return enPc(k, [nbFr(k / 100) + ', c’est ' + k / 10 + ' dixième' + sg(k / 10) + ', ou ' + k + ' centièmes.', k + ' sur 100, c’est ' + pc(k) + '.'], ciel(k)); },
  r => { const k = ent(r, 1, 9) * 10; return dePc(k, [pc(k) + ', c’est ' + k + ' sur 100.', k + ' centièmes, c’est ' + k / 10 + ' dixième' + sg(k / 10) + ' : ' + nbFr(k / 100) + '.'], ciel(k)); },
  r => { let k; do k = ent(r, 11, 99); while (k % 10 === 0); return enPc(k, [nbFr(k / 100) + ', c’est ' + k + ' centièmes.', k + ' sur 100, c’est ' + pc(k) + '.'], ciel(k)); },
  r => { let k; do k = ent(r, 11, 99); while (k % 10 === 0); return dePc(k, [pc(k) + ', c’est ' + k + ' sur 100.', k + ' centièmes, ça s’écrit ' + nbFr(k / 100) + '.'], ciel(k)); },
  r => { const k = r() < .6 ? ent(r, 1, 9) : ent(r, 1, 9) * 10; return r() < .5 ? enPc(k, [nbFr(k / 100) + ', c’est ' + k + ' centième' + sg(k) + (k > 9 ? ' (on peut ajouter un 0 : ' + f2v(k / 100) + ')' : '') + '.', 'Donc ' + pc(k) + '.'], ciel(k)) : dePc(k, [pc(k) + ', c’est ' + k + ' centième' + sg(k) + '.', (k < 10 ? 'Il faut un 0 aux dixièmes : ' : 'Ça s’écrit ') + nbFr(k / 100) + '.'], ciel(k)); },
  r => { const a = r() < .5 ? ent(r, 1, 9) * 10 : ent(r, 5, 95); let b; do b = a + prendre(r, [0, 1, -1, 5, -5, 10, -10, 20, -20, 4]); while (b < 1 || b > 99); return Q(nbFr(a / 100) + ' ' + trou + ' ' + pc(b), 'Quel signe va entre les deux?<br>' + nbFr(a / 100) + ' ' + trou + ' ' + pc(b), COMP(a, b), ['On écrit les deux en pourcentage : ' + nbFr(a / 100) + ' = ' + pc(a) + '.', pc(a) + ' ' + signe(a, b) + ' ' + pc(b)], a + '-' + b, ''); },
  r => { const k = 100 + (r() < .5 ? ent(r, 1, 15) * 10 : ent(r, 1, 30) * 5); return r() < .5 ? enPc(k, ['1 entier, c’est 100 %.', nbFr(k / 100) + ', c’est ' + k + ' centièmes : ' + pc(k) + '.'], '') : dePc(k, ['100 %, c’est 1 entier.', pc(k) + ', c’est ' + k + ' centièmes : ' + nbFr(k / 100) + '.'], ''); },
  r => { const p = ent(r, 1, 9) * 10, t = ent(r, 2, 12); return Q(pc(p) + ' de ' + t, 'Combien font ' + pc(p) + ' de ' + t + '?', N(p * t / 100), [pc(p) + ', c’est ' + nbFr(p / 100) + '.', nbFr(p / 100) + ' × ' + t + ' : ' + p / 10 + ' × ' + t + ' = ' + p * t / 10 + ' dixièmes, donc ' + nbFr(p * t / 100) + '.'], p + '*' + t + '/100-?', barrePc(10, p / 10, t)); },
  r => { const p = prendre(r, [10, 10, 50, 50, 20]); let t; do t = ent(r, 11, 98); while (t % 10 === 0 || (p === 20 && t % 5)); const x = p * t / 1000; return Q(pc(p) + ' de ' + nbFr(t / 10), 'Combien font ' + pc(p) + ' de ' + nbFr(t / 10) + '?', N(x), p === 50 ? ['50 %, c’est la moitié.', nbFr(t / 10) + ' ÷ 2 = ' + nbFr(x)] : ['10 %, c’est diviser par 10 : ' + nbFr(t / 10) + ' ÷ 10 = ' + nbFr(t / 100) + '.', ...(p === 20 ? ['20 %, c’est deux fois plus : ' + nbFr(x) + '.'] : [])], p + '*' + t / 10 + '/100-?', p === 50 ? barrePc(2, 1, nbFr(t / 10)) : barrePc(10, p / 10, nbFr(t / 10))); },
  r => { const plus = r() < .55; let a, b; do { a = ent(r, 2, 19) * 5; b = ent(r, 1, 18) * 5; } while (plus ? a + b > 100 : a - b < 5); const x = plus ? a + b : a - b, d = nbFr(a / 100); return Q(d + (plus ? ' et ' : ' moins ') + pc(b) + ' = ? %', plus ? 'Le matin, la marée remplit ' + d + ' du lagon. Le soir, elle en remplit encore ' + pc(b) + '. Quel pourcentage du lagon est rempli?' : 'La marée remplit ' + d + ' du lagon, puis ' + pc(b) + ' du lagon se vide. Quel pourcentage du lagon est encore rempli?', N(x, '%'), [d + ' du lagon, c’est ' + pc(a) + '.', a + (plus ? ' + ' : ' − ') + b + ' = ' + x + ' : ' + pc(x) + '.'], a + (plus ? '+' : '-') + b + '-?'); },
];

// ---------- ⭐🔥 Comète : pourcentage ↔ fraction ----------
const fEnPc = (n, d, v) => { const m = 100 / d; return vers(fra(n, d), trou + ' %', N(n * m, '%'), ['On veut 100 en bas : ' + d + ' × ' + m + ' = 100.', 'On fait pareil en haut : ' + n + ' × ' + m + ' = ' + n * m + '.', fra(n * m, 100) + ', c’est ' + pc(n * m) + '.'], n + '/' + d + '*100-?', v || '', 'Écris en pourcentage'); };
const pcEnF = (n, d, v) => { const p = n * 100 / d, m = 100 / d; return vers(pc(p), fra('?', d), N(n), [pc(p) + ', c’est ' + fra(p, 100) + '.', 'En bas, 100 ÷ ' + m + ' = ' + d + '. En haut, ' + p + ' ÷ ' + m + ' = ' + n + '.'], p + '/100-?/' + d, v || ''); };
const comete = [
  r => { const k = r() < .5 ? ent(r, 1, 9) * 10 : ent(r, 11, 99); return r() < .5 ? vers(fra(k, 100), trou + ' %', N(k, '%'), ['« Pour cent » veut dire « sur 100 ».', k + ' sur 100, c’est ' + pc(k) + '.'], k + '-?', ciel(k), 'Écris en pourcentage') : vers(pc(k), fra('?', 100), N(k), ['« Pour cent » veut dire « sur 100 ».', pc(k) + ', c’est ' + fra(k, 100) + '.'], k + '/100-?/100', ciel(k)); },
  r => { const [p, d] = prendre(r, [[50, 2], [25, 4], [10, 10], [20, 5], [5, 20]]); return r() < .5 ? vers(pc(p), fra(1, '?'), N(d), ['Combien de fois ' + p + ' dans 100?', '100 ÷ ' + p + ' = ' + d + ' : c’est une part sur ' + d + '.'], p + '/100-1/?', d < 20 ? barrePc(d, 1, '') : '') : vers(fra(1, d), trou + ' %', N(p, '%'), ['On partage 100 % en ' + d + ' parts égales.', '100 ÷ ' + d + ' = ' + p], '100/' + d + '-?', d < 20 ? uneBarre(1, d, FEU) : '', 'Écris en pourcentage'); },
  r => fEnPc(ent(r, 1, 9), 10),
  r => { const d = prendre(r, [2, 4, 4, 5, 5, 5]), n = ent(r, 1, r() < .85 ? d - 1 : d); return fEnPc(n, d, uneBarre(n, d, FEU)); },
  r => { const d = prendre(r, [10, 5, 5, 4, 2]); return pcEnF(ent(r, 1, d - 1), d); },
  r => { const d = prendre(r, [2, 4, 5, 10]), n = ent(r, 1, d - 1), v = n * 100 / d; let p; do p = v + prendre(r, [0, 5, -5, 10, -10, 15, -15, 20]); while (p < 5 || p > 99); return Q(fra(n, d) + ' ' + trou + ' ' + pc(p), 'Quel signe va entre les deux?<br>' + fra(n, d) + ' ' + trou + ' ' + pc(p), COMP(v, p), ['On écrit la fraction en pourcentage : ' + fra(n, d) + ' = ' + pc(v) + '.', pc(v) + ' ' + signe(v, p) + ' ' + pc(p)], n + '/' + d + '*100-' + p, uneBarre(n, d, FEU)); },
  r => { const d = prendre(r, [20, 25, 50]); return fEnPc(ent(r, 1, d - 1), d); },
  r => { const d = prendre(r, [20, 25, 50]); return pcEnF(ent(r, 1, d - 1), d); },
  r => { let d, n; do { d = prendre(r, [8, 12, 15, 16, 30, 40, 60]); n = ent(r, 2, d - 2); } while (n * 100 % d || pgcd(n, d) === 1); const [a, b] = simple(n, d), g = pgcd(n, d), p = n * 100 / d; return Q(n + ' sur ' + d + ' = ? %', n + ' comètes sur ' + d + ' sont passées. Quel pourcentage est-ce?', N(p, '%'), ['On simplifie : on divise le haut et le bas par ' + g + '.', fra(n, d) + ' = ' + fra(a, b), fra(a, b) + ' = ' + fra(p, 100) + ', donc ' + pc(p) + '.'], n + '/' + d + '*100-?'); },
  r => { if (r() < .5) { const d = prendre(r, [2, 4, 5, 10]); let n; do n = ent(r, d + 1, 3 * d - 1); while (n % d === 0); const p = n * 100 / d, e = Math.floor(n / d), s = n - e * d; return vers(fra(n, d), trou + ' %', N(p, '%'), [fra(n, d) + ', c’est ' + e + ' entier' + sg(e) + ' (' + pc(100 * e) + ') et ' + fra(s, d) + '.', fra(s, d) + ' = ' + pc(s * 100 / d), 100 * e + ' + ' + s * 100 / d + ' = ' + p], n + '/' + d + '*100-?', '', 'Écris en pourcentage'); }
    const d = prendre(r, [2, 4, 5, 10]), n = ent(r, 1, d - 1), v = n * 100 / d, plus = r() < .55; let p; do p = ent(r, 1, 18) * 5; while (plus ? v + p > 100 : p >= v); const x = plus ? v + p : v - p; return Q(fra(n, d) + (plus ? ' et ' : ' moins ') + pc(p) + ' = ? %', plus ? 'Une comète allume ' + fra(n, d) + ' du ciel. Une autre en allume encore ' + pc(p) + '. Quel pourcentage du ciel est allumé?' : fra(n, d) + ' du ciel est allumé, puis ' + pc(p) + ' du ciel s’éteint. Quel pourcentage du ciel est encore allumé?', N(x, '%'), [fra(n, d) + ' = ' + pc(v), v + (plus ? ' + ' : ' − ') + p + ' = ' + x + ' : ' + pc(x) + '.'], n + '/' + d + '*100' + (plus ? '+' : '-') + p + '-?'); },
];

// ---------- 🌿❄️ Perce-neige : nombre manquant sous zéro ----------
const TN = (t, rep, et, eq, l) => corrige(Q(t, 'Quel nombre se cache sous la neige?<br>' + t, N(rep), et, eq, ''), l || ''), saut2 = (a, b) => Math.min(a, b) >= -10 && Math.max(a, b) <= 10 ? droite(-10, 10, CINQ, { saut: [a, b], points: [a] }) : '';
const perceneige = [
  r => { const a = ent(r, 1, 15); return r() < .5 ? TN(trou + ' + ' + a + ' = 0', -a, ['Un nombre et son opposé donnent 0.', 'L’opposé de ' + a + ', c’est ' + nbFr(-a) + '.'], '?+' + a, saut2(-a, 0)) : TN('−' + a + ' + ' + trou + ' = 0', a, ['Un nombre et son opposé donnent 0.', 'L’opposé de ' + nbFr(-a) + ', c’est ' + a + '.'], '-' + a + '+?', saut2(-a, 0)); },
  r => { const a = ent(r, 1, 8), b = ent(r, 1, 9); return TN(a + ' − ' + trou + ' = −' + b, a + b, ['De ' + a + ' à 0, on recule de ' + a + '.', 'De 0 à ' + nbFr(-b) + ', on recule de ' + b + '.', a + ' + ' + b + ' = ' + (a + b)], a + '-?-(-' + b + ')', saut2(a, -b)); },
  r => { const a = ent(r, 4, 15), b = ent(r, 1, a - 1); return TN(trou + ' + ' + a + ' = ' + b, b - a, ['On fait le contraire : ' + b + ' − ' + a + '.', 'On recule de ' + b + ' pour arriver à 0, puis encore de ' + (a - b) + ' : ' + nbFr(b - a) + '.'], '?+' + a + '-' + b, saut2(b - a, b)); },
  r => { const a = ent(r, 2, 12); let b; do b = ent(r, -a + 1, 9); while (!b); return TN('−' + a + ' + ' + trou + ' = ' + nbFr(b), a + b, b > 0 ? ['De ' + nbFr(-a) + ' à 0, il y a ' + a + '. De 0 à ' + b + ', il y a ' + b + '.', a + ' + ' + b + ' = ' + (a + b)] : ['On compte les pas de ' + nbFr(-a) + ' à ' + nbFr(b) + '.', a + ' − ' + -b + ' = ' + (a + b)], '-' + a + '+?-' + par(b), saut2(-a, b)); },
  r => { let a, b; do { a = ent(r, 1, 14); b = ent(r, 1, 14); } while (a === b); return TN(trou + ' − ' + a + ' = −' + b, a - b, ['On fait le contraire : −' + b + ' + ' + a + '.', 'La réponse est ' + nbFr(a - b) + '.'], '?-' + a + '-(-' + b + ')', saut2(a - b, -b)); },
  r => { const a = ent(r, 1, 9), b = ent(r, 1, 12); return TN(a + ' + ' + trou + ' = −' + b, -a - b, ['On doit reculer : le nombre caché est négatif.', 'De ' + a + ' à ' + nbFr(-b) + ', il y a ' + a + ' + ' + b + ' = ' + (a + b) + ' pas.', 'La réponse est ' + nbFr(-a - b) + '.'], a + '+?-(-' + b + ')', saut2(a, -b)); },
  r => { const a = ent(r, 2, 12); let b; do b = ent(r, -10, 9); while (!b || a + b === 0); return TN(trou + ' + (−' + a + ') = ' + nbFr(b), a + b, ['Ajouter −' + a + ', c’est comme enlever ' + a + '.', 'On fait le contraire : ' + nbFr(b) + ' + ' + a + ' = ' + nbFr(a + b) + '.'], '?+(-' + a + ')-' + par(b), saut2(a + b, b)); },
  r => { const a = ent(r, 1, 9), x = ent(r, 2, 12); return TN(a + ' − ' + trou + ' = ' + (a + x), -x, ['On a enlevé un nombre, et c’est devenu plus grand : le nombre caché est négatif.', 'Enlever −' + x + ', c’est comme ajouter ' + x + ' : ' + a + ' + ' + x + ' = ' + (a + x) + '.'], a + '-?-' + (a + x), saut2(a, a + x)); },
  r => { const k = ent(r, 2, 9), m = ent(r, 2, 9); return r() < .5 ? TN(k + ' × ' + trou + ' = −' + k * m, -m, [k + ' × ' + m + ' = ' + k * m, 'Le résultat est sous 0, donc le nombre caché aussi : ' + nbFr(-m) + '.'], k + '*?-(-' + k * m + ')') : TN(trou + ' × (−' + m + ') = −' + k * m, k, ['Combien de fois ' + m + ' dans ' + k * m + '? ' + k + ' fois.', k + ' fois −' + m + ' = −' + k * m], '?*(-' + m + ')-(-' + k * m + ')'); },
  r => { const k = ent(r, 2, 6), m = ent(r, 2, 8); let b; do b = ent(r, 1, 20); while (b === k * m); const c = b - k * m; return TN(k + ' × ' + trou + ' + ' + b + ' = ' + nbFr(c), -m, ['On défait la dernière étape : ' + nbFr(c) + ' − ' + b + ' = ' + nbFr(-k * m) + '.', nbFr(-k * m) + ' ÷ ' + k + ' = ' + nbFr(-m)], k + '*?+' + b + '-' + par(c)); },
];

export const CALCULS = { feu, eau, plante, glace, etoile, vapeur, maree, comete, perceneige };
export const NOTIONS = {
  feu: ['Lire une fraction', 'Moitié, tiers, quart', 'Comparer des fractions', 'Une part d’un nombre', 'Fractions égales', 'Additionner, même bas', 'Fraction d’un nombre', 'Entiers et fractions', 'Bas différents, faciles', 'Grand défi des fractions'],
  eau: ['Lire les dixièmes', 'Additionner des dixièmes', 'Comparer des dixièmes', 'Additions à virgule', 'Additions avec retenue', 'Soustractions à virgule', 'Dixièmes ou centièmes?', 'Fois 10, divisé par 10', 'Virgule et multiplication', 'La monnaie et les centièmes'],
  plante: ['Jusqu’à 10', 'Jusqu’à 20', 'Avec une soustraction', 'Avec de grands nombres', 'Avec une multiplication', 'Avec une division', 'Deux étapes', 'Deux côtés égaux', 'L’équilibre difficile', 'Avec des parenthèses'],
  glace: ['Lire un thermomètre', 'La droite des nombres', 'Comparer sous zéro', 'Plus chaud, plus froid', 'L’écart entre deux nombres', 'Descendre sous zéro', 'Remonter vers zéro', 'Encore plus bas', 'Avec de grands nombres', 'Grand défi du froid'],
  vapeur: ['Des dixièmes à la virgule', 'De la virgule aux dixièmes', 'Demis et cinquièmes', 'Les centièmes', 'Les quarts', 'Fraction ou virgule?', 'Retrouver la fraction', 'Vingtièmes et compagnie', 'Plus grand que 1', 'Fraction et virgule ensemble'],
  maree: ['Dixièmes en pourcentage', 'Pourcentage en dixièmes', 'Centièmes en pourcentage', 'Pourcentage en centièmes', 'Attention au zéro!', 'Virgule ou pourcentage?', 'Plus que 100 %', 'Pourcentage d’un nombre', 'Pourcentage d’un nombre à virgule', 'Virgule et pourcentage ensemble'],
  comete: ['Sur 100', 'Une seule part', 'Dixièmes en pourcentage', 'Quarts et cinquièmes', 'Retrouver la fraction', 'Fraction ou pourcentage?', 'Vingtièmes et compagnie', 'Du pourcentage à la fraction', 'Simplifier d’abord', 'Fraction et pourcentage ensemble'],
  perceneige: ['Les opposés', 'Passer sous zéro', 'Le premier nombre', 'Remonter de sous zéro', 'Enlever un nombre', 'Un nombre négatif caché', 'Ajouter un négatif', 'Enlever un négatif', 'Fois un négatif', 'Deux étapes sous zéro'],
  etoile: ['Lire un pourcentage', 'Jusqu’à 100 %', 'La moitié : 50 %', 'Un dixième : 10 %', 'Les quarts : 25 %, 75 %', 'Fractions et pourcentages', '20 %, 30 %, 40 %…', 'Virgule et pourcentages', 'Les rabais', 'Grand défi des étoiles'],
};
export function question(famille, palier, rnd = Math.random) {
  const q = CALCULS[famille][Math.max(1, Math.min(10, palier)) - 1](rnd); q.famille = famille; q.palier = palier; q.neg = famille === 'glace' || famille === 'perceneige'; return q; // neg : la touche « − » remplace la virgule
}
// La réponse tapée est-elle bonne? v : [nombre] | [haut, bas] | indice du choix. Une fraction égale est acceptée (2/4 pour 1/2).
export function juste(q, v) {
  const R = q.rep;
  if (R.type === 'choix') return v === R.bonne;
  if (R.type === 'fraction') return v[1] > 0 && Math.abs(v[0] * R.den - v[1] * R.num) < 1e-9;
  return Math.abs(v[0] - R.bonne) < 1e-6;
}
export const texteReponse = q => q.rep.type === 'choix' ? q.rep.options[q.rep.bonne] : q.rep.type === 'fraction' ? fra(q.rep.num, q.rep.den) : (q.rep.unite === '$' ? q.rep.bonne.toFixed(2).replace('.', ',') : nbFr(q.rep.bonne)) + (q.rep.unite ? ' ' + q.rep.unite : '');
