# Armes Tripo

1. Modèle Tripo d'une arme debout, sans rig, export GLB (prompts : voir la conversation « Prompts-armes »).
2. `python3 arme_vers_json.py arme.glb ../../NomArme.json 512` : glTF JSON léger (positions, normales, UV, texture de couleur 512).
3. Dans `index.html` : `REGLAGE_ARMES` (arme KayKit de référence, milieu du manche, longueur) et `MODELES_ARMES` (palier de forge).
   Trouver le milieu du manche : profil de largeur selon la hauteur (le manche est la partie étroite entre le pommeau et la garde).
