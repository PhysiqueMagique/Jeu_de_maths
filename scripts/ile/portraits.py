# Refait les portraits des créatures (combat-3d/ile/images/portraits/<Modele>.webp, 192 x 192) à partir des modèles 3D, avec le vrai rendu du jeu.
#   un serveur à la racine du dépôt (python3 -m http.server 8765), puis : python3 scripts/ile/portraits.py [http://localhost:8765/combat-3d/index.html]
# Demande Playwright (Chromium) et Pillow.
import sys, io, base64, os
from PIL import Image
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/combat-3d/index.html'; OU = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../combat-3d/ile/images/portraits'); os.makedirs(OU, exist_ok=True)
JS = '''async () => { const { outils3d } = await import('./ile/creature3d.js'), { ESPECES, modeleDe } = await import('./ile/creatures.js'); const { THREE, scene, rendu } = __jeu, vide = () => {}; const { GLTFLoader } = await import('./lib/jsm/loaders/GLTFLoader.js'), { clone } = await import('./lib/jsm/utils/SkeletonUtils.js');
  const O = outils3d({ THREE, scene: new THREE.Scene(), rendu, chargeur: new GLTFLoader(), clonerSquelette: clone, H_HEROS: 1.7, tween: vide, pause: vide, lisse: vide, son: vide, versBlob: u => { const [t, b] = u.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return URL.createObjectURL(new Blob([a])); } });
  const T = 384, R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); R.setSize(T, T, false); R.outputColorSpace = THREE.SRGBColorSpace; R.setClearColor(0, 0);
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xffffff, 0xc8b8a0, 2.2)); const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(1, 2, 3); s.add(l); const cam = new THREE.PerspectiveCamera(24, 1, .1, 60);
  const l2 = [...Object.keys(ESPECES).flatMap(id => ESPECES[id].eveil ? [[id, false], [id, true]] : [[id, false]]), ['brumaro', false]], r = [];
  for (const [id, ev] of l2) { await O.assurer([[id, ev]]); const c = O.creer(id, 1, 1, ev); s.add(c.racine); O.animer(.016); c.racine.updateMatrixWorld(true); const b = new THREE.Box3(), v = new THREE.Vector3(); c.racine.traverse(o => { if (!o.isMesh) return; const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += 5) { o.getVertexPosition(i, v); b.expandByPoint(v.applyMatrix4(o.matrixWorld)); } });
    const m = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()), D = Math.max(z.x, z.y) * .54 / Math.tan(12 * Math.PI / 180) + z.z / 2; cam.position.set(m.x, m.y + D * .05, m.z + D); cam.lookAt(m); R.render(s, cam); r.push([modeleDe(id, ev), R.domElement.toDataURL('image/png')]); O.retirer(c); s.remove(c.racine); } return r; }'''
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = b.new_page(); g.on('pageerror', lambda e: print('erreur :', e)); g.goto(URL); g.wait_for_function('window.__jeu', timeout=90000); g.set_default_timeout(300000)
    for nom, u in g.evaluate(JS): Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).resize((192, 192), Image.LANCZOS).save(os.path.join(OU, nom + '.webp'), quality=86, method=6)
    b.close(); print(len(os.listdir(OU)), 'portraits')
