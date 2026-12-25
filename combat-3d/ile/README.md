# L'île des dompteurs (0.60.0)

Nouvelle aventure : on apprivoise des créatures élémentaires au lieu de les vaincre. Le calcul dépend de la **créature** choisie, pas d'une arme.
Le module est chargé au besoin (`chargerIle()` dans `index.html`) : l'île elle-même, le quartier des créatures, l'album, le compagnon du héros et la page d'accueil. L'onglet « Île » est visible pour **tous les profils, dès le début** (décision de JF, 24 déc. 2026).

| Fichier | Rôle |
|---|---|
| `calculs.js` | Les questions : 5 familles × 10 paliers (Feu = fractions, Eau = nombres décimaux, Plante = nombre manquant, Glace = nombres négatifs, Étoile = pourcentages) et 4 unions × 10 paliers pour les créatures rares (conversions), images SVG et explications. Aucun affichage. |
| `enigmes.js` | Les 5 énigmes (une par lieu) et les problèmes du feu de camp, 10 niveaux chacun. Aucun affichage. |
| `creatures.js` | Familles (chacune est forte contre deux autres, `bat`), sortes (petit, compagnon, gardien, rare), les 29 espèces avec leur forme éveillée, les unions (`UNIONS`) et Brumaro. `modeleDe`, `nomDe`, `motsDe` (id, éveillée?) donnent la bonne forme; `forte(a, b)` : la famille a est forte contre b. |
| `progres.js` | La sauvegarde (`etat.ile`, propre à chaque joueur), les niveaux, les perles, les essences, l'amitié, les talents, la boutique, les cercles et le navire, les bonus du village (`bonusDe`). Aucun affichage. |
| `expedition.js` | Les 6 étapes d'une expédition, les chemins, les gains. L'expédition en cours est dans `etat.ile.expedition` : on la reprend n'importe quand. Aucun affichage. |
| `rencontre.js` | Règles d'une rencontre (`REGLES`), force et courage. Aucun affichage. |
| `camp.js` | Les pages du camp : équipe, boutique, talents. `prix(v)` écrit une somme en perles. |
| `enigmes-vue.js` | L'affichage des énigmes : deux essais, puis la solution. |
| `cinematique.js` | Les cinématiques : tableaux peints où la caméra se promène, scènes en 3D, texte, bouton « Passer ». `ARRIVEE` : l'histoire de la première visite. `ENVOL` : le navire réparé (2), puis magnifique (3), avec l'équipe et le personnage du joueur. |
| `creature3d.js` | Modèles, flammes qui ondulent, gestes faits par code, brume, attaques, portraits. |
| `pattes.js` | Les créatures à quatre pattes : marche, regard, queue, bond, se dresser, trompe (Mammogivre) et ailes (Stellagon), faits par code sur le squelette de Tripo. |
| `quartier.js` | Les habitats du village : les créatures s'y promènent, un clic les caresse, et l'une d'elles pose la **question du jour** (1, 2 ou 3 essences selon le niveau de l'habitat). |
| `album.js` | L'album : un grand livre, une double page par famille et une pour les rares. S'ouvre depuis le grimoire et le camp. |
| `compagnon.js` | Le compagnon du héros : qui peut suivre le héros, et l'effet de chaque famille. L'affichage et les effets sur le combat sont dans `index.html`. |
| `sons.js` | La voix de chaque créature (29 espèces et Brumaro), les attaques des 5 familles, la brume, les pas, les cristaux : tout est synthétisé (Web Audio), sans fichier. Ne dépend de rien d'autre. Dans le jeu : `son('cri', id, humeur, { eveil, force, pan })`, humeurs `salut`, `triste`, `attaque`, `touche`, `joie`. |
| `dompteur.js` | Le personnage du joueur : `idle` et `walk` du squelette Mixamo, et par code : montrer la cible, joie, tristesse. Modèles : `modeles/Dompteuse.json`, `modeles/Dompteur.json`. |
| `navire.js` | Le navire volant en 3D : il flotte derrière le camp dès la première réparation, et traverse le ciel au départ d'une expédition. Modèles : `modeles/NavireRepare.json`, `modeles/NavireMagnifique.json`. |
| `ile.js`, `ile.css` | Le choix du personnage et du premier ami, la carte, le navire, l'expédition (marche, chemins, rencontre, énigme, feu de camp, coffre), le clavier. |
| `images/carte.webp` | La carte de l'île (16:9). Les points cliquables sont en % de l'image (`carte` dans `FAMILLES`). |
| `modeles/` | Un fichier par forme : 55 créatures (25 espèces, 25 formes éveillées, 4 rares, Brumaro), 2 dompteurs, 2 navires. **Chargés au besoin** (`O.assurer`), 18 gardés en mémoire. |
| `images/portraits/` | Un portrait par forme (192 × 192), refait par `scripts/ile/portraits.py` : les listes s'affichent sans charger de modèle. |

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
- **Dépenses** : équipement (4 × 5 niveaux), jouets (5 × 3), friandises, navire (ouvre les niveaux 4 à 6, puis 7 à 10, quand 4 lieux sur 5 sont finis). Les essences servent à l'éveil des créatures et aux habitats du village (la boutique en vend : `PRIX_ESSENCE`).
- **Village** : les 6 bâtiments aident aussi les dompteurs (`M.batiments()` → `bonusDe`).
- **Première expédition** : on revoit le même petit à la fin, il devient le deuxième ami. Une équipe incomplète a moins de brume et plus de courage.

## La musique et les sons
- **Une musique par lieu** : `ile-camp` (camp, carte, cinématiques), `ile-feu`, `ile-eau`, `ile-plante`, `ile-glace`, `ile-etoile`, `ile-coeur` (finale). De 74 à 83 secondes, bâties sur un même thème. Sources et rendu : `musique/source/composer_ile.py` et `rendre_ile.py`.
- **La couche des rencontres** : chaque lieu a un deuxième fichier (`…-r.ogg`, tambours, basses, contrechants) de la même durée, joué en même temps mais muet. `M.coucheMusique(v)` le fait entrer au début d'une rencontre et sortir quand la créature est libre. Dans la finale, il monte à chaque cristal allumé.
- **Fanfares** : `ile-libre`, `ile-ami`, `ile-eveil` (`jingle` baisse la musique pendant ce temps). `victoire` est gardée pour les gardiens et la finale.
- Une boucle décodée prend 28 Mo en mémoire : `oublierMusiques` ne garde que celles du lieu et du camp.
- **Voix** : une ligne par espèce dans `VOIX` (hauteur, taille de la bouche, souffle, syllabes). La forme éveillée a la même voix, plus grave et plus longue. Trois voix à la fois au plus (`cri` dans `creature3d.js`).
- Après avoir changé une voix : `python3 scripts/ile/mesurer-sons.py` donne la correction à mettre dans `NIVEAU_VOIX` pour que toutes s'entendent aussi bien.

## L'éveil
Une amie assez forte prend une nouvelle forme, payée en essences de sa famille (`SORTES[…].eveil`) : petit niveau 15 et 15 essences, compagnon 25 et 25, gardien 35 et 40. Force +20 % (`FORCE_EVEIL`), mêmes calculs. Le bouton est dans la fiche du camp; `pageEveil` joue la transformation. Dans la sauvegarde : `creatures[id].eveil`.
À partir du niveau 7, une amie qu'on recroise peut être éveillée.

## Les créatures rares
Vaporel (Feu + Eau : fraction ↔ virgule), Lunamarée (Eau + Étoile : virgule ↔ pourcentage), Comélion (Étoile + Feu : pourcentage ↔ fraction), Perceneige (Plante + Glace : nombre manquant sous zéro).
On les croise à partir du niveau 7, dans les lieux de leurs deux familles, sur un des deux chemins (`rare` dans `expedition.js`). Trois rencontres pour les apprivoiser; elles donnent des essences de leurs deux familles. Leur palier de calcul suit le moins avancé des deux lieux (`niveauNotion`).
Les 10 nouvelles espèces arrivent au niveau 2 (petits) et 3 (compagnons) : champ `des`.

## La finale : le cœur de la brume
Ouverte quand le niveau 10 est réussi dans 4 lieux (`finalePrete`), au sommet de la carte. Une seule grande rencontre avec Brumaro, un ourson de nuage : **5 voiles, un par famille**. À chaque voile, la brume change de famille et les trois calculs sont ceux de cette famille; l'équipe reprend 18 % de courage. Un cristal allumé le reste (`col.voiles`), même si on doit rentrer.
Cinématiques `AVANT_COEUR` et `FIN`. Ensuite, Brumaro habite au camp; on peut revoir la fin ou rejouer la finale. Dans la sauvegarde : `voiles`, `finale`.

## La tempête sans fin
Après la finale (`creerTempete` dans `expedition.js`). Des vagues de plus en plus fortes (`niveauVague`), un nouveau lieu toutes les 5 vagues, avec un feu de camp. L'équipe reprend un peu de souffle entre deux vagues. Le record est gardé (`col.tempete`), et la page montre celui de chaque joueur de la maison. Vague médiane simulée : 13 à 24 juste après la finale, 34 à 44 avec tout au maximum.

## Les demandes du camp
Trois demandes à la fois dès la première expédition (`DEMANDES` dans `progres.js`, 8 types). Elles avancent toutes seules pendant qu'on joue; « Recevoir » donne des perles, 2 essences et 1 d'amitié. On peut en changer une.

## Les créatures scintillantes
Une amie qui a la médaille de cristal change de couleur et scintille (`TEINTES` dans `creature3d.js`). Un bouton de sa fiche lui rend sa première couleur (`creatures[id].brille`). Les portraits suivent avec un filtre CSS (`O.filtre`). La créature sauvage, elle, garde toujours ses couleurs.

## L'entraide entre les héros et les créatures
- **Le renfort** (sur l'île) : une fois par expédition, le héros du vestiaire arrive. On fait le calcul de **son arme**; s'il est juste, il enlève de 10 à 30 % de la brume, selon le niveau d'aventure atteint (`RENFORT` dans `index.html`).
- **Le compagnon** (dans l'aventure et au donjon) : un **petit** avec la médaille d'argent suit le héros (`etat.compagnon`, case « Compagnon » du vestiaire). Une fois par région, bouton ou touche C : Feu brûle, Eau soigne, Plante arrête 1 à 3 coups, Glace fige les monstres, Étoile rend la prochaine attaque critique. Plus fort avec les médailles d'or et de cristal.

## Le quartier des créatures
Deuxième rue du village (`SITES_QUARTIER` dans `index.html`) : 5 habitats et le navire. Le village est commun à la maison : chacun peut donner ses essences et ses pièces (`COUT_HAB`). Chaque habitat aide **les héros de tout le monde** (`HABITATS`) : dégâts, soin de la fontaine, PV regagnés, temps, expérience.
Images : `python3 scripts/ile/decouper_habitats.py`.

## Glace et Étoile
- Glace : la touche « − » remplace la virgule au clavier; elle met ou enlève le signe. Les images ne montrent que le départ; `corrige` (dans `calculs.js`) est l'image de l'explication, avec la flèche.
- Étoile : un ciel de 100 cases, puis une barre de 0 % à 100 %.

## La cinématique de l'arrivée
Jouée à la première visite (`etat.ile.histoire`), et sur demande : page « Qui es-tu? », « Revoir l'histoire ». 7 scènes, environ une minute; un clic, Entrée ou la barre d'espace passe à la suite, Échap la termine.
Une histoire est une simple liste de scènes (voir le début de `cinematique.js`) : la grande finale utilise le même moteur.
Les tableaux font 1344 × 756. `ile-matin` et `ile-brume` ont le même cadrage : la brume descend de l'un à l'autre.

## Le navire
À la réparation (`pageEnvol` dans `ile.js`), la cinématique `ENVOL[cercle]` joue, puis la carte s'ouvre; si le joueur la passe, un petit résumé dit quels niveaux sont ouverts. Un tableau peut avoir un `vol` : l'image du navire qui le traverse. GLB de Tripo sans squelette : `python3 scripts/ile/alleger_modele.py Navire-repare.glb combat-3d/ile/modeles/NavireRepare.json --onde aucune`.

## Vérifier
- `node scripts/tester-ile.mjs` : recalcule 360 000 réponses.
- `node scripts/tester-enigmes.mjs` : vérifie 140 000 énigmes et problèmes.
- `node scripts/ile/simuler-boucle.mjs` : durée et équilibre avec les vraies règles (à 70 % de bonnes réponses : finale vers la 62e expédition, premier éveil vers la 15e, tout terminé vers la 133e, 1 repli).

## Ajouter un modèle de Tripo
```
cd scripts/ile && python3 alleger_modele.py modele.glb ../../combat-3d/ile/modeles/Flaminou.json
```
Il garde une seule texture (1024, WebP), le squelette, et ajoute `_onde` (0 à 1 par sommet) : ce qui ondule. `--onde feu` (par défaut) : les pointes rouges des flammes; `--onde haut` : le dessus de la tête (Eau, Plante); `--onde aucune`.
GLB de Tripo de 8 000 à 20 000 faces → 340 à 1 150 Ko. Le nom du fichier est celui de `modele` dans `creatures.js`; rien d'autre à changer.

- **Squelette** : petit = aucun; compagnon et gardien = quadrupède. `pattes.js` reconnaît les os par leur nom (`0_Left_Limb_0`, `Head_1`, `Tail_0`…), trouve les pattes d'en avant (les plus proches de la tête) et mesure l'avant du corps. Sans squelette reconnu, la créature sautille comme un petit.
- **Squelette automatique** : `--squelette auto` (`squelettes_auto.py`) trouve les pattes par la forme, puis range les zones de Tripo en tête, queue, ailes… Utilisé pour les 23 quadrupèdes du 24 déc. au soir. `AILLEURS`, `AVANT` et `DERRIERE` y corrigent les cas particuliers.
- **Squelettes refaits à la main** (les premiers) : les noms d'os de Tripo sont trompeurs (la queue d'Écurfeuille s'appelle « Head », une patte d'Astrenard n'a qu'un os). `scripts/ile/squelettes.py` décrit, pour chaque créature, quelles zones de Tripo vont à quel os; `alleger_modele.py` refait alors un squelette propre (4 pattes de 3 os, bassin, poitrine, cou, tête, queue, et au besoin trompe et ailes). Les modèles de Feu gardent celui de Tripo.
- **Après un nouveau modèle** : refaire les portraits (`python3 scripts/ile/portraits.py`, avec un serveur à la racine).
- **Ondulation utilisée** : `haut` pour l'Eau, la Plante et l'Étoile (`--sauf-or` pour les cornes de Stellagon); `aucune` pour Tortulagon et la Glace.
- **Orientation** : le modèle regarde vers nous (+Z), le corps tourné vers la gauche, comme sur les images. Notre équipe est affichée en miroir.
- **Couleurs** : `LUMIERE` dans `creature3d.js` (part de la lumière du décor, part de lumière propre). Le Feu éclaire par lui-même, sinon le ciel du volcan le rend trop rouge.
- **Relief provisoire** (si le modèle n'est pas encore fait) : `python3 scripts/ile/gonfler_image.py image.png combat-3d/ile/modeles/Nom.json haut` gonfle une image sur fond blanc comme un coussin.

## Les images
Faites dans Gemini le 24 déc. 2026, détourées par `python3 scripts/ile/decouper_planches.py dossier_des_originaux` (prompts : `PROMPTS-ILE.md` du projet).
- `images/embleme-<famille>`, `images/friandise-<famille>`, `images/essence-<famille>` : `feu`, `eau`, `plante`, `glace`, `etoile`. `images/perle`.
- Déjà utilisées : perles, essences, médailles, jouets, friandises, équipement, talents. `images/perle-ecume|lune|soleil` sont faites par code à partir de `perle`. `images/navire-1` : l'épave; `navire-2` et `navire-3` : les mêmes navires qu'en 3D, détourés par `scripts/ile/decouper_navires.py`.
- `images/etape-rencontre|enigme|camp|coffre|gardien` : le sentier de l'expédition (utilisées). `images/objet-*` (braise, graine, cloche, luge, drapeau, étoiles, coffres, feu de camp) : prêtes, pas encore utilisées. `images/embleme-eveil` : la page des rares dans l'album. `images/embleme-vapeur|maree|comete|perceneige` : dans la fiche des créatures rares.
- `images/amitie-<rang>` : `pierre`, `bronze`, `argent`, `or`, `cristal`. `images/jouet-<nom>` : `ballon`, `coussin`, `bol`, `brosse`, `cheval`.
- `images/equipement-<pièce>` : `lunettes`, `foulard`, `sacoche`, `bottes`. `images/talent-<nom>` : `courage`, `bouclier`, `releve`, `elan`, `efficace`, `serie`, `perles`, `essences`, `scintillante`. `images/badge-dompteur` : le niveau du dompteur.
- `images/album` : l'album ouvert, fond de `album.js`.

## Refaire un dompteur
Le GLB de Tripo (squelette Mixamo, sans animation) reçoit le repos et la marche d'un héros, puis il est allégé :
`python3 combat-3d/modeles/source/heroine/recibler.py Dompteuse.glb d2.glb "idle=magicienne.glb#idle" "walk=magicienne.glb#walk"`, puis `python3 scripts/ile/alleger_modele.py d2.glb combat-3d/ile/modeles/Dompteuse.json --onde aucune` (le dompteur : `chevalier.glb`).

## Images de référence des prochaines créatures
`references/ile/` à la racine du dépôt (hors de l'application) : 23 formes éveillées, 10 nouvelles espèces, 4 rares et Brumaro.
