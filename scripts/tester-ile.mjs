// Vérifie les calculs de l'île des dompteurs : node scripts/tester-ile.mjs
// Chaque réponse est recalculée à partir de « eq », écrit séparément; les réponses doivent être simples à taper (et positives, sauf pour la Glace et Perce-neige).
import { CALCULS, NOTIONS, question, juste } from '../combat-3d/ile/calculs.js';
let graine = 12345; const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
let n = 0, fautes = 0; const faute = (f, p, m, q) => { if (fautes++ < 15) console.log('✗', f, p, m, q.court.replace(/<[^>]+>/g, ' '), q.eq, JSON.stringify(q.rep)); };
for (const f of Object.keys(CALCULS)) {
  if (CALCULS[f].length !== 10 || NOTIONS[f].length !== 10) throw new Error(f + ' : 10 paliers attendus');
  for (let p = 1; p <= 10; p++) {
    const vus = new Set();
    for (let i = 0; i < 4000; i++) {
      const q = question(f, p, rnd), R = q.rep; n++; vus.add(q.eq);
      if (/NaN|undefined|null/.test(q.texte + q.court + q.visuel + (q.corrige || '') + q.etapes.join())) faute(f, p, 'texte brisé', q);
      if (R.type === 'choix') { const d = eval(q.eq), b = d < -1e-9 ? 0 : d > 1e-9 ? 2 : 1; if (b !== R.bonne) faute(f, p, 'mauvais signe', q); if (!juste(q, R.bonne) || juste(q, (R.bonne + 1) % 3)) faute(f, p, 'choix', q); }
      else if (R.type === 'fraction') { if (Math.abs(eval(q.eq) - R.num / R.den) > 1e-9 || R.num < 1 || !Number.isInteger(R.num) || !Number.isInteger(R.den)) faute(f, p, 'fraction fausse', q); if (!juste(q, [R.num * 2, R.den * 2]) || juste(q, [R.num + 1, R.den])) faute(f, p, 'juste()', q); }
      else { if (Math.abs(eval(q.eq.replace('?', '(' + R.bonne + ')'))) > 1e-6) faute(f, p, 'nombre faux', q); if ((q.neg ? !Number.isInteger(R.bonne) || (f === 'perceneige' && !R.bonne) : !(R.bonne > 0)) || String(R.bonne).length > 6) faute(f, p, 'réponse bizarre', q); if (!juste(q, [R.bonne]) || juste(q, [R.bonne + 1])) faute(f, p, 'juste()', q); }
    }
    if (vus.size < 9) { fautes++; console.log('✗', f, p, 'seulement', vus.size, 'questions différentes'); }
  }
}
console.log(n + ' questions vérifiées, ' + fautes + ' faute(s)'); process.exit(fautes ? 1 : 0);
