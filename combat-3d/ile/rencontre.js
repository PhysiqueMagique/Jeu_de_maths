// Règles d'une rencontre d'apprivoisement (aucun affichage : se teste avec Node, scripts/simuler-ile.mjs).
// Une créature sauvage est prise dans la brume du chaos. Chaque bonne réponse dissipe la brume; quand il n'en reste plus, elle est libre.
// Tour par tour, sans chrono : on choisit une de nos créatures, on fait SON calcul, puis la brume riposte sur le courage de l'équipe.
import { FAMILLES, ESPECES, SORTES, ouvert } from './creatures.js';
import { question, juste } from './calculs.js';
export const NIVEAU_MAX = 10;
export const REGLES = {
  forceBase: 12, forceParNiveau: .14, forceParPalier: .12,   // dégâts à la brume : 12 × sorte × niveau × palier du calcul
  faiblesse: 2,                                              // famille forte contre l'autre : double
  elan: .25, elanMax: 3,                                     // une créature qui attend prend de l'élan : +25 % par tour, jusqu'à +75 %
  serie: .1, serieMax: 5,                                    // bonnes réponses de suite : +10 % chacune
  brumeBase: 62, brumeParNiveau: .17,
  courageBase: 64, courageParNiveau: 5,
  coupBase: 15, coupParNiveau: .1, coupBon: .3,              // une bonne réponse protège l'équipe : la riposte ne fait que 30 %
};
const forte = (a, b) => FAMILLES[a].bat.includes(b);         // la famille a est forte contre b
export const xpPour = n => Math.round(30 * n ** 1.45);       // XP pour passer du niveau n au suivant
export function forceDe(c, contre, elan = 0, serie = 0) {
  const e = ESPECES[c.espece], R = REGLES;
  return R.forceBase * SORTES[e.sorte].force * (1 + R.forceParNiveau * (c.niveau - 1)) * (1 + R.forceParPalier * (c.palier - 1)) *
    (contre && forte(e.famille, contre) ? R.faiblesse : 1) * (1 + R.elan * Math.min(R.elanMax, elan)) * (1 + R.serie * Math.min(R.serieMax, serie));
}
export function creerRencontre(equipe, sauvage, rnd = Math.random) {
  const R = REGLES, S = ESPECES[sauvage.espece], n = sauvage.niveau;
  const bMax = Math.round(R.brumeBase * SORTES[S.sorte].brume * (1 + R.brumeParNiveau * (n - 1)) * (1 + .12 * (Math.min(n, 10) - 1) * .5));
  const cMax = Math.round(R.courageBase + R.courageParNiveau * equipe.reduce((s, c) => s + c.niveau, 0));
  const E = {
    equipe: equipe.map(c => ({ ...c, elan: 0, q: null, xp: 0 })), sauvage: { ...sauvage, famille: S.famille, sorte: S.sorte },
    brume: bMax, brumeMax: bMax, courage: cMax, courageMax: cMax, tour: 1, serie: 0, bonnes: 0, erreurs: 0, choisi: -1, fini: null, intention: 'souffle',
  };
  const nouvelleQ = c => { let q, k = 0; const avant = c.q && c.q.eq; do q = question(ESPECES[c.espece].famille, c.palier, rnd); while (q.eq === avant && k++ < 8); c.q = q; };
  E.equipe.forEach(nouvelleQ);
  // L'intention est annoncée : « souffle » (normal), « charge » (rien ce tour-ci, mais le prochain fait mal), « rafale » (fort), « repos »
  let souffles = 1; // jamais plus de deux souffles ordinaires de suite : la brume reste surprenante
  const prochaine = () => { if (E.intention === 'charge') return 'rafale'; const a = rnd() * (souffles >= 2 ? .4 : 1) + (souffles >= 2 ? .6 : 0), i = a < .6 ? 'souffle' : a < .8 ? 'charge' : 'repos'; souffles = i === 'souffle' ? souffles + 1 : 0; return i; };
  E.multiplicateur = i => { const c = E.equipe[i]; return { faible: forte(ESPECES[c.espece].famille, S.famille), elan: Math.min(R.elanMax, c.elan) }; };
  E.force = i => Math.round(forceDe(E.equipe[i], S.famille, E.equipe[i].elan, E.serie));
  // Donne la réponse au calcul de la créature i. Retourne ce qui s'est passé, dans l'ordre, pour l'affichage.
  E.repondre = (i, v) => {
    if (E.fini) return null;
    const c = E.equipe[i], q = c.q, bon = juste(q, v), r = { i, bon, q, degats: 0, riposte: null };
    if (bon) {
      r.degats = Math.min(E.brume, E.force(i)); r.faible = E.multiplicateur(i).faible; r.elan = E.multiplicateur(i).elan;
      E.brume -= r.degats; E.serie++; E.bonnes++; c.xp += 4 + 2 * c.palier;
    } else { E.serie = 0; E.erreurs++; c.xp += 1; }           // une erreur donne quand même un peu d'expérience
    E.equipe.forEach((x, k) => x.elan = k === i ? 0 : Math.min(R.elanMax, x.elan + 1));
    if (E.brume <= 0) { E.fini = 'libre'; r.fini = 'libre'; return r; }
    const m = { souffle: 1, charge: 0, rafale: 1.9, repos: 0 }[E.intention];
    const coup = Math.round(R.coupBase * SORTES[S.sorte].coup * (1 + R.coupParNiveau * (n - 1)) * m * (bon ? R.coupBon : 1));
    r.riposte = { type: E.intention, coup }; E.courage = Math.max(0, E.courage - coup);
    if (E.courage <= 0) { E.fini = 'fuite'; r.fini = 'fuite'; return r; }
    E.intention = prochaine(); E.tour++; nouvelleQ(c); r.intention = E.intention; return r;
  };
  return E;
}
// ---------- la collection d'un joueur : { creatures: { id: { niveau, xp, palier, amitie, libre } }, equipe: [ids] } ----------
export const COLLECTION_NEUVE = () => ({ creatures: {}, equipe: [], sentier: Object.fromEntries(Object.keys(FAMILLES).map(f => [f, 1])), rencontres: 0 });
export function rejoindre(col, id, niveau = 1) {
  const c = col.creatures[id] = col.creatures[id] || { niveau: 1, xp: 0, palier: 1, amitie: 0 };
  c.niveau = Math.max(c.niveau, Math.max(1, Math.min(NIVEAU_MAX, niveau))); c.palier = Math.min(c.palier, c.niveau); c.libre = true;
  if (col.equipe.length < 3 && !col.equipe.includes(id)) col.equipe.push(id);
  return c;
}
export function gagnerXp(c, xp) { // retourne le nombre de niveaux gagnés; le nouveau palier de calcul s'ouvre, mais c'est le joueur qui le choisit
  let n = 0; c.xp += xp; while (c.niveau < NIVEAU_MAX && c.xp >= xpPour(c.niveau)) { c.xp -= xpPour(c.niveau); c.niveau++; n++; }
  if (c.niveau >= NIVEAU_MAX) c.xp = 0; return n;
}
export const membres = col => col.equipe.filter(id => col.creatures[id] && col.creatures[id].libre).map(id => ({ espece: id, niveau: col.creatures[id].niveau, palier: col.creatures[id].palier }));
// Fin d'une rencontre : expérience pour l'équipe, amitié pour la créature. Retourne le bilan pour l'écran de fin.
export function conclure(col, E) {
  const b = { niveaux: {}, xp: 0, rejoint: false, lieux: [], amitie: 0, but: SORTES[E.sauvage.sorte].amitie, deja: false }, libre = E.fini === 'libre';
  const partage = libre ? Math.round((8 + 5 * E.sauvage.niveau) * SORTES[E.sauvage.sorte].brume) : 0;
  for (const c of E.equipe) { const g = c.xp + partage, n = gagnerXp(col.creatures[c.espece], g); b.xp += g; if (n) b.niveaux[c.espece] = col.creatures[c.espece].niveau; }
  col.rencontres++;
  if (libre) {
    const id = E.sauvage.espece, s = col.creatures[id] = col.creatures[id] || { niveau: 1, xp: 0, palier: 1, amitie: 0 };
    b.deja = !!s.libre; s.amitie = Math.min(b.but, (s.amitie || 0) + 1); b.amitie = s.amitie;
    if (!s.libre && s.amitie >= b.but) { const avant = Object.keys(FAMILLES).filter(f => !ouvert(col, f)); rejoindre(col, id, E.sauvage.niveau); b.rejoint = true; b.lieux = avant.filter(f => ouvert(col, f)); } // lieux : la brume vient de s'y lever
    const f = E.sauvage.famille; col.sentier[f] = Math.min(NIVEAU_MAX, Math.max(col.sentier[f] || 1, E.sauvage.niveau + 1));
  }
  return b;
}
