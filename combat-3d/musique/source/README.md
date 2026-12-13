# Musique du jeu

Les musiques sont composées en MIDI par `composer.py`, puis rendues avec FluidSynth et la banque de sons FluidR3_GM (licence MIT).

```bash
pip install mido
python3 composer.py                      # crée combat.mid, boss.mid, victoire.mid, defaite.mid
fluidsynth -ni -q -g 0.45 -r 44100 -F combat.wav /usr/share/sounds/sf2/FluidR3_GM.sf2 combat.mid
```

`combat` (ré mineur, 140 bpm, 32 mesures) et `boss` (do mineur, 152 bpm, 24 mesures) sont écrites deux fois de suite dans le MIDI :
on garde la 2e moitié du rendu (de la durée d'une boucle jusqu'à deux), qui contient la fin de la réverbération de la 1re, pour une boucle sans couture.
Ensuite : `ffmpeg -i combat_boucle.wav -af volume=1.6 -c:a libvorbis -q:a 4 combat.ogg` (volume 2.0 pour `victoire` et `defaite`).
