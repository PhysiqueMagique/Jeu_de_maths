# Lit une animation d'un GLB (squelette Mixamo de Tripo) et la présente comme fbxlire.extraire (angles d'Euler FBX XYZ en degrés).
import json, struct, math
import numpy as np
def q2m(q):
    x, y, z, w = q
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
def euler_fbx(q):  # R = Rz·Ry·Rx
    M = q2m(q); b = math.asin(max(-1, min(1, -M[2, 0])))
    return [math.degrees(math.atan2(M[2, 1], M[2, 2])), math.degrees(b), math.degrees(math.atan2(M[1, 0], M[0, 0]))]
def extraire_glb(chemin):
    path, clip = chemin.split('#')
    b = open(path, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+L]); b0 = 20 + L + 8
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        st = bv.get('byteStride', 4 * n); off = b0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.array([np.frombuffer(b, dtype=np.float32, count=n, offset=off + k * st) for k in range(a['count'])]).reshape(a['count'], n)
    nodes = j['nodes']; par = {}
    for k, n in enumerate(nodes):
        for c in n.get('children', []): par[c] = k
    modeles, hier = {}, {}
    for k, n in enumerate(nodes):
        nom = n.get('name', '')
        if not nom.startswith('mixamorig:'): continue
        modeles[nom] = {'nom': nom, 'type': 'LimbNode', 'props': {'Lcl Translation': list(n.get('translation', [0, 0, 0])), 'Lcl Rotation': euler_fbx(n.get('rotation', [0, 0, 0, 1]))}}
        p = par.get(k); hier[nom] = nodes[p].get('name') if p is not None and nodes[p].get('name', '').startswith('mixamorig:') else None
    anim = [a for a in j['animations'] if a['name'] == clip][0]; pistes = {}
    for c in anim['channels']:
        nom = nodes[c['target']['node']].get('name', '')
        if nom not in modeles: continue
        s = anim['samplers'][c['sampler']]; t = acc(s['input'])[:, 0].tolist(); v = acc(s['output'])
        if c['target']['path'] == 'rotation':
            e = np.array([euler_fbx(q) for q in v]); e = np.degrees(np.unwrap(np.radians(e), axis=0))
            pistes.setdefault(nom, {})['Lcl Rotation'] = {'d|' + a: (t, e[:, i].tolist()) for i, a in enumerate('XYZ')}
        elif c['target']['path'] == 'translation':
            pistes.setdefault(nom, {})['Lcl Translation'] = {'d|' + a: (t, v[:, i].tolist()) for i, a in enumerate('XYZ')}
    return {'modeles': modeles, 'hier': hier, 'pistes': pistes}
