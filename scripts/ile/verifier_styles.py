"""Vérifie que chaque règle de combat-3d/ile/ile.css reste dans l'île. Le fichier est chargé dès la page d'accueil :
une règle comme « .ferme { position: absolute } » déplacerait les récompenses du grimoire et les étages du donjon.
Usage : python3 scripts/ile/verifier_styles.py   (depuis la racine du dépôt)"""
import re, sys
t = re.sub(r'/\*.*?\*/', '', open('combat-3d/ile/ile.css', encoding='utf-8').read(), flags=re.S)
OK = re.compile(r'#dansIle|:where\(#dansIle\) > |#uiIle|#encIle|\.ui-ile|\.encadre-ile|\.album-(ile|l)\b|:where\(#uiIle, #encIle\) ')
index = open('combat-3d/index.html', encoding='utf-8').read(); fautes = []; pile = []; pre = ''
def couper(s):
    p = 0; o = ''; r = []
    for c in s:
        p += (c in '([') - (c in ')]')
        if c == ',' and p == 0: r.append(o); o = ''
        else: o += c
    return r + [o]
for c in t:
    if c == '{':
        tete = pre.strip(); pre = ''; cles = any(x == 'cles' for x in pile)
        if tete.startswith('@keyframes'):
            pile.append('cles'); nom = tete.split()[1]
            if not nom.startswith('ile-'): fautes.append(tete + ' : le nom doit commencer par ile-')
        else:
            pile.append('r')
            if not tete.startswith('@') and not cles: fautes += [x.strip() for x in couper(tete) if not OK.match(x.strip())]
    elif c == '}': pile.pop(); pre = ''
    elif c == ';': pre = ''
    else: pre += c
print('\n'.join(fautes) or 'Tous les styles restent dans l’île.'); sys.exit(bool(fautes))
