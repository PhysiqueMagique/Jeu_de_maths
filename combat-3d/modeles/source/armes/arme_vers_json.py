# Tripo GLB (une arme, un seul maillage) -> glTF JSON léger pour le jeu : positions, normales, UV, indices, couleur de base réduite.
# Pas de carte de normales ni de métal/rugosité (le jeu peint les armes mates, comme les héros).
import json, struct, sys, io, base64, numpy as np
from PIL import Image
src, dst, taille = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 512
b = open(src, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); off = 20 + L + 8
def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; dt = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}[a['componentType']]
    st = bv.get('byteStride'); o = off + bv.get('byteOffset', 0) + a.get('byteOffset', 0); isz = np.dtype(dt).itemsize
    if st and st != n * isz:
        raw = np.frombuffer(b[o:o + st * a['count']], dtype='u1').reshape(a['count'], st)[:, :n * isz].copy()
        return raw.view(dt).reshape(a['count'], n)
    return np.frombuffer(b[o:o + a['count'] * n * isz], dtype=dt).reshape(a['count'], n)
assert len(j['meshes']) == 1 and len(j['meshes'][0]['primitives']) == 1
p = j['meshes'][0]['primitives'][0]; A = p['attributes']
P, N, T = acc(A['POSITION']).astype('<f4'), acc(A['NORMAL']).astype('<f4'), acc(A['TEXCOORD_0']).astype('<f4')
I = acc(p['indices']).ravel(); I = I.astype('<u2' if len(P) < 65536 else '<u4')
mat = j['materials'][p.get('material', 0)]; ti = mat['pbrMetallicRoughness']['baseColorTexture']['index']
im = j['images'][j['textures'][ti]['source']]; bv = j['bufferViews'][im['bufferView']]
img = Image.open(io.BytesIO(b[off + bv.get('byteOffset', 0):off + bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB').resize((taille, taille), Image.LANCZOS)
f = io.BytesIO(); img.save(f, 'JPEG', quality=85); jpg = f.getvalue()
parts, vues, acs = [], [], []
def ajoute(arr, cible, typ, ct, mm=False):
    d = arr.tobytes(); o = sum(len(x) for x in parts); parts.append(d + b'\0' * (-len(d) % 4))
    vues.append({'buffer': 0, 'byteOffset': o, 'byteLength': len(d), **({'target': cible} if cible else {})})
    a = {'bufferView': len(vues) - 1, 'componentType': ct, 'count': len(arr), 'type': typ}
    if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    acs.append(a); return len(acs) - 1
ip, inn, it = ajoute(P, 34962, 'VEC3', 5126, True), ajoute(N, 34962, 'VEC3', 5126), ajoute(T, 34962, 'VEC2', 5126)
ii = ajoute(I, 34963, 'SCALAR', 5123 if I.dtype == np.dtype('<u2') else 5125)
buf = b''.join(parts)
g = {'asset': {'version': '2.0', 'generator': 'arme_vers_json.py (Tripo)'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
     'nodes': [{'name': 'arme', 'mesh': 0}],
     'meshes': [{'primitives': [{'attributes': {'POSITION': ip, 'NORMAL': inn, 'TEXCOORD_0': it}, 'indices': ii, 'material': 0}]}],
     'materials': [{'name': 'arme', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .8}}],
     'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
     'images': [{'mimeType': 'image/jpeg', 'uri': 'data:image/jpeg;base64,' + base64.b64encode(jpg).decode()}],
     'accessors': acs, 'bufferViews': vues,
     'buffers': [{'byteLength': len(buf), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(buf).decode()}]}
json.dump(g, open(dst, 'w'), separators=(',', ':'))
print(dst, len(P), 'sommets', len(I) // 3, 'triangles', 'boîte', P.min(0).round(3).tolist(), P.max(0).round(3).tolist())
