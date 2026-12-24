// Les créatures à quatre pattes : marche, respiration, regard, queue et poses d'attaque, faites par code sur le squelette de Tripo (aucune animation à acheter).
// Les os sont reconnus par leur nom (0_Left_Limb_0, Head_1, Tail_0…) et l'avant du corps est mesuré sur le modèle : rien à régler pour une nouvelle créature.
// Trompe et ailes : os « Trompe_0… » et « Aile_Left_0… » (squelettes refaits par scripts/ile/squelettes.py).
// Repère du modèle : « côté » = l'axe qui traverse les hanches (positif : le museau descend, la patte recule), « haut », « avant ».
export function lireSquelette(THREE, scene) { // une fois par modèle; null s'il n'a pas quatre pattes
  scene.updateMatrixWorld(true); const os = [], pos = {}, v = () => new THREE.Vector3(); scene.traverse(o => { if (o.isBone) { os.push(o); pos[o.name] = o.getWorldPosition(v()); } });
  const pattes = {}; for (const o of os) { const m = /(\d)_(Left|Right)_Limb_(\d)$/.exec(o.name); if (m) ((pattes[m[1]] ||= {})[m[2]] ||= [])[+m[3]] = o.name; }
  const paires = Object.values(pattes).filter(p => p.Left && p.Right && p.Left[1] && p.Right[1]); if (paires.length < 2) return null;
  const tete = os.filter(o => /Head_\d$/.test(o.name)).map(o => o.name).sort(), colonne = os.filter(o => /Spine_\d$/.test(o.name)).map(o => o.name).sort(); if (!tete.length || !colonne.length) return null;
  const milieu = (p, k) => { const a = l => pos[l[Math.min(k, l.length - 1)]]; return a(p.Left).clone().add(a(p.Right)).multiplyScalar(.5); }, T = pos[tete[tete.length - 1]], plan = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  paires.sort((a, b) => plan(milieu(a, 0), T) - plan(milieu(b, 0), T)); const [avantP, arriereP] = paires;
  const avant = milieu(avantP, 0).sub(milieu(arriereP, 0)).setY(0).normalize(), haut = new THREE.Vector3(0, 1, 0), cote = haut.clone().cross(avant);
  const dans = (o, re) => { let ok = false; o.traverse(x => { if (re.test(x.name)) ok = true; }); return ok; }, bassin = scene.getObjectByName(colonne[0]);
  const queue = []; let q = os.find(o => /Tail_0$/.test(o.name)) || bassin.children.find(o => o.isBone && !dans(o, /Limb|Spine|Head/)); while (q) { queue.push(q.name); q = q.children.find(x => x.isBone); }
  const suite = re => os.filter(o => re.test(o.name)).map(o => o.name).sort(), trompe = suite(/Trompe_\d$/), ailes = { Left: suite(/Aile_Left_\d$/), Right: suite(/Aile_Right_\d$/) }; // seulement chez certaines créatures (squelettes.py)
  const pointes = []; for (const n of tete) for (const o of scene.getObjectByName(n).children) if (o.isBone && !dans(o, /Limb|Head|Trompe/)) pointes.push(o.name); // oreilles et mèches
  const repos = {}; for (const o of os) { const P = o.parent.getWorldQuaternion(new THREE.Quaternion()); repos[o.name] = { r: o.quaternion.clone(), P, Pi: P.clone().invert() }; }
  const fin = l => l[l.length - 1], pied = pos[fin(arriereP.Left)].clone().add(pos[fin(arriereP.Right)]).multiplyScalar(.5).setY(0);
  return { avantP, arriereP, tete, colonne, queue, pointes, trompe, ailes, repos, avant, haut, cote, pied };
}
const doux = (a, b, k) => a + (b - a) * k;
export function brancher(THREE, S, corps) { // une fois par créature affichée : rend la fonction qui pose le squelette
  const os = {}; corps.traverse(o => { if (S.repos[o.name]) os[o.name] = o; });
  const q = new THREE.Quaternion(), a = new THREE.Quaternion(); let marche = 0, phase = Math.random() * 6, triste = 0;
  const tourner = (nom, c, h = 0, av = 0) => { const o = os[nom], r = S.repos[nom]; if (!o) return; q.setFromAxisAngle(S.cote, c); if (h) q.premultiply(a.setFromAxisAngle(S.haut, h)); if (av) q.multiply(a.setFromAxisAngle(S.avant, av)); o.quaternion.copy(r.Pi).multiply(q).multiply(r.P).multiply(r.r); };
  // p : t = horloge de la créature, marche 0-1, saut 0-1 (pattes repliées), etire 0-1 (bond : pattes allongées), cabre 0-1 (se dresse), non -1 à 1 (secoue la tête), triste 0-1, lourd = gardien
  return (dt, p) => {
    marche = doux(marche, p.marche || 0, Math.min(1, dt * 9)); triste = doux(triste, p.triste || 0, Math.min(1, dt * 3)); phase += dt * (p.lourd ? 8.5 : 12.5) * Math.max(.35, marche);
    const t = p.t, saut = p.saut || 0, etire = p.etire || 0, cabre = p.cabre || 0, plie = Math.max(saut * (1 - etire), 0), A = (p.lourd ? .36 : .46) * marche;
    for (const [paire, devant] of [[S.avantP, true], [S.arriereP, false]]) for (const cote of ['Left', 'Right']) {
      const f = phase + ((cote === 'Left') === devant ? 0 : Math.PI), l = paire[cote], leve = Math.max(0, Math.cos(f)) * marche;
      let h = -A * Math.sin(f) - (devant ? .38 : -.2) * plie + (devant ? -.75 : .7) * etire, g = .75 * leve + (devant ? .95 : -.55) * plie;
      if (devant) { h += -.35 * cabre * (cote === 'Left' ? 1 : .55); g += 1.05 * cabre * (cote === 'Left' ? 1 : .8); } else h += .42 * cabre; // dressé : les pattes d'en avant se replient, celles d'en arrière restent au sol
      tourner(l[0], h, 0, .025 * Math.sin(t * 1.1) * (1 - marche)); tourner(l[1], g); if (l[2]) tourner(l[2], -.45 * leve + (devant ? .3 * plie : .25 * plie));
    }
    const souffle = Math.sin(t * 2.2), regard = (.2 * Math.sin(t * .47) + .12 * Math.sin(t * 1.13 + 1)) * (1 - triste) * (1 - .6 * marche), n = S.tete.length > 1 ? 2 : 1;
    if (S.colonne[1]) tourner(S.colonne[1], .015 * souffle + .03 * marche * Math.sin(phase * 2), .05 * marche * Math.sin(phase));
    for (let k = 0; k < n; k++) tourner(S.tete[k], (.025 * souffle + .32 * triste + .22 * cabre - .1 * saut + .05 * marche * Math.sin(phase * 2 + 1)) / n, (k ? regard + .55 * (p.non || 0) : 0), (k ? .07 * Math.sin(t * .83) * (1 - triste) : 0));
    S.queue.forEach((nom, k) => { const w = Math.sin(t * (p.lourd ? 1.9 : 2.7) + marche * phase * .3 - k * .75) * (.09 + .035 * k) * (1 - .6 * triste) * (1 + .8 * (p.joie || 0)); tourner(nom, (k ? 0 : -.55 * triste - .15 * marche) - .04 * Math.sin(t * 1.7 - k), w * .8, w); });
    S.trompe.forEach((nom, k) => tourner(nom, -.34 * (p.joie || 0) - .2 * cabre + .1 * triste + (.05 + .03 * k) * Math.sin(t * 1.3 - k * .7), .05 * Math.sin(t * .8 - k * .6))); // la trompe se lève de joie
    const vol = Math.max(saut, cabre, p.joie || 0), bat = (.1 + .42 * vol) * Math.sin(t * (2 + 9 * vol)) + .35 * vol - .3 * triste; // les ailes battent quand elle bondit
    for (const [l, sens] of [[S.ailes.Left, 1], [S.ailes.Right, -1]]) l.forEach((nom, k) => tourner(nom, 0, 0, sens * bat * (k ? .6 : 1)));
    S.pointes.forEach((nom, k) => tourner(nom, .06 * Math.sin(t * 2.1 + k * 2) - .16 * triste, 0, .05 * Math.sin(t * 1.6 + k)));
  };
}
