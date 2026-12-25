// Les familles et les créatures de l'île (données seulement). « bat » : chaque famille est forte contre deux autres, et deux autres sont fortes contre elle. Les modèles sont dans ile/modeles/<modele>.json.
export const FAMILLES = {
  feu: { nom: 'Feu', icone: '🔥', notion: 'Fractions', bat: ['plante', 'glace'], couleur: '#ff8a2a', couleurs: [0xfff2b0, 0xff9a2a, 0xd8300a], decor: 'lanternes', habitat: 'Nid de braise', lieu: 'La vallée des lanternes', carte: [25.5, 60] },
  eau: { nom: 'Eau', icone: '💧', notion: 'Nombres décimaux', bat: ['feu', 'etoile'], couleur: '#46b4ff', couleurs: [0xffffff, 0x7ad4ff, 0x2a78e0], decor: 'recif', habitat: 'Lagon', lieu: 'Le récif des bulles', carte: [76.5, 60] },
  plante: { nom: 'Plante', icone: '🌿', notion: 'Nombre manquant', bat: ['eau', 'etoile'], couleur: '#7ed058', couleurs: [0xf4ffc0, 0x8ae05a, 0x2f8a3a], decor: 'jardin', habitat: 'Arbre-cabane', lieu: 'Le jardin géant', carte: [50.5, 49] },
  glace: { nom: 'Glace', icone: '❄️', notion: 'Nombres négatifs', bat: ['eau', 'plante'], couleur: '#9fd8ee', couleurs: [0xffffff, 0xa8e6ff, 0x4a9ad8], decor: 'aurores', habitat: 'Igloo de cristal', lieu: 'La baie des aurores', carte: [35.5, 31], amis: 3 },
  etoile: { nom: 'Étoile', icone: '⭐', notion: 'Pourcentages', bat: ['feu', 'glace'], couleur: '#c79bf2', couleurs: [0xfff6c8, 0xffd75a, 0x9a6ae0], decor: 'observatoire', habitat: 'Pavillon des étoiles', lieu: 'L’observatoire des lunes', carte: [64, 30], amis: 5 },
};
// Les unions : une créature rare appartient à deux familles, et ses calculs passent d'une notion à l'autre (calculs.js). « brume » : le lieu et la famille de Brumaro.
export const UNIONS = {
  vapeur: { nom: 'Vapeur', icone: '🔥💧', notion: 'Fractions et virgules', familles: ['feu', 'eau'], bat: ['plante', 'glace', 'etoile'], couleur: '#ff9f7a', couleurs: [0xffffff, 0xffb48a, 0x6fb8e8] },
  maree: { nom: 'Marée', icone: '💧⭐', notion: 'Virgules et pourcentages', familles: ['eau', 'etoile'], bat: ['feu', 'glace'], couleur: '#7aa8f2', couleurs: [0xffffff, 0x8ab8ff, 0x3a4a9a] },
  comete: { nom: 'Comète', icone: '⭐🔥', notion: 'Pourcentages et fractions', familles: ['etoile', 'feu'], bat: ['plante', 'glace'], couleur: '#ffb44a', couleurs: [0xfff6c8, 0xffa62a, 0x8a4ad0] },
  perceneige: { nom: 'Perce-neige', icone: '🌿❄️', notion: 'Nombre manquant sous zéro', familles: ['plante', 'glace'], bat: ['eau', 'etoile'], couleur: '#a4e0bc', couleurs: [0xffffff, 0xb4f0cc, 0x5ab4a8] },
};
const BRUME = { nom: 'Brume', icone: '🌫️', familles: [], bat: [], couleur: '#cdb4ff', couleurs: [0xffffff, 0xd8c4ff, 0x8a5ad0], decor: 'coeur', lieu: 'Le cœur de la brume', carte: [50, 13] };
for (const [f, F] of Object.entries(FAMILLES)) F.familles = [f];
export const TOUTES = { ...FAMILLES, ...UNIONS, brume: BRUME };
export const forte = (a, b) => TOUTES[b].familles.some(f => TOUTES[a].bat.includes(f)); // la famille (ou l'union) a est forte contre b
export const deF = F => (/^[AEÉIOU]/.test(F.nom) ? 'd’' : 'de ') + F.nom; // une créature de Feu, d'Eau
// « amis » : nombre d'amis au camp pour que la brume se lève sur ce lieu (les trois premiers sont ouverts dès le début)
export const ouvert = (col, f) => Object.values(col.creatures).filter(c => c.libre).length >= (FAMILLES[f].amis || 0) || Object.keys(ESPECES).some(id => ESPECES[id].famille === f && col.creatures[id]);
// sorte : amitie = nombre de rencontres réussies avant qu'elle rejoigne le camp (un gardien n'attend qu'aux niveaux 5 et 10 de son lieu); brume : épaisseur de la brume; force : dégâts à la brume
// eveil : niveau et essences demandés pour s'éveiller, et taille de plus une fois éveillée. Les rares n'ont pas d'éveil.
export const SORTES = {
  petit: { nom: 'Petit', amitie: 2, brume: 1, force: 1, coup: 1, taille: .62, eveil: { niveau: 15, essences: 15, taille: 1.2 } },
  compagnon: { nom: 'Compagnon', amitie: 3, brume: 1.35, force: 1.2, coup: 1.2, taille: .72, eveil: { niveau: 25, essences: 25, taille: 1.15 } },
  gardien: { nom: 'Gardien', amitie: 1, brume: 2.7, force: 1.45, coup: 1.1, taille: 1.12, eveil: { niveau: 35, essences: 40, taille: 1.08 } },
  rare: { nom: 'Rare', amitie: 3, brume: 1.8, force: 1.35, coup: 1.15, taille: .9 },
  coeur: { nom: 'Le cœur de la brume', amitie: 0, brume: 1.35, force: 1, coup: 1.05, taille: 1.34 },
};
// Une ligne par espèce. des : premier niveau où on la croise; mots : sa petite histoire; eveil : sa forme éveillée (nom, modèle, mots).
export const ESPECES = {
  braisille: { nom: 'Braisille', famille: 'feu', sorte: 'petit', modele: 'Braisille', mots: 'Un bébé flamme. Elle éternue des étincelles et s’excuse chaque fois.', eveil: { nom: 'Flambelle', modele: 'Flambelle', mots: 'Elle n’éternue plus : elle fait des feux d’artifice, et elle fait toujours exprès.' } },
  chandelou: { nom: 'Chandelou', famille: 'feu', sorte: 'petit', des: 2, modele: 'Chandelou', mots: 'Une petite bougie au cœur doux. Il veille sur ceux qui ont peur du noir.', eveil: { nom: 'Candélor', modele: 'Candelor', mots: 'Trois flammes sur la tête : une pour lire, une pour danser, une pour rêver.' } },
  flaminou: { nom: 'Flaminou', famille: 'feu', sorte: 'compagnon', modele: 'Flaminou', mots: 'Un chat tout en flammes. Il ronronne comme un bon feu de camp.', eveil: { nom: 'Félibraise', modele: 'Felibraise', mots: 'Ses deux queues dessinent des huit dans la nuit. Il dort encore en boule.' } },
  salabraise: { nom: 'Salabraise', famille: 'feu', sorte: 'compagnon', des: 3, modele: 'Salabraise', mots: 'Une salamandre curieuse. Chacune de ses taches dorées est une braise endormie.', eveil: { nom: 'Salasoleil', modele: 'Salasoleil', mots: 'Le matin, le soleil lui dit bonjour avant tout le monde.' } },
  brasier: { nom: 'Grand Brasier', famille: 'feu', sorte: 'gardien', modele: 'GrandBrasier', mots: 'Le gardien du feu. En hiver, tout le village s’endort contre lui.', eveil: { nom: 'Brasier royal', modele: 'BrasierRoyal', mots: 'Le roi des feux de camp. Sa couronne de lave est toujours un peu de travers.' } },
  bullou: { nom: 'Bullou', famille: 'eau', sorte: 'petit', modele: 'Bullou', mots: 'Une goutte d’eau vivante. Quand elle est gênée, elle devient deux fois plus grosse.', eveil: { nom: 'Vaguelon', modele: 'Vaguelon', mots: 'Il porte une vague sur la tête, et il n’en renverse jamais une goutte.' } },
  medubulle: { nom: 'Médubulle', famille: 'eau', sorte: 'petit', des: 2, modele: 'Medubulle', mots: 'Une petite méduse très polie. Elle soulève son chapeau pour dire bonjour.', eveil: { nom: 'Méduperle', modele: 'Meduperle', mots: 'Chaque perle de sa couronne garde un secret de la mer.' } },
  loutronde: { nom: 'Loutronde', famille: 'eau', sorte: 'compagnon', modele: 'Loutronde', mots: 'Une loutre tout en eau. Elle collectionne les coquillages et les classe du plus petit au plus grand.', eveil: { nom: 'Loutrécume', modele: 'Loutrecume', mots: 'Avec sa cape d’écume, elle surfe sur les vagues qu’elle fabrique elle-même.' } },
  poulecume: { nom: 'Poulécume', famille: 'eau', sorte: 'compagnon', des: 3, modele: 'Poulecume', mots: 'Un poulain né d’une vague. Il galope sur l’eau sans se mouiller les sabots.', eveil: { nom: 'Étalécume', modele: 'Etalecume', mots: 'Quand il souffle dans sa corne, les dauphins arrivent.' } },
  tortulagon: { nom: 'Tortulagon', famille: 'eau', sorte: 'gardien', modele: 'Tortulagon', mots: 'Le gardien de l’eau. Les petites créatures se baignent dans le lagon de sa carapace.', eveil: { nom: 'Archipelagon', modele: 'Archipelagon', mots: 'Il porte toute une île sur son dos. Les palmiers adorent voyager.' } },
  pousselin: { nom: 'Pousselin', famille: 'plante', sorte: 'petit', modele: 'Pousselin', mots: 'Un bourgeon tout neuf. Il enterre des graines, oublie où, et découvre des fleurs partout.', eveil: { nom: 'Florélin', modele: 'Florelin', mots: 'Il a enfin fleuri! Les abeilles lui demandent souvent leur chemin.' } },
  champidou: { nom: 'Champidou', famille: 'plante', sorte: 'petit', des: 2, modele: 'Champidou', mots: 'Un champignon joufflu. Quand il pleut, il prête son chapeau aux fourmis.', eveil: { nom: 'Champiroi', modele: 'Champiroi', mots: 'Un chapeau par-dessus l’autre : ses amies les fourmis ont maintenant un étage.' } },
  ecurfeuille: { nom: 'Écurfeuille', famille: 'plante', sorte: 'compagnon', modele: 'Ecurfeuille', mots: 'Un écureuil tout en feuilles. Sa queue change de couleur en automne.', eveil: { nom: 'Écurforêt', modele: 'Ecurforet', mots: 'Pour lui, c’est l’automne toute l’année. Sa queue est grande comme un érable.' } },
  faonfeuille: { nom: 'Faonfeuille', famille: 'plante', sorte: 'compagnon', des: 3, modele: 'Faonfeuille', mots: 'Un faon timide. Là où il se couche, une fleur pousse avant le matin.', eveil: { nom: 'Cerfleuri', modele: 'Cerfleuri', mots: 'Ses bois ont fleuri! Au printemps, il prête une branche aux oiseaux qui n’ont pas de maison.' } },
  bosquison: { nom: 'Bosquison', famille: 'plante', sorte: 'gardien', modele: 'Bosquison', mots: 'Le gardien de la forêt. Il marche lentement pour ne pas réveiller les oiseaux de son dos.', eveil: { nom: 'Sylvebison', modele: 'Sylvebison', mots: 'Les cerisiers de son dos sont en fleurs. Les oiseaux ne veulent plus jamais partir.' } },
  givrou: { nom: 'Givrou', famille: 'glace', sorte: 'petit', modele: 'Givrou', mots: 'Une boule de neige très chatouilleuse. Quand il rit, il neige un peu.', eveil: { nom: 'Cristalou', modele: 'Cristalou', mots: 'Toujours aussi chatouilleux. Mais maintenant, il neige des étoiles.' } },
  manchogivre: { nom: 'Manchogivre', famille: 'glace', sorte: 'petit', des: 2, modele: 'Manchogivre', mots: 'Un bébé manchot en neige. Il ne quitte jamais son écharpe, même l’été.', eveil: { nom: 'Empergivre', modele: 'Empergivre', mots: 'Il a une couronne et une cape, mais il glisse encore sur le ventre.' } },
  frimousse: { nom: 'Frimousse', famille: 'glace', sorte: 'compagnon', modele: 'Frimousse', mots: 'Une lapine de givre. Avec ses oreilles de cristal, elle entend tomber les flocons.', eveil: { nom: 'Lapigivre', modele: 'Lapigivre', mots: 'Ses oreilles ont poussé comme des branches. Elle entend même la lune.' } },
  oursigel: { nom: 'Oursigel', famille: 'glace', sorte: 'compagnon', des: 3, modele: 'Oursigel', mots: 'Un ourson de neige. Il fait les câlins les plus froids et les plus gentils de l’île.', eveil: { nom: 'Oursiberg', modele: 'Oursiberg', mots: 'Il porte un iceberg sur le dos, au cas où quelqu’un voudrait un grand verre d’eau bien froide.' } },
  mammogivre: { nom: 'Mammogivre', famille: 'glace', sorte: 'gardien', modele: 'Mammogivre', mots: 'Le gardien de la glace. Avec sa trompe, il souffle les plus beaux forts de neige.', eveil: { nom: 'Mammoglacier', modele: 'Mammoglacier', mots: 'Il a bâti un château sur son dos. On y entre par la fenêtre du salon.' } },
  nebulin: { nom: 'Nébulin', famille: 'etoile', sorte: 'petit', modele: 'Nebulin', mots: 'Un bébé nébuleuse. Pour s’endormir, il compte les étoiles, et il recommence à cent.', eveil: { nom: 'Galaxin', modele: 'Galaxin', mots: 'Une galaxie tourne sur sa tête. Il compte maintenant jusqu’à mille avant de dormir.' } },
  hiboulune: { nom: 'Hiboulune', famille: 'etoile', sorte: 'petit', des: 2, modele: 'Hiboulune', mots: 'Un hibou de nuit étoilée. Il pose des devinettes à la lune, et elle triche.', eveil: { nom: 'Hibouclipse', modele: 'Hibouclipse', mots: 'La lune et le soleil se partagent son front. Il leur raconte des blagues.' } },
  astrenard: { nom: 'Astrenard', famille: 'etoile', sorte: 'compagnon', modele: 'Astrenard', mots: 'Un renard en ciel étoilé. La nuit, sa queue laisse une traînée de comète.', eveil: { nom: 'Cométrenard', modele: 'Cometrenard', mots: 'Trois queues, trois comètes, trois vœux. Il en garde toujours un pour ses amis.' } },
  moutonebule: { nom: 'Moutonébule', famille: 'etoile', sorte: 'compagnon', des: 3, modele: 'Moutonebule', mots: 'Un mouton à la laine de nuages d’étoiles. Quand on le compte, on s’endort en souriant.', eveil: { nom: 'Galabélier', modele: 'Galabelier', mots: 'Sa laine tourne lentement, comme une galaxie. On en ferait le plus beau chandail du ciel.' } },
  stellagon: { nom: 'Stellagon', famille: 'etoile', sorte: 'gardien', modele: 'Stellagon', mots: 'Le gardien des étoiles. Sous ses ailes, on voit les constellations même en plein jour.', eveil: { nom: 'Constellagon', modele: 'Constellagon', mots: 'Quand il ouvre ses grandes ailes, la nuit devient deux fois plus belle.' } },
  vaporel: { nom: 'Vaporel', famille: 'vapeur', sorte: 'rare', des: 7, modele: 'Vaporel', mots: 'Un petit dragon de vapeur. Son père était un volcan, sa mère était une source.' },
  lunamaree: { nom: 'Lunamarée', famille: 'maree', sorte: 'rare', des: 7, modele: 'Lunamaree', mots: 'Une panthère d’eau de nuit. La lune se regarde dans son pelage avant de se coucher.' },
  comelion: { nom: 'Comélion', famille: 'comete', sorte: 'rare', des: 7, modele: 'Comelion', mots: 'Un lion tombé du ciel. Sa crinière est une comète qui a choisi de rester.' },
  perceneige: { nom: 'Perceneige', famille: 'perceneige', sorte: 'rare', des: 7, modele: 'Perceneige', mots: 'Un cerf blanc. Quand il passe, l’hiver et le printemps se font un câlin.' },
};
// Brumaro n'est pas une créature à apprivoiser : c'est lui, la brume. Il attend au cœur de la brume (la finale).
export const BRUMARO = { nom: 'Brumaro', famille: 'brume', sorte: 'coeur', modele: 'Brumaro', mots: 'Un ourson de nuage tout seul là-haut. Ses larmes étaient devenues la brume.' };
export const ficheDe = id => id === 'brumaro' ? BRUMARO : ESPECES[id];
export const modeleDe = (id, eveil) => { const e = ficheDe(id); return eveil && e.eveil ? e.eveil.modele : e.modele; };
export const nomDe = (id, eveil) => { const e = ficheDe(id); return eveil && e.eveil ? e.eveil.nom : e.nom; };
export const motsDe = (id, eveil) => { const e = ficheDe(id); return eveil && e.eveil ? e.eveil.mots : e.mots; };
// Les personnages du joueur (modèles Tripo; repos et marche repris des héros avec recibler.py)
export const DOMPTEURS = {
  dompteuse: { nom: 'La dompteuse', modele: './ile/modeles/Dompteuse.json', image: './ile/images/dompteuse.webp', mots: 'Curieuse de tout. Elle parle doucement, et les créatures l’écoutent.' },
  dompteur: { nom: 'Le dompteur', modele: './ile/modeles/Dompteur.json', image: './ile/images/dompteur.webp', mots: 'Toujours prêt à partir. Il rit fort, et les créatures rient avec lui.' },
};
export const FEMININS = ['braisille', 'salabraise', 'medubulle', 'loutronde', 'frimousse', 'lunamaree']; // « Loutronde est prise dans la brume »; vaut aussi pour la forme éveillée
export const especesDe = (famille, sorte, niveau = 10) => Object.keys(ESPECES).filter(id => ESPECES[id].famille === famille && ESPECES[id].sorte === sorte && (ESPECES[id].des || 1) <= niveau);
export const RARES = Object.keys(ESPECES).filter(id => ESPECES[id].sorte === 'rare');
export const DEPARTS = ['braisille', 'bullou', 'pousselin'];
