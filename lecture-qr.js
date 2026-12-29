// Lecture fidèle d'une image : le QR code est redressé case par case, le logo garde son fond et ses couleurs.
const lab = c => Trace.lab(...c), ecart = (a, b) => { a = lab(a); b = lab(b); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
export const toile = (w, h = w) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
export const pixels = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
const BLANC = [246, 244, 238], PAPIER = [255, 255, 255];

// homographie du carré [0, n]² vers quatre coins (haut gauche, haut droite, bas droite, bas gauche)
function homo(q, n) {
  const [a, b, c, d] = q, sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y, x1 = b.x - c.x, x2 = d.x - c.x, y1 = b.y - c.y, y2 = d.y - c.y, e = x1 * y2 - x2 * y1, g = (sx * y2 - x2 * sy) / e, h = (x1 * sy - sx * y1) / e;
  return (u, v) => { u /= n; v /= n; const w = g * u + h * v + 1; return [((b.x - a.x + g * b.x) * u + (d.x - a.x + h * d.x) * v + a.x) / w, ((b.y - a.y + g * b.y) * u + (d.y - a.y + h * d.y) * v + a.y) / w]; };
}
// image : toile lue ; r : résultat de jsQR, dans le repère de cette toile
export function releve(image, r) {
  const d = pixels(image), { width: W, height: H } = d, n = 17 + 4 * r.version, L = new Float32Array(W * H); for (let i = 0; i < W * H; i++) L[i] = .3 * d.data[i * 4] + .59 * d.data[i * 4 + 1] + .11 * d.data[i * 4 + 2];
  const lum = (x, y) => { x = Math.min(W - 1.001, Math.max(0, x - .5)); y = Math.min(H - 1.001, Math.max(0, y - .5)); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * W + i; return (L[k] * (1 - u) + L[k + 1] * u) * (1 - v) + (L[k + W] * (1 - u) + L[k + W + 1] * u) * v; };
  const l = r.location; let q = [l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner].map(p => ({ x: p.x, y: p.y })); const cote = Math.hypot(q[1].x - q[0].x, q[1].y - q[0].y) / n;
  // seuil local : moyenne du clair et du foncé dans un voisinage de 7 cases, pour les photos mal éclairées
  const lis = q => { const h = homo(q, n), v = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) v.push(lum(...h(x + .5, y + .5))); return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => { let a = 255, b = 0; for (let j = Math.max(0, y - 4); j <= Math.min(n - 1, y + 4); j++) for (let i = Math.max(0, x - 4); i <= Math.min(n - 1, x + 4); i++) { const k = v[j * n + i]; if (k < a) a = k; if (k > b) b = k; } return v[y * n + x] < (a + b) / 2; })); };
  let M = lis(q); const P = [.12, .5, .88], pas = Math.max(1, Math.round(n / 45)), note = q => { const h = homo(q, n); let s = 0; for (let y = 0; y < n; y += y < 8 || y > n - 9 ? 1 : pas) for (let x = 0; x < n; x += x < 8 || x > n - 9 ? 1 : pas) { const g = M[y][x] ? -1 : 1; for (const v of P) for (const u of P) s += g * lum(...h(x + u, y + v)); } return s; };
  let best = note(q); for (const e of [.5, .25, .12, .05, .02]) { for (let t = 0; t < 4; t++) { let mieux = false; for (const p of q) for (const k of ['x', 'y']) for (const s of [1, -1]) { p[k] += s * e * cote; const v = note(q); if (v > best) { best = v; mieux = true; } else p[k] -= s * e * cote; } if (!mieux) break; } M = lis(q); best = note(q); }
  if (!M[3][3] || M[1][1]) return null; // couleurs inversées : on redessine normalement
  // image redressée, avec une case blanche autour
  const c = 20, N = (n + 2) * c, o = toile(N), x = o.getContext('2d'), id = x.createImageData(N, N), h = homo(q, n), coul = (X, Y, k) => { X = Math.min(W - 1.001, Math.max(0, X - .5)); Y = Math.min(H - 1.001, Math.max(0, Y - .5)); const i = X | 0, j = Y | 0, u = X - i, v = Y - j, p = (j * W + i) * 4 + k, D = d.data; return (D[p] * (1 - u) + D[p + 4] * u) * (1 - v) + (D[p + W * 4] * (1 - u) + D[p + W * 4 + 4] * u) * v; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + .5) / c - 1, v = (j + .5) / c - 1, k = (j * N + i) * 4, dans = u > 0 && v > 0 && u < n && v < n, p = dans && h(u, v); for (let t = 0; t < 3; t++) id.data[k + t] = dans ? coul(...p, t) : 255; id.data[k + 3] = 255; }
  // carrés simples ? on regarde les coins des cases, les coins des repères et l'accord avec le modèle
  const g = (X, Y) => { const k = (Math.min(N - 1, Math.floor((Y + 1) * c)) * N + Math.min(N - 1, Math.floor((X + 1) * c))) * 4; return .3 * id.data[k] + .59 * id.data[k + 1] + .11 * id.data[k + 2]; }; let fo = 0, nf = 0, cl = 0, nc = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = g(x + .5, y + .5); M[y][x] ? (fo += v, nf++) : (cl += v, nc++); } fo /= nf; cl /= nc; const noir = (X, Y) => (cl - g(X, Y)) / (cl - fo);
  let coins = 0, nk = 0, accord = 0, na = 0; const S = (y, x) => y >= 0 && x >= 0 && y < n && x < n && M[y][x];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (M[y][x]) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (!S(y + b, x) && !S(y, x + a)) { coins += noir(x + .5 + a * .36, y + .5 + b * .36) > .4; nk++; } for (const u of [.25, .5, .75]) for (const v of [.25, .5, .75]) { accord += (noir(x + u, y + v) > .5) === M[y][x]; na++; } }
  let oeil = 0; for (const [a, b] of [[0, 0], [n - 7, 0], [0, n - 7]]) for (const [u, v] of [[.4, .4], [6.6, .4], [.4, 6.6], [6.6, 6.6], [2.4, 2.4], [4.6, 4.6]]) oeil += noir(a + u, b + v) > .4;
  // teinte des cases foncées ; plusieurs teintes veulent dire un dessin en couleurs
  const T = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (M[y][x]) { const k = (Math.floor((y + 1.5) * c) * N + Math.floor((x + 1.5) * c)) * 4; T.push([id.data[k], id.data[k + 1], id.data[k + 2]]); } const med = [0, 1, 2].map(k => T.map(t => t[k]).sort((a, b) => a - b)[T.length >> 1]), chroma = t => { const m = (t[0] + t[1] + t[2]) / 3; return t.map(v => v - m); }, autre = T.filter(t => { const a = chroma(t), b = chroma(med); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 45; }).length / T.length;
  const simple = autre < .015 && (cote < 5 || (coins / nk > .6 && oeil >= 16 && accord / na > .955)) || cote < 2.5; x.putImageData(id, 0, 0);
  return { n, M, simple, vue: o, teinte: med, propre: cl - fo > 150 };
}

// --- couleurs : on choisit les bobines libres qui rapprochent le plus de l'original ---
// items : [{ rgb, w }] ; fixes : couleurs déjà dans l'imprimante ; k : bobines libres
export function choisis(items, fixes, k) {
  const pris = [...fixes], libres = [], cout = l => items.reduce((s, z) => s + Math.pow(z.w, .6) * Math.min(...l.map(c => ecart(c, z.rgb))) ** 2, 0);
  while (libres.length < k) { let b = cout(pris), avant = b, m = null; for (const z of items) { if (Math.min(...pris.map(c => ecart(c, z.rgb))) < 14) continue; const v = cout([...pris, z.rgb]); if (v < b) { b = v; m = z.rgb; } } if (!m || avant - b < .5) break; pris.push(m); libres.push(m); }
  return libres;
}
export const proche = (rgb, l) => { let b = 1e9, k = 0; l.forEach((c, i) => { const v = ecart(c, rgb); if (v < b) { b = v; k = i; } }); return [k, b]; };
export const blanc = rgb => ecart(rgb, PAPIER) < 14 || ecart(rgb, BLANC) < 12;

// logo : jamais recadré dans un fond de couleur, bords vides retirés sinon
export async function prendsLogo(src, nom, svg) {
  const im = new Image(); im.src = src; await im.decode(); const W = im.naturalWidth || 800, H = im.naturalHeight || 800, k0 = Math.min(1, 420 / Math.max(W, H)), p = toile(W * k0, H * k0); p.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0, p.width, p.height); const d = pixels(p), at = (x, y) => [...d.data.slice((y * p.width + x) * 4, (y * p.width + x) * 4 + 4)];
  const bords = [at(1, 1), at(p.width - 2, 1), at(1, p.height - 2), at(p.width - 2, p.height - 2)], vide = bords.filter(c => c[3] < 40).length >= 3, clair = !vide && bords.filter(c => blanc(c.slice(0, 3))).length >= 3;
  if (clair) Trace.eclaire(d.data, p.width, p.height); const f = vide || clair ? Trace.cadre(d.data, p.width, p.height) || [0, 0, 1, 1] : [0, 0, 1, 1], w = (f[2] - f[0]) * W, h = (f[3] - f[1]) * H, k = 1000 / Math.max(w, h), c = toile(w * k, h * k), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, f[0] * W, f[1] * H, w, h, 0, 0, c.width, c.height);
  let u = c.toDataURL('image/png'); if (u.length > 9e5 && !vide) u = c.toDataURL('image/jpeg', .92); return { src: u, name: nom, flou: svg ? 1 : +Math.max(1, k).toFixed(2) };
}
export async function analyseImage(src, flou = 1) { const im = new Image(); im.src = src; await im.decode(); const c = toile(im.naturalWidth, im.naturalHeight); c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); const d = pixels(c); const a = Trace.analyse(d.data, d.width, d.height, 0, flou);
  // un dégradé ne tient pas dans une seule bobine : on le repère pour le dire
  a.degrade = a.zones.some(z => { if (z.clear || z.share < .04) return false; let s = 0, n = 0; for (let i = 0; i < a.id.length; i += 97) if (a.id[i] === z.k && [7, -7, 7 * a.w, -7 * a.w].every(p => a.id[i + p] === z.k)) { s += ecart([d.data[i * 4], d.data[i * 4 + 1], d.data[i * 4 + 2]], z.rgb); n++; } return n > 20 && s / n > 9; });
  return { ...a, largeur: d.width, hauteur: d.height }; }
