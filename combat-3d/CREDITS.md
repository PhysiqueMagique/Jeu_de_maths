# Crédits

## Modèles 3D

Sauf les modèles faits avec Tripo AI (voir plus bas), tous les modèles sont dans le domaine public (licence **CC0 1.0**, https://creativecommons.org/publicdomain/zero/1.0/).
Ils ont été allégés (animations inutiles retirées, compression) et convertis en glTF JSON pour ce jeu.

- **KayKit**, par Kay Lousberg (https://kaylousberg.com) :
  - Character Pack: Adventurers 1.0 — pièces de costume et anciennes armes
  - Character Pack: Skeletons 1.0 — armes des squelettes
- **Ultimate Monsters**, par Quaternius (https://quaternius.com) — monstres des régions (fichiers `q_*.json`)
- **Les héros** (la magicienne, `Heroine.json`, et le chevalier, `Chevalier.json`; leurs tenues : Apprentie, Enchanteresse et Archimage, `Heroine2.json` à `Heroine4.json`; Écuyer, Chevalier aguerri et Paladin légendaire, `Chevalier2.json` à `Chevalier4.json`) les monstres **Crapaud chevalier** (`Crapaud.json`) et **Yéti des cimes** (`Yeti.json`), et les nouvelles armes (4 modèles par arme : `Epee1-4.json`, `Hache1-4.json`, `Arbalete1-4.json`, `Baton1-4.json`) la cape (`Cape1.json`) et le chapeau de mage (`ChapeauMage.json`) : modèles créés par Jean-François Désilets avec **Tripo AI** (https://www.tripo3d.ai),
  forfait gratuit : modèle public sous licence **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), pour un usage non commercial.
  Depuis 0.58.0, aussi créés par Jean-François Désilets avec Tripo AI (abonnement professeur, décembre 2026) : les casques (`CasqueMetal.json`, `CasqueCornes.json`), le bouclier (`Bouclier.json`), le livre de sorts (`Livre.json`), le coffre (`Coffre.json`), la pièce (`Piece.json`) et le carreau d'arbalète (`Fleche.json`).
  Depuis 0.61.0 : **Mélusine** (`Melusine.json`) et **Grognak** (`Grognak.json`), images de Jean-François Désilets et de Claude faites avec Gemini, modèles 3D faits avec Tripo AI (même abonnement).
  Depuis 0.62.0, de la même façon : les 20 monstres de la forêt, du marais, des montagnes, du volcan et du cimetière (`Squelette*.json`, `RoiSquelette.json`, `Gelee*.json`, `OrcDesMarais.json`, `PetitYeti.json`, `Pigeon.json`, `OiseauBleu.json`, `Diablotin.json`, `Gargouille.json`, `BebeDragon.json`, `Demon.json`, `DragonDeLave.json`, `Fantome*.json`, `OrcSquelette.json`).
  Modifié pour le jeu : animations ajoutées et reciblées, mains fermées, conversion en glTF JSON (voir `modeles/source/heroine/`).
  Animations « Sword And Shield Slash », « Sword And Shield Idle », « Sword And Shield Death », « Gunplay », « Victory », « Header Soccerball » et « Dying » : **Mixamo** (Adobe, https://www.mixamo.com).

## Décors peints

- Images des décors (`decors/`) et icônes des bonus (`bonus/`) : créées par Jean-François Désilets avec un générateur d'images, pour ce jeu. Fond uni retiré et converties en WebP.

## Bibliothèque

- **Three.js** 0.170 (https://threejs.org), licence MIT : voir [lib/LICENSE-three.txt](lib/LICENSE-three.txt).

## Musique et sons

- Musiques composées pour le jeu (`musique/source/composer.py`, et `composer_ile.py` pour l'île des dompteurs), rendues avec **FluidSynth** et la banque de sons **FluidR3_GM** (Frank Wen, licence MIT).
- Effets sonores synthétisés dans le jeu (Web Audio), sans fichier.

## Police

- **Cinzel Decorative**, par Natanael Gama (titres), licence SIL Open Font License 1.1 : voir [polices/OFL-Cinzel-Decorative.txt](polices/OFL-Cinzel-Decorative.txt).
- **Village** (0.55.0) : images des bâtiments, de la statue, des objets et du fond générées par JF avec une IA d'images, découpées pour le jeu.
- **Intérieurs du village** (0.56.0) et nouvelle école (0.55.2) : images générées avec Gemini (compte de JF).
- **Les lieux et la carte de l'île des dompteurs** (`decors/plage|lanternes|recif|jardin|aurores|observatoire-*.webp`, `ile/images/`, avec les portraits des deux dompteurs) : images de Jean-François Désilets et de Claude, faites avec Gemini.
- **La cinématique de l'arrivée sur l'île et les icônes du sentier** (`ile/images/histoire/`, `ile/images/etape-*`, `objet-*`, `embleme-*`) : images de Jean-François Désilets et de Claude, faites avec Gemini.
- **Les créatures de l'île des dompteurs** (`ile/modeles/`, en construction) : images de Jean-François Désilets et de Claude, faites avec Gemini; les 15 créatures, la dompteuse et le dompteur : modèles 3D créés avec Tripo AI (abonnement professeur de Jean-François Désilets); leur repos et leur marche viennent des deux héros.
