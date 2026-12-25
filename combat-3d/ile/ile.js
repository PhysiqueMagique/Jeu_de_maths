// L'île des dompteurs : le camp, la carte, l'expédition en 6 étapes et la rencontre d'apprivoisement. Chargé seulement quand on y va (ouvrirIle dans index.html).
import { FAMILLES, ESPECES, SORTES, TOUTES, FEMININS, ouvert, forte, deF, ficheDe, nomDe, motsDe, DOMPTEURS, DEPARTS } from './creatures.js';
import { NOTIONS, texteReponse, juste } from './calculs.js';
import { membres } from './rencontre.js';
import * as P from './progres.js';
import * as X from './expedition.js';
import { enigme, probleme, TITRES } from './enigmes.js';
import { jouerEnigme } from './enigmes-vue.js';
import { pagesCamp, prix, deM } from './camp.js';
import { creerCinematique, ARRIVEE, ENVOL, AVANT_COEUR, FIN } from './cinematique.js';
import { outils3d } from './creature3d.js';
import { outilsDompteur } from './dompteur.js';
import { outilsNavire } from './navire.js';
import { outilsQuartier } from './quartier.js';
import { outilsCompagnon } from './compagnon.js';
import { outilsAlbum } from './album.js';

export function creerIle(M) {
  const { $, THREE, son, tween, pause } = M, O = outils3d(M), D = outilsDompteur(M), N = outilsNavire(M);
  if (!$('cssIle')) { const l = document.createElement('link'); l.id = 'cssIle'; l.rel = 'stylesheet'; l.href = './ile/ile.css'; document.head.appendChild(l); }
  const col = () => { const e = M.etat; if (!e.ile || typeof e.ile !== 'object') e.ile = P.COLLECTION_NEUVE(); return P.completer(e.ile); }, village = () => M.batiments(), IMG = './ile/images/';
  const el = (tag, cls, html) => { const x = document.createElement(tag); if (cls) x.className = cls; if (html !== undefined) x.innerHTML = html; return x; };
  const bt = (html, cls, f) => { const b = el('button', cls, html); b.type = 'button'; b.onclick = f; return b; };
  const AMARRE = { x: -3.2, y: 1.4, z: -12, taille: 4.15, cap: .35 }, VUE_CAMP = { pos: new THREE.Vector3(0, 1.95, 8.6), cible: new THREE.Vector3(0, .95, 0) }, VUE_R = { pos: new THREE.Vector3(0, 2.7, 9.9), cible: new THREE.Vector3(0, .35, 0) }, VUE_Q = { pos: new THREE.Vector3(0, 2.5, 12.2), cible: new THREE.Vector3(0, -.75, 0) };
  let actif = false, equipe3d = [], moi = null, duo = [], sauvage = null, visiteur = null, brume = null, E = null, sentier = 'feu', niveauS = 1, jeton = 0, occupe = false, surCarte = false, auto = null, feu = null; // auto : ce que fait la touche Entrée; feu : le feu de camp
  const scene3 = M.scene, perlesVol = []; let coffre = null, touchesE = null, enigmeX = null; // touchesE : le clavier de l'énigme ouverte
  const ui = () => $('dansIle'), enc = () => $('encIle');

  // La musique : le camp, puis une pièce par lieu. Chaque lieu a une 2e couche (tambours) qui entre pendant les rencontres.
  const mus = f => f === 'brume' ? 'ile-coeur' : 'ile-' + f;
  function musiqueCamp() { M.musique('ile-camp', 1.6); M.oublierMusiques(['ile-camp', 'ile-libre', 'ile-ami', 'ile-eveil']); }
  function musiqueLieu(f) { const n = mus(f); M.musique(n, 1.8, n + '-r'); M.oublierMusiques([n, n + '-r', 'ile-camp', 'ile-libre', 'ile-ami']); ['ile-libre', 'ile-ami'].forEach(M.prechargerMusique); }
  let nJingle = 0; function jingle(n, d) { const moi = ++nJingle; M.volumeMusique(.22, .25); M.fanfare(n); setTimeout(() => { if (moi === nJingle) M.volumeMusique(1, 1.5); }, d * 1000); } // la musique baisse le temps de la fanfare
  // Les modèles 3D sont chargés juste avant de servir : [espèce, éveillée?]
  O.brille = id => !!(col().creatures[id] || {}).brille; // les amies scintillantes gardent leur couleur partout
  const formes = ids => ids.map(id => [id, !!(col().creatures[id] || {}).eveil]), nomMien = id => nomDe(id, (col().creatures[id] || {}).eveil);
  const assurerEquipe = () => { const l = membres(col(), 1).map(m => m.espece); return O.assurer([...formes(l.length ? l : DEPARTS), ...(col().finale ? ['brumaro'] : [])]); };
  // ---------- entrée et sortie ----------
  async function entrer() {
    actif = true; const j = ++jeton; ui().innerHTML = ''; enc().innerHTML = '<p class="expl">Le navire approche de l’île…</p>'; enc().classList.remove('cache');
    M.heros(false); await Promise.all([assurerEquipe(), ...Object.keys(DOMPTEURS).map(D.charger), N.charger(col().cercle)]); if (j !== jeton) return;
    if (col().histoire) accueil(); else pageHistoire(accueil);
  }
  const accueil = () => { if (!DOMPTEURS[col().dompteur]) pageDompteur(); else if (!membres(col(), 1).length) pageDepart(); else pageCamp(); };
  // La cinématique de l'arrivée : à la première visite, puis sur demande (page « Qui es-tu? »)
  const cine = creerCinematique({ M, O, D, N, el, bt, THREE, equipe: () => formes(membres(col(), 1).map(m => m.espece)), dompteur: () => DOMPTEURS[col().dompteur] && col().dompteur, boite: () => $('uiIle'), scene: (t, v, c) => scene(t, v, c), vider: () => { vider(); placerMoi(false); } });
  async function pageHistoire(apres) {
    const j = ++jeton; ui().innerHTML = ''; enc().innerHTML = ''; auto = null; touchesE = ev => cine.touche(ev); await cine.jouer(ARRIVEE); if (j !== jeton) return; touchesE = null; col().histoire = true; M.sauver(); apres(); cine.fondre();
  }
  // Le personnage du joueur : placé (ou caché) à chaque page
  function placerMoi(visible, x = 0, z = 0, rot = 0) { if (!visible) { D.retirer(moi); moi = null; return; } if (moi && moi.id !== col().dompteur) { D.retirer(moi); moi = null; } if (!moi) moi = D.creer(col().dompteur); moi.racine.position.set(x, 0, z); moi.racine.rotation.y = rot; moi.pasCible = 0; }
  function vider() { Q = null; duo.forEach(D.retirer); duo = []; equipe3d.forEach(O.retirer); equipe3d = []; O.retirer(sauvage); sauvage = null; O.retirer(visiteur); visiteur = null; if (brume) brume.retirer(); brume = null; eteindre(); if (coffre) scene3.remove(coffre); coffre = null; for (const p of perlesVol.splice(0)) scene3.remove(p.m); N.vider(); }
  function quitter() { album.fermerAlbum(); if (!actif) return; actif = false; surCarte = false; auto = null; touchesE = null; Q = null; jeton++; cine.arreter(); vider(); placerMoi(false); M.heros(true); E = null; occupe = false; ui().innerHTML = ''; M.zone.classList.remove('en-rencontre'); }
  function scene(theme, vue, cadre) { M.decor(theme, true); M.vue(vue); M.cadre(cadre); enc().classList.toggle('cache', !cadre); M.zone.classList.toggle('en-rencontre', !cadre); }

  // ---------- revoir les vidéos (0.60.4) ----------
  // Une vidéo se débloque quand l'histoire est rendue là : on peut donc voir celle qu'on a passée ou manquée. vue : est-ce débloqué? navire : il faut les modèles du navire.
  const HISTOIRE = './ile/images/histoire/', VIDEOS = [
    { S: ARRIVEE, titre: 'L’arrivée sur l’île', mots: 'D’où vient la brume du chaos?', image: HISTOIRE + 'ile-matin.webp', vue: () => true },
    { S: ENVOL[2], titre: 'Le navire vole!', mots: 'Le vieux navire est réparé, et il s’envole.', image: IMG + 'navire-2.webp', navire: true, vue: C => C.cercle > 1, indice: 'Répare le navire volant.' },
    { S: ENVOL[3], titre: 'Le navire magnifique', mots: 'Il monte plus haut que la brume!', image: IMG + 'navire-3.webp', navire: true, vue: C => C.cercle > 2, indice: 'Rends le navire magnifique.' },
    { S: AVANT_COEUR, titre: 'Là-haut, sur un nuage', mots: 'Qui pleure au cœur de la brume?', image: HISTOIRE + 'brumaro-seul.webp', vue: C => C.finale || C.voiles > 0 || !!(C.expedition && C.expedition.finale), indice: 'Monte au cœur de la brume.' },
    { S: FIN, titre: 'La grande fête', mots: 'La brume a quitté l’île.', image: HISTOIRE + 'fete.webp', vue: C => C.finale, indice: 'Fais partir la brume pour toujours.' },
  ];
  const videosVues = () => VIDEOS.filter(v => v.vue(col())).length;
  async function revoir(v, apres, bouton) { // bouton : le texte du dernier bouton (il ne mène pas au même endroit que la première fois)
    const j = ++jeton; surCarte = false; auto = null; if (v.navire) await Promise.all([2, 3].map(c => N.charger(c).catch(() => null))); if (j !== jeton) return;
    touchesE = ev => cine.touche(ev); ui().innerHTML = ''; enc().innerHTML = ''; scene('plage', VUE_CAMP, 0); await cine.jouer(bouton ? v.S.map(s => s.bouton ? { ...s, bouton } : s) : v.S); if (j !== jeton) return; touchesE = null; apres(); cine.fondre();
  }
  function pageVideos() {
    sceneCamp(); placerEquipe(); const Z = enc(), l = el('div', 'departs videos'); Z.innerHTML = ''; Z.scrollTop = 0; Z.append(el('div', 'tete-panneau', '<h2>🎬 Les vidéos de l’île</h2>'), el('p', 'expl', 'Clique sur une vidéo pour la regarder. Les autres arrivent avec la suite de l’histoire!'));
    for (const v of VIDEOS) {
      const ok = v.vue(col()), b = bt((ok ? '<img alt="">' : '<i class="cadenas">🔒</i>') + '<span><b>' + (ok ? v.titre : '???') + '</b><small>' + (ok ? v.mots : v.indice) + '</small></span>', 'depart video', () => { son('piece'); revoir(v, pageVideos, '🎬 Retour aux vidéos'); }); b.style.setProperty('--f', '#ffd98a'); b.disabled = !ok; if (ok) b.querySelector('img').src = v.image; l.append(b);
    }
    Z.append(l, bt('← Retour au camp', '', () => { son('piece'); pageCamp(); }));
  }

  // ---------- choisir son personnage ----------
  function pageDompteur() {
    scene('plage', VUE_CAMP, .43); vider(); placerMoi(false); ui().innerHTML = '';
    duo = Object.keys(DOMPTEURS).map((id, i) => { const d = D.creer(id); d.racine.position.set(-.95 + i * 1.9, 0, .5); d.racine.rotation.y = .22 - i * .44; return d; });
    const Z = enc(), deja = membres(col(), 1).length; Z.innerHTML = ''; Z.append(el('div', 'tete-panneau', '<h2>🧭 Qui es-tu?</h2>'), el('p', 'expl', 'Choisis ton personnage pour explorer l’île des élémentaires.')); const l = el('div', 'departs');
    Object.entries(DOMPTEURS).forEach(([id, X], i) => {
      const b = bt('<img alt=""><span><b>' + X.nom + '</b><small>' + X.mots + '</small></span>', 'depart dompteur', () => { son('enchante'); col().dompteur = id; M.sauver(); if (deja) pageCamp(); else pageDepart(); }); b.style.setProperty('--f', ['#f08a72', '#4aa8a8'][i]); b.querySelector('img').src = X.image; l.append(b);
      b.onmouseenter = b.onfocus = () => { const d = duo[i]; if (d && !d.fete) { d.fete = true; D.geste(d, 'joie').then(() => { d.fete = false; }); } };
    }); Z.append(l); if (deja) Z.append(bt('← Retour au camp', '', () => pageCamp())); Z.append(bt('🎬 Revoir l’histoire', 'revoir-histoire', () => { son('piece'); pageHistoire(pageDompteur); }));
  }

  // ---------- premier ami ----------
  async function pageDepart() {
    const j = ++jeton; await O.assurer(DEPARTS); if (j !== jeton) return; scene('plage', VUE_CAMP, .43); vider(); ui().innerHTML = '';
    DEPARTS.forEach((id, i) => { if (!O.pret(id)) return; const c = O.creer(id, -1); c.racine.position.set(-1.75 + i * 1.75, 0, .2); equipe3d.push(c); }); placerMoi(false);
    const Z = enc(); Z.innerHTML = ''; Z.append(el('div', 'tete-panneau', '<h2>🏝️ L’île des élémentaires</h2>'), el('p', 'expl', 'Une brume étrange rend les créatures tristes. Choisis ton premier ami pour les aider!'));
    const l = el('div', 'departs');
    for (const id of DEPARTS) {
      const e = ESPECES[id], F = FAMILLES[e.famille], b = bt('', 'depart', () => { son('enchante'); P.rejoindre(col(), id, 3); M.sauver(); sentier = F.bat.find(f => ouvert(col(), f)) || 'feu'; pageCamp(id); }); b.style.setProperty('--f', F.couleur);
      b.innerHTML = '<img alt=""><span><b>' + e.nom + '</b><i>' + F.icone + ' ' + F.nom + ' · ' + F.notion + '</i><small>' + e.mots + '</small></span>'; b.querySelector('img').src = O.portrait(id); l.append(b);
      b.onmouseenter = b.onfocus = () => { const c = equipe3d[DEPARTS.indexOf(id)]; if (c && !c.fete) { c.fete = true; O.geste(c, 'joie').then(() => c.fete = false); } };
    }
    Z.append(l);
  }

  // ---------- le camp (les pages sont dans camp.js) ----------
  const annoncerDemandes = l => { for (const d of l || []) M.annoncer('📜 Demande réussie!', P.DEMANDES[d.type].texte(d)); }, mienne = (im, id) => { im.style.filter = O.filtre(id, (col().creatures[id] || {}).brille); return im; };
  const camp = pagesCamp({ annoncer: M.annoncer, el, bt, son, col, sauver: () => M.sauver(), O, enc, changer: () => { son('piece'); pageDompteur(); }, placerEquipe: () => placerEquipe(), feter: id => { const c = equipe3d.find(x => x.id === id); if (c) O.geste(c, 'joie'); }, eveiller: id => pageEveil(id) });
  function sceneCamp() { jeton++; E = null; occupe = false; surCarte = false; auto = null; touchesE = null; vider(); ui().innerHTML = ''; scene('plage', VUE_CAMP, .43); placerMoi(true, -2.15, -.55, .5); musiqueCamp(); amarrer(); }
  function pageCamp(fete) {
    const C = col(); sceneCamp();
    placerEquipe().then(() => { if (!fete) return; const c = equipe3d.find(x => x.id === fete); if (c) O.geste(c, 'joie'); if (moi) D.geste(moi, 'joie'); });
    camp.afficher({ image: DOMPTEURS[C.dompteur].image, choisie: fete || null, haut: true, bas: () => {
      const R = C.expedition, Z = el('div', 'bas-camp'); if (R && R.fini) C.expedition = null;
      if (R && !R.fini) Z.append(bt('🧭 Reprendre l’expédition<small>' + TOUTES[R.lieu].lieu + (R.tempete ? ' · 🌪️ vague ' + R.vague : R.finale ? '' : ', niveau ' + R.niveau + ' · étape ' + (R.etape + 1) + ' sur 6') + '</small>', 'principal explorer', () => { son('piece'); reprendre(); }), bt('Choisir une autre destination', 'autre', () => { son('piece'); pageCarte(); }));
      else Z.append(bt('🗺️ Explorer l’île', 'principal explorer', () => { son('piece'); pageCarte(); })); const A = album.compteAlbum(), l2 = el('div', 'trois-l'); l2.append(bt('📖 Album<small>' + A.amis + ' sur ' + A.total + '</small>', 'autre', () => { son('piece'); album.ouvrirAlbum(); }), bt('🏡 Habitats<small>au village</small>', 'autre', () => { son('piece'); M.allerQuartier(); }), bt('🎬 Vidéos<small>' + videosVues() + ' sur ' + VIDEOS.length + '</small>', 'autre', () => { son('piece'); pageVideos(); })); Z.append(l2); return Z;
    } });
  }
  // Le navire réparé flotte derrière le camp (son modèle arrive un peu plus tard s'il vient d'être réparé)
  function amarrer() { const j = jeton, c = col().cercle; if (c > 1) N.charger(c).then(() => { if (j === jeton && actif && !surCarte) N.creer(c, AMARRE); }).catch(() => {}); }
  let tourE = 0;
  async function placerEquipe() {
    const j = jeton, n = ++tourE; await assurerEquipe(); if (j !== jeton || n !== tourE || !actif || surCarte) return; // la page a changé pendant le chargement
    if (col().finale && !visiteur) { visiteur = O.creer('brumaro', 1, .82); visiteur.racine.position.set(-.75, 0, -3.6); } // Brumaro n'est plus tout seul : il habite au camp
    equipe3d.forEach(O.retirer); equipe3d = ranger(membres(col(), 1), { 1: [[.1, .2]], 2: [[.75, -.7], [-.6, .55]], 3: [[.4, -1.15], [-.85, .6], [1.3, .75]] }, (c, x, z) => c.racine.position.set(x, 0, z));
  }
  // Les places vont du fond vers l'avant : le plus gros derrière, les petits devant, pour voir tout le monde
  function ranger(l, places, poser) {
    const gros = l.filter(m => ESPECES[m.espece].sorte === 'gardien').length, ordre = l.map((_, i) => i).sort((a, b) => SORTES[ESPECES[l[b].espece].sorte].taille - SORTES[ESPECES[l[a].espece].sorte].taille), Pl = places[l.length] || [];
    return l.map((m, i) => { const c = O.creer(m.espece, -1, [1, 1, .82, .72][gros], m.eveil), [x, z] = Pl[ordre.indexOf(i)]; poser(c, x, z); return c; });
  }

  // ---------- l'éveil : la créature brille de plus en plus fort, puis prend sa grande forme ----------
  async function pageEveil(id) {
    const j = ++jeton, C = col(), e = ESPECES[id], F = FAMILLES[e.famille], avant = e.nom; if (!(P.eveilDe(C, id) || {}).pret) return; occupe = true; await O.assurer([id, [id, true]]); if (j !== jeton || !P.eveiller(C, id)) return; M.sauver(); M.prechargerMusique('ile-eveil'); vider(); ui().innerHTML = ''; scene('plage', VUE_R, 0); placerMoi(true, -2.9, -.4, Math.PI / 2 - .5); ui().append(el('div', 'annonce haut', ''));
    let c = O.creer(id, -1); equipe3d = [c]; c.racine.position.set(.3, 0, .3); const p = () => O.centre(c, .5), pluie = (n, v) => M.etincelles(p(), [0xffffff, ...F.couleurs], n, v); annonce(avant + ' s’éveille…'); son('enchante'); await O.geste(c, 'joie'); if (j !== jeton) return; annonce('');
    for (let k = 0; k < 4; k++) { son('pulsation', k); M.onde(c.racine.position, F.couleurs[1], 2.5 + k); pluie(10 + 6 * k, 2.5 + k * .6); await tween(.62 - k * .1, q => { c.flash = (.25 + .3 * k) * (1 + Math.sin(q * Math.PI)); c.ecrase = 1 + (.05 + .03 * k) * Math.sin(q * Math.PI * 2); c.saut = .05 * k + .06 * Math.sin(q * Math.PI); }); if (j !== jeton) return; }
    await tween(.45, q => { c.flash = 1.6 + 3 * q; c.ecrase = 1 + .16 * q; }); if (j !== jeton) return; M.flash(.7); son('brumeLibre'); O.retirer(c); c = O.creer(id, -1, 1, true); equipe3d = [c]; c.racine.position.set(.3, 0, .3); c.flash = 3; pluie(46, 5.5); M.onde(c.racine.position, 0xffffff, 8); M.eclairLumineux(p(), F.couleurs[1], 40, 9, .9); jingle('ile-eveil', 8);
    await pause(.35); if (j !== jeton) return; O.geste(c, 'joie'); D.geste(moi, 'joie'); await pause(1.5); if (j !== jeton) return;
    const B = boite(F.couleur, '<h2>' + avant + ' est devenu' + accordE(id) + ' ' + nomDe(id, true) + '!</h2><p>' + motsDe(id, true) + '</p><p class="petit">💪 Sa force augmente de ' + P.FORCE_EVEIL * 100 + ' %, et ses calculs restent les mêmes.</p>', el('span'), [bt('Génial!', 'principal', () => { son('piece'); pageCamp(id); })]); B.classList.add('eveil-b'); // en bas, pour bien voir la nouvelle forme
  }

  // ---------- la carte de l'île : on choisit un lieu et un niveau; le navire ouvre les cercles suivants ----------
  function pageCarte() {
    const j = ++jeton, C = col(); vider(); scene('plage', VUE_CAMP, 0); placerMoi(false); surCarte = true; auto = null; musiqueCamp();
    for (const F of Object.values(FAMILLES)) M.prechargerDecor(F.decor); // les décors arrivent pendant qu'on choisit
    if (!ouvert(C, sentier)) sentier = 'feu'; niveauS = 99;
    const U = ui(); U.innerHTML = ''; const Z = el('div', 'carte-ile'), I = el('div', 'carte-fond'); Z.append(I);
    I.append(bt('⛺<span>Le camp</span>', 'point camp', () => { if (j === jeton) pageCamp(); })); I.lastChild.style.cssText = 'left:48.5%;top:75%';
    for (const [f, F] of Object.entries(FAMILLES)) {
      if (!ouvert(C, f)) { const d = el('div', 'ferme', '<i></i><i></i><i></i><b>' + F.icone + ' ???<small>' + F.amis + ' amis au camp</small></b>'); d.title = 'La brume se lèvera quand ' + F.amis + ' amis seront au camp'; d.style.cssText = 'left:' + F.carte[0] + '%;top:' + F.carte[1] + '%'; I.append(d); continue; }
      const mx = P.CERCLES[C.cercle].max, fini = C.sentier[f] > mx, b = bt(F.icone + '<span>' + F.lieu + '</span><small>' + (fini ? '✔ niveau ' + mx + ' réussi' : 'niveau ' + P.niveauOuvert(C, f)) + '</small>', 'point' + (fini ? ' fini' : ''), () => { son('piece'); sentier = f; niveauS = 99; M.prechargerMusique(mus(f)); M.prechargerMusique(mus(f) + '-r'); afficherLieu(); }); b.dataset.f = f; b.style.cssText = 'left:' + F.carte[0] + '%;top:' + F.carte[1] + '%;--f:' + F.couleur; I.append(b);
    }
    const FB = TOUTES.brume, ouvre = P.finalePrete(C), place = 'left:' + FB.carte[0] + '%;top:' + FB.carte[1] + '%;--f:' + FB.couleur; // la finale se montre dès le troisième cercle
    if (ouvre || C.finale) { const b = bt(FB.icone + '<span>' + FB.lieu + '</span><small>' + (C.finale ? '✔ Brumaro est libre' : C.voiles ? 'Cristaux allumés : ' + C.voiles + ' sur 5' : 'La grande finale!') + '</small>', 'point coeur' + (C.finale ? ' fini' : ''), () => { son('piece'); pageCoeur(); }); b.style.cssText = place; I.append(b); }
    else if (C.cercle === 3) { const n = P.lieuxFinis(C).length, d = el('div', 'ferme', '<i></i><i></i><i></i><b>' + FB.icone + ' ???<small>Niveau 10 réussi dans ' + n + ' lieu' + (n > 1 ? 'x' : '') + ' sur 4</small></b>'); d.style.cssText = place; I.append(d); }
    if (C.finale) { const b = bt('🌪️<span>La tempête sans fin</span><small>' + (C.tempete.record ? 'Record : vague ' + C.tempete.record : 'Jusqu’où iras-tu?') + '</small>', 'point tempete', () => { son('piece'); pageTempete(); }); b.style.cssText = 'left:87%;top:22%;--f:#9fb4e8'; I.append(b); }
    const pret = P.navirePret(C), nav = bt('<img alt="" src="' + IMG + 'navire-' + C.cercle + '.webp"><b>Le navire</b>', 'navire' + (pret ? ' pret' : ''), () => { son('piece'); pageNavire(); }); nav.style.cssText = 'left:9.5%;top:33%'; I.append(nav);
    Z.append(el('div', 'lieu', '')); U.append(Z); afficherLieu();
  }
  function afficherLieu() {
    const F = FAMILLES[sentier], C = col(), Z = dans('.lieu'), mx = P.niveauOuvert(C, sentier); niveauS = Math.max(1, Math.min(mx, niveauS)); Z.innerHTML = ''; Z.style.setProperty('--f', F.couleur);
    ui().querySelectorAll('.point').forEach(b => b.classList.toggle('actif', b.dataset.f === sentier));
    const forts = membres(C, 1).filter(m => forte(ESPECES[m.espece].famille, sentier)).map(m => nomMien(m.espece)), g = el('div', 'l-qui'), gardien = niveauS % 5 === 0;
    for (const id of Object.keys(ESPECES).filter(k => ESPECES[k].famille === sentier || (niveauS >= 7 && ESPECES[k].sorte === 'rare' && TOUTES[ESPECES[k].famille].familles.includes(sentier)))) { const c = C.creatures[id], im = el('img', c ? '' : 'inconnu'); im.alt = im.title = c ? nomMien(id) + (c.libre ? '' : ' (' + c.amitie + ' / ' + SORTES[ESPECES[id].sorte].amitie + ')') : '???'; im.src = O.portrait(id, c && c.eveil); if (!c || !c.libre) im.classList.add('pas-ami'); g.append(im); }
    const t = el('div', 'l-texte', '<b>' + F.icone + ' ' + F.lieu + '</b><small>' + NOTIONS[sentier][niveauS - 1] + (gardien ? ' · <strong>👑 Le gardien t’attend!</strong>' : '') + '</small><small>' + (forts.length ? '✨ ' + forts.join(', ').replace(/, ([^,]*)$/, ' et $1') + (forts.length > 1 ? ' seront super efficaces' : ' sera super efficace') + ' ici' : '💡 Une créature ' + Object.values(FAMILLES).filter(Y => Y.bat.includes(sentier)).map(deF).join(' ou ') + ' serait super efficace ici') + '</small>');
    const n = el('div', 'l-niv'), a = bt('−', '', () => { niveauS--; afficherLieu(); }), z = bt('+', '', () => { niveauS++; afficherLieu(); }); a.disabled = niveauS <= 1; z.disabled = niveauS >= mx; a.setAttribute('aria-label', 'Plus facile'); z.setAttribute('aria-label', 'Plus difficile'); n.append(a, el('div', '', '<small>Niveau</small><b>' + niveauS + ' / ' + mx + '</b>'), z);
    Z.append(g, t, n, bt('🧭 Partir!', 'principal partir', () => { const R = C.expedition, go = () => { surCarte = false; X.creerExpedition(C, sentier, niveauS, { village: village() }); M.sauver(); reprendre(); }; if (R && !R.fini) M.montrerMessage('Tu as déjà une expédition commencée. Partir ailleurs? Tu gardes tout ce que tu as gagné.', [['Partir ailleurs', go, true], ['Reprendre l’autre', () => { surCarte = false; reprendre(); }]]); else go(); }));
  }
  // Le cœur de la brume : la grande finale
  function pageCoeur() {
    const C = col(), F = TOUTES.brume, B = el('div', 'bilan navire-p coeur-p'), eq = membres(C, 1), s = el('div', 'boutons'), rang = X.VOILES.map((f, i) => '<img alt="" class="' + (C.finale || i < C.voiles ? 'a' : '') + '" src="' + IMG + 'essence-' + f + '.webp">').join(''); B.style.setProperty('--f', F.couleur);
    B.innerHTML = '<h2>' + F.icone + ' ' + F.lieu + '</h2><div class="cristaux">' + rang + '</div>' + (C.finale ? '<p>Brumaro n’est plus jamais seul. Tu peux revivre la grande finale quand tu veux.</p>' : '<p>Tout en haut de l’île, quelqu’un pleure. Ses larmes sont devenues la brume.</p><p>Cinq cristaux à allumer, un par famille. <b>Les calculs changent à chaque cristal</b>, et un cristal allumé le reste pour toujours.</p>') + '<p class="petit">Ton équipe : ' + eq.map(m => nomMien(m.espece) + ' (niv. ' + m.niveau + ')').join(', ') + '</p>';
    s.append(bt('Fermer', '', () => B.remove())); if (C.finale) s.append(bt('🎬 Revoir la fin', '', () => { son('piece'); pageHistoireCoeur(FIN, () => { pageCarte(); }); }));
    s.append(bt(C.finale ? 'Rejouer' : C.voiles ? 'Continuer ➜' : 'On y va! ➜', 'principal', () => {
      const R = C.expedition, go = () => { surCarte = false; const debut = !C.voiles; X.creerFinale(C, { village: village() }); M.sauver(); if (debut) pageHistoireCoeur(AVANT_COEUR, () => reprendre()); else reprendre(); };
      son('piece'); if (R && !R.fini && !R.finale) M.montrerMessage('Tu as une expédition commencée. La laisser pour monter au cœur de la brume? Tu gardes tout ce que tu as gagné.', [['Monter', go, true], ['Rester ici', () => {}]]); else go();
    })); B.append(s); dans('.carte-ile').append(B);
  }
  // La tempête sans fin : après la finale, des vagues de plus en plus fortes
  function pageTempete() {
    const C = col(), T = C.tempete, B = el('div', 'bilan navire-p coeur-p'), s = el('div', 'boutons'), R = C.expedition, recs = M.recordsTempete(); B.style.setProperty('--f', '#9fb4e8');
    B.innerHTML = '<h2>🌪️ La tempête sans fin</h2><p>Un dernier vent de brume tourne au large. Il emporte des créatures, <b>vague après vague</b>, de plus en plus fort.</p><p>Toutes les 5 vagues : un gardien éveillé, un coffre, un feu de camp et un nouveau lieu. Combien de vagues passeras-tu avant de devoir rentrer?</p><p class="petit">Ton équipe : ' + membres(C, 1).map(m => nomMien(m.espece) + ' (niv. ' + m.niveau + ')').join(', ') + '</p>';
    if (recs.length) { const l = el('div', 'records-t'); recs.slice(0, 5).forEach((r, i) => { const x = el('span', '', ['🥇', '🥈', '🥉', '4.', '5.'][i] + ' <b></b> vague ' + r.record); x.querySelector('b').textContent = r.nom; x.querySelector('b').style.color = r.couleur; l.append(x); }); B.append(l); }
    const partir = () => { surCarte = false; X.creerTempete(C, { village: village() }); M.sauver(); reprendre(); };
    s.append(bt('Fermer', '', () => B.remove()), bt('On y va! ➜', 'principal', () => { son('piece'); if (R && !R.fini) M.montrerMessage(R.tempete ? 'Tu es déjà à la vague ' + R.vague + ' de la tempête. Recommencer à la vague 1?' : 'Tu as une expédition commencée. La laisser pour affronter la tempête? Tu gardes tout ce que tu as gagné.', [[R.tempete ? 'Continuer la vague ' + R.vague : 'Rester ici', () => { if (R.tempete) { surCarte = false; reprendre(); } }, !!R.tempete], [R.tempete ? 'Recommencer' : 'Affronter la tempête', partir, !R.tempete]]); else partir(); })); B.append(s); dans('.carte-ile').append(B);
  }
  async function pageHistoireCoeur(S, apres) { const j = ++jeton; surCarte = false; auto = null; ui().innerHTML = ''; touchesE = ev => cine.touche(ev); await cine.jouer(S); if (j !== jeton) return; touchesE = null; apres(); cine.fondre(); }
  // Le navire : réparé, il vole au-dessus de la brume et ouvre les niveaux suivants dans toute l'île
  function pageNavire() {
    const C = col(), c = C.cercle, B = el('div', 'bilan navire-p'), fermer = () => B.remove(); B.style.setProperty('--f', '#ffd98a');
    if (c === 3) B.innerHTML = '<img alt="" src="' + IMG + 'navire-3.webp"><h2>Le navire est magnifique!</h2><p>Toute l’île est ouverte, jusqu’au niveau 10.</p>';
    else {
      const mx = P.CERCLES[c].max, n = P.lieuxFinis(C).length, cout = P.PRIX_NAVIRE[c]; B.innerHTML = '<img alt="" src="' + IMG + 'navire-' + c + '.webp"><h2>' + (c === 1 ? 'Un vieux navire volant' : 'Il vole! Mais la brume est encore haute') + '</h2><p>' + (c === 1 ? 'Réparé' : 'Magnifique') + ', il passera au-dessus de la brume et ouvrira les niveaux ' + (mx + 1) + ' à ' + P.CERCLES[c + 1].max + ' partout dans l’île.</p>' +
        '<ul class="buts"><li class="' + (n >= 4 ? 'ok' : '') + '"><span>Niveau ' + mx + ' réussi dans 4 lieux</span> <b>' + Math.min(4, n) + ' / 4</b></li><li class="' + (C.perles >= cout ? 'ok' : '') + '"><span>Le bois et les voiles</span> ' + prix(cout) + '</li></ul><p class="tu-as">Tu as ' + prix(C.perles) + '</p>';
    }
    const s = el('div', 'boutons'); s.append(bt('Fermer', '', fermer)); if (c > 1) s.append(bt('🎬 Revoir la vidéo', '', () => { son('piece'); revoir(VIDEOS[c - 1], () => pageCarte()); })); if (c < 3) { const b = bt('🔨 Réparer le navire', 'principal', async () => { if (!P.reparerNavire(C)) return; M.sauver(); M.fanfare('victoire'); b.disabled = true; pageEnvol(); }); b.disabled = !P.navirePret(C) || C.perles < P.PRIX_NAVIRE[c]; s.append(b); }
    B.append(s); dans('.carte-ile').append(B);
  }

  async function pageEnvol() { // le navire vient d'être réparé : il s'envole, et la carte s'ouvre un peu plus
    const j = ++jeton, n = col().cercle; surCarte = false; auto = null; touchesE = ev => cine.touche(ev); await Promise.all([2, 3].filter(c => c <= n).map(c => N.charger(c).catch(() => null))); if (j !== jeton) return;
    ui().innerHTML = ''; const passee = await cine.jouer(ENVOL[n]); if (j !== jeton) return; touchesE = null; pageCarte(); cine.fondre(); if (!passee) return;
    const B = el('div', 'bilan navire-p', '<img alt="" src="' + IMG + 'navire-' + n + '.webp"><h2>' + (n === 2 ? 'Le navire vole!' : 'Le navire est magnifique!') + '</h2><p>La brume recule : <b>les niveaux ' + (P.CERCLES[n - 1].max + 1) + ' à ' + P.CERCLES[n].max + '</b> sont ouverts!</p>'), s = el('div', 'boutons'); B.style.setProperty('--f', '#ffd98a'); s.append(bt('Super!', 'principal', () => B.remove())); B.append(s); dans('.carte-ile').append(B);
  }

  // ---------- l'expédition ----------
  const PLACES = { 1: [[-2.1, .1]], 2: [[-2.7, -.7], [-1.5, .7]], 3: [[-2.3, -1.25], [-3.25, .75], [-1.05, .75]] }, X_S = 2.5, X_MOI = -4.95;
  const exp = () => col().expedition;
  async function reprendre() {
    const j = ++jeton, R = exp(), F = TOUTES[R.lieu]; occupe = true; auto = null; touchesE = null; vider(); ui().innerHTML = ''; scene(F.decor, VUE_R, 0); musiqueLieu(R.lieu); interfaceX();
    await O.assurer(formes(R.equipe)); if (j !== jeton) return;
    placerMoi(true, X_MOI - 3.5, -1, Math.PI / 2 - .1); D.aller(moi, X_MOI, -1, 1.5, Math.PI / 2 - .35);
    equipe3d = ranger(membres(col(), R.niveau, R.equipe), PLACES, (c, x, z) => { c.racine.position.set(x - 5, 0, z); c.x = x; c.z = z; });
    if (!R.etape && !R.bonnes && !R.erreurs && col().cercle > 1) N.charger(col().cercle).then(() => { if (j === jeton) N.passer(col().cercle); }).catch(() => {});
    if (R.tempete) annonce('🌪️ Vague ' + R.vague + '<small>' + F.lieu + ' · ton record : ' + (col().tempete.record || 'à battre!') + '</small>'); else if (!R.etape && !R.bonnes && !R.erreurs) annonce(F.lieu + '<small>' + (R.finale ? 'Quelqu’un pleure, tout près…' : 'Niveau ' + R.niveau + ' · ' + NOTIONS[R.lieu][R.niveau - 1]) + '</small>');
    await Promise.all(equipe3d.map((c, i) => pause(i * .12).then(() => O.aller(c, c.x, c.z, 1)))); await pause(.7); if (j !== jeton) return; annonce(''); etape(j);
  }
  // Le sentier en haut : où on est rendu
  function interfaceX() { const U = ui(); U.innerHTML = ''; U.append(el('div', 'sentier-x', ''), el('div', 'annonce', ''), bt('⛺ Rentrer', 'rentrer', rentrer), el('div', 'enigme', ''), el('div', 'question-ile', '')); majSentier(); }
  function majSentier() { const R = exp(), Z = dans('.sentier-x'); if (!R || !Z) return; if (R.tempete) { const k = (R.vague - 1) % X.PAR_LIEU; Z.classList.add('vagues'); Z.innerHTML = '<b>🌪️ Vague ' + R.vague + '</b>' + Array.from({ length: X.PAR_LIEU }, (_, i) => '<i class="' + (i < k ? 'fait' : i === k ? 'ici' : '') + (i === 4 ? ' finale' : '') + '"><img alt="" src="' + IMG + 'etape-' + (i === 4 ? 'gardien' : 'rencontre') + '.webp">' + (i < k ? '<b>✔</b>' : '') + '</i>').join(''); return; } if (R.finale) { const n = E && E.voiles ? X.VOILES.length - E.voiles.length : col().voiles; Z.innerHTML = X.VOILES.map((f, i) => '<i class="' + (i < n ? 'fait' : i === n ? 'ici' : '') + '" title="Cristal ' + deF(FAMILLES[f]) + '"><img alt="" src="' + IMG + 'essence-' + f + '.webp">' + (i < n ? '<b>✔</b>' : '') + '</i>').join(''); return; } Z.innerHTML = R.etapes.map((e, i) => '<i class="' + (i < R.etape ? 'fait' : i === R.etape ? 'ici' : '') + (e.finale ? ' finale' : '') + '" title="' + X.NOMS_ETAPES[i] + '">' + '<img alt="" src="' + IMG + 'etape-' + (e.finale ? (R.niveau % 5 ? 'coffre' : 'gardien') : e.type) + '.webp">' + (i < R.etape ? '<b>✔</b>' : '') + '</i>').join(''); }
  function rentrer() { if (occupe && !touchesE) return; M.montrerMessage(exp().finale ? 'Rentrer au camp?<br>Les cristaux déjà allumés resteront allumés.' : 'Rentrer au camp?<br>' + (exp().tempete ? 'La vague ' + exp().vague + ' t’attendra' : 'Ton expédition t’attendra ici, à l’étape ' + (exp().etape + 1)) + '. Tu gardes tout ce que tu as gagné.', [['Continuer', () => {}, true], ['Rentrer', () => { const R = exp(); if (R && R.finale && E && E.voiles) { X.conclureFinale(col(), R, E, { village: village() }); M.sauver(); } jeton++; pageCamp(); }]]); }
  function etape(j) {
    const R = exp(), e = X.etapeDe(R); auto = null; majSentier();
    if (e.type === 'rencontre') { if (!X.sauvageDe(R)) return pageChemins(j); return rencontre(j); } if (e.type === 'enigme') return pageEnigme(j); return pageFeu(j);
  }
  const eteindre = () => { if (feu) scene3.remove(feu.g); feu = null; };
  // Marcher jusqu'à la prochaine étape : le décor défile, et ce qui nous attend arrive de la droite
  async function marcher(j, dist = 6.5, suit = null) {
    const d = 1.7, x0 = suit ? suit.map(o => o.position.x) : []; if (moi) moi.pasCible = 1; equipe3d.forEach(c => O.surPlace(c, d)); const f0 = feu && !suit ? feu.x : null; await M.defiler(dist, d, v => { if (f0 !== null && feu) feu.x = f0 - v; if (suit) suit.forEach((o, i) => { o.position.x = x0[i] - v; }); }); if (moi) moi.pasCible = 0; if (f0 !== null) eteindre(); return j === jeton;
  }
  function pageChemins(j) {
    const R = exp(), e = X.etapeDe(R), C = col(), voir = P.bonusDe(C, village()).voir, B = el('div', 'chemins', '<h2>Quel chemin prends-tu?</h2>'), l = el('div', 'deux'); occupe = true;
    e.choix.forEach((c, k) => {
      const S = ESPECES[c.espece], F = TOUTES[S.famille], ici = C.creatures[c.espece], ami = ici && ici.libre, forts = R.equipe.filter(id => forte(ESPECES[id].famille, S.famille)).length, rare = S.sorte === 'rare';
      const b = bt('<kbd>' + (k + 1) + '</kbd><img alt="" class="' + (voir ? '' : 'ombre') + '"><b>' + (voir ? nomDe(c.espece, c.eveil) : rare ? 'Une créature rare!' : 'Une créature ' + deF(F)) + '</b><span>' + F.icone + ' ' + F.notion + '</span><em>' + (c.bonus === 'essences' ? F.familles.map(f => '<img alt="" src="' + IMG + 'essence-' + f + '.webp">').join('') + '+2 essences' : c.bonus === 'perles' ? '<img alt="" src="' + IMG + 'perle-ecume.webp">Perles × 2' : ami ? '' : '✨ Pas encore ton amie') + '</em><small>' + (forts ? '⚔️ Ton équipe est forte contre elle' : '&nbsp;') + '</small>', 'chemin', () => { if (R.chemin !== null) return; R.chemin = k; M.sauver(); son('piece'); B.remove(); rencontre(j); }); b.style.setProperty('--f', F.couleur); b.querySelector('img').src = O.portrait(c.espece, c.eveil); if (rare) b.classList.add('rare'); l.append(b);
    });
    B.append(l); ui().append(B); auto = k => { const n = +k - 1; if (l.children[n]) { l.children[n].click(); return true; } return false; };
  }

  // ---------- la rencontre ----------
  async function rencontre(j) {
    const R = exp(), s = X.sauvageDe(R), id = s.espece; occupe = true; auto = null; await O.assurer([[id, s.eveil], ...formes(R.equipe)]); if (j !== jeton) return; E = X.rencontreDe(col(), R, { village: village() }); if (R.finale) majSentier();
    sauvage = O.creer(id, 1, 1, s.eveil); sauvage.racine.position.set(X_S + 7, 0, R.finale ? -.8 : 0); brume = O.creerBrume(sauvage); const g = feu && feu.g; if (!await marcher(j, 7, g ? [sauvage.racine, { position: { get x() { return feu ? feu.x : 0; }, set x(v) { if (feu) feu.x = v; } } }] : [sauvage.racine])) return; eteindre(); interfaceR(); majBarres();
    M.coucheMusique(R.finale ? .45 + .11 * col().voiles : .95, 2); brume.gronder(); son('brumeArrive'); pause(.75).then(() => { if (j === jeton && sauvage) O.cri(sauvage, 'triste'); }); annonce(R.finale ? 'C’est Brumaro, un ourson de nuage!<small>' + (col().voiles ? 'Il reste ' + E.voiles.length + (E.voiles.length > 1 ? ' cristaux' : ' cristal') + ' à allumer.' : 'Il est tout seul, et il est très triste. Allume les cinq cristaux!') + '</small>' : nomDe(id, s.eveil) + ' est pris' + (accord(id) ? 'e' : '') + ' dans la brume du chaos!' + (ficheDe(id).sorte === 'rare' ? '<small>Une créature rare! Ses calculs mélangent deux notions.</small>' : R.etape ? X.etapeDe(R).finale && R.niveau % 5 === 0 ? '<small>C’est le gardien du lieu!</small>' : '' : '<small>Réussis des calculs pour la dissiper.</small>')); await pause(R.finale ? 3 : ficheDe(id).sorte === 'rare' ? 2.4 : R.etape ? 1.3 : 2.1); if (j !== jeton) return;
    annonce(''); if (R.finale) { await annoncerVoile(j); if (j !== jeton) return; } occupe = false; cartes();
  }
  const annoncerVoile = async j => { const F = FAMILLES[E.sauvage.famille]; annonce(F.icone + ' Le cristal ' + deF(F) + '<small>Tous les calculs : ' + F.notion.toLowerCase() + '</small>'); await pause(1.7); if (j === jeton) annonce(''); };
  const accord = (id, e) => e ? FEMININS.includes(id) ? e : '' : FEMININS.includes(id);
  function interfaceR() {
    const S = ficheDe(E.sauvage.espece), nom = nomDe(E.sauvage.espece, E.sauvage.eveil), U = ui(); U.querySelectorAll('.barre, .cartes, .bilan').forEach(x => x.remove()); if (exp().tempete) majSentier();
    U.prepend(el('div', 'barre courage', '<div class="n"><span>💛 Courage</span><b id="iTxtC"></b></div><div class="j"><i id="iC"></i></div><div class="serie" id="iSerie"></div>'),
      el('div', 'barre brume', '<div class="n"><span><u id="iFam">' + TOUTES[E.sauvage.famille].icone + '</u> ' + nom + (E.voiles ? '' : ' <em>niv. ' + P.niveauSauvage(E.sauvage.niveau) + '</em>') + '</span><b id="iTxtB"></b></div><div class="j"><i id="iB"></i></div><div class="intention" id="iInt"></div>'));
    dans('.annonce').after(el('div', 'cartes', '')); { const v = dans('.renfort'); if (v) v.remove(); } if (renfortPret()) { const b = bt('<img alt="" src="' + M.renfort.image() + '"><span><b>Appeler en renfort</b><small>' + M.renfort.nom() + ' : un calcul, −' + Math.round(M.renfort.part() * 100) + ' % de brume</small></span>', 'renfort', () => renfort()); b.hidden = true; dans('.annonce').after(b); }
  }
  // Le héros de l'aventure vient en renfort, une fois par expédition (après la toute première) : on réussit un calcul de son arme, et il dissipe une bonne part de la brume
  const renfortPret = () => { const R = exp(); return R && !R.renfort && col().stats.expeditions > 0; };
  async function renfort() {
    if (occupe || !E || E.fini || !renfortPret()) return; const j = jeton, b = dans('.renfort'); occupe = true; son('piece'); dans('.cartes').classList.remove('visible'); b.hidden = true; M.vue(VUE_Q); occupe = false;
    const bon = await poser(M.renfort.question(), { titre: 'Le calcul de ton héros', couleur: '#ffd84a', icone: '⚔️' }); if (j !== jeton) return; M.vue(VUE_R); if (bon === null) { cartes(); return; } occupe = true;
    if (!bon) { M.texte(O.centre(equipe3d[0], 1.2), 'Une autre fois!', '#cfd6ff'); b.remove(); await pause(.5); if (j !== jeton) return; occupe = false; cartes(); return; }
    exp().renfort = true; b.remove(); const d = E.renfort(M.renfort.part()); M.sauver(); annonce('⚔️ ' + M.renfort.nom() + ' arrive en renfort!'); await M.renfort.attaquer(O.centre(sauvage, .5)); if (j !== jeton) return; annonce('');
    son('brumeRecule', 1); brume.regler(E.brume / E.brumeMax); brume.souffler(26, 4.5); sauvage.flash = .5; M.texte(O.centre(sauvage, 1.02), '−' + d, '#ffd84a', true); majBrume(); equipe3d.forEach((c, i) => pause(.1 * i).then(() => O.geste(c, 'joie'))); await pause(1.1); if (j !== jeton) return; occupe = false; cartes();
  }
  const dans = s => ui().querySelector(s);
  function annonce(h) { const a = dans('.annonce'); if (!a) return; a.innerHTML = h; a.classList.toggle('visible', !!h); }
  const INTENTIONS = { souffle: ['💨', 'La brume va souffler'], charge: ['🌀', 'La brume prend son élan…'], rafale: ['⚡', 'Grosse rafale au prochain coup!'], repos: ['😴', 'La brume se repose'] };
  function majBrume() { $('iB').style.width = E.brume / E.brumeMax * 100 + '%'; $('iTxtB').textContent = E.brume > 0 ? 'brume ' + E.brume : 'libre!'; $('iFam').textContent = TOUTES[E.sauvage.famille].icone; $('iSerie').textContent = E.serie > 1 ? '✨ Série de ' + E.serie + ' : +' + Math.min(5, E.serie) * 10 + ' %' : ''; }
  function majBarres() { // tout : au début, puis après la riposte (le courage et la prochaine intention)
    majBrume(); $('iC').style.width = E.courage / E.courageMax * 100 + '%'; $('iTxtC').textContent = E.courage + ' / ' + E.courageMax;
    const [i, t] = INTENTIONS[E.intention]; $('iInt').innerHTML = '<span>' + i + '</span> ' + t; $('iInt').className = 'intention ' + E.intention;
  }
  function cartes() {
    const B = dans('.cartes'); B.innerHTML = ''; B.classList.add('visible'); E.choisi = -1; { const b = dans('.renfort'); if (b) b.hidden = false; }
    E.equipe.forEach((c, i) => {
      const e = ESPECES[c.espece], F = TOUTES[e.famille], m = E.multiplicateur(i), b = bt('', 'carte-c' + (m.faible ? ' forte' : ''), () => ouvrir(i)); b.style.setProperty('--f', F.couleur);
      b.innerHTML = '<img alt=""><div class="c-n"><b>' + nomDe(c.espece, c.eveil) + '</b><span>' + F.icone + ' ' + E.force(i) + '</span></div><div class="c-q">' + c.q.court + '</div><div class="c-b">' + (m.faible ? '<i class="x2">Super efficace ×' + String(+E.B.efficace.toFixed(2)).replace('.', ',') + '</i>' : '') + (m.elan < 0 ? '<i class="souffle">😮‍💨 Essoufflé' + accord(c.espece, 'e') + '</i>' : m.elan ? '<i>Élan +' + Math.round(m.elan * E.B.elan * 100) + ' %</i>' : '') + '</div><kbd>' + (i + 1) + '</kbd>';
      mienne(b.querySelector('img'), c.espece).src = O.portrait(c.espece, c.eveil); b.onmouseenter = b.onfocus = () => { const x = equipe3d[i]; if (x) x.vif = 2.2; }; b.onmouseleave = b.onblur = () => { const x = equipe3d[i]; if (x) x.vif = 1; }; B.append(b);
    });
  }
  // ---------- la question ----------
  let Q = null; // { i, q, saisie: [..], champ } ou, au feu de camp, { q, saisie, champ, fin: juste => … }
  function ouvrir(i) {
    if (occupe || !E || E.fini) return; O.cri(equipe3d[i], 'salut', .7); dans('.cartes').classList.remove('visible'); { const b = dans('.renfort'); if (b) b.hidden = true; } const c = equipe3d[i]; E.choisi = i; O.aller(c, c.x + .6, c.z + .1, .4); M.vue(VUE_Q);
    const q = E.equipe[i].q; Q = { i, q, saisie: q.rep.type === 'fraction' ? ['', ''] : [''], champ: 0 }; afficherQ();
  }
  // Une question hors d'une rencontre (question du jour d'un habitat, renfort du héros) : rend vrai, faux, ou null si on la remet à plus tard
  function poser(q, { titre, couleur = '#ffb45a', icone = '❓', annulable = true }) {
    let z = dans('.question-ile'); if (!z) { z = el('div', 'question-ile', ''); ui().append(z); }
    return new Promise(ok => {
      const finir = r => { Q = null; z.classList.remove('visible'); ok(r); }, annuler = annulable ? () => { son('piece'); finir(null); } : null;
      Q = { q, saisie: q.rep.type === 'fraction' ? ['', ''] : [''], champ: 0, titre, couleur, icone, libre: true, annuler, fin: v => { Q.fin = () => {}; Q.annuler = null; if (juste(q, v)) { son('ding'); z.classList.add('bravo'); z.append(el('div', 'bravo-t', ['Bravo!', 'Super!', 'Génial!', 'Oui!'][Math.floor(Math.random() * 4)])); setTimeout(() => finir(true), 750); } else { son('erreur'); afficherQ(() => { son('piece'); finir(false); }); } } }; afficherQ();
    });
  }
  function fermerQ(retour) { const z = dans('.question-ile'); z.classList.remove('visible'); M.vue(VUE_R); if (Q && retour) { const c = equipe3d[Q.i]; if (c) O.aller(c, c.x, c.z, .35); } Q = null; }
  function afficherQ(corr) {
    const z = dans('.question-ile'), { q, saisie, champ, i } = Q, e = Q.fin ? null : ESPECES[E.equipe[i].espece], F = e ? TOUTES[q.famille] : { couleur: Q.couleur || '#ffb45a', icone: Q.icone || '🔥' }; z.innerHTML = ''; z.className = 'question-ile visible' + (corr ? ' corr' : '') + (q.visuel ? ' avec-image' : ''); z.style.setProperty('--f', F.couleur);
    const h = el('div', 'q-tete'); if (!corr && e) h.append(bt('← Un autre calcul', 'retour', () => { fermerQ(true); cartes(); })); else if (!corr && Q.annuler) h.append(bt('← Plus tard', 'retour', Q.annuler)); h.append(el('span', '', F.icone + ' ' + (e ? nomMien(E.equipe[i].espece) + ' · ' + NOTIONS[q.famille][q.palier - 1] : Q.titre || 'Autour du feu de camp'))); z.append(h); z.classList.toggle('probleme', !e && !Q.libre);
    const G = el('div', 'q-gauche'), D = el('div', 'q-droite'), image = corr && q.corrige || q.visuel; G.append(el('div', 'q-texte', q.texte)); if (image) G.append(el('div', 'q-image', image)); z.append(G, D);
    if (corr) { D.append(el('div', 'q-corr', '<b>La réponse : ' + texteReponse(q) + '</b>' + q.etapes.map(s => '<p>' + s + '</p>').join('')), bt('Compris! ➜', 'principal suite', () => corr())); setTimeout(() => { const s = z.querySelector('.suite'); if (s) s.focus({ preventScroll: true }); }, 30); return; }
    if (q.rep.type === 'choix') { const l = el('div', 'q-choix'); q.rep.options.forEach((o, k) => l.append(bt(o, '', () => repondre(k)))); D.append(l); return; }
    const champs = saisie.map((s, k) => { const x = el('span', 'champ' + (k === champ ? ' actif' : '') + (s ? '' : ' vide'), s || '&nbsp;'); x.onclick = () => { Q.champ = k; afficherQ(); }; return x; }), L = el('div', 'q-rep');
    if (q.rep.type === 'fraction') { const f = el('div', 'champ-fr'); f.append(champs[0], el('hr'), champs[1]); L.append(f); } else { L.append(champs[0]); if (q.rep.unite) L.append(el('span', 'unite', q.rep.unite)); }
    const p = el('div', 'pave'), fr = q.rep.type === 'fraction', neg = q.neg; for (const t of ['7', '8', '9', '⌫', '4', '5', '6', fr ? '⇅' : neg ? '−' : ',', '1', '2', '3', '0']) p.append(bt(t, '', () => taper(t))); p.append(bt('OK', 'ok principal', () => valider())); D.append(L, p);
  }
  function taper(t) {
    if (!Q || occupe) return; let s = Q.saisie[Q.champ];
    if (t === '⇅') Q.champ = 1 - Q.champ; else if (t === '⌫') { if (!s && Q.champ) Q.champ = 0; else Q.saisie[Q.champ] = s.slice(0, -1); } else if (t === '−') { if (Q.q.neg) Q.saisie[Q.champ] = s[0] === '−' ? s.slice(1) : '−' + s; } else if (t === ',') { if (!Q.q.neg && !s.includes(',') && Q.q.rep.type === 'nombre') Q.saisie[Q.champ] = (s || '0') + ','; } else if (s.length < 7) Q.saisie[Q.champ] = (s === '0' ? '' : s === '−0' ? '−' : s) + t; afficherQ();
  }
  function valider() {
    if (!Q || occupe || Q.q.rep.type === 'choix') return; const v = Q.saisie.map(s => s === '' ? NaN : parseFloat(s.replace(',', '.').replace('−', '-'))), k = v.findIndex(isNaN); if (k >= 0) { Q.champ = k; afficherQ(); return; } repondre(Q.q.rep.type === 'fraction' ? v : [v[0]]);
  }
  async function repondre(v) {
    if (occupe || !Q) return; if (Q.fin) return Q.fin(v); occupe = true; const j = jeton, i = Q.i, r = E.repondre(i, v), c = equipe3d[i]; if (r.bon) { const C = col(); annoncerDemandes([...P.avancerDemandes(C, 'calculs', 1, TOUTES[r.q.famille].familles), ...(r.faible ? P.avancerDemandes(C, 'efficace') : []), ...P.avancerDemandes(C, 'serie', E.serie)]); }
    if (r.bon) {
      son('piece'); const z = dans('.question-ile'); z.classList.add('bravo'); z.append(el('div', 'bravo-t', ['Bravo!', 'Super!', 'Génial!', 'Oui!'][Math.floor(Math.random() * 4)])); await pause(.55); if (j !== jeton) return; fermerQ(); await pause(.12);
      const g = Math.min(1, r.degats / 60 + (r.faible ? .3 : 0)); let touche = false; D.geste(moi, 'montre'); const vol = O.attaquer(c, sauvage, g).then(() => { touche = true; });
      await pause(.72); if (j !== jeton) return; brume.regler(r.voile ? .04 : E.brume / E.brumeMax); brume.souffler(10 + Math.round(16 * g), 2.5 + 2 * g); M.texte(O.centre(sauvage, 1.02), '−' + r.degats, r.faible ? '#ffe27a' : '#ffffff', r.faible); if (r.faible) { M.texte(O.centre(sauvage, .72), 'Super efficace!', '#ffe27a'); son('efficace'); } if (r.voile) $('iB').style.width = '0%'; else majBrume(); if (!touche) await vol;
    } else {
      son('erreur'); await new Promise(ok => afficherQ(ok)); if (j !== jeton) return; son('piece'); fermerQ(); M.texte(O.centre(c, 1.05), 'On réessaiera!', '#cfd6ff'); await O.geste(c, 'non');
    }
    if (j !== jeton) return; if (r.fini === 'libre') { await O.aller(c, c.x, c.z, .3); return liberer(j); }
    O.aller(c, c.x, c.z, .35); await pause(.35); if (j !== jeton) return;
    if (r.voile) return cristal(j, r.voile);
    const p = r.riposte; if (p.coup > 0) { brume.gronder(); const coup = O.riposter(sauvage, equipe3d, p.type === 'rafale'); await pause(.75); if (j !== jeton) return; majBarres(); M.texte(O.centre(equipe3d[0], 1.15), '−' + p.coup + ' 💛', '#ffb0c0'); if (r.bon) { M.texte(O.centre(c, 1.3), 'Bien protégé!', '#b8ffb0'); son('protege'); } await coup; }
    else { if (p.type === 'charge') brume.gronder(); son(p.type === 'charge' ? 'brumeElan' : 'brumeRepos'); M.texte(O.centre(sauvage, 1.1), p.type === 'charge' ? '🌀' : '💤', '#d8b8ff', true); await pause(.6); }
    if (r.releve) { M.texte(O.centre(equipe3d[0], 1.4), 'On se relève!', '#ffe27a', true); son('courage'); }
    if (j !== jeton) return; majBarres(); if (r.fini === 'fuite') return repli(j); await pause(.35); if (j !== jeton) return; occupe = false; cartes();
  }
  // Finale : un cristal s'allume, l'équipe reprend du courage, et la brume change de famille
  async function cristal(j, v) {
    const F = FAMILLES[v.fini], p = O.centre(sauvage, .6); col().voiles = X.VOILES.length - v.reste; M.sauver(); son('cristal', v.fini); son('brumeRecule', 1); M.coucheMusique(.45 + .11 * col().voiles, 2); M.flash(.3); M.etincelles(p, [0xffffff, ...F.couleurs], 44, 5.5); M.onde(sauvage.racine.position, F.couleurs[1], 8); M.eclairLumineux(p, F.couleurs[1], 34, 9, .8); majSentier();
    annonce('✨ Le cristal ' + deF(F) + ' brille!<small>' + (v.reste > 1 ? 'Encore ' + v.reste + ' cristaux' : 'Plus qu’un seul cristal!') + '</small>'); equipe3d.forEach((c, i) => pause(.12 * i).then(() => { M.texte(O.centre(c, 1.1), '💛', '#ffd84a', true); return O.geste(c, 'joie'); })); D.geste(moi, 'joie'); await pause(1.9); if (j !== jeton) return;
    brume.regler(1); brume.gronder(); brume.souffler(22, 3.5); son('brumeArrive'); majBarres(); await pause(.5); if (j !== jeton) return; await annoncerVoile(j); if (j !== jeton) return; occupe = false; cartes();
  }
  // ---------- la fin ----------
  async function liberer(j) {
    $('iInt').textContent = '';
    M.coucheMusique(0, 1.6); brume.regler(0); brume.souffler(30, 4.5); son('brumeLibre'); M.flash(.25); const p = O.centre(sauvage, .5); M.etincelles(p, [0xffffff, ...TOUTES[E.sauvage.famille].couleurs], 40, 5); M.onde(sauvage.racine.position, 0xffffff, 7); await pause(.9); if (j !== jeton) return;
    brume.retirer(); brume = null; const grand = exp().finale || ficheDe(E.sauvage.espece).sorte === 'gardien'; jingle(grand ? 'victoire' : 'ile-libre', grand ? 5 : 2.2); O.geste(sauvage, 'joie'); D.geste(moi, 'joie'); equipe3d.forEach((c, i) => pause(.15 * i).then(() => O.geste(c, 'joie'))); for (let k = 0; k < 7; k++) pause(k * .16).then(() => { if (sauvage) M.texte(O.centre(sauvage, .8).add(new THREE.Vector3((Math.random() - .5) * 1.6, 0, 0)), '💛', '#ffd84a', true); });
    if (exp().finale) return finFinale(j);
    const b = X.conclureRencontre(col(), exp(), E, { village: village() }); M.sauver(); annoncerDemandes(b.demandes); if (!exp().tempete) majSentier(); await pause(1.5); if (j !== jeton) return; if (b.rejoint) { jingle('ile-ami', 5); await O.aller(sauvage, .4, .5, .8); if (j !== jeton) return; } if (b.coffre) { await ouvrirCoffre(j, b); if (j !== jeton) return; } bilan(b, true, j);
  }
  async function finFinale(j) { // Brumaro est libre : la dernière cinématique, puis le trésor
    const R = exp(), b = X.conclureFinale(col(), R, E, { village: village() }); M.sauver(); majSentier(); await pause(2.4); if (j !== jeton) return;
    await pageHistoireCoeur(FIN, () => {
      pageCarte(); const B = boite('#ffd98a', '<img alt="" class="portrait"><h2>' + (b.premiere ? 'La brume a quitté l’île!' : 'Brumaro te remercie!') + '</h2><p>' + (b.premiere ? 'Brumaro habite maintenant au camp, avec ses nouveaux amis. Et l’île a encore des secrets : des créatures rares se cachent aux niveaux 7 à 10.' : 'Il avait très envie de jouer encore avec toi.') + '</p><p class="petit">' + R.bonnes + ' bonnes réponses. Tu rapportes :</p>', gains({ ...b, niveaux: R.gains.niveaux }, true), [bt('Hourra!', 'principal', () => { B.remove(); occupe = false; })]); B.querySelector('.portrait').src = O.portrait('brumaro'); dans('.carte-ile').append(B); occupe = false;
    });
  }
  function repliFinale(j) {
    const R = exp(), b = X.conclureFinale(col(), R, E, { village: village() }), n = col().voiles; M.sauver(); dans('.cartes').classList.remove('visible');
    boite(TOUTES.brume.couleur, '<h2>On se repose un peu</h2><p>' + (n ? (n > 1 ? 'Les ' + n + ' cristaux allumés vont' : 'Le cristal allumé va') + ' le rester : tu repartiras d’ici.' : 'Brumaro est encore très triste. On reviendra le voir!') + ' Une équipe variée aide beaucoup : chaque cristal a sa famille.</p>', gains({ ...b, niveaux: R.gains.niveaux }, true), [bt('⛺ Retour au camp', '', () => pageCamp()), bt('🧭 Réessayer', 'principal', () => { X.creerFinale(col(), { village: village() }); M.sauver(); reprendre(); })]);
  }
  async function repli(j) {
    M.coucheMusique(0, 1.5); annonce('La brume est trop épaisse…'); D.geste(moi, 'triste'); equipe3d.forEach(c => O.aller(c, c.x - 6.5, c.z, 1.3)); await pause(1.3); if (j !== jeton) return; annonce(''); if (exp().finale) return repliFinale(j); const b = X.conclureRencontre(col(), exp(), E, { village: village() }); M.sauver(); bilan(b, false, j);
  }
  // Le coffre de la fin : il tombe, s'ouvre, et des perles en jaillissent
  const TEINTES = { ecume: 0xf2fbf6, lune: 0xa9c8ff, soleil: 0xffc93a }, geoPerle = new THREE.SphereGeometry(.13, 18, 14);
  async function ouvrirCoffre(j, b) {
    const c = coffre = M.coffre(), couv = c.getObjectByName('chest_gold_lid'); c.position.set(b.rejoint ? 2.5 : .5, 3.5, .9); c.rotation.y = -.3; c.scale.setScalar(1); scene3.add(c); await tween(.45, p => { const r = p < .75 ? 1 - (p / .75) ** 2 : Math.sin((p - .75) / .25 * Math.PI) * .12; c.position.y = r * 3.5; }); if (j !== jeton) return;
    await tween(.35, p => { c.rotation.z = Math.sin(p * 40) * .04 * (1 - p); }); if (j !== jeton) return; son('coffre'); const haut = c.position.clone().add(new THREE.Vector3(0, .75, 0)); M.eclairLumineux(haut, 0xfff0c0, 28, 6, .8); tween(.35, p => { couv.rotation.x = -1.9 * M.lisse(p); });
    const l = P.enPerles(b.coffre.perles).flatMap(p => Array(p.n).fill(p.id)); for (const id of l) { const m = new THREE.Mesh(geoPerle, new THREE.MeshStandardMaterial({ color: TEINTES[id], roughness: .18, metalness: .1, emissive: TEINTES[id], emissiveIntensity: .35 })); m.position.copy(haut); scene3.add(m); perlesVol.push({ m, v: new THREE.Vector3((Math.random() - .5) * 2.6, 4.4 + Math.random() * 1.8, .6 + Math.random() * 1.6) }); son('piece'); await pause(.07); if (j !== jeton) return; } await pause(.9);
  }
  function animerPerles(dt) { for (const p of perlesVol) { if (p.pose) continue; p.v.y -= 11 * dt; p.m.position.addScaledVector(p.v, dt); if (p.m.position.y < .13) { p.m.position.y = .13; p.v.y *= -.42; p.v.x *= .6; p.v.z *= .6; if (Math.abs(p.v.y) < .5) p.pose = true; } } }

  // ---------- l'énigme du lieu et le feu de camp ----------
  async function pageEnigme(j) {
    const R = exp(), F = FAMILLES[R.lieu]; occupe = true; E = null; ui().querySelectorAll('.barre, .cartes').forEach(x => x.remove()); if (!await marcher(j)) return; son('enchante'); annonce('🧩 ' + TITRES[R.lieu] + '<small>Trois énigmes, prends ton temps!</small>'); await pause(1.5); if (j !== jeton) return; annonce(''); M.vue(VUE_Q);
    const res = []; let avant = ''; for (let k = 0; k < 3; k++) { let q, cle, essai = 0; do { q = enigme(R.lieu, R.niveau); cle = q.texte + (q.pieces || q.nombres || q.cartes || ''); } while (cle === avant && essai++ < 20); avant = cle; enigmeX = q; const ok = await jouerEnigme({ el, bt, son, boite: dans('.enigme'), F, tween, clavier: f => { touchesE = f; } }, q, k, res); if (j !== jeton) return; res.push(ok); if (ok) equipe3d.forEach((c, i) => pause(i * .1).then(() => O.geste(c, 'joie'))); await pause(.35); if (j !== jeton) return; }
    M.vue(VUE_R); const n = res.filter(Boolean).length, b = X.conclureEnigme(col(), R, n, { village: village() }); M.sauver(); annoncerDemandes(b.demandes); majSentier(); if (n === 3) M.fanfare('victoire');
    petitBilan(j, '🧩 ' + (n === 3 ? 'Trois étoiles!' : n ? 'Bien joué!' : 'Belle recherche!'), '<p class="coeurs">' + res.map(x => x ? '⭐' : '▫️').join(' ') + '</p>', b);
  }
  async function pageFeu(j) {
    const R = exp(); occupe = true; E = null; ui().querySelectorAll('.barre, .cartes').forEach(x => x.remove()); feu = { x: 1.6 + 6.5, t: 0, g: buches() }; const x0 = feu.x; const ok = await marcher(j, 6.5, [{ position: { get x() { return feu ? feu.x : x0; }, set x(v) { if (feu) feu.x = v; } } }]); if (!ok) return;
    annonce('🔥 Le feu de camp<small>L’équipe se repose et raconte des histoires.</small>'); await pause(1.7); if (j !== jeton) return; annonce(''); M.vue(VUE_Q);
    const q = probleme(R.niveau), juste = await new Promise(ok => { Q = { q, saisie: [''], champ: 0, fin: v => { const bon = Math.abs(v[0] - q.rep.bonne) < 1e-9; Q.fin = () => {}; occupe = true; if (bon) { son('ding'); dans('.question-ile').append(el('div', 'bravo-t', 'Bravo!')); setTimeout(() => ok(true), 800); } else { son('erreur'); afficherQ(() => ok(false)); } } }; occupe = false; afficherQ(); }); if (j !== jeton) return;
    occupe = true; fermerQ(); const b = X.conclureCamp(col(), R, juste, { village: village() }); M.sauver(); annoncerDemandes(b.demandes); majSentier(); equipe3d.forEach((c, i) => { M.texte(O.centre(c, 1.1), '💛', '#ffd84a', true); pause(i * .12).then(() => O.geste(c, 'joie')); }); son('courage');
    petitBilan(j, '🔥 L’équipe est reposée', '<p>+' + b.courage + ' de courage' + (juste ? ', grâce à ta bonne réponse!' : '.') + '</p><div class="j-courage"><i style="width:' + R.courage / R.courageMax * 100 + '%"></i></div><p class="petit">' + R.courage + ' / ' + R.courageMax + '</p>', b);
  }
  function buches() { // trois bûches croisées, avec des pierres autour
    const g = new THREE.Group(), bois = new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 1 }), pierre = new THREE.MeshStandardMaterial({ color: 0x8d8a92, roughness: 1 });
    for (const [a, b] of [[.5, .12], [-.6, .16], [1.55, .2]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.085, .1, .95, 9), bois); m.rotation.set(Math.PI / 2 - .12, 0, a, 'ZXY'); m.position.y = b; m.castShadow = true; g.add(m); }
    for (let i = 0; i < 9; i++) { const t = i / 9 * Math.PI * 2, m = new THREE.Mesh(new THREE.IcosahedronGeometry(.13 + (i % 3) * .02, 0), pierre); m.position.set(Math.cos(t) * .62, .07, Math.sin(t) * .42); m.rotation.set(i, i * 2, 0); m.castShadow = true; g.add(m); } g.position.set(20, 0, .9); scene3.add(g); return g;
  }
  function animerFeu(dt) { if (!feu) return; feu.g.position.x = feu.x; feu.t += dt; while (feu.t > .05) { feu.t -= .05; M.flamme(new THREE.Vector3(feu.x + (Math.random() - .5) * .5, .12, .9 + (Math.random() - .5) * .25), { v: new THREE.Vector3((Math.random() - .5) * .3, .7 + Math.random() * .8, 0), taille: .5, vie: .7, monte: 1.6 }); } }

  // ---------- les bilans ----------
  const accordE = id => accord(id) ? 'e' : '';
  function gains(b, fin) {
    const R = exp(), l = el('div', 'gains-ile'), G = fin && R ? { perles: R.gains.perles, essences: R.gains.essences } : { perles: b.perles + (b.coffre ? b.coffre.perles : 0), essences: b.essences };
    if (G.perles) l.append(el('span', '', prix(G.perles))); for (const [f, n] of Object.entries(G.essences)) if (n) l.append(el('span', '', '<img alt="" src="' + IMG + 'essence-' + f + '.webp"> +' + n));
    if (b.xp) l.append(el('span', '', '✦ +' + b.xp + ' XP')); const mont = Object.entries(b.niveaux).sort((x, y) => R.equipe.includes(y[0]) - R.equipe.includes(x[0])), vus = mont.slice(0, 4); for (const [k, n] of vus) l.append(el('span', 'niv-plus', '⬆ ' + nomMien(k) + ' : niveau ' + n)); if (mont.length > 4) l.append(el('span', 'niv-plus', '⬆ et ' + (mont.length - 4) + ' autre' + (mont.length > 5 ? 's' : '')));
    if (b.dompteur) { const n = col().niveau; l.append(el('span', 'niv-plus d', '🧭 Dompteur : niveau ' + n + (P.PLACES_JOUET.some(p => p <= n && p > n - b.dompteur) ? ' · une place pour un jouet!' : ' · un point de talent!'))); }
    for (const [id, m] of b.medailles) if (m === P.MEDAILLES.length - 1) l.append(el('span', 'lieu-ouvert', '✨ ' + nomMien(id) + ' scintille : vous êtes amis pour la vie!')); for (const [id, m] of b.medailles) l.append(el('span', 'medaille-g', '<img alt="" src="' + IMG + 'amitie-' + P.MEDAILLES[m].id + '.webp"> ' + nomMien(id) + ' : amitié ' + deM(P.MEDAILLES[m]))); for (const f of b.lieux) l.append(el('span', 'lieu-ouvert', '🌤️ La brume se lève : ' + FAMILLES[f].lieu.replace(/^L/, 'l') + '!'));
    if (b.coffre && b.coffre.ouvre) l.append(el('span', 'lieu-ouvert', '🔓 Niveau ' + b.coffre.ouvre + ' ouvert!')); return l;
  }
  function boite(couleur, html, l, boutons) { const B = el('div', 'bilan'); B.style.setProperty('--f', couleur); B.innerHTML = html; B.append(l); const s = el('div', 'boutons'); s.append(...boutons); B.append(s); ui().append(B); occupe = true; const pr = boutons.find(b => b.classList.contains('principal')); setTimeout(() => pr && pr.isConnected && pr.focus({ preventScroll: true }), 30); return B; }
  function petitBilan(j, titre, html, b) { const F = FAMILLES[exp().lieu], B = boite(F.couleur, '<h2>' + titre + '</h2>' + html, gains(b), [bt('Continuer ➜', 'principal', () => { B.remove(); etape(j); })]); B.classList.add('petit-b'); }
  function bilan(b, ok, j) {
    const R = exp(), id = E.sauvage.espece, ev = E.sauvage.eveil, e = { ...ESPECES[id], nom: nomDe(id, ev), mots: motsDe(id, ev) }, F = TOUTES[e.famille], C = col(), fini = !!R.fini, T = R.tempete; dans('.cartes').classList.remove('visible');
    let h = ok ? '<img alt="" class="portrait"><h2>' + (b.rejoint ? e.nom + ' veut devenir ton ami' + accordE(id) + '!' : fini ? 'Expédition réussie!' : e.nom + ' est libre!') + '</h2>' + (b.rejoint ? '<p>' + e.mots + '</p>' : b.deja ? fini ? '' : '<p>Merci pour ton aide!</p>' : '<p class="coeurs">' + '💛'.repeat(b.amitie) + '🤍'.repeat(b.but - b.amitie) + '</p>' + (b.but > b.amitie ? '<p>' + e.nom + ' : encore ' + (b.but - b.amitie) + ' rencontre' + (b.but - b.amitie > 1 ? 's' : '') + ' et vous serez amis.</p>' : ''))
      : T ? '<h2>🌪️ La tempête te ramène au camp</h2><p>' + (R.vague > 1 ? 'Tu as passé <b>' + (R.vague - 1) + ' vague' + (R.vague > 2 ? 's' : '') + '</b>! ' : '') + 'Ton record : vague ' + C.tempete.record + '.</p>' : '<h2>On se repose un peu</h2><p>Tes créatures ont eu besoin de rentrer. Tu gardes tout ce que tu as gagné! Au camp, une friandise ou un niveau plus facile peuvent aider.</p>';
    if (ok && T && b.vague) h += '<p class="petit">🌪️ Vague ' + b.vague + ' passée' + (b.record ? ' · <b>nouveau record!</b>' : '') + (b.souffle ? ' · +' + b.souffle + ' de courage' : '') + '</p>';
    if (fini) h += '<p class="petit">' + (T ? '' : F.icone + ' ' + FAMILLES[R.lieu].lieu + ', niveau ' + R.niveau + ' · ') + R.bonnes + ' bonne' + (R.bonnes > 1 ? 's' : '') + ' réponse' + (R.bonnes > 1 ? 's' : '') + '. Tu rapportes en tout :</p>';
    const b2 = fini ? { ...b, xp: 0, niveaux: R.gains.niveaux, medailles: R.gains.medailles } : b, l = gains(b2, fini), encore = () => { const l = R.lieu; X.creerExpedition(C, l, ok ? P.niveauOuvert(C, l) : R.niveau, { village: village() }); M.sauver(); reprendre(); };
    const bts = !fini ? [bt('⛺ Rentrer', '', () => pageCamp(b.rejoint ? id : null)), bt('Continuer ➜', 'principal', async () => { B.remove(); const j2 = jeton; if (b.rejoint) O.retirer(sauvage); else await O.aller(sauvage, X_S + 6, 0, .8); if (j2 !== jeton) return; if (!b.rejoint) O.retirer(sauvage); sauvage = null; ui().querySelectorAll('.barre, .cartes, .renfort').forEach(x => x.remove()); if (T && b.vague && b.vague % X.PAR_LIEU === 0) reprendre(); else etape(j2); })]
      : T ? [bt('🌪️ Recommencer', '', () => { X.creerTempete(C, { village: village() }); M.sauver(); reprendre(); }), bt('⛺ Retour au camp', 'principal', () => pageCamp())]
      : [bt('⛺ Retour au camp', ok ? 'principal' : '', () => pageCamp(b.rejoint ? id : null)), bt(ok ? '🗺️ La carte' : '🧭 Réessayer', ok ? '' : 'principal', () => ok ? pageCarte() : encore())];
    const B = boite(F.couleur, h, l, bts), im = B.querySelector('.portrait'); if (im) im.src = O.portrait(id, ev); if (fini) M.sauver();
  }
  const quartier = outilsQuartier({ M, O, col, el, bt, poser, nomMien, filtreMien: id => O.filtre(id, !!(col().creatures[id] || {}).brille) }); quartier.accords(id => FEMININS.includes(id));
  const compagnons = outilsCompagnon({ O, col, nomMien, filtreMien: id => O.filtre(id, !!(col().creatures[id] || {}).brille) });
  const album = outilsAlbum({ M, O, col, el, bt, IMG });
  // ---------- clavier ----------
  addEventListener('keydown', ev => {
    if (actif && surCarte && M.mode() === 'ile' && ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); pageCamp(); return; }
    if ((!actif || M.mode() !== 'ile') && !(Q && Q.libre) || $('message').style.display === 'block') return; if (touchesE) { if (touchesE(ev)) { ev.preventDefault(); ev.stopImmediatePropagation(); } return; } if (auto && auto(ev.key)) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
    if ((!E && !Q) || occupe || $('message').style.display === 'block' || (ev.target && ev.target.tagName === 'INPUT')) return; const k = ev.key === '.' ? ',' : ev.key, stop = () => { ev.preventDefault(); ev.stopImmediatePropagation(); };
    if (!Q) { if (/^[1-3]$/.test(k) && E.equipe[+k - 1]) { stop(); ouvrir(+k - 1); } return; }
    if (k === 'Escape') { stop(); if (!Q.fin) { fermerQ(true); cartes(); } else if (Q.annuler) Q.annuler(); return; }
    if (Q.q.rep.type === 'choix') { const n = { '<': 0, '=': 1, '>': 2, 1: 0, 2: 1, 3: 2 }[k]; if (n !== undefined) { stop(); repondre(n); } return; }
    if (/^[0-9,]$/.test(k)) { stop(); taper(k); } else if (k === '-' || k === '−') { stop(); taper('−'); } else if (k === 'Backspace') { stop(); taper('⌫'); } else if (k === 'Enter' && !ev.repeat) { stop(); valider(); } else if ((k === 'Tab' || k === '/' || k === 'ArrowDown' || k === 'ArrowUp') && Q.q.rep.type === 'fraction') { stop(); taper('⇅'); }
  }, true);
  return Object.assign({ TOUTES, ESPECES, poser, renfort, pageTempete, camp, pageEveil, pageCoeur, entrer, quitter, animer: dt => { if (actif) { cine.animer(dt); O.animer(dt); D.animer(dt); N.animer(dt); animerPerles(dt); animerFeu(dt); } }, reprendre, etape, partir: (f, n) => { X.creerExpedition(col(), f, n, { village: village() }); return reprendre(); }, exp, P, X, N, cine, pageNavire, get enigme() { return touchesE ? enigmeX : null; }, pageCarte, pageDompteur, pageVideos, VIDEOS, get moi() { return moi; }, D, get E() { return E; }, get Q() { return Q; }, get occupe() { return occupe; }, col, pageCamp, O, get sauvage() { return sauvage; }, get equipe3d() { return equipe3d; } }, quartier, compagnons, album);
}
