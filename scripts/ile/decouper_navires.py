# Les deux navires de Gemini sur fond blanc → images/navire-2.webp (réparé) et navire-3.webp (magnifique), pour la carte de l'île.
#   python3 scripts/ile/decouper_navires.py dossier_des_originaux        (navire-repare et navire-magnifique, .png ou .jpg)
import sys, os, glob, cv2, numpy as np
D = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'combat-3d', 'ile', 'images')
for nom, sortie in (('navire-repare', 'navire-2'), ('navire-magnifique', 'navire-3')):
    im = cv2.imread(glob.glob(f'{D}/{nom}.*')[0]); m = im.min(2).astype(int); blanc = ((m > 246) & (im.max(2).astype(int) - m < 8)).astype(np.uint8); u = im.shape[1] / 2048
    n, lab, st, _ = cv2.connectedComponentsWithStats(blanc, connectivity=4); bord = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0} # le blanc du papier : autour, et entre les voiles, le mât et les supports
    fond = np.isin(lab, [i for i in range(1, n) if i in bord or st[i, 4] > 600 * u * u]).astype(np.uint8)
    pale = ((m > 222) & (im.max(2).astype(int) - m < 16)).astype(np.uint8) # le blanc un peu sali qui touche au fond
    for _ in range(int(10 * u)): fond = np.maximum(fond, cv2.dilate(fond, np.ones((3, 3), np.uint8)) * pale)
    a = 1 - cv2.dilate(fond, np.ones((5, 5), np.uint8)).astype(np.float32)
    k, l2, s2, _ = cv2.connectedComponentsWithStats((a > 0).astype(np.uint8)); a[l2 != 1 + s2[1:, 4].argmax()] = 0
    ys, xs = np.where(a > 0); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; c = max(x1 - x0, y1 - y0) + 16; T = np.zeros((c, c, 4), np.float32); ox, oy = (c - (x1 - x0)) // 2, (c - (y1 - y0)) // 2
    A = a[y0:y1, x0:x1, None]; T[oy:oy + y1 - y0, ox:ox + x1 - x0] = np.dstack([im[y0:y1, x0:x1] * A, A * 255]); p = cv2.resize(T, (480, 480), interpolation=cv2.INTER_AREA)
    f = f'{O}/{sortie}.webp'; cv2.imwrite(f, np.clip(np.dstack([p[..., :3] / np.maximum(p[..., 3:] / 255, 1e-3), p[..., 3:]]), 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); print(sortie, os.path.getsize(f) // 1024, 'ko')
