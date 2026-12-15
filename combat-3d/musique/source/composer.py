# Compose les musiques du jeu en MIDI (rendu ensuite avec FluidSynth + FluidR3_GM, licence MIT)
import mido, sys
TPB = 480
E = TPB // 2          # croche
N = {'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'Gb':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11}
def p(s):  # 'D5' -> 74
    nom, octv = s[:-1], int(s[-1]); return 12 * (octv + 1) + N[nom]

class Piste:
    def __init__(s, canal, prog=None): s.c, s.prog, s.ev = canal, prog, []
    def note(s, t, hauteur, duree, vel):
        s.ev.append((t, 'on', hauteur, vel)); s.ev.append((t + max(1, duree), 'off', hauteur, 0))
    def cc(s, t, num, val): s.ev.append((t, 'cc', num, val))
    def track(s, nom):
        tr = mido.MidiTrack(); tr.append(mido.MetaMessage('track_name', name=nom, time=0))
        if s.prog is not None: tr.append(mido.Message('program_change', channel=s.c, program=s.prog, time=0))
        ordre = {'off': 0, 'cc': 1, 'on': 2}
        dern = 0
        for t, k, a, b in sorted(s.ev, key=lambda e: (e[0], ordre[e[1]])):
            dt = t - dern; dern = t
            if k == 'on': tr.append(mido.Message('note_on', channel=s.c, note=a, velocity=b, time=dt))
            elif k == 'off': tr.append(mido.Message('note_off', channel=s.c, note=a, velocity=0, time=dt))
            else: tr.append(mido.Message('control_change', channel=s.c, control=a, value=b, time=dt))
        return tr

def melodie(piste, debut, notes, vel, transpo=0, legato=.95):
    t = debut
    for n, d in notes:
        if n != 'R': piste.note(t, p(n) + transpo, int(d * E * legato), vel)
        t += d * E
    return t

def accord(nom):  # notes de l'accord (classes de hauteur), fondamentale d'abord
    q = {'m': [0, 3, 7], '': [0, 4, 7], '7': [0, 4, 7, 10], 'sus': [0, 5, 7]}
    racine = nom.rstrip('m7sus') if not nom.endswith('sus') else nom[:-3]
    if nom.endswith('sus'): typ = 'sus'
    elif nom.endswith('7'): typ = '7'; racine = nom[:-1]
    elif nom.endswith('m'): typ = 'm'; racine = nom[:-1]
    else: typ = ''
    return N[racine], q[typ]

def voix(nom, bas, haut):  # renverse l'accord entre bas et haut
    r, iv = accord(nom); out = []
    for o in range(2, 8):
        for i in iv:
            h = 12 * o + r + i
            if bas <= h <= haut: out.append(h)
    return out

def ecrire(pistes, tempo, nom):
    mid = mido.MidiFile(ticks_per_beat=TPB)
    t0 = mido.MidiTrack(); t0.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(tempo), time=0)); mid.tracks.append(t0)
    for i, ps in enumerate(pistes): mid.tracks.append(ps.track('p%d' % i))
    mid.save(nom)

BAR = 8 * E

# ======================= COMBAT : ré mineur, 140 bpm, 32 mesures =======================
def combat():
    prog = ['Dm','Dm','Bb','C','Dm','Dm','Gm','A', 'Bb','F','C','Dm','Bb','C','A','A'] * 2
    melA = [[('A4',2),('D5',2),('F5',3),('E5',1)], [('D5',4),('A4',4)], [('Bb4',2),('D5',2),('F5',2),('Bb5',2)], [('G5',3),('F5',1),('E5',2),('C5',2)],
            [('A4',2),('D5',2),('F5',3),('G5',1)], [('A5',6),('G5',1),('F5',1)], [('G5',2),('F5',2),('D5',2),('Bb4',2)], [('C#5',3),('D5',1),('E5',4)]]
    melB = [[('F5',4),('D5',2),('F5',2)], [('A5',4),('F5',4)], [('G5',3),('E5',1),('C5',2),('E5',2)], [('F5',3),('E5',1),('D5',4)],
            [('D5',2),('F5',2),('Bb5',3),('A5',1)], [('G5',2),('E5',2),('C6',4)], [('A5',3),('G5',1),('F5',2),('E5',2)], [('E5',4),('C#5',2),('A4',2)]]
    cor, trp, flute = Piste(0, 60), Piste(1, 56), Piste(2, 73)
    cordes, celli, basse = Piste(3, 48), Piste(4, 42), Piste(5, 43)
    timb, pizz, bat = Piste(6, 47), Piste(7, 45), Piste(9)
    for pp in (cor, trp, flute, cordes, celli, basse, timb, pizz): pp.cc(0, 91, 50); pp.cc(0, 7, 100)
    cordes.cc(0, 7, 90); flute.cc(0, 7, 80); trp.cc(0, 7, 95); pizz.cc(0, 10, 40); cordes.cc(0, 10, 70); cor.cc(0, 10, 54)
    for b, ch in enumerate(prog):
        t = b * BAR; passe2 = b >= 16
        r, iv = accord(ch)
        # nappe de cordes
        for h in voix(ch, 55, 72)[:4]: cordes.note(t, h, BAR - 20, 62 if not passe2 else 72)
        # ostinato des violoncelles (croches détachées)
        rac = 36 + r if 36 + r >= 38 else 48 + r
        motif = [0, 0, 12, 0, 0, 0, 7, 0] if b % 2 == 0 else [0, 0, 12, 0, 7, 0, 12, 7]
        for k, dv in enumerate(motif): celli.note(t + k * E, rac + dv, int(E * .55), 92 if k % 2 == 0 else 78)
        basse.note(t, rac - 12 if rac - 12 >= 28 else rac, BAR // 2 - 30, 80); basse.note(t + BAR // 2, rac - 12 if rac - 12 >= 28 else rac, BAR // 2 - 30, 74)
        # pizzicati en arpège, 2e passage
        if passe2:
            arp = voix(ch, 62, 81)
            for k in range(8): pizz.note(t + k * E, arp[k % len(arp)], E, 70)
        # timbales
        timb.note(t, 36 + r if 36 + r >= 40 else 48 + r, E * 2, 96)
        if b % 8 == 7:
            for k in range(8): timb.note(t + BAR // 2 + k * E // 2, 36 + r if 36 + r >= 40 else 48 + r, E // 2, 60 + k * 6)
        # batterie
        for k in (0, 4): bat.note(t + k * E, 36, E, 100)
        if b % 2 == 1: bat.note(t + 7 * E, 36, E, 80)
        for k in (2, 6): bat.note(t + k * E, 38, E, 70 if not passe2 else 92)
        if passe2:
            for k in range(8): bat.note(t + k * E, 42, E // 2, 50 + (14 if k % 2 == 0 else 0))
        if b % 8 == 0: bat.note(t, 49, BAR, 90 if b else 70)
        if b % 8 == 7:
            for k, tom in enumerate([50, 50, 48, 48, 45, 45, 43, 43]): bat.note(t + BAR // 2 + k * E // 2, tom, E // 2, 70 + k * 5)
    # mélodies
    for b in range(32):
        t = b * BAR; frag = (melA if (b % 16) < 8 else melB)[b % 8]
        if b < 16:
            melodie(cor, t, frag, 92); melodie(flute, t, frag, 58, 12)
        else:
            melodie(trp, t, frag, 96); melodie(cor, t, frag, 84, -12); melodie(flute, t, frag, 64, 12)
    return [cor, trp, flute, cordes, celli, basse, timb, pizz, bat], 140, 32

# ======================= BOSS : do mineur, 152 bpm, 24 mesures =======================
def boss():
    prog = ['Cm','Cm','Ab','Bb','Cm','Cm','Db','G7'] * 2 + ['Fm','Cm','Ab','G7','Fm','Db','G7','G7']
    melA = [[('C4',3),('D4',1),('Eb4',2),('G4',2)], [('F4',2),('Eb4',2),('D4',2),('C4',2)], [('Eb4',3),('F4',1),('Ab4',4)], [('G4',3),('F4',1),('D4',4)],
            [('C4',3),('D4',1),('Eb4',2),('G4',2)], [('C5',4),('Bb4',2),('G4',2)], [('Ab4',3),('F4',1),('Db4',4)], [('B3',2),('D4',2),('F4',2),('G4',2)]]
    melC = [[('Ab4',4),('G4',2),('F4',2)], [('G4',4),('Eb4',4)], [('C5',4),('Bb4',2),('Ab4',2)], [('G4',4),('D4',4)],
            [('Ab4',2),('C5',2),('F5',4)], [('F5',3),('Eb5',1),('Db5',4)], [('D5',4),('B4',4)], [('G4',8)]]
    trb, cor, choeur = Piste(0, 57), Piste(1, 60), Piste(2, 52)
    cordes, bas16, tuba = Piste(3, 48), Piste(4, 48), Piste(5, 58)
    timb, cloche, taiko, bat = Piste(6, 47), Piste(7, 14), Piste(8, 116), Piste(9)
    for pp in (trb, cor, choeur, cordes, bas16, tuba, timb, cloche, taiko): pp.cc(0, 91, 55); pp.cc(0, 7, 100)
    choeur.cc(0, 7, 85); cloche.cc(0, 7, 70); taiko.cc(0, 7, 105); cordes.cc(0, 10, 76); cor.cc(0, 10, 50)
    for b, ch in enumerate(prog):
        t = b * BAR; fin = b >= 16
        r, iv = accord(ch)
        # 16es des cordes graves
        rac = 36 + r if 36 + r >= 36 else 48 + r
        if rac > 43: rac -= 12
        for k in range(16):
            dv = 12 if k in (3, 7, 11) else (7 if k in (14,) else 0)
            bas16.note(t + k * E // 2, rac + dv, int(E // 2 * .6), 96 if k % 4 == 0 else 74)
        tuba.note(t, rac, BAR - 40, 86)
        # choeur et cordes tenues
        for h in voix(ch, 55, 70)[:4]: choeur.note(t, h, BAR - 20, 70 if b >= 8 else 56)
        if b >= 8:
            for h in voix(ch, 67, 84)[:3]:  # trémolo
                for k in range(16): cordes.note(t + k * E // 2, h, E // 2 - 10, 54 + (8 if k % 4 == 0 else 0))
        # cloche tous les 2 mesures
        if b % 2 == 0: cloche.note(t, 60 + r if 60 + r <= 67 else 48 + r, BAR * 2, 72)
        # timbales et taiko
        timb.note(t, 36 + r if 36 + r >= 40 else 48 + r, E * 2, 100)
        for k in (0, 3, 6): taiko.note(t + k * E, 50 if k else 45, E, 100 if k == 0 else 80)
        if b % 4 == 3 or b >= 22:
            for k in range(8): timb.note(t + BAR // 2 + k * E // 2, 36 + r if 36 + r >= 40 else 48 + r, E // 2, 70 + k * 5)
        # batterie
        for k in (0, 3, 4): bat.note(t + k * E, 36, E, 105)
        for k in (2, 6): bat.note(t + k * E, 38, E, 96 if b >= 8 else 80)
        if b % 4 == 0: bat.note(t, 49, BAR, 95)
        if b >= 8:
            for k in range(8): bat.note(t + k * E, 51, E // 2, 60)
        if b % 8 == 7 or b == 23:
            for k, tom in enumerate([48, 48, 47, 47, 45, 45, 41, 41]): bat.note(t + BAR // 2 + k * E // 2, tom, E // 2, 80 + k * 4)
    for b in range(24):
        t = b * BAR
        if b < 8: melodie(trb, t, melA[b], 100)
        elif b < 16: melodie(trb, t, melA[b - 8], 100); melodie(cor, t, melA[b - 8], 90, 12); melodie(choeur, t, melA[b - 8], 60, 12)
        else: melodie(trb, t, melC[b - 16], 104); melodie(cor, t, melC[b - 16], 94, 12)
    return [trb, cor, choeur, cordes, bas16, tuba, timb, cloche, taiko, bat], 152, 24

# ======================= Fanfares courtes =======================
def victoire():
    trp, cor, cordes, timb, bat = Piste(0, 56), Piste(1, 60), Piste(2, 48), Piste(3, 47), Piste(9)
    for pp in (trp, cor, cordes, timb): pp.cc(0, 91, 60)
    notes = [('D5',1),('D5',1),('D5',1),('A5',5),('F5',2),('G5',2),('A5',6)]
    melodie(trp, 0, notes, 104); melodie(cor, 0, notes, 90, -12)
    t = 3 * E
    for h in voix('D', 57, 74): cordes.note(t, h, E * 13, 80)
    timb.note(t, 50, E * 2, 110); timb.note(t + 9 * E, 45, E, 90)
    for k in range(4): timb.note(t + 10 * E + k * E // 2, 50, E // 2, 80 + k * 8)
    bat.note(t, 49, E * 8, 100); bat.note(t + 12 * E, 49, E * 8, 110); bat.note(t + 12 * E, 36, E, 110)
    return [trp, cor, cordes, timb, bat], 132, 0

def defaite():
    cor, cordes, timb = Piste(0, 60), Piste(1, 48), Piste(2, 47)
    for pp in (cor, cordes, timb): pp.cc(0, 91, 70)
    melodie(cor, 0, [('A4',3),('G4',3),('F4',3),('E4',3),('D4',8)], 80)
    for i, ch in enumerate(['Dm', 'Bb', 'Gm', 'A', 'Dm']):
        for h in voix(ch, 50, 65): cordes.note(i * 3 * E, h, (8 if i == 4 else 3) * E, 60)
    timb.note(12 * E, 38, E * 4, 80)
    return [cor, cordes, timb], 84, 0


def bar_chords(prog):  # entrée : 'G' ou ('Am','D') (deux accords dans la mesure)
    return [c if isinstance(c, tuple) else (c,) for c in prog]

# ======================= ACCUEIL : do majeur, 96 bpm, 24 mesures (thème principal) =======================
def accueil():
    prog = ['C','F','C','G', 'C','G','Am','F','C','G','F','G', 'F','G','Em','Am','F','G','C','C', 'Am','F','G','G']
    mel = {0: [('R',4),('G4',2),('C5',2)], 1: [('E5',6),('D5',2)], 2: [('C5',4),('G4',4)], 3: [('B4',4),('D5',4)],
           4: [('C5',3),('G4',1),('C5',2),('E5',2)], 5: [('D5',4),('B4',2),('G4',2)], 6: [('C5',3),('D5',1),('E5',2),('A5',2)], 7: [('A5',4),('G5',2),('F5',2)],
           8: [('E5',3),('C5',1),('G5',4)], 9: [('G5',2),('F5',2),('E5',2),('D5',2)], 10: [('C5',2),('D5',2),('E5',2),('F5',2)], 11: [('G5',8)],
           12: [('A5',3),('G5',1),('F5',2),('A5',2)], 13: [('G5',4),('D5',4)], 14: [('E5',3),('G5',1),('B5',4)], 15: [('A5',4),('E5',4)],
           16: [('F5',3),('G5',1),('A5',2),('C6',2)], 17: [('B5',4),('D6',4)], 18: [('C6',6),('G5',2)], 19: [('C6',8)],
           20: [('A4',4),('C5',4)], 21: [('F5',4),('E5',4)], 22: [('D5',4),('B4',4)], 23: [('G4',8)]}
    trp, cor, choeur, cordes, celli, harpe, timb, bat = Piste(0, 56), Piste(1, 60), Piste(2, 52), Piste(3, 48), Piste(4, 42), Piste(5, 46), Piste(6, 47), Piste(9)
    for pp in (trp, cor, choeur, cordes, celli, harpe, timb): pp.cc(0, 91, 70); pp.cc(0, 7, 100)
    choeur.cc(0, 7, 80); harpe.cc(0, 7, 85); cordes.cc(0, 10, 70); cor.cc(0, 10, 50); harpe.cc(0, 10, 40)
    for b, ch in enumerate(prog):
        t = b * BAR; r, iv = accord(ch); plein = 12 <= b < 20
        for h in voix(ch, 55, 74)[:4]: cordes.note(t, h, BAR - 20, 70 if plein else 58)
        rac = 36 + r if 36 + r >= 36 else 48 + r
        for k in range(4): celli.note(t + k * 2 * E, rac + (12 if k % 2 else 0), 2 * E - 30, 82 if k == 0 else 66)
        if 4 <= b < 20:
            arp = voix(ch, 60, 84)
            for k in range(8): harpe.note(t + k * E, arp[(k * 2) % len(arp)] if k < 4 else arp[(7 - k) * 2 % len(arp)], E * 2, 66)
        if plein:
            for h in voix(ch, 60, 72)[:3]: choeur.note(t, h, BAR - 20, 62)
            bat.note(t, 36, E, 80); bat.note(t + 4 * E, 36, E, 70)
        timb.note(t, 36 + r if 36 + r >= 40 else 48 + r, E * 2, 92 if b % 4 == 0 else 72)
        if b in (3, 11, 19, 23):
            for k in range(8): timb.note(t + BAR // 2 + k * E // 2, 36 + r if 36 + r >= 40 else 48 + r, E // 2, 50 + k * 7)
            bat.note(t + BAR // 2, 49, BAR // 2, 40)
        if b in (4, 12): bat.note(t, 49, BAR, 96)
    for b in range(24):
        t = b * BAR; m = mel[b]
        if b < 4 or b >= 20: melodie(cor, t, m, 86)
        elif b < 12: melodie(trp, t, m, 90); melodie(cor, t, m, 72, -12)
        else: melodie(trp, t, m, 98); melodie(cor, t, m, 84, -12); melodie(choeur, t, m, 54)
    return [trp, cor, choeur, cordes, celli, harpe, timb, bat], 96, 24

# ======================= VESTIAIRE : sol majeur, 100 bpm, 24 mesures (calme, joyeux) =======================
def vestiaire():
    A = ['G','Em','C','D','G','Em',('Am','D'),'G']
    B = ['C','D','Bm','Em','Am','D','G','D']
    prog = A + B + A
    melA = [[('B4',2),('D5',2),('G5',3),('F#5',1)], [('E5',4),('B4',4)], [('C5',2),('E5',2),('G5',2),('E5',2)], [('F#5',4),('D5',4)],
            [('B4',2),('D5',2),('G5',3),('A5',1)], [('B5',4),('G5',4)], [('A5',2),('G5',2),('F#5',2),('E5',2)], [('G5',6),('R',2)]]
    melB = [[('E5',3),('F#5',1),('G5',4)], [('A5',3),('G5',1),('F#5',4)], [('D5',2),('F#5',2),('B5',4)], [('G5',4),('E5',4)],
            [('C6',3),('B5',1),('A5',2),('G5',2)], [('F#5',4),('A5',4)], [('G5',2),('B5',2),('D6',2),('B5',2)], [('A5',6),('R',2)]]
    flute, violon, guit, pizz, cordes, bat = Piste(0, 73), Piste(1, 40), Piste(2, 24), Piste(3, 45), Piste(4, 49), Piste(9)
    for pp in (flute, violon, guit, pizz, cordes): pp.cc(0, 91, 60); pp.cc(0, 7, 100)
    cordes.cc(0, 7, 70); guit.cc(0, 10, 44); violon.cc(0, 10, 76)
    for b, chs in enumerate(bar_chords(prog)):
        t = b * BAR; n = len(chs)
        for i, ch in enumerate(chs):
            t0, L = t + i * BAR // n, BAR // n
            r, iv = accord(ch)
            for h in voix(ch, 55, 71)[:3]: cordes.note(t0, h, L - 20, 52)
            arp = voix(ch, 50, 67)
            for k in range(L // E): guit.note(t0 + k * E, arp[[0, 2, 1, 3, 2, 1, 3, 2][k % 8] % len(arp)], E * 2, 72 if k % 2 == 0 else 60)
            rac = 36 + r if 36 + r >= 40 else 48 + r
            pizz.note(t0, rac, E, 84)
            if L == BAR: pizz.note(t0 + 4 * E, rac + 7, E, 74)
        for k in range(8): bat.note(t + k * E, 70, E // 2, 42 + (12 if k % 2 == 0 else 0))
        bat.note(t, 35, E, 62)
        if 8 <= b < 16:
            for k in (2, 6): bat.note(t + k * E, 54, E, 50)
    for b in range(24):
        t = b * BAR
        if b < 8: melodie(flute, t, melA[b], 80)
        elif b < 16: melodie(flute, t, melB[b - 8], 84); melodie(violon, t, melB[b - 8], 60, -12)
        else: melodie(violon, t, melA[b - 16], 80); melodie(flute, t, melA[b - 16], 62, 12)
    return [flute, violon, guit, pizz, cordes, bat], 100, 24

# ======================= FORGE : la mineur, 116 bpm, 16 mesures (gigue de forgeron) =======================
def forgeM():
    prog = ['Am','Am','G','G','F','G','Am','E'] * 2
    mel = [[('A4',1),('B4',1),('C5',1),('E5',1),('A5',2),('E5',2)], [('G5',1),('F5',1),('E5',1),('D5',1),('C5',2),('A4',2)],
           [('B4',1),('C5',1),('D5',1),('G5',1),('B5',2),('G5',2)], [('A5',1),('G5',1),('F5',1),('E5',1),('D5',4)],
           [('C5',1),('D5',1),('F5',1),('A5',1),('C6',2),('A5',2)], [('B5',1),('A5',1),('G5',1),('F5',1),('D5',2),('B4',2)],
           [('C5',1),('E5',1),('A5',1),('E5',1),('C5',1),('E5',1),('A5',2)], [('G#5',2),('B5',2),('E5',4)]]
    violon, accord_, tuba, flute, bat = Piste(0, 40), Piste(1, 21), Piste(2, 58), Piste(3, 75), Piste(9)
    for pp in (violon, accord_, tuba, flute): pp.cc(0, 91, 45); pp.cc(0, 7, 100)
    accord_.cc(0, 7, 78); flute.cc(0, 7, 80); accord_.cc(0, 10, 44); violon.cc(0, 10, 80)
    for b, ch in enumerate(prog):
        t = b * BAR; r, iv = accord(ch); fort = b >= 8
        rac = 36 + r if 36 + r >= 36 else 48 + r
        if rac > 45: rac -= 12
        tuba.note(t, rac, E * 2 - 40, 92); tuba.note(t + 4 * E, rac + 7, E * 2 - 40, 84)
        for k in (2, 6):
            for h in voix(ch, 57, 69)[:3]: accord_.note(t + k * E, h, E + 40, 74)
        # l'enclume : triangle + agogo
        for k in ([0, 3, 4, 6] if fort else [0, 4]):
            bat.note(t + k * E, 81, E, 80 if k in (0, 4) else 60); bat.note(t + k * E, 67, E // 2, 70 if k in (0, 4) else 54)
        bat.note(t, 36, E, 88); bat.note(t + 4 * E, 36, E, 80)
        for k in (2, 6): bat.note(t + k * E, 54, E, 58 if fort else 44)
        if fort:
            for k in range(8): bat.note(t + k * E, 42, E // 2, 40)
    for b in range(16):
        t = b * BAR
        melodie(violon, t, mel[b % 8], 88 if b < 8 else 94, 0, .8)
        if b >= 8: melodie(flute, t, mel[b % 8], 60, 12, .8)
    return [violon, accord_, tuba, flute, bat], 116, 16

# ======================= TALENTS : mi mineur, 76 bpm, 16 mesures (sanctuaire mystérieux) =======================
def talents():
    prog = ['Em','C','G','D','Em','C','Am','B'] * 2
    longues = ['E5','E5','D5','F#5','G5','E5','C5','D#5']
    mel = [[('E5',2),('G5',2),('B5',4)], [('C6',4),('B5',2),('G5',2)], [('D6',4),('B5',4)], [('A5',6),('F#5',2)],
           [('G5',2),('B5',2),('E6',4)], [('D6',2),('C6',2),('B5',4)], [('C6',2),('B5',2),('A5',2),('E5',2)], [('D#6',4),('B5',4)]]
    nappe, choeur, celesta, harpe, glock, flute, cordes = Piste(0, 89), Piste(1, 52), Piste(2, 8), Piste(3, 46), Piste(4, 9), Piste(5, 73), Piste(6, 49)
    for pp in (nappe, choeur, celesta, harpe, glock, flute, cordes): pp.cc(0, 91, 100); pp.cc(0, 93, 60); pp.cc(0, 7, 100)
    choeur.cc(0, 7, 70); celesta.cc(0, 7, 78); glock.cc(0, 7, 70); flute.cc(0, 7, 76); cordes.cc(0, 7, 72)
    celesta.cc(0, 10, 40); harpe.cc(0, 10, 84)
    for b, ch in enumerate(prog):
        t = b * BAR; r, iv = accord(ch)
        for h in voix(ch, 52, 67)[:3]: nappe.note(t, h, BAR - 10, 64)
        if b >= 8:
            for h in voix(ch, 60, 72)[:3]: choeur.note(t, h, BAR - 10, 54)
        for h in voix(ch, 40, 52)[:1]: cordes.note(t, h, BAR - 10, 70)
        arp = voix(ch, 72, 91)
        for k in range(8): celesta.note(t + k * E, arp[[0, 2, 1, 3, 2, 4, 3, 1][k] % len(arp)], E * 2, 56 + (8 if k == 0 else 0))
        hp = voix(ch, 48, 79)
        for k, h in enumerate(hp[:8]): harpe.note(t + k * E // 2, h, BAR, 58 + k * 3)
    for b in range(16):
        t = b * BAR
        if b < 8: flute.note(t, p(longues[b]), BAR - 60, 62)
        else: melodie(glock, t, mel[b - 8], 70); melodie(flute, t, mel[b - 8], 50, -12)
    return [nappe, choeur, celesta, harpe, glock, flute, cordes], 76, 16

# ======================= MAGASIN : fa majeur, 120 bpm, 24 mesures (marché joyeux) =======================
def magasin():
    A = ['F','C','Dm','Bb','F','C',('Bb','C'),'F']
    B = ['Bb','F','Gm','C','Am','Dm',('Gm','C'),'F']
    prog = A + B + A
    melA = [[('C5',1),('F5',1),('A5',2),('G5',1),('F5',1),('C5',2)], [('E5',1),('G5',1),('C6',2),('Bb5',1),('G5',1),('E5',2)],
            [('F5',1),('A5',1),('D6',2),('C6',1),('A5',1),('F5',2)], [('D5',2),('F5',2),('Bb5',4)],
            [('C5',1),('F5',1),('A5',2),('G5',1),('F5',1),('C5',2)], [('E5',1),('G5',1),('C6',2),('D6',1),('C6',1),('G5',2)],
            [('Bb5',2),('A5',1),('G5',1),('F5',2),('E5',2)], [('F5',4),('R',4)]]
    melB = [[('D5',3),('F5',1),('Bb5',4)], [('A5',3),('G5',1),('F5',4)], [('G5',2),('Bb5',2),('D6',2),('Bb5',2)], [('C6',4),('G5',4)],
            [('A5',2),('C6',2),('A5',2),('E5',2)], [('F5',2),('A5',2),('D6',4)], [('Bb5',2),('A5',2),('G5',2),('E5',2)], [('F5',6),('R',2)]]
    marimba, clar, basson, pizz, glock, bat = Piste(0, 12), Piste(1, 71), Piste(2, 70), Piste(3, 45), Piste(4, 9), Piste(9)
    for pp in (marimba, clar, basson, pizz, glock): pp.cc(0, 91, 50); pp.cc(0, 7, 100)
    glock.cc(0, 7, 60); pizz.cc(0, 10, 44); clar.cc(0, 10, 78); marimba.cc(0, 10, 58)
    for b, chs in enumerate(bar_chords(prog)):
        t = b * BAR; n = len(chs)
        for i, ch in enumerate(chs):
            t0, L = t + i * BAR // n, BAR // n
            r, iv = accord(ch)
            rac = 36 + r if 36 + r >= 38 else 48 + r
            basson.note(t0, rac, E - 20, 88)
            if L == BAR: basson.note(t0 + 4 * E, rac + 7, E - 20, 80)
            for k in ((2, 6) if L == BAR else (2,)):
                for h in voix(ch, 58, 70)[:3]: pizz.note(t0 + k * E, h, E, 70)
        for k in range(8): bat.note(t + k * E, 70, E // 2, 40 + (12 if k % 2 else 0))
        for k in (0, 3, 6): bat.note(t + k * E, 76 if k else 77, E // 2, 66)
        if 8 <= b < 16:
            for k in (2, 6): bat.note(t + k * E, 54, E, 52)
        if b % 8 == 7: glock.note(t + 6 * E, 89, E * 2, 70)
    for b in range(24):
        t = b * BAR
        if b < 8: melodie(marimba, t, melA[b], 92)
        elif b < 16: melodie(clar, t, melB[b - 8], 82, -12); melodie(marimba, t, melB[b - 8], 70)
        else: melodie(marimba, t, melA[b - 16], 96); melodie(clar, t, melA[b - 16], 60, -12)
    return [marimba, clar, basson, pizz, glock, bat], 120, 24

# ======================= SORCIÈRE : ré mineur harmonique, 88 bpm, 16 mesures (mystérieux et espiègle) =======================
def sorciere():
    prog = ['Dm','Dm','Gm','A7','Dm','Bb','Gm','A7', 'Bb','F','Gm','A7','Dm','Gm',('Gm','A7'),'Dm']
    melA = [[('D4',2),('F4',1),('A4',1),('G#4',1),('A4',1),('F4',2)], [('D4',1),('E4',1),('F4',1),('G4',1),('A4',4)],
            [('Bb4',2),('A4',1),('G4',1),('D4',2),('G4',2)], [('A4',2),('C#5',2),('E5',2),('A4',2)],
            [('D4',2),('F4',1),('A4',1),('G#4',1),('A4',1),('F4',2)], [('F4',1),('G4',1),('A4',1),('Bb4',1),('D5',4)],
            [('C5',1),('Bb4',1),('A4',1),('G4',1),('Bb4',2),('G4',2)], [('A4',3),('G#4',1),('A4',4)]]
    melB = [[('F5',2),('A5',2),('D6',4)], [('C6',2),('A5',2),('F5',4)], [('G5',2),('Bb5',2),('D6',2),('Bb5',2)], [('C#6',4),('E6',2),('A5',2)],
            [('D6',2),('A5',1),('F5',1),('D5',4)], [('Bb5',2),('G5',2),('D5',4)], [('E5',2),('G5',2),('A5',2),('C#5',2)], [('D5',6),('R',2)]]
    basson, pizz, celesta, choeur, nappe, cloche, bat = Piste(0, 70), Piste(1, 45), Piste(2, 8), Piste(3, 53), Piste(4, 94), Piste(5, 14), Piste(9)
    for pp in (basson, pizz, celesta, choeur, nappe, cloche): pp.cc(0, 91, 90); pp.cc(0, 7, 100)
    nappe.cc(0, 7, 58); choeur.cc(0, 7, 66); cloche.cc(0, 7, 52); celesta.cc(0, 7, 80); pizz.cc(0, 10, 42); celesta.cc(0, 10, 86)
    for b, chs in enumerate(bar_chords(prog)):
        t = b * BAR; n = len(chs)
        for i, ch in enumerate(chs):
            t0, L = t + i * BAR // n, BAR // n
            r, iv = accord(ch)
            rac = 36 + r if 36 + r >= 38 else 48 + r
            for k in range(0, L // E, 2): pizz.note(t0 + k * E, rac + (0 if k % 4 == 0 else 7), E - 30, 84 if k == 0 else 66)
            for h in voix(ch, 50, 64)[:3]: nappe.note(t0, h, L - 10, 52)
            if b >= 8:
                for h in voix(ch, 60, 72)[:3]: choeur.note(t0, h, L - 10, 50)
            arp = voix(ch, 74, 93)
            for k in range(L // E): celesta.note(t0 + k * E, arp[[0, 2, 1, 3, 2, 1, 3, 0][k % 8] % len(arp)], E, 48 + (10 if k == 0 else 0))
        for k in (1, 3): bat.note(t + k * 2 * E, 75, E // 2, 38)
        if b % 4 == 3: bat.note(t + 7 * E, 81, E, 50)
        if b % 8 == 0: cloche.note(t, 62, BAR * 2, 60)
    for b in range(16):
        t = b * BAR
        if b < 8: melodie(basson, t, melA[b], 86, 0, .8)
        else: melodie(celesta, t, melB[b - 8], 84); melodie(basson, t, melB[b - 8], 54, -24, .8)
    return [basson, pizz, celesta, choeur, nappe, cloche, bat], 88, 16

import sys as _s
CHOIX = _s.argv[1:] or ['combat', 'boss', 'victoire', 'defaite']
TOUS = {'combat': combat, 'boss': boss, 'victoire': victoire, 'defaite': defaite, 'accueil': accueil, 'vestiaire': vestiaire, 'forge': forgeM, 'talents': talents, 'magasin': magasin, 'sorciere': sorciere}
for nom, f in [(n, TOUS[n]) for n in CHOIX]:
    pistes, tempo, mesures = f()
    if mesures:  # boucle jouée deux fois : on garde la 2e moitié (queue de réverb incluse) pour une boucle sans couture
        L = mesures * BAR
        for ps in pistes:
            ps.ev += [(t + L, k, a, b) for (t, k, a, b) in ps.ev if not (k == 'cc' and t == 0)]
    ecrire(pistes, tempo, '/home/claude/musique/%s.mid' % nom)
    print(nom, tempo, mesures, (mesures * 4 * 60 / tempo) if mesures else '')
