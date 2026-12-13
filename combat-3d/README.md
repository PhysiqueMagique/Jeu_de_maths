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
| `polices/` | Police Cinzel Decorative (titres), pour qu'elle fonctionne sans Internet |
| `lib/` | Three.js 0.170 (moteur 3D) et quelques modules : chargeur glTF, bloom |
| `modeles/*.json` | Modèles 3D au format glTF (données intégrées en JSON) |

## Comment ça se joue

- **Vestiaire** : choisir le guerrier ou le mage, acheter de l'équipement avec les pièces (cuivre, argent, or; 100 pour 1).
- **Le calcul dépend de l'arme** (niveau 1 à 7) : additions simples, additions à 2 chiffres, soustractions,
  soustractions avec emprunt, multiplications (tables 2, 3, 4, 5, 10), multiplications (tables 6 à 9), calculs en 2 étapes.
- **Niveau de l'aventure** : monstres plus forts et trésors plus gros (jusqu'au niveau de la meilleure arme possédée).
- **Aventure** : 5 combats par région, le 5ᵉ est un boss. Coup critique après 4 bonnes réponses de suite.
  Après chaque boss : un bonus à choisir (pour cette partie seulement), une fontaine de guérison (petit problème écrit, 3 essais),
  puis le choix du chemin (forêt → marais ou montagnes → … → cimetière hanté).
- **Écran titre** : « Jouer » (ou Entrée) mène au choix du profil; « Ancienne version du jeu » mène à `../index.html`.
  Dans l'application : boutons plein écran et quitter, et bandeau « Nouvelle version disponible » (même mise à jour que l'ancien accueil).
- **Profils** : chacun a sa partie (pièces, équipement, record, niveau). Dans l'application, ils sont gardés dans `progres.json`, section `combat3d` :
  `{ version (2 depuis 0.18.1 : 100 cuivre = 1 argent), courant, joueurs: { id: { nom, couleur, creeLe, jeu: { cuivre, possede, heros, equip, record, niveauAventure } } } }`.
  Le reste du fichier (l'ancien jeu) est relu et réécrit tel quel. Dans un fureteur : `localStorage`, clé `combatMaths.profils`.

Crédits et licences : voir [CREDITS.md](CREDITS.md).
