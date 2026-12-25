"""Décor de la page d'accueil (0.60.0) : les deux aventures dans un seul paysage.
Assemble des plans déjà peints : le royaume (château, forêt) à gauche, l'île des dompteurs (volcan, palmiers) à droite.
Usage : python3 scripts/ile/decor_accueil.py   (depuis la racine du dépôt; demande Pillow et numpy)"""
import numpy as np
from PIL import Image, ImageOps, ImageFilter
D = 'combat-3d/decors/'; W, H = 1344, 756
lire = lambda n: np.asarray(Image.open(D + n + '.webp').convert('RGBA').resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
miroir = lambda a: a[:, ::-1].copy()
X = np.linspace(0, 1, W)[None, :]; Y = np.linspace(0, 1, H)[:, None]
pente = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
def decale(a, dx=0, dy=0, vide=0):  # déplace une image (pixels), le reste devient transparent
    r = np.zeros_like(a); x0, x1 = max(0, dx), min(W, W + dx); y0, y1 = max(0, dy), min(H, H + dy)
    r[y0:y1, x0:x1] = a[y0 - dy:y1 - dy, x0 - dx:x1 - dx]; return r
def poser(fond, dessus, masque=1):  # superpose avec transparence
    a = dessus[..., 3:4] * (masque[..., None] if isinstance(masque, np.ndarray) else masque); f = fond.copy()
    ao = a + f[..., 3:4] * (1 - a); f[..., :3] = np.where(ao > 0, (dessus[..., :3] * a + f[..., :3] * f[..., 3:4] * (1 - a)) / np.maximum(ao, 1e-6), 0); f[..., 3:4] = ao; return f
def ecrire(a, n, q): Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(D + n + '.webp', quality=q, method=6)

# --- loin : ciel de la plage, mer et volcan du quartier à droite, collines et château du village à gauche
ciel, mer, roy = lire('plage-loin'), lire('quartier-loin'), miroir(lire('village-loin'))
loin = poser(ciel, mer, np.broadcast_to(pente(Y, .30, .47), (H, W)))
roy = decale(roy, 0, 58)                                  # l'horizon des deux images à la même hauteur
loin = poser(loin, roy, pente(-X, -.575, -.42) * pente(Y, .33, .44))
loin[..., 3] = 1; g = loin[..., :3].mean(-1, keepdims=True); loin[..., :3] = g + (loin[..., :3] - g) * 1.12
ecrire(loin, 'accueil-loin', 86)

# --- moyen : les champs du village, un coin de forêt à gauche, des palmiers à droite
champs, foret, jungle = lire('village-moyen'), lire('foret-moyen'), lire('jungle-moyen')
moyen = poser(champs, foret, pente(-X, -.40, -.27) * np.ones((H, 1)))
moyen = poser(moyen, jungle, pente(X, .735, .84) * np.ones((H, 1)))
ecrire(moyen, 'accueil-moyen', 86)

# --- proche : fougères et champignons à gauche, plantes de l'île à droite
g, d = lire('foret-proche'), lire('jungle-proche')
m = pente(X, .40, .60) * np.ones((H, 1)); g[..., 3] *= 1 - m
proche = poser(g, d, m)
ecrire(proche, 'accueil-proche', 84)
