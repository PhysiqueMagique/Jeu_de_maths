// Calculs de l'île des dompteurs : une notion par famille, 10 paliers de difficulté.
// Fichier « pur » (aucun affichage) : il se teste avec Node (scripts/tester-ile.mjs).
//   question(famille, palier, rnd) → { texte, court, visuel, rep, etapes, eq }
//   rep : { type: 'nombre', bonne, unite } | { type: 'fraction', num, den } | { type: 'choix', options, bonne }
//   court : le calcul en petit, sur la carte de la créature; eq : le même calcul en JavaScript (« ? » = la réponse), pour les tests.
const ent = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const prendre = (r, l) => l[Math.floor(r() * l.length)];
export const nbFr = x => String(+(+x).toFixed(3)).replace('.', ',');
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

export const CALCULS = { feu, eau, plante };
export const NOTIONS = {
  feu: ['Lire une fraction', 'Moitié, tiers, quart', 'Comparer des fractions', 'Une part d’un nombre', 'Fractions égales', 'Additionner, même bas', 'Fraction d’un nombre', 'Entiers et fractions', 'Bas différents, faciles', 'Grand défi des fractions'],
  eau: ['Lire les dixièmes', 'Additionner des dixièmes', 'Comparer des dixièmes', 'Additions à virgule', 'Additions avec retenue', 'Soustractions à virgule', 'Dixièmes ou centièmes?', 'Fois 10, divisé par 10', 'Virgule et multiplication', 'La monnaie et les centièmes'],
  plante: ['Jusqu’à 10', 'Jusqu’à 20', 'Avec une soustraction', 'Avec de grands nombres', 'Avec une multiplication', 'Avec une division', 'Deux étapes', 'Deux côtés égaux', 'L’équilibre difficile', 'Avec des parenthèses'],
};
export function question(famille, palier, rnd = Math.random) {
  const q = CALCULS[famille][Math.max(1, Math.min(10, palier)) - 1](rnd); q.famille = famille; q.palier = palier; return q;
}
// La réponse tapée est-elle bonne? v : [nombre] | [haut, bas] | indice du choix. Une fraction égale est acceptée (2/4 pour 1/2).
export function juste(q, v) {
  const R = q.rep;
  if (R.type === 'choix') return v === R.bonne;
  if (R.type === 'fraction') return v[1] > 0 && Math.abs(v[0] * R.den - v[1] * R.num) < 1e-9;
  return Math.abs(v[0] - R.bonne) < 1e-6;
}
export const texteReponse = q => q.rep.type === 'choix' ? q.rep.options[q.rep.bonne] : q.rep.type === 'fraction' ? fra(q.rep.num, q.rep.den) : (q.rep.unite === '$' ? q.rep.bonne.toFixed(2).replace('.', ',') : nbFr(q.rep.bonne)) + (q.rep.unite ? ' ' + q.rep.unite : '');
