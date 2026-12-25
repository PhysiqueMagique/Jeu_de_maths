// Le compagnon du héros : une petite créature apprivoisée sur l'île suit le héros dans l'aventure et l'aide une fois par région.
// Il faut un petit avec la médaille d'argent; l'effet grandit avec la médaille. L'affichage du bouton et les effets sur le combat sont dans index.html.
import { ESPECES, TOUTES } from './creatures.js';
import * as P from './progres.js';
export const RANG_COMPAGNON = 2; // médaille d'argent
export const POUVOIRS = { // n : 1 (argent), 2 (or), 3 (cristal)
  feu: { icone: '🔥', nom: 'Petite braise', valeur: n => 1.5 + .75 * n, texte: n => 'Met le monstre en feu (dégâts ' + ['', 'forts', 'très forts', 'énormes'][n] + ')' },
  eau: { icone: '💧', nom: 'Vague fraîche', valeur: n => .15 + .07 * n, texte: n => 'Redonne ' + Math.round((.15 + .07 * n) * 100) + ' % de tes PV' },
  plante: { icone: '🌿', nom: 'Bouclier de feuilles', valeur: n => n, texte: n => n > 1 ? 'Te protège des ' + n + ' prochains coups' : 'Te protège du prochain coup' },
  glace: { icone: '❄️', nom: 'Grand frisson', valeur: n => 2 + n, texte: n => 'Fige tous les monstres pendant ' + (2 + n) + ' secondes' },
  etoile: { icone: '⭐', nom: 'Vœu d’étoile', valeur: n => .25 * (n - 1), texte: n => 'Ta prochaine bonne réponse est un coup critique' + (n > 1 ? ' (+' + 25 * (n - 1) + ' %)' : '') },
};
export function outilsCompagnon({ O, col, nomMien, filtreMien }) {
  const petits = () => P.amis(col()).filter(id => ESPECES[id].sorte === 'petit'), rang = id => Math.max(0, P.medaille(col().creatures[id] || {}) - RANG_COMPAGNON + 1);
  // Tous les petits apprivoisés : { id, nom, image, filtre, pret, rang, medaille, reste (amitié qui manque), famille, P }
  const candidats = () => petits().map(id => { const c = col().creatures[id], n = rang(id); return { id, nom: nomMien(id), image: O.portrait(id, c.eveil), filtre: filtreMien(id), pret: n > 0, rang: n, medaille: P.MEDAILLES[P.medaille(c)], reste: Math.max(0, Math.ceil(P.MEDAILLES[RANG_COMPAGNON].des - (c.amitie || 0))), famille: ESPECES[id].famille, pouvoir: POUVOIRS[ESPECES[id].famille], couleur: TOUTES[ESPECES[id].famille].couleur }; });
  const compagnon = id => candidats().find(c => c.id === id && c.pret) || null;
  async function creer(id, taille = .92) { const e = !!col().creatures[id].eveil; await O.assurer([[id, e]]); return O.creer(id, -1, taille, e); }
  return { candidats, compagnon, creerCompagnon: creer, couleursDe: id => TOUTES[ESPECES[id].famille].couleurs };
}
