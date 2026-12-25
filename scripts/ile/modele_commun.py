# Outils communs aux modèles des créatures : écrire un glTF JSON léger (une texture WebP, pas de cartes PBR) et calculer « _onde »,
# un nombre de 0 à 1 par sommet qui dit combien il ondule dans le jeu (les pointes des flammes : 1; le visage, les pattes, la roche : 0).
import json, base64, io, numpy as np
from PIL import Image

def lisser(v, faces, tours):
    n = len(v); a = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]); a = np.concatenate([a, a[:, ::-1]])
    nb = np.maximum(1, np.bincount(a[:, 0], minlength=n))
    for _ in range(tours): v = .5 * v + .5 * np.bincount(a[:, 0], weights=v[a[:, 1]], minlength=n) / nb
    return v

def souder(pos, faces): # les sommets doublés aux coutures de la texture : même numéro
    h = np.ptp(pos, axis=0).max(); cle = np.round(pos / h * 4000).astype(np.int64)
    _, inv = np.unique(cle, axis=0, return_inverse=True); inv = inv.ravel(); return inv, inv[faces]

def onde_feu(pos, uv, faces, image): # le rouge des pointes, pondéré par la hauteur
    im = np.asarray(image.convert('RGB').resize((512, 512), Image.BILINEAR)).astype(float) / 255
    u, v = np.clip((uv % 1.0000001) * 511, 0, 511).astype(int).T; c = im[v, u]; r, g = c[:, 0], c[:, 1]
    pas = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    w = pas((r - g) / np.maximum(r, .01), .32, .62) * pas(r, .5, .7)
    y = (pos[:, 1] - pos[:, 1].min()) / max(1e-6, np.ptp(pos[:, 1])); w = w * pas(y, .22, .5)
    inv, f = souder(pos, faces); n = inv.max() + 1; m = np.bincount(inv, weights=w, minlength=n) / np.maximum(1, np.bincount(inv, minlength=n))
    m = lisser(m, f, 10); m = np.clip(m / max(1e-6, np.percentile(m, 99)), 0, 1); return m[inv].astype(np.float32)

def sauf_or(pos, uv, faces, image): # 0 sur l'or (cornes, étoiles), 1 ailleurs
    im = np.asarray(image.convert('RGB').resize((512, 512), Image.BILINEAR)).astype(float) / 255; u, v = np.clip((uv % 1.0000001) * 511, 0, 511).astype(int).T; c = im[v, u]; o = ((c[:, 1] - c[:, 2]) > .12).astype(float)
    inv, f = souder(pos, faces); n = inv.max() + 1; m = lisser(np.bincount(inv, weights=o, minlength=n) / np.maximum(1, np.bincount(inv, minlength=n)), f, 6); return np.clip(1 - 2 * m, 0, 1)[inv].astype(np.float32)

def onde_haut(pos): # eau, plante… : seulement la vague, les feuilles ou les mèches du dessus de la tête
    y = (pos[:, 1] - pos[:, 1].min()) / max(1e-6, np.ptp(pos[:, 1])); t = np.clip((y - .74) / .26, 0, 1); return (t * t * (3 - 2 * t)).astype(np.float32)

def normales(pos, faces):
    n = np.zeros_like(pos); a, b, c = pos[faces[:, 0]], pos[faces[:, 1]], pos[faces[:, 2]]; k = np.cross(b - a, c - a)
    for i in range(3): np.add.at(n, faces[:, i], k)
    lg = np.linalg.norm(n, axis=1); vide = lg < 1e-3 * max(1e-12, np.median(lg)) # normale nulle (bord d'un relief) : vers l'extérieur, sinon l'image devient noire
    n[vide] = pos[vide] - pos.mean(0); n[vide, 2] = 0; return n / np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True))

def webp(image, taille, qualite=86):
    o = io.BytesIO(); image = image.convert('RGB')
    if max(image.size) > taille: image = image.resize((taille, taille), Image.LANCZOS)
    image.save(o, 'WEBP', quality=qualite, method=6); return o.getvalue()

class Tampon: # construit le tampon binaire et les accesseurs d'un glTF
    def __init__(self): self.b = bytearray(); self.vues = []; self.acc = []
    def vue(self, brut, cible=None):
        while len(self.b) % 4: self.b.append(0)
        v = {'buffer': 0, 'byteOffset': len(self.b), 'byteLength': len(brut)}
        if cible: v['target'] = cible
        self.b += brut; self.vues.append(v); return len(self.vues) - 1
    def accesseur(self, a, type_, cible=None, normalise=False, bornes=False):
        a = np.ascontiguousarray(a); ct = {'float32': 5126, 'uint16': 5123, 'uint32': 5125, 'uint8': 5121, 'int8': 5120, 'int16': 5122}[a.dtype.name]
        d = {'bufferView': self.vue(a.tobytes(), cible), 'componentType': ct, 'count': len(a), 'type': type_}
        if normalise: d['normalized'] = True
        if bornes: x = a.reshape(len(a), -1); d['min'] = [float(k) for k in x.min(0)]; d['max'] = [float(k) for k in x.max(0)]
        self.acc.append(d); return len(self.acc) - 1

def ecrire(g, T, sortie):
    g['bufferViews'] = T.vues; g['accessors'] = T.acc
    g['buffers'] = [{'byteLength': len(T.b), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(bytes(T.b)).decode()}]
    s = json.dumps(g, separators=(',', ':')); open(sortie, 'w').write(s); print(sortie, len(s) // 1024, 'Ko')
