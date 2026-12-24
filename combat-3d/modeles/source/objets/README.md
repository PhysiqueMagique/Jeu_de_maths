# Objets Tripo (0.58.0)

Prompts des images : document du projet Claude « PROMPTS-OBJETS.md ». Exports GLB de Tripo, un seul maillage, environ 5 000 triangles.

| Modèle du jeu | Commande (à partir de ce dossier) |
|---|---|
| `CasqueMetal`, `CasqueCornes`, `Bouclier`, `Livre` | `python3 ../armes/arme_vers_json.py objet.glb ../../Nom.json 512` |
| `Coffre` | `python3 coffre_vers_json.py coffre.glb ../../Coffre.json 512` (coupe le couvercle et fabrique l'intérieur) |
| `Piece` | `node simplifier.mjs piece.glb piece_s.glb .2 .02`, puis `arme_vers_json.py piece_s.glb ../../Piece.json 256` |
| `Fleche` | `node simplifier.mjs fleche.glb fleche_s.glb .4 .01`, puis `arme_vers_json.py fleche_s.glb ../../Fleche.json 256` |

`simplifier.mjs` : `npm i @gltf-transform/core @gltf-transform/functions meshoptimizer` (dans un autre dossier que le dépôt).
Placement dans la main ou sur la tête : `REGLAGE_OBJETS` dans `index.html`.
