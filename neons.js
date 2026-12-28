// Néons : écritures d'une seule ligne, réglages de départ et dessins, communs à la boutique et à l'atelier.
export const LIGNES = {
  'Attachées': [['pacifico', 'Pacifico'], ['dancing-script', 'Dancing Script'], ['grand-hotel', 'Grand Hotel'], ['cookie', 'Cookie'], ['satisfy', 'Satisfy'], ['damion', 'Damion'], ['marck-script', 'Marck Script'], ['sofia', 'Sofia'], ['leckerli-one', 'Leckerli One'], ['sacramento', 'Sacramento'], ['playwrite-be-vlg', 'Écolière']],
  'Rondes': [['comfortaa', 'Comfortaa'], ['quicksand', 'Quicksand'], ['nunito', 'Nunito'], ['kodchasan', 'Kodchasan'], ['delius', 'Delius']],
  'À la main': [['caveat', 'Caveat'], ['patrick-hand', 'Patrick Hand'], ['architects-daughter', 'Architects Daughter'], ['handlee', 'Handlee'], ['bad-script', 'Bad Script'], ['mynerve', 'Mynerve']],
  'Fines': [['poiret-one', 'Poiret One'], ['josefin-sans', 'Josefin Sans'], ['raleway', 'Raleway'], ['megrim', 'Megrim']]
};
export const ECRITURES = Object.values(LIGNES).flat(), SUPPORTS = [['contour', 'Au contour'], ['plaque', 'Plaque'], ['pilule', 'Pilule']];
export const GAINES = [['6,12,25', 'Gaine 6 × 12 mm, coupe tous les 2,5 cm'], ['6,12,50', 'Gaine 6 × 12 mm, coupe tous les 5 cm'], ['8,16,25', 'Gaine 8 × 16 mm, coupe tous les 2,5 cm'], ['8,16,50', 'Gaine 8 × 16 mm, coupe tous les 5 cm']];
export const NEON = { name: 'Nathan', font: 'pacifico', height: 130, spacing: 0, support: 'contour', glowc: '#ff6fae', glow2: '#8fdcff', light: 'uni', anim: '', bodyc: '#1b1a1a', gaineL: 6, gaineH: 12, coupe: 25, rayon: 8, jeu: .2, tenue: 67, mur: 1.6, marge: 6, mural: true, bed: 330, qty: 1 };
// les dimensions de ta gaine viennent des réglages de la boutique
export const etatNeon = ({ s, qty }, R) => ({ ...NEON, ...s, ...(R ? { gaineL: R.neonL, gaineH: R.neonH, coupe: R.neonC } : {}), qty: qty || 1 });
export const dessinNeon = s => ({ type: 'dessin', neon: true, texte: s.name.trim().replace(/\s+/g, ' '), o: { ...s } });
// des détails se perdent ou la gaine plierait trop : une taille plus grande est conseillée
export const petit = d => !!d && (d.perdu > .02 || !!d.conseil);

const lus = new Map(), charge = k => { if (!lus.has(k)) lus.set(k, fetch(`neon/${k}.json`).then(r => { if (!r.ok) throw Error('police'); return r.json(); }).catch(e => { lus.delete(k); throw e; })); return lus.get(k); };
// le mot écrit en tube, pour les vignettes
export async function ligne(k, mot, classe = '') {
  const F = await charge(k); let x = 0, d = '', b = [1e9, 1e9, -1e9, -1e9], av = ''; for (const c of mot) { const G = F.g[c]; if (!G) { x += 280; av = ''; continue; } if (av) x += F.k[av + c] || 0; for (const l of G.slice(1)) { d += (l.length > 1 ? l : [l[0], [l[0][0] + 12, l[0][1] + 30]]).map(([a, y], i) => { const X = a + x; b = [Math.min(b[0], X), Math.min(b[1], -y), Math.max(b[2], X), Math.max(b[3], -y)]; return `${i ? 'L' : 'M'}${X} ${-y}`; }).join(''); } x += G[0]; av = c; }
  const m = 60; return `<svg class="tube ${classe}" viewBox="${b[0] - m} ${b[1] - m} ${b[2] - b[0] + 2 * m} ${b[3] - b[1] + 2 * m}" aria-hidden="true"><path d="${d}"/></svg>`;
}
