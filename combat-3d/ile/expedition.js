// Une expédition : 6 étapes dans un lieu, à un niveau de 1 à 10. Aucun affichage : se teste avec Node.
//   1 rencontre · 2 choix entre deux rencontres · 3 énigme du lieu · 4 feu de camp · 5 choix entre deux rencontres · 6 rencontre finale, puis le coffre
// L'expédition en cours (col.expedition) est en JSON : on peut quitter après n'importe quelle étape et la reprendre plus tard.
import { FAMILLES, ESPECES, SORTES, TOUTES, RARES, ouvert, especesDe, ficheDe } from './creatures.js';
import { amis, avancerDemandes, bonusDe, gagnerAmitie, gagnerXp, gagnerXpDompteur, niveauNotion, niveauOuvert, niveauSauvage, rejoindre } from './progres.js';
import { creerRencontre, membres, courageDe } from './rencontre.js';
const F = Object.keys(FAMILLES), auHasard = (l, rnd) => l[Math.floor(rnd() * l.length)];
export const NOMS_ETAPES = ['Rencontre', 'Rencontre', 'Énigme', 'Feu de camp', 'Rencontre', 'Finale'];
export const PERLES_LIEU = n => 20 * 1.25 ** (n - 1); // perles d'une expédition complète de niveau n
const PART = { rencontre: .12, enigme: .2, coffre: .32 };
// Qui se cache là? Les créatures qui ne sont pas encore nos amies ont trois fois plus de chances. À partir du niveau 4, des visiteuses d'autres familles.
const ami = (col, id) => !!(col.creatures[id] && col.creatures[id].libre);
function sauvage(col, lieu, niveau, sortes, rnd, visite = false, eviter = null) {
  const f = visite && niveau >= 4 && rnd() < .7 ? auHasard(F.filter(x => x !== lieu && ouvert(col, x)), rnd) || lieu : lieu;
  const l = sortes.flatMap(s => especesDe(f, s, niveau)).filter(id => id !== eviter), poids = l.map(id => ami(col, id) ? 1 : 3); if (!l.length) return especesDe(f, sortes[0])[0];
  let a = rnd() * poids.reduce((s, p) => s + p, 0); for (let i = 0; i < l.length; i++) if ((a -= poids[i]) < 0) return l[i]; return l[l.length - 1];
}
// À partir du niveau 7, une créature rare se montre parfois sur un des deux chemins (plus souvent si elle n'est pas encore notre amie), dans un des lieux de ses deux familles
function rare(col, lieu, n, rnd) { const l = RARES.filter(id => TOUTES[ESPECES[id].famille].familles.includes(lieu) && n >= ESPECES[id].des && rnd() < (ami(col, id) ? .1 : .3)); return l.length ? auHasard(l, rnd) : null; }
// … et une amie qu'on recroise peut être éveillée : on voit de quoi ont l'air les grandes formes
const choix = (col, id, niveau, rnd, bonus = null) => { const c = { espece: id, niveau, bonus }; if (niveau >= 7 && ESPECES[id].eveil && ami(col, id) && rnd() < .5) c.eveil = true; return c; };
const chemins = (col, lieu, n, plus, rnd) => {
  const a = sauvage(col, lieu, n, ['petit', 'compagnon'], rnd), b = rare(col, lieu, n, rnd) || sauvage(col, lieu, n, ['petit', 'compagnon'], rnd, true, a);
  const l = [choix(col, a, n + plus, rnd), choix(col, b, n + plus, rnd)], A = ami(col, a), Z = ami(col, b);
  const k = A && !Z ? 0 : Z && !A ? 1 : rnd() < .5 ? 0 : 1; l[k].bonus = 'essences'; l[1 - k].bonus = ami(col, l[1 - k].espece) ? 'perles' : null; return l; // le chemin d'une créature déjà amie rapporte un petit extra
};
export function creerExpedition(col, lieu, niveau, { rnd = Math.random, village = {} } = {}) {
  niveau = Math.max(1, Math.min(niveauOuvert(col, lieu), niveau)); const eq = membres(col, niveau), max = courageDe(eq, bonusDe(col, village));
  const gardien = niveau % 5 === 0, premiere = !col.stats.expeditions, debut = sauvage(col, lieu, niveau, ['petit'], rnd), fin = premiere ? debut : gardien ? especesDe(lieu, 'gardien')[0] : sauvage(col, lieu, niveau, ['compagnon'], rnd); // la toute première fois, on revoit le même petit à la fin : il devient notre deuxième ami
  return col.expedition = {
    lieu, niveau, etape: 0, equipe: eq.map(c => c.espece), courage: max, courageMax: max, releve: false, chemin: null,
    etapes: [{ type: 'rencontre', choix: [choix(col, debut, niveau, rnd)] }, { type: 'rencontre', choix: chemins(col, lieu, niveau, 0, rnd) }, { type: 'enigme' }, { type: 'camp' },
      { type: 'rencontre', choix: chemins(col, lieu, niveau, .15, rnd) }, { type: 'rencontre', finale: true, choix: [choix(col, fin, niveau + (gardien || premiere ? 0 : .3), rnd)] }],
    gains: { perles: 0, essences: {}, xp: 0, niveaux: {}, amis: [], medailles: [] }, bonnes: 0, erreurs: 0,
  };
}
// La finale : une seule grande rencontre, au cœur de la brume. On reprend au voile où on était rendu (col.voiles).
export const VOILES = F;
export function creerFinale(col, { village = {} } = {}) {
  if (col.voiles >= VOILES.length) col.voiles = 0; const eq = membres(col, 10), max = courageDe(eq, bonusDe(col, village));
  return col.expedition = { lieu: 'brume', niveau: 10, finale: true, debut: col.voiles, etape: 0, equipe: eq.map(c => c.espece), courage: max, courageMax: max, releve: false, chemin: null, etapes: [{ type: 'rencontre', finale: true, choix: [{ espece: 'brumaro', niveau: 10, bonus: null }] }], gains: { perles: 0, essences: {}, xp: 0, niveaux: {}, amis: [], medailles: [] }, bonnes: 0, erreurs: 0 };
}
// La tempête sans fin (après la finale) : des vagues de plus en plus fortes, jusqu'à ce que l'équipe doive rentrer. Toutes les 5 vagues : un gardien éveillé, un coffre, un feu de camp et un nouveau lieu.
export const PAR_LIEU = 5, niveauVague = v => 5.5 + .8 * (v - 1), SOUFFLE_VAGUE = .04;
const lieuVague = (v, d = 0) => F[(Math.floor((v - 1) / PAR_LIEU) + d) % F.length];
function etapesVague(col, X, rnd) {
  const v = X.vague, n = niveauVague(v), boss = v % PAR_LIEU === 0, l = X.lieu, un = (f, sortes) => { const s = especesDe(f, auHasard(sortes, rnd)), id = auHasard(s, rnd); return { espece: id, niveau: n, bonus: null, ...(ESPECES[id].eveil && rnd() < Math.min(.9, .25 + v * .04) ? { eveil: true } : {}) }; };
  if (boss) { const g = especesDe(l, 'gardien')[0]; return [{ type: 'rencontre', finale: true, choix: [{ espece: g, niveau: n, eveil: true, bonus: null }] }]; }
  const a = un(l, ['petit', 'compagnon']), z = un(auHasard(F.filter(f => f !== l), rnd), ['petit', 'compagnon', 'compagnon']), r = v > 6 && rnd() < .2 ? auHasard(RARES, rnd) : null; if (r) Object.assign(z, { espece: r, eveil: undefined }); a.bonus = 'essences'; z.bonus = 'perles';
  const e = { type: 'rencontre', choix: rnd() < .5 ? [a, z] : [z, a] }; return v > 1 && v % PAR_LIEU === 1 ? [{ type: 'camp' }, e] : [e];
}
export function creerTempete(col, { rnd = Math.random, village = {} } = {}) {
  const eq = membres(col, 10), max = courageDe(eq, bonusDe(col, village)), X = col.expedition = { lieu: lieuVague(1), niveau: 10, tempete: true, vague: 1, etape: 0, equipe: eq.map(c => c.espece), courage: max, courageMax: max, releve: false, chemin: null, etapes: [], gains: { perles: 0, essences: {}, xp: 0, niveaux: {}, amis: [], medailles: [] }, bonnes: 0, erreurs: 0 };
  X.etapes = etapesVague(col, X, rnd); col.tempete.parties++; return X;
}
export const etapeDe = X => X.etapes[X.etape];
export const sauvageDe = X => { const e = etapeDe(X); return e.choix.length === 1 ? e.choix[0] : X.chemin === null ? null : e.choix[X.chemin]; };
export function rencontreDe(col, X, { rnd = Math.random, village = {} } = {}) {
  const s = sauvageDe(X), v = X.finale ? { voiles: VOILES.slice(col.voiles), paliers: Object.fromEntries(F.map(f => [f, niveauNotion(col, f)])) } : {}; return creerRencontre(membres(col, X.niveau, X.equipe), { espece: s.espece, niveau: s.niveau, eveil: s.eveil, ...v }, { rnd, B: bonusDe(col, village), courage: { reste: X.courage, max: X.courageMax, releve: X.releve } });
}
// ---------- les gains ----------
function donnerPerles(col, X, part, B) { const n = Math.max(1, Math.round(PERLES_LIEU(X.niveau) * part * B.perles)); col.perles += n; X.gains.perles += n; return n; }
function donnerEssences(col, X, f, n, B, rnd) { if (rnd() < B.essence) n++; col.essences[f] += n; X.recolte = X.recolte || {}; X.recolte[f] = (X.recolte[f] || 0) + n; X.gains.essences[f] = (X.gains.essences[f] || 0) + n; return n; }
function donnerXp(col, X, xp, B, b) { // l'équipe reçoit tout, les amis restés au camp la moitié
  for (const id of amis(col)) { const c = col.creatures[id], dans = X.equipe.includes(id), bol = (c.jouets || []).includes('bol') ? 1 + .15 * (col.jouets.bol || 0) : 1, n = gagnerXp(c, xp * B.xp * bol * (dans ? 1 : .5)); if (n) { X.gains.niveaux[id] = c.niveau; if (dans) b.niveaux[id] = c.niveau; } }
  X.gains.xp += Math.round(xp * B.xp); b.xp += Math.round(xp * B.xp);
}
const bilanVide = () => ({ perles: 0, essences: {}, xp: 0, niveaux: {}, dompteur: 0, rejoint: null, lieux: [], amitie: 0, but: 0, deja: false, medailles: [], coffre: null, demandes: [] });
const plusEssence = (b, f, n) => { b.essences[f] = (b.essences[f] || 0) + n; };
const fait = (b, col, type, n = 1, f = null) => { b.demandes.push(...avancerDemandes(col, type, n, f)); }, recolter = (b, col, X) => { for (const [f, n] of Object.entries(X.recolte || {})) if (n) fait(b, col, 'essence', n, f); X.recolte = {}; };
// Fin d'une rencontre. Retourne le bilan pour l'écran; l'étape avance seulement si la créature est libre.
export function conclureRencontre(col, X, E, { rnd = Math.random, village = {} } = {}) {
  const B = E.B, b = bilanVide(), n = X.niveau, S = ficheDe(E.sauvage.espece), libre = E.fini === 'libre', s = sauvageDe(X);
  X.courage = E.courage; X.releve = E.releve; X.bonnes += E.bonnes; X.erreurs += E.erreurs; col.stats.bonnes += E.bonnes; col.stats.erreurs += E.erreurs; col.rencontres++;
  const calculs = E.bonnes + E.erreurs * .25; donnerXp(col, X, calculs * (4 + 2 * n) * .6 + (libre ? (8 + 5 * n) * SORTES[S.sorte].brume : 0), B, b); b.dompteur = gagnerXpDompteur(col, calculs * (4 + 2 * n) * .8 * B.xp);
  if (!libre) { X.fini = 'repli'; return b; }
  b.perles = donnerPerles(col, X, PART.rencontre * (s.bonus === 'perles' ? 2 : 1), B); { const fs = TOUTES[S.famille].familles; for (const f of fs) plusEssence(b, f, donnerEssences(col, X, f, s.bonus === 'essences' ? (fs.length > 1 ? 2 : 3) : 1, B, rnd)); } // une rare donne des essences de ses deux familles
  for (const id of X.equipe) { const c = col.creatures[id], br = (c.jouets || []).includes('brosse') ? [1, 1.5, 2, 3][col.jouets.brosse || 0] : 1, m = gagnerAmitie(c, br); if (m) { b.medailles.push([id, m]); X.gains.medailles.push([id, m]); } } fait(b, col, 'liberer');
  const id = E.sauvage.espece, c = col.creatures[id] = col.creatures[id] || { niveau: 1, xp: 0, amitie: 0, jouets: [] }; b.but = SORTES[S.sorte].amitie; b.deja = !!c.libre; c.vu = Math.max(c.vu || 1, niveauSauvage(n));
  if (!c.libre) {
    const avant = F.filter(f => !ouvert(col, f)); c.amitie = Math.min(b.but, c.amitie + 1 + (rnd() < B.amitie ? 1 : 0)); b.amitie = c.amitie;
    if (c.amitie >= b.but) { rejoindre(col, id, c.vu); b.rejoint = id; X.gains.amis.push(id); b.lieux = avant.filter(f => ouvert(col, f)); }
  }
  avancer(col, X, b, B, rnd); return b;
}
// Fin de la finale (Brumaro libéré, ou l'équipe doit rentrer) : les cristaux allumés le restent.
export function conclureFinale(col, X, E, { rnd = Math.random, village = {} } = {}) {
  const B = E.B, b = bilanVide(), libre = E.fini === 'libre'; col.voiles = VOILES.length - E.voiles.length; X.courage = E.courage; X.bonnes += E.bonnes; X.erreurs += E.erreurs; col.stats.bonnes += E.bonnes; col.stats.erreurs += E.erreurs; col.rencontres++;
  const calculs = E.bonnes + E.erreurs * .25; donnerXp(col, X, calculs * 24 * .6 + (col.voiles - X.debut) * 60, B, b); b.dompteur = gagnerXpDompteur(col, (calculs * 24 * .8 + (libre ? 200 : 0)) * B.xp); X.fini = libre ? 'reussie' : 'repli';
  if (!libre) return b; b.premiere = !col.finale; col.finale = true; col.voiles = 0; col.stats.expeditions++;
  b.coffre = { perles: donnerPerles(col, X, b.premiere ? 3 : 1, B), essences: 0, ouvre: 0 }; for (const f of F) plusEssence(b, f, donnerEssences(col, X, f, b.premiere ? 10 : 3, B, rnd)); return b;
}
// Énigme : 3 manches, « etoiles » réussies. Feu de camp : le courage remonte, un peu plus si le problème est réussi.
export function conclureEnigme(col, X, etoiles, { rnd = Math.random, village = {} } = {}) {
  const B = bonusDe(col, village), b = bilanVide(); b.perles = donnerPerles(col, X, PART.enigme * (.25 + .25 * etoiles), B); plusEssence(b, X.lieu, donnerEssences(col, X, X.lieu, etoiles === 3 ? 2 : etoiles ? 1 : 0, B, rnd));
  b.dompteur = gagnerXpDompteur(col, etoiles * (6 + 2 * X.niveau) * B.xp); if (etoiles === 3) { col.stats.enigmes++; fait(b, col, 'enigme'); } X.bonnes += etoiles; X.erreurs += 3 - etoiles; avancer(col, X, b, B, rnd); return b;
}
export function conclureCamp(col, X, reussi, { rnd = Math.random, village = {} } = {}) {
  const B = bonusDe(col, village), b = bilanVide(), avant = X.courage; X.courage = Math.min(X.courageMax, Math.round(X.courage + X.courageMax * (B.repos + (reussi ? .15 : 0)))); b.courage = X.courage - avant;
  if (reussi) { b.dompteur = gagnerXpDompteur(col, (6 + 2 * X.niveau) * B.xp); X.bonnes++; fait(b, col, 'feu'); } else X.erreurs++; avancer(col, X, b, B, rnd); return b;
}
function avancer(col, X, b, B, rnd) {
  X.etape++; X.chemin = null; if (X.etape < X.etapes.length) { recolter(b, col, X); return; }
  if (X.tempete) { // la vague est passée : l'équipe souffle un peu, et la suivante arrive
    const v = X.vague, T = col.tempete; if (v % PAR_LIEU === 0) { b.coffre = { perles: donnerPerles(col, X, .5, B), essences: 0, ouvre: 0 }; plusEssence(b, X.lieu, donnerEssences(col, X, X.lieu, 3, B, rnd)); b.dompteur += gagnerXpDompteur(col, 120 * B.xp); }
    b.vague = v; b.record = v > T.record; if (b.record) T.record = v; const avant = X.courage; X.courage = Math.min(X.courageMax, Math.round(X.courage + X.courageMax * SOUFFLE_VAGUE)); b.souffle = X.courage - avant; X.vague++; X.lieu = lieuVague(X.vague); if (v % PAR_LIEU === 0) X.renfort = false; X.etape = 0; X.etapes = etapesVague(col, X, rnd); recolter(b, col, X); return;
  }
  X.fini = 'reussie'; const avant = niveauOuvert(col, X.lieu); col.stats.expeditions++; col.sentier[X.lieu] = Math.min(11, Math.max(col.sentier[X.lieu], X.niveau + 1));
  b.coffre = { perles: donnerPerles(col, X, PART.coffre, B), essences: donnerEssences(col, X, X.lieu, 2, B, rnd), ouvre: niveauOuvert(col, X.lieu) > avant ? niveauOuvert(col, X.lieu) : 0 };
  b.dompteur += gagnerXpDompteur(col, (20 + 10 * X.niveau) * B.xp); recolter(b, col, X); fait(b, col, 'expedition', 1, X.lieu);
}
