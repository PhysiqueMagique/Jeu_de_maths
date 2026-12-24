// Les familles et les créatures de l'île (données seulement). Les modèles sont dans ile/modeles/<modele>.json.
// doublure : en attendant le modèle Tripo, un relief gonflé à partir de l'image (scripts/ile/gonfler_image.py), dont on change la teinte.
export const FAMILLES = {
  feu: { nom: 'Feu', icone: '🔥', notion: 'Fractions', bat: 'plante', couleur: '#ff8a2a', couleurs: [0xfff2b0, 0xff9a2a, 0xd8300a], decor: 'volcan', habitat: 'Nid de braise', lieu: 'Le sentier des braises' },
  eau: { nom: 'Eau', icone: '💧', notion: 'Nombres décimaux', bat: 'feu', couleur: '#46b4ff', couleurs: [0xffffff, 0x7ad4ff, 0x2a78e0], decor: 'marais', habitat: 'Lagon', lieu: 'Le bord du lagon' },
  plante: { nom: 'Plante', icone: '🌿', notion: 'Nombre manquant', bat: 'eau', couleur: '#7ed058', couleurs: [0xf4ffc0, 0x8ae05a, 0x2f8a3a], decor: 'jungle', habitat: 'Arbre-cabane', lieu: 'La clairière moussue' },
};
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
  // Eau et Plante : noms et images provisoires (doublures teintées)
  bullou: { nom: 'Bullou', famille: 'eau', sorte: 'petit', modele: 'Braisille', doublure: 'eau', mots: 'Une goutte d’eau vivante. Quand elle est gênée, elle devient deux fois plus grosse.' },
  corailou: { nom: 'Corailou', famille: 'eau', sorte: 'compagnon', modele: 'Flaminou', doublure: 'eau', mots: 'Il collectionne les coquillages et les classe du plus petit au plus grand.' },
  hippolagon: { nom: 'Hippolagon', famille: 'eau', sorte: 'gardien', modele: 'GrandBrasier', doublure: 'eau', mots: 'Le gardien de l’eau. Les petites créatures se baignent sur son dos.' },
  noisillon: { nom: 'Noisillon', famille: 'plante', sorte: 'petit', modele: 'Braisille', doublure: 'plante', mots: 'Il enterre des graines, oublie où, et découvre des arbres partout.' },
  navetin: { nom: 'Navetin', famille: 'plante', sorte: 'compagnon', modele: 'Flaminou', doublure: 'plante', mots: 'Très poli. Il souhaite bonne nuit à chaque légume du jardin.' },
  bosquison: { nom: 'Bosquison', famille: 'plante', sorte: 'gardien', modele: 'GrandBrasier', doublure: 'plante', mots: 'Le gardien de la forêt. Il marche lentement pour ne pas réveiller les oiseaux.' },
};
export const especeDe = (famille, sorte) => Object.keys(ESPECES).find(id => ESPECES[id].famille === famille && ESPECES[id].sorte === sorte);
export const DEPARTS = ['braisille', 'bullou', 'noisillon'];
