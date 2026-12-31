// Panneau QR code lumineux : cadre et façade en une pièce, couvercle vissé, pieds ou crochets.
// Même repère que geo.js : x vers la droite, y vers le haut, z = profondeur depuis la face avant.
self.PanneauQR = (() => {
  const { toC, loops, offset, union, diff, build, circle, big, open, textPolys } = Enseigne.outils;
  const NOIR = 1.2, FACE = 2, HMAX = 312, PAROI = 2.6, COUV = 3, JEU = .25, VIS = 9; // épaisseurs en mm ; VIS : côté des plots de vis
  const rect = (x0, y0, x1, y1, r = 0) => { if (r <= 0) return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; const p = []; for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]]) for (let i = 0; i <= 12; i++) { const t = (a + i * 7.5) * Math.PI / 180; p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } return p; };
  const disque = (x, y, r) => rect(x - r, y - r, x + r, y + r, r), carre = (x, y, c, r = 0) => rect(x - c / 2, y - c / 2, x + c / 2, y + c / 2, r);
  const G = (g, ps) => loops(ps).map(L => ({ g, L })), rond = (g, l) => l.map(([x, y, r]) => ({ g, L: circle(x, y, r) }));

  // Dessin du QR code : sombre[ligne][colonne], place le centre en (0, cy) ; vide : cases libérées pour le logo
  function motif(sombre, cell, cy, o, vide) {
    const n = sombre.length, m = (n - 1) / 2, X = c => (c - m) * cell, Y = r => cy + (m - r) * cell, oeil = (r, c) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7);
    const libre = (r, c) => vide && Math.abs(r - m) < vide[1] / 2 + .8 && Math.abs(c - m) < vide[0] / 2 + .8, noir = (r, c) => r >= 0 && r < n && sombre[r][c] && !oeil(r, c) && !libre(r, c), P = [];
    for (let c = 0; c < n; c++) for (let r = 0; r < n; r++) {
      if (!noir(r, c)) continue;
      if (o.motif === 'carres') P.push(carre(X(c), Y(r), cell * 1.002)); else if (o.motif === 'points') P.push(disque(X(c), Y(r), cell * .47));
      else { const a = r; while (noir(r + 1, c)) r++; const e = cell * .46; P.push(rect(X(c) - e, Y(r) - e, X(c) + e, Y(a) + e, e)); }
    }
    // les carrés qui se touchent par un coin sont écartés d'un cheveu, sinon le volume n'est pas fermé
    let K = union(toC(P)); if (o.motif === 'carres') K = offset(K, -.04);
    for (const [r, c] of [[3, 3], [3, n - 4], [n - 4, 3]]) {
      const x = X(c), y = Y(r), t = cell, k = { ronds: 1, doux: .42, carres: .06 }[o.coins] ?? .06, forme = d => carre(x, y, d * t, d * t / 2 * k);
      K = union(K, union(diff(toC([forme(7)]), toC([forme(5)])), toC([forme(3)])));
    }
    return K;
  }

  // Une ligne de texte centrée en (0, cy), réduite si elle dépasse la largeur ; h : hauteur des majuscules
  function ligne(font, t, h, larg, cy) {
    const T = textPolys(font, t, .02), pts = T.polys.flat(); if (!pts.length) return { ps: [], miss: T.miss };
    const haut = l => { const p = textPolys(font, l, 0).polys.flat().map(q => q[1]); return p.length ? Math.max(...p) - Math.min(...p) : 0; }, x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    const k = Math.min(h / (haut('H') || .7), larg / (x1 - x0), h * 1.45 / (y1 - y0)), brut = union(toC(T.polys.map(p => p.map(([x, y]) => [(x - (x0 + x1) / 2) * k, cy + (y - (y0 + y1) / 2) * k])))), ps = big(open(brut, .2), .15);
    const aire = l => l.reduce((a, p) => a + Enseigne.outils.area(p), 0); return { ps, miss: T.miss, fin: aire(ps) < .93 * aire(brut), reduit: k * (haut('H') || .7) < h * .7 };
  }

  // o : réglages, qr : matrice, art : logo de trace.js, zone : côté du logo en cases
  function design(o, font) {
    const S = o.taille, D = o.depth, B = o.bord, n = o.qr.length, m = S / 2, bande = o.texteH * 1.45 + 3, tb = o.bas ? bande : 0, th = o.haut ? bande : 0, H = Math.min(HMAX, S + tb + th), cote = Math.min(S - 2 * B, H - 2 * B - tb - th), my = B + tb + (H - 2 * B - tb - th) / 2, cell = cote / (n + 8), D0 = { ok: true }, vide = o.art ? o.zone : null;
    const O = toC([rect(-m, 0, m, H, 5)]), I = toC([rect(-m + PAROI, PAROI, m - PAROI, H - PAROI, 2.4)]), R = toC([rect(-m + 1.6, 1.6, m - 1.6, H - 1.6, 3.4)]), F = toC([rect(-m + B, B, m - B, H - B, 2)]);
    const q = PAROI + .4, plots = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([x, y]) => [x * (m - q - VIS / 2), y ? H - q - VIS / 2 : q + VIS / 2]);
    const C = diff(toC([rect(-m + q, q, m - q, H - q, 2)]), union(toC(plots.map(([x, y]) => carre(x + Math.sign(x) * 1.5, y + (y > H / 2 ? 1.5 : -1.5), VIS + 3, 1.5)))));
    // traits plus minces que la buse : un peu épaissis au lieu d'être perdus
    const net = l => { const p = big(diff(l, offset(open(l, .21), .12)), .04); return big(open(p.length ? union(l, offset(p, .14)) : l, .19), .12); };
    const N = [], T = new Map(), met = (c, p) => { if (p.length) T.set(c, T.has(c) ? union(T.get(c), p) : p); };
    // contours d'une image de hauteur h, centrée en (0, my) ; le sombre va au corps, chaque teinte à sa bobine
    const pose = (a, h) => {
      const put = l => toC(l.map(p => p.map(([x, y]) => [(x - a.large / 2) * h, my + (y - .5) * h]))), cs = [...new Set(a.teintes)].filter(Boolean).sort(), R = []; let pris = [];
      const noir = net(diff(union(put(a.all)), union(put(a.merged)))); if (noir.length) { R.push([0, noir]); pris = noir; }
      for (const c of cs) { let p = net(union(a.light.filter((_, i) => a.teintes[i] === c).flatMap(put))); if (pris.length) p = big(open(diff(p, pris), .1), .12); if (p.length) { R.push([c, p]); pris = union(pris, p); } } return R;
    };
    let K = o.trace ? [] : motif(o.qr, cell, my, o, vide);
    const trou = vide && toC([rect(-(vide[0] / 2 + .3) * cell, my - (vide[1] / 2 + .3) * cell, (vide[0] / 2 + .3) * cell, my + (vide[1] / 2 + .3) * cell)]), range = (c, p) => { if (!c) o.qrPart ? N.push(p) : K = K.length ? union(K, p) : p; else if (c === 1 && o.qrPart) K = K.length ? union(K, p) : p; else met(c, p); };
    if (o.trace) for (const [c, p] of pose(o.trace, (n + 2) * cell)) { const g = Math.max(vide ? vide[1] / 2 + .3 : 0, n * .18) * cell, large = c > (o.qrPart ? 1 : 0) && trou ? union(trou, toC([rect(-g, my - g, g, my + g)])) : trou, q = trou ? big(open(diff(p, large), .15), .15) : p; // l'ancien logo central disparaît sous le nouveau
      if (q.length) range(c, q); }
    if (o.art) for (const [c, p] of pose(o.art, vide[1] * cell)) range(c, p);
    D0.logoNoir = N.length ? N.reduce((a, p) => union(a, p)) : null;
    // textes : dans la couleur du QR code, collés à lui, au-dessus et en dessous
    D0.miss = []; for (const [t, y] of [[o.haut, H - B - 2 - (th - 3) / 2], [o.bas, B + 2 + (tb - 3) / 2]]) if (t) { const l = ligne(font, t, o.texteH, S - 2 * B - 10, y); D0.miss.push(...l.miss); D0.fin ||= l.fin; D0.reduit ||= l.reduit; if (l.ps.length) K = union(K, l.ps); }
    const zp = D - COUV - 12, zl = D - COUV, parts = [], make = (kind, name, curves, layers, plus = {}) => { const p = { kind, name, i: 0, curves, layers, ...plus }; p.B = build(p); if (!p.B.ok) D0.ok = false; parts.push(p); return p; };
    const noirs = o.qrPart ? D0.logoNoir || [] : K; let W = diff(F, K); if (D0.logoNoir) W = diff(W, D0.logoNoir); for (const p of T.values()) W = diff(W, p);
    if (o.art || o.trace || o.lisse) W = big(open(W, .05 + (o.lisse || 0)), .05); // sans éclats plus minces qu'un cheveu, qui empêcheraient de fermer le volume
    const cadre = [...G('O', O), ...G('F', F), ...G('I', I), ...G('C', C), ...G('R', R), ...G('K', noirs), ...rond('H', plots.map(p => [...p, 1.3]))];
    make('black', 'Corps', cadre, [{ z0: 0, z1: NOIR, f: g => g('O') && !g('F') || g('K') }, { z0: NOIR, z1: FACE, f: g => g('O') && !g('I') }, { z0: FACE, z1: zp, f: g => g('O') && !g('C') }, { z0: zp, z1: zl, f: g => g('O') && !g('C') && !g('H') }, { z0: zl, z1: D, f: g => g('O') && !g('R') }]);
    make('white', 'Façade blanche', [...G('W', W), ...G('I', I)], [{ z0: 0, z1: NOIR, f: g => g('W') }, { z0: NOIR, z1: FACE, f: g => g('I') }]);
    if (o.qrPart) make('teinte', 'QR code', G('K', K), [{ z0: 0, z1: NOIR, f: g => g('K') }], { c: 1 });
    T.forEach((p, c) => make('teinte', `Logo, couleur ${c}`, G('T', p), [{ z0: 0, z1: NOIR, f: g => g('T') }], { c }));

    // ruban en lignes droites, collé dans le couvercle : aucun pli serré
    const haut = H - 56, nr = Math.max(2, Math.round(haut / (D * 1.15)) + 1), pas = haut / (nr - 1), lignes = Array.from({ length: nr }, (_, i) => 28 + i * pas), demi = Math.floor((m - 20) / 16.667) * 16.667, h = Math.min(18, pas - 18), yb = 28 + pas / 2, yh = H - yb, mur = o.support === 'mur';
    const fentes = [], fente = (x, y) => fentes.push(rect(x - 1.5, y - h / 2, x + 1.5, y + h / 2, 1.5)); for (let i = 0; i < 5; i++) { fente(-26 - i * 7, yb); fente(26 + i * 7, yb); } for (let i = -5; i <= 5; i++) fente(i * 7, yh);
    const cable = [rect(-7, yb - 4.5, 7, yb + 4.5, 4.5)], cx = S * .32, trous = mur ? [-cx, cx].map(x => union(toC([disque(x, yh - 4, 4.8), rect(x - 2.3, yh - 4, x + 2.3, yh + 7, 2.3)]))).flat() : [];
    const L = offset(R, -JEU), vis = plots.map(p => [...p, 1.7]), tete = plots.map(p => [...p, 3.3]), couv = [...G('L', L), ...G('V', toC([...fentes, ...cable])), ...G('V', trous), ...rond('V', [[-13, yb + 3, 1.7], [-13, yb - 3, 1.7]]), ...rond('A', vis), ...rond('B', tete)];
    make('lid', 'Couvercle', couv, [{ z0: zl, z1: zl + 1.4, f: g => g('L') && !g('V') && !g('A') }, { z0: zl + 1.4, z1: D, f: g => g('L') && !g('V') && !g('B') }]);

    // pieds : un berceau qui tient le bas du cadre, imprimé couché
    const socle = 5; if (!mur) {
      const l = Math.min(200, Math.max(110, S * .62)) / 2, a = D / 2 + .25, e = a + 5, z = socle + 9, prof = toC([[[-l, 0], [l, 0], [l, 3], [l - 3, 5], [e + 4, 7], [e, z], [a, z], [a, socle], [-a, socle], [-a, z], [-e, z], [-e - 4, 7], [3 - l, 5], [-l, 3]]]);
      for (const k of [1, 2]) make('key', `Pied ${k}`, G('P', prof), [{ z0: 0, z1: 18, f: g => g('P') }], { pied: k });
    }
    const vol = k => parts.filter(p => k.includes(p.kind)).reduce((a, p) => a + p.B.vol, 0) / 1000, metres = lignes.length * demi * 2 / 1000;
    const chemins = ps => ps.map(p => p.map(q => [q.X / 1000, q.Y / 1000]));
    return Object.assign(D0, { parts, lueurs: lignes.map(y => [demi * 2, y, -zl + 2.4]), width: S, height: H, depth: D, bounds: [-m, mur ? 0 : -socle, m, H], n: 1, w: FACE, nt: new Set(parts.filter(p => p.c).map(p => p.c)).size, cell, metres, leds: Math.round(metres * 60), area: metres * 2500, cm3: { body: vol(['black', 'lid', 'key']), white: vol(['white', 'teinte']) }, lignes, demi, zl, face: { S, H, B, K: chemins(K), N: chemins(D0.logoNoir || []), T: [...T].map(([c, p]) => [c, chemins(p)]) } });
  }

  // volumes pour l'aperçu, avec le ruban, les LED et les pieds à leur place
  function apercu(d, tri) {
    const out = [], boite = (kind, l) => { const pos = [], nor = []; for (const [x0, y0, z0, x1, y1, z1] of l) for (const [a, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [0, 1]) { const lo = [x0, y0, z0], hi = [x1, y1, z1], q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => { const p = []; p[a] = s ? hi[a] : lo[a]; p[u] = i ? hi[u] : lo[u]; p[v] = j ? hi[v] : lo[v]; return p; }), no = [0, 0, 0]; no[a] = s ? 1 : -1; for (const i of s ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...q[i]); nor.push(...no); } } out.push({ kind, c: 0, i: 0, pos: new Float32Array(pos), nor: new Float32Array(nor) }); };
    for (const p of d.parts) { const q = Enseigne.mesh(p.B, tri); if (p.pied) { const x = (p.pied === 1 ? -1 : 1) * d.width * .32 + 9, tourne = (a, dx, dy, dz) => { for (let i = 0; i < a.length; i += 3) { const [u, v, w] = [a[i], a[i + 1], a[i + 2]]; a[i] = w + dx; a[i + 1] = v + dy; a[i + 2] = -u + dz; } }; tourne(q.pos, x, -5, -d.depth / 2); tourne(q.nor, 0, 0, 0); } out.push({ kind: p.pied ? 'pied' : p.kind, c: p.c || 0, i: 0, pos: new Float32Array(q.pos), nor: new Float32Array(q.nor) }); }
    const z = -d.zl, L = []; boite('ruban', d.lignes.map(y => [-d.demi, y - 5, z, d.demi, y + 5, z + .5])); for (const y of d.lignes) for (let x = -d.demi + 8.3; x < d.demi; x += 16.667) L.push([x - 2.5, y - 2.5, z + .5, x + 2.5, y + 2.5, z + 2.1]); boite('led', L); return out;
  }
  return { design, apercu };
})();
