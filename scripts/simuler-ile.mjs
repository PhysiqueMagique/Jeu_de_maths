// Équilibre des rencontres : des élèves simulés qui réussissent 50 à 100 % des calculs (node scripts/simuler-ile.mjs)
import { creerRencontre, forceDe } from '../combat-3d/ile/rencontre.js';
import { ESPECES, FAMILLES } from '../combat-3d/ile/creatures.js';
const rep = (q, bon) => q.rep.type === 'choix' ? (bon ? q.rep.bonne : (q.rep.bonne + 1) % 3) : q.rep.type === 'fraction' ? [q.rep.num + (bon ? 0 : 1), q.rep.den] : [q.rep.bonne + (bon ? 0 : 1)];
function partie(eq, s, adresse, malin) {
  const E = creerRencontre(eq, s); let k = 0;
  while (!E.fini && k++ < 80) { let i = Math.floor(Math.random() * eq.length); if (malin) i = eq.map((_, j) => E.force(j)).reduce((m, f, j, l) => f > l[m] ? j : m, 0); E.repondre(i, rep(E.equipe[i].q, Math.random() < adresse)); }
  return [E.fini === 'libre', E.bonnes + E.erreurs];
}
const cas = [
  ['départ : 1 petit niv. 1 contre petit niv. 1', [['braisille', 1]], ['braisille', 1]],
  ['1 petit niv. 2 contre compagnon niv. 1', [['braisille', 2]], ['flaminou', 1]],
  ['3 petits niv. 2 contre compagnon niv. 2', [['braisille', 2], ['bullou', 2], ['pousselin', 2]], ['flaminou', 2]],
  ['3 niv. 3 contre gardien niv. 3', [['flaminou', 3], ['bullou', 3], ['pousselin', 3]], ['brasier', 3]],
  ['3 niv. 6 contre gardien niv. 6', [['flaminou', 6], ['loutronde', 6], ['pousselin', 6]], ['bosquison', 6]],
  ['3 niv. 10 contre gardien niv. 10', [['brasier', 10], ['loutronde', 10], ['ecurfeuille', 10]], ['tortulagon', 10]],
  ['3 niv. 6, calculs faciles (palier 2), gardien niv. 6', [['flaminou', 6, 2], ['loutronde', 6, 2], ['pousselin', 6, 2]], ['bosquison', 6]],
];
console.log('réussite (% de rencontres gagnées) et nombre de calculs'.padEnd(58), ...[50, 60, 70, 80, 90, 100].map(a => (a + ' %').padStart(10)));
for (const [nom, eq, [e, n]] of cas) for (const malin of [false, true]) {
  const E = eq.map(([espece, niveau, palier]) => ({ espece, niveau, palier: palier || niveau }));
  console.log(((malin ? '   … en choisissant bien' : nom)).padEnd(58), ...[.5, .6, .7, .8, .9, 1].map(a => { let g = 0, t = 0; for (let i = 0; i < 3000; i++) { const [ok, c] = partie(E, { espece: e, niveau: n }, a, malin); g += ok; t += c; } return (Math.round(g / 30) + ' (' + (t / 3000).toFixed(1) + ')').padStart(10); }));
  if (eq.length === 1) break;
}
