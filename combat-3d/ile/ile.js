// L'île des dompteurs : le camp (équipe, calculs, sentiers) et la rencontre d'apprivoisement. Chargé seulement quand on y va (ouvrirIle dans index.html).
import { FAMILLES, ESPECES, SORTES, FEMININS, ouvert, DOMPTEURS, especeDe, DEPARTS } from './creatures.js';
import { NOTIONS, texteReponse } from './calculs.js';
import { creerRencontre, COLLECTION_NEUVE, rejoindre, membres, conclure, xpPour, NIVEAU_MAX } from './rencontre.js';
import { outils3d } from './creature3d.js';
import { outilsDompteur } from './dompteur.js';

export function creerIle(M) {
  const { $, THREE, son, tween, pause } = M, O = outils3d(M), D = outilsDompteur(M);
  if (!$('cssIle')) { const l = document.createElement('link'); l.id = 'cssIle'; l.rel = 'stylesheet'; l.href = './ile/ile.css'; document.head.appendChild(l); }
  const col = () => { const e = M.etat; if (!e.ile || typeof e.ile !== 'object') e.ile = COLLECTION_NEUVE(); for (const [k, v] of Object.entries(COLLECTION_NEUVE())) if (e.ile[k] === undefined) e.ile[k] = v; for (const f in FAMILLES) e.ile.sentier[f] ||= 1; return e.ile; };
  const el = (tag, cls, html) => { const x = document.createElement(tag); if (cls) x.className = cls; if (html !== undefined) x.innerHTML = html; return x; };
  const bt = (html, cls, f) => { const b = el('button', cls, html); b.type = 'button'; b.onclick = f; return b; };
  const VUE_CAMP = { pos: new THREE.Vector3(0, 1.95, 8.6), cible: new THREE.Vector3(0, .95, 0) }, VUE_R = { pos: new THREE.Vector3(0, 2.7, 9.9), cible: new THREE.Vector3(0, .35, 0) }, VUE_Q = { pos: new THREE.Vector3(0, 2.5, 12.2), cible: new THREE.Vector3(0, -.75, 0) };
  let actif = false, equipe3d = [], moi = null, duo = [], sauvage = null, brume = null, E = null, choisie = null, sentier = 'feu', niveauS = 1, jeton = 0, occupe = false, surCarte = false;
  const ui = () => $('dansIle'), enc = () => $('encIle');

  // ---------- entrée et sortie ----------
  async function entrer() {
    actif = true; const j = ++jeton; ui().innerHTML = ''; enc().innerHTML = '<p class="expl">Le navire approche de l’île…</p>'; enc().classList.remove('cache');
    M.heros(false); await Promise.all([O.assurer(Object.keys(ESPECES)), ...Object.keys(DOMPTEURS).map(D.charger)]); if (j !== jeton) return;
    if (!DOMPTEURS[col().dompteur]) pageDompteur(); else if (!membres(col()).length) pageDepart(); else pageCamp();
  }
  // Le personnage du joueur : placé (ou caché) à chaque page
  function placerMoi(visible, x = 0, z = 0, rot = 0) { if (!visible) { D.retirer(moi); moi = null; return; } if (moi && moi.id !== col().dompteur) { D.retirer(moi); moi = null; } if (!moi) moi = D.creer(col().dompteur); moi.racine.position.set(x, 0, z); moi.racine.rotation.y = rot; moi.pasCible = 0; }
  function vider() { duo.forEach(D.retirer); duo = []; equipe3d.forEach(O.retirer); equipe3d = []; O.retirer(sauvage); sauvage = null; if (brume) brume.retirer(); brume = null; }
  function quitter() { if (!actif) return; actif = false; surCarte = false; jeton++; vider(); placerMoi(false); M.heros(true); E = null; occupe = false; ui().innerHTML = ''; M.zone.classList.remove('en-rencontre'); }
  function scene(theme, vue, cadre) { M.decor(theme, true); M.vue(vue); M.cadre(cadre); enc().classList.toggle('cache', !cadre); M.zone.classList.toggle('en-rencontre', !cadre); }

  // ---------- choisir son personnage ----------
  function pageDompteur() {
    scene('plage', VUE_CAMP, .43); vider(); placerMoi(false); ui().innerHTML = '';
    duo = Object.keys(DOMPTEURS).map((id, i) => { const d = D.creer(id); d.racine.position.set(-.95 + i * 1.9, 0, .5); d.racine.rotation.y = .22 - i * .44; return d; });
    const P = enc(), deja = membres(col()).length; P.innerHTML = ''; P.append(el('div', 'tete-panneau', '<h2>🧭 Qui es-tu?</h2>'), el('p', 'expl', 'Choisis ton personnage pour explorer l’île des élémentaires.')); const l = el('div', 'departs');
    Object.entries(DOMPTEURS).forEach(([id, X], i) => {
      const b = bt('<img alt=""><span><b>' + X.nom + '</b><small>' + X.mots + '</small></span>', 'depart dompteur', () => { son('enchante'); col().dompteur = id; M.sauver(); if (deja) pageCamp(); else pageDepart(); }); b.style.setProperty('--f', ['#f08a72', '#4aa8a8'][i]); b.querySelector('img').src = X.image; l.append(b);
      b.onmouseenter = b.onfocus = () => { const d = duo[i]; if (d && !d.fete) { d.fete = true; D.geste(d, 'joie').then(() => { d.fete = false; }); } };
    }); P.append(l); if (deja) P.append(bt('← Retour au camp', '', () => pageCamp()));
  }

  // ---------- premier ami ----------
  function pageDepart() {
    scene('plage', VUE_CAMP, .43); vider(); ui().innerHTML = '';
    DEPARTS.forEach((id, i) => { const c = O.creer(id, -1); c.racine.position.set(-1.75 + i * 1.75, 0, .2); equipe3d.push(c); }); placerMoi(false);
    const P = enc(); P.innerHTML = ''; P.append(el('div', 'tete-panneau', '<h2>🏝️ L’île des élémentaires</h2>'), el('p', 'expl', 'Une brume étrange rend les créatures tristes. Choisis ton premier ami pour les aider!'));
    const l = el('div', 'departs');
    for (const id of DEPARTS) {
      const e = ESPECES[id], F = FAMILLES[e.famille], b = bt('', 'depart', () => { son('enchante'); rejoindre(col(), id, 1); M.sauver(); choisie = id; sentier = F.bat[0]; pageCamp(id); }); b.style.setProperty('--f', F.couleur);
      b.innerHTML = '<img alt=""><span><b>' + e.nom + '</b><i>' + F.icone + ' ' + F.nom + ' · ' + F.notion + '</i><small>' + e.mots + '</small></span>'; b.querySelector('img').src = O.portrait(id); l.append(b);
      b.onmouseenter = b.onfocus = () => { const c = equipe3d[DEPARTS.indexOf(id)]; if (c && !c.fete) { c.fete = true; O.geste(c, 'joie').then(() => c.fete = false); } };
    }
    P.append(l);
  }

  // ---------- le camp ----------
  function pageCamp(fete) {
    const C = col(); E = null; occupe = false; surCarte = false; vider(); ui().innerHTML = ''; scene('plage', VUE_CAMP, .43); placerMoi(true, -2.15, -.55, .5); M.musique('vestiaire');
    if (!choisie || !C.creatures[choisie] || !C.creatures[choisie].libre) choisie = C.equipe[0];
    placerEquipe(); if (fete) { const c = equipe3d.find(x => x.id === fete); if (c) O.geste(c, 'joie'); D.geste(moi, 'joie'); }
    afficherCamp();
  }
  function placerEquipe() {
    equipe3d.forEach(O.retirer); equipe3d = ranger(membres(col()), { 1: [[.1, .2]], 2: [[.75, -.7], [-.6, .55]], 3: [[.4, -1.15], [-.85, .6], [1.3, .75]] }, (c, x, z) => c.racine.position.set(x, 0, z));
  }
  // Les places vont du fond vers l'avant : le plus gros derrière, les petits devant, pour voir tout le monde
  function ranger(l, places, poser) {
    const gros = l.filter(m => ESPECES[m.espece].sorte === 'gardien').length, ordre = l.map((_, i) => i).sort((a, b) => SORTES[ESPECES[l[b].espece].sorte].taille - SORTES[ESPECES[l[a].espece].sorte].taille), P = places[l.length] || [];
    return l.map((m, i) => { const c = O.creer(m.espece, -1, [1, 1, .82, .72][gros]), [x, z] = P[ordre.indexOf(i)]; poser(c, x, z); return c; });
  }
  function afficherCamp() {
    const C = col(), P = enc(), y = P.scrollTop; P.innerHTML = '';
    P.append(el('div', 'tete-panneau', '<h2>🏝️ Le camp des dompteurs</h2><small class="compte">' + Object.values(C.creatures).filter(c => c.libre).length + ' / ' + Object.keys(ESPECES).length + ' amis</small>')); P.lastChild.append(bt('<img alt="" src="' + DOMPTEURS[C.dompteur].image + '">', 'mon-perso', () => { son('piece'); pageDompteur(); })); P.lastChild.lastChild.setAttribute('aria-label', 'Changer de personnage'); P.lastChild.lastChild.title = 'Changer de personnage';
    const g = el('div', 'amis');
    for (const [id, e] of Object.entries(ESPECES)) {
      const c = C.creatures[id], libre = c && c.libre, dans = C.equipe.includes(id), F = FAMILLES[e.famille];
      const b = bt('', 'ami' + (libre ? '' : ' inconnu') + (id === choisie ? ' actif' : '') + (dans ? ' dans' : ''), () => { if (!libre) return; choisie = id; son('piece'); afficherCamp(); }); b.style.setProperty('--f', F.couleur); b.disabled = !libre;
      const but = SORTES[e.sorte].amitie;
      b.innerHTML = '<img alt=""><b></b>' + (libre ? '<small>niv. ' + c.niveau + '</small>' : '<small class="coeurs">' + '💛'.repeat(c ? c.amitie : 0) + '🤍'.repeat(but - (c ? c.amitie : 0)) + '</small>') + (dans ? '<i class="place">' + (C.equipe.indexOf(id) + 1) + '</i>' : '');
      b.querySelector('img').src = O.portrait(id); b.querySelector('b').textContent = libre || (c && c.amitie) ? e.nom : '???'; b.setAttribute('aria-label', (libre ? e.nom + ', niveau ' + c.niveau : 'Créature à apprivoiser') + (dans ? ', dans l’équipe' : '')); g.append(b);
    }
    P.append(g);
    const id = choisie, e = ESPECES[id], c = C.creatures[id], F = FAMILLES[e.famille], dans = C.equipe.includes(id), D = el('div', 'fiche'); D.style.setProperty('--f', F.couleur);
    D.innerHTML = '<div class="f-tete"><b>' + e.nom + '</b><span>' + F.icone + ' ' + F.nom + ' · ' + SORTES[e.sorte].nom + ' · niveau ' + c.niveau + '</span></div><div class="xp" title="Expérience"><i style="width:' + (c.niveau >= NIVEAU_MAX ? 100 : c.xp / xpPour(c.niveau) * 100) + '%"></i></div><p>' + e.mots + '</p>';
    const pal = el('div', 'palier'), moins = bt('−', '', () => { c.palier--; M.sauver(); afficherCamp(); }), plus = bt('+', '', () => { c.palier++; M.sauver(); afficherCamp(); }); moins.disabled = c.palier <= 1; plus.disabled = c.palier >= c.niveau; moins.setAttribute('aria-label', 'Calculs plus faciles'); plus.setAttribute('aria-label', 'Calculs plus difficiles');
    pal.append(moins, el('div', 'pal', '<small>Ses calculs : palier ' + c.palier + ' / ' + c.niveau + '</small><b>' + NOTIONS[e.famille][c.palier - 1] + '</b>'), plus); D.append(pal);
    const seul = dans && C.equipe.length === 1;
    const eq = bt(dans ? 'Laisser au camp' : C.equipe.length >= 3 ? 'Équipe pleine (3)' : 'Amener dans l’équipe', '', () => { if (dans) C.equipe = C.equipe.filter(x => x !== id); else C.equipe.push(id); M.sauver(); son('piece'); placerEquipe(); afficherCamp(); }); eq.disabled = seul || (!dans && C.equipe.length >= 3); D.append(eq); P.append(D);
    P.append(bt('🗺️ Explorer l’île', 'principal explorer', () => { son('piece'); pageCarte(); })); P.scrollTop = y;
  }

  // ---------- la carte de l'île : on choisit un lieu, puis la difficulté ----------
  function pageCarte() {
    const j = ++jeton; vider(); scene('plage', VUE_CAMP, 0); placerMoi(false); surCarte = true;
    for (const F of Object.values(FAMILLES)) M.prechargerDecor(F.decor); // les décors arrivent pendant qu'on choisit
    const U = ui(); U.innerHTML = ''; const Z = el('div', 'carte-ile'), I = el('div', 'carte-fond'); Z.append(I);
    I.append(bt('⛺<span>Le camp</span>', 'point camp', () => { if (j === jeton) pageCamp(); })); I.lastChild.style.cssText = 'left:48.5%;top:75%';
    for (const [f, F] of Object.entries(FAMILLES)) {
      if (!ouvert(col(), f)) { const d = el('div', 'ferme', '<i></i><i></i><i></i><b>' + F.icone + ' ???<small>' + F.amis + ' amis au camp</small></b>'); d.title = 'La brume se lèvera quand ' + F.amis + ' amis seront au camp'; d.style.cssText = 'left:' + F.carte[0] + '%;top:' + F.carte[1] + '%'; I.append(d); continue; }
      const l = Object.keys(ESPECES).filter(id => ESPECES[id].famille === f), n = l.filter(id => col().creatures[id] && col().creatures[id].libre).length;
      const b = bt(F.icone + '<span>' + F.lieu + '</span><small>' + '💛'.repeat(n) + '🤍'.repeat(l.length - n) + '</small>', 'point', () => { son('piece'); sentier = f; afficherLieu(); }); b.dataset.f = f; b.style.cssText = 'left:' + F.carte[0] + '%;top:' + F.carte[1] + '%;--f:' + F.couleur; I.append(b);
    }
    Z.append(el('div', 'lieu', '')); U.append(Z); afficherLieu();
  }
  function afficherLieu() {
    const F = FAMILLES[sentier], C = col(), D = dans('.lieu'), mx = C.sentier[sentier]; niveauS = Math.max(1, Math.min(mx, niveauS)); D.innerHTML = ''; D.style.setProperty('--f', F.couleur);
    ui().querySelectorAll('.point').forEach(b => b.classList.toggle('actif', b.dataset.f === sentier));
    const forts = membres(C).filter(m => FAMILLES[ESPECES[m.espece].famille].bat.includes(sentier)).map(m => ESPECES[m.espece].nom), g = el('div', 'l-qui');
    for (const id of Object.keys(ESPECES).filter(k => ESPECES[k].famille === sentier)) { const c = C.creatures[id], vu = c && (c.libre || c.amitie), im = el('img', vu ? '' : 'inconnu'); im.alt = im.title = vu ? ESPECES[id].nom : '???'; im.src = O.portrait(id); g.append(im); }
    const t = el('div', 'l-texte', '<b>' + F.icone + ' ' + F.lieu + '</b><small>' + (forts.length ? '✨ ' + forts.join(', ').replace(/, ([^,]*)$/, ' et $1') + (forts.length > 1 ? ' seront super efficaces' : ' sera super efficace') + ' ici' : '💡 Une créature ' + Object.values(FAMILLES).filter(X => X.bat.includes(sentier)).map(X => (/^[AEÉIOU]/.test(X.nom) ? 'd’' : 'de ') + X.nom).join(' ou ') + ' serait super efficace ici') + '</small>');
    const n = el('div', 'l-niv'), a = bt('−', '', () => { niveauS--; afficherLieu(); }), z = bt('+', '', () => { niveauS++; afficherLieu(); }); a.disabled = niveauS <= 1; z.disabled = niveauS >= mx; a.setAttribute('aria-label', 'Plus facile'); z.setAttribute('aria-label', 'Plus difficile'); n.append(a, el('div', '', '<small>Niveau</small><b>' + niveauS + ' / ' + mx + '</b>'), z);
    D.append(g, t, n, bt('🧭 Partir!', 'principal partir', () => { surCarte = false; commencer(); }));
  }
  // Qui est au bout du sentier? D'abord ceux qui ne sont pas encore nos amis : le petit, puis le compagnon, puis le gardien
  function rencontrer(f) {
    const C = col(), l = ['petit', 'compagnon', 'gardien'].map(s => especeDe(f, s)), pas = l.find(id => !(C.creatures[id] && C.creatures[id].libre));
    if (pas && (ESPECES[pas].sorte === 'petit' || Math.random() < .75)) return pas; const ouverts = pas ? l.slice(0, l.indexOf(pas)) : l; return ouverts[Math.floor(Math.random() * ouverts.length)];
  }

  // ---------- la rencontre ----------
  const PLACES = { 1: [[-2.1, .1]], 2: [[-2.7, -.7], [-1.5, .7]], 3: [[-2.3, -1.25], [-3.25, .75], [-1.05, .75]] }, X_S = 2.5;
  async function commencer(id = rencontrer(sentier), niveau = niveauS) {
    const j = ++jeton, F = FAMILLES[ESPECES[id].famille]; occupe = true; vider(); ui().innerHTML = ''; scene(F.decor, VUE_R, 0); placerMoi(true, -4.95 - 3.5, -1, Math.PI / 2 - .1); D.aller(moi, -4.95, -1, 1.5, Math.PI / 2 - .35); M.musique('combat');
    const eq = membres(col()); E = creerRencontre(eq, { espece: id, niveau });
    equipe3d = ranger(eq, PLACES, (c, x, z) => { c.racine.position.set(x - 5, 0, z); c.x = x; c.z = z; });
    sauvage = O.creer(id, 1); sauvage.racine.position.set(X_S + 4, 0, 0); brume = O.creerBrume(sauvage); interfaceR(); majBarres();
    await Promise.all([...equipe3d.map((c, i) => pause(i * .12).then(() => O.aller(c, c.x, c.z, 1))), pause(.3).then(() => O.aller(sauvage, X_S, 0, 1.1))]); if (j !== jeton) return;
    brume.gronder(); son('ombreLance'); annonce(ESPECES[id].nom + ' est pris' + (accord(id) ? 'e' : '') + ' dans la brume du chaos!<small>Réussis des calculs pour la dissiper.</small>'); await pause(2.1); if (j !== jeton) return;
    annonce(''); occupe = false; cartes();
  }
  const accord = id => FEMININS.includes(id);
  function interfaceR() {
    const S = ESPECES[E.sauvage.espece], U = ui(); U.innerHTML = '';
    U.append(el('div', 'barre courage', '<div class="n"><span>💛 Courage de l’équipe</span><b id="iTxtC"></b></div><div class="j"><i id="iC"></i></div><div class="serie" id="iSerie"></div>'),
      el('div', 'barre brume', '<div class="n"><span>' + FAMILLES[S.famille].icone + ' ' + S.nom + ' <em>niv. ' + E.sauvage.niveau + '</em></span><b id="iTxtB"></b></div><div class="j"><i id="iB"></i></div><div class="intention" id="iInt"></div>'),
      el('div', 'annonce', ''), el('div', 'cartes', ''), el('div', 'question-ile', ''), bt('Rentrer au camp', 'rentrer', () => { if (occupe) return; M.montrerMessage('Rentrer au camp? Cette rencontre sera perdue, mais tes créatures vont bien.', [['Rester', () => {}, true], ['Rentrer', () => { jeton++; pageCamp(); }]]); }));
  }
  const dans = s => ui().querySelector(s);
  function annonce(h) { const a = dans('.annonce'); if (!a) return; a.innerHTML = h; a.classList.toggle('visible', !!h); }
  const INTENTIONS = { souffle: ['💨', 'La brume va souffler'], charge: ['🌀', 'La brume prend son élan…'], rafale: ['⚡', 'Grosse rafale au prochain coup!'], repos: ['😴', 'La brume se repose'] };
  function majBrume() { $('iB').style.width = E.brume / E.brumeMax * 100 + '%'; $('iTxtB').textContent = E.brume > 0 ? 'brume ' + E.brume : 'libre!'; $('iSerie').textContent = E.serie > 1 ? '✨ Série de ' + E.serie + ' : +' + Math.min(5, E.serie) * 10 + ' %' : ''; }
  function majBarres() { // tout : au début, puis après la riposte (le courage et la prochaine intention)
    majBrume(); $('iC').style.width = E.courage / E.courageMax * 100 + '%'; $('iTxtC').textContent = E.courage + ' / ' + E.courageMax;
    const [i, t] = INTENTIONS[E.intention]; $('iInt').innerHTML = '<span>' + i + '</span> ' + t; $('iInt').className = 'intention ' + E.intention;
  }
  function cartes() {
    const B = dans('.cartes'); B.innerHTML = ''; B.classList.add('visible'); E.choisi = -1;
    E.equipe.forEach((c, i) => {
      const e = ESPECES[c.espece], F = FAMILLES[e.famille], m = E.multiplicateur(i), b = bt('', 'carte-c' + (m.faible ? ' forte' : ''), () => ouvrir(i)); b.style.setProperty('--f', F.couleur);
      b.innerHTML = '<img alt=""><div class="c-n"><b>' + e.nom + '</b><span>' + F.icone + ' ' + E.force(i) + '</span></div><div class="c-q">' + c.q.court + '</div><div class="c-b">' + (m.faible ? '<i class="x2">Super efficace ×2</i>' : '') + (m.elan ? '<i>Élan +' + m.elan * 25 + ' %</i>' : '') + '</div><kbd>' + (i + 1) + '</kbd>';
      b.querySelector('img').src = O.portrait(c.espece); b.onmouseenter = b.onfocus = () => { const x = equipe3d[i]; if (x) x.vif = 2.2; }; b.onmouseleave = b.onblur = () => { const x = equipe3d[i]; if (x) x.vif = 1; }; B.append(b);
    });
  }
  // ---------- la question ----------
  let Q = null; // { i, q, saisie: [..], champ }
  function ouvrir(i) {
    if (occupe || !E || E.fini) return; son('piece'); dans('.cartes').classList.remove('visible'); const c = equipe3d[i]; E.choisi = i; O.aller(c, c.x + .6, c.z + .1, .4); M.vue(VUE_Q);
    const q = E.equipe[i].q; Q = { i, q, saisie: q.rep.type === 'fraction' ? ['', ''] : [''], champ: 0 }; afficherQ();
  }
  function fermerQ(retour) { const z = dans('.question-ile'); z.classList.remove('visible'); M.vue(VUE_R); if (Q && retour) { const c = equipe3d[Q.i]; O.aller(c, c.x, c.z, .35); } Q = null; }
  function afficherQ(corr) {
    const z = dans('.question-ile'), { q, saisie, champ, i } = Q, e = ESPECES[E.equipe[i].espece], F = FAMILLES[e.famille]; z.innerHTML = ''; z.className = 'question-ile visible' + (corr ? ' corr' : '') + (q.visuel ? ' avec-image' : ''); z.style.setProperty('--f', F.couleur);
    const h = el('div', 'q-tete'); if (!corr) h.append(bt('← Un autre calcul', 'retour', () => { fermerQ(true); cartes(); })); h.append(el('span', '', F.icone + ' ' + e.nom + ' · ' + NOTIONS[q.famille][q.palier - 1])); z.append(h);
    const G = el('div', 'q-gauche'), D = el('div', 'q-droite'), image = corr && q.corrige || q.visuel; G.append(el('div', 'q-texte', q.texte)); if (image) G.append(el('div', 'q-image', image)); z.append(G, D);
    if (corr) { D.append(el('div', 'q-corr', '<b>La réponse : ' + texteReponse(q) + '</b>' + q.etapes.map(s => '<p>' + s + '</p>').join('')), bt('Compris! ➜', 'principal suite', () => corr())); setTimeout(() => { const s = z.querySelector('.suite'); if (s) s.focus({ preventScroll: true }); }, 30); return; }
    if (q.rep.type === 'choix') { const l = el('div', 'q-choix'); q.rep.options.forEach((o, k) => l.append(bt(o, '', () => repondre(k)))); D.append(l); return; }
    const champs = saisie.map((s, k) => { const x = el('span', 'champ' + (k === champ ? ' actif' : '') + (s ? '' : ' vide'), s || '&nbsp;'); x.onclick = () => { Q.champ = k; afficherQ(); }; return x; }), L = el('div', 'q-rep');
    if (q.rep.type === 'fraction') { const f = el('div', 'champ-fr'); f.append(champs[0], el('hr'), champs[1]); L.append(f); } else { L.append(champs[0]); if (q.rep.unite) L.append(el('span', 'unite', q.rep.unite)); }
    const p = el('div', 'pave'), fr = q.rep.type === 'fraction', neg = q.famille === 'glace'; for (const t of ['7', '8', '9', '⌫', '4', '5', '6', fr ? '⇅' : neg ? '−' : ',', '1', '2', '3', '0']) p.append(bt(t, '', () => taper(t))); p.append(bt('OK', 'ok principal', () => valider())); D.append(L, p);
  }
  function taper(t) {
    if (!Q || occupe) return; let s = Q.saisie[Q.champ];
    if (t === '⇅') Q.champ = 1 - Q.champ; else if (t === '⌫') { if (!s && Q.champ) Q.champ = 0; else Q.saisie[Q.champ] = s.slice(0, -1); } else if (t === '−') { if (Q.q.famille === 'glace') Q.saisie[Q.champ] = s[0] === '−' ? s.slice(1) : '−' + s; } else if (t === ',') { if (Q.q.famille !== 'glace' && !s.includes(',') && Q.q.rep.type === 'nombre') Q.saisie[Q.champ] = (s || '0') + ','; } else if (s.length < 7) Q.saisie[Q.champ] = (s === '0' ? '' : s === '−0' ? '−' : s) + t; afficherQ();
  }
  function valider() {
    if (!Q || occupe || Q.q.rep.type === 'choix') return; const v = Q.saisie.map(s => s === '' ? NaN : parseFloat(s.replace(',', '.').replace('−', '-'))), k = v.findIndex(isNaN); if (k >= 0) { Q.champ = k; afficherQ(); return; } repondre(Q.q.rep.type === 'fraction' ? v : [v[0]]);
  }
  async function repondre(v) {
    if (occupe || !Q) return; occupe = true; const j = jeton, i = Q.i, r = E.repondre(i, v), c = equipe3d[i];
    if (r.bon) {
      son('piece'); const z = dans('.question-ile'); z.classList.add('bravo'); z.append(el('div', 'bravo-t', ['Bravo!', 'Super!', 'Génial!', 'Oui!'][Math.floor(Math.random() * 4)])); await pause(.55); if (j !== jeton) return; fermerQ(); await pause(.12);
      const g = Math.min(1, r.degats / 60 + (r.faible ? .3 : 0)); let touche = false; D.geste(moi, 'montre'); const vol = O.attaquer(c, sauvage, g).then(() => { touche = true; });
      await pause(.72); if (j !== jeton) return; brume.regler(E.brume / E.brumeMax); brume.souffler(10 + Math.round(16 * g), 2.5 + 2 * g); M.texte(O.centre(sauvage, 1.02), '−' + r.degats, r.faible ? '#ffe27a' : '#ffffff', r.faible); if (r.faible) M.texte(O.centre(sauvage, .72), 'Super efficace!', '#ffe27a'); majBrume(); if (!touche) await vol;
    } else {
      son('erreur'); await new Promise(ok => afficherQ(ok)); if (j !== jeton) return; son('piece'); fermerQ(); M.texte(O.centre(c, 1.05), 'On réessaiera!', '#cfd6ff'); await O.geste(c, 'non');
    }
    if (j !== jeton) return; if (r.fini === 'libre') { await O.aller(c, c.x, c.z, .3); return liberer(j); }
    O.aller(c, c.x, c.z, .35); await pause(.35); if (j !== jeton) return;
    const p = r.riposte; if (p.coup > 0) { brume.gronder(); const coup = O.riposter(sauvage, equipe3d, p.type === 'rafale'); await pause(.75); if (j !== jeton) return; majBarres(); M.texte(O.centre(equipe3d[0], 1.15), '−' + p.coup + ' 💛', '#ffb0c0'); if (r.bon) M.texte(O.centre(c, 1.3), 'Bien protégé!', '#b8ffb0'); await coup; }
    else { if (p.type === 'charge') { brume.gronder(); son('charge', .8); } M.texte(O.centre(sauvage, 1.1), p.type === 'charge' ? '🌀' : '💤', '#d8b8ff', true); await pause(.6); }
    if (j !== jeton) return; majBarres(); if (r.fini === 'fuite') return repli(j); await pause(.35); if (j !== jeton) return; occupe = false; cartes();
  }
  // ---------- la fin ----------
  async function liberer(j) {
    $('iInt').textContent = '';
    brume.regler(0); brume.souffler(30, 4.5); son('lumiereImpact', true); M.flash(.25); const p = O.centre(sauvage, .5); M.etincelles(p, [0xffffff, ...FAMILLES[E.sauvage.famille].couleurs], 40, 5); M.onde(sauvage.racine.position, 0xffffff, 7); await pause(.9); if (j !== jeton) return;
    brume.retirer(); brume = null; M.fanfare('victoire'); O.geste(sauvage, 'joie'); D.geste(moi, 'joie'); equipe3d.forEach((c, i) => pause(.15 * i).then(() => O.geste(c, 'joie'))); for (let k = 0; k < 7; k++) pause(k * .16).then(() => { if (sauvage) M.texte(O.centre(sauvage, .8).add(new THREE.Vector3((Math.random() - .5) * 1.6, 0, 0)), '💛', '#ffd84a', true); });
    const b = conclure(col(), E); M.sauver(); await pause(1.5); if (j !== jeton) return; if (b.rejoint) { await O.aller(sauvage, .4, .5, .8); if (j !== jeton) return; } bilan(b, true);
  }
  async function repli(j) {
    annonce('La brume est trop épaisse…'); D.geste(moi, 'triste'); equipe3d.forEach(c => O.aller(c, c.x - 6.5, c.z, 1.3)); await pause(1.3); if (j !== jeton) return; annonce(''); const b = conclure(col(), E); M.sauver(); bilan(b, false);
  }
  function bilan(b, ok) {
    const id = E.sauvage.espece, e = ESPECES[id], F = FAMILLES[e.famille], B = el('div', 'bilan'); B.style.setProperty('--f', F.couleur); dans('.cartes').classList.remove('visible');
    B.innerHTML = (ok ? '<img alt=""><h2>' + (b.rejoint ? e.nom + ' veut devenir ton ami' + (accord(id) ? 'e' : '') + '!' : e.nom + ' est libre!') + '</h2>' + (b.rejoint ? '<p>' + e.mots + '</p>' : b.deja ? '<p>Merci pour ton aide!</p>' : '<p class="coeurs">' + '💛'.repeat(b.amitie) + '🤍'.repeat(b.but - b.amitie) + '</p><p>Encore ' + (b.but - b.amitie) + ' rencontre' + (b.but - b.amitie > 1 ? 's' : '') + ' et vous serez amis.</p>')
      : '<h2>On se repose un peu</h2><p>Tes créatures ont eu besoin de rentrer. Elles ont quand même appris des choses! Tu peux choisir des calculs plus faciles au camp, ou un sentier plus facile.</p>');
    const im = B.querySelector('img'); if (im) im.src = O.portrait(id);
    const l = el('div', 'gains-ile', '<span>✔ ' + E.bonnes + ' bonne' + (E.bonnes > 1 ? 's' : '') + ' réponse' + (E.bonnes > 1 ? 's' : '') + '</span><span>✦ +' + b.xp + ' XP</span>'); for (const [k, n] of Object.entries(b.niveaux)) l.append(el('span', 'niv-plus', '⬆ ' + ESPECES[k].nom + ' : niveau ' + n)); for (const f of b.lieux) l.append(el('span', 'lieu-ouvert', '🌤️ La brume se lève : ' + FAMILLES[f].lieu.replace(/^L/, 'l') + '!')); B.append(l);
    const s = el('div', 'boutons'), fin = bt('Retour au camp', '', () => pageCamp(b.rejoint ? id : null)), enc2 = bt(ok ? '🧭 Continuer le sentier' : '🧭 Réessayer', 'principal', () => commencer()); s.append(fin, enc2); B.append(s); ui().append(B); occupe = true; setTimeout(() => (b.rejoint ? fin : enc2).focus({ preventScroll: true }), 30);
  }
  // ---------- clavier ----------
  addEventListener('keydown', ev => {
    if (actif && surCarte && M.mode() === 'ile' && ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); pageCamp(); return; }
    if (!actif || M.mode() !== 'ile' || !E || occupe || $('message').style.display === 'block' || (ev.target && ev.target.tagName === 'INPUT')) return; const k = ev.key === '.' ? ',' : ev.key, stop = () => { ev.preventDefault(); ev.stopImmediatePropagation(); };
    if (!Q) { if (/^[1-3]$/.test(k) && E.equipe[+k - 1]) { stop(); ouvrir(+k - 1); } return; }
    if (k === 'Escape') { stop(); fermerQ(true); cartes(); return; }
    if (Q.q.rep.type === 'choix') { const n = { '<': 0, '=': 1, '>': 2, 1: 0, 2: 1, 3: 2 }[k]; if (n !== undefined) { stop(); repondre(n); } return; }
    if (/^[0-9,]$/.test(k)) { stop(); taper(k); } else if (k === '-' || k === '−') { stop(); taper('−'); } else if (k === 'Backspace') { stop(); taper('⌫'); } else if (k === 'Enter' && !ev.repeat) { stop(); valider(); } else if ((k === 'Tab' || k === '/' || k === 'ArrowDown' || k === 'ArrowUp') && Q.q.rep.type === 'fraction') { stop(); taper('⇅'); }
  }, true);
  return { entrer, quitter, animer: dt => { if (actif) { O.animer(dt); D.animer(dt); } }, commencer, pageCarte, pageDompteur, get moi() { return moi; }, D, get E() { return E; }, get Q() { return Q; }, get occupe() { return occupe; }, col, pageCamp, O, get sauvage() { return sauvage; }, get equipe3d() { return equipe3d; } };
}
