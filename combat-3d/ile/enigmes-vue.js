// L'affichage des énigmes. jouerEnigme(outils, énigme, manche, étoiles) → Promise(true si elle est réussie). Deux essais, puis la solution est montrée.
import { verifier, operer, frTexte } from './enigmes.js';
import { fra } from './calculs.js';
const nb = x => String(Math.round(x * 1000) / 1000).replace('.', ',').replace('-', '−'), signe = x => (x < 0 ? '−' : '+') + ' ' + Math.abs(x);
// Le ciel de la constellation : des rangées qui tombent juste (10 par rangée quand on peut : 1 colonne = 10 % du ciel).
export const colonnesCiel = t => t === 25 ? 5 : t > 50 && t % 20 === 0 ? 20 : [10, 8, 9, 6, 7, 5].find(c => t % c === 0) || 10;
// Filet de sécurité : si le contenu dépasse du panneau, on le réduit jusqu'à ce qu'il entre (rien ne sort de l'écran, « Vérifier » reste visible).
export function tenir(boite) { boite.style.fontSize = ''; for (let k = .95; k > .45 && boite.scrollHeight > boite.clientHeight + 1; k -= .05) boite.style.fontSize = k.toFixed(2) + 'em'; }
export function jouerEnigme({ el, bt, son, boite, F, tween, clavier }, E, manche, etoiles) {
  return new Promise(fini => {
    let essais = 0, bloque = false, solution = false, reponse = null, dessiner = () => {}, touches = () => false, avant = null; // avant : une animation à jouer avant de vérifier
    boite.className = 'enigme visible e-' + E.type; boite.style.setProperty('--f', F.couleur); boite.innerHTML = '';
    const tete = el('div', 'e-tete', '<b>' + F.icone + ' ' + E.titre + '</b><span class="e-etoiles">' + [0, 1, 2].map(i => i < manche ? (etoiles[i] ? '⭐' : '▫️') : i === manche ? '✨' : '·').join(' ') + '</span>');
    const texte = el('div', 'e-texte', E.texte + (E.aide ? '<small>' + E.aide + '</small>' : '')), zone = el('div', 'e-zone'), indice = el('div', 'e-indice', '&nbsp;'), pied = el('div', 'e-pied');
    boite.append(tete, texte, zone, indice, pied);
    const dire = (t, cls = '') => { indice.innerHTML = t || '&nbsp;'; indice.className = 'e-indice ' + cls; };
    const ok = bt('Vérifier', 'principal e-ok', () => valider());
    async function valider() {
      if (bloque) return; if (solution) { fermer(false); return; } const rep = reponse(); if (rep === undefined) return; bloque = true; if (avant) await avant(rep); const v = verifier(E, rep);
      if (v.bon) return reussi(); essais++; son('erreur'); bloque = false; if (essais >= 2) return montrer(); dire(v.indice + ' <b>Essaie encore une fois!</b>', 'non');
    }
    function reussi() { bloque = true; son('ding'); boite.append(el('div', 'bravo-t', ['Bravo!', 'Super!', 'Génial!', 'Exactement!'][Math.floor(Math.random() * 4)])); setTimeout(() => fermer(true), 900); }
    function montrer() { solution = true; zone.innerHTML = ''; zone.append(el('div', 'q-corr', '<b>Voici comment faire</b>' + E.etapes.map(s => '<p>' + s + '</p>').join(''))); dire(''); pied.innerHTML = ''; ok.textContent = 'Compris! ➜'; pied.append(ok); tenir(boite); ok.focus({ preventScroll: true }); }
    function fermer(r) { clavier(null); boite.classList.remove('visible'); fini(r); }
    clavier(ev => { if (ev.key === 'Enter' && !ev.repeat && (pied.contains(ok) || solution)) { valider(); return true; } return !solution && !bloque && touches(ev.key); });

    if (E.type === 'braises') {
      const pris = new Set(), D = E.commun, but = E.cible[0] / E.cible[1], large = Math.max(1, but) * 1.25;
      const jauge = E.jauge ? el('div', 'jauge', '<i></i><u style="left:' + but / large * 100 + '%"></u><em style="left:' + but / large * 100 + '%">' + frTexte(...E.cible) + '</em>') : el('div', 'foyer', '');
      const l = el('div', 'braises'); E.pieces.forEach(([a, b], i) => l.append(bt(fra(a, b) + '<s style="width:' + a / b * 100 + '%"></s>', 'braise', () => { if (bloque) return; pris.has(i) ? pris.delete(i) : pris.add(i); son('piece'); dire(''); dessiner(); })));
      dessiner = () => { [...l.children].forEach((x, i) => { x.classList.toggle('pris', pris.has(i)); x.setAttribute('aria-pressed', pris.has(i)); }); if (E.jauge) { const s = [...pris].reduce((t, i) => t + E.pieces[i][0] / E.pieces[i][1], 0); jauge.querySelector('i').style.width = Math.min(100, s / large * 100) + '%'; } else jauge.innerHTML = '🔥 ' + ([...pris].map(i => fra(...E.pieces[i])).join(' + ') || '…'); };
      zone.append(jauge, l); reponse = () => pris.size ? [...pris] : (dire('Choisis des braises.', 'non'), undefined); touches = k => { const i = +k - 1; if (l.children[i]) { l.children[i].click(); return true; } return false; }; dessiner(); void D;
    }
    if (E.type === 'cloche') {
      const H = 300, y0 = 16, y1 = 284, N = Math.round((E.b - E.a) / E.cran); let k = Math.round(N / 2); if (Math.abs(E.a + k * E.cran - E.solution) < E.cran / 2) k = Math.max(0, k - Math.max(1, Math.round(N / 5))); const y = v => y0 + (v - E.a) / (E.b - E.a) * (y1 - y0); let t = '';
      const nT = Math.round((E.b - E.a) / E.pas), parGros = Math.round(E.gros / E.pas), dec = Math.round(E.a / E.pas); for (let i = 0; i <= nT; i++) { const v = E.a + i * E.pas, gros = (dec + i) % parGros === 0; t += '<line x1="150" x2="' + (gros ? 186 : 170) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#fff" stroke-width="' + (gros ? 3 : 1.6) + '" opacity="' + (gros ? 1 : .7) + '"/>' + (gros ? '<text x="194" y="' + (y(v) + 6) + '" fill="#fff" font-size="18" font-weight="700">' + nb(v) + ' m</text>' : ''); }
      zone.innerHTML = '<svg viewBox="0 0 300 ' + H + '" class="mer"><defs><linearGradient id="eMer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fdcff"/><stop offset="1" stop-color="#123a86"/></linearGradient></defs><rect width="300" height="' + H + '" rx="16" fill="url(#eMer)"/><g fill="#fff" opacity=".25"><circle cx="262" cy="70" r="6"/><circle cx="274" cy="120" r="4"/><circle cx="256" cy="190" r="7"/><circle cx="272" cy="240" r="4"/></g><line x1="150" x2="150" y1="' + y0 + '" y2="' + y1 + '" stroke="#fff" stroke-width="3"/>' + t + '<g class="cloche"><line x1="92" x2="92" y1="-400" y2="-20" stroke="#5b3a1e" stroke-width="3"/><path d="M60 14c0-24 12-38 32-38s32 14 32 38z" fill="#ffd45c" stroke="#8a5a10" stroke-width="3"/><circle cx="92" cy="-3" r="10" fill="#bff0ff" stroke="#8a5a10" stroke-width="3"/><path d="M124 0l24 0" stroke="#ff5a4a" stroke-width="4"/><path d="M150 0l-13-8v16z" fill="#ff5a4a"/></g></svg>';
      const svg = zone.firstChild, cl = svg.querySelector('.cloche'), bs = el('div', 'e-cotes'); bs.append(bt('▲', '', () => bouge(-1)), bt('▼', '', () => bouge(1))); bs.children[0].setAttribute('aria-label', 'Monter la cloche'); bs.children[1].setAttribute('aria-label', 'Descendre la cloche'); zone.append(bs);
      dessiner = () => cl.setAttribute('transform', 'translate(0 ' + y(E.a + k * E.cran) + ')'); const bouge = d => { if (bloque) return; k = Math.max(0, Math.min(N, k + d)); dire(''); dessiner(); };
      const pointe = ev => { const r = svg.getBoundingClientRect(), v = ((ev.clientY - r.top) / r.height * H - y0) / (y1 - y0); k = Math.max(0, Math.min(N, Math.round(v * N))); dire(''); dessiner(); };
      svg.onpointerdown = ev => { if (bloque) return; svg.setPointerCapture(ev.pointerId); pointe(ev); svg.onpointermove = pointe; }; svg.onpointerup = svg.onpointercancel = () => { svg.onpointermove = null; };
      reponse = () => Math.round((E.a + k * E.cran) * 1000) / 1000; touches = c => { if (c === 'ArrowUp') bouge(-1); else if (c === 'ArrowDown') bouge(1); else return false; return true; }; dessiner();
    }
    if (E.type === 'graine') {
      let l = E.nombres.map((v, i) => ({ v, i })), a = null, op = null, passe = []; const g = el('div', 'graines'), o = el('div', 'operations'), h = el('div', 'e-calcul');
      const choisir = x => { if (bloque) return; dire(''); if (a === null || op === null) { a = a === x ? null : x; son('piece'); return dessiner(); } if (x === a) { op = null; return dessiner(); }
        const v = operer(a.v, op, x.v); if (v === null) { son('erreur'); dire(op === '÷' ? a.v + ' ÷ ' + x.v + ' ne tombe pas juste.' : 'On ne descend pas sous zéro ici.', 'non'); op = null; return dessiner(); }
        passe.push(l); const n = { v, i: Math.min(a.i, x.i), t: (passe.length > 1 ? '' : '') + a.v + ' ' + (op === '-' ? '−' : op) + ' ' + x.v + ' = ' + v }; l = l.filter(y => y !== a && y !== x).concat(n).sort((p, q) => p.i - q.i); a = n; op = null; son('piece'); dessiner(); if (v === E.cible) reussi(); };
      dessiner = () => { g.innerHTML = ''; l.forEach(x => g.append(bt('<b>' + x.v + '</b>', 'graine' + (x === a ? ' pris' : '') + (x.t ? ' poussee' : ''), () => choisir(x)))); o.innerHTML = ''; for (const s of E.ops) { const b = bt(s === '-' ? '−' : s, op === s ? 'pris' : '', () => { if (bloque || a === null) return dire('Choisis d’abord un nombre.', ''); op = op === s ? null : s; dessiner(); }); o.append(b); }
        h.innerHTML = passe.length ? l.filter(x => x.t).map(x => x.t).join(' &nbsp;·&nbsp; ') : 'Touche un nombre, une opération, puis un autre nombre.'; annuler.disabled = !passe.length; };
      const annuler = bt('↩ Annuler', '', () => { if (!passe.length || bloque) return; l = passe.pop(); a = op = null; dire(''); dessiner(); }), aide = bt('Montre-moi', '', () => { if (!bloque && !solution) montrer(); }); zone.append(g, o, h); pied.append(annuler, aide); setTimeout(() => tenir(boite));
      touches = c => { const s = { '*': '×', x: '×', '/': '÷', '+': '+', '-': '-' }[c]; if (s && E.ops.includes(s)) { o.children[E.ops.indexOf(s)].click(); return true; } if (c === 'Backspace') { annuler.click(); return true; } return false; }; dessiner(); return;
    }
    if (E.type === 'glissade') {
      const pris = [], m = E.bout, x = v => 24 + (v + m) / (2 * m) * 552, pas = m <= 10 ? 1 : m <= 20 ? 5 : 10; let t = '';
      for (let v = -m; v <= m; v += pas) t += '<line x1="' + x(v) + '" x2="' + x(v) + '" y1="' + (v ? 78 : 70) + '" y2="98" stroke="#fff" stroke-width="' + (v ? 2 : 4) + '"/>' + (pas > 1 || m <= 8 || v % 2 === 0 ? '<text x="' + x(v) + '" y="120" text-anchor="middle" fill="' + (v < 0 ? '#9fd8ff' : v ? '#ffe2a8' : '#fff') + '" font-size="17" font-weight="700">' + nb(v) + '</text>' : '');
      if (m === 20) for (let v = -20; v <= 20; v++) if (v % 5) t += '<line x1="' + x(v) + '" x2="' + x(v) + '" y1="84" y2="94" stroke="#fff" opacity=".6"/>';
      zone.innerHTML = '<svg viewBox="0 0 600 130" class="glace-l"><line x1="14" x2="586" y1="88" y2="88" stroke="#dff4ff" stroke-width="7" stroke-linecap="round"/>' + t + '<g transform="translate(' + x(E.cible) + ' 0)"><path d="M0 74V26" stroke="#fff" stroke-width="3"/><path d="M0 26l26 9-26 10z" fill="#ff6a5a"/></g><g class="luge"><ellipse cx="0" cy="74" rx="17" ry="5" fill="#b5702e"/><circle cx="0" cy="56" r="14" fill="#e8f7ff" stroke="#6fb4e0" stroke-width="3"/><circle cx="-4" cy="54" r="2" fill="#223"/><circle cx="6" cy="54" r="2" fill="#223"/></g></svg>';
      const luge = zone.querySelector('.luge'), l = el('div', 'poussees'), suite = el('div', 'e-calcul'); const place = v => luge.setAttribute('transform', 'translate(' + x(Math.max(-m, Math.min(m, v))) + ' 0)');
      E.cartes.forEach((c, i) => l.append(bt(signe(c), 'poussee-c ' + (c < 0 ? 'moins' : 'plus'), () => { if (bloque) return; const k = pris.indexOf(i); if (k >= 0) pris.splice(k, 1); else pris.push(i); son('piece'); dire(''); place(E.depart); dessiner(); })));
      dessiner = () => { [...l.children].forEach((b, i) => { b.classList.toggle('pris', pris.includes(i)); b.setAttribute('aria-pressed', pris.includes(i)); }); suite.textContent = nb(E.depart) + ' ' + pris.map(i => signe(E.cartes[i])).join(' ') + (pris.length ? ' = ?' : ''); }; zone.append(l, suite); place(E.depart); ok.textContent = 'Glisser!';
      reponse = () => pris.length ? [...pris] : (dire('Choisis au moins une poussée.', 'non'), undefined); avant = async rep => { let p = E.depart; for (const i of rep) { const d = E.cartes[i], p0 = p; son('fleche'); await tween(.55, k => place(p0 + d * k * (2 - k))); p += d; } };
      touches = k => { const i = +k - 1; if (l.children[i]) { l.children[i].click(); return true; } return false; }; dessiner();
    }
    if (E.type === 'constellation') {
      let n = E.deja; const ciel = el('div', 'ciel'), c = el('div', 'e-calcul'), col = colonnesCiel(E.total); ciel.style.setProperty('--col', col); for (let i = 0; i < E.total; i++) { const s = el('i', '', '★'); s.dataset.i = i; ciel.append(s); }
      const regle = v => { n = Math.max(E.deja, Math.min(E.total, v)); dire(''); dessiner(); }; dessiner = () => { [...ciel.children].forEach((s, i) => { s.className = i < E.deja ? 'deja' : i < n ? 'allumee' : ''; }); c.textContent = n + ' étoile' + (n > 1 ? 's' : '') + ' allumée' + (n > 1 ? 's' : '') + ' sur ' + E.total; };
      const pointe = ev => { const s = document.elementFromPoint(ev.clientX, ev.clientY); if (s && s.parentNode === ciel) return +s.dataset.i; return -1; }; let sens = 0;
      ciel.onpointerdown = ev => { if (bloque) return; const i = pointe(ev); if (i < 0) return; ciel.setPointerCapture(ev.pointerId); regle(i + 1 === n ? i : i + 1); sens = 1; }; ciel.onpointermove = ev => { if (!sens) return; const i = pointe(ev); if (i >= 0 && i + 1 !== n) regle(i + 1); }; ciel.onpointerup = ciel.onpointercancel = () => { sens = 0; };
      const bs = el('div', 'e-cotes'); bs.append(bt('−', '', () => regle(n - 1)), bt('+', '', () => regle(n + 1))); bs.children[0].setAttribute('aria-label', 'Une étoile de moins'); bs.children[1].setAttribute('aria-label', 'Une étoile de plus'); zone.append(ciel, bs, c); reponse = () => n;
      touches = k => { if (k === 'ArrowRight' || k === '+') regle(n + 1); else if (k === 'ArrowLeft' || k === '-') regle(n - 1); else return false; return true; }; dessiner();
    }
    pied.append(ok); tenir(boite);
  });
}
