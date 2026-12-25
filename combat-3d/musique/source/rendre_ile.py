# Rend et mixe les musiques de l'île : chaque piste passe seule dans FluidSynth, puis on la place au bon niveau (mesuré, pas deviné) et dans l'espace.
#   apt install fluidsynth fluid-soundfont-gm; pip install mido numpy scipy soundfile pyloudnorm
#   python3 rendre_ile.py [camp feu …]        -> ../ile-*.ogg (et les .mid ici)
# Une boucle est écrite deux fois : on garde la 2e, qui contient au début la fin de la réverbération, donc aucune couture.
import sys, os, subprocess, tempfile, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt
from concurrent.futures import ThreadPoolExecutor
from composer_ile import MORCEAUX, FANFARES, TPB
import mido
ICI = os.path.dirname(os.path.abspath(__file__)); SR = 44100; BANQUE = '/usr/share/sounds/sf2/FluidR3_GM.sf2'; mesure = pyln.Meter(SR)
NIVEAU = {'chant': -18.5, 'contre': -26, 'accomp': -26, 'nappe': -29, 'basse': -26.5, 'perc': -31.5, 'tambour': -26} # LUFS de chaque rôle avant le mixage
def rendre(M, p, fois):
    with tempfile.TemporaryDirectory() as d: # une piste seule
        M.midi([p], fois).save(d + '/p.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.5', '-r', str(SR), '-O', 'float', '-T', 'wav', '-F', d + '/p.wav', BANQUE, d + '/p.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); return sf.read(d + '/p.wav', always_2d=True)[0]
def niveau(x): # niveau des passages où la piste joue
    b = int(.4 * SR); r = [mesure.integrated_loudness(x)]; return r[0] if np.isfinite(r[0]) else -70
CHANT = {'ile-feu': 1, 'ile-eau': 1.2, 'ile-etoile': 2.2, 'ile-glace': .6} # mélodies un peu plus en avant là où l'accompagnement est chargé
def placer(x, p, M):
    g = 10 ** ((NIVEAU[p.role] + (CHANT.get(M.nom, 0) if p.role == 'chant' else 0) - niveau(x)) / 20); x = x * g
    if p.role == 'nappe': x = sosfilt(butter(2, 160, 'high', fs=SR, output='sos'), x, axis=0)
    if p.role in ('accomp', 'contre', 'chant'): x = sosfilt(butter(1, 90, 'high', fs=SR, output='sos'), x, axis=0)
    a = (p.pan + 1) * np.pi / 4; return x * np.array([np.cos(a), np.sin(a)]) * np.sqrt(2)
def limiter(x, plafond=.84): # limiteur doux : baisse le gain autour des pointes (fenêtre de 6 ms), sans écrêter
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    c = np.abs(x).max(1); n = int(.006 * SR); e = maximum_filter1d(c, 2 * n + 1, mode='wrap'); g = np.minimum(1, plafond / np.maximum(e, 1e-9)); return x * uniform_filter1d(g, n, mode='wrap')[:, None]
def mixer(M, pistes, boucle, cible):
    fois = 2 if boucle else 1; D = M.n * M.temps / 2 * mido.bpm2tempo(M.bpm) / 1e6; n = round(D * SR); k = n if boucle else n + int(1.6 * SR); s = np.zeros((k, 2))
    with ThreadPoolExecutor(2) as ex: l = list(ex.map(lambda p: rendre(M, p, fois), pistes))
    for p, x in zip(pistes, l):
        x = x[n:2 * n] if boucle else x[:k]
        x = np.pad(x, ((0, max(0, k - len(x))), (0, 0))); s += placer(x, p, M)
    if not boucle: s[-int(.8 * SR):] *= np.linspace(1, 0, int(.8 * SR))[:, None] ** 2
    if cible is not None: s *= 10 ** ((cible - mesure.integrated_loudness(s)) / 20)
    return s
def ecrire(x, nom, q): 
    sf.write('/tmp/%s.wav' % nom, x, SR, subtype='FLOAT'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/%s.wav' % nom, '-c:a', 'libvorbis', '-q:a', str(q), os.path.join(ICI, '..', nom + '.ogg')], check=True)
if __name__ == '__main__':
    noms = sys.argv[1:] or [*MORCEAUX, *FANFARES]
    for nom in noms:
        M = (MORCEAUX.get(nom) or FANFARES[nom])(); M.midi(fois=1).save(os.path.join(ICI, M.nom + '.mid'))
        if nom in FANFARES: x = limiter(mixer(M, M.p, False, -15)); ecrire(x, M.nom, 2); print(M.nom, round(len(x) / SR, 2), 's'); continue
        base, renc = [p for p in M.p if not p.rencontre], [p for p in M.p if p.rencontre]; b = mixer(M, base, True, -17.5); ecrire(limiter(b), M.nom, 2); t = ''
        if renc: r = mixer(M, renc, True, -20.5); ecrire(limiter(r), M.nom + '-r', 1); t = '| avec la couche rencontre : %.1f LUFS, pointe %.2f' % (mesure.integrated_loudness(b + r), np.abs(b + r).max())
        print(M.nom, round(len(b) / SR, 2), 's | base %.1f LUFS, pointe %.2f' % (mesure.integrated_loudness(b), np.abs(b).max()), t, flush=True)
