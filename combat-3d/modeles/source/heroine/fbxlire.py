# Lecteur minimal de FBX binaire (Mixamo) : squelette + courbes d'animation.
import struct, zlib, sys, json, math

def lire(path):
    d = open(path, 'rb').read()
    assert d[:20] == b'Kaydara FBX Binary  ', 'pas un FBX binaire'
    ver = struct.unpack('<I', d[23:27])[0]
    big = ver >= 7500
    def prop(o):
        t = chr(d[o]); o += 1
        if t == 'Y': return struct.unpack('<h', d[o:o+2])[0], o+2
        if t == 'C': return d[o] != 0, o+1
        if t == 'I': return struct.unpack('<i', d[o:o+4])[0], o+4
        if t == 'F': return struct.unpack('<f', d[o:o+4])[0], o+4
        if t == 'D': return struct.unpack('<d', d[o:o+8])[0], o+8
        if t == 'L': return struct.unpack('<q', d[o:o+8])[0], o+8
        if t in 'SR':
            n = struct.unpack('<I', d[o:o+4])[0]; s = d[o+4:o+4+n]
            return (s.decode('utf-8', 'replace') if t == 'S' else s), o+4+n
        if t in 'fdlibc':
            n, enc, clen = struct.unpack('<III', d[o:o+12]); raw = d[o+12:o+12+clen]
            if enc: raw = zlib.decompress(raw)
            fmt = {'f': 'f', 'd': 'd', 'l': 'q', 'i': 'i', 'b': 'B', 'c': 'B'}[t]
            return list(struct.unpack('<%d%s' % (n, fmt), raw)), o+12+clen
        raise ValueError('type ' + t)
    def noeud(o):
        if big: fin, nprop, plen = struct.unpack('<QQQ', d[o:o+24]); o += 24
        else: fin, nprop, plen = struct.unpack('<III', d[o:o+12]); o += 12
        nl = d[o]; nom = d[o+1:o+1+nl].decode(); o += 1+nl
        if fin == 0: return None, o
        props = []
        for _ in range(nprop): v, o = prop(o); props.append(v)
        enfants = []
        taille_nul = 25 if big else 13
        while o < fin - taille_nul or (o < fin and any(d[o:fin])):
            n, o2 = noeud(o)
            if n is None: o = o2; break
            enfants.append(n); o = o2
        return {'nom': nom, 'p': props, 'e': enfants}, fin
    o = 27; racine = []
    while o < len(d):
        n, o = noeud(o)
        if n is None: break
        racine.append(n)
    return racine

def trouver(ns, nom): return [n for n in ns if n['nom'] == nom]

def extraire(path):
    r = lire(path)
    objets = trouver(r, 'Objects')[0]['e']; conns = trouver(r, 'Connections')[0]['e']
    par_id = {n['p'][0]: n for n in objets if n['p'] and isinstance(n['p'][0], int)}
    def props70(n):
        out = {}
        for p in trouver(n['e'], 'Properties70'):
            for q in p['e']: out[q['p'][0]] = q['p'][4:]
        return out
    modeles = {}
    for n in objets:
        if n['nom'] == 'Model':
            nom = n['p'][1].split('\x00')[0]
            modeles[n['p'][0]] = {'nom': nom, 'type': n['p'][2], 'props': props70(n)}
    # liens enfant -> parent
    parent = {}; liens = []
    for c in conns:
        if c['p'][0] == 'OO': parent.setdefault(c['p'][1], []).append(c['p'][2])
        liens.append(c['p'])
    courbes = {}
    for n in objets:
        if n['nom'] == 'AnimationCurve':
            t = trouver(n['e'], 'KeyTime')[0]['p'][0]; v = trouver(n['e'], 'KeyValueFloat')[0]['p'][0]
            courbes[n['p'][0]] = ([x / 46186158000 for x in t], v)
    noeuds_courbe = {n['p'][0]: n['p'][1].split('\x00')[0] for n in objets if n['nom'] == 'AnimationCurveNode'}
    # curveNode -> modèle (OP avec propriété), courbe -> curveNode (OP avec 'd|X')
    cn_modele = {}; cn_axes = {}
    for l in liens:
        if l[0] == 'OP' and l[1] in noeuds_courbe and l[2] in modeles: cn_modele[l[1]] = (modeles[l[2]]['nom'], l[3])
        if l[0] == 'OP' and l[1] in courbes and l[2] in noeuds_courbe: cn_axes.setdefault(l[2], {})[l[3]] = courbes[l[1]]
    pistes = {}
    for cn, (os_, prop_) in cn_modele.items():
        pistes.setdefault(os_, {})[prop_] = cn_axes.get(cn, {})
    hier = {}
    for mid, m in modeles.items():
        ps = [p for p in parent.get(mid, []) if p in modeles]
        hier[m['nom']] = modeles[ps[0]]['nom'] if ps else None
    return {'modeles': {m['nom']: m for m in modeles.values()}, 'hier': hier, 'pistes': pistes}

if __name__ == '__main__':
    x = extraire(sys.argv[1])
    ms = x['modeles']
    print(len(ms), 'modèles;', len(x['pistes']), 'os animés')
    for nom in ['mixamorig:Hips', 'mixamorig:Spine', 'mixamorig:LeftArm', 'mixamorig:RightArm', 'mixamorig:RightHand', 'mixamorig:LeftUpLeg']:
        m = ms.get(nom)
        if m: print(nom, m['type'], {k: [round(v, 2) if isinstance(v, float) else v for v in vv] for k, vv in m['props'].items() if k in ('Lcl Translation', 'Lcl Rotation', 'PreRotation', 'RotationOrder', 'Lcl Scaling')}, 'parent', x['hier'][nom])
    h = x['pistes'].get('mixamorig:Hips', {})
    for k, ax in h.items(): print('Hips', k, {a: (len(t), round(t[-1], 2), round(min(v), 1), round(max(v), 1)) for a, (t, v) in ax.items()})
