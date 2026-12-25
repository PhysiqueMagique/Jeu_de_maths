# Musique du jeu

Les musiques sont composées en MIDI par `composer.py`, puis rendues avec FluidSynth et la banque de sons FluidR3_GM (licence MIT).

```bash
pip install mido
python3 composer.py                      # toutes : combat boss victoire defaite (par défaut)
python3 composer.py accueil vestiaire forge talents   # ou seulement celles qu'on nomme
fluidsynth -ni -q -g 0.45 -r 44100 -F combat.wav /usr/share/sounds/sf2/FluidR3_GM.sf2 combat.mid
```

`combat` (ré mineur, 140 bpm, 32 mesures) et `boss` (do mineur, 152 bpm, 24 mesures) sont écrites deux fois de suite dans le MIDI :
on garde la 2e moitié du rendu (de la durée d'une boucle jusqu'à deux), qui contient la fin de la réverbération de la 1re, pour une boucle sans couture.
Ensuite : `ffmpeg -i combat_boucle.wav -af volume=1.6 -c:a libvorbis -q:a 4 combat.ogg` (volume 2.0 pour `victoire` et `defaite`).

Boucles des pages (0.22.0) : `accueil` (do majeur, 96 bpm, 24 mesures, volume 1.8), `vestiaire` (sol majeur, 100 bpm, 24 mesures, 1.7),
`forge` (la mineur, 116 bpm, 16 mesures, enclume = triangle + agogo, 2.2), `talents` (mi mineur, 76 bpm, 16 mesures, nappes et célesta, 1.3).
`magasin` (fa majeur, 120 bpm, 24 mesures, marimba, clarinette, basson, volume 2.0) en 0.23.0.
`sorciere` (ré mineur harmonique, 88 bpm, 16 mesures, basson, pizzicati, célesta, chœur, volume 2.1) en 0.30.0.

## L'île des dompteurs
Écrite dans `composer_ile.py` (7 boucles et 3 fanfares), rendue et mixée par `rendre_ile.py` :

```bash
apt install fluidsynth fluid-soundfont-gm && pip install mido numpy scipy soundfile pyloudnorm
python3 rendre_ile.py            # tout (environ 2 minutes)
python3 rendre_ile.py feu glace  # ou seulement celles qu'on nomme
```

| Musique | Lieu | Tonalité, tempo, mesure | Couleur |
|---|---|---|---|
| `ile-camp` | plage | do majeur, 96, 4/4 | guitare, marimba, flûte : le thème de l'île au complet |
| `ile-feu` | lanternes | mi mineur, 104, 4/4 | kalimba, clarinette, violoncelle |
| `ile-eau` | récif | fa majeur, 6/8 | harpe, vibraphone |
| `ile-plante` | jardin | sol majeur, 144, 3/4 | hautbois, pizzicati, basson |
| `ile-glace` | aurores | si mineur, 72, 4/4 | boîte à musique, chœur, violoncelle |
| `ile-etoile` | observatoire | la majeur (lydien), 92, 4/4 en 3 + 3 + 2 | vibraphone, ocarina, cristaux |
| `ile-coeur` | cœur de la brume | sol mineur puis si bémol majeur, 100, 4/4 | violoncelle, cors, le thème de l'île à la fin |

`…-r.ogg` : la couche des rencontres (même durée, au même échantillon près). Chaque piste est rendue seule, mise à un niveau **mesuré** selon son rôle (`NIVEAU` : mélodie, accompagnement, nappe, basse, tambours), puis mixée : -17,5 LUFS pour la base, comme les autres musiques du jeu.
