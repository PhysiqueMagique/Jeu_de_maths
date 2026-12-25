# Un squelette propre à quatre pattes, trouvé tout seul (les plans de squelettes.py ont été écrits à la main, un par créature).
#   1. les pattes viennent de la forme : ce qui reste séparé quand on coupe le modèle sous le ventre. Les zones de Tripo n'y servent pas (une patte n'y a parfois aucun os);
#   2. l'avant : le modèle regarde vers nous (+Z) ou vers la gauche (−X);
#   3. chaque zone de Tripo devient bassin, poitrine, tête, pointe (oreille, mèche, corne) ou queue, selon sa place le long du corps, sa hauteur et ses parents.
# AILLEURS corrige ce que la règle devine mal : { nom : { rôle : 'zones de Tripo' } }; rôles : bassin, poitrine, tete, pointe, queue, aile_g0, aile_g1, aile_d0, aile_d1.
# Mêmes noms d'os que squelettes.py, donc rien à changer dans pattes.js.
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from modele_commun import souder, lisser
AILLEURS = {
    'Constellagon': {'aile_g0': 'bone_18 bone_19 bone_20', 'aile_g1': 'bone_21 bone_22 bone_23 bone_24 bone_25 bone_26 bone_27 bone_28 bone_29 bone_30', 'aile_d0': 'Spine_3 Spine_4 bone_33', 'aile_d1': 'bone_34 bone_35 bone_36 bone_37 bone_38 bone_39 bone_40 bone_41 bone_42 bone_43'},
    'Vaporel': {'aile_g0': 'bone_19', 'aile_d0': 'bone_39'},
    'Mammoglacier': {'poitrine': 'Head_2 bone_7 bone_11', 'bassin': 'Spine_0'},
    'Sylvebison': {'poitrine': 'Spine_1 Head_0 bone_8', 'tete': 'Head_1 bone_13 bone_14'},
    'Oursigel': {'poitrine': 'bone_14'},
}
DERRIERE = {'Felibraise': 1.75, 'Oursigel': 1.8} # queue mal séparée par Tripo : tout ce qui dépasse derrière (1 = au-dessus des pattes d'en arrière)
AVANT = {'Ecurforet': (-1, 0), 'Vaporel': (-1, 0)} # modèles de profil : l'avant (x, z), quand les pattes ne suffisent pas à le dire
doux = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
def aretes(f): return np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
def pattes_de(pos, faces):
    inv, f = souder(pos, faces); n = inv.max() + 1; q = np.zeros((n, 3)); q[inv] = pos; ar = aretes(f); mieux = None
    for h in np.arange(.05, .5, .01): # la coupe la plus haute où l'on compte encore quatre morceaux posés au sol
        b = q[:, 1] < h; g = ar[b[ar[:, 0]] & b[ar[:, 1]]]; _, c = connected_components(csr_matrix((np.ones(len(g)), (g[:, 0], g[:, 1])), (n, n)), directed=False); c[~b] = -1
        ids, nb = np.unique(c[b], return_counts=True); bons = [i for i, k in zip(ids, nb) if k > 25 and q[c == i, 1].min() < .04]
        if len(bons) == 4: mieux = (h, [c == i for i in bons])
    assert mieux, 'quatre pattes introuvables'; return mieux[0], [m[inv] for m in mieux[1]], inv, f, q
def analyser(nom, pos, faces, J, W, noms, parents):
    w = W.astype(float); w /= np.maximum(1e-9, w.sum(1, keepdims=True)); P = np.zeros((len(pos), len(noms)))
    for k in range(4): np.add.at(P, (np.arange(len(pos)), J[:, k].astype(int)), w[:, k])
    h, L, inv, f, q = pattes_de(pos, faces); C = np.array([(pos[m].min(0) + pos[m].max(0)) / 2 for m in L]); C[:, 1] = 0; D = C[:, [0, 2]] - C[:, [0, 2]].mean(0)
    # l'axe du corps : la façon de faire deux paires de pattes qui regarde le plus vers nous ou vers la gauche, et où les paires sont les plus éloignées
    from itertools import combinations
    best = max(((C[list(a)].mean(0) - C[[i for i in range(4) if i not in a]].mean(0), a) for a in combinations(range(4), 2)), key=lambda x: x[0] @ (np.array([AVANT[nom][0], 0, AVANT[nom][1]]) if nom in AVANT else np.array([-.5, 0, 1]))); av = best[0]; demi = np.linalg.norm(av) / 2; av = av / (2 * demi); cote = np.array([av[2], 0, -av[0]])
    ordre = lambda l: sorted(l, key=lambda i: -(C[i] @ cote)); paires = ordre(best[1]) + ordre([i for i in range(4) if i not in best[1]]) # avant gauche, avant droite, arrière gauche, arrière droite
    mil = C.mean(0); masse = P.sum(0); c = (P.T @ pos) / np.maximum(1e-9, masse)[:, None]; long = (c - mil) @ av / demi # 1 : au-dessus des pattes d'en avant; -1 : d'en arrière
    enfants = lambda i: [k for k, p in enumerate(parents) if p == i]; tous = lambda i: [i] + [x for k in enfants(i) for x in tous(k)]
    haut = pos[:, 1].max(); role = {}
    ici = {z: r for r, l in AILLEURS.get(nom, {}).items() for z in l.split()}; ordreb = []; [ordreb.extend(tous(i)) for i, p in enumerate(parents) if p < 0]
    seuil = .53 * haut
    for i in ordreb:
        p = parents[i]; rp = role.get(p); leger = masse[i] < 6
        if noms[i] in ici: role[i] = ici[noms[i]]
        elif rp in ('tete', 'pointe') and c[i, 1] < .4 * haut and long[i] < 1.7: role[i] = 'poitrine'
        elif rp in ('tete', 'pointe') and long[i] > -.6: role[i] = 'pointe' if rp == 'pointe' or (masse[i] > 35 and c[i, 1] > c[p, 1] + .1 * haut) else 'tete'
        elif p >= 0 and long[i] < -1.45 and c[i, 1] > .1 and not leger: role[i] = 'queue'
        elif rp == 'queue' and long[i] < -1.1: role[i] = 'queue'
        elif long[i] > .45 and c[i, 1] > seuil and not leger: role[i] = 'tete'
        else: role[i] = 'poitrine' if long[i] > 0 else 'bassin'
    gros = max([masse[i] for i in role if role[i] in ('tete', 'pointe')] or [0])
    for i in role: role[i] = 'tete' if role[i] == 'pointe' and masse[i] > .3 * gros and noms[i] not in ici else role[i] # la vraie tête n'est jamais une pointe
    return dict(P=P, h=h, L=[L[i] for i in paires], C=C[paires], av=av, cote=cote, demi=demi, mil=mil, masse=masse, c=c, long=long, noms=noms, parents=parents, role=role, inv=inv, f=f, q=q, haut=haut)

def geodesique(q, f, departs, n): # distance le long de la surface
    ar = aretes(f); G = csr_matrix((np.linalg.norm(q[ar[:, 0]] - q[ar[:, 1]], axis=1), (ar[:, 0], ar[:, 1])), (n, n)); return dijkstra(G, False, indices=departs, min_only=True)
def refaire_auto(nom, pos, faces, J, W, noms, parents): # même retour que refaire() de squelettes.py : [(nom, parent, position)], J (n, 4), W (n, 4)
    A = analyser(nom, pos, faces, J, W, noms, parents); P, role, inv, f, q, h = (A[k] for k in ('P', 'role', 'inv', 'f', 'q', 'h')); n = len(pos); m = inv.max() + 1; nb = np.bincount(inv, minlength=m)
    lisse = lambda v, t: lisser(np.bincount(inv, weights=v, minlength=m) / nb, f, t)[inv]; zone = lambda ids: P[:, ids].sum(1) if len(ids) else np.zeros(n); de = lambda r: zone([i for i in role if role[i] == r])
    lo = (pos - A['mil']) @ A['av'] / A['demi']; la = (pos - A['mil']) @ A['cote']
    def frontiere(a, b): c = a * b; return None if c.sum() < 1e-2 else (pos * c[:, None]).sum(0) / c.sum()
    # ---------- tête, pointes, queue, ailes ----------
    tete = de('tete'); queue = de('queue'); d = DERRIERE.get(nom)
    if d: k = lisse(doux((-lo - d) / .2 + .5), 3); queue = np.maximum(queue, k); tete = tete * (1 - k)
    ailes = {}
    for r in ('aile_g0', 'aile_g1', 'aile_d0', 'aile_d1'):
        z = de(r) * doux((np.abs(la) - .05) / .07) * ((la > 0) == (r[5] == 'g'))
        if z.sum() > 5: ailes[r] = z
    pointes = []
    for i in role:
        if role[i] == 'pointe' and role.get(parents[i]) != 'pointe':
            pile = [i]; l = []
            while pile: x = pile.pop(); l.append(x); pile += [k for k in role if parents[k] == x and role[k] == 'pointe']
            z = zone(l); p = frontiere(z, tete); (pointes.append((z, p)) if p is not None and z.sum() > 30 else None)
            if p is None or z.sum() <= 30: tete = tete + z
    # ---------- les pattes, par la forme ----------
    L, C = A['L'], A['C']; hanche = float(np.clip(h + .1, .17, .32)); pattes = []; autre = np.clip(tete + queue + sum(ailes.values(), np.zeros(n)), 0, 1)
    for k, me in enumerate(L):
        lk = (C[k] - A['mil']) @ A['av'] / A['demi']; ck = (C[k] - A['mil']) @ A['cote']; s = np.sign(ck)
        haut = (1 - doux((pos[:, 1] - h) / (hanche * 1.3 - h))) * doux((la * s / abs(ck) - .15) / .5) * (1 - doux((np.abs(lo - lk) - .45) / .5)) * (1 - autre)
        pattes.append(np.where(me, 1., np.where(pos[:, 1] < h, 0, haut)))
    T = sum(pattes); pattes = [p / np.maximum(1, T) for p in pattes]; pattes = [np.where(L[k] & (pos[:, 1] < h * .85), 1., lisse(p, 5)) for k, p in enumerate(pattes)]
    for k in range(4):
        for j in range(4):
            if j != k: pattes[k] = np.where(L[j], 0, pattes[k])
    # ---------- assembler ----------
    B, M = [], []; ajoute = lambda nm, par, p, z: (B.append((nm, par, np.array(p, float))), M.append(z)); reste = 1 - np.clip(sum(pattes), 0, 1)
    dehors = tete + queue + sum((z for z, _ in pointes), np.zeros(n)) + sum(ailes.values(), np.zeros(n)); corps = np.clip(1 - dehors, 0, 1); av = doux((lo + .5) / 1.0); b = corps > .6; dos = np.percentile(pos[b & (np.abs(lo) < 1), 1], 80); y = h + .5 * (dos - h)
    place = lambda l: (A['mil'] + A['av'] * A['demi'] * l) * [1, 0, 1] + [0, y, 0]
    ajoute('Spine_0', None, place(-.7), corps * (1 - av)); ajoute('Spine_1', 'Spine_0', place(.1), corps * av)
    p = frontiere(tete, corps); assert p is not None, 'cou introuvable'; ajoute('Head_0', 'Spine_1', .5 * p + .5 * place(.75), np.zeros(n)); ajoute('Head_1', 'Head_0', p, tete)
    for k, (z, p) in enumerate(pointes): ajoute('Pointe_%d' % k, 'Head_1', p, z)
    for r, cote in (('g', 'Left'), ('d', 'Right')):
        if 'aile_%s0' % r in ailes:
            z0 = ailes['aile_%s0' % r]; z1 = ailes.get('aile_%s1' % r); p = frontiere(z0, corps); ajoute('Aile_%s_0' % cote, 'Spine_1', p, z0)
            if z1 is not None: ajoute('Aile_%s_1' % cote, 'Aile_%s_0' % cote, frontiere(z1, z0), z1)
    if queue.sum() > 20: # coupée en os égaux, du corps vers le bout
        base = np.unique(inv[(queue > .05) & (queue < .5)]); dist = geodesique(q, f, base, m)[inv]; long = np.percentile(dist[(queue > .6) & np.isfinite(dist)], 98); k = int(np.clip(round(long / .1), 1, 4)); t = np.where(np.isfinite(dist), np.clip(dist / long, 0, 1), 1); t[queue < .3] = 0
        cumul = [np.ones(n)] + [doux((t - j / k) * k / .8 + .5) for j in range(1, k)] + [np.zeros(n)]; p0 = frontiere(queue, corps); p0 = pos[queue > .5][np.argmin(dist[queue > .5])] if p0 is None else p0
        for j in range(k): an = (queue > .5) & (np.abs(t - j / k) < .1); ajoute('Tail_%d' % j, 'Tail_%d' % (j - 1) if j else 'Spine_0', pos[an].mean(0) if j and an.any() else p0, queue * (cumul[j] - cumul[j + 1]))
    M = [z * reste for z in M]
    for k, nm in enumerate(('0_Left', '0_Right', '1_Left', '1_Right')):
        t = 1 - pos[:, 1] / hanche; bords = [None, .45, .78]; cumul = [np.ones(n)] + [doux((t - e) / .3 + .5) for e in bords[1:]] + [np.zeros(n)]
        for j in range(3):
            yj = hanche * (1 - (bords[j] or 0)); an = (pattes[k] > .4) & (np.abs(pos[:, 1] - min(yj, h * .95)) < .03); pj = pos[an].mean(0) if an.any() else C[k].copy(); pj[1] = yj; ajoute('%s_Limb_%d' % (nm, j), '%s_Limb_%d' % (nm, j - 1) if j else ('Spine_1' if k < 2 else 'Spine_0'), pj, pattes[k] * (cumul[j] - cumul[j + 1]))
    M = np.clip(np.stack(M, 1), 0, None); J2 = np.argsort(-M, 1)[:, :4]; W2 = np.take_along_axis(M, J2, 1); W2 /= np.maximum(1e-9, W2.sum(1, keepdims=True)); W8 = np.round(W2 * 255).astype(int); W8[:, 0] += 255 - W8.sum(1)
    print('  ventre %.2f, hanche %.2f, queue %d os, %d pointe(s), %d aile(s)' % (h, hanche, sum(b[0].startswith('Tail') for b in B), len(pointes), len(ailes))); return B, J2.astype(np.uint8), W8.astype(np.uint8)
