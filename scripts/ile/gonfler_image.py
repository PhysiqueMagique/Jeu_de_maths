# Doublure d'une créature en attendant son modèle Tripo : on gonfle l'image (fond blanc) comme un coussin.
#   python3 scripts/ile/gonfler_image.py image.png combat-3d/ile/modeles/Nom.json [feu|haut]
import sys, numpy as np, cv2
from PIL import Image
from scipy.spatial import Delaunay
from modele_commun import *
src, sortie = sys.argv[1:3]; onde = sys.argv[3] if len(sys.argv) > 3 else 'feu'
im = cv2.imread(src)[:, :, :3]; N = 768; im = cv2.resize(im, (N, N), interpolation=cv2.INTER_AREA)
fond = (im.min(2) > 246).astype(np.uint8); _, lab = cv2.connectedComponents(fond, connectivity=4)
bords = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); fond = np.isin(lab, bords[bords > 0])
m = (~fond).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(m)
m = np.isin(lab, [i for i in range(1, n) if st[i, 4] > N * N * .0008]).astype(np.uint8)          # sans les poussières
m = cv2.erode(m, np.ones((3, 3), np.uint8))                                                    # sans le liséré blanc
hors = m == 0; flou = im.astype(np.float32) * m[..., None]; poids = m.astype(np.float32)   # la couleur du bord déborde : pas de blanc aux coutures
base = np.full(im.shape, 200, np.float32); fait = np.zeros_like(hors); propre = im.copy()
for s in (3, 7, 15):
    f, p = cv2.GaussianBlur(flou, (0, 0), s), cv2.GaussianBlur(poids, (0, 0), s); q = hors & ~fait & (p > .02); base[q] = f[q] / p[q][:, None]; fait |= q
propre[hors] = np.clip(base[hors], 0, 255).astype(np.uint8)
d = cv2.distanceTransform(m, cv2.DIST_L2, 5); R = N * .17; prof = np.sqrt(np.maximum(0, 1 - (1 - np.minimum(d, R) / R) ** 2)) * R * .95; prof = cv2.GaussianBlur(prof, (0, 0), 5) * m
pas = 9; pts = []
for c in cv2.findContours(m, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)[0]:
    c = c[:, 0]; pts += [tuple(p) for p in c[::5]]
bord = len(pts)
for y in range(0, N, pas):
    for x in range((y // pas % 2) * pas // 2, N, pas):
        if d[y, x] > 4: pts.append((x, y))
P = np.array(pts, float); tri = Delaunay(P).simplices; g = P[tri].mean(1).astype(int); tri = tri[m[g[:, 1], g[:, 0]] > 0]
a, b, c = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]; s = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); tri[s > 0] = tri[s > 0][:, [0, 2, 1]]
z = prof[P[:, 1].astype(int), P[:, 0].astype(int)]; z[:bord] = 0
y0 = P[:, 1].max(); H = y0 - P[:, 1].min(); xm = (P[:, 0].min() + P[:, 0].max()) / 2
av = np.stack([(P[:, 0] - xm) / H, (y0 - P[:, 1]) / H, z / H], 1); ar = av * [1, 1, -.8]; k = len(P)
pos = np.concatenate([av, ar]).astype(np.float32); uv = np.concatenate([P / N, P / N]).astype(np.float32); F = np.concatenate([tri, tri[:, [0, 2, 1]] + k])
inv, fs = souder(pos, F); nn = normales(np.array([pos[np.where(inv == i)[0][0]] for i in range(inv.max() + 1)]), fs)[inv]
tex = Image.fromarray(cv2.cvtColor(propre, cv2.COLOR_BGR2RGB)); on = onde_feu(pos, uv, F, tex) if onde == 'feu' else onde_haut(pos)
T = Tampon(); img = T.vue(webp(tex, 768))
prim = {'attributes': {'POSITION': T.accesseur(pos, 'VEC3', 34962, bornes=True), 'NORMAL': T.accesseur(nn.astype(np.float32), 'VEC3', 34962), 'TEXCOORD_0': T.accesseur(uv, 'VEC2', 34962), '_ONDE': T.accesseur(on, 'SCALAR', 34962)},
        'indices': T.accesseur(F.astype(np.uint16).ravel(), 'SCALAR', 34963), 'material': 0}
ecrire({'asset': {'version': '2.0', 'generator': 'gonfler_image.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': 'corps'}], 'meshes': [{'primitives': [prim]}],
        'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .9}}], 'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'images': [{'mimeType': 'image/webp', 'bufferView': img}],
        'extras': {'doublure': True}}, T, sortie)
print(len(pos), 'sommets,', len(F), 'faces; onde moyenne', round(float(on.mean()), 3))
