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
// [clé, nom pour un prénom, nom pour un logo (vide : réservé aux prénoms)]
export const STYLES = [['plein', 'Lettres', 'Tel quel'], ['contour', 'Contour', 'Contour'], ['double', 'Lettres et contour', 'Logo et contour'], ['neon', 'Tube néon', 'Tube néon'], ['negatif', 'Fond lumineux', 'Fond lumineux'], ['ombre', 'Ombre 3D', 'Ombre 3D'], ['echo', 'Triple contour', 'Triple contour'], ['rayures', 'Rayures rétro', 'Rayures rétro'], ['points', 'Ampoules', 'Ampoules'], ['mosaique', 'Mosaïque', 'Mosaïque'], ['hachures', 'Hachures', 'Hachures'], ['tranche', 'Tranché', ''], ['fissure', 'Fissure', ''], ['coulures', 'Coulures', '']];
export const SHAPES = [['silhouette', 'Découpé'], ['plaque', 'Plaque'], ['pilule', 'Pilule'], ['ovale', 'Ovale'], ['nuage', 'Nuage'], ['ruban', 'Ruban'], ['hexagone', 'Hexagone']];
export const SYMBOLS = [['', 'Aucun'], ['coeur', 'Cœur'], ['etoile', 'Étoile'], ['lune', 'Lune'], ['eclair', 'Éclair'], ['couronne', 'Couronne'], ['patte', 'Patte'], ['fleur', 'Fleur'], ['note', 'Musique'], ['flamme', 'Flamme'], ['montagne', 'Montagne'], ['sapin', 'Sapin'], ['diamant', 'Diamant'], ['manette', 'Manette'], ['infini', 'Infini'], ['drone', 'Drone']];
export const DECORS = [['', 'Aucun'], ['etoile', 'Étoiles'], ['coeur', 'Cœurs'], ['points', 'Points'], ['fleur', 'Fleurs'], ['lune', 'Lunes'], ['eclair', 'Éclairs']];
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
export const DEF = { name: 'Nathan', font: 'pacifico', style: 'plein', glowc: '#ffe2a8', bodyc: '#1b1a1a', height: 60, depth: 35, spacing: 0, bold: 0, glow: 6, margin: 7, wall: 3, black: 1.2, fit: .25, cable: 8, vents: true, base: true, what: 'all', layout: 'print', bed: 330, shape: 'silhouette', symbol: '', symPos: 'end', under: false, arc: 0, wave: 0, slant: 0, bulge: 0, taper: 0, rise: 0, bounce: 0, frame: false, decor: '', anim: '', light: 'uni', glow2: '#ff6fae', hours: 0, qty: 1 };
export const LOGO = { ...DEF, name: 'Logo', height: 100, split: true, smooth: 1.2, roles: {}, src: '' };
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
  ['Chic', { font: 'abril-fatface', shape: 'pilule', frame: true }]
];
