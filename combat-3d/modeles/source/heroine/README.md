# Les héros Tripo : la magicienne et le chevalier

`../../Heroine.json` (la magicienne) et `../../Chevalier.json` (le chevalier, 0.39.0) sont construits de la même façon, à partir de :

1. **Le modèle** : généré par Jean-François Désilets avec **Tripo AI** (image → modèle 3D, retopologie à ~19 000 triangles,
   squelette « Humanoïde » au préréglage **Mixamo**, texture 2k), exporté en GLB avec les animations Tripo :
   `idle`, `wait`, `walk`, `slash`/`chop`, `shoot`, `hit_to_body_01`, `defeat_03`, `dance_02`.
   Chevalier : `idle`, `wait`, `walk`, `hit_to_side`.
2. **Cinq animations Mixamo** (Adobe, gratuites; téléchargées en *FBX Binary, Without Skin, 30 i/s* sur le personnage par défaut) :
   *Sword And Shield Slash* → `coup_epee`, *Gunplay* → `tir`, *Sword And Shield Idle* → `garde`, *Victory* → `victoire` (les deux héros),
   *Sword And Shield Death* → `mort` (le chevalier; la magicienne garde `defeat_03` de Tripo).
   Les FBX ne sont pas dans le dépôt (la licence Mixamo permet de les utiliser dans un projet, pas de les redistribuer seuls).

## Refaire le fichier

```
python3 recibler.py magicienne.glb magicienne2.glb coup_epee=slash.fbx tir=gunplay.fbx garde=garde.fbx victoire=victoire.fbx mort=mort.fbx
python3 glb_vers_json.py magicienne2.glb ../../Heroine.json
```

- `fbxlire.py` lit un FBX binaire (squelette + courbes d'animation) sans logiciel externe.
- `recibler.py` recible chaque os par sa rotation dans le monde (mouvement de la source appliqué à la pose de repos de la cible).
  **Correction des mains** : la pose en T de Mixamo a les paumes vers le bas, celle de Tripo vers l'avant (≈ 104° d'écart).
  On compare un repère « anatomique » de la main (X vers les doigts, Y du petit doigt vers l'index) dans les deux poses de repos :
  la main reçoit toute la correction, le bras et l'avant-bras seulement la torsion autour de leur axe.
  Les hanches gardent seulement leur hauteur (animations sur place).
- `glb_vers_json.py` met le GLB en glTF JSON avec les données intégrées, comme les autres modèles du jeu.

Dans le jeu, `preparerTripo(nom)` (index.html) fait le reste pour chaque modèle de `MODELES_TRIPO` (taille des chapeaux mesurée sur la tête, : taille, poings fermés, fentes d'équipement, noms d'animations KayKit
(`ALIAS_HEROINE`), garde sans bouclier (`GardeLibre`).
