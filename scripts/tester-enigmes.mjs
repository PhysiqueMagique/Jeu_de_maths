// Vérifie les énigmes et les problèmes du feu de camp : node scripts/tester-enigmes.mjs
import { enigme, verifier, probleme, operer, TITRES } from '../combat-3d/ile/enigmes.js';
import { juste } from '../combat-3d/ile/calculs.js';
let graine = 4321; const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
let n = 0, fautes = 0; const faute = (...m) => { if (fautes++ < 15) console.log('✗', ...m); };
for (const f of Object.keys(TITRES)) for (let p = 1; p <= 10; p++) {
  const vus = new Set();
  for (let i = 0; i < 2000; i++) {
    const E = enigme(f, p, rnd); n++; vus.add(E.texte + JSON.stringify(E.pieces || E.nombres || E.cartes || E.total || ''));
    if (/NaN|undefined|null/.test(E.texte + (E.aide || '') + E.etapes.join())) faute(f, p, 'texte brisé', E.texte, E.etapes);
    if (E.type === 'graine') { // rejoue la solution, avec les graines données
      const l = E.nombres.slice(); let v = null; for (const pas of E.solution) { const [a, o, b, , r] = pas.split(' '), w = operer(+a, o === '−' ? '-' : o, +b); if (w !== +r) faute(f, p, 'pas faux', pas); if (v === null) l.splice(l.indexOf(+a), 1); else if (+a !== v) faute(f, p, 'suite', E.solution); if (!l.includes(+b)) faute(f, p, 'graine absente', b); l.splice(l.indexOf(+b), 1); v = w; }
      if (v !== E.cible || !verifier(E, v).bon || verifier(E, v + 1).bon) faute(f, p, 'cible', E);
    } else {
      if (!verifier(E, E.solution).bon) faute(f, p, 'solution refusée', JSON.stringify(E));
      if (E.type === 'braises' && (verifier(E, []).bon || verifier(E, E.pieces.map((_, k) => k)).bon)) faute(f, p, 'trop facile', JSON.stringify(E.pieces));
      if (E.type === 'cloche') { if (E.solution <= E.a - 1e-9 || E.solution > E.b + 1e-9 || Math.abs((E.solution - E.a) / E.cran - Math.round((E.solution - E.a) / E.cran)) > 1e-6) faute(f, p, 'cloche', JSON.stringify(E)); if (verifier(E, E.solution + E.cran).bon) faute(f, p, 'cran', E.texte); }
      if (E.type === 'glissade' && (verifier(E, []).bon || Math.abs(E.depart) > E.bout || Math.abs(E.cible) > E.bout)) faute(f, p, 'glissade', JSON.stringify(E));
      if (E.type === 'constellation' && (!Number.isInteger(E.solution) || !Number.isInteger(E.deja) || E.deja >= E.solution || E.solution > E.total)) faute(f, p, 'ciel', JSON.stringify(E));
    }
  }
  if (vus.size < 8) { console.log('peu varié :', f, p, vus.size); if (vus.size < 4) fautes++; }
}
for (let p = 1; p <= 10; p++) for (let i = 0; i < 4000; i++) { const q = probleme(p, rnd); n++; if (/NaN|undefined/.test(q.texte + q.etapes.join())) faute('camp', p, q.texte); if (Math.abs(eval(q.eq.replace('?', '(' + q.rep.bonne + ')'))) > 1e-6 || !(q.rep.bonne > 0) || String(q.rep.bonne).length > 6 || !juste(q, [q.rep.bonne])) faute('camp', p, q.texte, q.rep.bonne, q.eq); }
console.log(n + ' énigmes et problèmes vérifiés, ' + fautes + ' faute(s)'); process.exit(fautes ? 1 : 0);
