# Les squelettes de Tripo sont utilisables, mais leurs noms sont trompeurs (la queue s'appelle parfois « Head », une patte n'a qu'un seul os…).
# Ici, on en refait un propre pour chaque créature à quatre pattes : les zones de Tripo sont regroupées sous les noms que pattes.js connaît.
#   0_Left_Limb_0…2 : pattes d'en avant (hanche, genou, pied); 1_… : pattes d'en arrière. « Left » = le côté gauche de la créature.
#   Spine_0 bassin, Spine_1 poitrine, Head_0 cou, Head_1 tête, Tail_0… queue, Pointe_… oreilles et mèches, Trompe_…, Aile_Left_0/1, Aile_Right_0/1.
# os(nom, parent, zones de Tripo, position) : sans position, le pivot est trouvé à la frontière avec le parent.
# chaine(prefixe, parent, zones, n, 'bas' | 'loin') : coupe une seule zone en n os, de haut en bas (patte) ou en s'éloignant du corps (queue).
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from modele_commun import souder, lisser
os = lambda nom, parent, zones, p=None: ('os', nom, parent, zones.split(), p)
chaine = lambda prefixe, parent, zones, n, sens: ('chaine', prefixe, parent, zones.split(), n, sens)
def patte(p, parent, *zones, hanche=None): return [os(p + '_Limb_0', parent, zones[0], hanche), os(p + '_Limb_1', p + '_Limb_0', zones[1]), os(p + '_Limb_2', p + '_Limb_1', zones[2])]
SQUELETTES = {
    'Loutronde': [
        os('Spine_0', None, 'Root Spine_0', (.08, .3, -.12)), os('Spine_1', 'Spine_0', 'Head_0 0_Right_Limb_0', (-.04, .31, -.02)),
        os('Head_0', 'Spine_1', 'bone_8 bone_9', (-.13, .36, .09)), os('Head_1', 'Head_0', 'bone_10 bone_13', (-.16, .45, .14)), os('Pointe_0', 'Head_1', 'bone_11 bone_12', (-.15, .84, .24)),
        *patte('0_Left', 'Spine_1', 'bone_19 bone_20', 'bone_21', 'bone_22'), *patte('0_Right', 'Spine_1', 'bone_14 bone_15', 'bone_16', 'bone_17 bone_18'),
        os('1_Left_Limb_0', 'Spine_0', 'bone_23'), chaine('1_Left_Limb_', '1_Left_Limb_0', '0_Left_Limb_0', 2, 'bas'), *patte('1_Right', 'Spine_0', '1_Left_Limb_0', '1_Left_Limb_1', '1_Left_Limb_2'),
        chaine('Tail_', 'Spine_0', 'Spine_1', 4, 'loin')],
    'Tortulagon': [
        os('Spine_0', None, 'Root Spine_0 bone_34 bone_35', (.02, .28, -.12)), os('Spine_1', 'Spine_0', 'Spine_1 Spine_2 bone_8 bone_13 bone_20 bone_21 bone_22 bone_23 bone_25 bone_26 bone_27 bone_28 bone_29 bone_30', (.02, .3, .0)),
        os('Head_0', 'Spine_1', 'Head_0', (0, .34, .16)), os('Head_1', 'Head_0', 'Head_1', (0, .4, .22)), os('Pointe_0', 'Head_1', 'bone_6'), os('Pointe_1', 'Head_1', 'Head_2'),
        *patte('0_Left', 'Spine_1', '0_Left_Limb_0', '0_Left_Limb_1', '0_Left_Limb_2 0_Left_Limb_3'), *patte('0_Right', 'Spine_1', 'bone_18 0_Right_Limb_0', '0_Right_Limb_1', '0_Right_Limb_2 0_Right_Limb_3'),
        chaine('1_Left_Limb_', 'Spine_0', '1_Left_Limb_0', 3, 'bas'), chaine('1_Right_Limb_', 'Spine_0', '1_Right_Limb_0 1_Right_Limb_1 bone_24', 3, 'bas'),
        os('Tail_0', 'Spine_0', 'bone_31'), os('Tail_1', 'Tail_0', 'bone_32'), os('Tail_2', 'Tail_1', 'Tail_0')],
    'Ecurfeuille': [
        os('Spine_0', None, 'Root Spine_0', (-.03, .24, -.02)), os('Spine_1', 'Spine_0', 'bone_2', (-.18, .26, .07)),
        os('Head_0', 'Spine_1', '', (-.24, .3, .1)), os('Head_1', 'Head_0', 'bone_3 bone_4', (-.25, .36, .11)), os('Pointe_0', 'Head_1', 'bone_7 bone_8 bone_9'), os('Pointe_1', 'Head_1', 'bone_10 bone_11 bone_12'), os('Pointe_2', 'Head_1', 'bone_5 bone_6'),
        *patte('0_Left', 'Spine_1', '1_Right_Limb_0 1_Right_Limb_1', '1_Right_Limb_2', '1_Right_Limb_3'), *patte('0_Right', 'Spine_1', 'bone_17 bone_18', '1_Left_Limb_0', '1_Left_Limb_1'),
        *patte('1_Left', 'Spine_0', 'bone_28', '0_Right_Limb_0 0_Right_Limb_1', '0_Right_Limb_2 0_Right_Limb_3'), *patte('1_Right', 'Spine_0', 'bone_33', 'bone_34 0_Left_Limb_0', '0_Left_Limb_1 0_Left_Limb_2'),
        os('Tail_0', 'Spine_0', 'bone_21', (.1, .27, -.11)), os('Tail_1', 'Tail_0', 'Head_0'), os('Tail_2', 'Tail_1', 'Head_1'), os('Tail_3', 'Tail_2', 'Head_2'), os('Tail_4', 'Tail_3', 'Head_3 Head_4 Head_5')],
    'Bosquison': [
        os('Spine_0', None, 'Root Head_0', (.13, .42, -.26)), os('Spine_1', 'Spine_0', 'Head_1 Head_2 Spine_0 bone_8', (.03, .45, -.08)),
        os('Head_0', 'Spine_1', 'Head_3', (-.07, .46, .16)), os('Head_1', 'Head_0', 'Head_4 bone_16', (-.09, .48, .27)), os('Pointe_0', 'Head_1', 'bone_14'), os('Pointe_1', 'Head_1', 'bone_15'),
        *patte('0_Left', 'Spine_1', '1_Right_Limb_0', '1_Right_Limb_1', '1_Right_Limb_2'), *patte('0_Right', 'Spine_1', '1_Left_Limb_0', '1_Left_Limb_1', '1_Left_Limb_2'),
        *patte('1_Left', 'Spine_0', '0_Right_Limb_0 0_Right_Limb_1', '0_Right_Limb_2', '0_Right_Limb_3'), *patte('1_Right', 'Spine_0', '0_Left_Limb_0 0_Left_Limb_1', '0_Left_Limb_2', '0_Left_Limb_3'),
        os('Tail_0', 'Spine_0', 'bone_25'), os('Tail_1', 'Tail_0', 'bone_26 bone_27'), os('Tail_2', 'Tail_1', 'bone_28')],
    'Frimousse': [
        os('Spine_0', None, 'Root', (.06, .24, -.08)), os('Spine_1', 'Spine_0', 'Spine_0 Spine_1 bone_25', (-.02, .25, .06)),
        os('Head_0', 'Spine_1', 'bone_27', (-.03, .32, .12)), os('Head_1', 'Head_0', 'Head_0', (-.03, .4, .17)), os('Pointe_0', 'Head_1', 'Head_1 Head_2 Head_3'), os('Pointe_1', 'Head_1', 'bone_14 bone_15 bone_16'),
        *patte('0_Left', 'Spine_1', '0_Left_Limb_0', '0_Left_Limb_1', '0_Left_Limb_2 0_Left_Limb_3'), *patte('0_Right', 'Spine_1', '0_Right_Limb_0', '0_Right_Limb_1', '0_Right_Limb_2 0_Right_Limb_3'),
        *patte('1_Left', 'Spine_0', '1_Left_Limb_0', '1_Left_Limb_1', '1_Left_Limb_2'), *patte('1_Right', 'Spine_0', '1_Right_Limb_0', '1_Right_Limb_1', '1_Right_Limb_2'),
        os('Tail_0', 'Spine_0', 'bone_1 bone_2')],
    'Mammogivre': [
        os('Spine_0', None, 'Root Spine_0 Spine_1', (.02, .4, -.22)), os('Spine_1', 'Spine_0', 'Spine_2 Spine_3 bone_4 bone_12', (.02, .44, -.02)),
        os('Head_0', 'Spine_1', '', (0, .45, .1)), os('Head_1', 'Head_0', 'Head_0', (0, .47, .15)), os('Pointe_0', 'Head_1', 'bone_10'), os('Pointe_1', 'Head_1', 'bone_11'),
        os('Trompe_0', 'Head_1', 'Head_1'), os('Trompe_1', 'Trompe_0', 'Head_2'), os('Trompe_2', 'Trompe_1', 'bone_8'), os('Trompe_3', 'Trompe_2', 'bone_9'),
        *patte('0_Left', 'Spine_1', '0_Left_Limb_0', '0_Left_Limb_1', '0_Left_Limb_2 0_Left_Limb_3'), *patte('0_Right', 'Spine_1', 'bone_18', '0_Right_Limb_0 0_Right_Limb_1', '0_Right_Limb_2'),
        *patte('1_Left', 'Spine_0', '1_Left_Limb_0', '1_Left_Limb_1', '1_Left_Limb_2 1_Left_Limb_3'), *patte('1_Right', 'Spine_0', '1_Right_Limb_0', '1_Right_Limb_1', '1_Right_Limb_2 1_Right_Limb_3'),
        os('Tail_0', 'Spine_0', 'bone_30'), os('Tail_1', 'Tail_0', 'bone_31'), os('Tail_2', 'Tail_1', 'bone_32')],
    'Astrenard': [
        os('Spine_0', None, 'Root Spine_0 bone_2', (.1, .3, -.16)), os('Spine_1', 'Spine_0', 'Spine_1 Head_0', (-.06, .32, -.03)),
        os('Head_0', 'Spine_1', '', (-.15, .4, .05)), os('Head_1', 'Head_0', 'Head_1 bone_18', (-.18, .45, .09)), os('Pointe_0', 'Head_1', 'bone_16'), os('Pointe_1', 'Head_1', 'Head_2'),
        chaine('0_Left_Limb_', 'Spine_1', 'bone_23', 3, 'bas'), *patte('0_Right', 'Spine_1', 'bone_19 0_Right_Limb_0', '0_Right_Limb_1', '0_Right_Limb_2'),
        *patte('1_Left', 'Spine_0', '1_Left_Limb_0', '1_Left_Limb_1', '1_Left_Limb_2'), *patte('1_Right', 'Spine_0', '0_Left_Limb_0', '0_Left_Limb_1', '0_Left_Limb_2'),
        os('Tail_0', 'Spine_0', 'bone_9'), os('Tail_1', 'Tail_0', 'Tail_0'), os('Tail_2', 'Tail_1', 'bone_11'), os('Tail_3', 'Tail_2', 'bone_12')],
    'Stellagon': [
        os('Spine_0', None, 'Root Spine_0 bone_36', (.07, .32, -.15)), os('Spine_1', 'Spine_0', 'Spine_1 Spine_2 Spine_3 Spine_4 bone_9 bone_13', (-.04, .35, .04)),
        os('Head_0', 'Spine_1', 'Head_0', (-.1, .44, .15)), os('Head_1', 'Head_0', 'Head_1 Head_2 Head_3 Head_4 bone_18 bone_19 bone_20 bone_21 bone_23', (-.12, .52, .2)), os('Pointe_0', 'Head_0', 'bone_24'),
        os('Aile_Left_0', 'Spine_1', 'bone_25 bone_26 bone_30'), os('Aile_Left_1', 'Aile_Left_0', 'bone_27 bone_28 bone_29'), os('Aile_Right_0', 'Spine_1', 'bone_31 bone_32 bone_35'), os('Aile_Right_1', 'Aile_Right_0', 'bone_33 bone_34'),
        *patte('0_Left', 'Spine_1', '0_Left_Limb_0', '0_Left_Limb_1', '0_Left_Limb_2'), *patte('0_Right', 'Spine_1', '0_Right_Limb_0', '0_Right_Limb_1', '0_Right_Limb_2'),
        *patte('1_Left', 'Spine_0', '1_Left_Limb_0', '1_Left_Limb_1', '1_Left_Limb_2'), *patte('1_Right', 'Spine_0', '1_Right_Limb_0', '1_Right_Limb_1', '1_Right_Limb_2'),
        os('Tail_0', 'Spine_0', 'bone_37'), os('Tail_1', 'Tail_0', 'bone_38'), os('Tail_2', 'Tail_1', 'bone_39'), os('Tail_3', 'Tail_2', 'bone_40')],
}
doux = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
def refaire(nom, pos, faces, J, W, noms): # J, W : os et poids par sommet; retourne [(nom, parent, position)], J (n, 4), W (n, 4)
    plan = SQUELETTES[nom]; n = len(pos); P = np.zeros((n, len(noms))); w = W.astype(float); w /= np.maximum(1e-9, w.sum(1, keepdims=True))
    for k in range(4): np.add.at(P, (np.arange(n), J[:, k].astype(int)), w[:, k])
    vus = [z for e in plan for z in e[3]]; assert len(vus) == len(set(vus)), 'zone utilisée deux fois : ' + str({z for z in vus if vus.count(z) > 1}); perdus = [x for i, x in enumerate(noms) if x not in vus and P[:, i].sum() > .5]; assert not perdus, 'zones oubliées : ' + str(perdus)
    zone = lambda z: P[:, [noms.index(x) for x in z]].sum(1) if z else np.zeros(n); B, C = [], []; inv, f = souder(pos, faces)
    def frontiere(a, b): c = a * b; return None if c.sum() < 1e-3 else (pos * c[:, None]).sum(0) / c.sum()
    for e in plan:
        if e[0] == 'os':
            _, nm, par, z, p = e; a = zone(z)
            if p is None: p = frontiere(a, C[[x[0] for x in B].index(par)]); assert p is not None, nm + ' : pas de frontière avec ' + par
            B.append((nm, par, np.array(p, float))); C.append(a); continue
        _, pre, par, z, k, sens = e; a = zone(z); s = a > .15; debut = sum(x[0].startswith(pre) for x in B); ip = [x[0] for x in B].index(par)
        if sens == 'bas': y = pos[:, 1]; haut = np.percentile(y[s], 97); t = np.clip((haut - y) / haut, 0, 1)
        else: # distance le long de la surface, à partir du corps
            m = inv.max() + 1; q = np.zeros((m, 3)); q[inv] = pos; ar = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); G = csr_matrix((np.linalg.norm(q[ar[:, 0]] - q[ar[:, 1]], axis=1), (ar[:, 0], ar[:, 1])), (m, m))
            d = dijkstra(G, False, indices=np.unique(inv[(a > .05) & (a < .4)]), min_only=True)[inv]; t = np.clip(d / np.percentile(d[a > .6], 98), 0, 1); t[~s] = 0
        bords = [1.0 * j / k for j in range(k)]; cumul = [np.ones(n)] + [doux((t - b) * k / .8 + .5) for b in bords[1:]] + [np.zeros(n)]
        for j in range(k):
            anneau = s & (np.abs(t - bords[j]) < .09) if j else None; p = frontiere(a, C[ip]) if not j else pos[anneau].mean(0)
            if p is None: p = pos[s & (t < .1)].mean(0)
            B.append((pre + str(debut + j), par if not j else pre + str(debut + j - 1), p)); C.append(a * (cumul[j] - cumul[j + 1]))
    M = np.stack(C, 1); L = [[i for i, x in enumerate(B) if x[0].startswith(q)] for q in ('0_Left', '0_Right', '1_Left', '1_Right')] # un pied ne suit qu'une patte : la plus présente dans son voisinage
    m = inv.max() + 1; G = np.stack([lisser(np.bincount(inv, weights=M[:, l].sum(1), minlength=m) / np.bincount(inv, minlength=m), f, 6)[inv] for l in L], 1); q = G.argmax(1)
    for i, l in enumerate(L):
        for j, l2 in enumerate(L):
            if i != j: x = q == j; M[np.ix_(x, l2)] += M[np.ix_(x, l)]; M[np.ix_(x, l)] = 0
    bas = pos[:, 1] < .3 * min(B[l[0]][2][1] for l in L); r = bas & (G.max(1) > .5); autres = [i for i in range(len(B)) if not any(i in l for l in L)]; M[np.ix_(r, autres)] = 0 # au sol, plus rien du corps
    J2 = np.argsort(-M, 1)[:, :4]; W2 = np.take_along_axis(M, J2, 1); W2 /= np.maximum(1e-9, W2.sum(1, keepdims=True)); W8 = np.round(W2 * 255).astype(int); W8[:, 0] += 255 - W8.sum(1)
    return B, J2.astype(np.uint8), W8.astype(np.uint8)
