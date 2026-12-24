# L'île des dompteurs (en construction)

Nouvelle aventure : on apprivoise des créatures élémentaires au lieu de les vaincre. Le calcul dépend de la **créature** choisie, pas d'une arme.
Le dossier est chargé seulement quand on y va (`ouvrirIle()` dans `index.html`). **L'onglet « Île » est caché** : l'ouvrir avec `index.html?ile` ou `__jeu.ouvrirIle()`.

| Fichier | Rôle |
|---|---|
| `calculs.js` | Les questions : 3 familles × 10 paliers (Feu = fractions, Eau = nombres décimaux, Plante = nombre manquant), images SVG et explications. Aucun affichage. |
| `creatures.js` | Familles (forces : Feu > Plante > Eau > Feu), sortes (petit, compagnon, gardien) et espèces. |
| `rencontre.js` | Règles d'une rencontre, expérience, amitié, collection (`etat.ile`, propre à chaque joueur). Aucun affichage. |
| `creature3d.js` | Modèles, flammes qui ondulent, gestes faits par code, brume, attaques, portraits. |
| `ile.js`, `ile.css` | Le choix du premier ami, le camp, la rencontre, le clavier. |
| `modeles/` | Un fichier par modèle (`Braisille`, `Flaminou`, `GrandBrasier`). |

## Une rencontre
La créature sauvage est prise dans la **brume du chaos**. On choisit une de nos 3 créatures et on fait **son** calcul (sans chrono). Bonne réponse : elle dissipe de la brume
(×2 si sa famille est forte, +25 % par tour d'attente, +10 % par bonne réponse de suite). Puis la brume riposte sur le **courage** de l'équipe; une bonne réponse protège (30 % du coup).
L'intention de la brume est annoncée : souffle, élan (puis grosse rafale), repos. Brume à 0 : la créature est libre; après 1, 2 ou 3 rencontres (petit, compagnon, gardien) elle devient notre amie.
Défaite : rien n'est perdu, l'équipe garde son expérience. Chaque créature a un niveau (1 à 10); le joueur choisit le **palier** de ses calculs, jusqu'à son niveau.

## Vérifier
- `node scripts/tester-ile.mjs` : recalcule 120 000 réponses.
- `node scripts/simuler-ile.mjs` : équilibre (à 70 % de bonnes réponses, 8 à 9 rencontres sur 10 sont réussies).

## Ajouter un modèle de Tripo
```
cd scripts/ile && python3 alleger_modele.py modele.glb ../../combat-3d/ile/modeles/Flaminou.json
```
Il garde une seule texture (1024, WebP) et ajoute `_onde` (0 à 1 par sommet) : les pointes rouges ondulent, pas le visage ni les pattes. Yéti d'essai : 4,3 Mo → 1,9 Mo.
Les modèles actuels sont des **doublures** : l'image gonflée en relief (`gonfler_image.py`), et teintée en bleu ou en vert pour l'Eau et la Plante (`doublure` dans `creatures.js`).
Un vrai modèle du même nom remplace la doublure sans autre changement : il est tourné vers l'adversaire et ses animations sont lues (`idle` joue au repos).

## À faire
Modèles et noms des familles Eau et Plante, les 2 dompteurs, animations des quadrupèdes, navire à réparer, carte de l'île et ses décors, quartier des créatures au village, grimoire et trophées, sons propres à l'île.
