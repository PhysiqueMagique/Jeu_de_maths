// Le navire volant en 3D : réparé (cercle 2) ou magnifique (cercle 3). Il flotte derrière le camp, passe dans le ciel au départ d'une expédition, et s'envole dans les cinématiques « ENVOL ».
// L'épave (cercle 1) reste une image : images/navire-1.webp. Modèles : la proue regarde vers la gauche, comme les créatures.
const MODELES = { 2: 'NavireRepare', 3: 'NavireMagnifique' };
export function outilsNavire(M) {
  const { THREE, scene, tween, lisse } = M, modeles = {}, presents = new Set();
  const charger = cercle => !MODELES[cercle] ? Promise.resolve(null) : modeles[cercle] ||= (async () => {
    const r = await fetch('./ile/modeles/' + MODELES[cercle] + '.json'); if (!r.ok) throw new Error('Navire introuvable'); const j = await r.json(); for (const x of j.buffers) if (x.uri.startsWith('data:')) x.uri = M.versBlob(x.uri);
    const g = await M.chargeur.parseAsync(JSON.stringify(j), './ile/modeles/'), b = new THREE.Box3().setFromObject(g.scene), c = b.getCenter(new THREE.Vector3()); return { scene: g.scene, H: b.max.y - b.min.y, bas: b.min.y, cx: c.x, cz: c.z };
  })().then(g => (modeles[cercle].pret = g));
  // taille : hauteur du navire; cap : 0 = de profil, proue à gauche; positif = la proue tourne vers nous
  function creer(cercle, { x = 0, y = 0, z = 0, taille = 3.4, cap = .3, droite = false } = {}) {
    const g = modeles[cercle] && modeles[cercle].pret; if (!g) return null; const racine = new THREE.Group(), pont = new THREE.Group(), corps = g.scene.clone(true), e = taille / g.H, mats = [];
    corps.scale.multiplyScalar(e); corps.position.set(-g.cx * e, -g.bas * e, -g.cz * e); const tour = new THREE.Group(); tour.add(corps); pont.add(tour); racine.add(pont);
    corps.traverse(o => { if (!o.isMesh) return; const map = o.material.map, m = o.material = new THREE.MeshStandardMaterial({ map, roughness: .85, metalness: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .3 }); m.color.setScalar(.68); o.castShadow = true; mats.push(m); });
    const n = { cercle, racine, pont, tour, mats, h: taille, t: Math.random() * 9, vole: 1, roulis: 0, flash: 0 }; tour.rotation.y = cap; if (droite) racine.scale.x = -1; racine.position.set(x, y, z); scene.add(racine); presents.add(n); return n;
  }
  function retirer(n) { if (!n || !presents.delete(n)) return; scene.remove(n.racine); for (const m of n.mats) m.dispose(); }
  function animer(dt) { // il monte et descend doucement, et tangue un peu; vole : 0 posé sur le sable, 1 en l'air
    for (const n of presents) { const t = n.t += dt; n.pont.position.y = n.vole * n.h * .03 * Math.sin(t * 1.1); n.pont.rotation.z = n.roulis + n.vole * .028 * Math.sin(t * .8 + 1); n.flash = Math.max(0, n.flash - dt * .9); for (const m of n.mats) m.emissiveIntensity = .3 + n.flash * 1.1; }
  }
  const aller = (n, a, d, courbe = lisse) => { const p = n.racine.position, de = p.clone(), vers = new THREE.Vector3(...a); return tween(d, k => { p.lerpVectors(de, vers, courbe(k)); }); };
  // Au départ d'une expédition : le navire a déposé l'équipe et repart au-dessus des arbres
  async function passer(cercle) { const n = creer(cercle, { x: -9.5, y: .5, z: -12, taille: 2.5, cap: .2, droite: true }); if (!n) return; n.roulis = -.05; await aller(n, [15, 1.9, -14], 7.5, k => k * k * .55 + k * .45); retirer(n); }
  return { charger, creer, retirer, animer, aller, passer, vider() { [...presents].forEach(retirer); } };
}
