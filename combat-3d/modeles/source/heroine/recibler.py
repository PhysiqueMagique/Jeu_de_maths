# Reciblage d'animations Mixamo (FBX sans peau) sur le squelette Mixamo de l'héroïne Tripo (GLB),
# puis ajout des nouvelles animations dans le GLB.
# Méthode : rotation globale animée = delta (source animée × source repos⁻¹) appliqué à la rotation globale de repos de la cible.
import sys, json, struct, math
import numpy as np
sys.path.insert(0, '/home/claude/outils')
from fbxlire import extraire
from glblire import extraire_glb

def q_mul(a, b):
    x1, y1, z1, w1 = a; x2, y2, z2, w2 = b
    return np.array([w1*x2 + x1*w2 + y1*z2 - z1*y2, w1*y2 - x1*z2 + y1*w2 + z1*x2, w1*z2 + x1*y2 - y1*x2 + z1*w2, w1*w2 - x1*x2 - y1*y2 - z1*z2])
def q_inv(q): return np.array([-q[0], -q[1], -q[2], q[3]])
def q_axe(axe, deg):
    a = math.radians(deg) / 2; v = np.zeros(4); v['xyz'.index(axe)] = math.sin(a); v[3] = math.cos(a); return v
def q_euler_fbx(e):  # FBX eEulerXYZ : R = Rz · Ry · Rx
    return q_mul(q_axe('z', e[2]), q_mul(q_axe('y', e[1]), q_axe('x', e[0])))
def q_rot(q, v):
    p = np.array([v[0], v[1], v[2], 0.]); r = q_mul(q_mul(q, p), q_inv(q)); return r[:3]

def lire_glb(path):
    b = open(path, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20+L]); bin_ = b[20+L+8:]
    return j, bytearray(bin_)

def recibler(fbx, glb_json, nom_clip, garder_y=True, debut=0, fin=None, fps=30):
    src = extraire_glb(fbx) if '.glb#' in fbx else extraire(fbx)
    ms, hier, pistes = src['modeles'], src['hier'], src['pistes']
    # --- source : rotations locales de repos et animées
    def pre(m):
        p = m['props'].get('PreRotation'); return q_euler_fbx(p) if p else np.array([0, 0, 0, 1.])
    def lcl_repos(m):
        r = m['props'].get('Lcl Rotation'); return q_euler_fbx(r) if r else np.array([0, 0, 0, 1.])
    os_src = [n for n, m in ms.items() if n.startswith('mixamorig:')]
    t_max = max(c[0][-1] for p in pistes.values() for ax in p.values() for c in ax.values())
    fin = t_max if fin is None else min(fin, t_max)
    temps = np.arange(debut, fin + 1e-6, 1 / fps)
    def valeur(courbe, t):
        ts, vs = courbe; return float(np.interp(t, ts, vs))
    def lcl_anime(nom, t):
        m = ms[nom]; p = pistes.get(nom, {}).get('Lcl Rotation')
        if not p: return q_mul(pre(m), lcl_repos(m))
        repos = m['props'].get('Lcl Rotation', [0, 0, 0])
        e = [valeur(p['d|' + a], t) if ('d|' + a) in p else repos[i] for i, a in enumerate('XYZ')]
        return q_mul(pre(m), q_euler_fbx(e))
    def globales(fonction_locale):
        g = {}
        def calc(n):
            if n in g: return g[n]
            par = hier.get(n); loc = fonction_locale(n)
            g[n] = q_mul(calc(par), loc) if par and par in ms else loc
            return g[n]
        for n in os_src: calc(n)
        return g
    g_src0 = globales(lambda n: q_mul(pre(ms[n]), lcl_repos(ms[n])))
    # --- cible : rotations de repos (nœuds du GLB)
    nodes = glb_json['nodes']; idx = {n.get('name'): k for k, n in enumerate(nodes)}
    par_cible = {}
    for k, n in enumerate(nodes):
        for c in n.get('children', []): par_cible[c] = k
    def rot_noeud(k): return np.array(nodes[k].get('rotation', [0, 0, 0, 1.]))
    g_cib0 = {}
    def g0(k):
        if k in g_cib0: return g_cib0[k]
        p = par_cible.get(k); r = rot_noeud(k)
        g_cib0[k] = q_mul(g0(p), r) if p is not None else r
        return g_cib0[k]
    communs = [n for n in os_src if n in idx and n in hier]
    # --- correction des mains : la pose en T de Mixamo a les paumes vers le bas, celle de Tripo vers l'avant.
    # On compare un repère « anatomique » de la main (X : vers les doigts, Y : du petit doigt vers l'index) dans les deux poses de repos
    # et on tourne le bras, l'avant-bras et la main de la cible pour que ce repère coïncide avant d'appliquer le mouvement.
    def pos_src():
        P = {}
        def calc(n):
            if n in P: return P[n]
            par = hier.get(n); t = np.array(ms[n]['props'].get('Lcl Translation', [0, 0, 0]), float)
            if par and par in ms: P[n] = calc(par) + q_rot(g_src0[par], t)
            else: P[n] = t
            return P[n]
        for n in os_src: calc(n)
        return P
    def pos_cib():
        P = {}
        def calc(k):
            if k in P: return P[k]
            p = par_cible.get(k); t = np.array(nodes[k].get('translation', [0, 0, 0]), float)
            P[k] = calc(p) + q_rot(g0(p), t) if p is not None else t
            return P[k]
        return lambda n: calc(idx[n])
    Ps, Pc = pos_src(), pos_cib()
    def repere(P, cote):
        m = lambda d: np.array(P('mixamorig:' + cote + d), float)
        x = m('HandMiddle1') - m('Hand'); x /= np.linalg.norm(x)
        y = m('HandIndex1') - m('HandPinky1'); y -= x * np.dot(x, y); y /= np.linalg.norm(y)
        z = np.cross(x, y)
        return np.stack([x, y, z], 1)
    def mat_q(M):
        w = math.sqrt(max(0, 1 + M[0,0] + M[1,1] + M[2,2])) / 2
        x = math.copysign(math.sqrt(max(0, 1 + M[0,0] - M[1,1] - M[2,2])) / 2, M[2,1] - M[1,2])
        y = math.copysign(math.sqrt(max(0, 1 - M[0,0] + M[1,1] - M[2,2])) / 2, M[0,2] - M[2,0])
        z = math.copysign(math.sqrt(max(0, 1 - M[0,0] - M[1,1] + M[2,2])) / 2, M[1,0] - M[0,1])
        q = np.array([x, y, z, w]); return q / np.linalg.norm(q)
    corr = {}
    for cote in ('Right', 'Left'):
        try:
            Rw = repere(lambda n: Ps[n], cote) @ repere(Pc, cote).T
            q = mat_q(Rw)
            corr['mixamorig:' + cote + 'Hand'] = q
            # bras et avant-bras : seulement la torsion autour de leur propre axe (on ne change pas leur direction)
            for b, enfant in (('Arm', 'ForeArm'), ('ForeArm', 'Hand')):
                d = Pc('mixamorig:' + cote + enfant) - Pc('mixamorig:' + cote + b); d /= np.linalg.norm(d)
                t = np.array([*(d * np.dot(q[:3], d)), q[3]]); corr['mixamorig:' + cote + b] = t / np.linalg.norm(t)
            ax = q[:3] / (np.linalg.norm(q[:3]) or 1); print('   axe', ax.round(2))
            print('   correction', cote, round(math.degrees(2 * math.acos(min(1, abs(q[3])))), 1), 'degrés')
        except KeyError as e: print('   pas de correction', cote, e)
    # hauteur des hanches pour l'échelle des translations
    hips_src0 = np.array(ms['mixamorig:Hips']['props']['Lcl Translation'])
    hips_cib0 = np.array(nodes[idx['mixamorig:Hips']]['translation'])
    echelle = hips_cib0[1] / hips_src0[1]
    pistes_out = {n: [] for n in communs}; pos_hips = []
    ph = pistes.get('mixamorig:Hips', {}).get('Lcl Translation', {})
    for t in temps:
        g_src = globales(lambda n: lcl_anime(n, t))
        g_cib = {}
        for n in communs:
            delta = q_mul(g_src[n], q_inv(g_src0[n]))
            g_cib[n] = q_mul(delta, q_mul(corr[n], g0(idx[n])) if n in corr else g0(idx[n]))
        for n in communs:
            k = idx[n]; p = par_cible.get(k)
            pn = nodes[p].get('name') if p is not None else None
            gp = g_cib[pn] if pn in g_cib else (g0(p) if p is not None else np.array([0, 0, 0, 1.]))
            loc = q_mul(q_inv(gp), g_cib[n]); loc = loc / np.linalg.norm(loc)
            if pistes_out[n] and np.dot(pistes_out[n][-1], loc) < 0: loc = -loc
            pistes_out[n].append(loc)
        # hanches : seulement la hauteur (sur place), ramenée à l'échelle de la cible
        y = valeur(ph['d|Y'], t) if 'd|Y' in ph else hips_src0[1]
        dy = (y - hips_src0[1]) * echelle if garder_y else 0
        pos_hips.append(hips_cib0 + np.array([0, dy, 0]))
    return {'nom': nom_clip, 'temps': temps - temps[0], 'rot': {idx[n]: np.array(v) for n, v in pistes_out.items()}, 'hips': (idx['mixamorig:Hips'], np.array(pos_hips))}

def ajouter_clips(j, bin_, clips):
    def ajouter(arr, typ):
        arr = np.ascontiguousarray(arr, dtype=np.float32)
        while len(bin_) % 4: bin_.append(0)
        off = len(bin_); bin_.extend(arr.tobytes())
        j['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': arr.nbytes})
        acc = {'bufferView': len(j['bufferViews']) - 1, 'componentType': 5126, 'count': arr.shape[0], 'type': typ}
        if typ == 'SCALAR': acc['min'] = [float(arr.min())]; acc['max'] = [float(arr.max())]
        j['accessors'].append(acc); return len(j['accessors']) - 1
    for c in clips:
        t = ajouter(c['temps'], 'SCALAR'); samplers = []; channels = []
        for k, q in c['rot'].items():
            samplers.append({'input': t, 'output': ajouter(q, 'VEC4'), 'interpolation': 'LINEAR'})
            channels.append({'sampler': len(samplers) - 1, 'target': {'node': k, 'path': 'rotation'}})
        k, pos = c['hips']
        samplers.append({'input': t, 'output': ajouter(pos, 'VEC3'), 'interpolation': 'LINEAR'})
        channels.append({'sampler': len(samplers) - 1, 'target': {'node': k, 'path': 'translation'}})
        j['animations'] = [a for a in j.get('animations', []) if a.get('name') != c['nom']]
        j['animations'].append({'name': c['nom'], 'samplers': samplers, 'channels': channels})
    j['buffers'][0]['byteLength'] = len(bin_)

def ecrire_glb(path, j, bin_):
    js = json.dumps(j, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    while len(bin_) % 4: bin_.append(0)
    total = 12 + 8 + len(js) + 8 + len(bin_)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, total))
        f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
        f.write(struct.pack('<I4s', len(bin_), b'BIN\x00')); f.write(bin_)

if __name__ == '__main__':
    entree, sortie = sys.argv[1], sys.argv[2]
    j, bin_ = lire_glb(entree)
    clips = []
    for arg in sys.argv[3:]:  # nom=fichier.fbx
        nom, fbx = arg.split('=')
        clips.append(recibler(fbx, j, nom))
        print(nom, 'durée', round(float(clips[-1]['temps'][-1]), 2), 's,', len(clips[-1]['rot']), 'os')
    ajouter_clips(j, bin_, clips)
    ecrire_glb(sortie, j, bin_)
    print('écrit', sortie, len(bin_) // 1024, 'Ko')
