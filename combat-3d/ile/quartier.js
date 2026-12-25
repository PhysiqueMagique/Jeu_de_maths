// Les habitats du quartier des créatures (page du village) : nos amies s'y promènent, et l'une d'elles pose la question du jour.
// La pièce (image peinte, plancher, héros) est celle du village (index.html, PIECES); ici, seulement les créatures et la question.
import { ESPECES, SORTES, TOUTES } from './creatures.js';
import { question } from './calculs.js';
import * as P from './progres.js';
export const gainJour = n => n >= 5 ? 3 : n >= 3 ? 2 : 1; // essences de la question du jour, selon le niveau de l'habitat
export const aujourdhui = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
const MAX = 5, FACE = c => .47 + (c.e.sorte === 'gardien' ? .95 : .7); // angle de face d'une créature de notre côté (voir creer() dans creature3d.js)
export function outilsQuartier({ M, O, col, el, bt, poser, nomMien, filtreMien }) {
  let V = null; // l'habitat ouvert : { id, famille, n, sol, solPiece, l: créatures, bulle, … }
  const chez = f => P.amis(col()).filter(id => TOUTES[ESPECES[id].famille].familles.includes(f));
  const habitants = f => chez(f).map(id => ({ id, nom: nomMien(id), image: O.portrait(id, col().creatures[id].eveil), filtre: filtreMien(id) }));
  const questionFaite = id => (col().jour || {})[id] === aujourdhui();
  let choisis = [];
  function preparer(f, n) { // pendant que le héros entre : on choisit qui est à la maison et on charge les modèles
    const l = chez(f); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    let gros = 0; choisis = n ? l.filter(id => ESPECES[id].sorte !== 'gardien' && ESPECES[id].sorte !== 'rare' || gros++ < 2).slice(0, MAX) : []; O.assurer(choisis.map(id => [id, !!col().creatures[id].eveil])).catch(() => {});
  }
  const dedans = (S, u, v) => { let d = false; for (let i = 0, j = S.length - 1; i < S.length; j = i++) if ((S[i][1] > v) !== (S[j][1] > v) && u < (S[j][0] - S[i][0]) * (v - S[i][1]) / (S[j][1] - S[i][1]) + S[i][0]) d = !d; return d; };
  function place(c) { // un endroit libre du plancher (en fractions de l'image, puis dans le monde); les gros restent au fond
    const S = V.sol, us = S.map(p => p[0]), vs = S.map(p => p[1]), m = c && (c.lourd || c.e.sorte === 'rare') ? .13 : .07, a = Math.min(...us) + m, b = Math.max(...us) - m, h = Math.min(...vs), bas = c && c.lourd ? h + (Math.max(...vs) - h) * .45 : Math.max(...vs) - .01; let mieux = null, dm = -1;
    for (let k = 0; k < 24; k++) { const u = a + Math.random() * (b - a), v = h + Math.random() * (bas - h); if (!dedans(S, u, v)) continue; const p = V.solPiece(u, v), d = Math.min(9, ...V.l.filter(x => x.c !== c).map(x => (x.but || x.c.racine.position).distanceTo(p))); if (d > dm) { dm = d; mieux = p; } if (d > 1.1) break; }
    return mieux || V.solPiece((a + b) / 2, (h + bas) / 2);
  }
  async function entrer(id, famille, n, outils) {
    const moi = V = { id, famille, n, l: [], t: 0, ouverte: false, ...outils }; M.$boite().hidden = false; await O.assurer(choisis.map(k => [k, !!col().creatures[k].eveil])); if (V !== moi) return;
    for (const k of choisis) { const c = O.creer(k, -1, .86, !!col().creatures[k].eveil), p = place(c), o = V.ombre(Math.max(.7, c.r * 1.7), p.x, p.z); V.groupe.add(o); c.racine.position.copy(p); c.tour = -.6; V.l.push({ c, o, but: null, attente: 1 + Math.random() * 3, cap: FACE(c) - .6 }); }
    if (!V.l.length) { V.dire(n ? 'Personne n’habite encore ici. Tes futurs amis t’attendent dans ' + TOUTES[famille].lieu.replace(/^L/, 'l') + '!' : 'Au premier niveau, tes amis viendront s’installer ici.', 10); return; }
    V.l.forEach((x, i) => M.pause(.2 + .25 * i).then(() => { if (V === moi && !i) O.cri(x.c, 'salut', .8); })); if (!questionFaite(id)) bulle();
  }
  // La bulle « ? » suit la créature qui a une question; un clic l'ouvre
  function bulle() { const x = V.l[0]; V.qui = x; V.bulle = bt('❓<small>La question du jour</small>', 'q-jour', () => demander()); V.bulle.style.setProperty('--f', TOUTES[V.famille].couleur); M.$('dansIle').append(V.bulle); }
  async function demander() {
    const moi = V, x = V.qui, C = col(); if (V.ouverte) return; V.ouverte = true; V.bulle.hidden = true; x.but = null; x.attente = 9; O.cri(x.c, 'salut', .8);
    const bon = await poser(question(V.famille, P.niveauNotion(C, V.famille)), { titre: nomMien(x.c.id) + ' a une question', couleur: TOUTES[V.famille].couleur, icone: TOUTES[V.famille].icone }); if (V !== moi) return; V.ouverte = false; V.bulle.hidden = false;
    if (bon === null) return; if (!bon) { V.dire('Pas grave! ' + nomMien(x.c.id) + ' a une autre question pour toi.', 5); return; }
    const n = gainJour(V.n); C.essences[V.famille] += n; (C.jour ||= {})[V.id] = aujourdhui(); C.stats.jours = (C.stats.jours || 0) + 1; M.sauver(); V.bulle.remove(); V.bulle = null; M.son('enchante');
    V.dire('Bravo! ' + nomMien(x.c.id) + ' t’offre ' + (n > 1 ? n + ' essences' : 'une essence') + '. Reviens demain pour une nouvelle question!', 8); M.texte(O.centre(x.c, 1.2), '+' + n + ' ' + TOUTES[V.famille].icone, '#ffe27a', true);
    for (const y of V.l) { y.but = null; y.attente = 2.5; } V.l.forEach((y, i) => M.pause(.15 * i).then(() => { if (V === moi) O.geste(y.c, 'joie'); }));
  }
  function caresser(x) { if (x.occupe) return; const moi = V; x.occupe = true; x.but = null; x.attente = 2; for (let k = 0; k < 3; k++) M.pause(k * .18).then(() => { if (V === moi) M.texte(O.centre(x.c, 1.05), '💛', '#ffd84a', true); }); V.dire(nomMien(x.c.id) + ' est content' + (FEM(x.c.id) ? 'e' : '') + ' de te voir!', 3); O.geste(x.c, 'joie').then(() => { x.occupe = false; }); }
  let FEM = () => false; const accords = f => { FEM = f; };
  // Un clic dans la pièce : sur une créature? (x, y en % de l'écran)
  function toucher(x, y) {
    if (!V || !V.l.length) return false; let mieux = null, dm = 1; for (const o of V.l) { const a = M.versEcran(O.centre(o.c, .05)), b = M.versEcran(O.centre(o.c, 1)), h = Math.abs(a[1] - b[1]) || 1, d = Math.max(Math.abs(x - a[0]) / (h * .42), Math.abs(y - (a[1] + b[1]) / 2) / (h * .55)); if (d < dm) { dm = d; mieux = o; } }
    if (mieux) caresser(mieux); return !!mieux;
  }
  function animer(dt, heros) {
    if (!V) return; O.animer(dt);
    for (const x of V.l) {
      const c = x.c, p = c.racine.position; let cap = FACE(c) + (x.vers || 0), marche = 0;
      if (x.but && !x.occupe) {
        const dx = x.but.x - p.x, dz = x.but.z - p.z, d = Math.hypot(dx, dz), pas = dt * (c.lourd ? .75 : 1.05); cap = Math.atan2(dx, dz);
        if (d < pas || p.distanceTo(heros) < .75 && (dx * (heros.x - p.x) + dz * (heros.z - p.z)) > 0) { x.but = null; x.attente = 2 + Math.random() * 5; x.vers = -1.4 + Math.random() * 1.6 - FACE(c) + 1; } else { p.x += dx / d * pas; p.z += dz / d * pas; marche = 1; }
      } else if ((x.attente -= dt) < 0 && !x.occupe && !(V.ouverte && x === V.qui)) x.but = place(c);
      if (!x.occupe) { let d = (cap - x.cap) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; x.cap += d * (1 - Math.exp(-dt * 5)); c.tour = x.cap - FACE(c); c.marche = marche * .8; x.ph = (x.ph || 0) + dt * marche; c.saut = marche ? Math.abs(Math.sin(x.ph * (c.poser ? 15 : 7))) * c.h * (c.poser ? .02 : .14) : 0; }
      x.o.position.set(p.x, .012, p.z + .05);
    }
    if (V.bulle && !V.bulle.hidden) { const [a, b] = M.versEcran(O.centre(V.qui.c, 1.12)); V.bulle.style.left = Math.max(9, Math.min(91, a)) + '%'; V.bulle.style.top = Math.max(16, b) + '%'; }
  }
  const fermer = () => { if (V && V.bulle) V.bulle.remove(); if (V) V.bulle = null; };
  function quitter() { if (!V) return; fermer(); V.l.forEach(x => O.retirer(x.c)); V = null; choisis = []; M.$('dansIle').innerHTML = ''; M.$boite().hidden = M.mode() !== 'ile'; }
  return { accords, habitants, habitantsDe: chez, questionFaite, gainJour, preparerHabitat: preparer, entrerHabitat: entrer, animerHabitat: animer, fermerHabitat: fermer, quitterHabitat: quitter, toucherHabitat: toucher, questionOuverte: () => !!(V && V.ouverte), habitat: () => V };
}
