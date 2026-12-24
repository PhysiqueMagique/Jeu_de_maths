// Règles d'une rencontre d'apprivoisement (aucun affichage : se teste avec Node, scripts/ile/simuler-boucle.mjs).
// Une créature sauvage est prise dans la brume du chaos. Chaque bonne réponse dissipe la brume; quand il n'en reste plus, elle est libre.
// Tour par tour, sans chrono : on choisit une de nos créatures, on fait SON calcul, puis la brume riposte sur le courage de l'équipe.
// Le niveau du lieu (1 à 10) fixe la difficulté des calculs; le niveau de la créature (1 à 50) fixe seulement sa force.
import { FAMILLES, ESPECES, SORTES } from './creatures.js';
import { question, juste } from './calculs.js';
import { bonusDe, eqNiveau, medaille, MEDAILLES } from './progres.js';
export const REGLES = {
  forceBase: 12, forceParNiveau: .14, forceParPalier: .12,   // dégâts à la brume : 12 × sorte × niveau × palier du calcul
  elanMax: 3,                                                // une créature qui attend prend de l'élan : +25 % par tour, jusqu'à 3 tours
  essouffle: .65,                                            // la créature qui vient de jouer est essoufflée au tour suivant : mieux vaut varier les calculs
  serie: .1, serieMax: 5,                                    // bonnes réponses de suite : +10 % chacune
  brumeBase: 108, brumeParNiveau: .17,
  courageBase: 122, courageParNiveau: 9.5,                   // pour les 6 étapes d'une expédition
  petite: { 1: .7, 2: .85 }, renfort: 30,                    // une équipe incomplète : moins de brume, plus de courage
  coupBase: 15, coupParNiveau: .1, coupBon: .3,              // une bonne réponse protège l'équipe : la riposte ne fait que 30 %
};
const forte = (a, b) => FAMILLES[a].bat.includes(b);         // la famille a est forte contre b
const joue = (c, col, j) => (c.jouets || []).includes(j) ? col.jouets[j] || 0 : 0;
// Les membres de l'équipe, avec tout ce qui compte pendant l'expédition. Une créature ne fait jamais un calcul plus avancé que le niveau atteint dans le lieu de sa famille.
export const membre = (col, id, niveauLieu = 1) => { const c = col.creatures[id], f = ESPECES[id].famille; return { espece: id, niveau: c.niveau, palier: Math.max(1, Math.min(10, niveauLieu, col.sentier[f])), force: 1 + MEDAILLES[medaille(c)].force + .06 * joue(c, col, 'cheval'), elan0: joue(c, col, 'ballon'), courage: .04 * joue(c, col, 'coussin') }; };
export const membres = (col, niveauLieu, ids = col.equipe) => ids.filter(id => col.creatures[id] && col.creatures[id].libre).map(id => membre(col, id, niveauLieu));
export const courageDe = (equipe, B) => Math.round((REGLES.courageBase + REGLES.courageParNiveau * equipe.reduce((s, c) => s + eqNiveau(c.niveau), 0) + REGLES.renfort * (3 - equipe.length)) * (B.courage + equipe.reduce((s, c) => s + (c.courage || 0), 0)));
export function forceDe(c, contre, B, elan = 0, serie = 0) {
  const e = ESPECES[c.espece], R = REGLES;
  return R.forceBase * SORTES[e.sorte].force * (1 + R.forceParNiveau * (eqNiveau(c.niveau) - 1)) * (1 + R.forceParPalier * (c.palier - 1)) * (c.force || 1) * B.force *
    (contre && forte(e.famille, contre) ? B.efficace : 1) * (elan < 0 ? R.essouffle : 1 + B.elan * Math.min(R.elanMax, elan)) * (1 + R.serie * Math.min(R.serieMax, serie));
}
const SANS_BONUS = bonusDe({ talents: {}, equipement: {} });
// sauvage : { espece, niveau (1 à 10, avec décimales) }. courage : { reste, max, releve (déjà utilisée?) } quand l'expédition est commencée.
export function creerRencontre(equipe, sauvage, { rnd = Math.random, B = SANS_BONUS, courage = null } = {}) {
  const R = REGLES, S = ESPECES[sauvage.espece], n = sauvage.niveau;
  const bMax = Math.round(R.brumeBase * SORTES[S.sorte].brume * (1 + R.brumeParNiveau * (n - 1)) * (1 + .06 * (n - 1)) * (R.petite[equipe.length] || 1));
  const cMax = courage ? courage.max : courageDe(equipe, B);
  const E = {
    equipe: equipe.map(c => ({ ...c, elan: c.elan0 || 0, q: null })), sauvage: { ...sauvage, famille: S.famille, sorte: S.sorte }, B,
    brume: bMax, brumeMax: bMax, courage: courage ? courage.reste : cMax, courageMax: cMax, releve: !!(courage && courage.releve), tour: 1, serie: 0, bonnes: 0, erreurs: 0, choisi: -1, fini: null, intention: 'souffle',
  };
  const nouvelleQ = c => { let q, k = 0; const avant = c.q && c.q.eq; do q = question(ESPECES[c.espece].famille, c.palier, rnd); while (q.eq === avant && k++ < 8); c.q = q; };
  E.equipe.forEach(nouvelleQ);
  // L'intention est annoncée : « souffle » (normal), « charge » (rien ce tour-ci, mais le prochain fait mal), « rafale » (fort), « repos »
  let souffles = 1; // jamais plus de deux souffles ordinaires de suite : la brume reste surprenante
  const prochaine = () => { if (E.intention === 'charge') return 'rafale'; const a = rnd() * (souffles >= 2 ? .4 : 1) + (souffles >= 2 ? .6 : 0), i = a < .6 ? 'souffle' : a < .8 ? 'charge' : 'repos'; souffles = i === 'souffle' ? souffles + 1 : 0; return i; };
  E.multiplicateur = i => { const c = E.equipe[i]; return { faible: forte(ESPECES[c.espece].famille, S.famille), elan: Math.min(R.elanMax, c.elan) }; };
  E.force = i => Math.round(forceDe(E.equipe[i], S.famille, B, E.equipe[i].elan, E.serie));
  // Donne la réponse au calcul de la créature i. Retourne ce qui s'est passé, dans l'ordre, pour l'affichage.
  E.repondre = (i, v) => {
    if (E.fini) return null;
    const c = E.equipe[i], q = c.q, bon = juste(q, v), r = { i, bon, q, degats: 0, riposte: null };
    if (bon) { r.degats = Math.min(E.brume, E.force(i)); r.faible = E.multiplicateur(i).faible; r.elan = E.multiplicateur(i).elan; E.brume -= r.degats; E.serie++; E.bonnes++; }
    else { E.serie = Math.floor(E.serie * B.serie + 1e-9); E.erreurs++; }
    E.equipe.forEach((x, k) => x.elan = k === i ? (E.equipe.length > 1 ? -1 : 0) : Math.min(R.elanMax, Math.max(0, x.elan) + 1)); // élan −1 : essoufflée
    if (E.brume <= 0) { E.fini = 'libre'; r.fini = 'libre'; return r; }
    const m = { souffle: 1, charge: 0, rafale: 1.9, repos: 0 }[E.intention];
    const coup = Math.round(R.coupBase * SORTES[S.sorte].coup * (1 + R.coupParNiveau * (n - 1)) * m * B.protection * (bon ? R.coupBon : B.erreur));
    r.riposte = { type: E.intention, coup }; E.courage = Math.max(0, E.courage - coup);
    if (E.courage <= 0 && B.releve && !E.releve) { E.releve = true; E.courage = Math.round(E.courageMax * B.releve); r.releve = E.courage; }
    if (E.courage <= 0) { E.fini = 'fuite'; r.fini = 'fuite'; return r; }
    E.intention = prochaine(); E.tour++; nouvelleQ(c); r.intention = E.intention; return r;
  };
  return E;
}
