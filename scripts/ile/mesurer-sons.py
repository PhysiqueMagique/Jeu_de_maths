# Mesure les sons de l'île (ile/sons.js) hors ligne, dans Chromium : niveau, durée, brillance. Sert à régler NIVEAU_VOIX pour que toutes les voix s'entendent aussi bien.
#   un serveur à la racine du dépôt (python3 -m http.server 8765), puis : python3 scripts/ile/mesurer-sons.py [http://localhost:8765/combat-3d/] [--wav dossier]
import sys, base64, os, numpy as np
from playwright.sync_api import sync_playwright
A = [a for a in sys.argv[1:] if a.startswith('http')]; URL = A[0] if A else 'http://localhost:8765/combat-3d/'; WAV = sys.argv[sys.argv.index('--wav') + 1] if '--wav' in sys.argv else None
JS = '''async ([nom, args, url]) => { const m = await import(url + 'ile/sons.js?' + Date.now()), c = new OfflineAudioContext(2, 44100 * 4, 44100), comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4; comp.connect(c.destination); const bus = c.createGain(); bus.gain.value = .9; bus.connect(comp);
  const L = 44100 * 2.2, imp = c.createBuffer(2, L, 44100); for (let k = 0; k < 2; k++) { const x = imp.getChannelData(k); for (let i = 0; i < L; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3); } const r = c.createConvolver(); r.buffer = imp; const rg = c.createGain(); rg.gain.value = .4; r.connect(rg); rg.connect(bus);
  m.sonsIle(c, bus, r)[nom](.02, ...args); const b = await c.startRendering(), f = new Float32Array(b.length * 2); for (let i = 0; i < b.length; i++) { f[2 * i] = b.getChannelData(0)[i]; f[2 * i + 1] = b.getChannelData(1)[i]; } const u = new Uint8Array(f.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }'''
def oreille(x): # l'oreille (et un portable) entend mal les graves : pondération A
    X = np.fft.rfft(x); f = np.maximum(np.fft.rfftfreq(len(x), 1 / 44100), 1); w = 12194 ** 2 * f ** 4 / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2)) * 1.2589; return np.fft.irfft(X * w, len(x))
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.on('pageerror', lambda e: print('erreur', e)); g.goto(URL + 'CREDITS.md')
    def rendre(nom, args): return np.frombuffer(base64.b64decode(g.evaluate(JS, [nom, args, URL])), np.float32).reshape(-1, 2)
    def force(x): y = oreille(x.mean(1)); n = int(.08 * 44100); return 20 * np.log10(np.sqrt(np.convolve(y ** 2, np.ones(n) / n, 'same')).max() + 1e-9)
    ids = g.evaluate("async u => Object.keys((await import(u + 'ile/sons.js')).VOIX)", URL); table = {}
    for i in ids: v = [force(rendre('cri', [i, h, {}])) for h in ('salut', 'salut', 'joie', 'joie')]; table[i] = float(np.mean(v)); print(f'{i:14} {table[i]:6.1f} dB  (écart {max(v) - min(v):.1f})')
    print('correction à ajouter pour -21 dB :', {i: round(-21 - v, 1) for i, v in table.items()})
    fx = [(k, [f, True], k + '-' + f) for k in ('lance', 'touche') for f in ('feu', 'eau', 'plante', 'glace', 'etoile')] + [(k, a, k) for k, a in (('brumeArrive', []), ('brumeSouffle', []), ('brumeElan', []), ('brumeRafale', []), ('brumeTouche', [True]), ('brumeRecule', [1]), ('brumeLibre', []), ('brumeRepos', []), ('protege', []), ('efficace', []), ('courage', []), ('miam', []), ('pas', [True]), ('pulsation', [2]), ('cristal', ['glace']))] + [('pas', [False, True], 'pas-petit')]
    for nom, a, cle in fx: x = rendre(nom, a); m = np.abs(x).max(1); fin = np.where(m > .01)[0]; print(f'{cle:14} {force(x):6.1f} dB  pointe {m.max():.2f}  durée {(fin[-1] if len(fin) else 0) / 44100:.2f} s')
    if WAV:
        import soundfile as sf; os.makedirs(WAV, exist_ok=True)
        for i in ids:
            for h in ('salut', 'triste', 'joie'): sf.write(f'{WAV}/{i}-{h}.wav', rendre('cri', [i, h, {}]), 44100)
    b.close()
