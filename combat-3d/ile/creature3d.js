// Les créatures en 3D : chargement, flammes qui ondulent, gestes faits par code, brume du chaos et attaques de chaque famille.
// « M » : les outils du jeu (voir ouvrirIle dans index.html).
import { SORTES, TOUTES, ficheDe, modeleDe } from './creatures.js';
import { lireSquelette, brancher } from './pattes.js';
export function outils3d(M) {
  const { THREE, scene, tween, pause, lisse, son } = M;
  const modeles = {}, vivantes = new Set(), usage = {}; let temps = 0, coup = 0;

  // Un modèle est chargé quand on en a besoin (il y en a plus de 50) et gardé; au-delà de GARDER, on libère ceux qu'on n'a pas vus depuis longtemps.
  const GARDER = 18, enCours = {};
  function charger(nom) { usage[nom] = ++coup; return modeles[nom] ? Promise.resolve(modeles[nom]) : (enCours[nom] ||= lireModele(nom).finally(() => { delete enCours[nom]; })); }
  function liberer() {
    const pris = new Set([...vivantes].map(c => c.modele)), l = Object.keys(modeles).filter(n => !pris.has(n)).sort((a, b) => usage[a] - usage[b]);
    while (l.length && Object.keys(modeles).length > GARDER) { const n = l.shift(); modeles[n].scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); delete modeles[n]; }
  }
  async function lireModele(nom) {
    const r = await fetch('./ile/modeles/' + nom + '.json'); if (!r.ok) throw new Error('Créature introuvable : ' + nom);
    const j = await r.json(); for (const x of j.buffers) if (x.uri.startsWith('data:')) x.uri = M.versBlob(x.uri);
    const g = await M.chargeur.parseAsync(JSON.stringify(j), './ile/modeles/'); g.doublure = !!(j.extras && j.extras.doublure);
    const b = new THREE.Box3().setFromObject(g.scene); g.H = b.max.y - b.min.y; g.bas = b.min.y; g.L = Math.max(b.max.x - b.min.x, b.max.z - b.min.z); g.os = lireSquelette(THREE, g.scene);
    return (modeles[nom] = g);
  }
  // assurer(['braisille', ['flaminou', true]]) : prêt à créer Braisille et la forme éveillée de Flaminou
  const assurer = async l => { await Promise.all([...new Set(l.map(x => Array.isArray(x) ? modeleDe(...x) : modeleDe(x)))].map(charger)); liberer(); };

  // Les amies scintillantes (amitié de cristal) : une autre couleur, tournée comme « hue-rotate » en CSS, pour que les portraits soient pareils
  const TEINTES = { feu: 178, eau: 205, plante: 305, glace: 118, etoile: 268, vapeur: 112, maree: 292, comete: 205, perceneige: 118 };
  const teinte = id => TEINTES[ficheDe(id).famille] || 0, filtre = (id, oui) => oui ? 'hue-rotate(' + teinte(id) + 'deg) saturate(1.12) brightness(1.05)' : '';
  const matrice = deg => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return new THREE.Matrix3().set(.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072); };
  function scintiller(mat, deg) { // après onduler(), s'il y en a un
    const avant = mat.onBeforeCompile, cle = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '', u = { uTeinte: { value: matrice(deg) } };
    mat.onBeforeCompile = (s, r) => { if (avant) avant(s, r); Object.assign(s.uniforms, u);
      s.fragmentShader = 'uniform mat3 uTeinte;\nvec3 teinter(vec3 c) { vec3 g = pow(max(c, 0.), vec3(.4545)); return pow(clamp(uTeinte * g * 1.04, 0., 1.), vec3(2.2)); }\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = teinter(diffuseColor.rgb);').replace(/totalEmissiveRadiance \*= (e|emissiveColor)\.rgb;/, 'totalEmissiveRadiance *= teinter($1.rgb);').replace('#include <emissivemap_fragment>', '{ vec4 e = texture2D(emissiveMap, vEmissiveMapUv); totalEmissiveRadiance *= teinter(e.rgb); }'); };
    mat.customProgramCacheKey = () => cle + '-brille';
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
      if (famille !== 'feu') return; // le cœur des flammes est plus doré que leur bord, comme un vrai feu (surtout utile au dos, peint d'un seul orange par Tripo)
      const coeur = v => `{ float k = smoothstep(.5, 1., abs(dot(normalize(vNormal), normalize(vViewPosition)))) * smoothstep(.45, .85, ${v}.r - ${v}.g); ${v}.g += .12 * k; }`;
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + coeur('diffuseColor')).replace('totalEmissiveRadiance *= emissiveColor.rgb;', '').replace('#include <emissivemap_fragment>', `{ vec4 e = texture2D(emissiveMap, vEmissiveMapUv); ${coeur('e')} totalEmissiveRadiance *= e.rgb; }`);
    };
    mat.customProgramCacheKey = () => 'onde-' + (famille === 'feu');
  }
  // Part de la lumière du décor et part de lumière propre : une créature de feu éclaire par elle-même, le ciel rouge du volcan ne la teint presque pas.
  const LUMIERE = { feu: { decor: .42, propre: .66 }, eau: { decor: .7, propre: .42 }, plante: { decor: .78, propre: .34 }, glace: { decor: .62, propre: .4 }, etoile: { decor: .6, propre: .5 }, vapeur: { decor: .6, propre: .48 }, maree: { decor: .7, propre: .55 }, comete: { decor: .6, propre: .52 }, perceneige: { decor: .66, propre: .36 }, brume: { decor: .5, propre: .27 } };
  const lourde = e => e.sorte === 'gardien' || e.sorte === 'coeur';
  const VIOLET = new THREE.Color(0x3b1f58), GRIS = new THREE.Color(), VIOLET2 = new THREE.Color(0x6a3f96);
  // cote : -1 = notre équipe (à gauche, regarde à droite), 1 = sauvage (à droite, regarde à gauche). Les modèles regardent vers nous, le corps tourné vers la gauche :
  // notre équipe est donc vue en miroir. ech : pour une équipe de plusieurs gardiens, un peu plus petits.
  function creer(id, cote = -1, reduit = 1, eveil = false) {
    const e = ficheDe(id), nomM = modeleDe(id, eveil), g = modeles[nomM], S = SORTES[e.sorte], L = LUMIERE[e.famille], h = M.H_HEROS * S.taille * reduit * (eveil && S.eveil ? S.eveil.taille : 1); usage[nomM] = ++coup;
    const brille = cote < 0 && !!(R.brille && R.brille(id)); const racine = new THREE.Group(), pivot = new THREE.Group(), corps = M.clonerSquelette(g.scene), ech = h / g.H, mats = [];
    corps.position.y = -g.bas * ech; corps.scale.multiplyScalar(ech); let bascule = null;
    if (g.os) { bascule = new THREE.Group(); const p = g.os.pied.clone().multiplyScalar(ech); bascule.position.copy(p); corps.position.sub(p); bascule.add(corps); pivot.add(bascule); } else pivot.add(corps); // bascule : se dresser en gardant les pattes d'en arrière au sol
    racine.add(pivot);
    corps.traverse(o => {
      if (!o.isMesh) return; const map = o.material.map;
      const m = new THREE.MeshStandardMaterial({ map, roughness: .9, metalness: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: L.propre });
      if (o.geometry.attributes._onde) onduler(m, g.H, e.famille); if (brille) scintiller(m, teinte(id)); m.side = o.material.side; o.material = m; o.castShadow = true; o.frustumCulled = false; mats.push(m);
    });
    if (cote < 0) pivot.scale.x = -1; { const a = g.os ? Math.atan2(g.os.avant.x, g.os.avant.z) : -.47; pivot.rotation.y = cote * (-(.47 + (e.sorte === 'gardien' ? .95 : .7)) - a); } // le modèle regarde plus ou moins vers la gauche : on les tourne tous pareil
    const c = { id, e, eveil, brille, eclat: Math.random(), modele: nomM, lourd: lourde(e), cote, racine, pivot, bascule, mats, L, poser: g.os ? brancher(THREE, g.os, corps) : null, axe: g.os && g.os.cote, h, r: h * g.L / g.H / 2, tps: Math.random() * 40, flash: 0, brume: 0, saut: 0, vif: 1, marche: 0, etire: 0, cabre: 0, non: 0, joie: 0, rot0: pivot.rotation.y };
    scene.add(racine); vivantes.add(c); return c;
  }
  function retirer(c) { if (!c) return; vivantes.delete(c); scene.remove(c.racine); for (const m of c.mats) m.dispose(); }
  const centre = (c, k = .5) => c.racine.position.clone().add(new THREE.Vector3(0, c.h * k + c.pivot.position.y, 0));
  function animer(dt) {
    temps += dt;
    for (const c of vivantes) {
      const t = c.tps += dt * c.vif, r = .022 * Math.sin(t * 2.9), petit = !c.poser;
      if (c.brille && (c.eclat -= dt) < 0) { c.eclat = .22 + Math.random() * .3; const a = Math.random() * 6.28, k = .35 + Math.random() * .75; M.flamme(centre(c, k).add(new THREE.Vector3(Math.cos(a) * c.r * .8, 0, Math.sin(a) * c.r * .5 + .15)), { v: new THREE.Vector3(0, .12, 0), taille: .1 + Math.random() * .1, vie: .8, couleurs: [0xffffff, 0xfff2b0, 0xffd84a], monte: .1 }); } // de petites étoiles
      const bond = c.gele ? 0 : petit ? Math.max(0, Math.sin(t * 1.45)) ** 6 * .16 : 0; // le petit sautille de temps en temps
      const sy = (1 + r) * (c.ecrase || 1), sx = 1 / Math.sqrt(sy);
      c.pivot.scale.set((c.pivot.scale.x < 0 ? -1 : 1) * sx, sy, sx); c.pivot.position.y = bond + c.saut; c.pivot.rotation.z = petit ? .02 * Math.sin(t * 1.3) + (c.penche || 0) : 0;
      c.pivot.rotation.y = c.rot0 + (c.tour || 0); c.flash = Math.max(0, c.flash - dt * 3.2);
      if (c.poser) { c.poser(dt, { t, marche: c.marche, saut: Math.min(1, c.saut / (c.h * .3)), etire: c.etire, cabre: c.cabre, non: c.non, joie: c.joie, triste: c.brume, lourd: c.lourd }); c.bascule.quaternion.setFromAxisAngle(c.axe, -.5 * c.cabre + .02 * c.marche * Math.sin(t * 9)); }
      for (const m of c.mats) {
        if (m.userData.u) { m.userData.u.uT.value += dt * (c.e.famille === 'feu' ? 1 : .55) * c.vif; }
        m.color.copy(GRIS.setScalar(c.L.decor)).lerp(VIOLET2, .7 * c.brume); m.emissive.setScalar(1).lerp(VIOLET, .9 * c.brume);
        m.emissiveIntensity = (c.L.propre + (c.e.famille === 'feu' ? .05 * Math.sin(t * 7) + .03 * Math.sin(t * 17) : 0)) * (1 - .55 * c.brume) + c.flash * .8;
      }
    }
    for (const b of brumes) b.animer(dt);
  }
  // ---------- la voix ----------
  let derniersCris = []; // trois voix à la fois au plus, pour que l'équipe ne crie pas en chœur
  function cri(c, humeur, force = 1) { const t = performance.now(); derniersCris = derniersCris.filter(x => t - x < 420); if (derniersCris.length > 2) return; derniersCris.push(t); son('cri', c.id, humeur, { eveil: c.eveil, force: force * (c.lourd ? 1 : .9), pan: Math.max(-.6, Math.min(.6, c.racine.position.x / 6)) }); }
  // ---------- gestes ----------
  async function geste(c, nom) {
    const X = Math.PI, pat = !!c.poser, lourd = c.lourd;
    if (nom === 'joie') {
      cri(c, 'joie', c.cote < 0 ? .6 : .9); c.joie = 1; if (lourd) { await tween(.9, p => { c.cabre = Math.sin(p * X); }); c.cabre = 0; son('pas', true); await tween(.16, p => { c.ecrase = 1 - .07 * Math.sin(p * X); }); } // le gardien se dresse et retombe
      for (let k = 0; k < (lourd ? 1 : 2); k++) { await tween(.42, p => { c.saut = Math.sin(p * X) * c.h * (lourd ? .2 : .45); c.cabre = pat ? .35 * Math.sin(p * X * 2) : 0; c.tour = k || lourd ? 0 : p * X * 2 * -c.cote; c.ecrase = 1 + .1 * Math.sin(p * X); }); c.tour = 0; c.cabre = 0; await tween(.12, p => { c.ecrase = 1 - .12 * Math.sin(p * X); }); }
      c.saut = 0; c.ecrase = 1; c.joie = 0;
    }
    if (nom === 'touche') { cri(c, 'touche', .6); c.flash = .5; const x = c.racine.position.x; await tween(.4, p => { const o = Math.sin(p * X); c.racine.position.x = x + c.cote * (lourd ? .12 : .22) * o + Math.sin(p * 40) * .05 * (1 - p); c.penche = c.cote * -.14 * o; c.cabre = (lourd ? .12 : .28) * o; c.non = .3 * Math.sin(p * 18) * (1 - p); }); c.racine.position.x = x; c.penche = c.cabre = c.non = 0; }
    if (nom === 'non') { cri(c, 'triste', .6); await tween(.6, p => { const o = Math.sin(p * X * 4) * (1 - p); if (pat) c.non = o; else c.tour = o * .3; c.ecrase = 1 - .06 * Math.sin(p * X); }); c.tour = 0; c.non = 0; c.ecrase = 1; }
  }
  // Se déplacer : les petits sautillent, les autres marchent sur leurs quatre pattes (et se retournent pour un long chemin vers l'arrière)
  const aller = (c, x, z, d = .5) => {
    const x0 = c.racine.position.x, z0 = c.racine.position.z, pat = !!c.poser, long = Math.hypot(x - x0, z - z0), tour = (x - x0) * c.cote > 2 ? Math.PI * .85 : 0;
    return tween(d, p => { const k = lisse(p), v = Math.sin(p * Math.PI); c.racine.position.x = x0 + (x - x0) * k; c.racine.position.z = z0 + (z - z0) * k; if (tour) c.tour = -c.cote * tour * Math.min(1, p * 4); if (pat) { c.marche = Math.min(1, v * 1.6) * Math.min(1, .35 + long); c.saut = Math.abs(Math.sin(p * Math.PI * Math.max(1, Math.round(d * 5)))) * c.h * .025; } else c.saut = Math.abs(Math.sin(p * Math.PI * Math.max(1, Math.round(d * 2.4)))) * c.h * .16; }).then(() => { c.saut = 0; c.marche = 0; });
  };

  // De petits pas : un « pouic » pour les petits qui sautillent, un pas feutré ou lourd pour les autres
  const pas = (c, d) => { const n = Math.round(d * (c.poser ? 4 : 2.4)); for (let i = 0; i < n; i++) pause(d * (i + .8) / n).then(() => { if (vivantes.has(c)) son('pas', c.lourd, !c.poser); }); };
  // Marcher sur place pendant que le décor défile
  const surPlace = (c, d) => (pas(c, d), tween(d, p => { const v = Math.min(1, Math.sin(p * Math.PI) * 2.2); if (c.poser) { c.marche = v; c.saut = Math.abs(Math.sin(p * Math.PI * Math.round(d * 5))) * c.h * .025 * v; } else c.saut = Math.abs(Math.sin(p * Math.PI * Math.round(d * 2.4) + (c.phase ||= Math.random()))) * c.h * .16 * v; })).then(() => { c.saut = 0; c.marche = 0; });

  // ---------- attaques : un élan, un bond, puis l'élément file vers la brume ----------
  const geoFeuille = (() => { const s = new THREE.Shape(); s.moveTo(0, -.5); s.quadraticCurveTo(.42, -.1, 0, .5); s.quadraticCurveTo(-.42, -.1, 0, -.5); return new THREE.ShapeGeometry(s, 6); })();
  const geoGoutte = new THREE.SphereGeometry(.5, 12, 10);
  const geoCristal = new THREE.OctahedronGeometry(.5).scale(.42, 1, .42), geoEtoile = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .24 : .55; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: .12, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }); })();
  function projectile(f, taille) {
    const C = TOUTES[f].couleurs;
    if (f === 'plante') { const m = new THREE.Mesh(geoFeuille, new THREE.MeshStandardMaterial({ color: C[1 + (Math.random() < .4)], emissive: C[1], emissiveIntensity: .35, side: THREE.DoubleSide, roughness: .8 })); m.scale.setScalar(taille * 1.5); return m; }
    if (f === 'eau') { const m = new THREE.Mesh(geoGoutte, new THREE.MeshStandardMaterial({ color: 0x8fdcff, emissive: 0x2a8ae8, emissiveIntensity: .7, roughness: .12, transparent: true, opacity: .85 })); m.scale.setScalar(taille); return m; }
    if (f === 'glace') { const m = new THREE.Mesh(geoCristal, new THREE.MeshStandardMaterial({ color: 0xd8f6ff, emissive: 0x4ab4f0, emissiveIntensity: .75, roughness: .1, flatShading: true })); m.scale.setScalar(taille * 1.7); return m; }
    if (f === 'etoile') { const m = new THREE.Mesh(geoEtoile, new THREE.MeshStandardMaterial({ color: 0xffd75a, emissive: 0xffb020, emissiveIntensity: .8, roughness: .4 })); m.scale.setScalar(taille * 1.15); return m; }
    return M.sprite(M.TEX_LUEUR, C[1], taille * 2.1);
  }
  async function attaquer(c, cible, force) { // force : 0 (simple) à 1 (grand coup)
    const fs = TOUTES[c.e.famille].familles, C = TOUTES[c.e.famille].couleurs, x0 = c.racine.position.x, n = Math.round(6 + 10 * force);
    const pat = !!c.poser, lourd = c.lourd, X = Math.PI; cri(c, 'attaque', .85);
    if (lourd) { // le gardien se dresse, puis retombe de tout son poids
      await tween(.38, p => { c.cabre = lisse(p); }); tween(.55, p => { c.cabre = p < .4 ? 1 - lisse(p / .4) * 1.12 : -.12 * (1 - lisse((p - .4) / .6)); c.racine.position.x = x0 + .4 * Math.sin(p * X); c.ecrase = 1 - .08 * Math.max(0, Math.sin((p - .35) / .65 * X)); }).then(() => { c.cabre = 0; c.ecrase = 1; c.racine.position.x = x0; });
    } else {
      await tween(.24, p => { c.ecrase = 1 - (pat ? .15 : .24) * lisse(p); c.penche = .1 * lisse(p); c.cabre = pat ? -.18 * lisse(p) : 0; });
      tween(.5, p => { const o = Math.sin(p * X); c.saut = o * c.h * .5; c.racine.position.x = x0 + (pat ? .8 : .55) * o; c.ecrase = pat ? 1 - .15 * (1 - Math.min(1, p * 5)) : .76 + .36 * Math.min(1, p * 4) - .12 * p; c.penche = .1 - .34 * o; c.etire = pat ? o : 0; c.cabre = pat ? .55 * Math.cos(p * X) * Math.min(1, p * 6) : 0; }).then(() => { c.saut = 0; c.ecrase = 1; c.penche = 0; c.etire = 0; c.cabre = 0; c.racine.position.x = x0; });
    }
    await pause(.2); son('lance', fs[0], force > .6); if (fs[1]) son('lance', fs[1], false); const vols = [];
    for (let k = 0; k < n; k++) { // une créature rare lance les deux éléments à la fois
      const f = fs[k % fs.length], a = centre(c, .6).add(new THREE.Vector3(.3, 0, .25)), b = centre(cible, .28 + Math.random() * .45).add(new THREE.Vector3((Math.random() - .5) * cible.r, 0, .3)), o = projectile(f, .2 + .14 * force + Math.random() * .08), haut = .5 + Math.random() * 1.1, dz = (Math.random() - .5) * 1.6; let trace = 0;
      o.visible = false; scene.add(o);
      vols.push(pause(k * .035).then(() => { o.visible = true; return tween(.42 + Math.random() * .1, p => { o.position.lerpVectors(a, b, p); o.position.y += Math.sin(p * Math.PI) * haut; o.position.z += Math.sin(p * Math.PI) * dz; if (f === 'plante') o.rotation.set(p * 9 + k, p * 13, k); if (f === 'glace') o.rotation.set(0, p * 9, -1.57 - 1.1 * Math.cos(p * Math.PI)); if (f === 'etoile') o.rotation.set(.3, p * 5 + k, p * 11 + k); trace += M.dt(); if (trace > .028) { trace = 0; M.flamme(o.position, { taille: .2 + .1 * force, vie: .3, couleurs: C, monte: f === 'eau' ? -1 : f === 'glace' ? -.5 : .7 }); } }); })
        .then(() => { scene.remove(o); if (o.material) o.material.dispose(); if (k % 3 === 0) M.etincelles(b, C, 5, 2.6); }));
    }
    await vols[0]; for (const f of fs) son('touche', f, force > .6); son('brumeRecule', force); M.eclairLumineux(centre(cible), C[1], 14 + 26 * force, 7, .4); M.onde(new THREE.Vector3(cible.racine.position.x, 0, cible.racine.position.z), C[1], 3 + 3 * force); if (force > .6) M.secouer(.22);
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
          const T = (k.lueur ? .26 : .55 + c.h * .42) * (.6 + .4 * f) * (1 + .12 * Math.sin(temps * 2 + i * 1.7)), av = Math.sin(k.a), larg = 1 - .42 * y * y; // un tas arrondi, plus étroit en haut, jamais coupé par le sol
          k.s.position.set(P.x + Math.cos(k.a) * r * larg, Math.max(T * .4, y * c.h * 1.08) + c.pivot.position.y * .5, P.z + av * r * .7 * larg + .1); k.s.scale.setScalar(T); k.s.material.opacity = f * (k.lueur ? .8 : .95);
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
    son(fort ? 'brumeRafale' : 'brumeSouffle'); await tween(.3, p => { sauvage.ecrase = 1 - .12 * Math.sin(p * Math.PI); }); sauvage.ecrase = 1; const vols = [];
    for (let k = 0; k < (fort ? 14 : 7); k++) {
      const c = cibles[k % cibles.length], a = centre(sauvage, .5), b = centre(c, .5), s = M.sprite(M.TEX_FUMEE, k % 2 ? 0x7a3ac0 : 0x3a1660, .9, .95, false), h = (Math.random() - .3) * 1.6; s.visible = false; s.renderOrder = 6; scene.add(s);
      vols.push(pause(k * .05).then(() => { s.visible = true; return tween(.5, p => { s.position.lerpVectors(a, b, lisse(p)); s.position.y += Math.sin(p * Math.PI) * h; s.scale.setScalar(.6 + p * .6); }); }).then(() => { scene.remove(s); s.material.dispose(); for (let i = 0; i < 3; i++) M.flamme(b, { v: M.aleaDir(2), taille: .4, vie: .4, couleurs: [0xb070ff, 0x5a2a90, 0x2a1040], monte: .6 }); }));
    }
    await vols[0]; son('brumeTouche', fort); if (fort) M.secouer(.3); await Promise.all([...vols, ...cibles.map(c => geste(c, 'touche'))]);
  }
  // Portrait d'une créature : une image toute prête (scripts/ile/portraits.py les refait à partir des modèles), donc rien à charger pour l'afficher
  const portrait = (id, eveil) => './ile/images/portraits/' + modeleDe(id, eveil) + '.webp';
  const pret = (id, eveil) => !!modeles[modeleDe(id, eveil)];
  const R = { filtre, teinte, cri, charger, assurer, pret, creer, retirer, animer, geste, aller, surPlace, attaquer, riposter, creerBrume, centre, portrait, vivantes, modeles }; return R;
}
