// Une expédition : 6 étapes dans un lieu, à un niveau de 1 à 10. Aucun affichage : se teste avec Node.
//   1 rencontre · 2 choix entre deux rencontres · 3 énigme du lieu · 4 feu de camp · 5 choix entre deux rencontres · 6 rencontre finale, puis le coffre
// L'expédition en cours (col.expedition) est en JSON : on peut quitter après n'importe quelle étape et la reprendre plus tard.
import { FAMILLES, ESPECES, SORTES, ouvert, especeDe } from './creatures.js';
import { amis, bonusDe, gagnerXp, gagnerXpDompteur, medaille, niveauOuvert, niveauSauvage, rejoindre } from './progres.js';
import { creerRencontre, membres, courageDe } from './rencontre.js';
const F = Object.keys(FAMILLES), auHasard = (l, rnd) => l[Math.floor(rnd() * l.length)];
export const NOMS_ETAPES = ['Rencontre', 'Rencontre', 'Énigme', 'Feu de camp', 'Rencontre', 'Finale'];
export const PERLES_LIEU = n => 20 * 1.25 ** (n - 1); // perles d'une expédition complète de niveau n
const PART = { rencontre: .12, enigme: .2, coffre: .32 };
// Qui se cache là? Les créatures qui ne sont pas encore nos amies ont trois fois plus de chances. À partir du niveau 4, des visiteuses d'autres familles.
function sauvage(col, lieu, niveau, sortes, rnd, visite = false, eviter = null) {
  const f = visite && niveau >= 4 && rnd() < .7 ? auHasard(F.filter(x => x !== lieu && ouvert(col, x)), rnd) || lieu : lieu;
  const l = sortes.map(s => especeDe(f, s)).filter(id => id && id !== eviter), poids = l.map(id => col.creatures[id] && col.creatures[id].libre ? 1 : 3); if (!l.length) return especeDe(f, sortes[0]);
  let a = rnd() * poids.reduce((s, p) => s + p, 0); for (let i = 0; i < l.length; i++) if ((a -= poids[i]) < 0) return l[i]; return l[l.length - 1];
}
const chemins = (col, lieu, n, plus, rnd) => {
  const a = sauvage(col, lieu, n, ['petit', 'compagnon'], rnd), b = sauvage(col, lieu, n, ['petit', 'compagnon'], rnd, true, a), ami = id => col.creatures[id] && col.creatures[id].libre;
  const l = [{ espece: a, niveau: n + plus, bonus: null }, { espece: b, niveau: n + plus, bonus: null }];
  const k = ami(a) && !ami(b) ? 0 : ami(b) && !ami(a) ? 1 : rnd() < .5 ? 0 : 1; l[k].bonus = 'essences'; l[1 - k].bonus = ami(l[1 - k].espece) ? 'perles' : null; return l; // le chemin d'une créature déjà amie rapporte un petit extra
};
export function creerExpedition(col, lieu, niveau, { rnd = Math.random, village = {} } = {}) {
  niveau = Math.max(1, Math.min(niveauOuvert(col, lieu), niveau)); const eq = membres(col, niveau), max = courageDe(eq, bonusDe(col, village));
  const gardien = niveau % 5 === 0, premiere = !col.stats.expeditions, fin = premiere ? especeDe(lieu, 'petit') : gardien ? especeDe(lieu, 'gardien') : sauvage(col, lieu, niveau, ['compagnon'], rnd); // la toute première fois, on revoit le même petit à la fin : il devient notre deuxième ami
  return col.expedition = {
    lieu, niveau, etape: 0, equipe: eq.map(c => c.espece), courage: max, courageMax: max, releve: false, chemin: null,
    etapes: [{ type: 'rencontre', choix: [{ espece: sauvage(col, lieu, niveau, ['petit'], rnd), niveau, bonus: null }] }, { type: 'rencontre', choix: chemins(col, lieu, niveau, 0, rnd) }, { type: 'enigme' }, { type: 'camp' },
      { type: 'rencontre', choix: chemins(col, lieu, niveau, .15, rnd) }, { type: 'rencontre', finale: true, choix: [{ espece: fin, niveau: niveau + (gardien || premiere ? 0 : .3), bonus: null }] }],
    gains: { perles: 0, essences: {}, xp: 0, niveaux: {}, amis: [], medailles: [] }, bonnes: 0, erreurs: 0,
  };
}
export const etapeDe = X => X.etapes[X.etape];
export const sauvageDe = X => { const e = etapeDe(X); return e.choix.length === 1 ? e.choix[0] : X.chemin === null ? null : e.choix[X.chemin]; };
export function rencontreDe(col, X, { rnd = Math.random, village = {} } = {}) {
  const s = sauvageDe(X); return creerRencontre(membres(col, X.niveau, X.equipe), { espece: s.espece, niveau: s.niveau }, { rnd, B: bonusDe(col, village), courage: { reste: X.courage, max: X.courageMax, releve: X.releve } });
}
// ---------- les gains ----------
function donnerPerles(col, X, part, B) { const n = Math.max(1, Math.round(PERLES_LIEU(X.niveau) * part * B.perles)); col.perles += n; X.gains.perles += n; return n; }
function donnerEssences(col, X, f, n, B, rnd) { if (rnd() < B.essence) n++; col.essences[f] += n; X.gains.essences[f] = (X.gains.essences[f] || 0) + n; return n; }
function donnerXp(col, X, xp, B, b) { // l'équipe reçoit tout, les amis restés au camp la moitié
  for (const id of amis(col)) { const c = col.creatures[id], dans = X.equipe.includes(id), bol = (c.jouets || []).includes('bol') ? 1 + .15 * (col.jouets.bol || 0) : 1, n = gagnerXp(c, xp * B.xp * bol * (dans ? 1 : .5)); if (n) { X.gains.niveaux[id] = c.niveau; if (dans) b.niveaux[id] = c.niveau; } }
  X.gains.xp += Math.round(xp * B.xp); b.xp += Math.round(xp * B.xp);
}
const bilanVide = () => ({ perles: 0, essences: {}, xp: 0, niveaux: {}, dompteur: 0, rejoint: null, lieux: [], amitie: 0, but: 0, deja: false, medailles: [], coffre: null });
const plusEssence = (b, f, n) => { b.essences[f] = (b.essences[f] || 0) + n; };
// Fin d'une rencontre. Retourne le bilan pour l'écran; l'étape avance seulement si la créature est libre.
export function conclureRencontre(col, X, E, { rnd = Math.random, village = {} } = {}) {
  const B = E.B, b = bilanVide(), n = X.niveau, S = ESPECES[E.sauvage.espece], libre = E.fini === 'libre', s = sauvageDe(X);
  X.courage = E.courage; X.releve = E.releve; X.bonnes += E.bonnes; X.erreurs += E.erreurs; col.stats.bonnes += E.bonnes; col.stats.erreurs += E.erreurs; col.rencontres++;
  const calculs = E.bonnes + E.erreurs * .25; donnerXp(col, X, calculs * (4 + 2 * n) * .6 + (libre ? (8 + 5 * n) * SORTES[S.sorte].brume : 0), B, b); b.dompteur = gagnerXpDompteur(col, calculs * (4 + 2 * n) * .8 * B.xp);
  if (!libre) { X.fini = 'repli'; return b; }
  b.perles = donnerPerles(col, X, PART.rencontre * (s.bonus === 'perles' ? 2 : 1), B); plusEssence(b, S.famille, donnerEssences(col, X, S.famille, s.bonus === 'essences' ? 3 : 1, B, rnd));
  for (const id of X.equipe) { const c = col.creatures[id], m = medaille(c), br = (c.jouets || []).includes('brosse') ? [1, 1.5, 2, 3][col.jouets.brosse || 0] : 1; c.amitie = (c.amitie || 0) + br; if (medaille(c) > m) { b.medailles.push([id, medaille(c)]); X.gains.medailles.push([id, medaille(c)]); } }
  const id = E.sauvage.espece, c = col.creatures[id] = col.creatures[id] || { niveau: 1, xp: 0, amitie: 0, jouets: [] }; b.but = SORTES[S.sorte].amitie; b.deja = !!c.libre; c.vu = Math.max(c.vu || 1, niveauSauvage(n));
  if (!c.libre) {
    const avant = F.filter(f => !ouvert(col, f)); c.amitie = Math.min(b.but, c.amitie + 1 + (rnd() < B.amitie ? 1 : 0)); b.amitie = c.amitie;
    if (c.amitie >= b.but) { rejoindre(col, id, c.vu); b.rejoint = id; X.gains.amis.push(id); b.lieux = avant.filter(f => ouvert(col, f)); }
  }
  avancer(col, X, b, B, rnd); return b;
}
// Énigme : 3 manches, « etoiles » réussies. Feu de camp : le courage remonte, un peu plus si le problème est réussi.
export function conclureEnigme(col, X, etoiles, { rnd = Math.random, village = {} } = {}) {
  const B = bonusDe(col, village), b = bilanVide(); b.perles = donnerPerles(col, X, PART.enigme * (.25 + .25 * etoiles), B); plusEssence(b, X.lieu, donnerEssences(col, X, X.lieu, etoiles === 3 ? 2 : etoiles ? 1 : 0, B, rnd));
  b.dompteur = gagnerXpDompteur(col, etoiles * (6 + 2 * X.niveau) * B.xp); if (etoiles === 3) col.stats.enigmes++; X.bonnes += etoiles; X.erreurs += 3 - etoiles; avancer(col, X, b, B, rnd); return b;
}
export function conclureCamp(col, X, reussi, { rnd = Math.random, village = {} } = {}) {
  const B = bonusDe(col, village), b = bilanVide(), avant = X.courage; X.courage = Math.min(X.courageMax, Math.round(X.courage + X.courageMax * (B.repos + (reussi ? .15 : 0)))); b.courage = X.courage - avant;
  if (reussi) { b.dompteur = gagnerXpDompteur(col, (6 + 2 * X.niveau) * B.xp); X.bonnes++; } else X.erreurs++; avancer(col, X, b, B, rnd); return b;
}
function avancer(col, X, b, B, rnd) {
  X.etape++; X.chemin = null; if (X.etape < X.etapes.length) return;
  X.fini = 'reussie'; const avant = niveauOuvert(col, X.lieu); col.stats.expeditions++; col.sentier[X.lieu] = Math.min(11, Math.max(col.sentier[X.lieu], X.niveau + 1));
  b.coffre = { perles: donnerPerles(col, X, PART.coffre, B), essences: donnerEssences(col, X, X.lieu, 2, B, rnd), ouvre: niveauOuvert(col, X.lieu) > avant ? niveauOuvert(col, X.lieu) : 0 };
  b.dompteur += gagnerXpDompteur(col, (20 + 10 * X.niveau) * B.xp);
}
