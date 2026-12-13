# Combat de maths 3D (prototype)

Nouvelle version du jeu, en essai : un héros (guerrier ou mage) affronte des monstres en 3D.
Chaque bonne réponse est une attaque; le monstre attaque à intervalles réguliers.

Pas encore dans l'application Windows : pour l'essayer, servir ce dossier avec un petit serveur web
(par exemple `python3 -m http.server` dans `combat-3d/`, puis ouvrir `http://localhost:8000`).
Ouvrir `index.html` directement ne fonctionne pas, parce que le navigateur refuse alors de charger les modèles 3D.

## Ce qu'il y a dedans

| Fichier | Rôle |
|---|---|
| `index.html` | Tout le jeu : vestiaire (classe, équipement, boutique), aventure (combats, boss, bonus, fontaine, choix du chemin) |
| `lib/` | Three.js 0.170 (moteur 3D) et quelques modules : chargeur glTF, bloom |
| `modeles/*.json` | Modèles 3D au format glTF (données intégrées en JSON) |

## Comment ça se joue

- **Vestiaire** : choisir le guerrier ou le mage, acheter de l'équipement avec les pièces (cuivre, argent, or; 10 pour 1).
- **Le calcul dépend de l'arme** (niveau 1 à 7) : additions simples, additions à 2 chiffres, soustractions,
  soustractions avec emprunt, multiplications (tables 2, 3, 4, 5, 10), multiplications (tables 6 à 9), calculs en 2 étapes.
- **Niveau de l'aventure** : monstres plus forts et trésors plus gros (jusqu'au niveau de la meilleure arme possédée).
- **Aventure** : 5 combats par région, le 5ᵉ est un boss. Coup critique après 4 bonnes réponses de suite.
  Après chaque boss : un bonus à choisir (pour cette partie seulement), une fontaine de guérison (petit problème écrit, 3 essais),
  puis le choix du chemin (forêt → marais ou montagnes → … → cimetière hanté).
- La progression est gardée dans le navigateur (`localStorage`, clé `combatMaths.v3`).

Crédits et licences : voir [CREDITS.md](CREDITS.md).
