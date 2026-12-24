# L'île des dompteurs (en construction)

Nouvelle aventure : on apprivoise des créatures élémentaires au lieu de les vaincre. Le calcul dépend de la **créature** choisie, pas d'une arme.
Le dossier est chargé seulement quand on y va (`ouvrirIle()` dans `index.html`). **L'onglet « Île » est caché** : l'ouvrir avec `index.html?ile` ou `__jeu.ouvrirIle()`.

| Fichier | Rôle |
|---|---|
| `calculs.js` | Les questions : 5 familles × 10 paliers (Feu = fractions, Eau = nombres décimaux, Plante = nombre manquant, Glace = nombres négatifs, Étoile = pourcentages), images SVG et explications. Aucun affichage. |
| `enigmes.js` | Les 5 énigmes (une par lieu) et les problèmes du feu de camp, 10 niveaux chacun. Aucun affichage. |
| `creatures.js` | Familles (chacune est forte contre deux autres, `bat`), sortes (petit, compagnon, gardien) et les 15 espèces. |
| `progres.js` | La sauvegarde (`etat.ile`, propre à chaque joueur), les niveaux, les perles, les essences, l'amitié, les talents, la boutique, les cercles et le navire, les bonus du village (`bonusDe`). Aucun affichage. |
| `expedition.js` | Les 6 étapes d'une expédition, les chemins, les gains. L'expédition en cours est dans `etat.ile.expedition` : on la reprend n'importe quand. Aucun affichage. |
| `rencontre.js` | Règles d'une rencontre (`REGLES`), force et courage. Aucun affichage. |
| `camp.js` | Les pages du camp : équipe, boutique, talents. `prix(v)` écrit une somme en perles. |
| `enigmes-vue.js` | L'affichage des énigmes : deux essais, puis la solution. |
| `cinematique.js` | Les cinématiques : tableaux peints où la caméra se promène, scènes en 3D, texte, bouton « Passer ». `ARRIVEE` : l'histoire de la première visite. `ENVOL` : le navire réparé (2), puis magnifique (3), avec l'équipe et le personnage du joueur. |
| `creature3d.js` | Modèles, flammes qui ondulent, gestes faits par code, brume, attaques, portraits. |
| `pattes.js` | Les créatures à quatre pattes : marche, regard, queue, bond, se dresser, trompe (Mammogivre) et ailes (Stellagon), faits par code sur le squelette de Tripo. |
| `dompteur.js` | Le personnage du joueur : `idle` et `walk` du squelette Mixamo, et par code : montrer la cible, joie, tristesse. Modèles : `modeles/Dompteuse.json`, `modeles/Dompteur.json`. |
| `navire.js` | Le navire volant en 3D : il flotte derrière le camp dès la première réparation, et traverse le ciel au départ d'une expédition. Modèles : `modeles/NavireRepare.json`, `modeles/NavireMagnifique.json`. |
| `ile.js`, `ile.css` | Le choix du personnage et du premier ami, la carte, le navire, l'expédition (marche, chemins, rencontre, énigme, feu de camp, coffre), le clavier. |
| `images/carte.webp` | La carte de l'île (16:9). Les points cliquables sont en % de l'image (`carte` dans `FAMILLES`). |
| `modeles/` | Un fichier par créature : les 15 modèles 3D de Tripo, allégés. |

## Les lieux
Six décors peints en 3 plans, comme ceux de l'aventure (`decors/<nom>-loin|moyen|proche.webp`, thèmes dans `THEMES` de `index.html`) : `plage` (camp), `lanternes` (Feu), `recif` (Eau), `jardin` (Plante), `aurores` (Glace) et `observatoire` (Étoile). Les deux derniers sont cachés par la brume jusqu'à ce que 3 et 5 amis soient au camp (`amis` dans `FAMILLES`, fonction `ouvert`); l'écran de fin annonce que la brume se lève.
Les couleurs d'un lieu contrastent avec sa famille, et le violet est réservé à la brume du chaos. Images faites dans Gemini (prompts : `PROMPTS-ILE.md` du projet), fond uni retiré.

## Une rencontre
La créature sauvage est prise dans la **brume du chaos**. On choisit une de nos 3 créatures et on fait **son** calcul (sans chrono). Bonne réponse : elle dissipe de la brume
(×2 si sa famille est forte : Feu > Plante, Glace; Eau > Feu, Étoile; Plante > Eau, Étoile; Glace > Eau, Plante; Étoile > Feu, Glace, +25 % par tour d'attente, +10 % par bonne réponse de suite). Puis la brume riposte sur le **courage** de l'équipe; une bonne réponse protège (30 % du coup).
L'intention de la brume est annoncée : souffle, élan (puis grosse rafale), repos. Brume à 0 : la créature est libre; après 1, 2 ou 3 rencontres (petit, compagnon, gardien) elle devient notre amie.
La créature qui vient de jouer est **essoufflée** au tour suivant (−35 %) : mieux vaut varier les calculs.
Défaite : rien n'est perdu, on garde tout ce qu'on a gagné; il manque seulement le coffre de la fin.

## La boucle (24 déc. 2026, plan : `PLAN-ILE-PROGRESSION.md` du projet)
- **Expédition** : un lieu, un niveau de 1 à 10, 6 étapes : rencontre, choix entre deux chemins, énigme, feu de camp, choix entre deux chemins, finale (le gardien aux niveaux 5 et 10), puis le coffre. Le courage suit d'une étape à l'autre.
- **Difficulté** : le niveau du lieu fixe le palier des calculs, sans dépasser le niveau atteint dans le lieu de la famille de chaque créature. Le niveau de la créature (1 à 50) fixe seulement sa force.
- **Gains** : perles (un seul nombre, en perles d'écume : 10 = 1 de lune, 100 = 1 de soleil), essences par famille, expérience (la moitié pour les amis restés au camp), niveaux du dompteur (1 à 30, un point de talent chacun, sauf 3 et 15 : une place de jouet).
- **Dépenses** : équipement (4 × 5 niveaux), jouets (5 × 3), friandises, navire (ouvre les niveaux 4 à 6, puis 7 à 10, quand 4 lieux sur 5 sont finis). Les essences serviront à l'éveil des créatures et aux habitats du village.
- **Village** : les 6 bâtiments aident aussi les dompteurs (`M.batiments()` → `bonusDe`).
- **Première expédition** : on revoit le même petit à la fin, il devient le deuxième ami. Une équipe incomplète a moins de brume et plus de courage.

## Glace et Étoile
- Glace : la touche « − » remplace la virgule au clavier; elle met ou enlève le signe. Les images ne montrent que le départ; `corrige` (dans `calculs.js`) est l'image de l'explication, avec la flèche.
- Étoile : un ciel de 100 cases, puis une barre de 0 % à 100 %.

## La cinématique de l'arrivée
Jouée à la première visite (`etat.ile.histoire`), et sur demande : page « Qui es-tu? », « Revoir l'histoire ». 7 scènes, environ une minute; un clic, Entrée ou la barre d'espace passe à la suite, Échap la termine.
Une histoire est une simple liste de scènes (voir le début de `cinematique.js`) : la grande finale utilisera le même moteur, avec `images/histoire/brumaro-seul` et `fete` (prêtes, pas encore utilisées).
Les tableaux font 1344 × 756. `ile-matin` et `ile-brume` ont le même cadrage : la brume descend de l'un à l'autre.

## Le navire
À la réparation (`pageEnvol` dans `ile.js`), la cinématique `ENVOL[cercle]` joue, puis la carte s'ouvre; si le joueur la passe, un petit résumé dit quels niveaux sont ouverts. Un tableau peut avoir un `vol` : l'image du navire qui le traverse. GLB de Tripo sans squelette : `python3 scripts/ile/alleger_modele.py Navire-repare.glb combat-3d/ile/modeles/NavireRepare.json --onde aucune`.

## Vérifier
- `node scripts/tester-ile.mjs` : recalcule 200 000 réponses.
- `node scripts/tester-enigmes.mjs` : vérifie 140 000 énigmes et problèmes.
- `node scripts/ile/simuler-boucle.mjs` : durée et équilibre avec les vraies règles (à 70 % de bonnes réponses : la fin du niveau 10 après environ 62 expéditions, 1 repli).

## Ajouter un modèle de Tripo
```
cd scripts/ile && python3 alleger_modele.py modele.glb ../../combat-3d/ile/modeles/Flaminou.json
```
Il garde une seule texture (1024, WebP), le squelette, et ajoute `_onde` (0 à 1 par sommet) : ce qui ondule. `--onde feu` (par défaut) : les pointes rouges des flammes; `--onde haut` : le dessus de la tête (Eau, Plante); `--onde aucune`.
GLB de Tripo de 8 000 à 20 000 faces → 340 à 1 150 Ko. Le nom du fichier est celui de `modele` dans `creatures.js`; rien d'autre à changer.

- **Squelette** : petit = aucun; compagnon et gardien = quadrupède. `pattes.js` reconnaît les os par leur nom (`0_Left_Limb_0`, `Head_1`, `Tail_0`…), trouve les pattes d'en avant (les plus proches de la tête) et mesure l'avant du corps. Sans squelette reconnu, la créature sautille comme un petit.
- **Squelettes refaits** : les noms d'os de Tripo sont trompeurs (la queue d'Écurfeuille s'appelle « Head », une patte d'Astrenard n'a qu'un os). `scripts/ile/squelettes.py` décrit, pour chaque créature, quelles zones de Tripo vont à quel os; `alleger_modele.py` refait alors un squelette propre (4 pattes de 3 os, bassin, poitrine, cou, tête, queue, et au besoin trompe et ailes). Les modèles de Feu gardent celui de Tripo.
- **Ondulation utilisée** : `haut` pour l'Eau, la Plante et l'Étoile (`--sauf-or` pour les cornes de Stellagon); `aucune` pour Tortulagon et la Glace.
- **Orientation** : le modèle regarde vers nous (+Z), le corps tourné vers la gauche, comme sur les images. Notre équipe est affichée en miroir.
- **Couleurs** : `LUMIERE` dans `creature3d.js` (part de la lumière du décor, part de lumière propre). Le Feu éclaire par lui-même, sinon le ciel du volcan le rend trop rouge.
- **Reliefs provisoires** : `python3 scripts/ile/gonfler_image.py image.png combat-3d/ile/modeles/Nom.json haut` gonfle une image sur fond blanc comme un coussin.

## Images prêtes, pas encore utilisées
Faites dans Gemini le 24 déc. 2026, détourées par `python3 scripts/ile/decouper_planches.py dossier_des_originaux` (prompts : `PROMPTS-ILE.md` du projet).
- `decors/quartier-loin|moyen|proche.webp` : le quartier des créatures au village (l'île à l'horizon). `decors/coeur-loin|moyen|proche.webp` : la grande finale, « le cœur de la brume » (5 pierres dressées, un cristal par famille). Thèmes à ajouter dans `THEMES` et `DECORS_PEINTS`.
- `images/embleme-<famille>`, `images/friandise-<famille>`, `images/essence-<famille>` : `feu`, `eau`, `plante`, `glace`, `etoile`. `images/perle`.
- Déjà utilisées : perles, essences, médailles, jouets, friandises, équipement, talents. `images/perle-ecume|lune|soleil` sont faites par code à partir de `perle`. `images/navire-1` : l'épave; `navire-2` et `navire-3` : les mêmes navires qu'en 3D, détourés par `scripts/ile/decouper_navires.py`.
- `images/etape-rencontre|enigme|camp|coffre|gardien` : le sentier de l'expédition (utilisées). `images/objet-*` (braise, graine, cloche, luge, drapeau, étoiles, coffres, feu de camp) et `images/embleme-vapeur|maree|comete|perceneige|eveil` : prêtes, pas encore utilisées.
- `images/amitie-<rang>` : `pierre`, `bronze`, `argent`, `or`, `cristal`. `images/jouet-<nom>` : `ballon`, `coussin`, `bol`, `brosse`, `cheval`.
- `images/equipement-<pièce>` : `lunettes`, `foulard`, `sacoche`, `bottes`. `images/talent-<nom>` : `courage`, `bouclier`, `releve`, `elan`, `efficace`, `serie`, `perles`, `essences`, `scintillante`. `images/badge-dompteur` : le niveau du dompteur.
- `images/album` : l'album ouvert, fond de la page des créatures dans le grimoire.

## À faire
Éveil des créatures (nouvelles formes 3D, payées en essences), grande finale au cœur de la brume, compagnon du héros et renfort du héros, demandes du camp, quartier des créatures au village, grimoire et trophées, sons propres à l'île.

### Refaire un dompteur
Le GLB de Tripo (squelette Mixamo, sans animation) reçoit le repos et la marche d'un héros, puis il est allégé :
`python3 combat-3d/modeles/source/heroine/recibler.py Dompteuse.glb d2.glb "idle=magicienne.glb#idle" "walk=magicienne.glb#walk"`, puis `python3 scripts/ile/alleger_modele.py d2.glb combat-3d/ile/modeles/Dompteuse.json --onde aucune` (le dompteur : `chevalier.glb`).

## Images de référence des prochaines créatures
`references/ile/` à la racine du dépôt (hors de l'application) : 23 formes éveillées, 10 nouvelles espèces, 4 rares et Brumaro.
