# Les musiques de l'île des dompteurs : une par lieu, écrites en MIDI. Rendu et mixage : rendre_ile.py (FluidSynth + FluidR3_GM, licence MIT).
#   Le « thème de l'île » (THEME) revient partout, transformé : à la plage au complet, en mineur aux lanternes, à trois temps au jardin, en majeur à la fin du cœur de la brume.
#   Chaque morceau a deux groupes de pistes : « base » (marche, énigmes, feu de camp) et « rencontre » (tambours, basses, contrechants) : même durée, jouées ensemble dans le jeu.
# Une mélodie s'écrit « note:durée » en croches, mesure par mesure, séparées par « | ». R = silence.
import random, mido
TPB = 480; E = TPB // 2
N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
TYPES = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'M7': [0, 4, 7, 11], 'sus': [0, 5, 7], 'add9': [0, 4, 7, 14], 'madd9': [0, 3, 7, 14]}
def classe(s): return (N[s[0]] + s.count('#') - s[1:].count('b')) % 12
def haut(s): k = len(s) - 1; return classe(s[:k]) + 12 * (int(s[k]) + 1)
def accord(s): # 'Am7', 'G/F' -> (fondamentale, notes, basse)
    a, _, b = s.partition('/'); k = 2 if len(a) > 1 and a[1] in '#b' else 1; r = classe(a[:k]); return r, [(r + i) % 12 for i in TYPES[a[k:]]], classe(b) if b else r
def voix(s, bas, n=3): # n notes de l'accord en position serrée à partir de « bas »
    r, pc, _ = accord(s); pc = [x for x in pc if x != r] if 'M7' in s else pc # septième majeure : la fondamentale reste à la basse, sinon elle frotte
    return [h for h in range(bas, bas + 26) if h % 12 in pc][:n]
def grave(s, bas): b = accord(s)[2]; return bas + (b - bas) % 12
class Piste:
    def __init__(s, nom, prog, role, pan=0, rencontre=False, reverbe=50): s.nom, s.prog, s.role, s.pan, s.rencontre, s.rev, s.ev = nom, prog, role, pan, rencontre, reverbe, []
    def note(s, t, h, d, v): s.ev.append((int(t), int(h), max(20, int(d)), int(max(18, min(120, v)))))
class Morceau:
    def __init__(s, nom, bpm, temps, accords, graine=1): s.nom, s.bpm, s.temps, s.acc, s.p, s.al = nom, bpm, temps, accords.split(), [], random.Random(graine); s.B = temps * E; s.n = len(s.acc)
    def piste(s, *a, **k): p = Piste(*a, **k); s.p.append(p); return p
    @property
    def duree(s): return s.n * s.B
    def chant(s, p, mesure, texte, v=84, octave=0, legato=.94): # un peu de souplesse : premier temps appuyé, fins de phrase plus douces
        l = [m.split() for m in texte.split('|')]
        for i, m in enumerate(l):
            t = (mesure + i) * s.B; assert abs(sum(float(x.split(':')[1]) for x in m) - s.temps) < 1e-6, (s.nom, i, m)
            for x in m:
                n, d = x.split(':'); d = float(d)
                if n != 'R': pos = (t % s.B) / E; p.note(t + s.al.randint(0, 9), haut(n) + 12 * octave, d * E * legato, v + (6 if pos == 0 else 0) + (3 if d >= 3 else 0) + s.al.randint(-4, 4) - (5 if i == len(l) - 1 else 0))
                t += d * E
    def motif(s, p, mesures, notes, v=64, d=.9): # notes(mesure, accord) -> [(position en croches, hauteur, durée, vélocité relative)]
        for m in mesures:
            for pos, h, dur, dv in notes(m, s.acc[m]): p.note(m * s.B + pos * E + s.al.randint(0, 6), h, dur * E * d, v + dv + s.al.randint(-4, 4))
    def nappe(s, p, mesures, bas, n=3, v=56, par=1): # accords tenus; « par » mesures à la fois quand l'accord ne change pas
        m = list(mesures); i = 0
        while i < len(m):
            k = 1
            while i + k < len(m) and s.acc[m[i + k]] == s.acc[m[i]] and k < 4: k += 1
            for h in voix(s.acc[m[i]], bas, n): p.note(m[i] * s.B, h, k * s.B - 30, v + s.al.randint(-3, 3))
            i += k
    def frappe(s, p, mesures, coups, v=70): # percussions : [(position, note, vélocité relative)]
        for m in mesures:
            for pos, h, dv in coups: p.note(m * s.B + pos * E + s.al.randint(0, 7), h, E * .5, v + dv + s.al.randint(-6, 6))
    def midi(s, pistes=None, fois=2):
        mid = mido.MidiFile(ticks_per_beat=TPB); t0 = mido.MidiTrack(); t0.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm), time=0)); mid.tracks.append(t0); c = 0
        for p in pistes or s.p:
            ca = 9 if p.prog is None else (c if c < 9 else c + 1); c += p.prog is not None; tr = mido.MidiTrack(); tr.append(mido.MetaMessage('track_name', name=p.nom, time=0))
            if p.prog is not None: tr.append(mido.Message('program_change', channel=ca, program=p.prog, time=0))
            for num, val in ((91, p.rev), (93, 10), (7, 100), (10, 64)): tr.append(mido.Message('control_change', channel=ca, control=num, value=val, time=0))
            ev = sorted([(t + f * s.duree + (0 if on else d), on, h, v) for f in range(fois) for t, h, d, v in p.ev for on in (0, 1)]); der = 0
            for t, on, h, v in ev: tr.append(mido.Message('note_on' if on else 'note_off', channel=ca, note=h, velocity=v if on else 0, time=t - der)); der = t
            mid.tracks.append(tr)
        return mid
L = lambda a, b: range(a, b)
def picking(bas, forme, dv=(8, 0, 2, -2, 4, 0, 2, -2)): # arpège : forme = indices dans l'accord, -1 = basse, None = silence
    def f(m, a):
        v = voix(a, bas, 5); g = grave(a, bas - 14); return [(i, g if k == -1 else v[k], 2 if k == -1 else 1.4, dv[i % len(dv)]) for i, k in enumerate(forme) if k is not None]
    return f
# Percussions GM : 36 grosse caisse, 41-48 toms, 54 tambourin, 56 cloche, 60-64 bongos et congas, 69 cabasa, 70 maracas, 75 claves, 76-77 blocs, 80-81 triangle
THEME = 'C5:3 D5:1 E5:2 G5:2 | A5:3 G5:1 E5:4 | F5:3 E5:1 D5:2 C5:2 | D5:6 G4:2 | C5:3 D5:1 E5:2 G5:2 | B5:3 A5:1 G5:4 | A5:2 F5:2 D5:3 B4:1 | C5:6 R:2'

def camp(): # la plage : do majeur, guitare, marimba, flûte, un air qui se balance
    A = 'C Am F G C Em F C '; M = Morceau('ile-camp', 96, 8, A * 2 + 'Am F C G F Em Dm7 G ' + A, 3); M.acc[6] = M.acc[14] = M.acc[30] = 'F'
    g = M.piste('guitare', 24, 'accomp', -.3); ma = M.piste('marimba', 12, 'chant', .25); fl = M.piste('flute', 73, 'chant', .1); cl = M.piste('clarinette', 71, 'chant', -.1); ba = M.piste('basse', 32, 'basse'); co = M.piste('cordes', 49, 'nappe', .1, reverbe=70); st = M.piste('steel', 114, 'contre', .4); pe = M.piste('perc', None, 'perc', 0); gl = M.piste('glock', 9, 'contre', -.4, reverbe=80)
    cad = lambda m, a: picking(52, [-1, 1, 2, 1, 3, 1, 2, 1])(m, a) if m % 8 != 6 else [(x[0], x[1], x[2], x[3]) for x in picking(52, [-1, 1, 2, 1])(m, 'F')] + [(x[0] + 4, *x[1:]) for x in picking(52, [-1, 1, 2, 1])(m, 'G')]
    M.motif(g, L(0, 16), cad, 66); M.motif(g, L(16, 24), picking(52, [-1, 1, 2, 3, 2, 1, 2, 1]), 64); M.motif(g, L(24, 32), cad, 68)
    def bs(m, a):
        if m % 8 == 6 and not 16 <= m < 24: return [(0, grave('F', 36), 3, 6), (4, grave('G', 36), 3, 2), (7, grave('G', 36) + 7, 1, -6)]
        b = grave(a, 36); return [(0, b, 3, 6), (3, b + 7, 1, -8), (4, b + 12 if b < 40 else b, 2.5, 0), (7, b + 7, 1, -8)]
    M.motif(ba, L(0, 32), bs, 74); M.chant(ma, 0, THEME, 84); M.chant(fl, 8, THEME, 82); M.motif(ma, L(8, 16), lambda m, a: [(k, voix(a, 64, 3)[i], .8, 0) for k, i in ((1, 0), (2, 1), (5, 1), (6, 2))] if m % 8 != 6 else [], 58)
    PONT = 'E5:3 D5:1 C5:2 E5:2 | A5:6 G5:1 F5:1 | G5:3 E5:1 C5:4 | D5:3 E5:1 D5:4 | F5:3 G5:1 A5:2 C6:2 | B5:3 A5:1 G5:4 | F5:2 E5:2 D5:2 A4:2 | B4:2 D5:2 G5:4'
    M.chant(cl, 16, PONT, 80); M.nappe(co, L(16, 24), 55, 3, 58); M.nappe(co, L(24, 30), 55, 3, 54); M.motif(co, [30], lambda m, a: [(0, h, 4, 0) for h in (57, 60, 65)] + [(4, h, 4, 0) for h in (55, 59, 62)], 54); M.nappe(co, [31], 55, 3, 54)
    M.chant(fl, 24, THEME, 84); M.chant(ma, 24, THEME, 72, -1); M.motif(st, L(8, 16), lambda m, a: [(5, voix(a, 67, 3)[2], .8, 0), (6.5, voix(a, 67, 3)[1], 1, -4)] if m % 2 and m % 8 != 7 else [], 66); M.motif(gl, L(24, 32), lambda m, a: [(6, voix(a, 79, 3)[2], 1, 0), (7, voix(a, 79, 3)[1], 1, -6)] if m % 2 == 0 and m % 8 != 6 else [], 58)
    M.frappe(pe, L(0, 32), [(k, 70, 10 if k % 4 == 2 else -8) for k in range(8)], 52); M.frappe(pe, L(4, 32), [(0, 64, 4), (3, 63, -8), (4, 62, 0), (6, 63, -4), (7, 63, -10)], 56); M.frappe(pe, L(8, 32), [(2.5, 75, -6), (6, 75, 0)], 40); return M

def feu(): # la vallée des lanternes : mi mineur, le soir, kalimba et clarinette, tambours à main
    M = Morceau('ile-feu', 104, 8, 'Em D C G Em D Am7 B7 ' * 2 + 'C D G Em C D Em Em ' + 'Em C Am B7 Em C D B7', 5)
    ka = M.piste('kalimba', 108, 'accomp', -.35); cl = M.piste('clarinette', 71, 'chant', .1); fl = M.piste('flute', 73, 'chant', -.1); pi = M.piste('pizz', 45, 'accomp', .35); ba = M.piste('basse', 32, 'basse'); co = M.piste('cordes', 48, 'nappe', 0, reverbe=70); vc = M.piste('violoncelle', 42, 'chant', -.05); ha = M.piste('harpe', 46, 'contre', .3, reverbe=70); pe = M.piste('perc', None, 'perc')
    M.motif(ka, L(0, 24), picking(64, [0, 2, 1, 3, 2, 1, 3, 1]), 66); M.motif(ka, L(24, 32), picking(64, [0, None, 2, 1, None, 3, 2, None]), 70)
    A = 'E5:3 F#5:1 G5:2 B5:2 | A5:3 F#5:1 D5:4 | E5:3 D5:1 C5:2 E5:2 | D5:6 B4:2 | E5:3 F#5:1 G5:2 B5:2 | A5:2 D6:2 A5:2 F#5:2 | G5:3 E5:1 C5:2 E5:2 | D#5:4 F#5:4'
    B = 'G5:3 E5:1 C5:2 G5:2 | F#5:3 A5:1 D5:4 | B5:3 A5:1 G5:2 D5:2 | E5:6 R:2 | E5:2 G5:2 C6:3 B5:1 | A5:3 F#5:1 A5:4 | B5:3 A5:1 G5:2 F#5:2 | E5:8'
    C = 'E3:4 G3:2 B3:2 | C4:6 B3:2 | A3:4 C4:2 E4:2 | D#4:4 B3:4 | E4:4 D4:2 B3:2 | C4:6 E4:2 | F#4:3 E4:1 D4:4 | B3:8'
    M.chant(cl, 0, A, 82); M.chant(fl, 8, A, 82); M.motif(pi, L(8, 24), lambda m, a: [(k, voix(a, 59, 3)[i], .5, dv) for k, i, dv in ((0, 0, 6), (2, 1, 0), (3, 2, -4), (5, 1, 0), (6, 2, 0))], 62); M.chant(cl, 16, B, 82); M.chant(fl, 20, ' | '.join(B.split(' | ')[4:]), 66, 0); M.chant(vc, 24, C, 90)
    M.motif(ba, L(0, 32), lambda m, a: [(0, grave(a, 34), 3, 6), (3, grave(a, 34), 1, -10), (5, grave(a, 34) + 7, 1.5, -4)], 72); M.nappe(co, L(8, 24), 55, 3, 54); M.nappe(co, L(24, 32), 57, 3, 58)
    M.motif(ha, L(24, 32), lambda m, a: [(4 + i * .5, h, 2, i) for i, h in enumerate(voix(a, 67, 5))] if m % 2 else [], 58); M.motif(ha, [7, 15], lambda m, a: [(4 + i * .5, h, 2, i) for i, h in enumerate([71, 75, 78, 81, 83, 87])], 60)
    M.frappe(pe, L(0, 32), [(0, 64, 6), (3, 63, -6), (4, 64, -4), (6, 62, 0), (7, 63, -10)], 58); M.frappe(pe, L(8, 32), [(k, 69, 4 if k % 2 else -8) for k in range(8)], 40)
    # rencontre : grands tambours, cordes piquées, cor
    ta = M.piste('taiko', 116, 'tambour', 0, True); cp = M.piste('cordes-piquees', 48, 'accomp', .25, True, 40); co2 = M.piste('cor', 60, 'contre', -.25, True, 70); p2 = M.piste('perc-r', None, 'perc', 0, True)
    M.frappe(ta, L(0, 32), [(0, 45, 14), (3, 50, -4), (4, 47, 4), (6, 50, -2), (7, 50, -10)], 82); M.frappe(ta, [7, 15, 23, 31], [(5, 45, 0), (5.5, 47, 4), (6.5, 45, 8), (7.5, 45, 12)], 80); M.motif(cp, L(0, 32), lambda m, a: [(k, grave(a, 45) + (12 if k in (3, 6) else 0), .45, 8 if k % 4 == 0 else 0) for k in range(8)], 70)
    M.motif(co2, L(0, 32), lambda m, a: [(0, voix(a, 57, 3)[m % 2], 3, 4), (4, voix(a, 57, 3)[2], 3.5, 0)] if m % 4 in (0, 1) else [(0, voix(a, 57, 3)[1], 7, 0)], 74); M.frappe(p2, L(0, 32), [(2, 54, 4), (6, 54, 6), (7, 54, -10)] + [(k / 2, 70, -10 if k % 2 else 0) for k in range(16)], 54); return M

def eau(): # le récif des bulles : fa majeur à six-huit, harpe qui ondule, vibraphone
    A = 'F C/E Dm7 Bb F Gm7 C7 F '; M = Morceau('ile-eau', 97, 6, A * 2 + 'Bb C Am7 Dm Bb C F C ' + 'FM7 G/F FM7 G/F Dm7 Am7 BbM7 C ' + A, 7)
    ha = M.piste('harpe', 46, 'accomp', -.25, reverbe=75); vi = M.piste('vibraphone', 11, 'chant', .2, reverbe=70); fl = M.piste('flute', 73, 'chant', 0, reverbe=70); ba = M.piste('basse', 35, 'basse'); co = M.piste('cordes', 49, 'nappe', .1, reverbe=80); bu = M.piste('bulles', 12, 'contre', .45); ce = M.piste('celesta', 8, 'contre', -.45, reverbe=85); pe = M.piste('perc', None, 'perc')
    onde = lambda m, a: [(i, h, 1.8, [8, 0, 2, 4, 2, 0][i]) for i, h in enumerate([grave(a, 48)] + [voix(a, 57, 5)[k] for k in ((0, 2, 4, 3, 1) if m % 2 else (0, 1, 3, 2, 1))])]
    M.motif(ha, L(0, 40), onde, 64); T = 'F5:2 G5:1 A5:2 C6:1 | C6:3 G5:3 | A5:2 F5:1 D5:2 F5:1 | D5:5 R:1 | F5:2 G5:1 A5:2 C6:1 | D6:2 C6:1 Bb5:3 | Bb5:2 G5:1 E5:3 | F5:5 R:1'
    P = 'D5:3 F5:3 | E5:3 G5:3 | A5:2 G5:1 E5:3 | F5:5 R:1 | D6:3 Bb5:3 | C6:3 G5:3 | A5:2 G5:1 F5:3 | G5:6'; R = 'C6:3 A5:3 | B5:3 G5:3 | A5:3 E5:3 | D5:6 | F5:3 A5:3 | G5:3 E5:3 | F5:3 D5:3 | E5:6'
    M.chant(vi, 0, T, 80); M.chant(fl, 8, T, 80); M.motif(vi, L(8, 16), lambda m, a: [(4, voix(a, 65, 3)[1], 1.5, 0), (5, voix(a, 65, 3)[2], 1.5, -4)], 56); M.chant(vi, 16, P, 80); M.chant(fl, 24, R, 78); M.chant(ce, 24, R, 60, 1); M.chant(fl, 32, T, 82); M.chant(vi, 32, T, 68, -1)
    M.nappe(co, L(8, 40), 57, 3, 54); M.motif(ba, L(0, 40), lambda m, a: [(0, grave(a, 33), 3.4, 5), (4, grave(a, 33) + (7 if a != 'C/E' else 8), 1.6, -8)], 74)
    M.motif(bu, L(0, 40), lambda m, a: [(p + k * .5, voix(a, 72, 5)[k + o], .5, k * 4) for p, o in (((1.5, 0),) if m % 3 == 0 else ((3.5, 1),) if m % 3 == 1 else ()) for k in range(3)], 54); M.frappe(pe, L(8, 40), [(0, 80, -6), (3, 70, 0), (4, 70, -10), (5, 70, -6)], 42)
    ta = M.piste('tambours', 117, 'tambour', 0, True); p2 = M.piste('perc-r', None, 'perc', 0, True); cp = M.piste('pizz', 45, 'accomp', .3, True, 50); cu = M.piste('cor', 60, 'contre', -.25, True, 75); b2 = M.piste('celli', 42, 'basse', -.1, True)
    M.frappe(ta, L(0, 40), [(0, 45, 12), (2, 52, -8), (3, 48, 4), (5, 52, -2)], 78); M.frappe(p2, L(0, 40), [(k / 2, 70, 6 if k % 6 == 0 else -8) for k in range(12)] + [(3, 54, 2), (2, 64, 0), (5, 63, -2)], 54); M.motif(cp, L(0, 40), lambda m, a: [(k, voix(a, 60, 3)[i], .5, dv) for k, i, dv in ((0, 0, 8), (1, 1, -4), (2, 2, 0), (3, 1, 6), (4, 2, -4), (5, 1, 0))], 66)
    M.motif(cu, L(0, 40), lambda m, a: [(0, voix(a, 57, 3)[(m // 2) % 3], 5.5, 0)], 70); M.motif(b2, L(0, 40), lambda m, a: [(0, grave(a, 41), 1.6, 8), (2, grave(a, 41), .7, -6), (3, grave(a, 41) + (7 if a != 'C/E' else 8), 1.6, 2), (5, grave(a, 41), .7, -6)], 78); return M

def plante(): # le jardin géant : une valse en sol, hautbois, pizzicati, et des pas de géant au basson
    A = 'G Em C D G Em Am D G B7 C G Am D7 G G '; M = Morceau('ile-plante', 144, 6, A + 'Em Em Am Am D D G G C C G E7 Am D7 G D7 ' + 'C G C G Am Em D D C G C G Am D7 G D7 ' + A, 11)
    hb = M.piste('hautbois', 68, 'chant', .1); fl = M.piste('flute', 73, 'chant', -.1); bn = M.piste('basson', 70, 'chant', 0); pi = M.piste('pizz', 45, 'accomp', .3); gu = M.piste('guitare', 24, 'accomp', -.35); ba = M.piste('contrebasse', 32, 'basse'); gl = M.piste('glock', 9, 'contre', -.4, reverbe=80); pc = M.piste('piccolo', 72, 'contre', .45, reverbe=80); co = M.piste('cordes', 48, 'nappe', 0, reverbe=70); pe = M.piste('perc', None, 'perc')
    TA = 'G5:3 A5:1 B5:2 | B5:2 G5:2 E5:2 | E5:3 F#5:1 G5:2 | F#5:2 D5:4 | G5:3 A5:1 B5:2 | D6:2 B5:2 G5:2 | C6:3 B5:1 A5:2 | A5:4 R:2 | B5:3 C6:1 D6:2 | D#6:2 B5:2 A5:2 | G5:3 A5:1 C6:2 | B5:4 G5:2 | E5:2 A5:2 C6:2 | B5:1 A5:1 F#5:2 D5:2 | G5:6 | R:6'
    TB = 'E5:2 G5:2 B5:2 | B5:3 A5:1 G5:2 | A5:2 C6:2 E6:2 | E6:3 D6:1 C6:2 | D6:2 A5:2 F#5:2 | A5:4 D5:2 | G5:2 B5:2 D6:2 | D6:6 | E6:3 D6:1 C6:2 | G5:4 C6:2 | B5:3 A5:1 G5:2 | G#5:2 B5:2 E5:2 | A5:2 B5:1 C6:1 E6:2 | D6:2 C6:2 A5:2 | G5:4 B5:2 | A5:6'
    TC = 'C3:2 E3:2 G3:2 | B3:4 G3:2 | C4:2 G3:2 E3:2 | D3:6 | A2:2 C3:2 E3:2 | G3:4 E3:2 | F#3:2 A3:2 D4:2 | D3:6 | C3:2 E3:2 G3:2 | B3:4 D4:2 | E4:2 C4:2 G3:2 | B3:6 | C4:2 A3:2 E3:2 | F#3:2 D3:2 C4:2 | B3:4 G3:2 | D3:6'
    M.chant(hb, 0, TA, 82); M.chant(fl, 16, TB, 80); M.chant(bn, 32, TC, 92, 0, .7); M.chant(fl, 48, TA, 84); M.chant(hb, 48, TA, 74, -1)
    M.motif(pi, L(0, 64), lambda m, a: [(k, h, .5, 0) for k in (2, 4) for h in voix(a, 59, 3)], 60); M.motif(ba, L(0, 64), lambda m, a: [(0, grave(a, 36) if m % 2 == 0 else grave(a, 36) + (7 if grave(a, 36) < 44 else -5), 1.6, 4)], 76); M.motif(gu, L(16, 32), lambda m, a: [(i, voix(a, 55, 5)[k], 1.5, 4 if i == 0 else 0) for i, k in enumerate((0, 2, 3, 4, 3, 2))], 58); M.motif(gu, L(48, 64), lambda m, a: [(i, voix(a, 55, 5)[k], 1.5, 4 if i == 0 else 0) for i, k in enumerate((0, 2, 3, 4, 3, 2))], 58)
    M.motif(pc, L(32, 48), lambda m, a: [(p, voix(a, 79, 4)[k], .45, dv) for p, k, dv in ((3, 1, 0), (3.5, 2, 4), (4, 3, 8), (5, 2, 0))] if m % 4 == 3 else [(4, voix(a, 79, 4)[2], .4, 0), (4.5, voix(a, 79, 4)[3], .4, 4)] if m % 4 == 1 else [], 60); M.motif(gl, [7, 15, 23, 31, 55, 63], lambda m, a: [(i, voix(a, 74, 6)[i], 1.5, 0) for i in range(6)], 58); M.nappe(co, L(16, 32), 55, 3, 52); M.nappe(co, L(48, 64), 55, 3, 54)
    M.frappe(pe, L(8, 64), [(0, 76, 4), (2, 77, -6), (4, 77, -4)], 44); M.frappe(pe, L(16, 64), [(k, 70, 4 if k == 0 else -8) for k in range(6)], 38)
    ta = M.piste('tambours', 116, 'tambour', 0, True); p2 = M.piste('perc-r', None, 'perc', 0, True); tu = M.piste('tuba', 58, 'basse', 0, True); cp = M.piste('cordes-piquees', 48, 'accomp', -.25, True, 40); cu = M.piste('cor', 60, 'contre', .25, True, 70)
    M.frappe(ta, L(0, 64), [(0, 45, 12), (4, 50, -4)], 80); M.frappe(ta, range(3, 64, 4), [(2, 50, -4), (3, 50, 0), (5, 47, 6)], 78); M.frappe(p2, L(0, 64), [(2, 54, 0), (4, 54, 2)] + [(k / 2, 69, 6 if k in (0, 4, 8) else -8) for k in range(12)], 50); M.motif(tu, L(0, 64), lambda m, a: [(0, grave(a, 31), 1.5, 8), (4, grave(a, 31) + (7 if m % 2 else 0), 1, -4)], 78)
    M.motif(cp, L(0, 64), lambda m, a: [(k, voix(a, 55, 3)[(0, 1, 2, 1, 2, 1)[k]], .5, 8 if k == 0 else 0) for k in range(6)], 66); M.motif(cu, L(0, 64), lambda m, a: [(0, voix(a, 55, 3)[2 if m % 4 < 2 else 1], 5, 0)], 68); return M

def glace(): # la baie des aurores : si mineur, lent, boîte à musique, chœur, violoncelle
    M = Morceau('ile-glace', 72, 8, 'Bm G D A Bm G Em7 A ' + 'D Bm G A D F#m G D ' + 'G A Bm Bm G A F#m Bm', 13)
    bo = M.piste('boite', 10, 'chant', .15, reverbe=95); ce = M.piste('celesta', 8, 'accomp', -.3, reverbe=95); vl = M.piste('violons', 49, 'chant', 0, reverbe=85); ch = M.piste('choeur', 53, 'nappe', .1, reverbe=100); co = M.piste('cordes', 49, 'nappe', -.1, reverbe=85); vc = M.piste('violoncelle', 42, 'chant', -.1, reverbe=80); ha = M.piste('harpe', 46, 'accomp', .35, reverbe=90); ba = M.piste('contrebasse', 43, 'basse', 0, reverbe=70); cl = M.piste('cloches', 14, 'contre', 0, reverbe=100)
    A = 'F#5:4 B5:2 C#6:2 | D6:6 B5:2 | A5:4 F#5:2 A5:2 | E5:8 | F#5:4 B5:2 C#6:2 | D6:4 G5:4 | G5:2 F#5:2 E5:4 | C#5:4 E5:4'; B = 'D5:3 E5:1 F#5:2 A5:2 | B5:3 A5:1 F#5:4 | G5:3 F#5:1 E5:2 D5:2 | E5:8 | D5:3 E5:1 F#5:2 A5:2 | C#6:3 B5:1 A5:4 | B5:4 A5:2 C#5:2 | D5:8'; C = 'B3:4 D4:4 | C#4:4 E4:4 | D4:6 C#4:2 | B3:8 | G3:4 B3:4 | A3:4 C#4:4 | A3:4 F#3:4 | B3:8'
    ar = lambda m, a: [(i / 2, voix(a, 69, 6)[k], 1.4, (6 if i % 8 == 0 else 0) - i % 3) for i, k in enumerate((0, 1, 2, 3, 4, 3, 2, 1) * 2)]
    M.motif(ce, L(0, 14), ar, 50); M.motif(ce, [14], lambda m, a: ar(m, 'G')[:8] + ar(m, 'A')[8:], 50); M.motif(ce, L(15, 24), ar, 50); M.chant(bo, 0, A, 84); M.chant(vl, 8, B, 84); M.chant(bo, 8, B, 62, 1); M.chant(vc, 16, C, 92)
    M.nappe(co, L(0, 8), 54, 3, 54); M.nappe(ch, L(4, 14), 57, 3, 54); M.motif(ch, [14], lambda m, a: [(0, h, 4, 0) for h in (59, 62, 67)] + [(4, h, 4, 0) for h in (57, 61, 64)], 54); M.nappe(ch, L(15, 24), 57, 3, 60)
    M.motif(ba, L(0, 24), lambda m, a: [(0, grave(a, 35), 7.6, 0)] if m != 14 else [(0, grave('G', 35), 3.8, 0), (4, grave('A', 35), 3.8, 0)], 70); M.motif(ha, L(8, 24), lambda m, a: [(i, h, 4, -i) for i, h in enumerate([grave(a, 47)] + voix(a, 54, 3))] if m != 14 else [], 62); M.motif(cl, [0, 8, 16, 20], lambda m, a: [(0, grave(a, 59), 8, 0)], 58)
    ti = M.piste('timbales', 47, 'tambour', 0, True, 80); p2 = M.piste('perc-r', None, 'perc', 0, True); cp = M.piste('cordes-piquees', 48, 'accomp', .25, True, 60); cu = M.piste('cor', 60, 'contre', -.25, True, 85); b2 = M.piste('celli', 42, 'basse', 0, True, 60)
    gr = lambda m, a, k: grave(('G' if k < 4 else 'A') if m == 14 else a, 38)
    M.motif(ti, L(0, 24), lambda m, a: [(0, gr(m, a, 0), 1, 10), (3, gr(m, a, 3), .5, -8), (4, gr(m, a, 4), 1, 0), (7, gr(m, a, 7), .5, -6), (7.5, gr(m, a, 7), .5, -2)], 74); M.frappe(p2, L(0, 24), [(k / 2, 70, 6 if k % 4 == 0 else -8) for k in range(16)] + [(2, 54, 0), (6, 54, 2)], 48)
    M.motif(cp, L(0, 24), lambda m, a: [(k / 2, voix(('G' if k < 8 else 'A') if m == 14 else a, 54, 3)[(0, 2, 1, 2)[k % 4]], .3, 8 if k % 4 == 0 else 0) for k in range(16)], 62); M.motif(cu, L(0, 24), lambda m, a: [(0, voix(a, 55, 3)[m % 3], 7, 0)] if m != 14 else [(0, 62, 3.6, 0), (4, 61, 3.6, 0)], 72); M.motif(b2, L(0, 24), lambda m, a: [(k, gr(m, a, k), .8, 6 if k % 4 == 0 else -4) for k in range(8)], 70); return M

def etoile(): # l'observatoire des lunes : la lydien, une mécanique céleste en 3 + 3 + 2
    A = 'A B/A F#m7 D A B/A DM7 E '; M = Morceau('ile-etoile', 92, 8, A + 'A F#m D E A C#m D A ' + 'F#m D A E F#m D Bm7 E ' + A, 17)
    vi = M.piste('vibraphone', 11, 'chant', .2, reverbe=80); oc = M.piste('ocarina', 79, 'chant', 0, reverbe=80); rh = M.piste('piano-electrique', 4, 'accomp', -.25, reverbe=60); cr = M.piste('cristaux', 98, 'accomp', .4, reverbe=90); vl = M.piste('violons', 49, 'chant', 0, reverbe=85); co = M.piste('nappe', 89, 'nappe', 0, reverbe=80); ba = M.piste('basse', 35, 'basse'); ha = M.piste('harpe', 46, 'contre', -.4, reverbe=85); pe = M.piste('perc', None, 'perc')
    T1 = 'E5:3 A5:3 C#6:2 | B5:3 F#5:3 D#5:2 | C#5:3 F#5:3 A5:2 | F#5:6 E5:2 | E5:3 A5:3 C#6:2 | D#6:3 B5:3 F#5:2 | A5:3 F#5:3 D5:2 | E5:4 G#5:4'; T2 = 'A4:3 B4:1 C#5:2 E5:2 | F#5:3 E5:1 C#5:4 | D5:3 C#5:1 B4:2 A4:2 | B4:8 | A4:3 B4:1 C#5:2 E5:2 | G#5:3 F#5:1 E5:4 | F#5:4 E5:2 G#4:2 | A4:8'; T3 = 'A5:4 C#6:4 | D6:6 C#6:2 | C#6:4 A5:4 | B5:8 | A5:4 C#6:4 | F#6:6 D6:2 | D6:4 B5:4 | B5:4 G#5:4'
    d14 = lambda f: lambda m, a: f(m, a) if m != 14 else [x for x in f(m, 'D') if x[0] < 4] + [x for x in f(m, 'E') if x[0] >= 4]
    M.chant(vi, 0, T1, 80); M.chant(oc, 8, T2, 82, 1); M.chant(vl, 16, T3, 82); M.chant(oc, 24, T1, 82); M.chant(vi, 24, T1, 62, 1)
    M.motif(rh, L(0, 32), d14(lambda m, a: [(p, h, 1.8, dv) for p, dv in ((0, 6), (3, 0), (6, 0)) for h in voix(a, 57, 3)]), 56); M.motif(cr, L(8, 32), d14(lambda m, a: [(i / 2, voix(a, 76, 5)[(0, 2, 4, 1, 3, 2)[i % 6]], .8, 5 if i % 6 == 0 else -2) for i in range(16)]), 46); M.nappe(co, L(0, 14), 57, 3, 54); M.motif(co, [14], lambda m, a: [(0, h, 4, 0) for h in (57, 62, 66)] + [(4, h, 4, 0) for h in (56, 59, 64)], 54); M.nappe(co, L(15, 32), 57, 3, 56)
    M.motif(ba, L(0, 32), d14(lambda m, a: [(0, grave(a, 33), 2.7, 6), (3, grave(a, 33), 2.7, -4), (6, grave(a, 33) + (7 if '/' not in a else 0), 1.7, -2)]), 72); M.motif(ha, L(16, 24), lambda m, a: [(i / 2, h, 3, -i) for i, h in enumerate(voix(a, 62, 6))], 56); M.frappe(pe, L(4, 32), [(0, 76, 4), (3, 77, -2), (6, 77, 0), (7, 76, -8)], 44); M.frappe(pe, L(8, 32), [(k, 80 if k == 4 else 70, -6) for k in range(8)], 36)
    ta = M.piste('tambours', 117, 'tambour', 0, True); p2 = M.piste('perc-r', None, 'perc', 0, True); cp = M.piste('cordes-piquees', 48, 'accomp', -.3, True, 50); cu = M.piste('cor', 60, 'contre', .25, True, 80); b2 = M.piste('celli', 42, 'basse', 0, True, 50)
    M.frappe(ta, L(0, 32), [(0, 43, 12), (3, 48, 2), (6, 45, 4), (7, 52, -8)], 80); M.frappe(p2, L(0, 32), [(k / 2, 69, 6 if k in (0, 6, 12) else -8) for k in range(16)] + [(3, 54, 0), (6, 54, 4)], 52); M.motif(cp, L(0, 32), d14(lambda m, a: [(k, voix(a, 57, 3)[(0, 1, 2, 0, 1, 2, 0, 2)[k]], .5, 8 if k in (0, 3, 6) else -2) for k in range(8)]), 66)
    M.motif(cu, L(0, 32), d14(lambda m, a: [(0, voix(a, 57, 3)[1], 3.6, 2), (4, voix(a, 57, 3)[2], 3.6, 0)]), 68); M.motif(b2, L(0, 32), d14(lambda m, a: [(k, grave(a, 38), .8, 8 if k in (0, 3, 6) else -4) for k in (0, 1, 3, 4, 6, 7)]), 74); return M

def coeur(): # le cœur de la brume : la plainte de Brumaro en sol mineur; le courage monte, puis le thème de l'île arrive en majeur
    A = 'Gm Eb Bb F Gm Eb Cm D '; M = Morceau('ile-coeur', 100, 8, A + 'Eb F Gm Bb Eb F D D ' + 'Bb Gm Eb F Bb Dm Eb Bb ' + A, 19)
    vc = M.piste('violoncelle', 42, 'chant', -.1, reverbe=85); vl = M.piste('violons', 48, 'chant', .1, reverbe=80); ch = M.piste('choeur', 52, 'nappe', 0, reverbe=95); co = M.piste('cordes', 49, 'nappe', -.1, reverbe=85); pn = M.piste('piano', 0, 'accomp', .15, reverbe=75); ba = M.piste('contrebasse', 43, 'basse', 0, reverbe=60); cr = M.piste('cor', 60, 'chant', -.2, reverbe=80); bo = M.piste('boite', 10, 'contre', .35, reverbe=95)
    T1 = 'D5:3 C5:1 Bb4:4 | G4:4 Bb4:4 | D5:3 C5:1 D5:2 F5:2 | C5:8 | D5:3 C5:1 Bb4:2 D5:2 | G5:6 F5:2 | Eb5:3 D5:1 C5:4 | D5:4 A4:4'; T2 = 'G4:2 Bb4:2 Eb5:4 | F5:3 Eb5:1 C5:4 | Bb4:2 D5:2 G5:4 | F5:6 D5:2 | Eb5:2 G5:2 Bb5:4 | A5:3 G5:1 F5:4 | F#5:4 A5:4 | D5:8'; T3 = 'Bb4:3 C5:1 D5:2 F5:2 | G5:3 F5:1 D5:4 | Eb5:3 D5:1 C5:2 Bb4:2 | C5:6 F4:2 | Bb4:3 C5:1 D5:2 F5:2 | A5:3 G5:1 F5:4 | G5:2 Eb5:2 C5:3 A4:1 | Bb4:8'
    s22 = lambda f: lambda m, a: f(m, a) if m != 22 else [x for x in f(m, 'Eb') if x[0] < 4] + [x for x in f(m, 'F') if x[0] >= 4]
    M.chant(vc, 0, T1, 92, -1); M.chant(cr, 8, T2, 84, -1); M.chant(vl, 12, ' | '.join(T2.split(' | ')[4:]), 74); M.chant(vl, 16, T3, 86); M.chant(cr, 16, T3, 72, -1); M.chant(bo, 16, T3, 58, 1); M.chant(vl, 24, T1, 84); M.chant(vc, 24, T1, 80, -1)
    M.motif(pn, L(0, 32), s22(lambda m, a: [(i, h, 1.8, 6 if i == 0 else -i % 3) for i, h in enumerate([grave(a, 43)] + [voix(a, 55, 5)[k] for k in (0, 1, 2, 3, 2, 1, 2)])]), 60); M.motif(ba, L(0, 32), s22(lambda m, a: [(0, grave(a, 31), 3.8, 4), (4, grave(a, 31), 3.8, -4)]), 72); M.nappe(co, L(4, 22), 55, 3, 54); M.motif(co, [22], lambda m, a: [(0, h, 4, 0) for h in (55, 58, 63)] + [(4, h, 4, 0) for h in (57, 60, 65)], 54); M.nappe(co, L(23, 32), 55, 3, 56); M.nappe(ch, L(8, 22), 58, 3, 54); M.nappe(ch, L(23, 32), 58, 3, 60)
    ti = M.piste('timbales', 47, 'tambour', 0, True, 70); ta = M.piste('taiko', 116, 'tambour', 0, True); p2 = M.piste('perc-r', None, 'perc', 0, True); cp = M.piste('cordes-piquees', 48, 'accomp', .25, True, 45); tb = M.piste('trombones', 57, 'contre', -.3, True, 70); b2 = M.piste('celli', 42, 'basse', -.05, True, 50)
    M.motif(ti, L(0, 32), s22(lambda m, a: [(0, grave(a, 38), 1.5, 10), (6, grave(a, 38), .8, -4), (7, grave(a, 38), .8, 0)]), 78); M.motif(ti, [7, 15, 31], lambda m, a: [(k / 2, 38, .5, k * 4 - 14) for k in range(16)], 74); M.frappe(ta, L(0, 32), [(0, 45, 10), (3, 50, -6), (4, 47, 2), (6, 50, -2)], 78); M.frappe(p2, L(0, 32), [(k / 2, 69, 6 if k % 4 == 0 else -8) for k in range(16)], 46); M.frappe(p2, [0, 8, 16, 24], [(0, 49, 0)], 58)
    M.motif(cp, L(0, 32), s22(lambda m, a: [(k / 2, grave(a, 50) + (12 if k % 8 in (3, 6) else 0), .32, 8 if k % 4 == 0 else 0) for k in range(16)]), 66); M.motif(tb, L(0, 32), s22(lambda m, a: [(p, h, 3.4, 0) for p in (0, 4) for h in voix(a, 50, 2)]), 62); M.motif(b2, L(0, 32), s22(lambda m, a: [(k, grave(a, 36), .7, 8 if k % 4 == 0 else -4) for k in range(8)]), 76); return M

# ---------- les courtes fanfares ----------
def libre(): # une créature est libérée
    M = Morceau('ile-libre', 132, 8, 'C', 23); h = M.piste('harpe', 46, 'accomp', -.3, reverbe=80); g = M.piste('glock', 9, 'chant', .2, reverbe=85); f = M.piste('flute', 73, 'chant', 0, reverbe=70); c = M.piste('cordes', 48, 'nappe', 0, reverbe=70)
    M.motif(h, [0], lambda m, a: [(i / 4, x, 2, i * 2) for i, x in enumerate((60, 64, 67, 72, 76, 79, 84))], 66); M.motif(g, [0], lambda m, a: [(1.5, 79, 1, 0), (2, 84, 1, 2), (2.5, 88, 1, 4), (3, 91, 4, 8)], 80); M.motif(f, [0], lambda m, a: [(1.5, 79, .5, 0), (2, 84, .5, 0), (2.5, 88, .5, 4), (3, 91, 3.5, 6)], 74); M.motif(c, [0], lambda m, a: [(3, x, 4, 0) for x in (55, 60, 64, 67)], 60); return M
def ami(): # elle devient notre amie : le début du thème
    M = Morceau('ile-ami', 126, 8, 'C F C', 29); f = M.piste('flute', 73, 'chant', .1, reverbe=70); m1 = M.piste('marimba', 12, 'chant', -.2); c = M.piste('cordes', 48, 'nappe', 0, reverbe=70); h = M.piste('harpe', 46, 'accomp', -.35, reverbe=80); g = M.piste('glock', 9, 'contre', .35, reverbe=85); b = M.piste('basse', 32, 'basse'); p = M.piste('perc', None, 'perc')
    t = 'C5:1.5 D5:.5 E5:1 G5:1 A5:1.5 G5:.5 E5:2 | F5:1 A5:1 G5:1 D5:1 E5:1 F5:1 G5:1 B5:1 | C6:6 R:2'; M.chant(f, 0, t, 86); M.chant(m1, 0, t, 80); M.motif(c, [0, 1, 2], lambda m, a: [(p0, x, 4 if m < 2 else 7, 0) for p0, l in (((0, (52, 60, 67)), (4, (53, 57, 60))) if m == 0 else ((0, (53, 57, 60)), (4, (55, 59, 62))) if m == 1 else ((0, (52, 55, 60, 64)),)) for x in l], 60)
    M.motif(b, [0, 1, 2], lambda m, a: ([(0, 36, 3, 4), (4, 41, 3, 0)] if m == 0 else [(0, 41, 3, 0), (4, 43, 3, 0)] if m == 1 else [(0, 36, 6, 6)]), 76); M.motif(h, [1, 2], lambda m, a: [(4 + i / 2, x, 2, i) for i, x in enumerate((67, 71, 74, 79, 83, 86, 91, 95))] if m == 1 else [], 60); M.motif(g, [2], lambda m, a: [(0, 84, 2, 0), (1, 88, 2, 0), (2, 91, 2, 0), (3, 96, 4, 4)], 66); M.frappe(p, [0, 1], [(k, 70, 4 if k % 2 else -4) for k in range(8)], 50); M.frappe(p, [2], [(0, 49, 0)], 52); return M
def eveil(): # la nouvelle forme apparaît : roulement déjà passé, grand accord et thème aux cors
    M = Morceau('ile-eveil', 112, 8, 'C Am F C', 31); c = M.piste('cor', 60, 'chant', -.15, reverbe=75); t = M.piste('trompette', 56, 'chant', .15, reverbe=70); s = M.piste('cordes', 48, 'nappe', 0, reverbe=75); ch = M.piste('choeur', 52, 'nappe', 0, reverbe=95); h = M.piste('harpe', 46, 'accomp', -.4, reverbe=85); g = M.piste('glock', 9, 'contre', .4, reverbe=90); ti = M.piste('timbales', 47, 'tambour', 0, reverbe=70); b = M.piste('contrebasse', 43, 'basse'); p = M.piste('perc', None, 'perc', 0)
    x = 'C5:1.5 D5:.5 E5:1 G5:1 A5:1.5 G5:.5 E5:2 | A5:1.5 B5:.5 C6:2 B5:1 A5:1 G5:2 | A5:2 F5:2 G5:2 B5:2 | C6:7 R:1'; M.chant(c, 0, x, 90, -1); M.chant(t, 2, ' | '.join(x.split(' | ')[2:]), 80); M.nappe(s, [0, 1], 55, 4, 66); M.motif(s, [2, 3], lambda m, a: [(0, y, 4, 0) for y in (53, 57, 60, 65)] + [(4, y, 4, 0) for y in (55, 59, 62, 67)] if m == 2 else [(0, y, 7, 6) for y in (55, 60, 64, 67)], 68); M.nappe(ch, [0, 1], 60, 3, 62); M.motif(ch, [2, 3], lambda m, a: [(0, y, 4, 0) for y in (57, 60, 65)] + [(4, y, 4, 0) for y in (59, 62, 67)] if m == 2 else [(0, y, 7, 6) for y in (60, 64, 67)], 62)
    M.motif(h, [0, 3], lambda m, a: [(i / 4, y, 2, i) for i, y in enumerate((60, 64, 67, 72, 76, 79, 84, 88, 91))], 64); M.motif(g, [0, 3], lambda m, a: [(i / 2, y, 2, 0) for i, y in enumerate((84, 88, 91, 96))], 62); M.motif(ti, [0, 1, 2, 3], lambda m, a: [(0, 48, 2, 8)] if m == 0 else [(0, 45, 2, 0)] if m == 1 else [(k / 2, 43, .5, k * 4 - 20) for k in range(8, 16)] if m == 2 else [(0, 48, 3, 16)], 78); M.motif(b, [0, 1, 2, 3], lambda m, a: [(0, 36, 7, 0)] if m in (0, 3) else [(0, 33, 7, 0)] if m == 1 else [(0, 41, 3.8, 0), (4, 43, 3.8, 0)], 76); M.frappe(p, [0, 3], [(0, 49, 0)], 62); return M
MORCEAUX = {f.__name__: f for f in (camp, feu, eau, plante, glace, etoile, coeur)}; FANFARES = {f.__name__: f for f in (libre, ami, eveil)}
