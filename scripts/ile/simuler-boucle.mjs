// Durée et équilibre de la boucle, avec les vraies règles du jeu : node scripts/ile/simuler-boucle.mjs [parties]. VIL=0 à 5 : niveau moyen des bâtiments du village.
import { FAMILLES, ESPECES, SORTES, forte, ouvert } from '../../combat-3d/ile/creatures.js';
import * as P from '../../combat-3d/ile/progres.js';
import * as X from '../../combat-3d/ile/expedition.js';
const F = Object.keys(FAMILLES), V = +(process.env.VIL || 0), village = Object.fromEntries(['taverne', 'ecole', 'marche', 'jardin', 'forge', 'tour'].map(b => [b, V])), al = l => l[Math.floor(Math.random() * l.length)], med = l => l.slice().sort((a, b) => a - b)[l.length >> 1];
const bonne = q => q.rep.type === 'choix' ? q.rep.bonne : q.rep.type === 'fraction' ? [q.rep.num, q.rep.den] : [q.rep.bonne], fausse = q => q.rep.type === 'choix' ? (q.rep.bonne + 1) % q.rep.options.length : q.rep.type === 'fraction' ? [98, 99] : [q.rep.bonne + 1];
function partie(p) {
  const C = P.COLLECTION_NEUVE(), log = {}; P.rejoindre(C, al(['braisille', 'bullou', 'pousselin']), 3); let exp = 0, q = 0, replis = 0, achats = 0, dernier = 0, trou = 0, finale = 0, attente = 0; const PR = ['courage', 'efficace', 'elan', 'perles', 'bouclier', 'serie', 'essences', 'releve', 'scintillante'];
  const tout = () => finale && P.TALENTS.every(t => C.talents[t.id] === 3) && Object.keys(P.EQUIPEMENT).every(k => C.equipement[k] === 5) && Object.keys(P.JOUETS).every(k => C.jouets[k] === 3) && P.amis(C).length === Object.keys(ESPECES).length && P.amis(C).every(id => C.creatures[id].niveau >= 50 && (C.creatures[id].eveil || !ESPECES[id].eveil));
  while (exp < 400 && !tout()) {
    const L = F.filter(f => ouvert(C, f)), pret = P.navirePret(C); if (P.reparerNavire(C)) { log['cercle' + C.cercle] = [exp, q, C.niveau]; continue; } if (pret) attente++;
    if (!finale && C.cercle === 3 && P.lieuxFinis(C).length >= 4) { finale = exp; log.finale = [exp, q, C.niveau, med(P.amis(C).map(id => C.creatures[id].niveau)), P.amis(C).length]; }
    const but = L.filter(f => C.sentier[f] <= P.CERCLES[C.cercle].max); let f, n; if (!but.length || Math.random() < .3) { f = al(L); n = Math.max(1, P.niveauOuvert(C, f) - (Math.random() < .5 ? 1 : 0)); } else { const m = Math.min(...but.map(f => C.sentier[f])); f = al(but.filter(f => C.sentier[f] <= m + 1)); n = C.sentier[f]; }
    const val = id => (forte(ESPECES[id].famille, f) ? 1.6 : 1) * (1 + C.creatures[id].niveau / 12) * (C.creatures[id].eveil ? 1.2 : 1) * SORTES[ESPECES[id].sorte].force; C.equipe = P.amis(C).sort((a, b) => finale ? C.creatures[a].niveau - C.creatures[b].niveau : val(b) - val(a)).slice(0, 3);
    if (P.placesJouet(C)) ['cheval', 'coussin', 'ballon', 'bol', 'brosse'].filter(j => C.jouets[j]).forEach((j, i) => { const id = C.equipe[i % C.equipe.length]; if (P.porteur(C, j) !== id) P.donnerJouet(C, id, j); });
    const boss = P.finalePrete(C) && !C.finale && !(log.essais > 0 && Math.random() < .5); if (boss) log.essais = (log.essais || 0) + 1;
    const x = boss ? X.creerFinale(C, { village }) : X.creerExpedition(C, f, n, { village }); exp++; let nq = 0;
    while (!x.fini) {
      const e = X.etapeDe(x); if (e.type === 'enigme') { let s = 0; for (let k = 0; k < 3; k++) { q++; if (Math.random() < 1 - (1 - p) ** 1.6) s++; } X.conclureEnigme(C, x, s, { village }); continue; }
      if (e.type === 'camp') { q++; X.conclureCamp(C, x, Math.random() < p, { village }); continue; }
      if (e.choix.length > 1) x.chemin = Math.random() < .5 ? 0 : 1; const E = X.rencontreDe(C, x, { village }); let g = 0; if (x.etapes[x.etape].choix.some(c => SORTES[(ESPECES[c.espece] || {}).sorte] === SORTES.rare)) log.rares = (log.rares || 0) + 1;
      while (!E.fini && g++ < 300) { const d = E.equipe.map((_, i) => E.force(i)), i = Math.random() < .6 ? d.indexOf(Math.max(...d)) : Math.floor(Math.random() * d.length), Q = E.equipe[i].q; q++; nq++; E.repondre(i, Math.random() < p ? bonne(Q) : fausse(Q)); } (boss ? X.conclureFinale : X.conclureRencontre)(C, x, E, { village });
    }
    if (boss && C.finale) { log.boss = [exp, nq, log.essais]; }
    if (x.fini === 'repli') replis++; C.expedition = null; for (const id of P.amis(C)) if (P.eveiller(C, id)) { const s = ESPECES[id].sorte; log[s + '1'] ||= [exp]; log.eveils = (log.eveils || 0) + 1; } log.n1 ||= [exp, x.gains.perles, x.fini === "reussie" ? 1 : 0]; if (C.niveau >= 30) log.d30 ||= [exp]; if (P.amis(C).length === Object.keys(ESPECES).length) log.amis15 ||= [exp];
    while (P.pointsLibres(C) > 0 && PR.some(t => P.prendreTalent(C, t))); let a = 0;
    if (!P.navirePret(C)) for (;;) { const l = [...Object.keys(P.EQUIPEMENT).map(k => ['equipement', k]), ...(P.placesJouet(C) ? Object.keys(P.JOUETS).map(k => ['jouets', k]) : [])].map(([s, k]) => [P.prixSuivant(C, s, k), s, k]).filter(x => x[0]).sort((a, b) => a[0] - b[0])[0]; if (!l || !P.acheter(C, l[1], l[2])) break; a++; }
    if (a) { achats += a; if (exp - dernier > trou && C.cercle) trou = Math.max(trou, exp - dernier); dernier = exp; }
  }
  return { exp, q, replis, achats, trou, attente, log, C };
}
const N = +(process.argv[2] || 60);
for (const p of (process.env.ADR || ".7,.85,.95").split(",").map(Number)) { const R = Array.from({ length: N }, () => partie(p)), m = f => Math.round(med(R.map(f)));
  console.log('\n' + p * 100 + ' % de bonnes réponses'); for (const k of ['cercle2', 'cercle3', 'finale']) console.log(' ', k.padEnd(8), 'expéditions', m(r => (r.log[k] || [999])[0]), '| problèmes', m(r => (r.log[k] || [0, 9999])[1]), '| dompteur niv.', m(r => (r.log[k] || [0, 0, 0])[2]), k === 'finale' ? '| créatures niv. ' + m(r => (r.log[k] || [0, 0, 0, 0])[3]) + ' | amis ' + m(r => (r.log[k] || [0, 0, 0, 0, 0])[4]) : '');
  console.log('  éveils : petit', m(r => (r.log.petit1 || [999])[0]), '| compagnon', m(r => (r.log.compagnon1 || [999])[0]), '| gardien', m(r => (r.log.gardien1 || [999])[0]), '| en tout', m(r => r.log.eveils || 0), '| essences qui restent', m(r => Object.values(r.C.essences).reduce((a, b) => a + b, 0)), '| finale : expédition', m(r => (r.log.boss || [999])[0]), 'problèmes', m(r => (r.log.boss || [0, 999])[1]), 'essais', m(r => (r.log.boss || [0, 0, 99])[2]));
  console.log('  tous amis', m(r => (r.log.amis15 || [999])[0]), '| dompteur 30', m(r => (r.log.d30 || [999])[0]), '| tout fini', m(r => r.exp), '| problèmes', m(r => r.q), '(' + (m(r => 10 * r.q / r.exp) / 10) + ' par expédition) | replis', m(r => r.replis), '| achats', m(r => r.achats), '| plus long sans achat', m(r => r.trou), '| attente du navire', m(r => r.attente), '| 1re expédition réussie', Math.round(100 * R.filter(r => r.log.n1[2]).length / R.length) + ' %', '| perles à la fin', m(r => r.C.perles)); }
