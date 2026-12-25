// La progression sur l'île : niveaux, perles, essences, talents, objets, navire. Aucun affichage : se teste avec Node.
// Règle : les perles sont pour le dompteur, les essences sont pour les créatures. Rien ne simplifie un calcul.
import { FAMILLES, ESPECES, SORTES, TOUTES, FEMININS, ouvert, deF } from './creatures.js';
export const NIVEAU_MAX = 50, DOMPTEUR_MAX = 30, NIV_LIEU = 10;
const F = Object.keys(FAMILLES), zero = () => Object.fromEntries(F.map(f => [f, 0]));
export const xpPour = n => Math.round(9 * n ** 1.35);          // expérience pour passer du niveau n au suivant (créature, 1 à 50)
export const xpDompteur = n => Math.round(70 * n ** 1.12);     // même chose pour le dompteur (1 à 30)
export const eqNiveau = n => 1 + (n - 1) * 9 / 49;             // niveau 1 à 50 ramené à l'échelle 1 à 10 des lieux
export const niveauSauvage = n => Math.max(1, Math.round(4.5 * n - 1.5)); // niveau affiché d'une créature sauvage, et son niveau quand elle nous rejoint

// ---------- la collection d'un joueur (etat.ile) ----------
export const COLLECTION_NEUVE = () => ({
  v: 2, creatures: {}, equipe: [], sentier: Object.fromEntries(F.map(f => [f, 1])), cercle: 1, rencontres: 0,
  niveau: 1, xp: 0, perles: 0, essences: zero(), talents: {}, equipement: {}, jouets: {}, expedition: null, histoire: false, voiles: 0, finale: false, demandes: [], jour: {}, tempete: { record: 0, parties: 0 }, stats: { expeditions: 0, bonnes: 0, erreurs: 0, enigmes: 0 },
});
// Complète une vieille sauvegarde. Avant la version 2 (prototype), les créatures allaient de 1 à 10 et choisissaient leur palier.
export function completer(col) {
  const vieux = !col.v && Object.keys(col.creatures || {}).length;
  for (const [k, v] of Object.entries(COLLECTION_NEUVE())) if (col[k] === undefined) col[k] = v;
  for (const f of F) { col.sentier[f] ||= 1; col.essences[f] ||= 0; }
  if (vieux) for (const c of Object.values(col.creatures)) { c.niveau = Math.min(NIVEAU_MAX, 1 + (c.niveau - 1) * 5); c.xp = 0; delete c.palier; }
  if (vieux) for (const f of F) col.sentier[f] = Math.min(col.sentier[f], 4);
  for (const c of Object.values(col.creatures)) { c.jouets ||= []; if (c.libre && c.brille === undefined && c.amitie >= MEDAILLES[MEDAILLES.length - 1].des) c.brille = true; }
  return col;
}
export const amis = col => Object.keys(col.creatures).filter(id => col.creatures[id].libre);
export function rejoindre(col, id, niveau = 1) {
  const c = col.creatures[id] = col.creatures[id] || { niveau: 1, xp: 0, amitie: 0, jouets: [] };
  c.jouets ||= []; c.niveau = Math.max(c.niveau, Math.min(NIVEAU_MAX, niveau)); c.libre = true; c.amitie = 0; // l'amitié recommence : elle compte maintenant pour les médailles
  if (col.equipe.length < 3 && !col.equipe.includes(id)) col.equipe.push(id);
  return c;
}
export function gagnerXp(c, xp) { let n = 0; c.xp += Math.round(xp); while (c.niveau < NIVEAU_MAX && c.xp >= xpPour(c.niveau)) { c.xp -= xpPour(c.niveau); c.niveau++; n++; } if (c.niveau >= NIVEAU_MAX) c.xp = 0; return n; }
export function gagnerXpDompteur(col, xp) { let n = 0; col.xp += Math.round(xp); while (col.niveau < DOMPTEUR_MAX && col.xp >= xpDompteur(col.niveau)) { col.xp -= xpDompteur(col.niveau); col.niveau++; n++; } if (col.niveau >= DOMPTEUR_MAX) col.xp = 0; return n; }

// ---------- les perles : 10 d'écume = 1 de lune, 10 de lune = 1 de soleil. Gardées en un seul nombre (en perles d'écume). ----------
export const PERLES = [{ id: 'soleil', nom: 'soleil', vaut: 100 }, { id: 'lune', nom: 'lune', vaut: 10 }, { id: 'ecume', nom: 'écume', vaut: 1 }];
export const enPerles = v => PERLES.map(p => { const n = Math.floor(v / p.vaut + 1e-9); v -= n * p.vaut; return { ...p, n }; });

// ---------- l'éveil : une créature assez forte prend une nouvelle forme, payée en essences de sa famille ----------
export const FORCE_EVEIL = .2;
export function eveilDe(col, id) { // null : pas d'éveil pour elle (ou déjà fait)
  const e = ESPECES[id], c = col.creatures[id], E = SORTES[e.sorte].eveil; if (!E || !c || !c.libre || c.eveil || !e.eveil) return null;
  const a = col.essences[e.famille] || 0; return { niveau: E.niveau, essences: E.essences, a, famille: e.famille, assezNiveau: c.niveau >= E.niveau, assezEssences: a >= E.essences, pret: c.niveau >= E.niveau && a >= E.essences };
}
export function eveiller(col, id) { const E = eveilDe(col, id); if (!E || !E.pret) return false; col.essences[E.famille] -= E.essences; col.creatures[id].eveil = true; return true; }

// ---------- les médailles d'amitié (une fois la créature au camp) ----------
export const MEDAILLES = [{ id: 'pierre', nom: 'pierre', des: 0, force: 0 }, { id: 'bronze', nom: 'bronze', des: 5, force: .02 }, { id: 'argent', nom: 'argent', des: 14, force: .04 }, { id: 'or', nom: 'or', des: 28, force: .06 }, { id: 'cristal', nom: 'cristal', des: 48, force: .1 }];
export const medaille = c => MEDAILLES.reduce((m, x, i) => (c.amitie || 0) >= x.des ? i : m, 0);
export const cristal = c => medaille(c) === MEDAILLES.length - 1; // amis pour la vie : la créature devient scintillante (une autre couleur; on peut l'enlever dans sa fiche : c.brille)
export function gagnerAmitie(c, n) { const m = medaille(c); c.amitie = (c.amitie || 0) + n; const k = medaille(c); if (k > m && cristal(c)) c.brille = true; return k > m ? k : 0; } // rend la nouvelle médaille, ou 0

// ---------- les talents du dompteur : un point par niveau, sauf aux niveaux 3 et 15 (une place de jouet par créature) ----------
export const RANG_MAX = 3, PLACES_JOUET = [3, 15];
export const TALENTS = [
  { id: 'courage', branche: 'Soigneur', nom: 'Grand cœur', texte: r => '+' + 6 * r + ' % de courage pour l’équipe' },
  { id: 'bouclier', branche: 'Soigneur', nom: 'Main douce', texte: r => 'Une erreur coûte ' + 12 * r + ' % moins de courage' },
  { id: 'releve', branche: 'Soigneur', nom: 'On se relève', texte: r => 'Une fois par expédition, l’équipe se relève avec ' + (5 + 15 * r) + ' % de son courage' },
  { id: 'elan', branche: 'Stratège', nom: 'Bon élan', texte: r => 'Une créature qui attend gagne +' + (25 + 5 * r) + ' % par tour (au lieu de 25 %)' },
  { id: 'efficace', branche: 'Stratège', nom: 'Bon œil', texte: r => '« Super efficace » vaut ×' + String(2 + .15 * r).replace('.', ',') + ' (au lieu de ×2)' },
  { id: 'serie', branche: 'Stratège', nom: 'Série solide', texte: r => r === 3 ? 'Une erreur ne brise plus la série' : 'Après une erreur, il reste ' + ['', 'le tiers', 'les deux tiers'][r] + ' de la série' },
  { id: 'perles', branche: 'Explorateur', nom: 'Œil de perle', texte: r => '+' + 8 * r + ' % de perles' },
  { id: 'essences', branche: 'Explorateur', nom: 'Cueillette', texte: r => 10 * r + ' % de chance d’une essence de plus, à chaque récolte' },
  { id: 'scintillante', branche: 'Explorateur', nom: 'Ami de tous', texte: r => 15 * r + ' % de chance qu’une rencontre compte double en amitié' },
];
export const pointsGagnes = n => n - 1 - PLACES_JOUET.filter(p => n >= p).length;
export const pointsLibres = col => pointsGagnes(col.niveau) - Object.values(col.talents).reduce((s, r) => s + r, 0);
export function prendreTalent(col, id) { if (pointsLibres(col) < 1 || (col.talents[id] || 0) >= RANG_MAX) return false; col.talents[id] = (col.talents[id] || 0) + 1; return true; }
export const placesJouet = col => PLACES_JOUET.filter(p => col.niveau >= p).length;

// ---------- la boutique ----------
export const EQUIPEMENT = {
  lunettes: { nom: 'Lunettes', texte: r => '+' + 5 * r + ' % d’expérience' + (r === 1 ? ', et on voit qui attend sur chaque chemin' : '') },
  foulard: { nom: 'Foulard', texte: r => '+' + 5 * r + ' % de courage pour l’équipe' },
  sacoche: { nom: 'Sacoche', texte: r => '+' + 6 * r + ' % de perles' },
  bottes: { nom: 'Bottes', texte: r => 'Le feu de camp redonne ' + (40 + 5 * r) + ' % du courage (au lieu de 40 %)' },
};
export const JOUETS = {
  ballon: { nom: 'Ballon', texte: r => 'Commence chaque rencontre avec ' + r + ' tour' + (r > 1 ? 's' : '') + ' d’élan' },
  coussin: { nom: 'Coussin', texte: r => '+' + 4 * r + ' % de courage pour toute l’équipe' },
  bol: { nom: 'Bol', texte: r => '+' + 15 * r + ' % d’expérience pour la créature' },
  brosse: { nom: 'Brosse', texte: r => 'L’amitié grandit ' + ['', 'une fois et demie', 'deux fois', 'trois fois'][r] + ' plus vite' },
  cheval: { nom: 'Cheval de bois', texte: r => '+' + 6 * r + ' % de force pour la créature' },
};
export const PRIX_EQUIPEMENT = [30, 90, 200, 400, 700], PRIX_JOUET = [60, 220, 500], PRIX_FRIANDISE = 25, FRIANDISE = 3;
export const PRIX_ESSENCE = 40; // des perles en trop? la boutique vend aussi des essences
export function acheterEssence(col, f) { if (col.perles < PRIX_ESSENCE) return false; col.perles -= PRIX_ESSENCE; col.essences[f]++; return true; }
export const prixSuivant = (col, sorte, id) => (sorte === 'jouets' ? PRIX_JOUET : PRIX_EQUIPEMENT)[col[sorte][id] || 0];
export function acheter(col, sorte, id) { const p = prixSuivant(col, sorte, id); if (p === undefined || col.perles < p) return false; col.perles -= p; col[sorte][id] = (col[sorte][id] || 0) + 1; return true; }
// Donner un jouet : un seul exemplaire de chaque, une créature en porte une ou deux selon le niveau du dompteur
export const porteur = (col, j) => Object.keys(col.creatures).find(id => (col.creatures[id].jouets || []).includes(j));
export function donnerJouet(col, id, j) {
  const c = col.creatures[id], n = placesJouet(col); if (!n || !col.jouets[j]) return false; const avant = porteur(col, j);
  if (avant) col.creatures[avant].jouets = col.creatures[avant].jouets.filter(x => x !== j); if (avant === id) return true;
  while (c.jouets.length >= n) c.jouets.shift(); c.jouets.push(j); return true;
}
// Une friandise : plus d'amitié. Retourne false si on n'a pas assez de perles ou si l'amitié est au maximum.
export function donnerFriandise(col, id) {
  const c = col.creatures[id]; if (!c || col.perles < PRIX_FRIANDISE) return false;
  if (!c.libre) { if (ESPECES[id].sorte === 'gardien') return false; col.perles -= PRIX_FRIANDISE; c.amitie++; if (c.amitie >= SORTES[ESPECES[id].sorte].amitie) { rejoindre(col, id, c.vu || 1); return 'ami'; } return true; }
  if (c.amitie >= MEDAILLES[MEDAILLES.length - 1].des) return false; col.perles -= PRIX_FRIANDISE; const m = gagnerAmitie(c, FRIANDISE); return !m ? true : cristal(c) ? 'scintille' : 'medaille';
}

// ---------- les bonus de tout ce qu'on a (village : { taverne: 0 à 5, … }, commun à tous les profils) ----------
export function bonusDe(col, village = {}) {
  const t = id => col.talents[id] || 0, e = id => col.equipement[id] || 0, v = id => village[id] || 0;
  return {
    courage: 1 + .06 * t('courage') + .05 * e('foulard') + .01 * v('taverne'), force: 1 + .01 * v('forge'), protection: 1 - .01 * v('tour'), erreur: 1 - .12 * t('bouclier'), releve: t('releve') ? .05 + .15 * t('releve') : 0,
    elan: .25 + .05 * t('elan'), efficace: 2 + .15 * t('efficace'), serie: t('serie') / 3, xp: 1 + .05 * e('lunettes') + .02 * v('ecole'), perles: 1 + .08 * t('perles') + .06 * e('sacoche') + .02 * v('marche'),
    essence: .1 * t('essences') + .02 * v('jardin'), amitie: .15 * t('scintillante'), repos: .4 + .05 * e('bottes'), voir: e('lunettes') > 0,
  };
}

// ---------- les trois cercles de brume et le navire ----------
export const CERCLES = { 1: { nom: 'Le rivage', max: 3 }, 2: { nom: 'Le cœur de l’île', max: 6 }, 3: { nom: 'Les hauteurs', max: 10 } }, PRIX_NAVIRE = { 1: 120, 2: 450 }, LIEUX_POUR_OUVRIR = 4;
export const niveauOuvert = (col, f) => Math.min(col.sentier[f], CERCLES[col.cercle].max, NIV_LIEU); // le plus haut niveau jouable dans un lieu
export const niveauNotion = (col, f) => Math.max(1, Math.min(NIV_LIEU, ...TOUTES[f].familles.map(x => col.sentier[x]))); // jusqu'où les calculs d'une famille (ou d'une union) peuvent aller
export const lieuxFinis = col => F.filter(f => col.sentier[f] > CERCLES[col.cercle].max);
export const navirePret = col => col.cercle < 3 && lieuxFinis(col).length >= LIEUX_POUR_OUVRIR;
export function reparerNavire(col) { if (!navirePret(col) || col.perles < PRIX_NAVIRE[col.cercle]) return false; col.perles -= PRIX_NAVIRE[col.cercle]; col.cercle++; return true; }
// Le cœur de la brume : ouvert quand le niveau 10 est réussi dans 4 lieux. Cinq voiles, un par famille; un cristal allumé le reste, même si on doit rentrer (col.voiles).
export const finalePrete = col => col.cercle === 3 && lieuxFinis(col).length >= LIEUX_POUR_OUVRIR;
// ---------- les demandes du camp : trois petites missions à la fois, demandées par nos amies ----------
// Une demande : { type, f (famille ou lieu), but, fait, qui, perles, essence }. avancerDemandes() est appelée par le jeu à chaque événement.
const sansLe = f => FAMILLES[f].lieu.replace(/^L/, 'l'), auHasard = (l, rnd) => l[Math.floor(rnd() * l.length)], notion = { feu: 'de fractions', eau: 'de nombres décimaux', plante: 'de nombre manquant', glace: 'de nombres négatifs', etoile: 'de pourcentages' };
export const DEMANDES = {
  essence: { icone: '🧺', lieu: true, but: () => 4, texte: d => 'Rapporte ' + d.but + ' essences ' + deF(FAMILLES[d.f]) + ' de tes expéditions', mots: ['J’aimerais décorer le camp.', 'C’est pour une recette secrète.'] },
  calculs: { icone: '🧮', notion: true, but: () => 6, texte: d => 'Réussis ' + d.but + ' calculs ' + notion[d.f], mots: ['Je veux voir comment tu fais!', 'Tu m’apprends?'] },
  enigme: { icone: '🧩', but: () => 1, texte: () => 'Réussis les trois énigmes d’une expédition sans erreur', mots: ['J’adore les énigmes!', 'Prends tout ton temps.'] },
  liberer: { icone: '🌤️', but: () => 4, texte: d => 'Libère ' + d.but + ' créatures de la brume', mots: ['Mes cousins sont encore dans la brume.', 'Personne ne devrait rester tout seul.'] },
  expedition: { icone: '🧭', lieu: true, but: () => 1, texte: d => 'Termine une expédition dans ' + sansLe(d.f), mots: ['Tu me raconteras?', 'Il paraît que c’est très beau.'] },
  efficace: { icone: '✨', but: () => 5, texte: d => 'Réussis ' + d.but + ' attaques super efficaces', mots: ['Choisis bien qui tu amènes!', 'C’est mon moment préféré.'] },
  serie: { icone: '🔥', but: () => 5, texte: d => 'Fais une série de ' + d.but + ' bonnes réponses', mots: ['Je compte avec toi : un, deux, trois…', 'Doucement, sans te presser.'] },
  feu: { icone: '🏕️', but: () => 1, texte: () => 'Réussis le problème d’un feu de camp', mots: ['Gardez-moi une guimauve!', 'J’aime les histoires autour du feu.'] },
};
export const NB_DEMANDES = 3;
const niveauDemande = col => Math.max(...F.filter(f => ouvert(col, f)).map(f => niveauOuvert(col, f)));
export function creerDemande(col, rnd = Math.random, sauf = []) {
  const ici = F.filter(f => ouvert(col, f)), notions = [...new Set(amis(col).flatMap(id => TOUTES[ESPECES[id].famille].familles))], types = Object.keys(DEMANDES).filter(t => !sauf.includes(t)), type = auHasard(types, rnd), D = DEMANDES[type], n = niveauDemande(col);
  const qui = auHasard(amis(col), rnd), d = { type, but: D.but(), fait: 0, qui, mot: Math.floor(rnd() * D.mots.length), perles: Math.max(4, Math.round(5 * 1.25 ** (n - 1))), essence: auHasard(TOUTES[ESPECES[qui].famille].familles, rnd) }; // environ le quart d'une expédition
  if (D.lieu) d.f = auHasard(ici, rnd); if (D.notion) d.f = auHasard(notions, rnd); return d;
}
export function demandesDe(col, rnd = Math.random) { // toujours trois, dès qu'on a fini une première expédition
  if (!col.stats.expeditions || !amis(col).length) return []; col.demandes = (col.demandes || []).filter(d => d && DEMANDES[d.type] && ESPECES[d.qui]);
  while (col.demandes.length < NB_DEMANDES) col.demandes.push(creerDemande(col, rnd, col.demandes.map(d => d.type))); return col.demandes;
}
export const demandePrete = d => d.fait >= d.but;
export function avancerDemandes(col, type, n = 1, f = null) { // rend les demandes qui viennent d'être réussies. « serie » : n est la longueur de la série; f : une famille ou une liste
  const finies = []; for (const d of col.demandes || []) { if (d.type !== type || demandePrete(d) || (d.f && f && !(Array.isArray(f) ? f.includes(d.f) : f === d.f))) continue; d.fait = Math.min(d.but, type === 'serie' ? Math.max(d.fait, n) : d.fait + n); if (demandePrete(d)) finies.push(d); } return finies;
}
export const ESSENCES_DEMANDE = 2;
export function recevoirDemande(col, i, rnd = Math.random) { const d = col.demandes[i]; if (!d || !demandePrete(d)) return null; col.perles += d.perles; col.essences[d.essence] += ESSENCES_DEMANDE; const c = col.creatures[d.qui], medaille = c && c.libre ? gagnerAmitie(c, 1) : 0; col.stats.demandes = (col.stats.demandes || 0) + 1; col.demandes[i] = creerDemande(col, rnd, col.demandes.map(x => x.type)); return { ...d, medaille }; }
export function changerDemande(col, i, rnd = Math.random) { if (!col.demandes[i]) return false; col.demandes[i] = creerDemande(col, rnd, col.demandes.map(x => x.type)); return true; } // « une autre demande »
export { ouvert, FEMININS };
