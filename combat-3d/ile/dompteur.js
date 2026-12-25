// Le dompteur (ou la dompteuse) : le personnage du joueur sur l'île. Même squelette Mixamo que les héros; deux animations suffisent (« idle », « walk »),
// les gestes sont faits par code par-dessus : montrer la cible du doigt, sauter de joie, baisser la tête.
import { DOMPTEURS } from './creatures.js';
export function outilsDompteur(M) {
  const { THREE, scene, tween } = M, V = THREE.Vector3, Q = THREE.Quaternion, modeles = {}, presents = new Set();
  async function charger(id) {
    if (modeles[id]) return modeles[id]; const url = DOMPTEURS[id].modele, r = await fetch(url); if (!r.ok) throw new Error('Dompteur introuvable : ' + url);
    const j = await r.json(); for (const x of [...j.buffers, ...(j.images || [])]) if (x.uri && x.uri.startsWith('data:')) x.uri = M.versBlob(x.uri);
    const g = await M.chargeur.parseAsync(JSON.stringify(j), './ile/modeles/'), b = new THREE.Box3().setFromObject(g.scene), h = g.scene.getObjectByName('mixamorigHips').position; g.H = b.max.y - b.min.y; g.bas = b.min.y;
    for (const c of g.animations) for (const t of c.tracks) if (t.name === 'mixamorigHips.position') for (let i = 0; i < t.values.length; i += 3) { t.values[i] = h.x; t.values[i + 2] = h.z; } // sur place
    return (modeles[id] = g);
  }
  function creer(id) {
    const g = modeles[id], racine = new THREE.Group(), corps = M.clonerSquelette(g.scene), ech = M.H_HEROS * .9 / g.H; corps.scale.multiplyScalar(ech); corps.position.y = -g.bas * ech; racine.add(corps); scene.add(racine);
    corps.traverse(o => { if (!o.isMesh) return; const m = o.material = o.material.clone(); m.metalnessMap = null; m.metalness = 0; m.roughness = Math.max(m.roughness, .8); m.emissiveMap = m.map; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = .42; o.castShadow = true; o.frustumCulled = false; });
    const mixer = new THREE.AnimationMixer(corps), act = n => { const c = g.animations.find(a => a.name === n); return c && mixer.clipAction(c); }, repos = act('idle'), marche = act('walk'), os = n => corps.getObjectByName('mixamorig' + n);
    if (repos) repos.play(); if (marche) { marche.play(); marche.setEffectiveWeight(0); marche.setEffectiveTimeScale(1.6); }
    const d = { id, racine, corps, mixer, repos, marche, os: { tete: os('Head'), D: [os('RightArm'), os('RightForeArm'), os('RightHand')], G: [os('LeftArm'), os('LeftForeArm'), os('LeftHand')] }, y0: corps.position.y, pas: 0, pasCible: 0, montre: 0, joie: 0, triste: 0, saut: 0, h: M.H_HEROS * .9 };
    presents.add(d); return d;
  }
  function retirer(d) { if (!d) return; presents.delete(d); scene.remove(d.racine); d.corps.traverse(o => { if (o.isMesh) o.material.dispose(); }); }
  // tourne un os pour que le suivant soit dans la direction voulue (repère du monde), avec un poids de 0 à 1
  const p = new V(), c = new V(), q = new Q(), qi = new Q(), qm = new Q(), qp = new Q();
  function viser(os, suivant, dir, w) {
    os.updateWorldMatrix(true, false); suivant.updateWorldMatrix(false, false); p.setFromMatrixPosition(os.matrixWorld); c.setFromMatrixPosition(suivant.matrixWorld).sub(p).normalize();
    q.setFromUnitVectors(c, dir).slerp(qi.identity(), 1 - w); os.getWorldQuaternion(qm); os.parent.getWorldQuaternion(qp); os.quaternion.copy(qp.invert().multiply(q).multiply(qm)); os.updateWorldMatrix(false, false);
  }
  const dir = new V(), X = new V(1, 0, 0);
  function pencher(os, axe, angle) { os.updateWorldMatrix(true, false); os.getWorldQuaternion(qm); os.parent.getWorldQuaternion(qp); os.quaternion.copy(qp.invert().multiply(q.setFromAxisAngle(axe, angle)).multiply(qm)); } // autour d'un axe du monde
  function animer(dt) {
    for (const d of presents) {
      d.pas += (d.pasCible - d.pas) * Math.min(1, dt * 8); if (d.marche) { d.marche.setEffectiveWeight(d.pas); d.repos.setEffectiveWeight(1 - d.pas); } d.mixer.update(dt); d.corps.position.y = d.y0 + d.saut;
      if (d.montre > .001) { for (let i = 0; i < 2; i++) viser(d.os.D[i], d.os.D[i + 1], dir.set(1, .1 + .06 * i, .12).normalize(), d.montre); }
      if (d.joie > .001) for (const [k, s] of [['D', -1], ['G', 1]]) for (let i = 0; i < 2; i++) { dir.set(s * (.95 - .3 * i), .55 + .5 * i, .25).normalize().applyQuaternion(d.racine.quaternion); viser(d.os[k][i], d.os[k][i + 1], dir, d.joie); }
      if (d.triste > .001) pencher(d.os.tete, dir.copy(X).applyQuaternion(d.racine.quaternion), .42 * d.triste);
    }
  }
  const lisse = M.lisse;
  async function geste(d, nom) {
    if (!d) return;
    if (nom === 'montre') { await tween(.2, k => { d.montre = lisse(k); }); await M.pause(.5); await tween(.35, k => { d.montre = 1 - lisse(k); }); }
    if (nom === 'joie') { await tween(.18, k => { d.joie = lisse(k); }); for (let n = 0; n < 3; n++) await tween(.36, k => { d.saut = Math.sin(k * Math.PI) * d.h * .16; }); d.saut = 0; await tween(.35, k => { d.joie = 1 - lisse(k); }); }
    if (nom === 'triste') { await tween(.4, k => { d.triste = lisse(k); }); await M.pause(.9); await tween(.4, k => { d.triste = 1 - lisse(k); }); }
  }
  async function aller(d, x, z, duree, rot) { if (!d) return; const x0 = d.racine.position.x, z0 = d.racine.position.z; d.pasCible = 1; await tween(duree, k => { d.racine.position.x = x0 + (x - x0) * k; d.racine.position.z = z0 + (z - z0) * k; }); d.pasCible = 0; if (rot !== undefined) d.racine.rotation.y = rot; }
  return { charger, creer, retirer, animer, geste, aller };
}
