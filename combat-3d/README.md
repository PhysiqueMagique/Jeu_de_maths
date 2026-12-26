# Combat de maths (jeu 3D)

Un héros (guerrier ou mage) affronte des monstres en 3D. Chaque bonne réponse est une attaque; le monstre attaque à intervalles réguliers.
C'est la page d'ouverture de l'application Windows depuis la version 0.18.0 (`"url": "combat-3d/index.html"` dans `src-tauri/tauri.conf.json`).

Pour l'essayer dans un fureteur : servir la **racine du dépôt** avec un petit serveur web
(par exemple `python3 -m http.server`, puis ouvrir `http://localhost:8000/combat-3d/`).
Ouvrir `index.html` directement ne fonctionne pas, parce que le fureteur refuse alors de charger les modèles 3D.

## Ce qu'il y a dedans

| Fichier | Rôle |
|---|---|
| `index.html` | Tout le jeu : écran titre, profils, vestiaire (classe, équipement, boutique), aventure (combats, boss, bonus, fontaine, choix du chemin) |
| `musique/` | Musiques en boucle (combat, boss) et fanfares (victoire contre un boss, défaite), en OGG; partitions et script dans `musique/source/` |
| `polices/` | Police Cinzel Decorative (titres), pour qu'elle fonctionne sans Internet |
| `lib/` | Three.js 0.170 (moteur 3D) et quelques modules : chargeur glTF, bloom |
| `modeles/*.json` | Modèles 3D au format glTF (données intégrées en JSON) |

## Comment ça se joue

- **Vestiaire** (refait en 0.42.0) : grand héros entouré de ses cases d'équipement (tête, arme, dos, main gauche, et l'anneau au rang Écuyer / Apprentie). Un clic sur une case montre dans l'encadré les objets qu'on possède pour cette case. Les cartes des héros montrent une image du héros (rendue une fois avec son modèle 3D, `portraitHeros`), son aptitude et ses bonus de défis; les statistiques détaillées ne sont plus affichées.
- **Magasin** (0.23.0) : Crapaudin, grenouille marchande (`q_Big_Frog`) derrière son comptoir; rayons (armes, boucliers et livres, chapeaux et casques, capes),
  l'objet choisi tourne sur le comptoir, une réplique amusante par objet (`PARLE`), achat en 2 clics (l'objet est aussitôt équipé). Pièces : cuivre, argent, or (100 pour 1).
- **La sorcière Mélusine** (0.30.0, onglet « Sorcière ») : chaque monstre laisse l'ingrédient de sa région (`MATERIAUX`, `MATERIAU_REGION`; 1 ou 2, boss 3 à 5),
  affiché après la victoire et dans le bilan de l'aventure; les cartes du choix de chemin montrent l'ingrédient de chaque région.
  Équipement (casques, capes, boucliers, livre) affaibli à 40 % de ses anciennes valeurs, puis +12 % par amélioration (★1 à ★10, 160 % au maximum; 0.31.0).
  Chaque objet a une piste de 5 ingrédients (`PISTES_EQUIP`) du plus commun au plus rare; recettes (`RECETTES`, 10 paliers) : ★1 à ★6 avec le monde 1,
  ★7 et ★8 avec les Terres d'ombre (niveau 5+), ★9 et ★10 avec le royaume du chaos (niveau 10).
- **Temps avant l'attaque** (0.31.1) : de nouveau en secondes, mais en plus petits bonds (une seconde ajoutée valait beaucoup plus que l'armure ou l'esquive) :
  chapeau de mage 1 s (0,4 s de base, 1,6 s à ★10), cape de mage 0,6 s (0,2 → 1 s), talent Patience 0,2 s par rang (max 0,8 s), bonus Sablier 1 s, hache −0,3 s.
  Armure affichée avec un « + » (Armure +10 %).
- **Économie** (0.29.0) : petite au niveau 1, puis forte montée par niveau d'aventure pour qu'il faille vraiment monter.
  Coffre `10 + 1,5 × combat` cuivre (boss `40 + 5 × combat`) × `MULT_OR` (1,75 ^ (niveau − 1)) × (1 + Pluie de pièces + Fortune) : environ 8 argent par aventure complète au niveau 1, 7 or au niveau 9.
  XP : `(2 + combat)` (× 3 si boss) × `MULT_XP` (1,6 ^ (niveau − 1)) × (1 + Sagesse) : environ 370 XP au niveau 1.
- **Déblocage des niveaux** (0.29.0) : battre le dernier boss du niveau N débloque le niveau N + 1 (plus de coût en XP; l'XP déjà dépensée a été remboursée).
- **Page Talents** : piste des niveaux débloqués et talents permanents à plusieurs rangs (`TALENTS`, coûts ×3 environ à chaque rang, ex. Vitalité 60, 180, 540, 1 600, 4 800 XP) :
  Vitalité (+10 PV), Force (+5 % dégâts), Peau de pierre (−3 % dégâts reçus), Réflexes (+3 % esquive), Patience (+0,5 s), Récupération (+4 PV après chaque victoire),
  Fortune (+10 % pièces), Sagesse (+10 % XP), Source pure (+15 % soin de la fontaine), Précision (critique 1 réponse plus tôt). Le héros est dans un cercle magique.
- **La Forge de Grognak** (orc forgeron, `q_Big_Orc`) : enclume, brasero, dialogues amusants qui s'écrivent dans une bulle (`DIRE`), et animation d'amélioration
  (trois coups de marteau, l'arme s'élève dans un tourbillon de lumière, grand éclat).
- **Quatre armes de base** (`ARMES`), toutes à une main et avec les mêmes dégâts à chaque niveau (refonte 0.35.0); chacune a son pouvoir (`POUVOIRS`, selon le niveau n) :
  Épée (offerte) : coups critiques +50 % de dégâts (+5 %/niveau); Bâton magique (offert) : 20 % de chance d'un effet élémentaire (`effetElementaire`), force ×1 (+0,1/niveau);
  Arbalète (5 argent) : 20 % de chance de tirer deux fois (+2 %/niveau); Hache (5 argent) : tourbillon, frappe aussi les autres monstres à 50 % des dégâts (+3 %/niveau).
- **Effets élémentaires** (`EFFETS_EL`) : Glace (bloc de glace, chrono figé 2,5 s × force, chrono rayé de bleu), Feu (brûle 60 % du coup × force en 4 s, barre de vie en feu),
  Foudre (pluie d'éclairs : tous les monstres perdent 40 % du coup × force). Force = niveau du bâton × (1 + chapeau de mage + livre).
- **Équipement** (refonte 0.35.0, 8 à 10 argent; valeurs à ★5, de 40 % à ★0 jusqu'à 160 % à ★10 chez la sorcière) :
  Tête : Casque (armure 20 %), Casque à cornes (critiques +50 % et pardonne une erreur par série, `pardonUtilise`), Chapeau de mage (effets élémentaires +50 %).
  Dos : Cape à poches (`Rogue_Cape`, pièces +30 % et dégâts +4), Cape de la sagesse (`Mage_Cape`, XP +30 % et PV +20), Cape du chercheur (`Knight_Cape`,
  50 % de chance d'un ingrédient de plus et +10 PV après chaque combat). Main gauche : Bouclier rond (armure 15 %), Livre de sorts (chance +10 % et effets +30 %), et depuis 0.37.0 Torche (15 % de chance d'enflammer, toutes armes), Sablier de poche (sable bleu, 12 % de chance de geler), Fiole de soin (soigne 30 % des PV sous 35 % de PV, une fois par combat, `fioleSiBesoin`, peut sauver du K.-O.) et Lanterne magique (pièces +20 %, ingrédients +30 %). Ces 4 objets n'ont pas de modèle KayKit : ils sont construits par programme dans `construireObjetsMain` (axe +Y = vers le haut depuis la main). Torche et sablier passent par `effetsObjets` après chaque coup (force = 1 + elemPct).
- **Prochain calcul** (0.37.0) : `qSuivante` garde le calcul suivant, affiché en petit sous la question (`#qSuivant`, « Ensuite : … ») pendant la phase de combat; un calcul extrême ou une énigme passe devant sans le remplacer.
  Retirés et remboursés (prix + ingrédients des améliorations, sauvegarde version 8) : Cape de fourrure, Bouclier de bois, Écusson, Bouclier à pics.
- **Vestiaire** (0.35.0) : 4 cases d'équipement autour du héros (`#poupee`, Tête et Main droite à gauche, Dos et Main gauche à droite) avec l'image de l'objet porté;
  un clic éclaire sa liste plus bas. Les cartes d'objets ont aussi une grande image. Images rendues une fois par un petit moteur à part (`iconeObjet`, angle `ROT_ICONE`),
  gardées en mémoire par nom (elles changent avec l'enchantement et les étoiles).
- **0.36.0** : la sorcière travaille dehors (plus de murs, d'étagères ni de plancher dans `construireHutte`). Combats à plusieurs : le panneau du haut à droite montre
  une ligne par monstre (`#listeGroupe`, `.ligne-m` : vie, chrono d'attaque, ▶ sur la cible, glace et feu). Sur ordinateur (`hover: hover` et `pointer: fine`), le clavier
  à l'écran est caché pendant l'aventure et la scène prend toute la hauteur de la fenêtre (`body.mode-av`). Bloc de glace à la taille du monstre (`boiteActeur`) avec
  arêtes blanches; feu : flammes sur tout le corps et lueur qui pulse; foudre : 5 éclairs plus gros qui restent 0,45 s (`ECLAIRS_PLUIE`), un sur chaque monstre
  (dégâts une seule fois) et les autres ailleurs sur le champ de bataille.
- **Fonds peints des pages** (0.35.0) : magasin = marais, forge = volcan, sorcière = forêt des champignons, talents = mer d'étoiles (`decor(theme, true)` dans `afficherVue`).
- **L'Enchanteur** (la forge) : chaque arme s'améliore 9 fois (+1 à +9 = niveau 2 à 10) : 5 argent, 11 argent, 25 argent, 50 argent, 1 or, 2 or, 4 or, 8 or, 15 or (`ENCHANT.couts`);
  dégâts 15, 35, 45, 55, 75, 100, 130, 165, 200, 250 (`ENCHANT.degats`; 0.33.0 : la 1ʳᵉ amélioration fait plus que doubler les dégâts, car les additions à 2 chiffres prennent bien plus de temps). Scène en 21:9 sur toute la largeur, options en dessous. Chaque rang : plus de dégâts, calculs du niveau suivant, nouvelle couleur et lueur (étincelles au rang 4+).
  Rangs gardés dans `jeu.enchant` (`{ '1H_Sword': r, '1H_Axe': r, '1H_Crossbow': r, '2H_Staff': r }`); `obj(id)` donne l'objet avec son enchantement.
- **Sorts** selon le niveau de l'arme magique : 1–2 boule de feu, 3–4 éclat de glace, 5–6 éclair, 7–8 rayon de lumière, 9–10 grande boule de feu.
  Coups critiques : grosse boule de feu, prison de glace, tempête d'éclairs, colonne de lumière, météore.
- **Le calcul dépend de l'arme** (0.27.0, demandé après l'essai des enfants : la difficulté montait plus vite que les dégâts) :
  1 additions 1 chiffre + 1 chiffre, 2 deux chiffres + un chiffre, 3 soustractions deux chiffres − un chiffre, 4 tables 1 à 6, 5 tables 7 à 9, 6 divisions (tables 2 à 9),
  7 deux opérations (petits nombres), 8 un carré dans un calcul (5² + 3). `calculPourArme(n)` : tous les types jusqu'à n (sans les additions à 1 chiffre dès le niveau 3),
  poids 4 pour le plus récent, 2 pour le précédent, 1 pour les autres.
- **Armes extrêmes** (niveaux 9 et 10, `EXTREME`) : calculs ordinaires du niveau 8, mais la question du coup critique (quand la série atteint « critique − 1 ») est difficile :
  niveau 9 additions/soustractions à 2 chiffres, critique ×3, monstre +3 s pendant cette question; niveau 10 calculs avec parenthèses (30 % 2 chiffres ± 2 chiffres), critique ×4, +5 s.
  Question rose avec ⚡, « EXTRÊME! » en rose, explosion, éclair d'écran, ralenti. Raté = la série retombe à 0.
- **Temps de réflexion** (`TEMPS_CALC`, ajouté au délai du monstre) : 0, 1, 1,5, 1, 1, 1,5, 2,5, 3, 3, 3 s.
- **Jeu plus doux** (0.35.0, les enfants le trouvaient trop difficile) : `BONUS_DELAI` ajoute 2, 1,8, 1,6, 1,5, 1,4, 1,3, 1,2, 1,1, 1, 1 s au délai des monstres
  (niveaux 1 à 10; minimum 3,5 s, boss 4,5 s) et `DOUCEUR_DEG` multiplie leurs coups par 0,7, 0,72, 0,75, 0,78, 0,8, 0,82, 0,84, 0,86, 0,88, 0,9.
  Au niveau 1, environ deux fois moins de dégâts reçus par combat. Défaite : message d'encouragement, « Retour à la base » en premier.
  Sorcière : les objets à améliorer sont au-dessus de la liste des ingrédients.
- **Plusieurs monstres à la fois** (0.35.0, `groupeDuCombat`, `installerGroupe`, `groupe`, `vivants()`) : dans chaque région, le 2ᵉ combat oppose 2 monstres et le 4ᵉ en oppose 3
  (`GROUPES`). Ils sont plus petits (×0,75), ont moins de PV (×0,45 à deux, ×0,3 à trois) et frappent moins fort (×0,6 / ×0,45); chacun a son propre chrono (`ac.t`),
  avec un délai × le nombre de monstres et des départs décalés : ils attaquent à tour de rôle, jamais ensemble. Au total, c'est un peu plus facile qu'un seul monstre.
  Le héros vise toujours le plus proche encore debout (`monstre`, ▼ doré sur sa mini-barre de vie); les autres gardent leurs PV (`ac.pv`).
  Chaque monstre tombé compte dans « monstres vaincus » et laisse souvent un ingrédient (`mortMembre`); trésor et XP comme pour un combat normal, à la fin.
  Épines et riposte blessent le monstre qui a frappé (`blesserMonstre`).
- **Boss avec larbins** (champ `larbins` = indice d'un monstre de la région) : toujours les mêmes boss (Roi squelette de la forêt et du cimetière, Roi champignon,
  Grand chef masqué, Colosse des ruines, Roi de cristal, Ogre des marécages, Seigneur de l'ombre, Roi d'obsidienne, Empereur du chaos) arrivent avec 2 larbins
  (×0,7 de taille, PV ×0,3, coups ×0,4, délai ×3) devant eux; le boss a alors PV ×0,8, coups ×0,85, délai ×1,3. Le choix du chemin l'indique (« 👑 Boss avec 2 larbins »).
  Les boss sont un peu plus petits (×1,45 au lieu de ×1,7) depuis que la caméra est plus proche.
- **Niveau de l'aventure** (1 à 10, débloqué en battant le niveau d'avant) : points de vie des monstres ×1; 1,5; 2,1; 2,8; 4; 5,5; 7,5; 10; 14; 20 (`MULT_PV`), coups ×1 à ×2,8 (`MULT_DEG`),
  délai −0,2 s par niveau, trésors × 1,75 et XP × 1,6 par niveau. Arme conseillée (`ARME_CONSEIL`) : niveau d'arme = niveau d'aventure — un monstre moyen demande alors ~5 coups, un boss ~15.
- **Trois mondes** (0.26.0, `MONDES`, `mondeDe(L)`) : niveaux 1–4 le royaume des pins (départ `foret`), 5–9 les Terres d'ombre
  (ruines → automne ou caverne de cristal → royaume des nuages ou marécage toxique → citadelle de l'ombre), 10 le royaume du chaos
  (faille ardente → mer d'étoiles ou terres d'obsidienne → trône du chaos). Les monstres des mondes 2 et 3 réutilisent les modèles avec une teinte (`teinte`, `lueur`).
  Nouveaux décors : colonnes, cristaux lumineux, nuages, ciel étoilé, étangs toxiques, feuilles qui tombent.
- **Décors peints** (0.32.0, `DECORS_PEINTS`, `decor(theme, true)`) : pendant l'aventure, les régions qui ont des images dans `decors/` (`<theme>-loin|moyen|proche.webp`,
  fond magenta, vert ou bleu déjà retiré) remplacent le décor 3D par trois plans peints attachés à la caméra (`PLANS_PEINTS` : loin 100, moyen 90, proche 4 unités devant elle)
  et un chemin 3D peint par programme (`texChemin` : herbe prise au pied des plans moyen et proche, terre `arene`, cailloux, fleurs du thème).
  Après chaque victoire, le héros court jusqu'au prochain monstre (`marcheVersCombat`, `marcher`, `MARCHE` 13 unités en 3,8 s) : les plans défilent à des vitesses
  différentes (parallaxe, `facteur` 0,07 / 0,45 / 1,35), le monstre vaincu s'éloigne et le suivant arrive avec le chemin. Avant un boss, on marche puis il tombe du ciel.
  Aussi en arrivant dans une région. Les régions sans images gardent le décor 3D. L'écran titre, les profils et le vestiaire ont la forêt peinte (0.33.0, `placerPeint` suit `vueCam`);
  magasin, forge, sorcière et talents gardent la forêt 3D. Choix du chemin : vignette faite des plans loin + moyen. Caméra de combat plus proche (0.33.0 : (0,6; 3,5; 10,6) → (0; 1,05; 0)). Régions peintes : les 18 (0.33.0 : les 9 dernières du monde 2 et du monde 3 ajoutées).
  Ajouter une région : déposer ses 3 images dans `decors/` et ajouter son thème à `DECORS_PEINTS`.
- **Choix du niveau au départ** (0.34.0, `choisirAventure`, `#choixAventure`) : « Partir à l'aventure » et l'onglet Aventure ouvrent une fenêtre avec les niveaux débloqués
  (monde, région de départ, arme conseillée, ingrédients du monde), pour rejouer un niveau plus bas et aller chercher les ingrédients du début. Échap ou Annuler ferme.
  Avec un seul niveau débloqué, l'aventure part directement.
- **Icônes des bonus** (0.33.0) : `bonus/bonus-<id>.webp` (id de `BONUS`, 384 × 384, fond retiré), dans les cartes du choix du bonus et dans les puces « Bonus de l'aventure ».
- **Force visible des monstres** (0.26.0) : adjectif selon le niveau (`NIV_NOM` : robuste, féroce, … mythique), pastille « Niv. N » colorée (`NIV_COUL`),
  cercle de menace tournant sous le monstre, taille +3,5 % par niveau, lueur du corps (niv. 3+), yeux brillants (niv. 4+) et volutes qui montent (niv. 3+, de plus en plus nombreuses).
- **Rythme des combats** (0.22.0) : le temps ne s'arrête jamais. Chaque bonne réponse lance aussitôt une attaque (`attaqueHeros`, qui recommence l'animation si une autre est en cours);
  le héros et le monstre attaquent **sur place** (plus de course), animations accélérées (`VIT_HEROS` 1,6, `VIT_MONSTRE` 1,4); au corps à corps, une lame d'énergie (`vague`) file vers la cible.
  Le chrono du monstre ne s'arrête que pendant sa propre attaque. La victoire est vérifiée à chaque coup (`verifierVictoire`).
- **Aventure** : 5 combats par région, le 5ᵉ est un boss. Coup critique après 4 bonnes réponses de suite.
  Après chaque boss : un bonus à choisir (pour cette partie seulement; chaque bonus une seule fois par aventure; Pluie de pièces +20 %),
  une fontaine de guérison (petit problème écrit, 3 essais), puis le choix du chemin (forêt → marais ou montagnes → … → cimetière hanté).
  **Le boss de la dernière région termine l'aventure** (0.28.0, `victoireFinale`) : écran « Aventure réussie! » avec bilan, boutons
  « Niveau suivant » (débloqué à ce moment-là), « Rejouer ce niveau », « Retour au vestiaire». Avant, la dernière région recommençait sans fin (on pouvait y accumuler pièces et XP).
- **Écran titre** : « Jouer » (ou Entrée) mène au choix du profil; « Ancienne version du jeu » mène à `../index.html`.
  Dans l'application : boutons plein écran et quitter, et bandeau « Nouvelle version disponible » (même mise à jour que l'ancien accueil).
- **Profils** : chacun a sa partie (pièces, équipement, record, niveau). Dans l'application, ils sont gardés dans `progres.json`, section `combat3d` :
  `{ version (4 en 0.21.0 : expérience et talents; 6 en 0.29.0 : les anciennes armes achetées deviennent des rangs de forge de l'arme de base de leur famille (niveau − 1), XP des niveaux remboursée; 5 en 0.27.0 : 10 niveaux de calcul, rangs de forge convertis (ancien niveau → 1, 2, 2, 3, 3, 4, 5, 6, 6, 7, 8, 8) et différence de prix remboursée; 2 en 0.18.1 : 100 cuivre = 1 argent; 3 en 0.19.0 : bâton magique offert, remboursé s'il avait été acheté), courant, joueurs: { id: { nom, couleur, creeLe, jeu: { cuivre, possede, heros, equip, record, niveauAventure, enchant, xp, xpTotal, niveauDebloque, talents } } } }`.
  Le reste du fichier (l'ancien jeu) est relu et réécrit tel quel. Dans un fureteur : `localStorage`, clé `combatMaths.profils`.

## Sons et musique

- **Effets sonores** synthétisés avec Web Audio (`SONS`, `son(nom)`) : épée, flèche, chaque sort (lancer et impact, version critique), coups du monstre, blocage, esquive, boss qui tombe, erreur, pièces, enchantement.
- **Musique** (`musique(nom)`, boucles sans couture) : une par page (`MUS_PAGE` : `accueil` pour l'écran titre et les profils, `vestiaire`, `forge`, `talents`), `combat` pendant les combats ordinaires, `boss` pendant les boss; la musique baisse pendant le coffre,
  s'arrête après un boss (fanfare `victoire`) ou à la défaite (fanfare `defaite`), et hors de l'aventure.
- Boutons 🎵 (musique) et 🔊 (sons) dans l'en-tête et sur l'écran titre; réglages gardés dans `combat3d.reglages`.

Crédits et licences : voir [CREDITS.md](CREDITS.md).

## Héroïne (0.38.0)
- **La magicienne** est l'héroïne Tripo (`modeles/Heroine.json`, `MODELE_CLASSE = { Mage: 'Heroine' }`); le guerrier garde son modèle KayKit,
  et Mélusine (la sorcière) garde le modèle KayKit `Mage`. Magicienne : 100 PV, `elem: .1` (+10 % de chance d'effet élémentaire avec toutes les armes :
  `stats().elemChance`, et `effetsObjets` pour les armes non magiques). Fabrication et crédits : `modeles/source/heroine/README.md`.
- `preparerHeroine()` : taille (0,9 × `H_HEROS`), peinture mate éclaircie, poings fermés (`POING_HEROINE`), fentes `handslotr`/`handslotl` calculées dans le poing
  (Y : du petit doigt vers l'index; X : vers les doigts; main gauche retournée), `head` (× 0,68) et `chest` alignées sur le chevalier KayKit,
  animations renommées avec les noms KayKit (`ALIAS_HEROINE`), `GardeLibre` (garde avec le bras gauche baissé, `BAISSE_BRAS_HEROINE`) quand la main gauche
  ne tient pas de bouclier. `ROT_ARME_HEROINE` : angle en plus pour le bâton (garde / gestes); `majPrise` l'applique à chaque `jouer`.
- À la défaite, l'arme et l'objet tombent par terre (`lacherArmes`), et reviennent avec `habiller()`.
- Marche avant le premier combat (`nouvelleAventure` → `marcheVersCombat` quand le décor est peint).
- Flèche : la pointe du modèle KayKit était du côté −Y (`tirerFleche`, corrigé en 0.38.0 : elle partait à l'envers); depuis 0.58.0, carreau Tripo, pointe vers −X.
- 0.39.0 : **le chevalier** est aussi un héros Tripo (`Chevalier.json`, un petit garçon), `MODELE_CLASSE = { Knight: 'Chevalier', Mage: 'Heroine' }`,
  code commun `preparerTripo(nom)` / `estTripo(ac)`, différences d'animations dans `ALIAS_TRIPO`. Victoire (`Cheer`) = Mixamo *Victory* pour les deux;
  défaite du chevalier = Mixamo *Sword And Shield Death*. Les modèles KayKit Knight et Mage restent chargés (taille de référence `H_HEROS`, garde-robe, Mélusine).
- 0.40.0 : **premier monstre Tripo**, le Crapaud chevalier du marais (`Crapaud.json`). `MONSTRES_TRIPO` (taille × `H_HEROS`) : chargé avec sa région par `assurer`,
  puis préparé par `preparerTripo`. Animations : repos et marche copiés du chevalier (`recibler.py` lit aussi un clip d'un GLB : `fichier.glb#clip`, via `glblire.py`),
  Mixamo *Header Soccerball* (coup reçu) et *Dying* (chute), coup de patte = *Sword And Shield Slash*. `boue: true` : boule de boue (`lancerBoue`, `gouttesBoue`).
- Yéti des cimes (`Yeti.json`, montagnes enneigées, remplace q_Blob_Yeti) : mêmes animations que le crapaud (`ALIAS_TRIPO.Yeti`), lance des boules de neige
  (`boue: 'neige'`; `MATIERES` donne la couleur des boules lancées).

## Pages en grand cadre et défis des tuteurs (0.42.0)

- **Grand cadre** : sur un écran d'au moins 900 px de large, toutes les pages (vestiaire, magasin, forge, sorcière, talents, défis) prennent la hauteur de la fenêtre, comme l'aventure.
  Les choix sont dans un **encadré** à droite, dans la scène (`.cadre-page > .encadre`, 41 % de la largeur, 72 % pendant un défi). L'image 3D est décalée vers la gauche
  avec `camera.setViewOffset` (sans déformation) pour que le personnage soit au milieu de la partie libre (`partEncadre`, `pageLarge()`, `VUES_ENC` pour les vues propres au grand écran).
  Sur un écran plus étroit, l'encadré reste sous la scène.
- **Hutte** : les murs, les étagères de potions et les herbes suspendues sont revenus (sans paysage peint). **Forge** : échoppe en bois (`standForge` : poteaux, toit de planches, auvent rayé, murets de pierre, enseigne).
- **Défis** (onglet « Défis ») : Grognak (chevalier : mesure, géométrie, grands calculs) et Mélusine (magicienne : fractions, décimaux, partages) attendent sur un terrain avec un tableau noir.
  `DEFIS_GROGNAK` et `DEFIS_MELUSINE` : 10 défis chacun; `gen(k)` fabrique la question n° k (plus difficile en avançant) avec son image SVG (grille, règle, rectangle, forme en L,
  fioles, droite numérique, objets à partager), sa réponse (`nombre`, `choix` ou `deux` nombres) et les étapes de l'explication.
  **Tours d'ascension** : chaque tuteur a sa tour de 10 étages (`construireTour`, `TOURS`; défi 1 en bas, défi 10 au sommet). Plaque de chaque étage : or et étoile (réussi), blanche et lumineuse (prochain), grise avec cadenas (fermé).
  On clique un étage (boutons HTML posés sur les étages, `uiTour` / `placerUiTour`); les titres des rangs sont affichés à côté des étages 3, 6 et 9 (10 avant la 0.57.0).
  L'étage N s'ouvre quand l'aventure de niveau N est battue **et** que l'étage N − 1 est réussi (`defiDebloque`; battre le niveau 10 met `niveauDebloque` à 11).
  Déroulement (`D.etape`) : accueil → tour → exemple (« Montre-moi comment ») ou questions → correction → fin. Réussite : 4 bonnes réponses avant la 3e erreur.
  Pas de chrono; pavé numérique à l'écran et clavier (chiffres, virgule, Entrée, Tab entre deux réponses, 1-4 pour les choix). Le tuteur est dans le coin, avec ses encouragements dans la bulle.
- **Rangs** (`rangHeros`, `nomClasse`) : au départ Recrue (chevalier) et Novice (magicienne); 3 étages → Écuyer / Apprentie, 6 → Chevalier aguerri / Enchanteresse, 10 → Paladin légendaire / Archimage (pouvoirs des rangs 2 et 3 à décider).
  Garde sans bouclier des tenues plus larges : le bras gauche est écarté et tourné vers l'extérieur (`GARDE_LIBRE`), sinon le poing entrait dans le ventre.
  Tenues (`MODELES_RANG`) : `Chevalier2.json` et `Heroine2.json` (modèles Tripo de JF sans animations : les animations du héros de départ et de Mixamo ont été reciblées dessus avec `recibler.py`,
  sources `chevalier.glb#walk`, `#hit_to_side`, `magicienne.glb#walk`, `#hit_to_body_01`, `#defeat_03`, et les FBX garde, coup d'épée, tir, victoire, mort). Les rangs 2 et 3 gardent la tenue 2 en attendant les leurs.
  **Changement de classe** (`lancerAscension`) : le héros en grand devant les tuteurs, pluie de lumière et colonne dorée, éclair blanc, nouvelle tenue, titre « Tu deviens … », joie (victoire), puis le message de félicitations.
- **Récompenses** (`gainDefi`) : 1re réussite 400 cuivre × `MULT_OR` et 120 XP × `MULT_XP` (du niveau N), 2 ressources; ensuite le quart, et 1 ressource.
  Ressources (`etat.ressources`, icônes dessinées `ICO_CLOU` doré et `ICO_GOUTTE`) : clou d'or (Grognak), goutte d'étoile (Mélusine). Chaque étage réussi (une fois) : +5 PV et +2 % de blocage (chevalier) ou d'effets élémentaires (magicienne), dans `stats()` par `bonusDefis`.
- **Anneaux** (`ANNEAUX`) : case Anneau au rang 1 (invisible sur le héros). Six anneaux chez Crapaudin (rayon « Anneaux », prix en pièces + ressources, `res`, `htmlCout`, `assezPour`) :
  vie (+25 PV), rempart (blocage +8 %), force (dégâts +8 %, `degatsPct`), éléments (+6 % d'effets élémentaires avec toutes les armes, `elemTout`), sagesse (XP +15 %), fortune (pièces +15 %).
  Achat seulement quand un héros a la case Anneau. Modèles 3D faits dans le jeu (anneau doré et pierre de couleur).
- Sauvegarde : `etat.defis` (`{ Knight: { n: nombre de réussites } }`), `etat.ressources`, et l'anneau porté dans `etat.equip[héros].anneau`.

## 0.43.0

- **Prise des armes** (`PRISE_MAIN`) : les mains Tripo restent des « mitaines »; la fente de la main est déplacée vers la paume (0,45 largeur de main) et vers le poignet (0,15), sinon le manche passait sous la main.
- **Boss** : Roi crapaud (marais) et Yéti des cimes (montagnes), `grand: 1.18` en plus de la taille de boss; ils remplacent le champignon et le yéti Quaternius sur l'écran titre (chargés au départ et préparés avec `preparerTripo`).
- **Scène de la tour** (`construireSceneTour`, `scenePour`) : tour, tuteur et héros de la classe (`acteurHerosDefi`, sa tenue et son arme), paysage peint propre (`DECOR_TOUR` : volcan pour Grognak, champignons pour Mélusine).
  Les défis, la victoire et le changement de classe se passent dans cette scène; l'accueil des défis garde le terrain au tableau noir.
- **Accueil des défis** : boutons « Entraîner » avec l'image du héros (`avecArticle(nomClasse(id))`). **Étage** : une phrase (`ACCROCHES`), l'image de la 1re question (`apercuDefi`), le but et les gains en icônes.
- **But par étage** (`butDefi`) : 6 bonnes réponses aux étages 1-3, 5 aux étages 4-6, 4 ensuite; `questionDefi` ne repose jamais la même question (clé texte + image + réponse).
- **Victoire** (`lancerVictoire`, `pageVictoire`) : le héros en grand sous une pluie de lumière; l'encadré montre classe, PV et effet avant ➜ après (`statsDe`), puis les gains.
- **Vestiaire** : badge « Niveau N » (étages réussis) sur la carte de chaque héros.

## 0.44.0 — pouvoirs des habits 3 et 4

- `POUVOIRS_CLASSE` (par rang) et `pouvoir(nom)`; textes dans `TUTEURS[id].pouvoirs` (vestiaire, étiquettes de la tour, message du changement de classe, page de victoire).
- **Bouclier de lumière** (Chevalier aguerri) : `bouclierDispo`, remis à chaque combat; le 1er coup qui n'est pas esquivé est bloqué (texte doré, étincelles).
- **Ange gardien** (Paladin légendaire) : `angeClasseUtilise`, une fois par aventure, dans le même déroulement que le bonus « ange » (relève à 50 % des PV, plumes de lumière).
- **Chouette** (Enchanteresse) : petite chouette faite de formes simples près du héros (`construireChouette`, `animerPouvoirs`); `rapetisser()` (bouton ou C) une fois par région (`chouetteRegion`), pas sur un boss :
  les monstres du combat rapetissent (−45 %) et font 35 % de leurs dégâts (`MINI_DEGATS`).
- **Arrêt du temps** (Archimage) : `arreterTemps()` (bouton ou T) une fois par combat; les minuteries et les animations des monstres s'arrêtent 5 s (`DUREE_ARRET`), image bleutée et compte à rebours.

## 0.45.0

- **Chouette automatique** : `chouetteCible` (combat 1 à 4 de la région, au hasard, tiré en entrant dans la région); `rapetisser()` part toute seule 1,2 s après le début de ce combat. Plus de boutons ni de touches pour les pouvoirs.
- **Pluie d'étoiles** (Archimage, remplace l'arrêt du temps) : `pluieEtoiles(deg)` à chaque coup critique; 3 étoiles filantes par monstre, 35 % des dégâts du coup (`ETOILES_DEGATS`) à chaque monstre et barre d'attaque reculée de 40 % de son délai (`ETOILES_RECUL`).
- **Changement de classe** : la page de victoire montre la nouvelle habileté (icône, nom, explication) sous les statistiques.
- **Équilibre** : `VITESSE_MONSTRES` (niveaux 6 à 10 : ×0,8, ×0,75, ×0,7, ×0,67, ×0,64) multiplie le délai **et** les dégâts des monstres (`statsMonstre` enveloppe `statsMonstreBase`) : même dégâts par seconde, attaques plus fréquentes. Délai minimum 2,2 s.
- **Groupes** : les barres d'attaque démarrent à `ECART_GROUPE` (1,5 s) d'écart au lieu d'être réparties sur tout le délai.

## 0.46.0 — tenues des rangs 3 et 4

- `Chevalier3.json` (Chevalier aguerri), `Chevalier4.json` (Paladin légendaire), `Heroine3.json` (Enchanteresse), `Heroine4.json` (Archimage) : modèles Tripo de JF sans animations,
  animations reciblées comme pour les tenues 2 (`recibler.py`, mêmes sources). `Chevalier4` a un os de plus (`neutral_bone`, ignoré).
- `MODELES_RANG` : 4 tenues par héros. Les tenues 3 et 4 sont chargées après le démarrage (`TENUES_TARD`, `chargerTenues`) pour ne pas allonger l'attente;
  le héros change de tenue dès qu'elle est prête (sauf pendant une aventure). `GARDE_LIBRE` réglé pour chaque tenue.

## 0.46.1 — chouette visible, niveau d'arme au choix

- `POS_CHOUETTE` : la chouette vole devant la magicienne et au-dessus de sa tête (un casque la cachait).
- `etat.rangChoisi[id]` : niveau choisi au vestiaire (case Main droite) parmi les niveaux forgés. `rangMax` = niveau forgé (`etat.enchant`),
  `rang` = niveau utilisé (calculs, dégâts, apparence). À la forge (`rangForge`), on voit et on améliore le niveau maximal; une amélioration efface le choix.

## 0.47.0 — modèles d'armes par palier

- `MODELES_ARMES[id]` : un modèle par palier de forge (`PALIERS_ARMES = [0, 3, 6, 9]`). `visuelArme(id)` choisit la pièce de la garde-robe selon `rang(id)`,
  c'est-à-dire le niveau **utilisé** (celui choisi au vestiaire), et prend le dernier modèle prêt si un palier n'en a pas encore. À la forge, le niveau maximal.
- `REGLAGE_ARMES[nom]` : modèle Tripo debout (hauteur 0 à 1), `manche` = milieu du manche (fraction de la hauteur), `taille` = longueur finale; `preparerArmes`
  reprend le repère de l'arme KayKit (`ref`, `MANCHE_KAYKIT`) pour que la main tienne le même point, et peint le modèle mat comme les héros.
- `Epee1.json` (Épée d'apprenti) : fait avec `modeles/source/armes/arme_vers_json.py` (texture 512, sans carte de normales; environ 220 ko).

### 0.47.0 — mains des héros Tripo (cause trouvée)

- **Doigts** : l'ancien poing tournait chaque phalange autour de son axe X local. Chez Tripo, cet axe est la **normale de la paume** : les doigts pivotaient
  de côté dans le plan de la main au lieu de se replier (main ouverte, doigts tordus). Maintenant (`preparerTripo`, `POING`) : axe de flexion mesuré dans la pose
  de repos = direction du doigt × normale de la paume (côté du pouce), le même pour les 3 phalanges d'un doigt; pouce rabattu autour de l'axe des doigts.
- **Centre du poing** : `cerclePoing` ajuste un cercle sur les articulations des doigts repliés, vues dans l'axe du manche (petit doigt → index). L'origine de la
  fente `handslotr`/`handslotl` est ce centre (plus de décalage `PRISE_MAIN` à la main : 0 par défaut).
- **Manches** : les mains chibi sont petites. Le trou du poing fait environ 0,017 unité de rayon (monde) alors que les manches KayKit faisaient 0,032 et l'épée Tripo
  0,040 : le manche traversait les doigts. `affinerManche` ramène le manche à `R_MANCHE` dans la zone du poing seulement (`ZONE_POING`, fondu `FONDU_POING`) pour
  l'épée, la hache, le bâton et les armes Tripo; torche amincie, lanterne tenue par une poignée.
- Vérifier : outil `mains.py` (photos rapprochées des mains avec l'horloge virtuelle; `window.__jeu` donne `porter`, `camera`, `compo`, `modeles`, `garderobe`).

## 0.48.0 — explications animées dans la tour des défis

- `QD(texte, visuel, rep, etapes, visuelCorr)` : `visuelCorr` = image animée montrée à la correction et dans l'exemple (`imageDefi`).
- Animations CSS sur des éléments SVG : classe `anim` + `an(nom, départ, durée)` (`a-trace`, `a-apparait`, `a-fondu`, `a-monte`, `a-vole`).
  La page des défis est redessinée à chaque touche : `--t0` (secondes déjà écoulées, posé sur `.visuel`) fait reprendre l'animation au lieu de la recommencer.
  Bouton « ↻ Revoir ».
- Dessins : `svgCour` (mur = périmètre tracé et compté, dalles = aire), `svgRect` (`anim: 'tour' | 'tour-somme' | 'aire'`), `svgL(…, anim)`, `svgRegle(…, sauts)`,
  `svgFioles` (`remplir`, `compter`), `svgPartage` (chaudrons), `svgChandeliers` (division avec reste), `svgLigne(…, valeur)` (sauts).
- Vérifier : `outils/defis_anim.py` (animations figées à plusieurs instants) et `outils/defis_video.py` (petit film, horloge virtuelle pour ne pas dessiner la 3D).

## 0.49.0 — les 16 armes Tripo

- `MODELES_ARMES` : 4 modèles par arme (paliers 0, 3, 6, 9). `REGLAGE_ARMES[nom]` : `manche` (hauteur du milieu de la prise, fraction), `taille`, `avant`
  (direction du tranchant ou du devant dans le modèle Tripo), `arbalete` (axe de la crosse-pistolet mesuré entre deux tranches).
- `preparerArmes` place chaque modèle dans le repère de la fente : prise à l'origine, manche selon +Y, avant selon +X; pièce tournée d'un demi-tour
  (comme les armes KayKit) pour que les angles de prise de l'héroïne (`ROT_ARME_HEROINE`) penchent du bon côté. `affinerManche` amincit en x et en z séparément.
- Chargement : le 1er modèle de chaque arme au départ (`ARMES_DEPART`), les 12 autres juste après (`chargerArmesTard`, avant les tenues); icônes refaites.
- `teinterArme` : les armes Tripo gardent leur peinture (voile de 12 %, lueur colorée modérée); les armes KayKit prennent la teinte comme avant.

## 0.50.0 — cape Tripo

- Un seul modèle (`Cape1.json`, crème et or) pour les 3 capes : `textureCape` recolore le crème (peu saturé) et garde l'or (`COULEURS_CAPE`).
- `preparerCape` : le modèle de Tripo avait un pan devant le corps (forme de tabard) : les triangles devant (z < `coupeZ`) et sous les épaules
  (y < `coupeY`) sont retirés. Repère des capes KayKit dans la fente `chest` (dos vers −Z) : `REGLAGE_CAPE` (échelle, position). Double face (l'intérieur se voit).
- Chapeau de mage (`ChapeauMage.json`) : `preparerChapeau` en fait 4 versions (`ChapeauMage0-3`, texture recolorée par `textureChapeau` : seul le violet
  change, l'or reste). `visuelArme('Mage_Hat')` choisit selon `rangHeros(choix.heros)` (beige, mauve, bleu nuit, blanc : les tenues de la magicienne).
  Repère du chapeau KayKit dans la fente `head` (`REGLAGE_CHAPEAU` : échelle, position, inclinaison). Mélusine garde son chapeau KayKit.

## 0.51.0 — talents de fin de partie

- `TALENTS` : 5 talents avec `niveau` (niveau d'aventure atteint, `niveauMax()`); cartes grisées et verrouillées avant (`.talent.ferme`), titre « Talents de fin de partie ».
- Effets : `matPct` et `elemTout` (déjà utilisés par l'équipement), `echo` (`coupEcho` après l'impact : deuxième coup sans critique), `volVie` (soin = dégâts × taux,
  avec le bonus `vampire`), `gardeSerie` (`gardesTalent`, remis à 0 à chaque combat; après le casque à cornes).

## 0.52.0

- `button .pc` : prix sur une pastille sombre (pièce d'or jaune sur bouton jaune).
- `envolerQuestion` (bonne réponse) : copie du calcul (`.question.envol`, réponse en vert) qui monte et s'efface (0,9 s); le calcul suivant s'affiche sans attendre.

## 0.54.0 — donjon sans fin, grimoire, fontaine

- Fontaine : si `pvH >= stats().pvMax`, pas d'énigme : `fontainePleine()` donne l'XP d'un monstre du combat en cours (× talents, × donjon) et ferme la fontaine après 2,4 s.
- Donjon (`donjon = { etage, recordAvant, nouveauRecord, potion }`, `nouveauDonjon`, `etageSuivant`, `preparerEtage`) : `niveauAv = min(10, ceil(étage / 2))`, `combat = min(20, étage)`,
  puis `multDonjon()` (+6 % de PV et +4 % de dégâts par étage après le 20e) et `multXpDonjon()` (XP × 1,25, +2 % par étage après le 20e; or × 1,25).
  Une région par bloc de 5 étages (`ORDRE_DONJON`, les 18 régions dans l'ordre des mondes). Étage multiple de 5 : groupe de 3 (`groupeDuCombat`), puis fontaine et région suivante.
  Multiple de 10 : boss de la région (`monstreDuCombat`), `coffrePalier`, `choisirBonus` (s'il en reste), fontaine. Défaite : `finDonjon()`. Record dans `etat.donjon.record` (étage atteint);
  `recordsDonjon()` lit tous les profils de `banque.joueurs`. Badge `#etageDonjon`. Carte `.niv.donjon` dans `choisirAventure()` quand `niveauDebloque >= 11`.
- Grimoire (page `grimoire`, `afficherGrimoire`) : `etat.stats` (`STATS_NEUVES`) et `etat.grimoire` (`GRIMOIRE_NEUF` : trophées obtenus avec leur date, achats, étoiles dépensées, titre, aura, cadre, potions).
  Les étoiles gagnées se recalculent (`etoilesGagnees`) à partir des `TROPHEES` et des `MEDAILLES` du `BESTIAIRE` (un nom de monstre = une carte; `m.base` garde le nom sans le niveau).
  `verifierGrimoire()` est appelé par `sauver()`; silencieux au chargement d'un profil (rattrape l'avant-0.54.0). Bandeau `#bandeauGloire` pour les trophées et médailles.
- Compteurs : `noterVaincu` (`mortMembre`, `victoire`), `noterVictoire` (régions, combats sans dégâts, boss de justesse, échos), `noterReponse` (`valider`), `degatsCombat`, `echosCombat`,
  `erreursAv`, `sourceCoup = 'etoiles'` (pluie d'étoiles qui achève), chouette sur 3 monstres, ange gardien pendant un boss, records battus.
- Portraits du bestiaire : `capturerPortrait(ac)` 1,6 s après le début d'un combat, dans le moteur des icônes (`rendIcone`), en webp 112 px, gardés dans `localStorage['combat3d-portraits']`
  pour tous les profils. Monstre jamais vaincu : silhouette noire (ou « ? » s'il n'a jamais été vu).
- Récompenses (`RECOMPENSES`) : titres (`#titreGloireHud`, cartes de profil), auras (`AURAS`, `animerAura` dans la boucle : points additifs autour du héros, formes rond/flocon/étoile),
  cadres (`.cadre-bois/argent/or/cristal .embleme`), sac de 6 ingrédients, potion du donjon (`potionSiBesoin` : sous 30 % de PV, +50 %, une fois par partie).

## 0.55.0

- `.bandeau-gloire` : caché avec `visibility` + `opacity`, et remonté de sa hauteur + 90 px (avec `top: 72px`, l'ancien -140 % le laissait par-dessus les onglets).
- Changement de tenue (`lancerAscension`) : `cine.tenue` empêche `scenePour` de refaire la scène avec la nouvelle tenue au début (cause du défaut : `changerEtape('ascension')` voyait que le rang avait changé).
  `ligneDeLumiere` : deux acteurs au même endroit et dans la même pose, coupés par un plan horizontal (`couperTenue` : `clippingPlanes` + bord lumineux ajouté au shader, `uLigne`, `uEclat`), avec un trait, un anneau et des étincelles.
  À la fin, le plan reste à y = 50 pour ne pas recompiler les matériaux. Attention au flou lumineux (bloom) : des valeurs un peu trop fortes font un personnage tout blanc.
- **Village** (page `village`, section « Le village à reconstruire ») : `banque.village = { bat: { id: { n, pot, rabais, essais } }, statue: { n, pot }, donateurs: { profil: { nom, total } } }`, commun à tous les profils
  (gardé à côté de `joueurs`). `BATIMENTS` (bonus par niveau), `COUTS_BAT`, `bonusVillage(k)` ajouté dans `stats()` (pvPct, xpPct, orPct, matPct, degatsPct, armure).
  Statue ouverte quand les 6 bâtiments sont au niveau 5 : `coutStatue(n)` = 20 or × 1,2^n; pierre (1-3), bronze (4-7), or (8 et plus).
- Scène : décor peint `village` (`decors/village-*.webp`, `PLANS_THEME` baisse l'avant-plan), images de `village/` debout à z = -1,75 (`imageV`, 0,0072 unité par pixel, même échelle pour tous), un site tous les 7,6.
  Le héros reste sur place et `defil` fait glisser le chemin (`allerSite`). Image 1 = niveaux 0-1, 2 = niveaux 2-3, 3 = niveaux 4-5; `OBJETS_NIVEAU` ajoute les objets.
- `donner` → `finirChantier` → `construire` : poussière, ligne de lumière (`couperTenue`, comme les tenues), éclair, titre. L'état est sauvegardé avant l'animation : on peut quitter la page n'importe quand.
- `questionMacon(niv)` : manque et somme (1), multiplication et monnaie sur 1 or (2), or + argent et partage (3), 10 % et 50 % (4), prix après rabais (5).
- Images : `scripts/decouper-village.py` (retire le magenta, sépare les pièces, corrige les halos des lanternes). Trophées de la famille « Village » : `stats.dons`, `stats.chantiers`, `stats.macon`.

## 0.55.1

- `chercherMiseAJour(forcer)` : au démarrage, dans `afficherVue('accueil' | 'profils')` (au plus une fois par 30 s) et avec le bouton `#btnVerifMaj` (`#verifMaj`, seulement dans l'application). Répond `nouvelle`, `ajour` ou `erreur`.
  Rien n'est vérifié pendant un téléchargement (`majEnCours`). Le bouton laisse sa place au bandeau quand une version est disponible.

## 0.55.2 — joie des héros, nouvelle école

- **`brasOuverts(sc, clip)`** (appelé par `preparerTripo` pour `Cheer` et `Jump`, héros seulement) : le clip Mixamo « victoire » levait les bras à 60°, devant le visage. À 30 images/s, quand la main monte (−45° à 25°), l'épaule, le bras, l'avant-bras et la main glissent vers une pose ouverte calculée à partir de la pose de repos : bras à 4°, avant-bras à 14°, un peu vers l'avant (12°), pouce vers le haut, arme penchée de 12° vers l'extérieur. `JOIE.bat` garde un quart du mouvement d'origine. `window.__joie` : réglage à l'essai. Environ 10 ms par clip.
- `ROT_ARME_HEROINE[…].joie` : angle de l'arme dans la main pendant `Cheer`/`Jump` (bâton).
- `joieHeros` et `joieV` ne cachent plus les armes. `RECUL_TUTEUR` : à la tour, le tuteur recule pendant la joie (l'arme levée touchait le chapeau de Mélusine).
- **École** : nouvelle image (`village/ecole-1..3.webp`), sans cheminée, donc sans fumée.

## 0.56.0 — entrer dans les bâtiments du village

- **Images** : `village/interieurs/<id>-1..3.webp` (1920 × 1080, ruine, réparé, magnifique), chargées à l'entrée et libérées à la sortie. Même pièce et même caméra dans les 3 états.
- **`PIECES`** : pour chaque bâtiment, `sol` (polygone où l'on peut marcher, en fractions de l'image), `depart` et `arrivee` du héros, `porte` (décalage sur la façade), `feux`, `lueurs`, `musique` et `mots` (une phrase par état). La statue n'a pas d'intérieur.
- **Perspective** : caméra droite à hauteur d'yeux (`YEUX_PIECE`), horizon au milieu de l'image. `solPiece(u, v)` donne la position dans le monde d'un point du plancher, `uvPiece` fait l'inverse; le héros rapetisse donc en s'éloignant. `borneSol` le garde devant les meubles et dans le cadre.
- **Déroulement** : `entrerBatiment()` (iris sur la porte, `monterPiece`, le héros entre), `transformerPiece()` si `etat.visites[id]` est plus petit que l'état actuel (ligne de lumière), `animerVisite(dt)` (marche, feu, poussière, étincelles), `sortirBatiment()`; `demonterPiece()` remet le village en place, aussi quand on change d'onglet. `etat.visites` est propre à chaque joueur.
- **Commandes** : bouton « Entrer », clic sur le bâtiment, ↑ ou Entrée; dans la pièce, flèches ou clic sur le plancher, « Sortir » ou Échap.

## 0.57.0 — dernière tenue au défi 9, ascenseur du donjon

- **`PALIERS_TENUES = [3, 6, 9]`** (avant : 3, 6, 10). `etat.rangFete[id]` garde le rang de tenue déjà fêté à la tour; il est créé dans `chargerEtat` avec les anciens paliers. Un joueur qui a déjà 9 étages reçoit donc l'annonce au vestiaire (`annoncerTenue`) et l'ascension (`feterTenue`). `modeleHeros` attend la fête pour montrer la tenue; les pouvoirs sont actifs tout de suite.
- **Ascenseur** : `etat.donjon.ascenseur` = plus haut arrêt débloqué (11, 21, 31…), `etat.donjon.depart` = dernier départ choisi. `prixArret(e)` = `PRIX_ARRET` (5 or) × (e − 1) / 10. Un arrêt se débloque dans l'ordre, une seule fois, par joueur, si le record est d'au moins `e` (`debloquerArret`), dans la fenêtre `#choixAscenseur` ou au coffre du palier (`coffrePalier`).
- **Départ** : `ouvrirAscenseur()` s'ouvre dès que le record est de 11; sinon le donjon commence à l'étage 1. `partirDonjon(e)` → `nouveauDonjon(depart)` : portes `#portesAsc` pendant le chargement (`monteeAscenseur`), PV pleins, un choix de bonus par tranche de 10 étages sautée. Rien d'autre n'est donné pour les étages sautés (ni XP, ni or, ni coffres).
- **Avant-plan peint** : `PLANS_PEINTS.proche.dist` passe de 4 à 2,2. Le plan d'ombre du sol écrit la profondeur et coupait les fougères quand la caméra est proche (vestiaire). `placerPeint` ne copie plus les enfants de la caméra dans `camRef` (ils s'accumulaient).

## 0.58.0 — casques, bouclier, livre, coffre, pièce et carreau Tripo

- **`REGLAGE_OBJETS`** et **`preparerObjets`** : `Knight_Helmet` (`CasqueMetal`), `Barbarian_Hat` (`CasqueCornes`), `Round_Shield` (`Bouclier`), `Spellbook_open` (`Livre`) remplacent les pièces KayKit dans `garderobe`, sous le même identifiant (sauvegardes inchangées). Modèle centré, posé à y = 0, tourné (`rot`), mis à l'échelle (`ech`, nombre ou [x, y, z]) puis placé dans le repère de la fente (`pos`). `window.__objets` : réglage à l'essai.
- **Casques** : réglés sur la tête des 8 tenues (le casque de métal a été réduit en 0.58.1). Dans le repère de `head`, cheveux compris : x ±0,55, z −0,53 à 0,45, haut à 0,9.
- **Cimier** : `COULEURS_CIMIER` par héros et par rang (`CasqueKnight0-3`, `CasqueMage0-3`, choisis par `visuelArme`), comme le chapeau de mage. `peindre(img, f)` recolore une texture pixel par pixel; seul le bleu change.
- **Coffre** : le modèle Tripo est une seule surface fermée. `modeles/source/objets/coffre_vers_json.py` la coupe à la rainure et ajoute le rebord, les parois et la voûte du couvercle. Mêmes noms de nœuds que KayKit (`chest_gold`, `chest_gold_lid`). Le tas de pièces est ajouté par `preparerObjets`.
- **Pièces** : `MAT_PIECE` (or, argent, cuivre), 3 matériaux partagés, modèle allégé à 970 triangles; échelle en vol 1,6 (avant 2,2). **Carreau** : pointe vers −X.
- **`brillerObjet`** : la lueur ★ s'ajoute à la lumière propre des objets peints; avant, elle la remplaçait, et un objet ★1 était plus sombre qu'un objet ★0.
- Vestiaire : caméra un peu plus haute (les cornes touchaient le haut de l'image).
- Encore KayKit : Mélusine et son chapeau, les squelettes et leurs armes. Encore faits par programme : torche, sablier, fiole, lanterne, anneaux.

## 0.58.1 — casque ajusté, garde des armes

- **Cheveux aplatis sous le casque** : `serre: true` dans `REGLAGE_OBJETS` (casque de métal seulement). `mesurerParoi` décrit la paroi intérieure du casque par une grille de rayons autour de `CENTRE_TETE`; `geometrieCasquee` ramène dessous les sommets de la tête qui dépassent (rien ne bouge devant l'ouverture du visage). Une géométrie par modèle, gardée dans `modeles[nom].casquees`, mise et enlevée par `ajusterCheveux` (appelée par `porter`). Le casque peut donc être à la taille de la tête : échelle 1,3 au lieu de 1,86.
- **`ROT_ARME_HEROINE`** (les deux héros) : l'épée et la hache ont maintenant un angle de garde (`repos`), comme le bâton (0,7 → 0,8 : il touchait le bord du chapeau de mage). Nouveau : `touche`, pour `Hit_A` et `Block` (la main est près du menton, l'arme traversait la tête).
- **`MOULINET`** : pendant les 29 premiers % d'un clip `…Melee_Attack…`, l'arme fait un tour complet par le bas et par derrière. `majPrise(ac, nom, vitesse)` suit la vitesse du clip; un jeton annule le mouvement si un autre geste commence.
- Marges mesurées entre l'arme et la tête, le casque ou le bouclier, pour les 8 tenues et les armes des paliers 1 et 4 : positives en garde avec le casque de métal et le chapeau de mage. Reste : l'arbalète touche un peu la tête pendant la joie.

## 0.58.2 — pièces données dès la victoire

- `victoire()` ajoute les pièces à `etat.cuivre` et règle `orCible` en même temps que l'expérience, avant l'animation de la défaite du monstre. `coffre(gain)` n'est plus que l'animation. Avant, `attenteSuite` devenait vrai 0,6 s avant l'appel de `coffre()` : Entrée ou un clic pendant ce temps faisait perdre les pièces.

## 0.59.0 — une seule fenêtre, copies de secours, espace parent

- **Une seule fenêtre** : plugin `tauri-plugin-single-instance` (premier plugin de `main.rs`). Avant, une deuxième fenêtre réécrivait progres.json avec sa vieille copie en mémoire.
- **Copies de secours** (`src-tauri/src/sauvegarde.rs`, testé par `cargo test`) : `Documents\Jeu de maths\copies de secours\progres-AAAA-MM-JJ-HHhMMmSS.json`. Avant chaque écriture, si la dernière copie a au moins 30 minutes, progres.json est copié; on garde les 20 plus récentes. `lire_progres` : fichier illisible → mis de côté (`progres-illisible-….json`) et remplacé par la dernière copie lisible. Pour revenir en arrière à la main : fermer le jeu, copier la copie voulue à la place de progres.json.
- **Espace parent** (revu dans la 0.59.1) : bouton « 🔒 Parent » de l'écran d'accueil seulement (`ouvrirParent`). Un seul code pour tout le monde, `CODE_PARENT` dans `index.html` : JF sait que le dépôt est public et l'accepte. Ne pas l'écrire dans NOUVEAUTES.md, que les enfants lisent dans le jeu. 5 mauvais essais → une minute d'attente (en mémoire seulement). `donnerParent(id, cuivre, xp)` ajoute ou enlève des pièces et de l'XP, jamais sous 0; le profil actif passe par `etat` et `sauver()`.
- Une écriture refusée par Windows reste silencieuse (choix de JF : un avertissement ferait paniquer les enfants). La victoire suivante réécrit tout.

## 0.59.2 — boss à tour de rôle, trophées de série, confirmation de l'ascenseur

- **`bossDeLaRegion(R)`** remplace le tirage au hasard dans les régions à plusieurs boss (cimetière, citadelle, trône), en aventure et dans le donjon. Ordre : jamais vaincu, puis jamais vaincu avec ce héros, puis le moins récemment vaincu dans cette région (`etat.stats.tourBoss[region]`, mis à jour par `noterVaincu`). Après une défaite, le même boss revient.
- **Séries** : `serieMax` était calculé avec `serie`, le compteur du coup critique, qui retombe à 0 à chaque critique et à chaque combat (4 au plus) : les trophées étaient impossibles. Nouveau compteur `etat.stats.suite`, remis à 0 seulement par une erreur, même pardonnée par le casque à cornes ou la Série protégée. La fontaine ne compte pas.
- **Ascenseur** : confirmation au coffre du palier et dans `#choixAscenseur` (`afficherArrets(neuf, demande)`). **Entrée choisit toujours « Non »**, car les enfants la martèlent. `donjon.depense` et `bilanPieces()` : gagné, payé, bourse, à la défaite et dans le message d'abandon.

## 0.60.0 — l'île des dompteurs, quartier des créatures, nouvelle page d'accueil

- **L'île des dompteurs** : deuxième aventure, dans `ile/` (tout est expliqué dans `ile/README.md`). `chargerIle()` charge le module une seule fois; il reçoit les outils du jeu dans un objet `M` (`preparerIle`). La progression est dans `etat.ile`, propre à chaque joueur.
- **Quartier des créatures** : `changerRue('quartier')`. Le village a maintenant deux rues (`SITES_VILLAGE`, `SITES_QUARTIER`); ▶ après le dernier bâtiment passe à l'autre. `HABITATS` : 5 habitats, payés en essences et en pièces (`banque.village.hab`), avec un bonus pour les héros dans `bonusVillage`.
- **Compagnon du héros** : `installerCompagnon`, `pouvoirCompagnon`, `animerCompagnon`; règles dans `ile/compagnon.js`. **Renfort** : `RENFORT`.
- **Grimoire** : onglet Album (`ile.ouvrirAlbum()`), famille de trophées « Île des dompteurs ». Ces trophées lisent `etat.ile` directement, sans charger le module.
- **Page d'accueil** : décor `accueil` (`python3 scripts/ile/decor_accueil.py` l'assemble avec des plans existants : le château à gauche, le volcan à droite; il ne défile pas). `TABLEAU` : héros et monstres. `DOMPTEURS_TITRE`, `CREATURES_TITRE`, `NAVIRE_TITRE` : ils arrivent dès que l'île est chargée (`installerAmisTitre`), sans retarder le démarrage, et sont retirés quand on quitte l'accueil.
- **Bogue réglé** : au village, « Entrer » et les flèches ne répondaient pas à la souris (`.hud` a `pointer-events: none`) : `.ui-village button { pointer-events: auto }`.

## 0.60.1 — les styles de l'île restent dans l'île

`ile/ile.css` est chargé dès la page d'accueil depuis la 0.60.0, et ses classes courtes (`.ferme`, `.rangs`) changeaient aussi le grimoire, les talents, la forge et l'ascenseur du donjon. Chaque règle commence maintenant par `:where(#uiIle, #encIle)` (aucune priorité ajoutée, donc la même apparence sur l'île), et les animations par `ile-`. À lancer après un changement de style : `python3 scripts/ile/verifier_styles.py`.

## 0.60.2 — les cinématiques de l'île réparées

La 0.60.1 limitait les styles à `#dansIle`, mais les cinématiques (`.cine`) sont ajoutées dans son parent, `#uiIle` : elles n'avaient plus aucun style. La portée est maintenant `:where(#uiIle, #encIle)`. Après un changement dans `ile.css`, rejouer aussi la première visite (nouveau profil, onglet « Île ») : le vérificateur ne voit pas si une règle ne touche plus rien.

## 0.60.3 — les étoiles et la cloche à la souris

- **50 étoiles** : `col` valait 20, qui ne divise pas 50, et le jeu se rabattait sur 4 colonnes (13 rangées, « Vérifier » hors de l'écran). `colonnesCiel()` choisit toujours un diviseur.
- **Souris** : `#dansIle > * { pointer-events: none }` l'emportait sur `.ui-ile .enigme { pointer-events: auto }` depuis le début de l'île. Seuls les boutons répondaient : ni les étoiles, ni la cloche, ni le défilement d'un bilan. La règle est maintenant `:where(#dansIle) > *`.
- **Filet de sécurité** : `tenir(boite)` réduit une énigme qui dépasserait de son panneau.
- **Contrôle** : `python3 scripts/ile/verifier_panneaux.py` ouvre 15 000 énigmes et questions à 5 tailles de fenêtre et vérifie que rien ne dépasse et que tout se clique. Les essais précédents répondaient au clavier : ils ne voyaient pas ces bogues.

## 0.60.4 — revoir les vidéos de l'île

Bouton « 🎬 Vidéos » au camp (`pageVideos` dans `ile/ile.js`) et « 🎬 Revoir la vidéo » dans la fenêtre du navire. `VIDEOS` : les 5 cinématiques, avec `vue(col)` qui dit si l'histoire est rendue là (rien n'est ajouté à la sauvegarde, donc une vidéo manquée est offerte aussi). `revoir(v, apres, bouton)` joue la vidéo sans rien changer à la partie. Une nouvelle cinématique : l'ajouter à `VIDEOS`.

## 0.61.0 — Mélusine et Grognak

- **Modèles** : `Melusine.json` et `Grognak.json` (Tripo, dessins dans `references/monstres/`, fabrication dans `modeles/source/monstres/`), dans `MONSTRES_TRIPO` et `ALIAS_TRIPO`, chargés au départ. Ils remplacent le mage KayKit et `q_Big_Orc` à la forge, à la hutte, à la page des défis et dans les tours. `q_Big_Orc` reste un monstre du marais.
- **`MONSTRES_TRIPO`** : `joie: true` applique `brasOuverts` à `Cheer` et `Jump`; `mains` ferme les doigts en partie (0 : ouverts, 1 : poing).
- **Marteau de Grognak** : `marteauGrognak()` (géométrie simple, main gauche). `gestesMarteau(g)` calcule les gestes au chargement avec `brasVers` (bras à deux os) : le marteau reste sur l'épaule au repos, en dansant et quand il est touché, et le clip `Weapon` lève puis abat le marteau. Réglages dans `MARTEAU` (poing, direction du manche et coude, en mètres du jeu; `coup` : moment de l'impact, lu par `animationForge`). Le marteau passe devant puis au-dessus de sa tête, jamais à travers.
- **Piège** : l'AnimationMixer ne réécrit pas un os dont la pose n'a pas changé. Pour calculer un clip image par image, remettre tous les os à leur pose de base à chaque image.
- **Hutte** : Mélusine est peinte en couleurs claires, la lumière du chaudron la brûlait : couleur à 62 %, lueur propre à 0,16.
- **`vivre(ac)`** : au repos, ils dansent toutes les 9 à 18 secondes (forge et hutte).

## 0.62.0 — 20 nouveaux monstres

Tous les monstres de la forêt, du marais, des montagnes, du volcan et du cimetière sont des modèles Tripo (dessins : `references/monstres/`). Les mondes 2 et 3 et le donjon les reprennent, teintés. **Les noms n'ont pas changé** : le grimoire compte les victoires par nom.
Il reste les anciens modèles Quaternius pour les champignons, le désert, la jungle et Crapaudin.

- **Deux jambes** (13) : dans `MONSTRES_TRIPO`, avec les animations du Crapaud (`ALIAS_TRIPO`). `hauteur` comprend la coiffe; garder 1,06 au plus pour un boss, sinon sa tête passe sous son panneau de vie. `clair` assombrit un personnage tout blanc.
- **`arme: 'lame'` ou `'baton'`** : `gardeArmee` place le bras droit au repos (arme devant lui, réglages dans `GARDES`) et garde les bras baissés quand il est touché.
- **Sans squelette** (7) : dans `PETITS`. `preparerPetit` met la maille à 1 de haut dans un nœud `corps`; `gestesPetit` calcule les gestes selon le `genre` : `gelee`, `saut`, `fantome` ou `ailes`. Les ailes sont une forme cible (morph) : `ailes: [x, y]` dit où elles commencent. L'attaque et le sort touchent à 0,42 du geste, comme `attaqueMonstre` l'attend.
- **Teintes** : `repeindre` recolore d'après la clarté de la peinture (multiplier par une teinte la salissait). `force` (0,72 par défaut) se règle dans la fiche du monstre.
- **Portraits du bestiaire** : `portraitsModeles` note le modèle de chaque portrait. Si le modèle a changé, le vieux portrait est jeté et `refairePortraits` le refait à l'ouverture du bestiaire.
- **Essai** : `scripts/jouer_tout_seul.py` joue des aventures et le donjon au complet. Tous les chemins ont été joués, les 91 monstres ont été vus, sans erreur.

## 0.62.1 — les boss visibles en entier

Aux niveaux élevés, jusqu'à 70 % de la tête d'un boss passait sous son panneau de vie, ou sortait de l'écran (déjà vrai avec le Roi crapaud et le Yéti au niveau 4).

- **Panneau** : `.scene.combat-boss .bloc.d` est au centre (sous l'étage dans le donjon). La classe est posée par `installerGroupe`.
- **`cadrer`** (appelé par `creerMonstre`) projette la silhouette de repos du modèle (`silhouette`, calculée une fois) avec la caméra de combat : la taille diminue tant que le haut dépasse `HAUT_BOSS` (3,5 % de l'écran) ou `HAUT_MONSTRE` (17,5 %, sous le panneau), puis le monstre est avancé s'il dépasse à droite. Un nouveau modèle, même très grand, est donc cadré tout seul.
- Les petites barres de vie suivent le vrai sommet du monstre (`ac.sommet`).
- **Contrôle** : `scripts/verifier_cadrage.py` mesure les 91 monstres seuls, en groupe et en boss, à plusieurs niveaux.
