# Coffre Tripo (une seule surface fermée) -> glTF JSON avec un couvercle qui s'ouvre.
#   python3 coffre_vers_json.py coffre.glb ../../Coffre.json 512
# 1. arme_vers_json.py fait le JSON léger; 2. on coupe les triangles par le plan y = COUPE (la rainure entre le couvercle et la base);
# 3. on ferme chaque moitié : rebord doré, parois de bois, envers du couvercle en voûte.
# Noeuds : chest_gold (base) > chest_gold_lid (couvercle, pivot sur la charnière arrière), les mêmes noms que le coffre KayKit.
import json, base64, subprocess, sys, os, tempfile, numpy as np
COUPE, CHARNIERE, ECHELLE = .52, (.52, -.37), 1.6
INT_X, INT_Z0, INT_Z1, FOND, VOUTE = .41, -.315, .275, .2, .29   # intérieur : demi-largeur, arrière, avant, hauteur du fond, hauteur de la voûte
src, dst, taille = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else '512'
tmp = tempfile.mktemp('.json')
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'armes', 'arme_vers_json.py'), src, tmp, taille], check=True)
j = json.load(open(tmp)); os.remove(tmp); buf = base64.b64decode(j['buffers'][0]['uri'].split(',')[1])
def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; dt = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]
    return np.frombuffer(buf, dt, a['count'] * n, v['byteOffset']).reshape(-1, n)
S = np.hstack([acc(0), acc(1), acc(2)]).astype(float); I = acc(3).reshape(-1, 3).astype(int)

def coupe(haut):  # garde un côté du plan; renvoie les triangles (n, 3, 8) et les segments du bord
    tris, seg = [], []
    for t in I:
        v = S[t]; d = (v[:, 1] - COUPE) * (1 if haut else -1); d[np.abs(d) < 1e-7] = 1e-7; ok = d > 0
        if ok.all(): tris.append(v); continue
        if not ok.any(): continue
        poly, bord = [], []
        for k in range(3):
            a, b = k, (k + 1) % 3
            if ok[a]: poly.append(v[a])
            if ok[a] != ok[b]: p = v[a] + (v[b] - v[a]) * d[a] / (d[a] - d[b]); poly.append(p); bord.append(p[:3])
        for k in range(1, len(poly) - 1): tris.append(np.array([poly[0], poly[k], poly[k + 1]]))
        seg.append(bord)
    return np.array(tris), seg
def boucles(seg):  # segments -> contours fermés (x, z)
    cle = lambda p: (round(p[0], 5), round(p[2], 5)); vois = {}
    for a, b in seg:
        a, b = cle(a), cle(b)
        if a != b: vois.setdefault(a, []).append(b); vois.setdefault(b, []).append(a)
    vus, out = set(), []
    for d in vois:
        if d in vus: continue
        c, cur = [d], d; vus.add(d)
        while True:
            s = [x for x in vois[cur] if x not in vus]
            if not s: break
            cur = s[0]; vus.add(cur); c.append(cur)
        if len(c) > 2: out.append(np.array(c))
    return sorted(out, key=lambda c: -np.ptp(c[:, 0]) * np.ptp(c[:, 1]))
class Mail:
    def __init__(s): s.p, s.n = [], []
    def tri(s, a, b, c, n):  # sens des sommets corrigé d'après la normale voulue
        a, b, c, n = (np.array(x, float) for x in (a, b, c, n))
        if np.dot(np.cross(b - a, c - a), n) < 0: b, c = c, b
        s.p += [a, b, c]; s.n += [n] * 3
    def quad(s, a, b, c, d, n): s.tri(a, b, c, n); s.tri(a, c, d, n)
def rebord(m, contours, y, ny):  # anneau entre le contour et l'ouverture rectangulaire; les petits contours (anse du cadenas) sont pleins
    cx, cz = 0, (INT_Z0 + INT_Z1) / 2; hx, hz = INT_X, (INT_Z1 - INT_Z0) / 2
    c = contours[0]; q = c - [cx, cz]; k = 1 / np.maximum(np.abs(q[:, 0]) / hx, np.abs(q[:, 1]) / hz); r = q * k[:, None] + [cx, cz]
    # les coins de l'ouverture doivent être des sommets : on ramène le point le plus proche sur chaque coin
    for sx in (-1, 1):
        for sz in (-1, 1):
            co = np.array([cx + sx * hx, cz + sz * hz]); r[np.argmin(((r - co) ** 2).sum(1))] = co
    for i in range(len(c)):
        a, b = c[i - 1], c[i]; ra, rb = r[i - 1], r[i]
        m.quad((a[0], y, a[1]), (b[0], y, b[1]), (rb[0], y, rb[1]), (ra[0], y, ra[1]), (0, ny, 0))
    for c in contours[1:]:
        g = c.mean(0)
        for i in range(len(c)): m.tri((c[i - 1][0], y, c[i - 1][1]), (c[i][0], y, c[i][1]), (g[0], y, g[1]), (0, ny, 0))
bas, sb = coupe(False); haut, sh = coupe(True); cb = boucles(sb)
print('contours du joint :', [(len(c), np.ptp(c, 0).round(3).tolist()) for c in cb])
X, Z0, Z1, y = INT_X, INT_Z0, INT_Z1, COUPE
rb, rh, ib, ih = Mail(), Mail(), Mail(), Mail(); rebord(rb, cb, y, 1); rebord(rh, boucles(sh), y, -1)
f = FOND
ib.quad((-X, y, Z0), (X, y, Z0), (X, f, Z0), (-X, f, Z0), (0, 0, 1)); ib.quad((-X, y, Z1), (X, y, Z1), (X, f, Z1), (-X, f, Z1), (0, 0, -1))
ib.quad((-X, y, Z0), (-X, y, Z1), (-X, f, Z1), (-X, f, Z0), (1, 0, 0)); ib.quad((X, y, Z0), (X, y, Z1), (X, f, Z1), (X, f, Z0), (-1, 0, 0))
ib.quad((-X, f, Z0), (X, f, Z0), (X, f, Z1), (-X, f, Z1), (0, 1, 0))
zc, zr, N = (Z0 + Z1) / 2, (Z1 - Z0) / 2, 14; arc = [(y + VOUTE * np.sin(a), zc - zr * np.cos(a)) for a in np.linspace(0, np.pi, N + 1)]
for (y0, z0), (y1, z1) in zip(arc, arc[1:]):
    n = np.array([0, -((y0 + y1) / 2 - y) / VOUTE ** 2, -((z0 + z1) / 2 - zc) / zr ** 2]); n /= np.linalg.norm(n)
    ih.quad((-X, y0, z0), (X, y0, z0), (X, y1, z1), (-X, y1, z1), n)
    for sx in (-1, 1): ih.tri((sx * X, y0, z0), (sx * X, y1, z1), (sx * X, y, zc), (-sx, 0, 0))
parts, vues, acs = [], [], []
def ajoute(arr, cible, typ, ct, mm=False):
    d = arr.tobytes(); o = sum(map(len, parts)); parts.append(d + b'\0' * (-len(d) % 4)); vues.append({'buffer': 0, 'byteOffset': o, 'byteLength': len(d), 'target': cible})
    a = {'bufferView': len(vues) - 1, 'componentType': ct, 'count': len(arr), 'type': typ}
    if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    acs.append(a); return len(acs) - 1
def prim(P, N, T, mat, dec):
    P = (P - dec) * ECHELLE; V = np.hstack([P, N] + ([T] if T is not None else [])).astype('<f4'); u, inv = np.unique(V, axis=0, return_inverse=True); u = u.astype('<f4')
    at = {'POSITION': ajoute(u[:, :3].copy(), 34962, 'VEC3', 5126, True), 'NORMAL': ajoute(u[:, 3:6].copy(), 34962, 'VEC3', 5126)}
    if T is not None: at['TEXCOORD_0'] = ajoute(u[:, 6:8].copy(), 34962, 'VEC2', 5126)
    return {'attributes': at, 'indices': ajoute(inv.ravel().astype('<u2'), 34963, 'SCALAR', 5123), 'material': mat}
def maille(tris, reb, inte, dec):
    v = tris.reshape(-1, 8); n = v[:, 3:6] / np.maximum(1e-9, np.linalg.norm(v[:, 3:6], axis=1, keepdims=True))
    return {'primitives': [prim(v[:, :3], n, v[:, 6:8], 0, dec)] + [prim(np.array(m.p), np.array(m.n), None, k, dec) for m, k in ((reb, 1), (inte, 2))]}
piv = np.array([0, CHARNIERE[0], CHARNIERE[1]])
meshes = [maille(bas, rb, ib, np.zeros(3)), maille(haut, rh, ih, piv)]; b = b''.join(parts)
uni = lambda nom, c: {'name': nom, 'pbrMetallicRoughness': {'baseColorFactor': [*c, 1], 'metallicFactor': 0, 'roughnessFactor': .85}}
g = {'asset': {'version': '2.0', 'generator': 'coffre_vers_json.py (Tripo)'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
     'nodes': [{'name': 'chest_gold', 'mesh': 0, 'children': [1]}, {'name': 'chest_gold_lid', 'mesh': 1, 'translation': (piv * ECHELLE).tolist()}],
     'meshes': meshes, 'materials': [j['materials'][0], uni('rebord', (.62, .38, .1)), uni('interieur', (.16, .07, .03))],
     **{k: j[k] for k in ('textures', 'samplers', 'images')}, 'accessors': acs, 'bufferViews': vues,
     'buffers': [{'byteLength': len(b), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(b).decode()}]}
json.dump(g, open(dst, 'w'), separators=(',', ':')); print(dst, len(bas), '+', len(haut), 'triangles', os.path.getsize(dst) // 1024, 'ko')
