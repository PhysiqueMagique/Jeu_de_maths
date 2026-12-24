// Les familles et les créatures de l'île (données seulement). Les modèles sont dans ile/modeles/<modele>.json.
// En attendant son modèle Tripo, une créature est un relief gonflé à partir de son image (scripts/ile/gonfler_image.py), dans le même fichier.
export const FAMILLES = {
  feu: { nom: 'Feu', icone: '🔥', notion: 'Fractions', bat: 'plante', couleur: '#ff8a2a', couleurs: [0xfff2b0, 0xff9a2a, 0xd8300a], decor: 'lanternes', habitat: 'Nid de braise', lieu: 'La vallée des lanternes', carte: [25.5, 60] },
  eau: { nom: 'Eau', icone: '💧', notion: 'Nombres décimaux', bat: 'feu', couleur: '#46b4ff', couleurs: [0xffffff, 0x7ad4ff, 0x2a78e0], decor: 'recif', habitat: 'Lagon', lieu: 'Le récif des bulles', carte: [76.5, 60] },
  plante: { nom: 'Plante', icone: '🌿', notion: 'Nombre manquant', bat: 'eau', couleur: '#7ed058', couleurs: [0xf4ffc0, 0x8ae05a, 0x2f8a3a], decor: 'jardin', habitat: 'Arbre-cabane', lieu: 'Le jardin géant', carte: [50.5, 49] },
};
// Les lieux pas encore ouverts : cachés par la brume sur la carte (leurs décors sont prêts : aurores, observatoire)
export const LIEUX_FERMES = [{ nom: 'La baie des aurores', icone: '❄️', carte: [35.5, 31] }, { nom: 'L’observatoire des lunes', icone: '⭐', carte: [64, 30] }];
// sorte : amitie = nombre de rencontres réussies avant qu'elle rejoigne le camp; brume : épaisseur de la brume; force : dégâts à la brume
export const SORTES = {
  petit: { nom: 'Petit', amitie: 1, brume: 1, force: 1, coup: 1, taille: .62 },
  compagnon: { nom: 'Compagnon', amitie: 2, brume: 1.35, force: 1.2, coup: 1.2, taille: .72 },
  gardien: { nom: 'Gardien', amitie: 3, brume: 2.7, force: 1.45, coup: 1.1, taille: 1.12 },
};
export const ESPECES = {
  braisille: { nom: 'Braisille', famille: 'feu', sorte: 'petit', modele: 'Braisille', mots: 'Un bébé flamme. Elle éternue des étincelles et s’excuse chaque fois.' },
  flaminou: { nom: 'Flaminou', famille: 'feu', sorte: 'compagnon', modele: 'Flaminou', mots: 'Un chat tout en flammes. Il ronronne comme un bon feu de camp.' },
  brasier: { nom: 'Grand Brasier', famille: 'feu', sorte: 'gardien', modele: 'GrandBrasier', mots: 'Le gardien du feu. En hiver, tout le village s’endort contre lui.' },
  bullou: { nom: 'Bullou', famille: 'eau', sorte: 'petit', modele: 'Bullou', mots: 'Une goutte d’eau vivante. Quand elle est gênée, elle devient deux fois plus grosse.' },
  loutronde: { nom: 'Loutronde', famille: 'eau', sorte: 'compagnon', modele: 'Loutronde', mots: 'Une loutre tout en eau. Elle collectionne les coquillages et les classe du plus petit au plus grand.' },
  tortulagon: { nom: 'Tortulagon', famille: 'eau', sorte: 'gardien', modele: 'Tortulagon', mots: 'Le gardien de l’eau. Les petites créatures se baignent dans le lagon de sa carapace.' },
  pousselin: { nom: 'Pousselin', famille: 'plante', sorte: 'petit', modele: 'Pousselin', mots: 'Un bourgeon tout neuf. Il enterre des graines, oublie où, et découvre des fleurs partout.' },
  ecurfeuille: { nom: 'Écurfeuille', famille: 'plante', sorte: 'compagnon', modele: 'Ecurfeuille', mots: 'Un écureuil tout en feuilles. Sa queue change de couleur en automne.' },
  bosquison: { nom: 'Bosquison', famille: 'plante', sorte: 'gardien', modele: 'Bosquison', mots: 'Le gardien de la forêt. Il marche lentement pour ne pas réveiller les oiseaux de son dos.' },
};
// Les personnages du joueur. modele : provisoire (les héros sans arme) en attendant les modèles Tripo → './ile/modeles/Dompteuse.json' et 'Dompteur.json'
export const DOMPTEURS = {
  dompteuse: { nom: 'La dompteuse', modele: './modeles/Heroine.json', image: './ile/images/dompteuse.webp', mots: 'Curieuse de tout. Elle parle doucement, et les créatures l’écoutent.' },
  dompteur: { nom: 'Le dompteur', modele: './modeles/Chevalier.json', image: './ile/images/dompteur.webp', mots: 'Toujours prêt à partir. Il rit fort, et les créatures rient avec lui.' },
};
export const FEMININS = ['braisille', 'loutronde']; // « Loutronde est prise dans la brume »
export const especeDe = (famille, sorte) => Object.keys(ESPECES).find(id => ESPECES[id].famille === famille && ESPECES[id].sorte === sorte);
export const DEPARTS = ['braisille', 'bullou', 'pousselin'];
