# Jeu de maths

Petit jeu pour pratiquer des notions de mathématiques du primaire, en famille.
Le jeu est fait en HTML, CSS et JavaScript (sans librairie), emballé dans une application Windows avec [Tauri](https://tauri.app).

## Jouer

- **Application Windows** : dans [Releases](../../releases/latest), télécharger `Jeu de maths_…_x64-setup.exe` et l'ouvrir.
  Windows peut afficher « Windows a protégé votre ordinateur » (l'installateur n'est pas signé avec un certificat payant) :
  cliquer sur **Informations complémentaires → Exécuter quand même**.
  Ensuite, le jeu se met à jour lui-même : un bandeau « Nouvelle version disponible » apparaît sur l'accueil.
  Le jeu s'ouvre en plein écran : **F11** (ou le bouton ⛶ de l'accueil) pour en sortir, le bouton ✕ de l'accueil pour quitter.
  L'affichage est pensé pour un écran d'ordinateur : il s'agrandit pour remplir l'écran.
- **Dans un fureteur** (pour tester) : ouvrir `index.html`. Le progrès est alors gardé dans le fureteur.

## Combat de maths (le jeu 3D)

Depuis la version 0.18.0, l'application s'ouvre sur **Combat de maths**, un jeu de combat en 3D (Three.js) qui est dans le dossier [`combat-3d/`](combat-3d/)
(voir [combat-3d/README.md](combat-3d/README.md)). Le bouton « Ancienne version du jeu » de son écran titre mène à l'accueil des activités (`index.html`),
et le bouton « ⚔️ Combat de maths » de cet accueil ramène au jeu 3D. Les deux jeux gardent leur progression dans le même fichier `progres.json`
(le jeu 3D dans la section `combat3d`, à laquelle l'ancien jeu ne touche pas).

## Ce qu'il y a dedans

| Fichier | Rôle |
|---|---|
| `index.html` | Page d'accueil : profils (création, choix, modification), activités et médailles |
| `js/commun.js` | Profils, liste des activités, sauvegarde du progrès, dessin des médailles |
| `css/style.css` | Styles communs |
| `js/mascotte.js`, `css/mascotte.css` | Le personnage animé : squelette SVG commun, animations, réactions, catalogue des 12 accessoires |
| `js/personnages.js` | Les 5 personnages (renard, lapin, chat, grenouille, dragon) : couleurs et morceaux de dessin |
| `renard.html`, `js/garde-robe.js`, `css/garde-robe.css` | La garde-robe : acheter les accessoires avec ses médailles et ses pierres, les essayer, les porter |
| `activites/decimaux.html`, `js/decimaux.js`, `js/decimaux-modele.js`, `css/decimaux.css` | Nombres décimaux |
| `activites/fractions.html`, `js/fractions.js`, `js/fractions-modele.js`, `css/fractions.css` | Fractions |
| `activites/priorite-operations.html`, `js/priorite-operations.js`, `js/priorite-modele.js`, `css/priorite.css` | Priorité des opérations |
| `activites/division-reste.html`, `js/division-reste.js`, `js/division-modele.js`, `css/division.css` | Division avec reste (division posée) |
| `js/defis-moteur.js` | Moteur commun des activités à défis (menu, médailles, pierres, chrono, fins) |
| `activites/addition-colonnes.html`, `js/addition-colonnes.js`, `js/addition-modele.js` | Addition en colonnes (2 à 4 nombres, retenues); styles dans `css/colonnes.css` |
| `activites/soustraction-emprunt.html` | Activité 1 : soustraction avec emprunt |
| `js/soustraction-modele.js` | Logique de l'activité (emprunts, indices, génération des défis), sans affichage |
| `js/soustraction-emprunt.js` | Affichage et déroulement : tutoriel, défis, médailles |
| `css/activite.css` | Styles communs aux activités (menus, défis, bulles, clavier, fins) et grille de la soustraction |
| `js/tables-moteur.js` | Moteur commun des activités « tables » : tutoriel, défis, médailles, pierres |
| `activites/multiplication-course.html`, `js/multiplication-course.js`, `css/course.css` | Activité 2 : course des multiplications (table trouée, course chronométrée) |
| `activites/multiplication-colonnes.html`, `js/multiplication-colonnes.js`, `js/colonnes-modele.js`, `css/colonnes.css` | Activité 3 : multiplication en colonnes des grands nombres |
| `activites/division-tables.html`, `js/division-tables.js` | Activité 4 : tables de division (textes, niveaux, trucs) |
| `activites/multiplication-tables.html`, `js/multiplication-tables.js` | *En banque* : tables de multiplication axées sur la compréhension (pas affichée; voir `ACTIVITES` dans `js/commun.js`) |
| `css/tables.css` | Styles des tables (équation, jetons en groupes, explication du diamant) |
| `src-tauri/` | Application Windows : fenêtre, lecture/écriture de `progres.json`, mises à jour |
| `scripts/preparer-web.mjs` | Copie les fichiers du jeu dans `dist/` avant la construction de l'application |
| `scripts/nouvelle-version.mjs` | Change le numéro de version partout |

### Activité : nombres décimaux

Cinq sortes de questions (`js/decimaux-modele.js`; un nombre est `{ v, p }` = v ÷ 10^p, écrit avec une virgule) :
**lire** le nombre montré par la flèche sur une droite numérique (SVG, 10 petits traits), **placer** un nombre (clic sur un trait),
**valeur de position** (quel chiffre est aux dixièmes, centièmes, millièmes?), **comparer** (boutons < = >),
**additionner / soustraire** en colonnes, virgules alignées (les zéros ajoutés sont en gris : 4,7 = 4,70).
La virgule se tape avec , ou . ; une réponse égale est acceptée (7,50 ou 7,5). Les indices visent les erreurs classiques
(« 0,65 a plus de chiffres donc il est plus grand », aligner les derniers chiffres au lieu des virgules).

1. **Tutoriel** : lire 0,6, le chiffre des centièmes dans 3,47, comparer 0,7 et 0,65, 4,7 + 2,35, puis placer 2,34 où l'élève répond.
2. **Défis** : 🥉 droite en dixièmes et valeur de position (6); 🥈 centièmes et comparer avec pièges (6); 🥇 additionner et soustraire (6).
3. **Pierres** : 💎 rubis, 8 questions mêlées en 2 min 30; 💎 émeraude, calculs écrits en ligne, une erreur permise; 💎 saphir, sans faute;
   💎 diamant, les millièmes.

### Activité : fractions

Cinq sortes de questions (`js/fractions-modele.js`), avec des dessins en SVG (pizza ou barre coupée en parts égales) :
**lire** la fraction coloriée (numérateur en haut, dénominateur en bas; Tab ou / pour passer de l'un à l'autre),
**colorier** une fraction (clic sur les parts), fractions **équivalentes** (2/3 = ?/6, deux barres alignées),
**comparer** (boutons < = >, ou les touches du clavier), **additionner / soustraire** (barre en deux couleurs, parts enlevées hachurées).
Une réponse équivalente est acceptée pour les opérations (3/6 ou 1/2). Les indices visent les erreurs classiques
(additionner les dénominateurs, inverser numérateur et dénominateur, « 5 est plus grand que 3 donc 2/5 > 2/3 »).

1. **Tutoriel** : lire 3/4, colorier 2/5, 1/2 = 2/4, comparer 2/3 et 2/5, puis 2/5 + 1/5 où l'élève calcule.
2. **Défis** : 🥉 lire et colorier (6); 🥈 équivalentes et comparer (6); 🥇 additionner et soustraire, comparer des dénominateurs multiples (6).
3. **Pierres** : 💎 rubis, 8 questions mêlées en 2 min 30; 💎 émeraude, sans dessin, une erreur permise; 💎 saphir, sans faute;
   💎 diamant, dénominateurs différents (1/2 + 1/4, 4/5 + 2/15).

### Activité : priorité des opérations

On **clique sur l'opération à faire en premier**, on écrit son résultat, et l'expression se raccourcit d'une ligne à l'autre
(`= 2 × 5 + 12 ÷ 3`, le résultat en vert). Un mauvais clic donne la règle à regarder : parenthèses d'abord (les plus à l'intérieur),
× et ÷ avant + et −, ou de gauche à droite. Le rappel des trois règles est affiché sous l'expression.
Les nombres sont tirés pour que tout se calcule de tête : pas de négatifs, divisions exactes, tables jusqu'à 10 (`js/priorite-modele.js`).

1. **Tutoriel** : 3 + 4 × 2, puis (3 + 4) × 2 (la réponse change!), 18 − 6 + 2 (gauche à droite), et 2 × (9 − 4) + 12 ÷ 3 où l'élève choisit.
2. **Défis** : 🥉 trois nombres sans parenthèses (6); 🥈 avec parenthèses (5); 🥇 plus long, pièges de gauche à droite (4).
3. **Pierres** : 💎 rubis, 5 expressions or en 3 minutes; 💎 émeraude, de tête (la réponse seulement), une erreur permise;
   💎 saphir, sans faute; 💎 diamant, parenthèses dans des parenthèses.

### Activité : division avec reste

La division posée avec le crochet (dividende à gauche, diviseur à droite, quotient dessous), un chiffre à la fois :
**divise** (le chiffre du quotient se vérifie dès qu'on le tape), **multiplie**, **soustrais** (Entrée pour vérifier),
puis le chiffre suivant est **abaissé** tout seul. Le nombre en cours est en orange.
Si le premier chiffre est trop petit, on commence avec deux chiffres (538 ÷ 7 → 53).

1. **Tutoriel** : 87 ÷ 4 et 742 ÷ 6 expliqués, puis 538 ÷ 7 où l'élève calcule.
2. **Défis** : 🥉 2 chiffres (5 divisions); 🥈 3 chiffres (4); 🥇 4 chiffres, parfois avec un 0 au quotient (3).
   Chaque étape fausse compte une erreur, avec un indice tout de suite (« 6 × 3 = 18, c'est plus que 14 : c'est trop! »).
3. **Pierres** : 💎 rubis, 3 divisions or en 5 minutes; 💎 émeraude, sur papier (quotient et reste seulement), une erreur permise;
   💎 saphir, les trois médailles sans faute; 💎 diamant, diviser par un nombre de 2 chiffres (844 ÷ 21).

Cette activité utilise le **moteur commun** `js/defis-moteur.js` (`ActiviteDefis(config)`) : menu, médailles, pierres,
chrono, écrans de fin. L'activité ne fournit que son problème (`charger`, `rendre`, `entrer`, `verifier`, …).
Les prochaines activités l'utiliseront aussi.

### Activité : addition en colonnes

Deux, trois ou quatre nombres d'au moins trois chiffres, additionnés colonne par colonne en commençant par les unités.
Une rangée de petites cases au-dessus des nombres sert à noter les **retenues** (clic sur la case, ou flèche ↑).

1. **Tutoriel**, guidé colonne par colonne (chaque chiffre et chaque retenue est vérifié tout de suite) :
   254 + 138 et 456 + 278 + 139 expliqués (la retenue peut être 2!), puis 2709 + 1347 + 586 + 465 où l'élève calcule.
2. **Défis** : 🥉 deux nombres de 3 chiffres (5 additions); 🥈 trois nombres de 3 chiffres (4); 🥇 quatre nombres de 3 ou 4 chiffres (3).
   La somme s'écrit case par case, de droite à gauche; les retenues ne sont pas corrigées (aide-mémoire).
   L'indice montre la première colonne fausse en partant des unités.
3. **Pierres** (après l'or) : 💎 rubis, 3 additions or en 4 minutes; 💎 émeraude, sur papier (la réponse seulement),
   une seule erreur permise; 💎 saphir, les trois médailles sans faute; 💎 diamant, quatre nombres de 5 ou 6 chiffres.

### Activité : soustraction avec emprunt

1. **Tutoriel, partie 1** : l'exemple 52 − 28 expliqué pas à pas, avec des blocs de base dix.
   L'élève clique sur le 5 pour le barrer (il devient 4), clique sur le 2 pour lui donner la dizaine (il devient 12),
   puis écrit 12 − 8 et 4 − 2.
2. **Tutoriel, partie 2** : 73 − 46, l'élève fait tout lui-même et les indices s'affichent au fur et à mesure.
3. **Défis** de 5 problèmes générés au hasard :
   - 🥉 **Bronze** : nombres à 2 chiffres;
   - 🥈 **Argent** : nombres à 3 chiffres, un ou deux emprunts (le 1er problème est « avec coup de pouce »);
   - 🥇 **Or** : emprunter à travers un zéro (403 − 158, 600 − 247) et nombres à 4 chiffres (1er problème avec coup de pouce).

Chaque défi réussi donne sa médaille, visible sur la page d'accueil. Argent se débloque avec bronze, or avec argent.
Le tutoriel n'est pas obligatoire (dans toutes les activités) : le défi bronze est ouvert dès le départ, et « Sauter le tutoriel » cache la carte « Commence ici ».
Pendant un défi, « Besoin d'aide? » donne l'indice de la prochaine étape et un lien pour revoir le tutoriel.
Si on change d'idée, on reclique sur un chiffre barré pour défaire l'emprunt (le plus récent d'abord).

**Accomplissements secrets** (révélés après la médaille d'or), des pierres précieuses :
- 💎 **Rubis**, défi vitesse : 5 problèmes de niveau or en moins de 2 minutes (`CHRONO_RUBIS`);
- 💎 **Émeraude**, défi sur papier : on ne peut plus cliquer pour emprunter, on écrit seulement la réponse; au plus 1 erreur (`MAX_ERREURS_EMERAUDE`);
- 💎 **Saphir** : les médailles bronze, argent et or réussies sans aucune erreur (accordé aussi après coup, si c'était déjà le cas);
- 💎 **Diamant** : des nombres de 5 à 7 chiffres, jusqu'aux millions.

Les réglages entre parenthèses sont au début de `js/soustraction-emprunt.js`.
Les sons sont fabriqués par le fureteur (Web Audio, aucun fichier); le bouton 🔊 les coupe, et ce choix est gardé dans la sauvegarde.

### Activité : multiplication en colonnes (grands nombres)

Méthode : une ligne par produit de deux chiffres, avec ses zéros, puis la somme. Pour 137 × 26 :
6 × 7 = 42; 6 × 3 → 180; 6 × 1 → 600; 2 × 7 → 140; 2 × 3 → 600; 2 × 1 → 2000; somme 3562.
Nombre de zéros = place du chiffre du haut + place du chiffre du bas (unités 0, dizaines 1, centaines 2).
Les deux chiffres à multiplier sont en couleur; les zéros ajoutés s'affichent en rouge.

1. **Tutoriel** : 43 × 2 et 24 × 13 tout expliqués (où et pourquoi placer les zéros), puis 137 × 26 avec indices.
2. **Défis** : 🥉 2 chiffres × 1 chiffre (5 problèmes); 🥈 2 × 2 chiffres et 3 × 1 chiffre (4); 🥇 3 × 2 chiffres (3).
   Les indices repèrent l'oubli d'un zéro, un mauvais nombre de zéros, ou la colonne fautive de la somme (avec retenues).
   Lignes : on tape le résultat normalement (les chiffres glissent vers la gauche) et on ajoute les zéros avec les boutons
   **+0 / −0** de la ligne (ou les touches + et −), avant ou après. Somme : **case par case, de droite à gauche**
   (clic ou flèches ← →), avec de petites cases au-dessus de chaque colonne pour les **retenues** (clic, ou flèche ↑).
3. **Pierres** (après l'or) : 💎 rubis, 3 multiplications or en 4 minutes; 💎 émeraude, sur papier (la réponse seulement),
   une seule erreur; 💎 saphir, trois médailles sans faute; 💎 diamant, 3 chiffres × 3 chiffres (neuf lignes).

### Activité en banque : tables de multiplication (de 1 à 12)

1. **Tutoriel** en 3 parties : 3 × 4 avec des jetons (3 groupes de 4, compter par bonds); 5 × 6 en comptant par bonds;
   7 × 8 en découpant en morceaux faciles (5 × 8 + 2 × 8).
2. **Défis** de 10 multiplications (l'ordre des facteurs varie : 7 × 8 ou 8 × 7) : 🥉 tables de 1, 2, 5 et 10;
   🥈 tables de 3, 4, 6 et 11; 🥇 tables de 7, 8, 9 et 12.
3. **Pierres** (après l'or) : comme pour la division; le diamant ajoute un zéro à un facteur (7 × 80 = 560).

Les tables de multiplication et de division partagent le même moteur (`js/tables-moteur.js`);
chaque activité n'est qu'une configuration : textes, niveaux, façon de fabriquer un problème et ses indices.

### Activité : course des multiplications (vitesse et mémorisation)

Pour chaque niveau (sans « × 1 ») : 🥉 tables de 2, 3 et 5 (14 pas en 60 s); 🥈 tables de 2 à 7 (17 pas en 70 s);
🥇 tables de 2 à 10 (22 pas en 80 s).
1. **Échauffement** : une table trouée. Bronze : 40 % des cases des tables de 2, 3 et 5. Argent et or : seulement
   les lignes des nouvelles tables (4, 6, 7 puis 8, 9, 10), en entier. Les deux nombres multipliés (ligne et colonne)
   sont surlignés, et la case choisie montre la multiplication à faire en gris pâle. Une fois la table remplie,
   elle reste affichée avec le message de réussite. Il faut l'avoir faite une fois pour débloquer la course du niveau.
2. **Course** : compte à rebours, puis une barre de temps qui diminue. Chaque bonne réponse fait avancer l'avatar
   de l'enfant d'un pas; une erreur le fait reculer d'un pas, montre la bonne réponse, et la multiplication ratée revient plus tard.
   La réponse est validée dès qu'elle a le bon nombre de chiffres.
3. **Pierres** (après l'or) : 💎 rubis, la course or en 65 s; 💎 émeraude, la grande table trouée de 2 à 10 (moitié des cases),
   une seule erreur; 💎 saphir, les trois courses sans erreur; 💎 diamant, tables jusqu'à 12 × 12 (22 pas en 100 s).

Les temps, nombres de pas et proportions de trous sont au début de `js/multiplication-course.js`.

### Activité : tables de division (sans reste, jusqu'à 10)

1. **Tutoriel** en 3 parties : 12 ÷ 3 avec des jetons à placer en groupes de 3; 20 ÷ 5 avec jetons au choix;
   42 ÷ 7 avec le truc de la multiplication à l'envers (7 × ? = 42).
2. **Défis** de 10 divisions : 🥉 tables de 1, 2, 5 et 10; 🥈 tables de 3, 4 et 6; 🥇 tables de 7, 8 et 9.
   Une bonne réponse passe toute seule à la suivante. « Besoin d'aide? » montre les jetons et la table.
3. **Pierres** (après l'or) : 💎 rubis, 10 divisions en 1 min 30 (`CHRONO_RUBIS`); 💎 émeraude, défi de tête
   sans jetons ni indices, une seule erreur (`MAX_ERREURS_EMERAUDE`); 💎 saphir, trois médailles sans faute;
   💎 diamant, les tables avec un zéro de plus (720 ÷ 9 = 80), avec une explication au début.

Dans les deux activités, vérifier deux fois la même réponse fausse ne compte qu'une erreur, et quand on dépasse
le nombre d'erreurs permis pour l'émeraude, le jeu propose de recommencer le défi tout de suite.

## Le renard (et ses amis) et sa garde-robe

**Personnages** (`js/personnages.js`) : renard, lapin, chat, grenouille, dragon. Ils partagent le même squelette
(mêmes parties et pivots, mêmes yeux et bouches), donc les mêmes animations et les mêmes accessoires.
Chaque personnage donne ses couleurs (les dégradés en sont fabriqués), ses oreilles, sa tête, son corps, sa queue,
au besoin ses jambes, sa bouche ou des ailes (le dragon les bat au repos), et des décalages pour ses accessoires
(la grenouille a la tête plus basse : ses chapeaux descendent). Le choix se fait dans la garde-robe (gratuit) et est gardé
dans `mascotte.espece`. Pour ajouter un personnage : une entrée dans `PERSONNAGES` et dans `PERSONNAGES.ORDRE`.


Le renard est une « marionnette » SVG (`js/mascotte.js`) : chaque partie (tête, oreilles, bras, queue) pivote autour
de son propre point, et les animations utilisent `element.animate()`. Il cligne des yeux, respire et remue la queue au repos.

- **Dans les activités** (pages avec `<body data-mascotte>`) : un renard s'installe sous le panneau de droite et un autre
  sur l'écran de fin. Il réagit aux sons du jeu : `Jeu.jouer()` envoie aussi l'événement `jeu:evenement`.
  Bonne réponse → saut, salut, pirouette ou victoire; erreur → encouragement (poing levé, poings prêts, il montre le problème);
  médaille ou pierre → danse. Il rapetisse (ou se cache) s'il manque de place : il ne fait jamais défiler la page.
- **Garde-robe** (`renard.html`, carte sur l'accueil) : chaque médaille et chaque pierre gagnée vaut une pièce de sa sorte.
  On l'échange contre un accessoire (on peut l'essayer en le survolant). Les médailles restent gagnées; on ne dépense que leur valeur.

| Emplacement | Accessoires (prix) |
|---|---|
| Tête | casquette (bronze) · bonnet à pompon (bronze) · chapeau de pirate (argent + rubis) · chapeau de magicien (2 saphirs + émeraude) · couronne (2 diamants) |
| Yeux | lunettes rondes (bronze) · monocle (argent) · lunettes de soleil (argent + rubis) · masque de héros (or + saphir) · lunettes étoiles (or + 2 rubis) |
| Cou | collier de fleurs (bronze) · médaille de champion (or) · nœud papillon (bronze + argent) · cravate (argent + or) · bandana (or + émeraude) |
| Main | crayon géant (bronze) · ballon (bronze) · cornet de crème glacée (émeraude) · loupe (or + saphir) · baguette magique (émeraude + diamant) |
| ⭐ Spéciaux (un par personnage, plus chers) | renard : chapeau de détective (or + rubis + saphir + diamant) · lapin : carotte géante (argent + 2 émeraudes + diamant) · chat : collier à grelot (bronze + rubis + saphir + diamant) · grenouille : chapeau nénuphar (or + 2 émeraudes + saphir) · dragon : collier de trésor (argent + rubis + 2 diamants) |

Les prix sont dans `CATALOGUE` (`js/mascotte.js`). Avec 5 activités, il y a 35 récompenses (5 de chaque sorte);
tout acheter en demande 53 (environ 150 %, choix de JF : on ne peut pas tout avoir, et on continuera d'en ajouter).
Un objet spécial a `espece` : il n'est dessiné que sur ce personnage; dans la garde-robe, il faut choisir ce personnage
pour l'acheter ou le mettre. La garde-robe est en onglets (Sur la tête, Sur les yeux, Au cou, Dans la main, Spéciaux),
avec une pastille qui compte ce qu'on peut acheter dans chaque onglet.
Le nœud papillon et les colliers (fleurs, grelot, trésor) sont dessinés par-dessus les bras (`calque: 'devant'`),
et les objets de la main par-dessus la patte.

## Profils et sauvegarde du progrès

Aucun profil n'est écrit dans le code : au premier lancement, chaque enfant crée le sien (nom ou surnom, avatar, couleur).
Les profils et le progrès restent **sur l'appareil seulement**.

Tout tient dans un seul objet JSON, le même que le fichier de copie de sauvegarde :

```json
{
  "format": "jeu-de-maths",
  "version": 3,
  "joueurCourant": "j-mh3k2x9f",
  "joueurs": {
    "j-mh3k2x9f": {
      "nom": "…", "avatar": "🦊", "couleur": "#3a6fe0",
      "activites": {
        "soustraction-emprunt": { "tutorielFait": true, "medailles": { "bronze": true, "argent": false, "or": false } }
      },
      "mascotte": { "espece": "renard", "achats": ["casquette"], "porte": { "tete": "casquette" }, "depense": { "bronze": 1 } }
    }
  }
}
```

Pour que les vieilles sauvegardes restent lisibles après une mise à jour :
- chaque activité n'écrit que dans sa propre section de `activites`; la garde-robe écrit seulement dans `mascotte`;
- le jeu ne supprime jamais un champ ou une section qu'il ne connaît pas;
- si le format doit changer, on augmente `version` et on ajoute une étape dans `migrer()` (`js/commun.js`).

Dans l'application Windows, ce JSON est le fichier **`Documents\Jeu de maths\progres.json`**.
Il est écrit d'un coup (fichier temporaire puis renommage), et s'il est un jour illisible, il est renommé
`progres-illisible-….json` plutôt qu'effacé. Dans un fureteur, le même JSON est gardé dans le `localStorage` (clé `jeuDeMaths.v1`).
En bas de l'accueil, **Copie de sauvegarde** permet de le télécharger et de le restaurer.

## Publier une nouvelle version

La publication est automatique (`.github/workflows/publier.yml`) : dès que le numéro de version change sur `main`,
GitHub construit l'installateur sur un Windows virtuel, le signe et le publie dans Releases avec `latest.json`,
le fichier que l'application consulte pour ses mises à jour.

```bash
node scripts/nouvelle-version.mjs 0.2.0
# ajouter une section « ## 0.2.0 » en haut de NOUVEAUTES.md (ce texte s'affiche dans le bandeau du jeu)
git commit -am "Version 0.2.0"
git push
```

La signature des mises à jour demande deux secrets dans **Settings → Secrets and variables → Actions** :
`TAURI_SIGNING_PRIVATE_KEY` et `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. La clé publique correspondante est dans
`src-tauri/tauri.conf.json`. **Ne pas perdre la clé privée** : sans elle, les jeux déjà installés refuseront les mises à jour.

## Modifier

- **Avatars et couleurs proposés** : tableaux `AVATARS` et `COULEURS` dans `js/commun.js`.
- **Ajouter une activité** : une entrée dans `ACTIVITES` (`js/commun.js`) et une page dans `activites/`.
  La page lit le joueur avec `Jeu.joueurCourant()` et enregistre avec `Jeu.majProgres(joueurId, activiteId, p => { ... })`.
