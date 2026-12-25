// L'album des créatures : un grand livre ouvert, une double page par famille (plus une page pour les rares et Brumaro). S'ouvre depuis le grimoire et depuis le camp.
import { ESPECES, SORTES, TOUTES, FAMILLES, BRUMARO, FEMININS, nomDe, motsDe, deF } from './creatures.js';
import * as P from './progres.js';
export function outilsAlbum({ M, O, col, el, bt, IMG }) {
  const PAGES = [...Object.keys(FAMILLES), 'rares'], ICI = Object.keys(ESPECES), deQui = p => p === 'rares' ? [...ICI.filter(id => ESPECES[id].sorte === 'rare'), 'brumaro'] : ICI.filter(id => ESPECES[id].famille === p);
  const fiche = id => id === 'brumaro' ? (col().finale ? { libre: true, brumaro: true, amitie: 0 } : null) : col().creatures[id] || null, ami = id => !!(fiche(id) || {}).libre, fem = id => FEMININS.includes(id);
  const compte = () => { const l = P.amis(col()); return { amis: l.length, total: ICI.length, eveils: l.filter(id => col().creatures[id].eveil).length, eveilsTotal: ICI.filter(id => ESPECES[id].eveil).length }; };
  let livre = null, page = 'feu', choisi = null, forme = 0;
  const image = (id, eveil, connu) => { const c = fiche(id), i = el('img', connu ? '' : 'ombre'); i.alt = ''; i.src = O.portrait(id, eveil); if (connu && c && c.brille) i.style.filter = O.filtre(id, true); return i; };
  function vers(p, id) { page = p; const l = deQui(p); choisi = id || l.find(ami) || l[0]; forme = (fiche(choisi) || {}).eveil ? 1 : 0; dessiner(); }
  function dessiner() {
    const F = FAMILLES[page], G = livre.querySelector('.p-g'), D = livre.querySelector('.p-d'), l = deQui(page), n = l.filter(ami).length; livre.style.setProperty('--f', F ? F.couleur : '#b98cf0');
    livre.querySelectorAll('.signets button').forEach(b => b.classList.toggle('actif', b.dataset.p === page));
    G.innerHTML = '<div class="a-titre"><img alt="" src="' + IMG + (F ? 'embleme-' + page : 'embleme-eveil') + '.webp"><h2></h2></div><p class="a-info"></p><div class="a-grille"></div><p class="a-compte"></p>';
    G.querySelector('h2').textContent = F ? 'Famille ' + deF(F) : 'Les créatures rares';
    G.querySelector('.a-info').innerHTML = F ? F.notion + ' · ' + F.lieu : 'Chacune appartient à deux familles. On les croise à partir du niveau 7 d’un lieu.';
    const g = G.querySelector('.a-grille');
    for (const id of l) {
      const c = fiche(id), e = id === 'brumaro' ? BRUMARO : ESPECES[id], b = bt('<span class="a-im"></span><b></b><small></small>', (id === choisi ? 'actif ' : '') + (c && c.libre ? 'est-ami' : c ? 'est-vu' : ''), () => { choisi = id; forme = (fiche(id) || {}).eveil ? 1 : 0; M.son('piece'); dessiner(); if (c && c.libre) M.son('cri', id, 'salut', { eveil: !!c.eveil, force: .8 }); });
      b.querySelector('.a-im').appendChild(image(id, !!(c && c.eveil), !!c)); b.querySelector('b').textContent = c ? nomDe(id, c.eveil) : '???'; b.querySelector('small').textContent = id === 'brumaro' ? 'Le cœur de la brume' : SORTES[e.sorte].nom + (c && c.libre ? ' · niv.\u00a0' + c.niveau : ''); g.appendChild(b);
    }
    G.querySelector('.a-compte').textContent = n + (n > 1 ? ' amis' : ' ami') + ' sur ' + l.length + (F ? ' · ' + l.filter(id => (fiche(id) || {}).eveil).length + ' éveil' + (l.filter(id => (fiche(id) || {}).eveil).length > 1 ? 's' : '') + ' sur ' + l.length : '');
    droite(D);
  }
  function droite(D) {
    const id = choisi, c = fiche(id), e = id === 'brumaro' ? BRUMARO : ESPECES[id], T = TOUTES[e.famille], f2 = fem(id) ? 'e' : ''; D.innerHTML = '<div class="a-grand"></div><h2></h2><p class="a-sorte"></p><p class="a-mots"></p><div class="a-faits"></div>';
    if (forme && !(c && c.eveil)) forme = 0; const g = D.querySelector('.a-grand'); g.appendChild(image(id, !!forme, !!c));
    if (e.eveil) { const v = el('div', 'a-formes'); [0, 1].forEach(k => { const su = k ? c && c.eveil : !!c, b = bt('', k === forme ? 'actif' : '', () => { if (!su) return M.son('erreur'); forme = k; M.son('piece'); droite(D); }); b.title = k ? 'Forme éveillée' : 'Première forme'; b.setAttribute('aria-label', b.title); b.appendChild(image(id, !!k, su)); v.appendChild(b); if (!k) v.appendChild(el('i', '', '➜')); }); g.appendChild(v); }
    D.querySelector('h2').textContent = c ? nomDe(id, forme) : '???'; D.querySelector('.a-sorte').textContent = T.icone + ' ' + T.nom + ' · ' + (id === 'brumaro' ? 'Le cœur de la brume' : SORTES[e.sorte].nom + (forme ? ' éveillé' + (e.sorte === 'rare' ? 'e' : '') : ''));
    D.querySelector('.a-mots').textContent = c ? '« ' + motsDe(id, forme) + ' »' : id === 'brumaro' ? 'Quelqu’un pleure au cœur de la brume…' : 'Une créature à découvrir!';
    const Z = D.querySelector('.a-faits'), li = h => Z.appendChild(el('p', '', h)), ou = e.sorte === 'rare' ? T.familles.map(f => TOUTES[f].lieu.toLowerCase()).join(' ou ') : (T.lieu || '').toLowerCase();
    if (id === 'brumaro') return void li(c ? '🌤️ Libéré! Il habite au camp avec ses nouveaux amis.' : '🗺️ Va au cœur de la brume, tout en haut de la carte.');
    if (!c) li('🗺️ ' + (e.sorte === 'gardien' ? 'Il garde ' + ou + ' : niveaux 5 et 10.' : 'On ' + (f2 ? 'la' : 'le') + ' croise dans ' + ou + (e.sorte === 'rare' ? ', à partir du niveau 7.' : (e.des || 1) > 1 ? ', à partir du niveau ' + e.des + '.' : '.')));
    else if (!c.libre) { const n = Math.max(1, SORTES[e.sorte].amitie - (c.amitie || 0)); li('🌫️ Déjà rencontré' + f2 + '! Encore ' + n + (n > 1 ? ' rencontres réussies' : ' rencontre réussie') + ' et vous serez amis.'); }
    else {
      const m = P.medaille(c), N = P.MEDAILLES[m + 1], E = SORTES[e.sorte].eveil; li('<img alt="" src="' + IMG + 'amitie-' + P.MEDAILLES[m].id + '.webp"> Niveau ' + c.niveau + ' · médaille ' + (/^[ao]/.test(P.MEDAILLES[m].nom) ? 'd’' : 'de ') + P.MEDAILLES[m].nom + (N ? '' : ' ✨'));
      if (E && !c.eveil) li('🌟 S’éveille au niveau ' + E.niveau + ', avec ' + E.essences + ' essences ' + deF(T) + '.'); else if (c.brille || P.cristal(c)) li('✨ Amis pour la vie : ' + (f2 ? 'elle' : 'il') + ' peut scintiller!'); else if (N) li('💛 Encore ' + Math.ceil(N.des - (c.amitie || 0)) + ' d’amitié avant la médaille ' + (/^[ao]/.test(N.nom) ? 'd’' : 'de ') + N.nom + '.');
    }
  }
  function touches(e) { if (!livre) return; if (e.key === 'Escape') { fermer(); } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { tourner(e.key === 'ArrowRight' ? 1 : -1); } else return; e.preventDefault(); e.stopPropagation(); }
  function tourner(s) { const i = PAGES.indexOf(page) + s; if (i < 0 || i >= PAGES.length) return; M.son('piece'); vers(PAGES[i]); }
  function fermer() { if (livre) livre.remove(); livre = null; removeEventListener('keydown', touches, true); }
  function ouvrir(p) {
    fermer(); livre = el('div', 'album-ile', '<div class="album-l"><div class="signets"></div><div class="p-g"></div><div class="p-d"></div></div>'); const L = livre.querySelector('.album-l'), S = livre.querySelector('.signets');
    for (const x of PAGES) { const b = bt('<img alt="" src="' + IMG + (x === 'rares' ? 'embleme-eveil' : 'embleme-' + x) + '.webp"><span>' + (x === 'rares' ? 'Rares' : FAMILLES[x].nom) + '</span>', '', () => { M.son('piece'); vers(x); }); b.dataset.p = x; b.style.setProperty('--c', x === 'rares' ? '#b98cf0' : FAMILLES[x].couleur); S.appendChild(b); }
    const X = bt('✕', 'a-fermer', () => { M.son('piece'); fermer(); }); X.setAttribute('aria-label', 'Fermer l’album'); X.title = 'Fermer l’album'; L.appendChild(X);
    M.$('scene').appendChild(livre); addEventListener('keydown', touches, true); vers(p || page);
  }
  return { ouvrirAlbum: ouvrir, fermerAlbum: fermer, compteAlbum: compte };
}
