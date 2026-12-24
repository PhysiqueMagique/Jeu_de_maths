// Les créatures en 3D : chargement, flammes qui ondulent, gestes faits par code, brume du chaos et attaques de chaque famille.
// « M » : les outils du jeu (voir ouvrirIle dans index.html).
import { ESPECES, SORTES, FAMILLES } from './creatures.js';
export function outils3d(M) {
  const { THREE, scene, tween, pause, lisse, son } = M;
  const modeles = {}, teintes = {}, vivantes = new Set(); let temps = 0;
  const TEINTE = { eau: { h: .53, s: .95, l: 1.02 }, plante: { h: .22, s: .72, l: .9 } }; // doublures : décalage de la couleur du feu vers l'eau ou la plante

  async function charger(nom) {
    if (modeles[nom]) return modeles[nom];
    const r = await fetch('./ile/modeles/' + nom + '.json'); if (!r.ok) throw new Error('Créature introuvable : ' + nom);
    const j = await r.json(); for (const x of j.buffers) if (x.uri.startsWith('data:')) x.uri = M.versBlob(x.uri);
    const g = await M.chargeur.parseAsync(JSON.stringify(j), './ile/modeles/'); g.doublure = !!(j.extras && j.extras.doublure);
    const b = new THREE.Box3().setFromObject(g.scene); g.H = b.max.y - b.min.y; g.bas = b.min.y; g.L = b.max.x - b.min.x;
    return (modeles[nom] = g);
  }
  const assurer = ids => Promise.all([...new Set(ids.map(id => ESPECES[id].modele))].map(charger));

  // La peinture d'une doublure, changée de teinte (l'orange du feu devient le bleu de l'eau ou le vert de la plante)
  function peinture(map, cle, teinte) {
    if (!teinte) return map; if (teintes[cle]) return teintes[cle];
    const im = map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data, col = new THREE.Color(), o = {}, T = TEINTE[teinte];
    for (let i = 0; i < p.length; i += 4) {
      const mx = Math.max(p[i], p[i + 1], p[i + 2]), mn = Math.min(p[i], p[i + 1], p[i + 2]); if (mx - mn < 26) continue; // le noir, le blanc et le gris ne changent pas
      col.setRGB(p[i] / 255, p[i + 1] / 255, p[i + 2] / 255).getHSL(o);
      col.setHSL((o.h * (teinte === 'plante' ? .9 : -.5) + T.h) % 1, Math.min(1, o.s * T.s), Math.min(1, o.l * T.l)); p[i] = col.r * 255; p[i + 1] = col.g * 255; p[i + 2] = col.b * 255;
    }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = map.flipY; t.colorSpace = map.colorSpace; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.anisotropy = 4; return (teintes[cle] = t);
  }
  // Ondulation : chaque sommet bouge selon « _onde » (1 aux pointes des flammes, 0 au visage et aux pattes). Voir scripts/ile/modele_commun.py.
  function onduler(mat, H, famille) {
    const u = mat.userData.u = { uT: { value: Math.random() * 20 }, uA: { value: H * (famille === 'feu' ? .05 : .036) }, uH: { value: H } };
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = 'attribute float _onde; uniform float uT, uA, uH;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 q = position / uH; float o = _onde * uA;
          transformed.x += o * (sin(q.y * 13. - uT * 6. + q.z * 5.) * .65 + sin(q.y * 27. - uT * 10. + q.x * 9.) * .35);
          transformed.z += o * .6 * sin(q.y * 15. - uT * 7. + 1.7 + q.x * 6.);
          transformed.y += o * (.75 * sin(q.x * 11. + q.y * 6. - uT * 5.) + .35 * sin(q.x * 23. - uT * 8.3)); }`);
    };
    mat.customProgramCacheKey = () => 'onde';
  }
  const VIOLET = new THREE.Color(0x3b1f58), BLANC = new THREE.Color(0xffffff);
  // cote : -1 = notre équipe (à gauche, regarde à droite), 1 = sauvage (à droite, regarde à gauche)
  function creer(id, cote = -1) {
    const e = ESPECES[id], g = modeles[e.modele], S = SORTES[e.sorte], h = M.H_HEROS * S.taille;
    const racine = new THREE.Group(), pivot = new THREE.Group(), corps = M.clonerSquelette(g.scene), ech = h / g.H, mats = [];
    corps.position.y = -g.bas * ech; corps.scale.multiplyScalar(ech); pivot.add(corps); racine.add(pivot);
    corps.traverse(o => {
      if (!o.isMesh) return; const map = peinture(o.material.map, e.modele + ':' + e.doublure, e.doublure);
      const m = new THREE.MeshStandardMaterial({ map, roughness: .85, metalness: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .38 });
      if (o.geometry.attributes._onde) onduler(m, g.H, e.famille); m.side = o.material.side; o.material = m; o.castShadow = true; o.frustumCulled = false; mats.push(m);
    });
    if (g.doublure) { if (cote < 0) pivot.scale.x = -1; pivot.rotation.y = -cote * .16; } else pivot.rotation.y = cote < 0 ? Math.PI / 2 - .55 : -Math.PI / 2 + .55; // les images regardent déjà à gauche
    const mixer = g.animations.length ? new THREE.AnimationMixer(corps) : null, actions = {}; if (mixer) for (const c of g.animations) actions[c.name] = mixer.clipAction(c);
    if (actions.idle) actions.idle.play();
    const c = { id, e, cote, racine, pivot, mats, mixer, actions, h, r: h * g.L / g.H / 2, ph: Math.random() * 9, flash: 0, brume: 0, saut: 0, vif: 1, rot0: pivot.rotation.y };
    scene.add(racine); vivantes.add(c); return c;
  }
  function retirer(c) { if (!c) return; vivantes.delete(c); scene.remove(c.racine); for (const m of c.mats) m.dispose(); }
  const centre = (c, k = .5) => c.racine.position.clone().add(new THREE.Vector3(0, c.h * k + c.pivot.position.y, 0));
  function animer(dt) {
    temps += dt;
    for (const c of vivantes) {
      const t = temps * c.vif + c.ph, r = .022 * Math.sin(t * 2.9), petit = c.e.sorte === 'petit'; if (c.mixer) c.mixer.update(dt);
      const bond = c.gele ? 0 : petit ? Math.max(0, Math.sin(t * 1.45)) ** 6 * .16 : 0; // le petit sautille de temps en temps
      const sy = (1 + r) * (c.ecrase || 1), sx = 1 / Math.sqrt(sy);
      c.pivot.scale.set((c.pivot.scale.x < 0 ? -1 : 1) * sx, sy, sx); c.pivot.position.y = bond + c.saut; c.pivot.rotation.z = .02 * Math.sin(t * 1.3) + (c.penche || 0);
      c.pivot.rotation.y = c.rot0 + (c.tour || 0); c.flash = Math.max(0, c.flash - dt * 3.2);
      for (const m of c.mats) {
        if (m.userData.u) { m.userData.u.uT.value += dt * (c.e.famille === 'feu' ? 1 : .55) * c.vif; }
        m.color.copy(BLANC).lerp(VIOLET, .82 * c.brume); m.emissive.copy(BLANC).lerp(VIOLET, c.brume);
        m.emissiveIntensity = (.36 + (c.e.famille === 'feu' ? .05 * Math.sin(t * 7) + .03 * Math.sin(t * 17) : 0)) * (1 - .75 * c.brume) + c.flash * .9;
      }
    }
    for (const b of brumes) b.animer(dt);
  }
  // ---------- gestes ----------
  async function geste(c, nom) {
    if (nom === 'joie') { for (let k = 0; k < 2; k++) { await tween(.42, p => { c.saut = Math.sin(p * Math.PI) * c.h * .45; c.tour = k ? 0 : p * Math.PI * 2 * -c.cote; c.ecrase = 1 + .12 * Math.sin(p * Math.PI); }); c.tour = 0; await tween(.12, p => { c.ecrase = 1 - .14 * Math.sin(p * Math.PI); }); } c.saut = 0; c.ecrase = 1; }
    if (nom === 'touche') { c.flash = .5; const x = c.racine.position.x; await tween(.4, p => { c.racine.position.x = x + c.cote * .22 * Math.sin(p * Math.PI) + Math.sin(p * 40) * .05 * (1 - p); c.penche = c.cote * -.14 * Math.sin(p * Math.PI); }); c.racine.position.x = x; c.penche = 0; }
    if (nom === 'non') { await tween(.55, p => { c.tour = Math.sin(p * Math.PI * 4) * .3 * (1 - p); c.ecrase = 1 - .06 * Math.sin(p * Math.PI); }); c.tour = 0; c.ecrase = 1; }
  }
  const aller = (c, x, z, d = .5) => { const x0 = c.racine.position.x, z0 = c.racine.position.z; return tween(d, p => { const k = lisse(p); c.racine.position.x = x0 + (x - x0) * k; c.racine.position.z = z0 + (z - z0) * k; c.saut = Math.abs(Math.sin(p * Math.PI * Math.max(1, Math.round(d * 2.4)))) * c.h * .16; }).then(() => { c.saut = 0; }); };

  // ---------- attaques : un élan, un bond, puis l'élément file vers la brume ----------
  const geoFeuille = (() => { const s = new THREE.Shape(); s.moveTo(0, -.5); s.quadraticCurveTo(.42, -.1, 0, .5); s.quadraticCurveTo(-.42, -.1, 0, -.5); return new THREE.ShapeGeometry(s, 6); })();
  const geoGoutte = new THREE.SphereGeometry(.5, 12, 10);
  function projectile(f, taille) {
    const C = FAMILLES[f].couleurs;
    if (f === 'plante') { const m = new THREE.Mesh(geoFeuille, new THREE.MeshStandardMaterial({ color: C[1 + (Math.random() < .4)], emissive: C[1], emissiveIntensity: .35, side: THREE.DoubleSide, roughness: .8 })); m.scale.setScalar(taille * 1.5); return m; }
    if (f === 'eau') { const m = new THREE.Mesh(geoGoutte, new THREE.MeshStandardMaterial({ color: 0x8fdcff, emissive: 0x2a8ae8, emissiveIntensity: .7, roughness: .12, transparent: true, opacity: .85 })); m.scale.setScalar(taille); return m; }
    return M.sprite(M.TEX_LUEUR, C[1], taille * 2.1);
  }
  const SON = { feu: ['feuLance', 'feuImpact'], eau: ['bulle', 'glaceImpact'], plante: ['fleche', 'flecheTouche'] };
  async function attaquer(c, cible, force) { // force : 0 (simple) à 1 (grand coup)
    const f = c.e.famille, C = FAMILLES[f].couleurs, x0 = c.racine.position.x, n = Math.round(6 + 10 * force);
    await tween(.24, p => { c.ecrase = 1 - .24 * lisse(p); c.penche = .1 * lisse(p); });
    tween(.5, p => { c.saut = Math.sin(p * Math.PI) * c.h * .5; c.racine.position.x = x0 + .55 * Math.sin(p * Math.PI); c.ecrase = .76 + .36 * Math.min(1, p * 4) - .12 * p; c.penche = .1 - .34 * Math.sin(p * Math.PI); }).then(() => { c.saut = 0; c.ecrase = 1; c.penche = 0; c.racine.position.x = x0; });
    await pause(.2); son(SON[f][0], force > .6); const vols = [];
    for (let k = 0; k < n; k++) {
      const a = centre(c, .6).add(new THREE.Vector3(.3, 0, .25)), b = centre(cible, .28 + Math.random() * .45).add(new THREE.Vector3((Math.random() - .5) * cible.r, 0, .3)), o = projectile(f, .2 + .14 * force + Math.random() * .08), haut = .5 + Math.random() * 1.1, dz = (Math.random() - .5) * 1.6; let trace = 0;
      o.visible = false; scene.add(o);
      vols.push(pause(k * .035).then(() => { o.visible = true; return tween(.42 + Math.random() * .1, p => { o.position.lerpVectors(a, b, p); o.position.y += Math.sin(p * Math.PI) * haut; o.position.z += Math.sin(p * Math.PI) * dz; if (f === 'plante') { o.rotation.set(p * 9 + k, p * 13, k); } trace += M.dt(); if (trace > .028) { trace = 0; M.flamme(o.position, { taille: .2 + .1 * force, vie: .3, couleurs: C, monte: f === 'eau' ? -1 : .7 }); } }); })
        .then(() => { scene.remove(o); if (o.material) o.material.dispose(); if (k % 3 === 0) M.etincelles(b, C, 5, 2.6); }));
    }
    await vols[0]; son(SON[f][1], force > .6); M.eclairLumineux(centre(cible), C[1], 14 + 26 * force, 7, .4); M.onde(new THREE.Vector3(cible.racine.position.x, 0, cible.racine.position.z), C[1], 3 + 3 * force); if (force > .6) M.secouer(.22);
    cible.flash = .55; await Promise.all(vols);
  }
  // ---------- la brume du chaos : des volutes violettes autour de la créature sauvage; il en reste moins à chaque bonne réponse ----------
  const brumes = new Set();
  function creerBrume(c) {
    const N = 46, l = []; let part = 1, vue = 0, colere = 0, g = 71; const alea = () => (g = (g * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) alea();
    for (let i = 0; i < N; i++) { const lueur = i % 4 === 0, s = M.sprite(lueur ? M.TEX_LUEUR : M.TEX_FUMEE, lueur ? 0xb45cff : [0x7a45b8, 0x4b2478, 0x9a62d8][i % 3], 1, 1, lueur); s.renderOrder = 5; scene.add(s); l.push({ s, lueur, a: alea() * 6.28, y: alea(), v: (.35 + alea() * .6) * (alea() < .25 ? -1 : 1), r: .7 + alea() * .5 }); }
    const b = {
      animer(dt) {
        vue += (part - vue) * Math.min(1, dt * 3.5); c.brume = Math.min(1, vue * .85); const P = c.racine.position;
        l.forEach((k, i) => {
          const f = Math.max(0, Math.min(1, vue * N - i * .92 + .4)); k.a += dt * k.v * (1 + colere * 2); const r = (c.r + .15) * k.r * (1 + colere * .25), y = k.y + .05 * Math.sin(temps * 1.4 + i);
          k.s.position.set(P.x + Math.cos(k.a) * r, .1 + y * c.h * 1.12 + c.pivot.position.y * .5, P.z + Math.sin(k.a) * r * .75 + .1); k.s.scale.setScalar((k.lueur ? .26 : .55 + c.h * .5) * (.6 + .4 * f) * (1 + .12 * Math.sin(temps * 2 + i * 1.7))); k.s.material.opacity = f * (k.lueur ? .8 : .95);
        }); colere = Math.max(0, colere - dt * .25);
      },
      regler: p => { part = p; }, gronder: () => { colere = 1; },
      souffler(n = 14, v = 3) { for (let i = 0; i < n; i++) M.flamme(centre(c, .2 + Math.random() * .7), { v: M.aleaDir(v), taille: .5 + Math.random() * .4, vie: .6 + Math.random() * .4, couleurs: [0xb070ff, 0x5a2a90, 0x2a1040], monte: 1 }); },
      retirer() { brumes.delete(b); for (const k of l) { scene.remove(k.s); k.s.material.dispose(); } c.brume = 0; },
    };
    brumes.add(b); return b;
  }
  // La riposte : des volutes foncent sur l'équipe
  async function riposter(sauvage, cibles, fort) {
    son('ombreLance'); await tween(.3, p => { sauvage.ecrase = 1 - .12 * Math.sin(p * Math.PI); }); sauvage.ecrase = 1; const vols = [];
    for (let k = 0; k < (fort ? 14 : 7); k++) {
      const c = cibles[k % cibles.length], a = centre(sauvage, .5), b = centre(c, .5), s = M.sprite(M.TEX_FUMEE, k % 2 ? 0x7a3ac0 : 0x3a1660, .9, .95, false), h = (Math.random() - .3) * 1.6; s.visible = false; s.renderOrder = 6; scene.add(s);
      vols.push(pause(k * .05).then(() => { s.visible = true; return tween(.5, p => { s.position.lerpVectors(a, b, lisse(p)); s.position.y += Math.sin(p * Math.PI) * h; s.scale.setScalar(.6 + p * .6); }); }).then(() => { scene.remove(s); s.material.dispose(); for (let i = 0; i < 3; i++) M.flamme(b, { v: M.aleaDir(2), taille: .4, vie: .4, couleurs: [0xb070ff, 0x5a2a90, 0x2a1040], monte: .6 }); }));
    }
    await vols[0]; son('ombreImpact', fort); if (fort) M.secouer(.3); await Promise.all([...vols, ...cibles.map(c => geste(c, 'touche'))]);
  }
  // Portrait d'une créature (image gardée en mémoire) : on la dessine seule, dans une petite scène à part
  const portraits = {}; let coin = null;
  function portrait(id) {
    if (portraits[id] || !modeles[ESPECES[id].modele]) return portraits[id] || '';
    const T = 192; if (!coin) { coin = { s: new THREE.Scene(), cam: new THREE.PerspectiveCamera(24, 1, .1, 50), rt: new THREE.WebGLRenderTarget(T, T, { samples: 4 }) }; coin.s.add(new THREE.HemisphereLight(0xffffff, 0xc8b8a0, 2.2)); const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(1, 2, 3); coin.s.add(l); }
    const c = creer(id, 1); vivantes.delete(c); scene.remove(c.racine); coin.s.add(c.racine); const R = Math.max(c.h, c.r * 2) * .56; coin.cam.position.set(0, c.h * .52, R / Math.tan(12 * Math.PI / 180)); coin.cam.lookAt(0, c.h * .5, 0);
    const av = M.rendu.getRenderTarget(), col = new THREE.Color(), al = M.rendu.getClearAlpha(); M.rendu.getClearColor(col); M.rendu.setRenderTarget(coin.rt); M.rendu.setClearColor(0, 0); M.rendu.clear(); M.rendu.render(coin.s, coin.cam);
    const px = new Uint8Array(T * T * 4); M.rendu.readRenderTargetPixels(coin.rt, 0, 0, T, T, px); M.rendu.setRenderTarget(av); M.rendu.setClearColor(col, al);
    const cv = document.createElement('canvas'); cv.width = cv.height = T; const x = cv.getContext('2d'), d = x.createImageData(T, T), g = v => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055));
    for (let y = 0; y < T; y++) for (let i = 0; i < T; i++) { const a = ((T - 1 - y) * T + i) * 4, o = (y * T + i) * 4, A = px[a + 3] / 255 || 1; for (let k = 0; k < 3; k++) d.data[o + k] = g(Math.min(1, px[a + k] / 255 / A)); d.data[o + 3] = px[a + 3]; }
    x.putImageData(d, 0, 0); coin.s.remove(c.racine); c.mats.forEach(m => m.dispose()); return (portraits[id] = cv.toDataURL());
  }
  return { assurer, creer, retirer, animer, geste, aller, attaquer, riposter, creerBrume, centre, portrait, vivantes, modeles };
}
