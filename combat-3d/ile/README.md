# L'île des dompteurs (en construction)

Nouvelle aventure : on apprivoise des créatures élémentaires au lieu de les vaincre. Le calcul dépend de la **créature** choisie, pas d'une arme.
Le dossier est chargé seulement quand on y va (`ouvrirIle()` dans `index.html`). **L'onglet « Île » est caché** : l'ouvrir avec `index.html?ile` ou `__jeu.ouvrirIle()`.

| Fichier | Rôle |
|---|---|
| `calculs.js` | Les questions : 3 familles × 10 paliers (Feu = fractions, Eau = nombres décimaux, Plante = nombre manquant), images SVG et explications. Aucun affichage. |
| `creatures.js` | Familles (forces : Feu > Plante > Eau > Feu), sortes (petit, compagnon, gardien) et espèces. |
| `rencontre.js` | Règles d'une rencontre, expérience, amitié, collection (`etat.ile`, propre à chaque joueur). Aucun affichage. |
| `creature3d.js` | Modèles, flammes qui ondulent, gestes faits par code, brume, attaques, portraits. |
| `pattes.js` | Les créatures à quatre pattes : marche, regard, queue, bond, se dresser, faits par code sur le squelette de Tripo. |
| `dompteur.js` | Le personnage du joueur : `idle` et `walk` du squelette Mixamo, et par code : montrer la cible, joie, tristesse. |
| `ile.js`, `ile.css` | Le choix du personnage et du premier ami, le camp, la carte de l'île, la rencontre, le clavier. |
| `images/carte.webp` | La carte de l'île (16:9). Les points cliquables sont en % de l'image (`carte` dans `FAMILLES`, `LIEUX_FERMES`). |
| `modeles/` | Un fichier par créature. Famille Feu : les vrais modèles 3D. Eau et Plante : des reliefs, en attendant. |

## Les lieux
Six décors peints en 3 plans, comme ceux de l'aventure (`decors/<nom>-loin|moyen|proche.webp`, thèmes dans `THEMES` de `index.html`) : `plage` (camp), `lanternes` (Feu), `recif` (Eau), `jardin` (Plante), `aurores` (Glace) et `observatoire` (Étoile). Les deux derniers sont prêts, mais cachés par la brume sur la carte.
Les couleurs d'un lieu contrastent avec sa famille, et le violet est réservé à la brume du chaos. Images faites dans Gemini (prompts : `PROMPTS-ILE.md` du projet), fond uni retiré.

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
Il garde une seule texture (1024, WebP), le squelette, et ajoute `_onde` (0 à 1 par sommet) : ce qui ondule. `--onde feu` (par défaut) : les pointes rouges des flammes; `--onde haut` : le dessus de la tête (Eau, Plante); `--onde aucune`.
GLB de Tripo de 8 000 à 20 000 faces → 340 à 1 150 Ko. Le nom du fichier est celui de `modele` dans `creatures.js`; rien d'autre à changer.

- **Squelette** : petit = aucun; compagnon et gardien = quadrupède. `pattes.js` reconnaît les os par leur nom (`0_Left_Limb_0`, `Head_1`, `Tail_0`…), trouve les pattes d'en avant (les plus proches de la tête) et mesure l'avant du corps. Sans squelette reconnu, la créature sautille comme un petit.
- **Orientation** : le modèle regarde vers nous (+Z), le corps tourné vers la gauche, comme sur les images. Notre équipe est affichée en miroir.
- **Couleurs** : `LUMIERE` dans `creature3d.js` (part de la lumière du décor, part de lumière propre). Le Feu éclaire par lui-même, sinon le ciel du volcan le rend trop rouge.
- **Reliefs provisoires** : `python3 scripts/ile/gonfler_image.py image.png combat-3d/ile/modeles/Nom.json haut` gonfle une image sur fond blanc comme un coussin.

## À faire
Modèles 3D des familles Eau et Plante, familles Glace et Étoile (images prêtes, calculs à écrire), les modèles 3D des 2 dompteurs (`DOMPTEURS` dans `creatures.js` : les héros sans arme les remplacent; sauvé dans `etat.ile.dompteur`), navire à réparer, quartier des créatures au village, grimoire et trophées, sons propres à l'île.
