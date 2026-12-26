# Personnages et monstres Tripo à deux jambes

`tripo_vers_jeu.py` fait tout d'un coup : recible les animations (avec `../heroine/recibler.py`), met la texture en WebP, retire les os des doigts (le jeu leur donne une pose fixe) et les données inutiles, puis écrit le glTF JSON.

Dans Tripo : modèle H3.1, texture 2K, 15 000 à 20 000 faces, squelette *Humanoid* au préréglage *Mixamo*, export GLB **sans** animation.

```
python3 json2glb.py ../../Chevalier.json src-Chevalier.glb      # un fichier du jeu redevient un GLB, pour relire ses animations
python3 tripo_vers_jeu.py Grognak.glb ../../Grognak.json idle=src-Chevalier.glb#idle "touche=src-Crapaud.glb#touche"
```

`clip=source.glb#animation[début-fin]~x` : on garde un bout de l'animation, en secondes; `~x` ramène le dos, le cou et les jambes vers la pose de repos (0 : rien, 1 : immobile).

- **Mélusine** et **Grognak** (0.61.0) : animations du chevalier et de la magicienne. Le coup de marteau de Grognak n'est pas dans le fichier : `gestesMarteau` (index.html) le calcule au chargement.
- **Les 13 monstres à deux jambes** (0.62.0) : `idle`, `walk`, `coup_epee`, `touche` et `mourir` du Crapaud (`json2glb.py ../../Crapaud.json src-Crapaud.glb`).
- **Les 7 petits sans squelette** (0.62.0, 8 000 faces) : `python3 scripts/ile/alleger_modele.py Fantome.glb combat-3d/modeles/Fantome.json --onde aucune`. Leurs gestes sont calculés par le jeu.
