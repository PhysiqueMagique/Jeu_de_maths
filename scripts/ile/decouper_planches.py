# Planches de Gemini sur fond uni (magenta ou vert pur) → images détourées du jeu.
#   python3 scripts/ile/decouper_planches.py dossier_des_originaux
# Découpe ce qu'il y trouve : quartier-loin, -moyen et -proche, coeur-loin, -moyen et -proche, emblemes, jouets, ressources, talents, objets, medaillons, album (.png ou .jpeg), en 16:9, à n'importe quelle taille.
import sys, os, glob, cv2, numpy as np
D = sys.argv[1]; C = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'combat-3d'); DEC, OBJ = C + '/decors/', C + '/ile/images/'
def lire(nom): return cv2.imread(sorted(glob.glob(f'{D}/{nom}.*'))[0]).astype(np.float32)
def cle(im, vert=False, seuil=0): # seuil : part du fond à partir de laquelle un pixel, même loin du contour, est un mélange (0 : jamais)
    b, g, r = im[..., 0], im[..., 1], im[..., 2]; fond = np.array([0, 255, 0] if vert else [255, 0, 255], np.float32)
    k = np.clip((g - np.maximum(r, b) if vert else np.minimum(r, b) - g) / 250, 0, 1); u = im.shape[1] / 1344 # k : part du fond dans le pixel
    loin = cv2.distanceTransform((k < .8).astype(np.uint8), cv2.DIST_L2, 5); pres = loin < 4 * u # seul le contour est mélangé au fond : l'intérieur garde ses couleurs
    if seuil: coin = cv2.dilate((k > seuil).astype(np.uint8), np.ones((5, 5))) > 0; pres |= coin; loin = np.where(coin, 0, loin) # fond pris entre deux brins d'herbe, ou vu à travers la brume
    a = np.where(k > .8, 0, np.where(pres, 1 - np.clip((k - .04) / .8, 0, 1), 1)); A = a[..., None]
    F = np.clip(np.where(A > .03, (im - (1 - A) * fond) / np.maximum(A, .03), 0), 0, 255); large = loin < 7 * u
    if vert: F[..., 1] = np.where(large, np.minimum(F[..., 1], np.maximum(F[..., 0], F[..., 2]) * 1.06), F[..., 1])
    else: ex = np.clip(np.minimum(F[..., 0], F[..., 2]) - F[..., 1], 0, None) * large; F[..., 0] -= ex; F[..., 2] -= ex
    if vert and seuil: h, m = F.max(2), F.min(2); F[..., 1] = np.where((h - m < 60) & (F[..., 1] >= h - 1), (F[..., 0] + F[..., 2]) / 2, F[..., 1]) # brume verdie par le fond
    sale = (loin < 3 * u) & (a > 0); _, z = cv2.distanceTransformWithLabels(((a == 0) | sale).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL) # contour : teinte du voisin propre le plus proche, clarté gardée
    L = cv2.cvtColor((F / 255).astype(np.float32), cv2.COLOR_BGR2Lab); t = np.zeros((z.max() + 1, 2), np.float32); propre = (a > 0) & ~sale; t[z[propre]] = L[propre][:, 1:]; L[..., 1:] = np.where(sale[..., None], t[z], L[..., 1:])
    return np.clip(cv2.cvtColor(L, cv2.COLOR_Lab2BGR) * 255, 0, 255), a.astype(np.float32)
def ecrire(chemin, F, a, taille, q=86):
    al = a[..., None]; p = cv2.resize(np.dstack([F * al, al * 255]), taille, interpolation=cv2.INTER_AREA); al = np.maximum(p[..., 3:] / 255, 1e-3)
    cv2.imwrite(chemin, np.clip(np.dstack([p[..., :3] / al, p[..., 3:]]), 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); print(os.path.relpath(chemin, C), taille, os.path.getsize(chemin) // 1024, 'ko')
def planche(nom, noms, cote, vert=False, seuil=0): # 2 rangées de 5, chaque objet centré dans un carré
    F, a = cle(lire(nom), vert, seuil); H, W = a.shape; n, lab, st, ce = cv2.connectedComponentsWithStats((a > .3).astype(np.uint8), connectivity=8)
    for j, x in enumerate(noms):
        cx, cy = (j % 5 + .5) * W / 5, (j // 5 + .5) * H / 2; mien = [i for i in range(1, n) if abs(ce[i][0] - cx) < W / 10 and abs(ce[i][1] - cy) < H / 4 and st[i, 4] > 20]
        x0, y0 = min(st[i, 0] for i in mien), min(st[i, 1] for i in mien); x1, y1 = max(st[i, 0] + st[i, 2] for i in mien), max(st[i, 1] + st[i, 3] for i in mien)
        c = int(max(x1 - x0, y1 - y0) * 1.04) + 4; m = cv2.dilate(np.isin(lab, mien).astype(np.uint8), np.ones((5, 5))); S = np.zeros((c, c, 3), np.float32); s = np.zeros((c, c), np.float32); ox, oy = (c - (x1 - x0)) // 2, (c - (y1 - y0)) // 2
        S[oy:oy + y1 - y0, ox:ox + x1 - x0] = F[y0:y1, x0:x1]; s[oy:oy + y1 - y0, ox:ox + x1 - x0] = (a * m)[y0:y1, x0:x1]; ecrire(OBJ + x + '.webp', S, s, (cote, cote))
def pleine(nom, chemin, l): im = lire(nom); cv2.imwrite(chemin, cv2.resize(im, (l, round(l * 9 / 16)), interpolation=cv2.INTER_AREA if im.shape[1] > l else cv2.INTER_CUBIC), [cv2.IMWRITE_WEBP_QUALITY, 86]); print(os.path.relpath(chemin, C), os.path.getsize(chemin) // 1024, 'ko')
def la(nom): return bool(glob.glob(f'{D}/{nom}.*')) # on ne découpe que les originaux présents dans le dossier
FAM = ('feu', 'eau', 'plante', 'glace', 'etoile')
for n, t in (('quartier-loin', DEC), ('coeur-loin', DEC), ('album', OBJ)):
    if la(n): pleine(n, t + n + '.webp', 1344)
for n, v, s in (('quartier-moyen', 0, .16), ('quartier-proche', 0, .16), ('coeur-moyen', 1, .05), ('coeur-proche', 1, .05)):
    if la(n): F, a = cle(lire(n), v, s); ecrire(DEC + n + '.webp', F, a, (1344, 756))
for nom, noms, o in (
    ('emblemes', ['embleme-' + x for x in FAM] + ['amitie-' + x for x in ('pierre', 'bronze', 'argent', 'or', 'cristal')], dict(vert=True)),
    ('jouets', ['friandise-' + x for x in FAM] + ['jouet-' + x for x in ('ballon', 'coussin', 'bol', 'brosse', 'cheval')], dict(seuil=.16)),
    ('ressources', ['perle'] + ['essence-' + x for x in FAM] + ['equipement-' + x for x in ('lunettes', 'foulard', 'sacoche', 'bottes')], dict(seuil=.35)),
    ('talents', ['talent-' + x for x in ('courage', 'bouclier', 'releve', 'elan', 'efficace', 'serie', 'perles', 'essences', 'scintillante')] + ['badge-dompteur'], dict(vert=True)),
    ('objets', ['objet-' + x for x in ('braise', 'graine', 'cloche', 'luge', 'drapeau', 'etoile', 'etoile-endormie', 'coffre-ferme', 'coffre-ouvert', 'feu-de-camp')], {}),
    ('medaillons', ['etape-' + x for x in ('rencontre', 'enigme', 'camp', 'coffre', 'gardien')] + ['embleme-' + x for x in ('vapeur', 'maree', 'comete', 'perceneige', 'eveil')], dict(vert=True)),
):
    if la(nom): planche(nom, noms, 224, **o)
