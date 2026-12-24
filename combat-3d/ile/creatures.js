// Les familles et les créatures de l'île (données seulement). « bat » : chaque famille est forte contre deux autres, et deux autres sont fortes contre elle. Les modèles sont dans ile/modeles/<modele>.json.
// En attendant son modèle Tripo, une créature est un relief gonflé à partir de son image (scripts/ile/gonfler_image.py), dans le même fichier.
export const FAMILLES = {
  feu: { nom: 'Feu', icone: '🔥', notion: 'Fractions', bat: ['plante', 'glace'], couleur: '#ff8a2a', couleurs: [0xfff2b0, 0xff9a2a, 0xd8300a], decor: 'lanternes', habitat: 'Nid de braise', lieu: 'La vallée des lanternes', carte: [25.5, 60] },
  eau: { nom: 'Eau', icone: '💧', notion: 'Nombres décimaux', bat: ['feu', 'etoile'], couleur: '#46b4ff', couleurs: [0xffffff, 0x7ad4ff, 0x2a78e0], decor: 'recif', habitat: 'Lagon', lieu: 'Le récif des bulles', carte: [76.5, 60] },
  plante: { nom: 'Plante', icone: '🌿', notion: 'Nombre manquant', bat: ['eau', 'etoile'], couleur: '#7ed058', couleurs: [0xf4ffc0, 0x8ae05a, 0x2f8a3a], decor: 'jardin', habitat: 'Arbre-cabane', lieu: 'Le jardin géant', carte: [50.5, 49] },
  glace: { nom: 'Glace', icone: '❄️', notion: 'Nombres négatifs', bat: ['eau', 'plante'], couleur: '#9fd8ee', couleurs: [0xffffff, 0xa8e6ff, 0x4a9ad8], decor: 'aurores', habitat: 'Igloo de cristal', lieu: 'La baie des aurores', carte: [35.5, 31], amis: 3 },
  etoile: { nom: 'Étoile', icone: '⭐', notion: 'Pourcentages', bat: ['feu', 'glace'], couleur: '#c79bf2', couleurs: [0xfff6c8, 0xffd75a, 0x9a6ae0], decor: 'observatoire', habitat: 'Pavillon des étoiles', lieu: 'L’observatoire des lunes', carte: [64, 30], amis: 5 },
};
// « amis » : nombre d'amis au camp pour que la brume se lève sur ce lieu (les trois premiers sont ouverts dès le début)
export const ouvert = (col, f) => Object.values(col.creatures).filter(c => c.libre).length >= (FAMILLES[f].amis || 0) || Object.keys(ESPECES).some(id => ESPECES[id].famille === f && col.creatures[id]);
// sorte : amitie = nombre de rencontres réussies avant qu'elle rejoigne le camp (un gardien n'attend qu'aux niveaux 5 et 10 de son lieu); brume : épaisseur de la brume; force : dégâts à la brume
export const SORTES = {
  petit: { nom: 'Petit', amitie: 2, brume: 1, force: 1, coup: 1, taille: .62 },
  compagnon: { nom: 'Compagnon', amitie: 3, brume: 1.35, force: 1.2, coup: 1.2, taille: .72 },
  gardien: { nom: 'Gardien', amitie: 1, brume: 2.7, force: 1.45, coup: 1.1, taille: 1.12 },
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
  givrou: { nom: 'Givrou', famille: 'glace', sorte: 'petit', modele: 'Givrou', mots: 'Une boule de neige très chatouilleuse. Quand il rit, il neige un peu.' },
  frimousse: { nom: 'Frimousse', famille: 'glace', sorte: 'compagnon', modele: 'Frimousse', mots: 'Une lapine de givre. Avec ses oreilles de cristal, elle entend tomber les flocons.' },
  mammogivre: { nom: 'Mammogivre', famille: 'glace', sorte: 'gardien', modele: 'Mammogivre', mots: 'Le gardien de la glace. Avec sa trompe, il souffle les plus beaux forts de neige.' },
  nebulin: { nom: 'Nébulin', famille: 'etoile', sorte: 'petit', modele: 'Nebulin', mots: 'Un bébé nébuleuse. Pour s’endormir, il compte les étoiles, et il recommence à cent.' },
  astrenard: { nom: 'Astrenard', famille: 'etoile', sorte: 'compagnon', modele: 'Astrenard', mots: 'Un renard en ciel étoilé. La nuit, sa queue laisse une traînée de comète.' },
  stellagon: { nom: 'Stellagon', famille: 'etoile', sorte: 'gardien', modele: 'Stellagon', mots: 'Le gardien des étoiles. Sous ses ailes, on voit les constellations même en plein jour.' },
};
// Les personnages du joueur (modèles Tripo; repos et marche repris des héros avec recibler.py)
export const DOMPTEURS = {
  dompteuse: { nom: 'La dompteuse', modele: './ile/modeles/Dompteuse.json', image: './ile/images/dompteuse.webp', mots: 'Curieuse de tout. Elle parle doucement, et les créatures l’écoutent.' },
  dompteur: { nom: 'Le dompteur', modele: './ile/modeles/Dompteur.json', image: './ile/images/dompteur.webp', mots: 'Toujours prêt à partir. Il rit fort, et les créatures rient avec lui.' },
};
export const FEMININS = ['braisille', 'loutronde', 'frimousse']; // « Loutronde est prise dans la brume »
export const especeDe = (famille, sorte) => Object.keys(ESPECES).find(id => ESPECES[id].famille === famille && ESPECES[id].sorte === sorte);
export const DEPARTS = ['braisille', 'bullou', 'pousselin'];
