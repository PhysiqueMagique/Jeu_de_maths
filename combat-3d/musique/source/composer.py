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

for nom, f in [('combat', combat), ('boss', boss), ('victoire', victoire), ('defaite', defaite)]:
    pistes, tempo, mesures = f()
    if mesures:  # boucle jouée deux fois : on garde la 2e moitié (queue de réverb incluse) pour une boucle sans couture
        L = mesures * BAR
        for ps in pistes:
            ps.ev += [(t + L, k, a, b) for (t, k, a, b) in ps.ev if not (k == 'cc' and t == 0)]
    ecrire(pistes, tempo, '/home/claude/musique/%s.mid' % nom)
    print(nom, tempo, mesures, (mesures * 4 * 60 / tempo) if mesures else '')
