# Un personnage Tripo à deux jambes (GLB, squelette Mixamo, sans animation) → le fichier léger du jeu.
#   python3 tripo_vers_jeu.py Grognak.glb ../../Grognak.json idle=src.glb#idle marteau=src.glb#chop[1.0-3.2]~.5 …   (--texture 1024)
# Chaque clip est reciblé par recibler.py. [début-fin] : on garde ce bout, en secondes; ~x : le dos, le cou et les jambes sont ramenés vers la pose de repos (0 : rien, 1 : immobile).
# Les os des doigts ne sont pas gardés : le jeu leur donne une pose fixe (preparerTripo). Texture en WebP.
import sys, os, re, io, json, base64, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'heroine'))
import recibler as R
from PIL import Image
args = sys.argv[1:]; TEX = 1024; FPS = 30
if '--texture' in args: i = args.index('--texture'); TEX = int(args[i + 1]); del args[i:i + 2]
entree, sortie = args[:2]; j, b = R.lire_glb(entree); noms = [n.get('name', '') for n in j['nodes']]
DOUX = re.compile(r'(Hips|Spine\d?|Neck|Head|(Left|Right)(UpLeg|Leg|Foot|ToeBase))$')
def slerp(a, c, t):
    d = float(a @ c); c, d = (-c, -d) if d < 0 else (c, d)
    if d > .9995: q = a + t * (c - a); return q / np.linalg.norm(q)
    o = np.arccos(d); return (np.sin((1 - t) * o) * a + np.sin(t * o) * c) / np.sin(o)
clips, repos = [], None
_print = print
for a in args[2:]:
    nom, s = a.split('=', 1); doux = 0; bout = None
    if '~' in s: s, d = s.rsplit('~', 1); doux = float(d)
    m = re.search(r'\[([\d.]+)-([\d.]+)\]$', s)
    if m: bout = (float(m[1]), float(m[2])); s = s[:m.start()]
    R.print = lambda *x: None; c = R.recibler(s, j, nom, debut=bout[0] if bout else 0, fin=bout[1] if bout else None, fps=FPS)
    c['rot'] = {k: v for k, v in c['rot'].items() if not re.search(r'Hand(Thumb|Index|Middle|Ring|Pinky)', noms[k])}
    if repos is None: repos = {k: v[0].copy() for k, v in c['rot'].items()}; h0 = c['hips'][1][0].copy()
    if doux:
        for k, v in c['rot'].items():
            if DOUX.search(noms[k]): c['rot'][k] = np.array([slerp(q, repos[k], doux) for q in v])
        k, p = c['hips']; c['hips'] = (k, p + (h0 - p) * doux)
    clips.append(c); _print(f"{nom:12s} {c['temps'][-1]:.2f} s")
R.ajouter_clips(j, b, clips)
# texture en WebP, puis on ne garde que les données utilisées
im = j['images'][0]; v = j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); I = Image.open(io.BytesIO(bytes(b[o:o + v['byteLength']]))).convert('RGB').resize((TEX, TEX), Image.LANCZOS)
f = io.BytesIO(); I.save(f, 'WEBP', quality=90, method=6); neuf = bytearray(); vues = []
utiles = {a['bufferView'] for a in j['accessors']}; corr = {}
for i, v in enumerate(j['bufferViews']):
    if i == im['bufferView']: d = f.getvalue()
    elif i in utiles: o = v.get('byteOffset', 0); d = bytes(b[o:o + v['byteLength']])
    else: continue
    while len(neuf) % 4: neuf.append(0)
    corr[i] = len(vues); vues.append({**{k: x for k, x in v.items() if k in ('byteStride', 'target')}, 'buffer': 0, 'byteOffset': len(neuf), 'byteLength': len(d)}); neuf += d
for a in j['accessors']: a['bufferView'] = corr[a['bufferView']]
j['images'] = [{'mimeType': 'image/webp', 'bufferView': corr[im['bufferView']]}]; j['bufferViews'] = vues; j.pop('extensionsUsed', None); j['asset'] = {'version': '2.0', 'generator': 'Tripo'}
j['buffers'] = [{'byteLength': len(neuf), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(bytes(neuf)).decode()}]
t = json.dumps(j, separators=(',', ':')); open(sortie, 'w').write(t); _print(sortie, len(t) // 1024, 'Ko, texture', len(f.getvalue()) // 1024, 'Ko')
