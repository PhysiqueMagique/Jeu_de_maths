# Les 5 habitats du quartier des créatures : 3 états par planche (extérieurs, fond magenta retiré) et 15 intérieurs (16:9).
#   python3 scripts/ile/decouper_habitats.py dossier_des_originaux   (exterieur-<nom>.jpeg, interieur-<nom>-1-ruine|2-repare|3-magnifique.jpeg)
import sys, os, importlib.util
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sp = importlib.util.spec_from_file_location('dv', os.path.join(R, 'decouper-village.py')); dv = importlib.util.module_from_spec(sp); sp.loader.exec_module(dv)
D = os.path.abspath(sys.argv[1]) + '/'; NOMS = dict(nid='nid-de-braise', lagon='lagon', arbre='arbre-cabane', igloo='igloo-de-cristal', pavillon='pavillon-des-etoiles')
for id, n in NOMS.items():
    dv.pieces(*dv.cle(D + 'exterieur-' + n + '.jpeg'), 3, [id + '-' + str(i) for i in (1, 2, 3)], .66)
    for i, e in enumerate(('1-ruine', '2-repare', '3-magnifique'), 1): Image.open(D + 'interieur-' + n + '-' + e + '.jpeg').convert('RGB').resize((1920, 1080), Image.LANCZOS).save(os.path.join(R, '../combat-3d/village/interieurs', id + '-' + str(i) + '.webp'), quality=82, method=6)
