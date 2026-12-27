import { LED } from './led.js';
// Tout ce que l'on peut choisir : polices, styles, formes, symboles, couleurs et modèles.
export const CATS = {
  'Manuscrites': [['pacifico', 'Pacifico'], ['lobster', 'Lobster'], ['kaushan-script', 'Kaushan'], ['leckerli-one', 'Leckerli'], ['playball', 'Playball'], ['dancing-script', 'Dancing'], ['yellowtail', 'Yellowtail'], ['damion', 'Damion'], ['courgette', 'Courgette'], ['oleo-script', 'Oleo Script'], ['oleo-script-swash-caps', 'Oleo Swash'], ['grand-hotel', 'Grand Hotel'], ['satisfy', 'Satisfy'], ['cookie', 'Cookie'], ['merienda', 'Merienda'], ['norican', 'Norican'], ['niconne', 'Niconne'], ['sonsie-one', 'Sonsie'], ['seaweed-script', 'Seaweed'], ['molle', 'Molle'], ['rochester', 'Rochester'], ['marck-script', 'Marck'], ['sriracha', 'Sriracha'], ['lily-script-one', 'Lily'], ['engagement', 'Engagement']],
  'Rondes': [['fredoka', 'Fredoka'], ['baloo-2', 'Baloo'], ['comfortaa', 'Comfortaa'], ['varela-round', 'Varela'], ['nunito', 'Nunito'], ['sniglet', 'Sniglet'], ['dynapuff', 'DynaPuff'], ['cherry-bomb-one', 'Cherry Bomb'], ['modak', 'Modak'], ['chewy', 'Chewy'], ['grandstander', 'Grandstander'], ['gluten', 'Gluten'], ['concert-one', 'Concert'], ['itim', 'Itim'], ['mali', 'Mali'], ['bubblegum-sans', 'Bubblegum']],
  'Épaisses': [['titan-one', 'Titan'], ['luckiest-guy', 'Luckiest Guy'], ['lilita-one', 'Lilita'], ['paytone-one', 'Paytone'], ['carter-one', 'Carter'], ['poppins', 'Poppins'], ['montserrat', 'Montserrat'], ['anton', 'Anton'], ['bowlby-one', 'Bowlby'], ['bowlby-one-sc', 'Bowlby SC'], ['alfa-slab-one', 'Alfa Slab'], ['chango', 'Chango'], ['rammetto-one', 'Rammetto'], ['passion-one', 'Passion'], ['erica-one', 'Erica'], ['londrina-solid', 'Londrina'], ['rubik', 'Rubik'], ['archivo-black', 'Archivo'], ['sigmar-one', 'Sigmar']],
  'Fun': [['bangers', 'Bangers'], ['permanent-marker', 'Marker'], ['caveat-brush', 'Caveat Brush'], ['knewave', 'Knewave'], ['shrikhand', 'Shrikhand'], ['galindo', 'Galindo'], ['boogaloo', 'Boogaloo'], ['kalam', 'Kalam'], ['gochi-hand', 'Gochi'], ['patrick-hand', 'Patrick'], ['freckle-face', 'Freckle'], ['ranchers', 'Ranchers'], ['slackey', 'Slackey']],
  'Élégantes': [['berkshire-swash', 'Berkshire'], ['sansita-swashed', 'Sansita'], ['fondamento', 'Fondamento'], ['cinzel-decorative', 'Cinzel'], ['abril-fatface', 'Abril'], ['playfair-display', 'Playfair'], ['limelight', 'Limelight'], ['fascinate', 'Fascinate']],
  'Gaming et tech': [['orbitron', 'Orbitron'], ['audiowide', 'Audiowide'], ['russo-one', 'Russo'], ['black-ops-one', 'Black Ops'], ['press-start-2p', 'Press Start'], ['bungee', 'Bungee'], ['fugaz-one', 'Fugaz'], ['righteous', 'Righteous'], ['teko', 'Teko'], ['michroma', 'Michroma'], ['silkscreen', 'Silkscreen'], ['pixelify-sans', 'Pixelify'], ['vt323', 'VT323'], ['quantico', 'Quantico'], ['racing-sans-one', 'Racing']],
  'Frissons et fêtes': [['creepster', 'Creepster'], ['metal-mania', 'Metal Mania'], ['nosifer', 'Nosifer'], ['new-rocker', 'New Rocker'], ['pirata-one', 'Pirata'], ['eater', 'Eater'], ['emilys-candy', 'Emilys Candy'], ['mountains-of-christmas', 'Christmas']],
  'Western et sport': [['rye', 'Rye'], ['sancreek', 'Sancreek'], ['ultra', 'Ultra'], ['smokum', 'Smokum'], ['ewert', 'Ewert'], ['holtwood-one-sc', 'Holtwood'], ['graduate', 'Graduate']]
};
export const FONTS = Object.values(CATS).flat();
export const catOf = k => Object.keys(CATS).find(c => CATS[c].some(f => f[0] === k));
// Ce qui s'allume, par famille
export const STYLES = {
  'Essentiels': [['plein', 'Lettres'], ['contour', 'Contour'], ['double', 'Lettres et contour'], ['neon', 'Tube néon'], ['negatif', 'Fond lumineux'], ['echo', 'Triple contour'], ['filet', 'Filet intérieur'], ['moitie', 'Moitié-moitié'], ['pochoir', 'Pochoir']],
  'Effets': [['ombre', 'Ombre 3D'], ['points', 'Ampoules'], ['guirlande', 'Guirlande'], ['rayons', 'Rayonnant'], ['soleil', 'Soleil levant'], ['cible', 'Ondes'], ['glitch', 'Glitch'], ['pixel', 'Pixels'], ['tranche', 'Tranché']],
  'Motifs': [['rayures', 'Rayures rétro'], ['hachures', 'Hachures'], ['vagues', 'Vagues'], ['zigzag', 'Zigzag'], ['losanges', 'Losanges'], ['damier', 'Damier'], ['briques', 'Briques'], ['mosaique', 'Mosaïque'], ['ecailles', 'Écailles'], ['zebre', 'Zèbre'], ['bulles', 'Bulles'], ['coeurs', 'Petits cœurs'], ['etoiles', 'Petites étoiles']],
  'Ambiances': [['neige', 'Neige'], ['flammes', 'Flammes'], ['coulures', 'Coulures'], ['toile', 'Toile d\'araignée'], ['brise', 'Verre brisé'], ['fissure', 'Fissure']]
};
// noms différents ou styles absents quand on part d'un logo
export const STYLES_LOGO = { plein: 'Tel quel', double: 'Logo et contour', tranche: '', fissure: '', coulures: '' };
// Formes du corps, par famille
export const SHAPES = {
  'Simples': [['silhouette', 'Découpé'], ['plaque', 'Plaque'], ['pilule', 'Pilule'], ['ovale', 'Ovale'], ['hexagone', 'Hexagone'], ['octogone', 'Octogone'], ['penche', 'Penchée'], ['arche', 'Arche'], ['vague', 'Vague']],
  'Enseignes': [['ruban', 'Ruban'], ['ticket', 'Ticket'], ['etiquette', 'Étiquette'], ['ecusson', 'Écusson'], ['drapeau', 'Drapeau'], ['bulle', 'Bulle BD'], ['eclat', 'Éclat'], ['festons', 'Festons']],
  'Animaux': [['chat', 'Chat'], ['ours', 'Ours'], ['lapin', 'Lapin'], ['poisson', 'Poisson'], ['os', 'Os'], ['ailes', 'Ailes']],
  'Univers': [['nuage', 'Nuage'], ['coeur', 'Cœur'], ['couronne', 'Couronne'], ['chateau', 'Château'], ['maison', 'Maison'], ['montagne', 'Montagne'], ['voiture', 'Voiture'], ['train', 'Train'], ['fusee', 'Fusée'], ['manette', 'Manette'], ['bonbon', 'Bonbon'], ['cadeau', 'Cadeau'], ['citrouille', 'Citrouille']]
};
// Symboles, par famille
export const SYMBOLS = {
  'Favoris': [['coeur', 'Cœur'], ['etoile', 'Étoile'], ['lune', 'Lune'], ['eclair', 'Éclair'], ['couronne', 'Couronne'], ['diamant', 'Diamant'], ['infini', 'Infini'], ['smiley', 'Smiley'], ['note', 'Musique'], ['flamme', 'Flamme']],
  'Nature': [['soleil', 'Soleil'], ['nuage', 'Nuage'], ['goutte', 'Goutte'], ['flocon', 'Flocon'], ['feuille', 'Feuille'], ['fleur', 'Fleur'], ['trefle', 'Trèfle'], ['champignon', 'Champignon'], ['sapin', 'Sapin'], ['montagne', 'Montagne'], ['arcenciel', 'Arc-en-ciel'], ['planete', 'Planète']],
  'Animaux': [['patte', 'Patte'], ['chat', 'Chat'], ['ours', 'Ours'], ['lapin', 'Lapin'], ['papillon', 'Papillon'], ['poisson', 'Poisson'], ['dauphin', 'Dauphin'], ['abeille', 'Abeille'], ['tortue', 'Tortue'], ['os', 'Os']],
  'Loisirs': [['manette', 'Manette'], ['foot', 'Foot'], ['basket', 'Basket'], ['haltere', 'Haltère'], ['guitare', 'Guitare'], ['micro', 'Micro'], ['casque', 'Casque'], ['photo', 'Photo'], ['tente', 'Tente'], ['boussole', 'Boussole'], ['livre', 'Livre']],
  'Véhicules': [['drone', 'Drone'], ['helice', 'Hélice'], ['voiture', 'Voiture'], ['camion', 'Camion'], ['velo', 'Vélo'], ['avion', 'Avion'], ['fusee', 'Fusée'], ['ancre', 'Ancre']],
  'Fêtes': [['cadeau', 'Cadeau'], ['gateau', 'Cupcake'], ['ballon', 'Ballon'], ['trophee', 'Trophée'], ['noeud', 'Nœud'], ['bague', 'Bague'], ['citrouille', 'Citrouille'], ['fantome', 'Fantôme'], ['crane', 'Crâne']],
  'Gourmand': [['pizza', 'Pizza'], ['cafe', 'Café'], ['glace', 'Glace'], ['cerise', 'Cerise']],
  'Objets et signes': [['maison', 'Maison'], ['cle', 'Clé'], ['ampoule', 'Ampoule'], ['engrenage', 'Engrenage'], ['robot', 'Robot'], ['alien', 'Alien'], ['moustache', 'Moustache'], ['wifi', 'Wifi'], ['diese', 'Dièse'], ['fleche', 'Flèche'], ['coche', 'Coche']]
};
export const DECORS = [['', 'Aucun'], ['etoile', 'Étoiles'], ['coeur', 'Cœurs'], ['points', 'Points'], ['fleur', 'Fleurs'], ['lune', 'Lunes'], ['eclair', 'Éclairs'], ['goutte', 'Gouttes'], ['nuage', 'Nuages'], ['flocon', 'Flocons'], ['papillon', 'Papillons'], ['patte', 'Pattes'], ['trefle', 'Trèfles'], ['soleil', 'Soleils'], ['note', 'Notes'], ['sapin', 'Sapins'], ['feuille', 'Feuilles'], ['fantome', 'Fantômes'], ['smiley', 'Smileys']];
export const plat = o => Object.values(o).flat();
export const ANIMS = [['', 'Fixe'], ['breathe', 'Respiration'], ['flow', 'Défilement'], ['chase', 'Chenillard'], ['twinkle', 'Scintillement']];
export const GLOW = [['#ffe2a8', 'Blanc chaud'], ['#f4f8ff', 'Blanc froid'], ['#8fdcff', 'Bleu glacier'], ['#3f6bff', 'Bleu'], ['#b07cff', 'Violet'], ['#ff6fae', 'Rose'], ['#ff4a3d', 'Rouge'], ['#ff9a3d', 'Orange'], ['#6dff8f', 'Vert']];
export const BODY = [['#1b1a1a', 'Noir'], ['#8b8d90', 'Gris'], ['#174a7c', 'Bleu'], ['#8c1f28', 'Rouge'], ['#2f5a3c', 'Vert'], ['#d98ba6', 'Rose'], ['#f2efe9', 'Blanc']];
// réglages : [clé, libellé, min, max, pas, unité, aide]
export const SLIDERS = {
  taille: [['height', 'Hauteur', 25, 240, 1, 'mm'], ['depth', 'Profondeur', 20, 60, 1, 'mm']],
  trait: [['spacing', 'Espacement des lettres', -10, 30, 1, '%'], ['bold', 'Épaisseur du trait', -1, 3, .1, 'mm'], ['glow', 'Largeur du contour lumineux', 2.5, 9, .5, 'mm']],
  forme: [['arc', 'Arrondi en arc', -120, 120, 5, '°'], ['wave', 'Vague', 0, 25, 1, '%'], ['slant', 'Inclinaison', -20, 25, 1, '°'], ['bulge', 'Bombé', -40, 70, 5, '%'], ['taper', 'Crescendo', -45, 45, 5, '%'], ['rise', 'Montée', -15, 15, 1, '°'], ['bounce', 'Lettres qui sautillent', 0, 70, 5, '%']],
  lisse: [['smooth', 'Lissage des contours', .5, 4, .1, 'px', 'Plus de lissage efface les crénelages, moins garde les angles vifs.']],
  avance: [['margin', 'Bord noir autour', 5, 14, .5, 'mm'], ['wall', 'Épaisseur des parois', 2.6, 4, .1, 'mm'], ['black', 'Épaisseur de la façade noire', .6, 2, .2, 'mm', 'Plus épais : le noir bloque mieux la lumière.'], ['fit', 'Jeu du couvercle', .1, .5, .05, 'mm', 'Augmente s\'il force, diminue s\'il tombe.'], ['cable', 'Trou du câble', 4, 20, .5, 'mm']]
};
export const DEF = { ...LED, name: 'Nathan', font: 'pacifico', style: 'plein', glowc: '#ffe2a8', bodyc: '#1b1a1a', height: 60, depth: 35, spacing: 0, bold: 0, glow: 6, margin: 7, wall: 3, black: 1.2, fit: .25, cable: 14, vis: 'socle', visL: 47, visl: 23, visd: 3.2, btn: '', btnPos: 'm', btnC: 6, btnH: 3.5, btnT: 7, btnD: 3.5, vents: true, base: true, what: 'all', layout: 'print', bed: 330, shape: 'silhouette', symbol: '', symPos: 'end', under: false, arc: 0, wave: 0, slant: 0, bulge: 0, taper: 0, rise: 0, bounce: 0, frame: false, decor: '', anim: '', light: 'uni', glow2: '#ff6fae', hours: 0, qty: 1 };
export const LOGO = { ...DEF, name: 'Logo', height: 100, split: true, smooth: 1.2, roles: {}, src: '', retouches: '', nb: 0, photo: 'auto', fins: true, facade: 'blanc', bob: '' };
// ce qu'un modèle change ; le reste revient à sa valeur d'origine
export const LOOK = ['font', 'style', 'shape', 'symbol', 'symPos', 'under', 'frame', 'decor', 'light', 'glowc', 'glow2', 'bodyc', 'anim', 'spacing', 'bold', 'glow', 'arc', 'wave', 'slant', 'bulge', 'taper', 'rise', 'bounce'];
export const MODELS = [
  ['Classique', {}],
  ['Bar néon', { font: 'yellowtail', style: 'neon', shape: 'plaque', frame: true, under: true, bold: 1.2, light: 'grad', glowc: '#ff6fae', glow2: '#8fdcff' }],
  ['Gamer', { font: 'russo-one', style: 'tranche', shape: 'hexagone', frame: true, symbol: 'manette', light: 'rgb', anim: 'flow', spacing: 4 }],
  ['Chambre bébé', { font: 'fredoka', shape: 'nuage', decor: 'etoile', symbol: 'lune', anim: 'breathe', bodyc: '#174a7c' }],
  ['Contour glacier', { font: 'montserrat', style: 'contour', spacing: 8, glowc: '#8fdcff' }],
  ['Amour', { font: 'pacifico', shape: 'plaque', decor: 'coeur', glowc: '#ff6fae', anim: 'breathe' }],
  ['Saloon', { font: 'rye', shape: 'ruban', symbol: 'etoile', symPos: 'both' }],
  ['Années 80', { font: 'righteous', style: 'rayures', light: 'grad', glowc: '#ff6fae', glow2: '#ffe2a8', arc: 30 }],
  ['Fête foraine', { font: 'titan-one', style: 'points', shape: 'ovale', frame: true, bulge: 40, anim: 'chase' }],
  ['Bande dessinée', { font: 'bangers', style: 'ombre', rise: 6, glowc: '#8fdcff', spacing: 5 }],
  ['Horreur', { font: 'creepster', style: 'coulures', glowc: '#6dff8f', spacing: 3, anim: 'twinkle' }],
  ['Rando', { font: 'paytone-one', symbol: 'montagne', symPos: 'start', under: true, light: 'grad', glowc: '#6dff8f', glow2: '#8fdcff' }],
  ['Pilote', { font: 'orbitron', style: 'contour', symbol: 'drone', glowc: '#8fdcff', spacing: 8, slant: 10, glow: 4.5 }],
  ['Pixel', { font: 'silkscreen', shape: 'plaque', frame: true, symbol: 'coeur', glowc: '#6dff8f', spacing: 4 }],
  ['Noël', { font: 'mountains-of-christmas', symbol: 'sapin', symPos: 'both', bold: .8, under: true, glowc: '#ff4a3d' }],
  ['Chic', { font: 'abril-fatface', shape: 'pilule', frame: true }],
  ['Princesse', { font: 'berkshire-swash', shape: 'chateau', symbol: 'couronne', symPos: 'start', glowc: '#ff6fae' }],
  ['Roi du monde', { font: 'cinzel-decorative', shape: 'couronne', frame: true, bold: .6 }],
  ['Chaton', { font: 'dynapuff', shape: 'chat', symbol: 'patte', glowc: '#ff9a3d' }],
  ['Nounours', { font: 'baloo-2', shape: 'ours', decor: 'coeur', anim: 'breathe' }],
  ['Lapinou', { font: 'sniglet', shape: 'lapin', symbol: 'fleur', glowc: '#ff6fae' }],
  ['Gamelle', { font: 'chewy', shape: 'os', symbol: 'patte', glowc: '#8fdcff' }],
  ['Petit train', { font: 'fredoka', shape: 'train', light: 'rgb', anim: 'flow' }],
  ['Pilote auto', { font: 'racing-sans-one', shape: 'voiture', style: 'damier', glowc: '#ff4a3d' }],
  ['Astronaute', { font: 'audiowide', shape: 'fusee', symbol: 'planete', glowc: '#8fdcff' }],
  ['Manette', { font: 'press-start-2p', shape: 'manette', glowc: '#6dff8f', anim: 'chase' }],
  ['Glitch', { font: 'russo-one', style: 'glitch', light: 'grad', glowc: '#ff6fae', glow2: '#8fdcff', anim: 'twinkle' }],
  ['Rétro pixel', { font: 'titan-one', style: 'pixel', symbol: 'fantome', light: 'rgb' }],
  ['Star de cinéma', { font: 'limelight', style: 'guirlande', symbol: 'etoile', symPos: 'both', anim: 'chase' }],
  ['Super héros', { font: 'bangers', shape: 'eclat', frame: true, glowc: '#ff9a3d', spacing: 4 }],
  ['Bulle BD', { font: 'luckiest-guy', shape: 'bulle', frame: true, glowc: '#8fdcff', spacing: 3 }],
  ['En feu', { font: 'titan-one', style: 'flammes', light: 'grad', glowc: '#ff4a3d', glow2: '#ff9a3d', anim: 'twinkle' }],
  ['Première neige', { font: 'lilita-one', style: 'neige', symbol: 'flocon', symPos: 'both', glowc: '#8fdcff', spacing: 4 }],
  ['Cadeau', { font: 'lobster', shape: 'cadeau', decor: 'flocon', glowc: '#ff4a3d' }],
  ['Citrouille', { font: 'creepster', shape: 'citrouille', bodyc: '#1b1a1a', glowc: '#ff9a3d', spacing: 4, anim: 'twinkle' }],
  ['Sirène', { font: 'lobster', style: 'ecailles', symbol: 'dauphin', light: 'grad', glowc: '#8fdcff', glow2: '#b07cff', bold: 1 }],
  ['Safari', { font: 'paytone-one', style: 'zebre', symbol: 'patte', spacing: 3 }],
  ['Bonbon', { font: 'cherry-bomb-one', shape: 'bonbon', style: 'bulles', glowc: '#ff6fae' }],
  ['Champion', { font: 'graduate', shape: 'ecusson', frame: true, symbol: 'foot', symPos: 'start' }],
  ['Coucher de soleil', { font: 'alfa-slab-one', style: 'soleil', light: 'grad', glowc: '#ff9a3d', glow2: '#ff6fae' }]
];
