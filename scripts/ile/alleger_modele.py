# Un GLB de Tripo → le fichier léger du jeu : une seule texture (WebP), pas de cartes PBR, et « _onde » (voir modele_commun.py).
#   python3 scripts/ile/alleger_modele.py modele.glb combat-3d/ile/modeles/Nom.json [--texture 1024] [--onde feu|haut|aucune] [--squelette auto]
# Garde le squelette, les poids et les animations; pour une créature décrite dans squelettes.py, le squelette est refait au propre; « --squelette auto » le refait sans plan écrit (squelettes_auto.py). Une doublure du même nom est remplacée : rien d'autre à changer dans le jeu.
import sys, json, struct, argparse, io, numpy as np
from PIL import Image
from modele_commun import *
from squelettes import SQUELETTES, refaire
from squelettes_auto import refaire_auto
A = argparse.ArgumentParser(); A.add_argument('glb'); A.add_argument('sortie'); A.add_argument('--texture', type=int, default=1024); A.add_argument('--onde', default='feu', choices=['feu', 'haut', 'aucune']); A.add_argument('--sauf-or', action='store_true'); A.add_argument('--squelette', choices=['auto']); a = A.parse_args()
b = open(a.glb, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + L]); B = b[28 + L:28 + L + struct.unpack('<I', b[20 + L:24 + L])[0]]
DT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def lire(i):
    x = g['accessors'][i]; v = g['bufferViews'][x['bufferView']]; dt = np.dtype(DT[x['componentType']]); k = NC[x['type']]; o = v.get('byteOffset', 0) + x.get('byteOffset', 0); s = v.get('byteStride') or dt.itemsize * k
    if s == dt.itemsize * k: return np.frombuffer(B, dt, x['count'] * k, o).reshape(-1, k)
    return np.stack([np.frombuffer(B, dt, k, o + n * s) for n in range(x['count'])])
T = Tampon(); imgs = {}; nom = a.sortie.split('/')[-1].split('.')[0]; neufs = None # squelette refait
def image_de(mat):
    t = g['materials'][mat].get('pbrMetallicRoughness', {}).get('baseColorTexture')
    if not t: return None
    s = g['textures'][t['index']]; s = s.get('source', (s.get('extensions', {}).get('EXT_texture_webp') or {}).get('source')); v = g['bufferViews'][g['images'][s]['bufferView']]; o = v.get('byteOffset', 0)
    return s, Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB')
mats, textures, images = [], [], []; faces = sommets = 0
for i, m in enumerate(g.get('materials', [])):
    r = image_de(i); d = {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .85}, 'doubleSided': bool(m.get('doubleSided'))}
    if r:
        if r[0] not in imgs: images.append({'mimeType': 'image/webp', 'bufferView': T.vue(webp(r[1], a.texture))}); textures.append({'source': len(images) - 1, 'sampler': 0}); imgs[r[0]] = (len(textures) - 1, r[1])
        d['pbrMetallicRoughness']['baseColorTexture'] = {'index': imgs[r[0]][0]}
    mats.append(d)
for me in g['meshes']:
    for p in me['primitives']:
        at = p['attributes']; pos = lire(at['POSITION']).astype(np.float32); uv = lire(at['TEXCOORD_0']).astype(np.float32); F = lire(p['indices']).ravel().astype(np.uint32); n = lire(at['NORMAL']).astype(np.float32) if 'NORMAL' in at else normales(pos, F.reshape(-1, 3))
        neuf = {'POSITION': T.accesseur(pos, 'VEC3', 34962, bornes=True), 'NORMAL': T.accesseur(n.astype(np.float32), 'VEC3', 34962), 'TEXCOORD_0': T.accesseur(uv, 'VEC2', 34962)}
        if a.onde == 'feu': im = next(iter(imgs.values()))[1]; on = onde_feu(pos, uv, F.reshape(-1, 3), im); neuf['_ONDE'] = T.accesseur(on, 'SCALAR', 34962); print('onde moyenne', round(float(on.mean()), 3))
        if a.onde == 'haut': neuf['_ONDE'] = T.accesseur(onde_haut(pos) * (sauf_or(pos, uv, F.reshape(-1, 3), next(iter(imgs.values()))[1]) if a.sauf_or else 1), 'SCALAR', 34962) # --sauf-or : les cornes dorées restent droites
        if nom in SQUELETTES or a.squelette:
            assert neufs is None, 'un seul maillage attendu'; jo = g['skins'][0]['joints']; ns = [g['nodes'][i]['name'].replace('tripo::', '') for i in jo]; pere = {e: i for i, x in enumerate(g['nodes']) for e in x.get('children', [])}
            neufs, J2, W2 = refaire(nom, pos, F.reshape(-1, 3), lire(at['JOINTS_0']), lire(at['WEIGHTS_0']), ns) if nom in SQUELETTES else refaire_auto(nom, pos, F.reshape(-1, 3), lire(at['JOINTS_0']), lire(at['WEIGHTS_0']), ns, [jo.index(pere[i]) if pere.get(i) in jo else -1 for i in jo])
            neuf['JOINTS_0'] = T.accesseur(J2, 'VEC4', 34962); neuf['WEIGHTS_0'] = T.accesseur(W2, 'VEC4', 34962, normalise=True)
        for k in ('JOINTS_0', 'WEIGHTS_0'):
            if k in at and neufs is None: x = lire(at[k]); neuf[k] = T.accesseur(x, 'VEC4', 34962, normalise=bool(g['accessors'][at[k]].get('normalized')))
        faces += len(F) // 3; sommets += len(pos); p['attributes'] = neuf; p['indices'] = T.accesseur(F.astype(np.uint16) if len(pos) < 65536 else F, 'SCALAR', 34963); p.pop('targets', None)
if neufs: # des os sans rotation, posés à leur place : [maillage, os…]
    ip = {b[0]: i + 1 for i, b in enumerate(neufs)}; P = {b[0]: b[2] for b in neufs}; noeuds = [{'name': 'corps', 'mesh': 0, 'skin': 0}]
    for n, par, p in neufs: noeuds.append({'name': n, 'translation': [round(float(x), 5) for x in (p - P[par] if par else p)]}); (noeuds[ip[par]].setdefault('children', []).append(ip[n]) if par else None)
    IB = np.tile(np.eye(4, dtype=np.float32), (len(neufs), 1, 1)); IB[:, 3, :3] = [-b[2] for b in neufs]
    g.update({'scene': 0, 'scenes': [{'nodes': [0, 1]}], 'nodes': noeuds, 'animations': [], 'skins': [{'joints': list(ip.values()), 'skeleton': 1, 'inverseBindMatrices': T.accesseur(IB.reshape(-1, 16), 'MAT4')}]}); g['meshes'] = g['meshes'][:1]; del g['animations']
for s in ([] if neufs else g.get('skins', [])): s['inverseBindMatrices'] = T.accesseur(lire(s['inverseBindMatrices']).astype(np.float32), 'MAT4')
vus = {}
for an in g.get('animations', []):
    for s in an['samplers']:
        for k in ('input', 'output'):
            if s[k] not in vus: x = lire(s[k]); vus[s[k]] = T.accesseur(x.astype(np.float32) if x.dtype.kind == 'f' else x, g['accessors'][s[k]]['type'], normalise=bool(g['accessors'][s[k]].get('normalized')), bornes=k == 'input')
            s[k] = vus[s[k]]
neuf = {k: g[k] for k in ('scene', 'scenes', 'nodes', 'meshes', 'skins', 'animations') if k in g}
neuf.update({'asset': {'version': '2.0', 'generator': 'alleger_modele.py'}, 'materials': mats, 'textures': textures, 'images': images, 'samplers': [{'magFilter': 9729, 'minFilter': 9987}]})
ecrire(neuf, T, a.sortie); print(faces, 'faces,', sommets, 'sommets, os :', len(g['skins'][0]['joints']) if g.get('skins') else 'aucun', '| animations :', [x.get('name') for x in g.get('animations', [])])
