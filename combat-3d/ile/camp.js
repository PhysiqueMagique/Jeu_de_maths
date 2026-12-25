// Les pages du camp : l'équipe, la boutique, les talents. Le panneau de droite; ile.js s'occupe de la scène.
import { FAMILLES, ESPECES, SORTES, TOUTES, UNIONS, FEMININS, nomDe, motsDe } from './creatures.js';
import { NOTIONS } from './calculs.js';
import * as P from './progres.js';
const IMG = './ile/images/';
export const prix = v => { const l = P.enPerles(Math.round(v)).filter(p => p.n); return '<span class="perles">' + (l.length ? l : [{ id: 'ecume', nom: 'écume', n: 0 }]).map(p => '<i title="perles ' + (p.nom === 'écume' ? 'd’' : 'de ') + p.nom + '"><b>' + p.n + '</b><img alt="" src="' + IMG + 'perle-' + p.id + '.webp"></i>').join('') + '</span>'; };
export const deM = m => (/^[ao]/.test(m.nom) ? 'd’' : 'de ') + m.nom; // amitié de bronze, d'argent
export function pagesCamp({ el, bt, son, col, sauver, O, enc, changer, placerEquipe, feter, eveiller }) {
  let onglet = 'equipe', choisie = null, jouetPour = -1;
  const rangs = (n, max) => '<span class="rangs">' + '●'.repeat(n) + '○'.repeat(max - n) + '</span>';
  function tete(images) {
    const C = col(), T = el('div', 'tete-ile'), pc = C.niveau >= P.DOMPTEUR_MAX ? 100 : C.xp / P.xpDompteur(C.niveau) * 100;
    T.append(bt('<img alt="" src="' + images + '">', 'mon-perso', changer)); T.firstChild.title = 'Changer de personnage'; T.firstChild.setAttribute('aria-label', 'Changer de personnage');
    T.append(el('div', 'rang-d', '<b>Dompteur · niveau ' + C.niveau + '</b><div class="xp"><i style="width:' + pc + '%"></i></div>'), el('div', 'bourse-ile', prix(C.perles) + '<span class="essences">' + Object.keys(FAMILLES).map(f => '<i title="' + FAMILLES[f].nom + '"><img alt="" src="' + IMG + 'essence-' + f + '.webp"><b>' + C.essences[f] + '</b></i>').join('') + '</span>')); return T;
  }
  function onglets() {
    const C = col(), l = el('div', 'onglets-ile'), pts = P.pointsLibres(C), a = [...Object.keys(P.EQUIPEMENT).map(k => P.prixSuivant(C, 'equipement', k))].some(p => p && p <= C.perles);
    for (const [k, t] of [['equipe', '🐾 Équipe' + (Object.keys(C.creatures).some(id => (P.eveilDe(C, id) || {}).pret) ? '<u class="e"></u>' : '')], ['boutique', '🛍️ Boutique' + (a ? '<u></u>' : '')], ['talents', '✨ Talents' + (pts ? '<u>' + pts + '</u>' : '')]]) { const b = bt(t, k === onglet ? 'actif' : '', () => { onglet = k; jouetPour = -1; son('piece'); afficher(); }); b.setAttribute('aria-pressed', k === onglet); l.append(b); } return l;
  }
  // ---------- l'équipe ----------
  function equipe(Z) {
    const C = col(), g = el('div', 'amis'); if (!choisie || !C.creatures[choisie]) choisie = C.equipe[0];
    const rang = {}, lignes = Object.keys(FAMILLES); // une rangée par famille; les rares dans la dernière colonne, à côté d'une de leurs familles
    for (const [id, e] of Object.entries(ESPECES)) {
      const c = C.creatures[id], libre = c && c.libre, dans = C.equipe.includes(id), F = TOUTES[e.famille], but = SORTES[e.sorte].amitie, l = lignes.indexOf(F.familles[0]), E = P.eveilDe(C, id), nom = nomDe(id, c && c.eveil);
      const b = bt('', 'ami' + (libre ? '' : ' inconnu') + (id === choisie ? ' actif' : '') + (dans ? ' dans' : '') + (E && E.pret ? ' pret' : ''), () => { choisie = id; jouetPour = -1; if (libre) son('cri', id, 'salut', { eveil: c.eveil, force: .8 }); else son('piece'); afficher(); const E = enc(), f = E.querySelector('.fiche'); if (f && f.offsetTop + 150 > E.scrollTop + E.clientHeight - 80) E.scrollTo({ top: g2(E, f), behavior: 'smooth' }); }); b.style.setProperty('--f', F.couleur); b.disabled = !c; b.style.gridArea = l + 1 + ' / ' + (e.sorte === 'rare' ? 6 : (rang[l] = (rang[l] || 0) + 1));
      b.innerHTML = '<img alt=""><b>' + (c ? nom : '???') + '</b>' + (libre ? '<small>niv. ' + c.niveau + '</small>' : '<small class="coeurs">' + (!c && (e.sorte === 'gardien' || e.sorte === 'rare') ? e.sorte : '💛'.repeat(c ? c.amitie : 0) + '🤍'.repeat(but - (c ? c.amitie : 0))) + '</small>') + (dans ? '<i class="place">' + (C.equipe.indexOf(id) + 1) + '</i>' : '');
      b.querySelector('img').src = O.portrait(id, c && c.eveil); b.title = c ? nom : '???'; b.setAttribute('aria-label', (libre ? nom + ', niveau ' + c.niveau : c ? nom + ', pas encore ton amie' : 'Créature à découvrir') + (dans ? ', dans l’équipe' : '') + (E && E.pret ? ', peut s’éveiller' : '')); g.append(b);
    }
    Z.append(g, fiche(choisie));
  }
  function fiche(id) {
    const C = col(), e = ESPECES[id], c = C.creatures[id], F = TOUTES[e.famille], rare = !!UNIONS[e.famille], nom = nomDe(id, c.eveil), lieux = F.familles.map(f => FAMILLES[f].lieu.replace(/^L/, 'l')).join(' et '), dans = C.equipe.includes(id), D = el('div', 'fiche'); D.style.setProperty('--f', F.couleur);
    if (!c.libre) {
      const reste = SORTES[e.sorte].amitie - c.amitie; D.innerHTML = '<div class="f-tete"><b>' + e.nom + '</b><span>' + F.icone + ' ' + F.nom + ' · ' + SORTES[e.sorte].nom + '</span></div><p>' + motsDe(id) + '</p><p>Encore ' + reste + ' rencontre' + (reste > 1 ? 's' : '') + ' dans ' + lieux + ', ou une friandise!</p>'; D.append(friandise(id)); return D;
    }
    const m = P.medaille(c), M = P.MEDAILLES[m], S = P.MEDAILLES[m + 1], n = P.niveauNotion(C, e.famille);
    D.innerHTML = '<div class="f-tete"><b>' + (rare ? '<img alt="" src="' + IMG + 'embleme-' + e.famille + '.webp">' : '') + nom + '</b><span>' + F.icone + ' ' + F.nom + ' · ' + SORTES[e.sorte].nom + (c.eveil ? ' éveillé' : '') + ' · niveau ' + c.niveau + '</span></div><div class="xp" title="Expérience"><i style="width:' + (c.niveau >= P.NIVEAU_MAX ? 100 : c.xp / P.xpPour(c.niveau) * 100) + '%"></i></div>' +
      '<div class="f-amitie"><img alt="" src="' + IMG + 'amitie-' + M.id + '.webp"><div><b>Amitié ' + deM(M) + '</b><small>' + (S ? 'Prochaine médaille : ' + S.nom + ' (+' + S.force * 100 + ' % de force)' : 'Vous êtes amis pour la vie!') + '</small><div class="xp am"><i style="width:' + (S ? (c.amitie - M.des) / (S.des - M.des) * 100 : 100) + '%"></i></div></div></div>' +
      '<p class="f-calculs">Ses calculs : <b>' + NOTIONS[e.famille][n - 1] + '</b><small>Ils avancent quand tu avances dans ' + lieux + '.</small></p>';
    { const E = blocEveil(id), pret = (P.eveilDe(C, id) || {}).pret; if (pret) D.querySelector('.f-tete').after(...E); else D.append(...E); } // prête à s'éveiller : tout de suite sous son nom
    const places = P.placesJouet(C), J = el('div', 'f-jouets');
    if (!places) J.append(el('small', '', '🧸 Au niveau 3 du dompteur, chaque créature pourra porter un jouet.'));
    else { for (let i = 0; i < places; i++) { const j = c.jouets[i]; const b = bt(j ? '<img alt="" src="' + IMG + 'jouet-' + j + '.webp"><span>' + P.JOUETS[j].nom + '</span>' : '<span>+ Jouet</span>', 'place-jouet' + (jouetPour === i ? ' actif' : ''), () => { jouetPour = jouetPour === i ? -1 : i; afficher(); }); J.append(b); } J.append(friandise(id)); }
    D.append(J); if (!places) D.append(friandise(id));
    if (jouetPour >= 0) {
      const L = el('div', 'choix-jouet'), miens = Object.keys(P.JOUETS).filter(j => C.jouets[j]); if (!miens.length) L.append(el('small', '', 'Les jouets s’achètent à la boutique.'));
      for (const j of miens) { const qui = P.porteur(C, j), b = bt('<img alt="" src="' + IMG + 'jouet-' + j + '.webp"><span><b>' + P.JOUETS[j].nom + '</b><small>' + P.JOUETS[j].texte(C.jouets[j]) + (qui && qui !== id ? ' (à ' + nomDe(qui, C.creatures[qui].eveil) + ')' : '') + '</small></span>' + (qui === id ? '<em>Retirer</em>' : ''), '', () => { P.donnerJouet(C, id, j); sauver(); son('piece'); jouetPour = -1; afficher(); }); L.append(b); } D.append(L);
    }
    const eq = bt(dans ? 'Laisser au camp' : C.equipe.length >= 3 ? 'Équipe pleine (3)' : 'Amener dans l’équipe', 'f-equipe', () => { if (dans) C.equipe = C.equipe.filter(x => x !== id); else C.equipe.push(id); sauver(); son('piece'); placerEquipe(); afficher(); }); eq.disabled = (dans && C.equipe.length === 1) || (!dans && C.equipe.length >= 3); D.querySelector('.xp').after(eq); return D;
  }
  // L'éveil : ce qu'il faut (niveau, essences), la silhouette de la grande forme, et le bouton quand tout est prêt
  function blocEveil(id) {
    const C = col(), E = P.eveilDe(C, id); if (!E) return []; const F = FAMILLES[E.famille], B = el('div', 'f-eveil' + (E.pret ? ' pret' : ''));
    if (E.bientot) { B.innerHTML = '<div><b>Éveil</b><small>Sa forme éveillée dort encore. Elle arrivera bientôt sur l’île.</small></div>'; return [B]; }
    const but = (ok, t) => '<span class="' + (ok ? 'ok' : '') + '">' + (ok ? '✔ ' : '') + t + '</span>';
    B.innerHTML = '<img alt="" class="' + (E.pret ? '' : 'ombre') + '" src="' + O.portrait(id, true) + '"><div><b>' + (E.pret ? nomDe(id) + ' est prêt' + (FEMININS.includes(id) ? 'e' : '') + ' à s’éveiller!' : 'Prochaine forme : ???') + '</b><small>' + but(E.assezNiveau, 'niveau ' + E.niveau) + but(E.assezEssences, Math.min(E.a, E.essences) + ' / ' + E.essences + ' <img alt="essences de ' + F.nom + '" src="' + IMG + 'essence-' + E.famille + '.webp">') + '</small></div>';
    if (E.pret) B.append(bt('✨ Éveiller', 'principal', () => eveiller(id))); return [B];
  }
  function friandise(id) {
    const C = col(), e = ESPECES[id], c = C.creatures[id], b = bt('<img alt="" src="' + IMG + 'friandise-' + TOUTES[e.famille].familles[0] + '.webp"><span>Friandise</span>' + prix(P.PRIX_FRIANDISE), 'friandise', () => { const r = P.donnerFriandise(C, id); if (!r) return; sauver(); son('miam'); if (r !== true) son('enchante'); if (r === 'ami') { placerEquipe(); } feter(id); afficher(); });
    b.disabled = C.perles < P.PRIX_FRIANDISE || (c.libre && c.amitie >= P.MEDAILLES[4].des); b.title = 'Une friandise fait grandir l’amitié'; return b;
  }
  // ---------- la boutique ----------
  function article(sorte, id, X, max) {
    const C = col(), r = C[sorte][id] || 0, p = P.prixSuivant(C, sorte, id), A = el('div', 'article' + (r ? ' a' : '')), im = IMG + (sorte === 'jouets' ? 'jouet-' : 'equipement-') + id + '.webp';
    A.innerHTML = '<img alt="" src="' + im + '"><div><b>' + X.nom + '</b> ' + rangs(r, max) + '<small>' + (p === undefined ? X.texte(r) : (r ? X.texte(r) + ' ➜ ' : '') + X.texte(r + 1)) + '</small></div>';
    if (p === undefined) A.append(el('em', '', 'Complet!')); else { const b = bt(prix(p), 'acheter', () => { if (P.acheter(C, sorte, id)) { sauver(); son('enchante'); afficher(); } }); b.disabled = C.perles < p; b.setAttribute('aria-label', (r ? 'Améliorer ' : 'Acheter ') + X.nom); A.append(b); } return A;
  }
  function boutique(Z) {
    const C = col(); Z.append(el('h3', '', '🎒 Ton équipement')); for (const [id, X] of Object.entries(P.EQUIPEMENT)) Z.append(article('equipement', id, X, 5));
    Z.append(el('h3', '', '🧸 Jouets pour tes créatures')); if (!P.placesJouet(C)) Z.append(el('p', 'expl', 'Reviens au niveau 3 du dompteur : tes créatures pourront porter des jouets.')); else for (const [id, X] of Object.entries(P.JOUETS)) Z.append(article('jouets', id, X, 3));
    Z.append(el('p', 'expl echange', prix(10) + ' = 10 perles d’écume &nbsp; ' + prix(100) + ' = 10 perles de lune'));
  }
  // ---------- les talents ----------
  function talents(Z) {
    const C = col(), pts = P.pointsLibres(C), pris = Object.values(C.talents).some(Boolean); Z.append(el('p', 'expl', pts ? '<b>Tu as ' + pts + ' point' + (pts > 1 ? 's' : '') + ' à placer.</b>' : 'Tu gagnes un point à chaque niveau de dompteur.'));
    for (const br of ['Soigneur', 'Stratège', 'Explorateur']) {
      Z.append(el('h3', '', { Soigneur: '💗 ', Stratège: '🎯 ', Explorateur: '🧭 ' }[br] + br)); const l = el('div', 'branche');
      for (const T of P.TALENTS.filter(t => t.branche === br)) { const r = C.talents[T.id] || 0, b = bt('<img alt="" src="' + IMG + 'talent-' + T.id + '.webp"><b>' + T.nom + '</b>' + rangs(r, 3) + '<small>' + T.texte(Math.max(1, Math.min(3, r + (pts && r < 3 ? 1 : 0)))) + '</small>', 'talent-i' + (r ? ' a' : '') + (r === 3 ? ' plein' : ''), () => { if (P.prendreTalent(C, T.id)) { sauver(); son('enchante'); afficher(); } }); b.disabled = !pts || r >= 3; l.append(b); } Z.append(l);
    }
    if (pris) Z.append(bt('Reprendre tous mes points (gratuit)', 'reprendre', () => { C.talents = {}; sauver(); son('piece'); afficher(); }));
  }
  const g2 = (E, f) => Math.max(0, f.offsetTop - E.offsetTop - 60); // la fiche de la créature choisie, sans perdre la grille de vue
  let image = '', bas = () => null;
  function afficher(opt = {}) {
    if (opt.image) image = opt.image; if (opt.bas) bas = opt.bas; if (opt.choisie) choisie = opt.choisie; if (opt.onglet) onglet = opt.onglet;
    const E = enc(), y = opt.haut ? 0 : E.scrollTop; E.innerHTML = ''; E.append(tete(image), onglets()); const Z = el('div', 'page-ile'); E.append(Z); ({ equipe, boutique, talents })[onglet](Z); const b = bas(); if (b) E.append(b); E.scrollTop = y;
  }
  return { afficher, prix, get choisie() { return choisie; } };
}
