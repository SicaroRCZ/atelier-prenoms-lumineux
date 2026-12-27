// Lecture d'un logo pour la boutique et les commandes. Mêmes calculs que dans l'atelier (app.js), sans dépendre de la page.
import { DEF, LOGO } from './catalogue.js';
const T = () => Trace; // chargé par trace.js
const toile = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(8, Math.round(w)), height: Math.max(8, Math.round(h)) }), donnees = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
export const hexa = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''), rvb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const ecart = (a, b) => { a = T().lab(...a); b = T().lab(...b); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
// image importée : recadrée et ramenée à 1000 px
export async function importe(src, nom, svg) {
  const im = new Image(); im.src = src; await im.decode(); const W = im.naturalWidth || 600, H = im.naturalHeight || 600, q = Math.min(1, 420 / Math.max(W, H)), p = toile(W * q, H * q);
  p.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0, p.width, p.height); const d = donnees(p); T().eclaire(d.data, p.width, p.height); const f = T().cadre(d.data, p.width, p.height) || [0, 0, 1, 1];
  const w = (f[2] - f[0]) * W, h = (f[3] - f[1]) * H, k = 1000 / Math.max(w, h), c = toile(w * k, h * k), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, f[0] * W, f[1] * H, w, h, 0, 0, c.width, c.height);
  let u = c.toDataURL('image/png'); if (u.length > 9e5 && !donnees(c).data.some((v, i) => i % 4 === 3 && v < 250)) u = c.toDataURL('image/jpeg', .92);
  return { src: u, name: nom, roles: {}, retouches: '', nb: 0, photo: 'auto', bob: '', style: 'plein', flou: svg ? 1 : +Math.max(1, k).toFixed(2) };
}
// relit l'image enregistrée avec ses réglages
export async function lisLogo(l) {
  if (!/^data:image\/(png|jpeg);base64,/.test(l.src)) throw Error('image'); const im = new Image(); im.src = l.src; await im.decode(); const k = 1000 / Math.max(im.naturalWidth, im.naturalHeight), c = toile(im.naturalWidth * k, im.naturalHeight * k), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); const d = donnees(c); if (l.photo !== 'non') T().eclaire(d.data, d.width, d.height, l.photo === 'oui'); return T().analyse(d.data, d.width, d.height, +l.nb || 0, l.flou || 1);
}
export function bobines(l, img) {
  if (l.facade !== 'couleur') return []; if (l.bob) return l.bob.split(','); const R = T().rolesDe(img, l.roles, l.retouches), part = new Map(); img.morceaux.forEach((m, c) => { if (R[c] === 'light') part.set(m.k, (part.get(m.k) || 0) + m.n); });
  let t = [...part].map(([k, n]) => ({ c: img.zones.find(z => z.k === k).rgb, n })).filter(z => ecart(z.c, [250, 250, 246]) > 28); while (t.length > 2) { let b = 1e18, p; for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const v = ecart(t[i].c, t[j].c) * Math.sqrt(Math.min(t[i].n, t[j].n)); if (v < b) { b = v; p = t[i].n >= t[j].n ? j : i; } } t.splice(p, 1); }
  return t.map(z => hexa(z.c));
}
const bobineDe = (rgb, B) => { let b = ecart(rgb, [250, 250, 246]), k = 0; B.forEach((c, i) => { const v = ecart(rgb, rvb(c)); if (v < b) { b = v; k = i + 1; } }); return k; };
export const artDe = (l, img, B = bobines(l, img)) => T().art(img, l.roles, l.smooth, l.retouches, Object.fromEntries(B.length ? img.zones.map(z => [z.k, bobineDe(z.rgb, B)]) : []));
export const rolesDe = (l, img, r = l.roles, t = l.retouches) => T().rolesDe(img, r, t);
// dessin à plat du résultat
export function peins(cv, l, img, R, larg, style) {
  const { w, h } = img, k = Math.min(1, larg / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), o = new ImageData(W, H), B = bobines(l, img), glow = rvb(l.light === 'rgb' ? '#ffe2a8' : l.glowc), noir = [84, 100, 146], tz = new Map(img.zones.map(z => { const b = B.length ? bobineDe(z.rgb, B) : 0; return [z.k, b ? rvb(B[b - 1]) : B.length ? [255, 246, 224] : glow]; }));
  const role = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 'off' : R[img.comp[y * w + x]], e = Math.max(2, Math.round(3 / k));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = Math.min(w - 1, Math.floor((x + .5) / k)), Y = Math.min(h - 1, Math.floor((y + .5) / k)), r = role(X, Y), i = (y * W + x) * 4; let c = r === 'light' ? tz.get(img.id[Y * w + X]) : r === 'dark' ? noir : null;
    if (style === 'contour') { const v = r === 'light'; let b = false; if (!v) for (const [u, z] of [[e, 0], [-e, 0], [0, e], [0, -e], [e * 2, 0], [-e * 2, 0], [0, e * 2], [0, -e * 2]]) if (role(X + u, Y + z) === 'light') b = true; c = b ? glow : v || r === 'dark' ? noir : null; } if (style === 'negatif') c = r === 'light' ? noir : glow;
    if (c) { o.data[i] = c[0]; o.data[i + 1] = c[1]; o.data[i + 2] = c[2]; o.data[i + 3] = 255; } }
  cv.width = W; cv.height = H; cv.getContext('2d').putImageData(o, 0, 0);
}
export function rendus(img) {
  const Z = img.zones, base = Object.fromEntries(Z.map(z => [z.k, z.role])), inv = Object.fromEntries(Z.map(z => [z.k, z.role === 'off' ? 'off' : z.role === 'light' ? 'dark' : 'light'])), tous = Object.fromEntries(Z.map(z => [z.k, z.bg ? 'off' : z.inner || z.clear ? 'dark' : 'light'])), vus = new Set();
  return [['Conseillé', base, 'plein'], ['Inversé', inv, 'plein'], ['Tout allumé', tous, 'plein'], ['Contour', tous, 'contour'], ['Fond lumineux', tous, 'negatif']].filter(([, r, t]) => { const c = JSON.stringify([r, t]); if (vus.has(c) || !Object.values(r).includes('light')) return false; vus.add(c); return true; });
}
// état complet de l'atelier pour une création venue de la boutique : carte C3 tenue par des colliers
export const etat = ({ mode, qty, s }) => ({ ...(mode === 'logo' ? LOGO : DEF), vis: 'socle', visL: 22, visl: 12, visd: 3.2, ledCarte: 'c3', ledPin: 4, ...s, ledBtn: s.btn ? 3 : -1, ledNom: s.name.replace(/["\\]/g, ''), qty: qty || 1, bed: 330 });
// demande de dessin envoyée au calcul 3D
export const dessin = (mode, s, art) => ({ type: 'dessin', texte: mode === 'logo' ? 'Logo' : s.name.trim().replace(/\s+/g, ' '), o: mode === 'logo' ? { ...s, src: '', art, symbol: '', under: false, spacing: 0, arc: 0, wave: 0, slant: 0, bulge: 0, taper: 0, rise: 0, bounce: 0 } : { ...s, src: '' } });
