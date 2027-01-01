// Géométrie des enseignes : contours -> boucles (segments + arcs) -> volumes -> STEP.
// Repère de calcul : x vers la droite, y vers le haut, z = profondeur depuis la face avant.
const Enseigne = (() => {
  const S = 1000, C = ClipperLib;
  const toC = ps => ps.map(p => p.map(([x, y]) => ({ X: Math.round(x * S), Y: Math.round(y * S) })));
  const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j].X * p[i].Y - p[i].X * p[j].Y; return a / 2 / S / S; };
  // retire les points à moins de 0,01 mm d'une droite, qui ralentissent tout sans rien apporter
  const clean = ps => C.Clipper.CleanPolygons(ps, 10).filter(p => p.length > 2);
  // lors d'un nouvel essai de coupe, les opérations identiques sont relues au lieu d'être refaites
  let tape = null, ti = 0; const taped = f => (...a) => { if (!tape) return f(...a); if (ti < tape.length) return tape[ti++]; const r = f(...a); tape.push(r); ti++; return r; };
  const offset = taped((ps, d) => { const o = new C.ClipperOffset(2, 12), r = []; o.AddPaths(ps, C.JoinType.jtRound, C.EndType.etClosedPolygon); o.Execute(r, d * S); return clean(r); });
  const bool = taped((op, a, b) => {
    const c = new C.Clipper(), r = []; c.StrictlySimple = true;
    c.AddPaths(a, C.PolyType.ptSubject, true); if (b) c.AddPaths(b, C.PolyType.ptClip, true);
    c.Execute(C.ClipType[op], r, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero); return clean(r);
  });
  const union = (a, b) => bool('ctUnion', a, b), diff = (a, b) => bool('ctDifference', a, b);
  const open = (ps, r) => offset(offset(ps, -r), r), close = (ps, r) => offset(offset(ps, r), -r);
  const outers = ps => ps.filter(p => area(p) > 0);
  const big = (ps, a) => ps.filter(p => Math.abs(area(p)) > a);
  const bounds = ps => { let b = [1e9, 1e9, -1e9, -1e9]; for (const p of ps) for (const q of p) { b[0] = Math.min(b[0], q.X / S); b[1] = Math.min(b[1], q.Y / S); b[2] = Math.max(b[2], q.X / S); b[3] = Math.max(b[3], q.Y / S); } return b; };


  // --- Symboles, dans une boîte de hauteur 1 (y vers le haut) ---
  const ring = (x, y, r, n = 40, rev = false) => { const p = Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI; return [x + r * Math.cos(t), y + r * Math.sin(t)]; }); return rev ? p.reverse() : p; };
  const oval = (x, y, a, b, w = 0) => ring(0, 0, 1).map(([u, v]) => [x + a * u * Math.cos(w) - b * v * Math.sin(w), y + a * u * Math.sin(w) + b * v * Math.cos(w)]);
  const SYMBOLS = {
    coeur: () => [Array.from({ length: 90 }, (_, i) => { const t = -i / 90 * 2 * Math.PI; return [.5 + Math.sin(t) ** 3 * .53, .53 + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 30]; })],
    etoile: () => [Array.from({ length: 10 }, (_, i) => { const t = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .25 : .54; return [.52 + r * Math.cos(t), .46 + r * Math.sin(t)]; })],
    lune: () => { const a = [], b = []; for (let i = 0; i <= 50; i++) { const t = .9 + i / 50 * (2 * Math.PI - 1.8 + .25); a.push([.5 + .5 * Math.cos(t), .5 + .5 * Math.sin(t)]); } const p = a[a.length - 1], q = a[0], c = [.74, .56], t0 = Math.atan2(p[1] - c[1], p[0] - c[0]), r0 = Math.hypot(p[0] - c[0], p[1] - c[1]), r1 = Math.hypot(q[0] - c[0], q[1] - c[1]); let t1 = Math.atan2(q[1] - c[1], q[0] - c[0]), e = t0; while (e < t1) e += 2 * Math.PI; for (let i = 1; i < 40; i++) { const k = i / 40, t = e + (t1 - e) * k, r = r0 + (r1 - r0) * k; b.push([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]); } return [[...a, ...b]]; },
    eclair: () => [[[.42, 1], [.08, .44], [.32, .44], [.2, 0], [.66, .6], [.4, .6], [.62, 1]]],
    couronne: () => [[[.08, .1], [1.02, .1], [1.1, .82], [.8, .52], [.55, .95], [.3, .52], [0, .82]]],
    patte: () => [oval(.5, .3, .29, .24), oval(.12, .56, .1, .15, .35), oval(.36, .82, .11, .16, .1), oval(.64, .82, .11, .16, -.1), oval(.88, .56, .1, .15, -.35)],
    fleur: () => { const o = [ring(.5, .5, .11)]; for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3 + .52; o.push(oval(.5 + .32 * Math.cos(t), .5 + .32 * Math.sin(t), .18, .125, t)); } return o; },
    note: () => [oval(.2, .14, .19, .13, .35), oval(.78, .24, .19, .13, .35), [[.3, .14], [.39, .14], [.39, .74], [.87, .84], [.87, .24], [.96, .24], [.96, 1.06], [.3, .92]]],
    flamme: () => { const p = [], q = [], k = [[.5, 0], [.16, .07], [.02, .34], [.14, .6], [.24, .5], [.3, .78], [.56, 1.06], [.6, .76], [.76, .56], [.86, .66], [.98, .34], [.84, .07]], n = k.length; for (let i = 0; i < n; i++) { const [a, b, c, e] = [k[(i + n - 1) % n], k[i], k[(i + 1) % n], k[(i + 2) % n]]; for (let j = 0; j < 8; j++) { const u = j / 8; p.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * c[m] - e[m]) * u * u + (3 * b[m] - a[m] - 3 * c[m] + e[m]) * u ** 3))); } } for (const [x, y] of oval(.52, .24, .14, .17)) q.push([x, y]); return [p, area(toC([p])[0]) > 0 ? q.reverse() : q]; },
    montagne: () => [[[0, 0], [.5, .92], [.68, .6], [.86, .84], [1.36, 0]].reverse(), [[.36, .56], [.45, .5], [.52, .58], [.6, .5], [.5, .74]]],
    sapin: () => [[[.43, 0], [.57, 0], [.57, .14], [.95, .14], [.7, .42], [.84, .42], [.62, .68], [.74, .68], [.5, 1], [.26, .68], [.38, .68], [.16, .42], [.3, .42], [.05, .14], [.43, .14]]],
    diamant: () => { const f = [[[.02, .62], [.3, .62], [.5, .06]], [[.36, .62], [.8, .62], [.58, .02]], [[.86, .62], [1.14, .62], [.66, .06]], [[.02, .69], [.28, .69], [.42, .95], [.24, .95]], [[.35, .69], [.81, .69], [.68, .95], [.48, .95]], [[.88, .69], [1.14, .69], [.92, .95], [.74, .95]]]; return f.map(p => area(toC([p])[0]) < 0 ? p.reverse() : p); },
    manette: () => { const p = [], A = (x, a, b) => { for (let i = 0; i <= 30; i++) { const u = (a + (b - a) * i / 30) * Math.PI / 180; p.push([x + .3 * Math.cos(u), .4 + .3 * Math.sin(u)]); } }; A(.33, 90, 320); A(1.07, 220, 450); return [p, ...[ring(1.1, .53, .055), ring(1.1, .29, .055), ring(1.22, .41, .055), ring(.98, .41, .055)].map(p => p.reverse()), [[.29, .24], [.37, .24], [.37, .36], [.49, .36], [.49, .44], [.37, .44], [.37, .56], [.29, .56], [.29, .44], [.17, .44], [.17, .36], [.29, .36]].reverse()]; },
    infini: () => [ring(.32, .45, .32), ring(1, .45, .32), ring(.32, .45, .17, 40, true), ring(1, .45, .17, 40, true), [[.5, .16], [.84, .6], [.82, .74], [.48, .3]], [[.5, .74], [.48, .6], [.82, .16], [.84, .3]]].map((p, i) => i > 3 && area(toC([p])[0]) < 0 ? p.reverse() : p),
    drone: () => { const o = []; for (const [x, y] of [[.24, .24], [.24, .76], [.96, .24], [.96, .76]]) o.push(ring(x, y, .24), ring(x, y, .13, 40, true), ring(x, y, .06)); const bar = (a, b, w) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), n = [-dy / l * w, dx / l * w]; return [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]; }; o.push(bar([.24, .24], [.96, .76], .055), bar([.24, .76], [.96, .24], .055), oval(.6, .5, .2, .13)); return o; }
  };

  // --- Texte -> polygones, en unités de police ---
  function glyphs(font, text) { try { return font.stringToGlyphs(text); } catch { return [...text].map(c => font.charToGlyph(c)); } }
  function textPolys(font, text, spacing) {
    const polys = [], miss = [...text].filter(c => c !== ' ' && font.charToGlyphIndex(c) === 0), g = glyphs(font, text), em = font.unitsPerEm;
    let x = 0;
    g.forEach((gl, i) => {
      let cur = [], last = [0, 0];
      const N = 10, end = () => { if (cur.length > 2) { cur.g = i; polys.push(cur); } cur = []; };
      for (const c of gl.getPath(x, 0, em).commands) {
        if (c.type === 'M') { end(); cur = [[c.x, -c.y]]; }
        else if (c.type === 'L') cur.push([c.x, -c.y]);
        else if (c.type === 'Q') for (let k = 1; k <= N; k++) { const t = k / N, u = 1 - t; cur.push([u * u * last[0] + 2 * u * t * c.x1 + t * t * c.x, -(u * u * last[1] + 2 * u * t * c.y1 + t * t * c.y)]); }
        else if (c.type === 'C') for (let k = 1; k <= N; k++) { const t = k / N, u = 1 - t; cur.push([u ** 3 * last[0] + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x, -(u ** 3 * last[1] + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y)]); }
        if (c.type === 'Z') end(); else last = [c.x, c.y];
      }
      end();
      let k = 0; try { if (g[i + 1]) k = font.getKerningValue(gl, g[i + 1]) || 0; } catch { }
      x += (gl.advanceWidth || 0) + k + spacing * em;
    });
    return { polys: polys.map(p => Object.assign(p.map(([a, b]) => [a / em, b / em]), { g: p.g })), miss };
  }
  const fbox = ps => { const b = [1e9, 1e9, -1e9, -1e9]; for (const p of ps) for (const [x, y] of p) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
  // courbe, vague, inclinaison, bombé, crescendo, montée : sur des contours découpés assez fin
  function warp(polys, o, h) {
    if (![o.arc, o.wave, o.slant, o.bulge, o.taper, o.rise].some(Boolean)) return polys;
    const w = (b => b[2] - b[0])(fbox(polys)), sl = Math.tan((o.slant || 0) * Math.PI / 180);
    let R = o.arc ? w / (o.arc * Math.PI / 180) : 0; if (R < 0 && -R < 1.6 * h) R = -1.6 * h;
    return polys.map(p => {
      const q = [];
      p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2)); for (let k = 0; k < n; k++) q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
      return q.map(([x, y]) => { const u = x / (w / 2); y = h / 2 + (y - h / 2) * (1 + (o.bulge || 0) / 100 * (1 - u * u)) * (1 + (o.taper || 0) / 100 * u); x += y * sl; y += x * Math.tan((o.rise || 0) * Math.PI / 180); y += (o.wave || 0) / 100 * h * Math.sin(x / Math.max(w / 2, h) * Math.PI * 2 + Math.PI / 2); return R ? [(R + y) * Math.sin(x / R), (R + y) * Math.cos(x / R) - R] : [x, y]; });
    });
  }

  // --- Polygone dense -> segments et arcs (tolérance 0,04 mm) ---
  let TOL = 0.04;
  function circ(a, b, c) {
    const bx = b[0] - a[0], by = b[1] - a[1], cx = c[0] - a[0], cy = c[1] - a[1], d = 2 * (bx * cy - by * cx);
    if (Math.abs(d) < 1e-9) return null;
    const b2 = bx * bx + by * by, c2 = cx * cx + cy * cy, ux = (cy * b2 - by * c2) / d, uy = (bx * c2 - cx * b2) / d;
    return { c: [a[0] + ux, a[1] + uy], r: Math.hypot(ux, uy), ccw: d > 0 };
  }
  function fit(path) {
    let P = path.map(p => [p.X / S, p.Y / S]); const n = P.length;
    let bi = 0, bt = -1;
    for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n]; let t = Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]))); if (t > bt) { bt = t; bi = i; } }
    P = [...P.slice(bi), ...P.slice(0, bi)]; P.push(P[0]);
    const D = [0]; for (let i = 1; i <= n; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const mid = (i, j) => { const h = (D[i] + D[j]) / 2; let k = i + 1; while (k < j - 1 && D[k] < h) k++; return P[k]; };
    const lineOk = (i, j) => { const a = P[i], b = P[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) return false; for (let k = i + 1; k < j; k++) if (Math.abs((b[0] - a[0]) * (P[k][1] - a[1]) - (b[1] - a[1]) * (P[k][0] - a[0])) / l > TOL) return false; return true; };
    const arcOk = (i, j) => {
      const q = circ(P[i], mid(i, j), P[j]); if (!q || q.r > 1500 || q.r < 0.05) return null;
      let sw = 0;
      for (let k = i; k < j; k++) {
        const a = P[k], b = P[k + 1], ax = a[0] - q.c[0], ay = a[1] - q.c[1], ex = b[0] - q.c[0], ey = b[1] - q.c[1];
        if (Math.abs(Math.hypot(ex, ey) - q.r) > TOL || Math.abs(Math.hypot((ax + ex) / 2, (ay + ey) / 2) - q.r) > TOL * 1.5) return null;
        const t = Math.atan2(ax * ey - ay * ex, ax * ex + ay * ey); if ((t > 0) !== q.ccw) return null; sw += Math.abs(t);
      }
      return sw < 2.6 && sw > 0.01 ? q : null;
    };
    const segs = [];
    for (let i = 0; i < n;) {
      let jl = i + 1, ja = i + 1, qa = null, bad = 0;
      while (jl < n && lineOk(i, jl + 1)) jl++;
      for (let j = i + 2; j <= n && bad < 3; j++) { const q = arcOk(i, j); if (q) { ja = j; qa = q; bad = 0; } else bad++; }
      if (qa && ja > jl) { segs.push({ a: P[i], b: P[ja], c: qa.c, r: qa.r, ccw: qa.ccw }); i = ja; }
      else { segs.push({ a: P[i], b: P[jl] }); i = jl; }
    }
    return loop(segs);
  }
  const circle = (x, y, r) => { const u = r * .8191, v = r * Math.sqrt(1 - .8191 * .8191), p = [[x + u, y + v], [x - u, y - v]]; // couture en biais : le milieu d'une corde droite ne tombe jamais dessus
    return loop(p.map((a, i) => ({ a, b: p[1 - i], c: [x, y], r, ccw: true }))); };
  function sample(s, max = 0.12) {
    if (!s.c) return [s.a];
    const t0 = Math.atan2(s.a[1] - s.c[1], s.a[0] - s.c[0]); let t1 = Math.atan2(s.b[1] - s.c[1], s.b[0] - s.c[0]);
    if (s.ccw && t1 < t0) t1 += 2 * Math.PI; if (!s.ccw && t1 > t0) t1 -= 2 * Math.PI;
    const n = Math.max(1, Math.ceil(Math.abs(t1 - t0) / max)), o = [s.a];
    for (let k = 1; k < n; k++) { const t = t0 + (t1 - t0) * k / n; o.push([s.c[0] + s.r * Math.cos(t), s.c[1] + s.r * Math.sin(t)]); }
    return o;
  }
  let uid = 0;
  const loop = segs => ({ id: ++uid, segs, pts: segs.flatMap(s => sample(s)) });
  // toutes les boucles sont stockées dans le sens trigonométrique
  const loops = ps => ps.filter(p => p.length > 2 && Math.abs(area(p)) > 0.05).map(p => fit(area(p) < 0 ? [...p].reverse() : p));
  const xform = (L, sx, sy, dx = 0, dy = 0) => {
    const m = p => [p[0] * sx + dx, p[1] * sy + dy], flip = sx * sy < 0;
    let g = L.segs.map(s => ({ a: m(flip ? s.b : s.a), b: m(flip ? s.a : s.b), ...(s.c ? { c: m(s.c), r: s.r, ccw: s.ccw } : {}) }));
    if (flip) g.reverse();
    return loop(g);
  };
  const inside = (p, L) => { let c = false; const q = L.pts; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };


  // --- Découpe exacte : des contours nommés + des couches décrites par une condition -> faces exactes ---
  // pièce = { curves: [{ g: nom, L: boucle, cut?: true }], layers: [{ z0, z1, f: dans => booléen }] }
  // test exact : polygone des cordes, corrigé par chaque segment circulaire
  const within = (p, L) => {
    let c = false;
    for (const s of L.segs) {
      const { a, b } = s, dx = b[0] - a[0], dy = b[1] - a[1];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < dx * (p[1] - a[1]) / dy + a[0]) c = !c;
      if (s.c) { const k = dx * (p[1] - a[1]) - dy * (p[0] - a[0]); if ((s.ccw ? k < 0 : k > 0) && Math.hypot(p[0] - s.c[0], p[1] - s.c[1]) < s.r) c = !c; }
    }
    return c;
  };
  const bb = pts => fbox([pts]);
  const arcParam = (s, p) => { const t0 = Math.atan2(s.a[1] - s.c[1], s.a[0] - s.c[0]); let t1 = Math.atan2(s.b[1] - s.c[1], s.b[0] - s.c[0]), t = Math.atan2(p[1] - s.c[1], p[0] - s.c[0]); const T = 2 * Math.PI, d = s.ccw ? 1 : -1; let w = (d * (t1 - t0) % T + T) % T, v = (d * (t - t0) % T + T) % T; if (v > w && v > T - 1e-6) v = 0; return v / w; };
  const lineParam = (s, p) => { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1]; return ((p[0] - s.a[0]) * dx + (p[1] - s.a[1]) * dy) / (dx * dx + dy * dy); };
  const par = (s, p) => s.c ? arcParam(s, p) : lineParam(s, p);
  function cross(s, t) {
    let r = [];
    if (!s.c && !t.c) { const ax = s.b[0] - s.a[0], ay = s.b[1] - s.a[1], bx = t.b[0] - t.a[0], by = t.b[1] - t.a[1], d = ax * by - ay * bx; if (Math.abs(d) < 1e-9) return []; const u = ((t.a[0] - s.a[0]) * by - (t.a[1] - s.a[1]) * bx) / d; r = [[s.a[0] + u * ax, s.a[1] + u * ay]]; }
    else if (s.c && t.c) { const dx = t.c[0] - s.c[0], dy = t.c[1] - s.c[1], d = Math.hypot(dx, dy); if (d < 1e-9) return []; const a = (s.r * s.r - t.r * t.r + d * d) / (2 * d), h2 = s.r * s.r - a * a; if (h2 < 0) return []; const h = Math.sqrt(h2), x = s.c[0] + a * dx / d, y = s.c[1] + a * dy / d; r = [[x - h * dy / d, y + h * dx / d], [x + h * dy / d, y - h * dx / d]]; }
    else { const l = s.c ? t : s, c = s.c ? s : t, dx = l.b[0] - l.a[0], dy = l.b[1] - l.a[1], fx = l.a[0] - c.c[0], fy = l.a[1] - c.c[1], A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), Cc = fx * fx + fy * fy - c.r * c.r, D = B * B - 4 * A * Cc; if (D < 0) return []; const q = Math.sqrt(D); r = [(-B - q) / (2 * A), (-B + q) / (2 * A)].map(u => [l.a[0] + u * dx, l.a[1] + u * dy]); }
    return r.filter(p => { const u = par(s, p), v = par(t, p); return u > -1e-7 && u < 1 + 1e-7 && v > -1e-7 && v < 1 + 1e-7; });
  }
  const mid = s => { if (!s.c) return [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]; const q = sample(s, 9), t0 = Math.atan2(s.a[1] - s.c[1], s.a[0] - s.c[0]); let w = Math.atan2(s.b[1] - s.c[1], s.b[0] - s.c[0]) - t0; const T = 2 * Math.PI; w = s.ccw ? (w % T + T) % T : -((-w % T + T) % T); return [s.c[0] + s.r * Math.cos(t0 + w / 2), s.c[1] + s.r * Math.sin(t0 + w / 2)]; };
  const K = p => p[0].toFixed(4) + ',' + p[1].toFixed(4);

  function build({ curves, layers }) {
    const segs = []; let tiny = false;
    curves.forEach((c, ci) => { c.box = c.L.box ||= bb(c.L.pts); c.L.segs.forEach(s => { const b = bb([s.a, s.b, ...(s.c ? sample(s, .3) : [])]), e = s.c ? s.r * .012 + 1e-3 : 1e-3; segs.push({ s, ci, cut: !!c.cut, b: [b[0] - e, b[1] - e, b[2] + e, b[3] + e], hit: [] }); }); });
    const cutters = segs.filter(s => s.cut);
    cutters.forEach((p, i) => { p.i = i; });
    for (const p of cutters) for (const q of segs) {
      if (q.ci === p.ci || (q.cut && q.i <= p.i) || p.b[0] > q.b[2] || q.b[0] > p.b[2] || p.b[1] > q.b[3] || q.b[1] > p.b[3]) continue;
      for (let x of cross(p.s, q.s)) { for (const e of [q.s.a, q.s.b, p.s.a, p.s.b]) if (Math.hypot(e[0] - x[0], e[1] - x[1]) < 2e-4) { x = e; break; } p.hit.push(x); q.hit.push(x); }
    }
    // un même sommet calculé deux fois doit rester un seul point
    const grid = new Map(), snap = p => { const i = Math.round(p[0] * 500), j = Math.round(p[1] * 500); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const q of grid.get((i + u) * 4194304 + j + v) || []) if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 5e-4) return q; const k = i * 4194304 + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); return p; };
    const groups = [...new Set(curves.map(c => c.g))], E = [];
    // une boucle que rien ne coupe est tout entière du même côté des autres : un seul test suffit
    const touched = new Set(segs.filter(s => s.hit.length).map(s => s.ci)), around = new Map();
    const others = (m, ci) => curves.filter((c, j) => j !== ci && m[0] > c.box[0] - 1 && m[0] < c.box[2] + 1 && m[1] > c.box[1] - 1 && m[1] < c.box[3] + 1 && within(m, c.L));
    for (const { s, ci, hit } of segs) {
      const pts = [s.a, ...hit.map(p => [par(s, p), p]).sort((a, b) => a[0] - b[0]).map(p => p[1]), s.b].map(snap);
      for (let i = 0; i + 1 < pts.length; i++) {
        if (pts[i] === pts[i + 1]) continue; if (hit.length && Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) < 1.5e-3) tiny = true;
        const e = { ...s, ci, a: pts[i], b: pts[i + 1] }, m = mid(e), L = {}, R = {};
        for (const g of groups) L[g] = R[g] = false;
        let near = touched.has(ci) ? null : around.get(ci); if (!near) { near = others(m, ci); around.set(ci, near); }
        L[curves[ci].g] = !L[curves[ci].g]; for (const c of near) { L[c.g] = !L[c.g]; R[c.g] = !R[c.g]; }
        e.L = layers.map(y => !!y.f(g => L[g])); e.R = layers.map(y => !!y.f(g => R[g])); e.ka = K(e.a); e.kb = K(e.b);
        if (e.L.some((v, k) => v !== e.R[k])) { e.id = E.length; E.push(e); }
      }
    }
    const faces = [], levels = new Map(), lev = (k, z) => { if (!levels.has(k)) levels.set(k, new Set()); levels.get(k).add(z); }, n = layers.length;
    let ok = true; const why = [];
    for (const e of E) for (let k = 0; k < n; k++) if (e.L[k] !== e.R[k]) {
      let j = k; while (j + 1 < n && e.L[j + 1] === e.L[k] && e.R[j + 1] === e.R[k]) j++;
      const f = { side: true, e, z0: layers[k].z0, z1: layers[j].z1, out: e.L[k] }; faces.push(f); for (const q of [e.ka, e.kb]) { lev(q, f.z0); lev(q, f.z1); } k = j;
    }
    const at = (e, k, w) => k >= 0 && k < n && e[w][k];
    for (let k = 0; k <= n; k++) for (const up of [true, false]) {
      const A = up ? k - 1 : k, B = up ? k : k - 1, z = k < n ? layers[k].z0 : layers[n - 1].z1, D = [], from = new Map();
      for (const e of E) { const l = at(e, A, 'L') && !at(e, B, 'L'), r = at(e, A, 'R') && !at(e, B, 'R'); if (l !== r) { const d = { e, fwd: l, s: l ? e.ka : e.kb, t: l ? e.kb : e.ka }; D.push(d); if (from.has(d.s)) ok = false; from.set(d.s, d); } }
      const loopsD = [], seen = new Set();
      for (const d0 of D) { if (seen.has(d0)) continue; const c = []; let d = d0; while (d && !seen.has(d)) { seen.add(d); c.push(d); d = from.get(d.t); } if (d !== d0) ok = false; const pts = c.flatMap(d => { const q = sample(d.e, .12); return d.fwd ? q : [...q.slice(1), d.e.b].reverse(); }); let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]; loopsD.push({ c, pts, a: a / 2, box: bb(pts) }); }
      const outs = loopsD.filter(l => l.a > 0).sort((a, b) => a.a - b.a).map(l => ({ side: false, z, up, outer: l, holes: [] }));
      for (const h of loopsD) if (h.a <= 0) { const o = outs.find(o => o.outer.a > -h.a && inside(h.pts[0], o.outer)); if (o) o.holes.push(h); else ok = false; }
      faces.push(...outs);
    }
    // arêtes partagées : chacune doit servir exactement deux fois, sinon la forme n'est pas un solide propre
    const use = new Map(), sorted = new Map([...levels].map(([k, v]) => [k, [...v].sort((a, b) => a - b)]));
    faces.forEach((f, i) => {
      f.i = f.g = i; f.keys = [];
      if (f.side) { f.keys.push(`${f.e.id}/${f.z0}`, `${f.e.id}/${f.z1}`); for (const k of [f.e.ka, f.e.kb]) { const v = sorted.get(k).filter(z => z >= f.z0 && z <= f.z1); for (let j = 0; j + 1 < v.length; j++) f.keys.push(`${k}|${v[j]}`); } }
      else for (const l of [f.outer, ...f.holes]) for (const d of l.c) f.keys.push(`${d.e.id}/${f.z}`);
      for (const k of f.keys) { if (!use.has(k)) use.set(k, []); use.get(k).push(f); }
    });
    const root = f => { while (f.g !== f.i) f = faces[f.g]; return f; };
    for (const u of use.values()) { if (u.length !== 2) { ok = false; why.push([u.length, u[0].keys.find(k => use.get(k) === u), ...u.map(f => f.side ? `S${f.e.ka};${f.e.kb};${f.z0}-${f.z1};c${f.e.ci}` : `F${f.z}${f.up}`)].join(' ')); } for (const f of u) root(f).g = root(u[0]).i; }
    const bodies = new Map(); for (const f of faces) { const r = root(f).i; if (!bodies.has(r)) bodies.set(r, []); bodies.get(r).push(f); }
    const list = [...bodies.values()].map(fs => { let v = 0; const b = [1e9, 1e9, -1e9, -1e9]; for (const f of fs) if (!f.side) { v += (f.up ? 1 : -1) * f.z * (f.outer.a + f.holes.reduce((s, h) => s + h.a, 0)); b[0] = Math.min(b[0], f.outer.box[0]); b[1] = Math.min(b[1], f.outer.box[1]); b[2] = Math.max(b[2], f.outer.box[2]); b[3] = Math.max(b[3], f.outer.box[3]); } return { faces: fs, vol: v, box: b }; }).filter(b => b.vol > 0.5).sort((a, b) => b.vol - a.vol);
    return { ok, tiny, why, bodies: list, levels: sorted, vol: list.reduce((s, b) => s + b.vol, 0), box: list.reduce((q, b) => [Math.min(q[0], b.box[0]), Math.min(q[1], b.box[1]), Math.max(q[2], b.box[2]), Math.max(q[3], b.box[3])], [1e9, 1e9, -1e9, -1e9]) };
  }

  // --- Maillage d'aperçu (z inversé : la face avant regarde l'observateur) ---
  function mesh(B, tri) {
    const pos = [], nor = [];
    for (const { faces } of B.bodies) for (const f of faces) {
      if (!f.side) {
        const o = f.outer.pts, h = f.holes.map(l => l.pts), all = [...o, ...h.flat()];
        for (const t of tri(o, h)) for (const i of f.up ? [t[2], t[1], t[0]] : t) { pos.push(all[i][0], all[i][1], -f.z); nor.push(0, 0, f.up ? -1 : 1); }
      } else {
        const s = f.e, q = [...sample(s, .15), s.b], sg = f.out ? 1 : -1, n = p => { let v = s.c ? [(p[0] - s.c[0]) / s.r, (p[1] - s.c[1]) / s.r] : [s.b[1] - s.a[1], s.a[0] - s.b[0]]; if (s.c && !s.ccw) v = [-v[0], -v[1]]; const l = Math.hypot(...v); return [v[0] / l * sg, v[1] / l * sg, 0]; };
        for (let i = 0; i + 1 < q.length; i++) { const a = q[i], b = q[i + 1], v = [[a, f.z0], [b, f.z0], [b, f.z1], [a, f.z1]]; for (const j of f.out ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { pos.push(v[j][0][0], v[j][0][1], -v[j][1]); nor.push(...n(v[j][0])); } }
      }
    }
    return { pos, nor };
  }

  // --- STEP AP214 ---
  function step(name, comps) {
    const L = []; let n = 0;
    const e = s => (L.push(`#${++n}=${s};`), '#' + n), f = v => { const s = (Math.abs(v) < 1e-9 ? 0 : v).toFixed(9).replace(/0+$/, ''); return s; };
    const pt = (x, y, z) => e(`CARTESIAN_POINT('',(${f(x)},${f(y)},${f(z)}))`), dir = (x, y, z) => e(`DIRECTION('',(${f(x)},${f(y)},${f(z)}))`);
    const asc = s => s.normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/['\\]/g, '');
    const Z = dir(0, 0, 1), X = dir(1, 0, 0), ZN = dir(0, 0, -1);
    const ax = (x, y, z, d = Z, r = X) => e(`AXIS2_PLACEMENT_3D('',${pt(x, y, z)},${d},${r})`);
    const len = e(`(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))`), ang = e(`(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))`), sol = e(`(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())`);
    const unc = e(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),${len},'distance_accuracy_value','')`);
    const ctx = e(`(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${unc}))GLOBAL_UNIT_ASSIGNED_CONTEXT((${len},${ang},${sol}))REPRESENTATION_CONTEXT('',''))`);
    const app = e(`APPLICATION_CONTEXT('automotive design')`); e(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${app})`);
    const pc = e(`PRODUCT_CONTEXT('',${app},'mechanical')`), dc = e(`PRODUCT_DEFINITION_CONTEXT('part definition',${app},'design')`);
    const product = nm => { const p = e(`PRODUCT('${nm}','${nm}','',(${pc}))`); e(`PRODUCT_RELATED_PRODUCT_CATEGORY('part','',(${p}))`); const d = e(`PRODUCT_DEFINITION('design','',${e(`PRODUCT_DEFINITION_FORMATION('','',${p})`)},${dc})`); return { d, s: e(`PRODUCT_DEFINITION_SHAPE('','',${d})`) }; };
    const styled = [];
    function brep(body, levels, off, nm, rgb) {
      const V = new Map(), E = new Map(), F = [], [ox, oy] = off, key = p => K(p);
      const P3 = (p, z) => pt(p[0] + ox, p[1] + oy, z), axis = (p, z, d, r) => ax(p[0] + ox, p[1] + oy, z, d, r);
      const vert = (p, z) => { const k = `${key(p)},${z}`; if (!V.has(k)) V.set(k, e(`VERTEX_POINT('',${P3(p, z)})`)); return V.get(k); };
      const line = (a, b, za, zb) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = zb - za, l = Math.hypot(dx, dy, dz); return e(`EDGE_CURVE('',${vert(a, za)},${vert(b, zb)},${e(`LINE('',${P3(a, za)},${e(`VECTOR('',${dir(dx / l, dy / l, dz / l)},1.)`)})`)},.T.)`); };
      const memo = (k, mk) => { if (!E.has(k)) E.set(k, mk()); return E.get(k); };
      // centre recalculé depuis les deux extrémités : l'arc passe exactement par ses sommets, sinon certains logiciels voient un croisement
      for (const { e: s } of body.faces.filter(q => q.side && q.e.c)) { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], l2 = dx * dx + dy * dy, mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2; if (l2 < 1e-12 || s.r * s.r < l2 / 4) continue; const h = Math.sqrt((s.r * s.r - l2 / 4) / l2) * ((s.c[0] - mx) * -dy + (s.c[1] - my) * dx < 0 ? -1 : 1), c = [mx - dy * h, my + dx * h]; if (Math.hypot(c[0] - s.c[0], c[1] - s.c[1]) < .02) s.c = c; }
      const ringE = (s, z) => memo(`${s.id}/${z}`, () => s.c ? e(`EDGE_CURVE('',${vert(s.a, z)},${vert(s.b, z)},${e(`CIRCLE('',${axis(s.c, z, s.ccw ? Z : ZN)},${f(s.r)})`)},.T.)`) : line(s.a, s.b, z, z));
      const or = (x, t) => e(`ORIENTED_EDGE('',*,*,${x},${t ? '.T.' : '.F.'})`), el = a => e(`EDGE_LOOP('',(${a.join(',')}))`);
      const wall = (p, k, z0, z1, up) => { const v = levels.get(k).filter(z => z >= z0 && z <= z1), r = []; for (let j = 0; j + 1 < v.length; j++) r.push(memo(`${k}|${v[j]}`, () => line(p, p, v[j], v[j + 1]))); return (up ? r : r.reverse()).map(x => or(x, up)); };
      // une face vers le bas se lit à l'envers
      const flatLoop = (l, z, up) => { const a = l.c.map(d => or(ringE(d.e, z), up ? d.fwd : !d.fwd)); return el(up ? a : a.reverse()); };
      for (const q of body.faces) {
        if (!q.side) { const b = [e(`FACE_OUTER_BOUND('',${flatLoop(q.outer, q.z, q.up)},.T.)`), ...q.holes.map(h => e(`FACE_BOUND('',${flatLoop(h, q.z, q.up)},.T.)`))]; F.push(e(`ADVANCED_FACE('',(${b.join(',')}),${e(`PLANE('',${ax(0, 0, q.z, q.up ? Z : ZN)})`)},.T.)`)); continue; }
        const s = q.e, { z0, z1, out } = q, bot = ringE(s, z0), top = ringE(s, z1);
        const lp = el(out ? [or(bot, true), ...wall(s.b, s.kb, z0, z1, true), or(top, false), ...wall(s.a, s.ka, z0, z1, false)] : [...wall(s.a, s.ka, z0, z1, true), or(top, true), ...wall(s.b, s.kb, z0, z1, false), or(bot, false)]);
        let sf, same = '.T.';
        if (s.c) { sf = e(`CYLINDRICAL_SURFACE('',${axis(s.c, z0)},${f(s.r)})`); if (s.ccw !== out) same = '.F.'; }
        else { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], d = Math.hypot(dx, dy) * (out ? 1 : -1); sf = e(`PLANE('',${axis(s.a, z0, dir(dy / d, -dx / d, 0), Z)})`); }
        F.push(e(`ADVANCED_FACE('',(${e(`FACE_OUTER_BOUND('',${lp},.T.)`)}),${sf},${same})`));
      }
      const b = e(`MANIFOLD_SOLID_BREP('${nm}',${e(`CLOSED_SHELL('',(${F.join(',')}))`)})`);
      const col = e(`FILL_AREA_STYLE_COLOUR('',${e(`COLOUR_RGB('',${rgb.map(f).join(',')})`)})`);
      styled.push(e(`STYLED_ITEM('color',(${e(`PRESENTATION_STYLE_ASSIGNMENT((${e(`SURFACE_STYLE_USAGE(.BOTH.,${e(`SURFACE_SIDE_STYLE('',(${e(`SURFACE_STYLE_FILL_AREA(${e(`FILL_AREA_STYLE('',(${col}))`)})`)}))`)})`)}))`)}),${b})`));
      return b;
    }
    const root = product(asc(name)), o0 = ax(0, 0, 0), kids = [], places = [o0];
    comps.forEach((c, ci) => {
      const nm = asc(c.name), b = c.B.bodies.map((p, i) => brep(p, c.B.levels, c.off, i ? `${nm} ${i + 1}` : nm, c.rgb)), o = ax(0, 0, 0), P = product(nm);
      const rep = e(`ADVANCED_BREP_SHAPE_REPRESENTATION('${nm}',(${[o, ...b].join(',')}),${ctx})`); e(`SHAPE_DEFINITION_REPRESENTATION(${P.s},${rep})`);
      const o1 = ax(0, 0, 0); places.push(o1); kids.push({ P, rep, o, o1, nm, ci });
    });
    const rr = e(`SHAPE_REPRESENTATION('${asc(name)}',(${places.join(',')}),${ctx})`); e(`SHAPE_DEFINITION_REPRESENTATION(${root.s},${rr})`);
    for (const k of kids) {
      const t = e(`ITEM_DEFINED_TRANSFORMATION('','',${k.o},${k.o1})`), rel = e(`(REPRESENTATION_RELATIONSHIP('','',${k.rep},${rr})REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION(${t})SHAPE_REPRESENTATION_RELATIONSHIP())`);
      const u = e(`NEXT_ASSEMBLY_USAGE_OCCURRENCE('${k.ci + 1}','${k.nm}','',${root.d},${k.P.d},$)`); e(`CONTEXT_DEPENDENT_SHAPE_REPRESENTATION(${rel},${e(`PRODUCT_DEFINITION_SHAPE('','',${u})`)})`);
    }
    e(`MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION('',(${styled.join(',')}),${ctx})`);
    const d = new Date(), z = v => String(v).padStart(2, '0'), ts = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`;
    return `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('Enseigne lumineuse'),'2;1');\nFILE_NAME('${asc(name)}.step','${ts}',(''),(''),'','','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n${L.join('\n')}\nENDSEC;\nEND-ISO-10303-21;\n`;
  }
  // --- Petite trousse de dessin : union, différence et traits, en unités de symbole ---
  const DEG = Math.PI / 180, bx = (a, b, c, e) => [[a, b], [c, b], [c, e], [a, e]], arcP = (x, y, r, a, b, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * DEG; return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
  const ccw = p => area(toC([p])[0]) < 0 ? [...p].reverse() : p;
  const brut = (op, a, b) => { const t = tape; tape = null; try { const f = ps => toC(ps.map(p => p.map(([x, y]) => [x * 100, y * 100]))), o = bool(op, f(a), b && f(b)).map(p => p.map(q => [q.X / S / 100, q.Y / S / 100])); o.net = true; return o; } finally { tape = t; } };
  const U = (...ps) => brut('ctUnion', ps.flatMap(g => g.net ? g : g.map(ccw))), M = (a, b) => brut('ctDifference', a, U(b)), I = (a, b) => brut('ctIntersection', a, U(b));
  const trait = (pts, w) => { const o = []; pts.forEach((p, i) => { o.push(ring(p[0], p[1], w / 2, 24)); const q = pts[i + 1]; if (q) { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l * w / 2, dx / l * w / 2]; o.push(ccw([[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]])); } }); return o; };
  const miroir = (p, m) => p.map(([x, y]) => [2 * m - x, y]), tourne = (p, a, x = 0, y = 0) => { const c = Math.cos(a * DEG), z = Math.sin(a * DEG); return p.map(([u, v]) => [x + (u - x) * c - (v - y) * z, y + (u - x) * z + (v - y) * c]); };
  const PLUS = {
    // nature
    soleil: () => U([ring(.5, .5, .25)], Array.from({ length: 10 }, (_, i) => tourne([[.43, .82], [.57, .82], [.5, 1.02]], i * 36, .5, .5))),
    nuage: () => U([ring(.3, .35, .25), ring(.62, .48, .33), ring(.98, .36, .26), bx(.3, .1, .98, .4)]),
    goutte: () => U([Array.from({ length: 60 }, (_, i) => { const t = i / 60 * 2 * Math.PI; return [.4 + .46 * Math.sin(t) * Math.sin(t / 2) ** 1.3, .5 + .5 * Math.cos(t)]; })]),
    flocon: () => U(...Array.from({ length: 6 }, (_, i) => [...trait([[.5, .5], [.5, 1]], .075), ...trait([[.36, .93], [.5, .78], [.64, .93]], .065)].map(p => tourne(p, i * 60, .5, .5)))),
    feuille: () => { const a = [], b = []; for (let i = 0; i <= 24; i++) { const t = i / 24, r = .33 * Math.sin(Math.PI * t) ** .85 * (1.1 - .35 * t); a.push([.36 + r, t]); b.unshift([.36 - r, t]); } return U(M([[...a, ...b]], [...trait([[.36, .1], [.36, .78]], .05), ...trait([[.36, .3], [.52, .46]], .045), ...trait([[.36, .3], [.2, .46]], .045), ...trait([[.36, .52], [.48, .64]], .045), ...trait([[.36, .52], [.24, .64]], .045)]), trait([[.36, -.12], [.36, .06]], .07)); },
    trefle: () => { const q = [[.5, .33], [.5, .12], [.5, -.08]]; return U(M([ring(.29, .72, .21), ring(.71, .72, .21), ring(.29, .3, .21), ring(.71, .3, .21), tourne(bx(.2, .3, .8, .72), 0), bx(.29, .2, .71, .82)], [bx(.465, -.1, .535, 1.1), bx(-.1, .475, 1.1, .545), ...trait(q, .17)]), trait(q, .065)); },
    champignon: () => U(M(I([oval(.5, .48, .5, .5)], [bx(-1, .48, 2, 2)]), [ring(.28, .68, .08), ring(.56, .8, .09), ring(.76, .62, .07)]), [[[.34, .42], [.66, .42], [.7, .06], [.64, 0], [.36, 0], [.3, .06]]]),
    arcenciel: () => U(...[.5, .35, .2].map(r => M(I([ring(.5, .1, r, 70)], [bx(-1, .1, 2, 2)]), [ring(.5, .1, r - .095, 60)]))),
    planete: () => { const b = [oval(.62, .5, .66, .19, .32)], c = [oval(.62, .5, .53, .1, .32)], d = [ring(.62, .5, .33, 60)]; return U(M(d, I([oval(.62, .5, .73, .25, .32)], [tourne(bx(-1, -1, 2.2, .5), 18.3, .62, .5)])), M(M(b, c), I([ring(.62, .5, .38, 60)], [tourne(bx(-1, .5, 2.2, 2), 18.3, .62, .5)]))); },
    // animaux
    chat: () => M(U([oval(.5, .42, .47, .4), [[.07, .5], [.09, 1], [.43, .78]], [[.93, .5], [.91, 1], [.57, .78]]]), [oval(.31, .47, .065, .095), oval(.69, .47, .065, .095), [[.43, .33], [.57, .33], [.5, .24]]]),
    ours: () => U(M(U([ring(.5, .42, .41), ring(.17, .77, .18), ring(.83, .77, .18)]), [ring(.34, .52, .052), ring(.66, .52, .052), oval(.5, .28, .21, .16)]), [oval(.5, .32, .085, .06)]),
    lapin: () => M(U([oval(.42, .29, .37, .3), oval(.24, .76, .105, .29, .12), oval(.6, .76, .105, .29, -.12)]), [ring(.28, .34, .05), ring(.56, .34, .05), oval(.42, .2, .06, .045), oval(.24, .78, .04, .17, .12), oval(.6, .78, .04, .17, -.12)]),
    papillon: () => { const a = [oval(.25, .68, .27, .22, -.45), oval(.3, .26, .21, .19, .5)]; return U(M(U(a, a.map(p => miroir(p, .55))), [...trait([[.55, 0], [.55, 1.05]], .15), ring(.23, .7, .07), ring(.87, .7, .07)]), [oval(.55, .45, .04, .36)], trait([[.55, .78], [.42, 1]], .04), trait([[.55, .78], [.68, 1]], .04)); },
    poisson: () => M(U([oval(.66, .42, .5, .32), [[.26, .42], [-.14, .76], [-.04, .42], [-.14, .08]], [[.5, .68], [.72, .94], [.86, .68]]]), [ring(.93, .5, .055), ...trait(arcP(.44, .42, .3, -42, 42), .05)]),
    abeille: () => U(M([oval(.55, .32, .46, .28)], [bx(.32, -1, .41, 2), bx(.55, -1, .64, 2), ring(.88, .38, .04)]), [oval(.42, .78, .13, .22, .35), oval(.68, .78, .13, .22, -.25)]),
    tortue: () => U(M(I([oval(.55, .26, .46, .5)], [bx(-1, .26, 3, 2)]), [...trait([[.3, .3], [.44, .52], [.66, .52], [.8, .3]], .045), ...trait([[.44, .52], [.4, .74]], .045), ...trait([[.66, .52], [.7, .74]], .045)]), M([ring(1.14, .42, .16)], [ring(1.18, .47, .035)]), [bx(.96, .26, 1.1, .38), bx(.2, .02, .36, .2), bx(.72, .02, .88, .2)]),
    dauphin: () => U([[[0, .34], [.1, .3], [.3, .5], [.62, .62], [.72, .82], [.82, .64], [1.02, .52], [1.2, .3], [1.36, .24], [1.36, .18], [1.18, .16], [.98, .18], [.84, .02], [.8, .2], [.5, .26], [.28, .2], [.18, 0], [.12, .2], [-.1, .22]]]),
    os: () => U([ring(.16, .56, .16), ring(.16, .28, .16), ring(1.14, .56, .16), ring(1.14, .28, .16), bx(.16, .3, 1.14, .54)]),
    // fête
    fantome: () => M(U([ring(.42, .58, .4, 60), bx(.02, .13, .82, .6), ring(.155, .14, .135), ring(.42, .14, .135), ring(.685, .14, .135)]), [oval(.29, .62, .065, .1), oval(.55, .62, .065, .1), oval(.42, .4, .06, .075)]),
    citrouille: () => U(M(U([oval(.3, .4, .3, .38), oval(.6, .4, .3, .4), oval(.9, .4, .3, .38)]), [[[.28, .46], [.5, .46], [.4, .64]], [[.7, .46], [.92, .46], [.8, .64]], [[.24, .32], [.4, .26], [.48, .33], [.56, .24], [.64, .33], [.72, .26], [.96, .32], [.8, .13], [.6, .09], [.4, .13]]]), [[[.53, .82], [.67, .82], [.74, 1], [.6, 1]]]),
    crane: () => M(U([oval(.45, .6, .44, .4), bx(.2, .02, .7, .4)]), [ring(.28, .55, .115), ring(.62, .55, .115), [[.4, .34], [.5, .34], [.45, .44]], bx(.33, -.1, .38, .16), bx(.52, -.1, .57, .16)]),
    cadeau: () => U([bx(0, 0, .4, .56), bx(.52, 0, .92, .56), bx(-.05, .61, .4, .77), bx(.52, .61, .97, .77), oval(.28, .9, .17, .085, -.4), oval(.64, .9, .17, .085, .4)]),
    gateau: () => U([ring(.26, .58, .16), ring(.5, .7, .22), ring(.74, .58, .16), bx(.26, .46, .74, .62), ring(.5, 1.03, .075)], M([[[.16, .4], [.84, .4], [.72, 0], [.28, 0]]], [bx(.38, -1, .43, .42), bx(.57, -1, .62, .42)])),
    ballon: () => U(M([oval(.36, .66, .33, .36)], [...trait(arcP(.36, .66, .2, 100, 165), .05)]), [[[.36, .32], [.27, .22], [.45, .22]]], trait([[.36, .22], [.42, .12], [.32, .02], [.38, -.1]], .045)),
    trophee: () => U([[[.2, 1], [.8, 1], [.76, .62], [.62, .42], [.38, .42], [.24, .62]], bx(.44, .18, .56, .45), bx(.28, 0, .72, .14)], trait(arcP(.22, .78, .15, 90, 270), .07), trait(arcP(.78, .78, .15, -90, 90), .07)),
    noeud: () => U(M(U([[[.6, .4], [.05, .78], [0, .7], [0, .1], [.05, .02]], [[.6, .4], [1.15, .78], [1.2, .7], [1.2, .1], [1.15, .02]]]), [ring(.6, .4, .18)]), [ring(.6, .4, .125)]),
    bague: () => U(M([ring(.5, .36, .36, 60)], [ring(.5, .36, .27, 50)]), M([[[.3, .92], [.7, .92], [.84, .8], [.5, .5], [.16, .8]]], trait([[.1, .78], [.9, .78]], .04))),
    // loisirs
    foot: () => { const p = Array.from({ length: 5 }, (_, i) => i * 72 + 90), v = (a, r) => [.5 + r * Math.cos(a * DEG), .5 + r * Math.sin(a * DEG)]; return M([ring(.5, .5, .5, 70)], [p.map(a => v(a, .17)), ...p.flatMap(a => trait([v(a, .15), v(a, .33)], .045)), ...p.map(a => [v(a, .32), v(a - 13, .4), v(a - 11, .455), v(a + 11, .455), v(a + 13, .4)]), ...p.flatMap(a => trait([v(a + 12, .41), v(a + 36, .37), v(a + 60, .41)], .04))]); },
    basket: () => M([ring(.5, .5, .5, 70)], [...trait([[-.1, .5], [1.1, .5]], .045), ...trait([[.5, -.1], [.5, 1.1]], .045), ...trait(arcP(-.2, .5, .46, -80, 80), .045), ...trait(arcP(1.2, .5, .46, 100, 260), .045)]),
    haltere: () => U([bx(.2, .43, 1.2, .57), bx(.12, .14, .28, .86), bx(1.12, .14, 1.28, .86), bx(-.06, .27, .07, .73), bx(1.33, .27, 1.46, .73)]),
    guitare: () => M(U([oval(.35, .19, .24, .2), oval(.35, .44, .18, .16), bx(.31, .5, .39, 1.04), bx(.27, 1, .43, 1.14)]), [ring(.35, .36, .065), bx(.24, .12, .46, .165)]),
    micro: () => U(trait([[.4, .62], [.4, .84]], .3), trait(arcP(.4, .6, .28, 180, 360), .065), [bx(.365, .08, .435, .34), bx(.2, 0, .6, .09)]),
    casque: () => U(M(I([ring(.5, .45, .47, 60)], [bx(-1, .45, 2, 2)]), [ring(.5, .45, .38, 60)]), trait([[.1, .18], [.1, .42]], .19), trait([[.9, .18], [.9, .42]], .19)),
    photo: () => U(M(U([bx(0, .02, 1.2, .74), [[.34, .7], [.42, .9], [.78, .9], [.86, .7]]]), [ring(.6, .38, .26), ring(1.05, .6, .045)]), [ring(.6, .38, .18)]),
    tente: () => U([[[0, 0], [.72, .9], [.72, .56], [.42, 0]], [[1.44, 0], [.72, .9], [.72, .56], [1.02, 0]]], trait([[.72, .84], [.72, 1.02]], .05)),
    boussole: () => U(M([ring(.5, .5, .5, 60)], [ring(.5, .5, .41, 60)]), M([[[.5, .5], [.68, .82], [.62, .44]], [[.5, .5], [.68, .82], [.4, .56]], [[.5, .5], [.32, .18], [.6, .44]], [[.5, .5], [.32, .18], [.4, .56]]], [ring(.5, .5, .035)])),
    // véhicules
    voiture: () => U(M(U([bx(.04, .2, 1.36, .5), [[0, .24], [.1, .5], [.3, .52], [.46, .82], [.98, .82], [1.18, .5], [1.38, .44], [1.4, .24]]]), [ring(.34, .2, .185), ring(1.06, .2, .185), [[.42, .53], [.53, .74], [.69, .74], [.69, .53]], [[.76, .53], [.76, .74], [.94, .74], [1.06, .53]]]), [ring(.34, .2, .135), ring(1.06, .2, .135)]),
    fusee: () => U(M(U([I([oval(.35, .42, .23, .62)], [bx(-1, .18, 2, 2)])[0], [[.16, .5], [-.04, .3], [-.04, .1], [.18, .24]], [[.54, .5], [.74, .3], [.74, .1], [.52, .24]]]), [ring(.35, .66, .085)]), [[[.23, .13], [.47, .13], [.35, -.14]]]),
    avion: () => U([oval(.5, .5, .085, .52), [[.5, .66], [0, .36], [0, .26], [.5, .4], [1, .26], [1, .36]], [[.5, .2], [.28, .06], [.28, -.01], [.5, .06], [.72, -.01], [.72, .06]]]),
    velo: () => { const r = x => M([ring(x, .28, .28, 50)], [ring(x, .28, .215, 50)]); return U(r(.28), r(1.18), trait([[.28, .28], [.52, .66], [.98, .66], [.66, .28], [.28, .28]], .055), trait([[.66, .28], [.46, .78]], .055), trait([[1.18, .28], [.94, .82], [1.08, .86]], .055), trait([[.36, .79], [.56, .79]], .07)); },
    camion: () => U(M(U([bx(0, .2, .88, .84), [[.93, .2], [.93, .66], [1.18, .66], [1.36, .44], [1.36, .2]]]), [ring(.28, .18, .175), ring(1.1, .18, .175), [[1, .44], [1, .58], [1.14, .58], [1.24, .44]]]), [ring(.28, .18, .125), ring(1.1, .18, .125)]),
    helice: () => M(U([ring(.5, .5, .13)], ...[90, 210, 330].map(a => [tourne(oval(.72, .53, .28, .1, .12), a, .5, .5)])), [ring(.5, .5, .05)]),
    // gourmand
    pizza: () => U(M([[[.1, .78], [.9, .78], [.5, 0]]], [ring(.34, .64, .075), ring(.62, .62, .085), ring(.48, .36, .07)]), trait([[.09, .91], [.91, .91]], .14)),
    cafe: () => U([[[.08, .56], [.72, .56], [.66, .12], [.14, .12]], bx(0, 0, .8, .07)], M([ring(.72, .38, .17)], [ring(.72, .38, .1), bx(0, 0, .69, 1)]), trait([[.27, .64], [.32, .75], [.25, .86], [.3, .97]], .05), trait([[.51, .64], [.56, .75], [.49, .86], [.54, .97]], .05)),
    cerise: () => U(M([ring(.22, .22, .22)], trait(arcP(.22, .22, .12, 100, 170), .045)), [ring(.76, .18, .2)], trait([[.24, .42], [.38, .72], [.62, .96]], .05), trait([[.74, .36], [.7, .68], [.62, .96]], .05), [oval(.84, .9, .2, .09, -.25)]),
    glace: () => U([[[.14, .42], [.66, .42], [.4, -.12]]], M(U([ring(.4, .72, .29, 50)], trait([[.16, .55], [.64, .55]], .11)), trait(arcP(.4, .72, .18, 100, 165), .045))),
    // objets
    maison: () => M(U([[[-.04, .5], [.5, 1], [1.04, .5]], bx(.1, 0, .9, .54), bx(.72, .62, .84, .94)]), [bx(.42, -.1, .6, .32), bx(.2, .26, .34, .4), bx(.68, .26, .82, .4)]),
    cle: () => M(U([ring(.24, .5, .24), bx(.4, .44, 1.2, .56), bx(.88, .26, .97, .5), bx(1.08, .22, 1.2, .5)]), [ring(.2, .5, .1)]),
    ancre: () => U(M([ring(.5, .9, .12)], [ring(.5, .9, .055)]), [bx(.46, .04, .54, .82), bx(.28, .66, .72, .74)], trait(arcP(.5, .4, .38, 195, 345), .08), [[[.02, .28], [.06, .54], [.26, .36]], [[.98, .28], [.94, .54], [.74, .36]]]),
    ampoule: () => U(M(U([ring(.4, .66, .34, 60), [[.22, .4], [.58, .4], [.54, .24], [.26, .24]]]), trait([[.3, .58], [.36, .7], [.4, .56], [.44, .7], [.5, .58]], .04)), [bx(.26, .12, .54, .19), bx(.3, 0, .5, .07)]),
    livre: () => U([[[0, .1], [.24, .16], [.52, .06], [.52, .72], [.24, .82], [0, .76]], [[1.12, .1], [.88, .16], [.6, .06], [.6, .72], [.88, .82], [1.12, .76]]]),
    moustache: () => { const a = [[.62, .5], [.5, .62], [.34, .6], [.2, .42], [.06, .4], [-.06, .54], [-.08, .34], [.06, .2], [.3, .18], [.5, .28], [.62, .42]]; return U([a, miroir(a, .62)]); },
    // tech et signes
    engrenage: () => M(U([ring(.5, .5, .37, 60)], Array.from({ length: 8 }, (_, i) => tourne([[.4, .8], [.6, .8], [.565, 1], [.435, 1]], i * 45, .5, .5))), [ring(.5, .5, .16)]),
    robot: () => M(U([bx(.1, .08, .9, .72), bx(-.03, .28, .06, .54), bx(.94, .28, 1.03, .54), ring(.5, .94, .075)], trait([[.5, .7], [.5, .9]], .06)), [ring(.31, .48, .09), ring(.69, .48, .09), bx(.3, .19, .7, .27)]),
    alien: () => M(U([oval(.42, .62, .41, .38), [[.05, .5], [.79, .5], [.5, .03], [.34, .03]]]), [oval(.25, .5, .075, .15, .65), oval(.59, .5, .075, .15, -.65)]),
    smiley: () => M([ring(.5, .5, .5, 70)], [oval(.33, .64, .06, .1), oval(.67, .64, .06, .1), ...trait(arcP(.5, .5, .28, 200, 340), .075)]),
    wifi: () => U([ring(.5, .1, .1)], ...[.3, .52, .74].map(r => trait(arcP(.5, .1, r, 45, 135), .1))),
    diese: () => U(trait([[.28, .04], [.42, .96]], .1), trait([[.6, .04], [.74, .96]], .1), trait([[.08, .32], [.86, .32]], .1), trait([[.14, .68], [.94, .68]], .1)),
    fleche: () => U([bx(0, .4, .7, .6), [[.62, .16], [1.1, .5], [.62, .84]]]),
    coche: () => U(trait([[.08, .46], [.36, .14], [.98, .86]], .17))
  };
  for (const k in PLUS) { let c; SYMBOLS[k] = () => c ||= PLUS[k](); }

  // --- Autres façons d'éclairer le texte ou le logo : (zone g, hauteur u, cadre [x0, y0, x1, y1]) -> zone lumineuse ---
  const hasardDe = n => () => (n = n * 48271 % 2147483647) / 2147483647, bande = (pts, w) => [[...pts.map(([x, y]) => [x, y - w / 2]), ...pts.map(([x, y]) => [x, y + w / 2]).reverse()]];
  const inter = (a, b) => bool('ctIntersection', a, b), CU = ps => union(toC(ps.map(ccw)));
  const colonne = (ps, x) => { const r = []; for (const p of ps) for (let a = 0, e = p.length - 1; a < p.length; e = a++) { const A = p[e], B = p[a], X = x * S + .5; if ((A.X > X) !== (B.X > X)) r.push((A.Y + (B.Y - A.Y) * (X - A.X) / (B.X - A.X)) / S); } return r; };
  const dans = (ps, x, y) => rowHits(ps, y).filter(h => h < x).length % 2 === 1, glisse = (ps, dx, dy) => ps.map(p => p.map(v => ({ X: v.X + Math.round(dx * S), Y: v.Y + Math.round(dy * S) })));
  const semis = (g, k, u, [x0, y0, x1, y1]) => { const z = Math.max(5, u * .13), p = z * 1.5, o = []; let j = 0; for (let y = y0 + p * .3; y < y1; y += p * .8, j++) for (let x = x0 + (j % 2 ? p * .3 : p * .8); x < x1; x += p) o.push(...SYMBOLS[k]().map(q => q.map(([a, b]) => [x + (a - .5) * z, y + (b - .5) * z]))); return diff(g, toC(o)); };
  const LUMIERES = {
    vagues: (g, u, [x0, y0, x1, y1]) => { const p = Math.max(6, u * .13), c = []; for (let y = y0; y < y1 + p; y += p) { const l = []; for (let x = x0 - 2; x <= x1 + 2; x += 1.2) l.push([x, y + p * .28 * Math.sin(x / p * 2.6)]); c.push(...bande(l, 1.5)); } return diff(g, toC(c)); },
    zigzag: (g, u, [x0, y0, x1, y1]) => { const p = Math.max(6, u * .13), c = []; for (let y = y0; y < y1 + p; y += p) { const l = []; let i = 0; for (let x = x0 - p; x <= x1 + p; x += p * .7) l.push([x, y + (i++ % 2 ? .3 : -.3) * p]); c.push(...bande(l, 1.7)); } return diff(g, toC(c)); },
    briques: (g, u, [x0, y0, x1, y1]) => { const p = Math.max(5.5, u * .12), c = []; let j = 0; for (let y = y0 + p; y < y1 + p; y += p, j++) { c.push(bx(x0 - 1, y - .6, x1 + 1, y + .6)); for (let x = x0 + (j % 2 ? p : 0); x < x1; x += p * 2) c.push(bx(x - .6, y - p, x + .6, y)); } return diff(g, toC(c)); },
    losanges: (g, u, [x0, y0, x1, y1]) => { const p = Math.max(8, u * .17), h = y1 - y0, c = []; for (let x = x0 - h; x < x1 + h; x += p) c.push([[x, y0 - 1], [x + 1.5, y0 - 1], [x + h + 3.5, y1 + 1], [x + h + 2, y1 + 1]], [[x, y1 + 1], [x + h + 2, y0 - 1], [x + h + 3.5, y0 - 1], [x + 1.5, y1 + 1]]); return diff(g, toC(c.map(ccw))); },
    damier: (g, u, [x0, y0, x1, y1]) => { const p = Math.max(5, u * .1, Math.sqrt(g.reduce((a, q) => a + area(q), 0) / 260)), c = []; let j = 0; for (let y = y0; y < y1; y += p, j++) for (let x = x0 + (j % 2 ? p : 0); x < x1; x += 2 * p) c.push(bx(x + .35, y + .35, x + p - .35, y + p - .35)); return union(diff(g, offset(g, -1.6)), inter(g, toC(c))); },
    ecailles: (g, u, [x0, y0, x1, y1]) => { const p = Math.max(8.5, u * .17), c = []; let j = 0; for (let y = y0; y < y1 + p; y += p * .56, j++) for (let x = x0 + (j % 2 ? p / 2 : 0); x < x1 + p; x += p) c.push(...trait(arcP(x, y, p / 2, 180, 360, 12), 1.3)); return diff(g, toC(c)); },
    zebre: (g, u, [x0, y0, x1, y1]) => { const p = Math.max(9, u * .19), c = []; for (let x = x0 - p; x < x1 + p * 2; x += p) { const a = [], b = []; for (let y = y0 - 2; y <= y1 + 2; y += 1.5) { const m = x + .3 * p * Math.sin(y / p * 1.9 + x) + (y - y0) * .22, q = p * (.17 + .09 * Math.sin(y / p * 2.7 + x * 1.7)); a.push([m + q, y]); b.unshift([m - q, y]); } c.push([...a, ...b]); } return diff(g, toC(c)); },
    bulles: (g, u, [x0, y0, x1, y1]) => { const r = hasardDe(11), c = []; for (let i = 0; i < 1500 && c.length < 90; i++) { const q = u * (.022 + .05 * r() ** 2) + .8, x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (dans(g, x, y) && c.every(v => Math.hypot(v[0] - x, v[1] - y) > v[2] + q + 1.4)) c.push([x, y, q]); } return diff(g, toC(c.map(v => ring(...v, 28)))); },
    coeurs: (g, u, b) => semis(g, 'coeur', u, b), etoiles: (g, u, b) => semis(g, 'etoile', u, b),
    soleil: (g, u, [x0, y0, x1, y1]) => { const x = (x0 + x1) / 2, y = y0 - u * .15, R = Math.hypot(x1 - x0, y1 - y0) + u, c = []; for (let a = 0; a < 180; a += 9) c.push([[x, y], [x + R * Math.cos((a + 2.2) * DEG), y + R * Math.sin((a + 2.2) * DEG)], [x + R * Math.cos((a + 5.6) * DEG), y + R * Math.sin((a + 5.6) * DEG)]]); return diff(g, toC(c)); },
    cible: (g, u, [x0, y0, x1, y1]) => { const x = (x0 + x1) / 2, y = (y0 + y1) / 2, p = Math.max(6, u * .13); let c = []; for (let r = p * .7; r < Math.hypot(x1 - x0, y1 - y0) / 2 + p; r += p) c.push(ring(x, y, r + .75, 140), ring(x, y, r - .75, 140, true)); return diff(g, toC(c)); },
    toile: (g, u, [x0, y0, x1, y1]) => { const x = x0 + (x1 - x0) * .3, y = y0 + (y1 - y0) * .55, R = Math.hypot(x1 - x0, y1 - y0), c = [], p = Math.max(7, u * .15), at = (a, r) => [x + r * Math.cos(a * DEG), y + r * Math.sin(a * DEG)]; for (let a = 7; a < 360; a += 30) { c.push(...trait([[x, y], at(a, R)], 1.3)); for (let r = p; r < R; r += p) c.push(...trait([at(a, r), at(a + 15, r * .88), at(a + 30, r)], 1.3)); } return diff(g, CU(c)); },
    brise: (g, u, [x0, y0, x1, y1]) => { const r = hasardDe(23), c = [], n = Math.max(2, Math.round((x1 - x0) / u / 1.3)); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .5) / n, y = y0 + (y1 - y0) * (.35 + .3 * r()), k = 7, pts = Array.from({ length: k }, (_, j) => (j + .3 + .5 * r()) * 360 / k); pts.forEach((a, j) => { const v = (t, q) => [x + q * u * Math.cos(t * DEG), y + q * u * Math.sin(t * DEG)]; c.push(...trait([[x, y], v(a + 6, .3), v(a - 3, .75)], 1.3)); if (j % 2) c.push(...trait([v(a + 6, .3), v(pts[(j + 1) % k] + 6, .3)], 1.2)); }); } return diff(g, CU(c)); },
    glitch: (g, u, [x0, y0, x1, y1]) => { const r = hasardDe(5), h = y1 - y0; let y = y0 - 1, o = [], i = 0; while (y < y1) { const t = Math.max(4, h * (.09 + .15 * r())), d = (i++ % 2 ? 1 : -1) * u * (.015 + .06 * r()); o.push(...glisse(inter(g, toC([bx(x0 - 9, y + .65, x1 + 9, y + t - .65)])), d, 0)); y += t; } return o; },
    pixel: (g, u, [x0, y0, x1, y1]) => { const p = Math.max(3.2, u * .075), c = []; for (let y = y0; y < y1; y += p) { let deb = null; for (let x = x0; x <= x1 + p; x += p) { const d = dans(g, x + p / 2, y + p / 2); if (d && deb === null) deb = x; if (!d && deb !== null) { c.push(bx(deb - .12, y - .12, x + .12, y + p + .12)); deb = null; } } } return union(toC(c)); },
    moitie: (g, u, [x0, y0, x1, y1]) => { const y = y0 + (y1 - y0) * .47; return union(inter(g, toC([bx(x0 - 9, y0 - 9, x1 + 9, y - .7)])), inter(diff(g, offset(g, -2.2)), toC([bx(x0 - 9, y + .7, x1 + 9, y1 + 9)]))); },
    filet: g => diff(g, diff(offset(g, -1.9), offset(g, -3.2))),
    pochoir: (g, u) => diff(g, toC(outers(g).map(p => { const b = bounds([p]), x = (b[0] + b[2]) / 2; return bx(x - .9, b[1] - 1, x + .9, b[3] + 1); }))),
    guirlande: g => { const l = outers(offset(g, 4.4)), per = l.reduce((a, p) => a + p.reduce((s, v, i) => { const w = p[(i + 1) % p.length]; return s + Math.hypot(w.X - v.X, w.Y - v.Y) / S; }, 0), 0), pas = Math.max(6, per / 150), c = []; for (const p of l) { let d = 0; p.forEach((a, i) => { const e = p[(i + 1) % p.length], n = Math.hypot(e.X - a.X, e.Y - a.Y) / S; while (d <= n && n > 0) { const x = (a.X + (e.X - a.X) * d / n) / S, y = (a.Y + (e.Y - a.Y) * d / n) / S; if (c.every(v => Math.hypot(v[0] - x, v[1] - y) > 5)) c.push([x, y]); d += pas; } d -= n; }); } return union(g, toC(c.map(v => ring(...v, 1.75, 24)))); },
    rayons: (g, u, [x0, y0, x1, y1]) => { const G = outers(close(outers(g), 6)), a = diff(offset(G, 10), offset(G, 3)), x = (x0 + x1) / 2, y = (y0 + y1) / 2, R = x1 - x0 + u * 2, n = Math.min(60, Math.max(26, Math.round((x1 - x0 + y1 - y0) / 6))), c = [], W = (x1 - x0) / 2 + 10, H = (y1 - y0) / 2 + 10; for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, q = [x + W * Math.cos(t), y + H * Math.sin(t)], d = [Math.cos(t) * H, Math.sin(t) * W], l = Math.hypot(...d), e = [d[0] / l, d[1] / l]; c.push(...trait([[q[0] - e[0] * 40, q[1] - e[1] * 40], [q[0] + e[0] * 40, q[1] + e[1] * 40]], 2.3).filter(p => p.length === 4)); } return union(g, inter(a, CU(c))); },
    neige: (g, u) => { const a = offset(outers(g), 1.6), n = open(diff(offset(a, .8), glisse(offset(a, .8), 0, -u * .1)), .9); return union(diff(g, offset(n, 1.4)), n); },
    flammes: (g, u, [x0, , x1]) => { const r = hasardDe(31), c = []; for (let x = x0 + u * .07; x < x1 - u * .04; x += u * .115) { const h = colonne(g, x); if (!h.length) continue; const t = Math.max(...h), l = u * (.16 + .26 * r()), w = u * .062, d = u * .05 * (r() - .3); c.push([[x - w, t - u * .05], [x + w, t - u * .05], [x + w * .95, t + l * .25], [x + w * .5 + d, t + l * .6], [x + d * 1.6, t + l], [x - w * .35 + d * .5, t + l * .6], [x - w * .95, t + l * .25]]); } return close(union(g, CU(c)), .7); }
  };

  // --- Autres formes de corps, centrées sur le texte de largeur w et hauteur h ; le bas reste plat ---
  const pied = (w, h, l = .3) => bx(-w * l, -h, w * l, -h * .45), disque = (a, b, n = 160) => ring(0, 0, 1, n).map(([x, y]) => [x * a, y * b]);
  const FORMES = {
    coeur: (w, h) => { const W = w * 1.22, H = Math.max(h * 1.9, W * .72); return M(SYMBOLS.coeur().map(p => p.map(([x, y]) => [(x - .5) * W, (y - .56) * H])), [bx(-W, -H, W, -H * .43)]); },
    eclat: (w, h) => { const n = Math.max(22, Math.round(w / h * 11)), p = []; for (let i = 0; i < n * 2; i++) { const t = i / n * Math.PI, k = i % 2 ? .62 : .62 + .13 + .05 * Math.sin(i * 2.3), e = i % 2 ? 0 : h * .1; p.push([Math.cos(t) * (w * .62 + (k - .62) * h), Math.sin(t) * (h * k + e)]); } return [p, pied(w, h * .78)]; },
    festons: (w, h) => { const a = w * .6, b = h * .66, c = [disque(a, b)], per = Math.PI * (a + b), n = Math.max(12, Math.round(per / (h * .3))); let d = 0, L = 0, q = []; for (let i = 0; i <= 720; i++) q.push([a * Math.cos(i / 360 * Math.PI), b * Math.sin(i / 360 * Math.PI)]); for (let i = 0; i < 720; i++) L += Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]); const pas = L / n; for (let i = 0, k = 0; i < 720; i++) { if (d >= k * pas && k < n) { c.push(ring(...q[i], pas * .52, 40)); k++; } d += Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]); } return [...c, pied(w, b + pas * .5, .28)]; },
    octogone: (w, h) => { const c = h * .28; return [[[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2 + c, -h / 2 + c], [w / 2 + c, h / 2 - c], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2 - c, h / 2 - c], [-w / 2 - c, -h / 2 + c]]]; },
    penche: (w, h) => [[[-w / 2 - h * .3, -h / 2], [w / 2, -h / 2], [w / 2 + h * .3, h / 2], [-w / 2, h / 2]]],
    arche: (w, h) => [bx(-w / 2, -h / 2, w / 2, h / 2), ring(0, 0, 1, 160).map(([x, y]) => [x * w / 2, h / 2 - .5 + y * Math.min(h * .55, w / 2)])],
    ticket: (w, h) => M([bx(-w / 2 - h * .3, -h / 2, w / 2 + h * .3, h / 2)], [ring(-w / 2 - h * .3, 0, h * .18, 50), ring(w / 2 + h * .3, 0, h * .18, 50)]),
    etiquette: (w, h) => [[[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2 - h * .42, h * .16], [-w / 2 - h * .42, -h * .16]]],
    ecusson: (w, h) => { const p = [[-w / 2, h * .56], [w / 2, h * .56]], a = []; for (let i = 0; i <= 40; i++) { const t = i / 40; a.push([w / 2 * Math.cos(t * Math.PI / 2) ** .7, -h * .3 - h * .75 * t ** 1.4]); } return [[...a, ...miroir(a, 0).reverse(), ...p], [[-w / 2, h * .54], [-w / 4, h * .66], [0, h * .8], [w / 4, h * .66], [w / 2, h * .54]], bx(-w * .2, -h * 1.05, w * .2, -h * .6)]; },
    drapeau: (w, h) => { const f = x => h * .09 * Math.sin((x / w + .5) * Math.PI * 3), a = [], b = []; for (let i = 0; i <= 80; i++) { const x = -w / 2 + w * i / 80; a.push([x, -h / 2 + f(x)]); b.unshift([x, h / 2 + f(x)]); } return [[...a, ...b], bx(-w / 2 - h * .12, -h * .62, -w / 2 + h * .06, h * .74), ring(-w / 2 - h * .03, h * .76, h * .12, 40), bx(w * .1, -h * .62, w * .42, -h * .3)]; },
    vague: (w, h) => { const n = Math.max(3, Math.round(w / h * 2)), p = [[w / 2, -h / 2], [-w / 2, -h / 2]].reverse(); for (let i = 160; i >= 0; i--) { const t = i / 160; p.push([-w / 2 + w * t, h / 2 + h * .2 * Math.abs(Math.sin(t * n * Math.PI))]); } return [p]; },
    bulle: (w, h) => { const r = h * .28; return [bx(-w / 2 + r, -h / 2, w / 2 - r, h / 2), bx(-w / 2, -h / 2 + r, w / 2, h / 2 - r), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ring(a * (w / 2 - r), b * (h / 2 - r), r, 60)), [[-w / 2 - h * .34, -h / 2], [-w / 2 + h * .5, -h / 2], [-w / 2 + h * .1, h * .05]]]; },
    maison: (w, h) => { const t = Math.min(h * 1.1, w * .32); return [bx(-w / 2, -h / 2, w / 2, h / 2 + 1), [[-w / 2 - h * .18, h / 2], [w / 2 + h * .18, h / 2], [0, h / 2 + t]], bx(w * .2, h / 2, w * .2 + h * .2, h / 2 + t * .9)]; },
    chateau: (w, h) => { const q = h * .2, n = Math.max(2, Math.floor(w / (q * 2))), p = w / n, o = [bx(-w / 2, -h / 2, w / 2, h / 2)]; for (let i = 0; i < n; i++) o.push(bx(-w / 2 + p * (i + .25), h / 2 - 1, -w / 2 + p * (i + .75), h / 2 + q)); for (const s of [-1, 1]) { const x = s * (w / 2 + h * .2); o.push(bx(x - h * .27, -h / 2, x + h * .27, h * .78), bx(x - h * .33, h * .7, x + h * .33, h * .86), bx(x - h * .33, h * .8, x - h * .15, h * 1.02), bx(x + h * .15, h * .8, x + h * .33, h * 1.02)); } return o; },
    couronne: (w, h) => { const n = Math.max(3, Math.min(7, Math.round(w / h * 1.7))), o = [bx(-w / 2, -h / 2, w / 2, h / 2)], p = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + p * (i + .5), t = h * (.42 + .16 * (1 - Math.abs(i - (n - 1) / 2) / (n / 2))); o.push([[x - p / 2, h / 2 - 1], [x + p / 2, h / 2 - 1], [x, h / 2 + t]], ring(x, h / 2 + t, h * .1, 40)); } return o; },
    montagne: (w, h) => { const o = [bx(-w / 2, -h / 2, w / 2, h / 2)], n = Math.max(3, Math.round(w / h * 1.4)), p = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + p * (i + .5), t = h * [.5, .85, .4, .68, .55][i % 5], q = Math.min(p * .95, x + w / 2 + h * .08, w / 2 - x + h * .08); o.push([[x - q, h / 2 - 1], [x + q, h / 2 - 1], [x, h / 2 + t]]); } return o; },
    chat: (w, h) => { const e = Math.min(h * .62, w * .3); return [...FORMES.bulle0(w, h), [[-w / 2 + 1, h * .1], [-w / 2 + h * .06, h / 2 + e * .95], [-w / 2 + e * 1.25, h / 2 - 1]], [[w / 2 - 1, h * .1], [w / 2 - h * .06, h / 2 + e * .95], [w / 2 - e * 1.25, h / 2 - 1]]]; },
    ours: (w, h) => { const r = Math.min(h * .36, w * .17); return [...FORMES.bulle0(w, h), ring(-w / 2 + r * .9, h / 2 + r * .25, r, 60), ring(w / 2 - r * .9, h / 2 + r * .25, r, 60)]; },
    lapin: (w, h) => { const r = Math.min(h * .24, w * .1), x = Math.min(w * .2, h * .6); return [...FORMES.bulle0(w, h), tourne(disque(r, h * .62, 80).map(([a, b]) => [a - x, b + h * .85]), 10, -x, h / 2), tourne(disque(r, h * .62, 80).map(([a, b]) => [a + x, b + h * .85]), -10, x, h / 2)]; },
    bulle0: (w, h) => FORMES.bulle(w, h).slice(0, -1),
    ailes: (w, h) => { const o = [...FORMES.bulle0(w, h)]; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const l = h * (.95 - i * .17); o.push(oval(l * .72, 0, l * .62, h * .13, .5 - i * .27).map(([x, y]) => [s * (x + w / 2 - h * .22), y + h * (.2 - i * .16)])); } return o; },
    voiture: (w, h) => { const r = h * .24, c = Math.min(w * .26, h * 1.1); return [bx(-w / 2 - h * .12, -h / 2, w / 2 + h * .12, h * .42), [[-w / 2, h * .4], [w / 2, h * .4], [w / 2 - h * .14, h * .54], [-w / 2 + h * .14, h * .54]], [[-c * 1.5, h * .5], [c * 1.5, h * .5], [c * .95, h * 1.08], [-c, h * 1.08]], ring(-w * .3, -h / 2, r, 60), ring(w * .3, -h / 2, r, 60)]; },
    train: (w, h) => { const r = h * .2, n = Math.max(2, Math.round(w / h * 1.3)), o = [bx(-w / 2 - h * .08, -h / 2, w / 2 + h * .2, h / 2), bx(-w / 2 - h * .08, h * .4, -w / 2 + h * .62, h * 1.02), bx(-w / 2 - h * .2, h * .95, -w / 2 + h * .74, h * 1.12), bx(w / 2 - h * .34, h * .4, w / 2 - h * .1, h * .92), [[w / 2 - h * .44, h * .98], [w / 2 - h * .34, h * .8], [w / 2 - h * .1, h * .8], [w / 2, h * .98]], ring(w / 2 - h * .75, h * .5, h * .16, 40), [[w / 2 + h * .15, -h * .15], [w / 2 + h * .5, -h * .7], [w / 2 + h * .1, -h * .7]]]; for (let i = 0; i < n; i++) o.push(ring(-w / 2 + h * .2 + (w - h * .5) * i / (n - 1 || 1), -h / 2, r, 50)); return o; },
    fusee: (w, h) => [bx(-w / 2, -h / 2, w / 2, h / 2), ring(0, 0, 1, 140).map(([x, y]) => [w / 2 - 1 + x * h * .85, y * h / 2]), [[-w / 2 + h * .55, h * .4], [-w / 2 - h * .3, h * .82], [-w / 2 - h * .05, h * .3]], [[-w / 2 + h * .55, -h * .4], [-w / 2 - h * .3, -h * .74], [-w / 2 - h * .05, -h * .3]], [[-w / 2 + 1, h * .3], [-w / 2 - h * .28, h * .28], [-w / 2 - h * .2, h * .12], [-w / 2 - h * .5, 0], [-w / 2 - h * .2, -h * .12], [-w / 2 - h * .28, -h * .28], [-w / 2 + 1, -h * .3]], bx(w * .12, -h * .74, w * .42, -h * .3)],
    poisson: (w, h) => [disque(w * .64, h * .74), [[-w * .5, 0], [-w * .64 - h * .55, h * .62], [-w * .64 - h * .38, 0], [-w * .64 - h * .55, -h * .62]], [[-w * .2, h * .6], [w * .02, h * 1.02], [w * .22, h * .6]], bx(-w * .26, -h * .8, w * .26, -h * .4)],
    os: (w, h) => { const r = h * .4, o = [bx(-w / 2 - h * .1, -h / 2, w / 2 + h * .1, h / 2)]; for (const a of [-1, 1]) for (const b of [-1, 1]) o.push(ring(a * (w / 2 + h * .18), b * h * .33, r, 70)); return o; },
    bonbon: (w, h) => { const o = [bx(-w / 2, -h / 2, w / 2, h / 2), ring(-w / 2, 0, h / 2, 80), ring(w / 2, 0, h / 2, 80)]; for (const s of [-1, 1]) o.push([[w / 2 + h * .4, 0], [w / 2 + h * 1.02, h * .46], [w / 2 + h * .9, h * .22], [w / 2 + h * 1.06, 0], [w / 2 + h * .9, -h * .22], [w / 2 + h * 1.02, -h * .5], [w / 2 + h * .4, -h * .12]].map(([x, y]) => [x * s, y])); return o; },
    cadeau: (w, h) => { const t = Math.min(h * .55, w * .3); return [bx(-w / 2, -h / 2, w / 2, h * .42), bx(-w / 2 - h * .1, h * .3, w / 2 + h * .1, h * .6), tourne(oval(-t * .8, h * .78, t * .85, t * .36), -20, 0, h * .6), tourne(oval(t * .8, h * .78, t * .85, t * .36), 20, 0, h * .6), ring(0, h * .68, t * .3, 40)]; },
    citrouille: (w, h) => { const n = Math.max(3, Math.round(w / h * 1.6)) | 1, o = [disque(w * .56, h * .6)], p = w * 1.02 / n; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * p, k = 1 - .16 * (Math.abs(x) / (w / 2)) ** 2; o.push(disque(p * .74, h * .74 * k, 100).map(([a, b]) => [a + x, b])); } return [...o, [[-h * .1, h * .6], [h * .12, h * .6], [h * .26, h * 1.05], [h * .04, h * 1.08]], bx(-w * .34, -h * .76, w * .34, -h * .3)]; },
    manette: (w, h) => { const r = h * .5, x = w / 2 + h * .02; return [bx(-x, -h / 2, x, h / 2), ring(-x, 0, r, 80), ring(x, 0, r, 80), tourne(oval(-x - h * .12, -h * .42, h * .34, h * .56), -14, -x, 0), tourne(oval(x + h * .12, -h * .42, h * .34, h * .56), 14, x, 0), bx(-x + h * .02, h * .45, -x + h * .7, h * .64), bx(x - h * .7, h * .45, x - h * .02, h * .64)]; }
  };

  // --- Coupe : le chemin le moins visible de haut en bas, dans la fenêtre x0..x1 ---
  const rowHits = (ps, y) => { const r = []; for (const p of ps) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i], Y = y * S + .5; if ((a.Y > Y) !== (b.Y > Y)) r.push((a.X + (b.X - a.X) * (Y - a.Y) / (b.Y - a.Y)) / S); } return r.sort((a, b) => a - b); };
  function seam(O, lit, bO, x0, x1) {
    const st = .8, nx = Math.max(2, Math.floor((x1 - x0) / st) + 1), ys = [], cost = [], from = [], mx = (x0 + x1) / 2;
    for (let y = bO[3] + 2; y > bO[1] - 2 - st; y -= st) ys.push(y);
    ys.forEach((y, r) => {
      const w = rowHits(lit, y), o = rowHits(O, y), c = new Float64Array(nx), f = new Int16Array(nx);
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * st; let k = 0, d = 99, e = 99; for (const h of w) { if (h < x) k++; d = Math.min(d, Math.abs(h - x)); } for (const h of o) e = Math.min(e, Math.abs(h - x));
        const v = (k % 2 ? 40 : d < 1.6 ? 8 - 3 * d : 1) + (e < 5 ? 5 - e : 0) + Math.abs(x - mx) * .004;
        let b = r ? 1e18 : 0; if (r) for (let q = -2; q <= 2; q++) { const j = i + q; if (j >= 0 && j < nx) { const t = cost[r - 1][j] + v * Math.hypot(1, q) + .15 * Math.abs(q); if (t < b) { b = t; f[i] = j; } } }
        c[i] = r ? b : v;
      }
      cost.push(c); from.push(f);
    });
    let i = cost[cost.length - 1].indexOf(Math.min(...cost[cost.length - 1])); const p = [];
    for (let r = ys.length - 1; r >= 0; r--) { p.push([x0 + i * st, ys[r]]); i = from[r][i]; }
    const dp = (a, b) => { let m = 0, k = -1; const [ax, ay] = p[a], [bx, by] = p[b], l = Math.hypot(bx - ax, by - ay); for (let j = a + 1; j < b; j++) { const d = Math.abs((bx - ax) * (p[j][1] - ay) - (by - ay) * (p[j][0] - ax)) / l; if (d > m) { m = d; k = j; } } return m > .55 ? [...dp(a, k), ...dp(k, b).slice(1)] : [p[a], p[b]]; };
    return dp(0, p.length - 1); // du bas vers le haut
  }
  const polyline = pts => loop(pts.map((a, i) => ({ a, b: pts[(i + 1) % pts.length] })));
  // tout ce qui est à gauche du chemin (le chemin monte)
  const leftOf = (path, dx) => { const p = path.map(([x, y]) => [x + dx, y]), a = p[0], b = p[p.length - 1]; return polyline([[a[0], a[1] - 40], ...p, [b[0], b[1] + 40], [-3000, b[1] + 40], [-3000, a[1] - 40]]); };
  const litLength = (path, lit) => { let n = 0; for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(l / .2); for (let j = 0; j < k; j++) { const x = a[0] + (b[0] - a[0]) * (j + .5) / k, y = a[1] + (b[1] - a[1]) * (j + .5) / k; if (rowHits(lit, y).filter(h => h < x).length % 2) n += l / k; } } return n; };

  // --- Calcul complet d'une enseigne ---
  // si une coupe tombe pile sur un sommet, on la décale d'un cheveu et on recommence
  function design(font, text, o) {
    let best;
    for (const g of [1, 1.006, .992]) { // dernier recours : un prénom à peine plus grand ou plus petit
      const rec = []; let more = 0;
      for (let t = 0; t < 4; t++) {
        let d; tape = rec; ti = 0; try { d = compute(font, text, g === 1 ? o : { ...o, height: o.height * g }, t * .137, more); } finally { tape = null; }
        if (!d.empty && d.maxPart > o.bed - 3 && more < 3) { more++; t--; continue; }
        if (d.empty || (d.ok && !d.tiny)) return d;
        if (!best || (d.ok && !best.ok)) best = d;
      }
      if (best.ok) return best;
    }
    return best;
  }
  function compute(font, text, o, nudge, more) {
    let g, miss = [], whole = null, brut = null, conseil = 0; const teintes = []; TOL = o.art ? .07 : .04;
    if (o.art) { // logo : les contours viennent de l'image, le texte n'intervient pas
      const b = fbox(o.art.all); if (!o.art.all.length || !o.art.merged.length) return { miss, empty: true };
      const k = o.height / (b[3] - b[1]), cx = (b[0] + b[2]) / 2, put = ps => toC(ps.map(p => p.map(([x, y]) => [(x - cx) * k, (y - b[1]) * k])));
      whole = union(put(o.art.all));
      // en couleurs, deux bobines différentes sont toujours séparées par un trait noir
      const tc = o.art.teintes || [], par = o.split ? o.art.light.map((ps, i) => [tc[i] || 0, [ps]]) : [...new Set(tc.map(c => c || 0))].map(c => [c, o.art.light.filter((_, i) => (tc[i] || 0) === c)]);
      const nets = par.map(([c, l]) => [c, par.length > 1 ? offset(union(l.flatMap(put)), -.8) : union(put(o.art.merged))]); g = nets.length > 1 ? nets.reduce((a, [, p]) => union(a, p), []) : nets[0][1];
      brut = g; if (o.fins !== false) { // traits plus minces que la buse : un peu épaissis, en clair comme en noir
        const mince = (p, r) => big(diff(p, offset(open(p, r), r * .5)), .3); const a = mince(g, .55); if (a.length) g = union(g, offset(a, .3));
        const n = diff(whole, g), b = mince(n, .45); if (b.length) g = diff(g, offset(b, .2)); }
      for (const [c, p] of nets) if (c) teintes.push([c, p]);
    } else {
    const T = textPolys(font, text, o.spacing / 100), _ = (miss = T.miss); let P0 = T.polys;
    if (!P0.length) return { miss, empty: true };
    let b = fbox(P0); const k = o.height / (b[3] - b[1]);
    P0 = P0.map(p => Object.assign(p.map(([x, y]) => [(x - b[0]) * k, (y - b[1]) * k]), { g: p.g }));
    if (o.bounce) { // lettres qui sautillent : une sur deux monte et penche
      const by = new Map(); for (const p of P0) { if (!by.has(p.g)) by.set(p.g, []); by.get(p.g).push(p); }
      const out = []; [...by.values()].forEach((ps, i) => { const e = fbox(ps), cx = (e[0] + e[2]) / 2, cy = (e[1] + e[3]) / 2, m = i % 2 ? 1 : -1, t = -m * o.bounce / 100 * .7, dy = m * o.bounce / 200 * o.height, c = Math.cos(t), z = Math.sin(t); for (const p of ps) out.push(p.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * z, cy + (x - cx) * z + (y - cy) * c + dy])); });
      P0 = out;
    } let x0 = 0, x1 = (b[2] - b[0]) * k;
    const sym = SYMBOLS[o.symbol], base0 = Math.max(0, -b[1] * k), sh = Math.min(o.height - base0, o.height) * .82, gap = o.height * .16 + (o.style === 'plein' ? 0 : 3);
    if (sym) {
      const q = sym(), w = fbox(q), sc = sh / (w[3] - w[1]), W = (w[2] - w[0]) * sc, put = dx => P0.push(...q.map(p => p.map(([x, y]) => [(x - w[0]) * sc + dx, (y - w[1]) * sc + base0 + o.height * .02])));
      if (o.symPos !== 'end') { put(-gap - W); x0 = -gap - W; } if (o.symPos !== 'start') { put(x1 + gap); x1 += gap + W; }
    }
    if (o.under) { const t = o.height * .1, y = base0 > o.height * .12 ? -t * 1.3 : base0 - t * 2.1, c = []; for (let i = 0; i <= 30; i++) { const u = i / 30; c.push([x0 + (x1 - x0) * u, y - t * .5 * Math.sin(u * Math.PI)]); } const u = c.map(([x, z], i) => [x, z + t * (.35 + .65 * Math.sin(i / 30 * Math.PI))]); P0.push([...c, ...u.reverse()]); }
    b = fbox(P0); P0 = P0.map(p => p.map(([x, y]) => [x - (b[0] + b[2]) / 2, y]));
    g = union(toC(warp(P0, o, o.height)));
    }
    if (o.bold) g = offset(g, o.bold);
    const plate = o.shape !== 'silhouette', solidShape = ps => outers(union(ps));
    // chaque forme est dessinée autour du texte, puis agrandie jusqu'à tout contenir
    const FORMS = {
      plaque: (w, h) => { const R = Math.min(12, h * .22, w / 2 - .1); return offset(toC([box(-w / 2 + R, -h / 2 + R, w / 2 - R, h / 2 - R)]), R); },
      pilule: (w, h) => { const R = h / 2 - .05; w = Math.max(w, h + .2); return offset(toC([box(-w / 2 + R, -h / 2 + R, w / 2 - R, h / 2 - R)]), R); },
      ovale: (w, h) => union(toC([ring(0, 0, 1, 180).map(([x, y]) => [x * w * .6, y * h * .6])]), toC([box(-w * .3, -h * .6, w * .3, -h * .3)])),
      nuage: (w, h) => { const c = [box(-w / 2, -h / 2, w / 2, h / 2), ring(-w / 2, 0, h / 2, 90), ring(w / 2, 0, h / 2, 90)], n = Math.max(3, Math.round(w / h * 1.3)); for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; c.push(ring(u * w * .4, h * .4, h * (i % 2 ? .3 : .38) * (1 - .15 * Math.abs(u)), 90)); } return union(toC(c)); },
      ruban: (w, h) => { const t = h * .42, d = h * .16, m = [[w / 2 - h * .12, -h / 2 - d], [w / 2 + t, -h / 2 - d], [w / 2 + t * .62, -d], [w / 2 + t, h / 2 - d], [w / 2 - h * .12, h / 2 - d]]; return union(toC([box(-w / 2, -h / 2, w / 2, h / 2), m, m.map(([x, y]) => [-x, y]).reverse()])); },
      hexagone: (w, h) => toC([[[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2 + h * .38, 0], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2 - h * .38, 0]]])
    };
    const box = (a, b, c, e) => [[a, b], [c, b], [c, e], [a, e]];
    const around = (ps, m) => {
      const q = bounds(ps), w = q[2] - q[0] + 2 * m, h = q[3] - q[1] + 2 * m, cx = (q[0] + q[2]) / 2, cy = (q[1] + q[3]) / 2, need = offset(ps, m - .3);
      const neuf = FORMES[o.shape];
      for (let t = 0; ; t++) { // on agrandit la forme jusqu'à ce que tout le texte tienne dedans
        const f = neuf ? toC(neuf(w * (1 + .03 * t) + t * h * .02, h * (1 + .03 * t)).map(ccw)) : FORMS[o.shape](w + t * h * .06, h + t * h * (o.shape === 'pilule' || o.shape === 'plaque' ? 0 : .02));
        let p = solidShape(open(solidShape(f), 2)); if (neuf) { const b = bounds(p); p = outers(diff(p, toC([bx(b[0] - 9, b[1] - 9, b[2] + 9, b[1] + 1.2)]))); } // le bas est aplani pour tenir debout
        p = p.map(p => p.map(v => ({ X: v.X + Math.round(cx * S), Y: v.Y + Math.round(cy * S) }))); if (t > (neuf ? 45 : 25) || !big(diff(need, p), .05).length) return p;
      }
    };
    let lit = g, field = null; const raw = whole ? union(brut) : null;
    if (o.style === 'contour') lit = diff(offset(g, o.glow), open(g, .4));
    else if (o.style === 'double') lit = union(g, diff(offset(g, 2 + o.glow * .7), offset(g, 2)));
    else if (o.style === 'neon') lit = diff(offset(g, .6), offset(g, -2.4));
    else if (o.style === 'negatif') { field = plate ? around(whole ? union(whole, g) : g, o.glow + 2) : outers(close(offset(whole ? union(whole, g) : g, o.glow + 1), 8)); lit = diff(field, open(g, .4)); }
    else if (o.style === 'rayures') { const q = bounds(g), h = q[3] - q[1], bars = []; for (let i = 0; i < 5; i++) { const y = q[1] + h * (.1 + i * .115), t = Math.max(1, h * (.034 - i * .004)); bars.push([[q[0] - 1, y - t / 2], [q[2] + 1, y - t / 2], [q[2] + 1, y + t / 2], [q[0] - 1, y + t / 2]]); } lit = diff(g, toC(bars)); }
    else if (o.style === 'ombre') { const d = o.height * .13, n = Math.ceil(d / .9), sw = []; for (let i = 0; i <= n; i++) for (const p of g) sw.push(p.map(v => ({ X: v.X + Math.round(d * i / n * S), Y: v.Y - Math.round(d * .8 * i / n * S) }))); lit = union(g, diff(close(union(sw), .5), offset(g, 1.6))); }
    else if (o.style === 'echo') lit = union(union(g, diff(offset(g, 4.4), offset(g, 2))), diff(offset(g, 8.8), offset(g, 6.4)));
    else if (LUMIERES[o.style]) lit = LUMIERES[o.style](g, o.height, bounds(g));
    else if (['points', 'mosaique', 'hachures', 'tranche', 'fissure'].includes(o.style)) {
      const [x0, y0, x1, y1] = bounds(g), w = x1 - x0, h = y1 - y0, u = o.height, c = [];
      if (o.style === 'points') { const p = Math.max(4, u * .07), R = p * .36; for (let j = 0, y = y0 + p / 2; y < y1; y += p * .866, j++) for (let x = x0 + (j % 2 ? p : p / 2); x < x1; x += p) c.push(ring(x, y, R, 24)); lit = big(bool('ctIntersection', offset(g, .3), toC(c)), R * R * 1.7); }
      else {
        const p = Math.max(5.5, u * .11);
        if (o.style === 'mosaique') { for (let x = x0 + p; x < x1; x += p) c.push(box(x - .6, y0 - 1, x + .6, y1 + 1)); for (let y = y0 + p; y < y1; y += p) c.push(box(x0 - 1, y - .6, x1 + 1, y + .6)); }
        if (o.style === 'hachures') for (let x = x0 - h; x < x1; x += p * .95) c.push([[x, y0 - 1], [x + 1.5, y0 - 1], [x + h + 3.5, y1 + 1], [x + h + 2, y1 + 1]]);
        if (o.style === 'tranche') { const y = y0 + h * .46, e = h * .1, t = Math.max(1.6, u * .035), up = toC([[[x0 - 9, y - e], [x1 + 9, y + e], [x1 + 9, y1 + 9], [x0 - 9, y1 + 9]]]), dx = Math.round(u * .05 * S); g = union(bool('ctIntersection', g, up).map(p => p.map(v => ({ X: v.X + dx, Y: v.Y }))), diff(g, up)); c.push([[x0 - 9, y - e - t / 2], [x1 + 9, y + e - t / 2], [x1 + 9, y + e + t / 2], [x0 - 9, y - e + t / 2]]); }
        if (o.style === 'fissure') { const n = Math.max(6, Math.round(w / u * 5)), a = []; for (let i = 0; i <= n; i++) a.push([x0 - 3 + (w + 6) * i / n, y0 + h * (.5 + (i % 2 ? .1 : -.1) + .07 * Math.sin(i * 2.4))]); c.push([...a.map(([x, y]) => [x, y - 1]), ...a.map(([x, y]) => [x, y + 1]).reverse()]); }
        lit = diff(g, toC(c));
      }
    }
    else if (o.style === 'coulures') { // des gouttes qui pendent sous les traits
      const [x0, , x1] = bounds(g), u = o.height, c = []; let i = 0;
      for (let x = x0 + u * .08; x < x1 - u * .05; x += u * .13, i++) { const f = Math.abs(Math.sin(i * 12.99 + 4) * 43758.5) % 1; if (f < .25) continue; let low = 1e9; for (const p of g) for (let a = 0, e = p.length - 1; a < p.length; e = a++) { const A = p[e], B = p[a], X = x * S + .5; if ((A.X > X) !== (B.X > X)) low = Math.min(low, (A.Y + (B.Y - A.Y) * (X - A.X) / (B.X - A.X)) / S); } if (low > 1e8) continue; const R = u * (.022 + .018 * f), l = u * (.08 + .26 * f); c.push(box(x - R, low - l, x + R, low + u * .05), ring(x, low - l, R * 1.35, 30)); }
      lit = close(union(g, toC(c)), .8);
    }
    lit = big(open(close(lit, .25), .35), 1.5);
    if (!lit.length) return { miss, empty: true };
    let lost = 0; if (raw && o.style === 'plein') { const A = raw.reduce((v, p) => v + area(p), 0); lost = A ? diff(raw, offset(lit, .15)).reduce((v, p) => v + area(p), 0) / A : 0;
      // hauteur à partir de laquelle presque rien ne se perd
      if (lost > .015) for (let k = 1.15; o.height * k <= 240; k *= 1.15) if (diff(raw, offset(open(raw, .3 / k), .15)).reduce((v, p) => v + area(p), 0) / A < .012) { conseil = Math.ceil(o.height * k / 5) * 5; break; } }
    if (lit.length > 420) lit = [...lit].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a))).slice(0, 420);
    let solid = outers(whole ? union(lit, whole) : lit), O = [], r = 6;
    if (o.frame && !plate) { const a = outers(close(offset(solid, 3), 8)); lit = union(lit, diff(offset(a, 2.4), a)); solid = outers(union(solid, lit)); }
    if (plate) {
      const extra = (o.frame ? 5 : 0) + (o.decor ? 9 : 0);
      O = field ? solidShape(offset(field, o.margin + (o.frame ? 5 : 0))) : around(solid, o.margin + extra);
      if (o.frame) { const a = offset(O, -o.wall - 1.5); lit = union(lit, diff(a, offset(a, -2.4))); }
      if (o.decor && !field) { // petits motifs semés dans la place libre
        const free = diff(offset(O, -o.wall - (o.frame ? 6.5 : 2.5)), offset(solid, 2.4)), q = bounds(O), put = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 900 && put.length < 60; i++) {
          const sz = o.decor === 'points' ? 2.4 + rnd() * 2.6 : (/^(flocon|papillon|feuille|smiley)$/.test(o.decor) ? 11 : /^(fleur|patte|trefle|soleil|note|fantome|nuage|sapin)$/.test(o.decor) ? 9 : 5.5) + rnd() * 5, x = q[0] + rnd() * (q[2] - q[0]), y = q[1] + rnd() * (q[3] - q[1]), a = (rnd() - .5) * .8; if (put.some(p => Math.hypot(p.x - x, p.y - y) < (p.sz + sz) / 2 + 1.6)) continue;
          if (rowHits(free, y).filter(h => h < x).length % 2 === 0) continue;
          const src = o.decor === 'points' ? [ring(.5, .5, .5)] : SYMBOLS[o.decor](), P = toC(src.map(p => p.map(([u, v]) => { u = (u - .5) * sz; v = (v - .5) * sz; return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; })));
          if (!big(diff(P, free), .02).length) put.push({ x, y, sz, P });
        }
        lit = union(lit, put.flatMap(p => p.P));
      }
      lit = big(open(close(lit, .2), .3), 1.5);
    }
    else do {
      O = outers(union(close(offset(solid, o.margin), r)));
      if (o.base) { const q = bounds(O), h = Math.max(o.wall * 2 + 6, Math.min((q[3] - q[1]) * .3, o.height * .4)); O = outers(open(close(union(O, toC([[[q[0] + 5, q[1]], [q[2] - 5, q[1]], [q[2] - 5, q[1] + h], [q[0] + 5, q[1] + h]]])), 5), 3.5)); }
      if (o.base && o.rise) { // un texte qui monte garde un appui plein sous toutes ses lettres
        const e = bounds(O), top = [], under = offset(solid, o.margin); for (let x = e[0] + 5; x <= e[2] - 5; x += 1) { let low = 1e9; for (const p of under) for (let a = 0, z = p.length - 1; a < p.length; z = a++) { const A = p[z], B = p[a], X = x * S + .5; if ((A.X > X) !== (B.X > X)) low = Math.min(low, (A.Y + (B.Y - A.Y) * (X - A.X) / (B.X - A.X)) / S); } if (low < 1e8) top.push([x, low + 3]); }
        if (top.length > 2) O = outers(open(close(union(O, toC([[[top[0][0], e[1]], [top[top.length - 1][0], e[1]], ...top.reverse()]])), 3), 3));
      }
      r += 6;
    } while (O.length > 1 && r < 90);
    O = outers(union(O));
    const C0 = outers(open(offset(O, -o.wall), .4)), R = outers(offset(O, -1.4)), P = outers(offset(R, -o.fit)), S1 = outers(offset(C0, -o.fit)), S2 = big(outers(open(offset(C0, -o.fit - 1.6), .5)), 20);
    const bO = bounds(O), cx = (bO[0] + bO[2]) / 2, width = bO[2] - bO[0], lim = o.bed - 6, n = Math.ceil((width + 2) / lim - 1e-6) + more;
    if (!S2.length) return { miss, empty: true };
    // coupes du corps
    const paths = []; let litCut = 0, prev = bO[0];
    for (let i = 1; i < n; i++) { const lo = Math.max(prev + 25, bO[2] - (n - i) * lim + 2), hi = Math.min(prev + lim - 2, bO[2] - 25), p = seam(O, lit, bO, lo, Math.max(hi, lo + 2)).map(([x, y]) => [x + nudge, y + nudge * .31]); paths.push(p); prev = Math.min(...p.map(q => q[0])); litCut += litLength(p, lit); }
    // trou du câble (le plus bas, près du centre) et aérations
    const holes = []; let cable = null;
    let dc = o.cable; while (dc > 4 && !offset(S2, -(dc / 2 + 1.5)).length) dc -= 1; // une petite enseigne reçoit un trou plus petit
    { // trou du câble : toujours au centre, le plus bas possible
      const z = offset(S2, -(dc / 2 + 1.5)); for (let e = 0; z.length && !cable && e < width; e++) for (const x of e ? [cx + e, cx - e] : [cx + .003]) { const l = colonne(z, x); if (l.length) { cable = [x, Math.min(...l) + .05, dc / 2]; break; } }
    }
    if (cable) holes.push(cable);
    // fixation de l'ESP32 : quatre trous, dans le socle (à travers la paroi du bas) ou dans le couvercle
    let vis = null, visNon = ''; const vL = +o.visL, vl = +o.visl, vr = +o.visd / 2, vR = vr * 2;
    if (o.vis === 'socle') {
      const y0 = bO[1], zMin = o.black + .8 + vR + .3, zMax = o.depth - 2.4 - vR - .4, hw = vL / 2 + vR + 1.5, ok = [];
      if (zMin + vl > zMax + 1e-6) visNon = 'profondeur';
      else {
        for (let x = bO[0] + 1; x < bO[2]; x += 1) { const a = colonne(O, x), c = colonne(C0, x).sort((p, q) => p - q); if (a.length && Math.min(...a) < y0 + .03 && c.length > 1 && c[0] < y0 + o.wall + .2 && c[1] > y0 + o.wall + 12 && paths.every(p => p.every(q => q[1] > y0 + 16 || Math.abs(q[0] - x) > 13))) ok.push(x); }
        let best = null, s = 1e9; for (let i = 0, j = 0; i < ok.length; i = j + 1) { j = i; while (j + 1 < ok.length && ok[j + 1] - ok[j] < 1.01) j++; const lo = ok[i] + hw, hi = ok[j] - hw; if (lo > hi) continue; const x = Math.min(hi, Math.max(lo, cx)); if (Math.abs(x - cx) < s) { s = Math.abs(x - cx); best = x; } }
        if (best === null) visNon = 'plat'; else { const m = (zMin + zMax) / 2; vis = { ou: 'socle', x: Math.round(best * 100) / 100, y: y0, z: [m - vl / 2, m + vl / 2] }; }
      }
    } else if (o.vis === 'couvercle') {
      const a = vL / 2 + Math.max(vr + 1.5, 3), b = vl / 2 + Math.max(vr + 1.5, 3), q = bounds(S2), zone = offset(S2, -.5); let s = 1e9;
      for (let y = q[1] + b; y <= q[3] - b; y += 2) for (let x = q[0] + a; x <= q[2] - a; x += 2) { const c = y - q[1] + .3 * Math.abs(x - cx); if (c >= s || (cable && Math.abs(cable[0] - x) < a + cable[2] && Math.abs(cable[1] - y) < b + cable[2])) continue; if (n > 1 && paths.some(p => p.some(r => Math.abs(r[0] - x) < a + 4))) continue; if (big(diff(toC([bx(x - a, y - b, x + a, y + b)]), zone), .02).length) continue; s = c; vis = { ou: 'couvercle', x, y }; }
      if (vis) { vis.trous = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => [vis.x + i * vL / 2, vis.y + j * vl / 2, vr]); holes.push(...vis.trous); } else visNon = 'place';
    }
    tape = null; // la suite dépend de l'essai en cours
    // couvercle vissé et porteur : carte, ruban et vis (prénoms)
    const grille = ps => { // rectangle libre ? réponse immédiate grâce à une somme cumulée
      const q = bounds(ps), X = Math.floor(q[0]) - 3, Y = Math.floor(q[1]) - 3, nx = Math.ceil(q[2]) + 4 - X, ny = Math.ceil(q[3]) + 4 - Y, s = new Int32Array((nx + 1) * (ny + 1));
      for (let j = 0; j < ny; j++) { const l = rowHits(ps, Y + j + .5).sort((a, b) => a - b); let c = 0, k = 0; for (let i = 0; i < nx; i++) { while (k < l.length && l[k] < X + i + .5) k++; c += k % 2 ? 0 : 1; s[(j + 1) * (nx + 1) + i + 1] = s[j * (nx + 1) + i + 1] + c; } }
      return (x0, y0, x1, y1) => { const a = Math.floor(x0) - X, b = Math.floor(y0) - Y, c = Math.ceil(x1) - X, e = Math.ceil(y1) - Y; if (a < 0 || b < 0 || c > nx || e > ny) return false; const w = nx + 1; return s[e * w + c] - s[b * w + c] - s[e * w + a] + s[b * w + a] === 0; };
    };
    const porte = [], bandes = [], T = 1000 / 60, DR = 5.4; // pièces de maintien sur le couvercle : [tracé, hauteur de départ, hauteur de fin]
    const CL = +o.carteL + .2, CW = +o.carteW / 2, CE = Math.round(+o.carteE * 10) / 10, CX = Math.floor((o.depth - 2.4 - o.black - .8 - 6) * 5) / 5, CP = Math.min(CX, Math.round(o.carteH * 5) / 5); // carte : longueur, demi-largeur, hauteur au-dessus du couvercle
    {
      const q = bounds(S2), haut = q[3] - q[1], voie = grille(offset(S2, -.8)), nb = +o.ruban || (haut > 78 ? 2 : 1), ys = [];
      // 1 ou 2 rubans d'un seul tenant : pour chaque hauteur, la plus longue ligne droite d'un bout à l'autre
      for (let y = q[1] + DR; y <= q[3] - DR; y++) { let a = null, m = null; for (let x = Math.floor(q[0]) - 1; x <= q[2] + 2; x++) { const v = voie(x - .5, y - DR, x + .5, y + DR); if (v && a === null) a = x - .5; if (!v && a !== null) { if (!m || x - .5 - a > m[1] - m[0]) m = [a, x - .5]; a = null; } } const n = m ? Math.floor((m[1] - m[0] - .4) / T) : 0; if (n > 1) ys.push({ m, y, n }); }
      const pose = (m, y, n) => ({ x0: (m[0] + m[1] - n * T) / 2, x1: (m[0] + m[1] + n * T) / 2, y, n }), libre = l => !cable || Math.abs(cable[1] - l.y) > DR + cable[2] + .8 || cable[0] + cable[2] < l.x0 - 1 || cable[0] - cable[2] > l.x1 + 1;
      const nm = Math.max(0, ...ys.map(b => b.n)), lb = bounds(lit), my = (lb[1] + lb[3]) / 2, seul = []; let choix = [];
      // deux bandeaux : même longueur, alignés, de part et d'autre du milieu
      if (nb === 2) { const e = Math.max(16, haut * .26); for (const u of ys) for (const v of ys) if (v.y - u.y >= 15) { const m = [Math.max(u.m[0], v.m[0]), Math.min(u.m[1], v.m[1])], n = Math.floor((m[1] - m[0] - .4) / T); if (n < 2) continue; const l = [pose(m, u.y, n), pose(m, v.y, n)]; if (l.every(libre)) choix.push({ l, c: Math.max(0, .93 - n / nm) * 1500 + (nm - n) * 2 + Math.abs((u.y + v.y) / 2 - my) * 3 + Math.abs(v.y - u.y - e) * .9 }); } if (choix.reduce((m, k) => k.c < m.c ? k : m, { c: 1e9, l: [{ n: 0 }] }).l[0].n < nm * (+o.ruban ? .75 : .8)) choix = []; }
      // un seul : d'un bout à l'autre, sur la ligne la plus proche du milieu
      for (const u of ys) { const l = pose(u.m, u.y, u.n); if (libre(l)) seul.push({ l: [l], c: Math.max(0, .93 - u.n / nm) * 1200 + Math.abs(u.y - my) * 3 + (nm - u.n) * 2 }); }
      if (!seul.length) seul.push({ l: [], c: 0 }); if (!choix.length) choix = seul; for (const l of [choix, seul]) l.sort((a, b) => a.c - b.c);
      const rc = dc / 2, places = [];
      if (o.vis === 'support' && CP >= 4) {
        const U0 = -2.8, U1 = CL + 3.6, V0 = CW + 2.3, ok = grille(offset(S2, -.6)), clair = grille(offset(S2, -.2)), sombre = (x, y) => rowHits(lit, y).filter(h => h < x).length % 2 === 0;
        const boite = (x, y, [c, e], a, b, v) => { const p = x + a * c, r = x + b * c, g = y + a * e, t = y + b * e; return [Math.min(p, r) - v * Math.abs(e), Math.min(g, t) - v * Math.abs(c), Math.max(p, r) + v * Math.abs(e), Math.max(g, t) + v * Math.abs(c)]; };
        // au plus près du trou du câble, prise vers lui ; fiche droite, puis coudée
        for (const d of [[0, -1], [1, 0], [-1, 0], [0, 1]]) for (let x = q[0]; x <= q[2]; x += 1.5) for (let y = q[1]; y <= q[3]; y += 1) {
          const b = boite(x, y, d, U0, U1, V0); if (!ok(...b) || n > 1 && paths.some(p => p.some(r => r[0] > b[0] - 4 && r[0] < b[2] + 4))) continue;
          for (const lp of [25, 14, 0]) { const f = boite(x, y, d, U1, U1 + lp, 6.5); if (lp && !clair(...f)) continue;
            const [hx, hy] = cable || [cx, q[1]], f1 = (hx - x) * d[0] + (hy - y) * d[1] - U1, usb = Math.hypot(hx - x - d[0] * U1, hy - y - d[1] * U1), bout = Math.hypot(hx - x - d[0] * (U1 + lp), hy - y - d[1] * (U1 + lp));
            if (cable && hx > b[0] - rc - 1.2 && hx < b[2] + rc + 1.2 && hy > b[1] - rc - 1.2 && hy < b[3] + rc + 1.2) continue;
            places.push({ x, y, d, b, f: lp ? f : b, fiche: lp, c: usb * .6 + bout * .6 + Math.max(0, lp - f1 - (lp === 25 ? 0 : 8)) * 1.5 + (d[1] === -1 ? 0 : d[1] ? 30 : 8) + (lp === 25 ? 0 : lp ? 12 : 110) }); }
        }
        places.sort((a, b) => a.c - b.c); let s = 1e9, mieux = null;
        const sur = (b, l, m) => l.x1 > b[0] - m && l.x0 < b[2] + m && l.y + DR > b[1] - m && l.y - DR < b[3] + m;
        const fin = +o.ruban ? choix : seul, tours = [[choix, 15], ...(fin === choix ? [] : [[fin, 15]]), [fin, 40], [fin, 90], [fin, 1e9]].flatMap(([l, t]) => [[l, 0, t], [l, 25, t]]);
        for (const [lot, sous, tol] of tours) { if (mieux && (mieux.lot !== lot || mieux.tol !== tol)) break; // la longueur du ruban passe d'abord ; s'il le faut, il passe sous la carte
          for (const k of lot) { if (k.c + sous >= s || k.c > lot[0].c + tol) break; for (const p of places) { if (k.c + p.c + sous >= s) break; if (!p.fiche && tol < 1e9) continue; const dessus = k.l.filter(l => sur(p.b, l, .3)); if (dessus.length && !(sous && CX >= 6 && p.d[1] && dessus.every(l => { const u = (l.y - p.y) * p.d[1]; return u - DR > 1.9 && u + DR < CL - 2.4; }))) continue; let c = k.c + p.c + sous; if (dessus.length) p.sous = true; for (const u of [.15, .5, .85]) for (const v of [-.7, .7]) { const l = U0 + (U1 - U0) * u; if (!sombre(p.x + l * p.d[0] - v * V0 * p.d[1], p.y + l * p.d[1] + v * V0 * p.d[0])) c += .8; } if (c < s) { s = c; mieux = { k, p, lot, tol, sous: !!dessus.length }; } } } }
        if (mieux) { const { k, p } = mieux; bandes.push(...k.l); vis = { ou: 'support', ...p, sous: mieux.sous, H: mieux.sous ? Math.max(CP, 6) : CP }; }
      }
      if (o.vis === 'support' && !vis) visNon = CP < 4 ? 'profondeur' : 'place';
      if (!bandes.length) bandes.push(...choix[0].l);
      bandes.sort((a, b) => a.y - b.y);
    }
    if (vis?.ou === 'support') { // berceau : murs, appuis et griffes aux deux bouts, côtés ouverts pour les fils et pour l'air
      let k = 0; const loc = (u, v) => [vis.x + u * vis.d[0] - v * vis.d[1] + nudge * .13 + .0071, vis.y + u * vis.d[1] + v * vis.d[0] + nudge * .07 + .0053], cadre = (u0, u1, v0, v1, h0, h1) => { const e = .0023 * ++k; porte.push([polyline([[u0 + e, v0 + e], [u1 - e, v0 + e], [u1 - e, v1 - e], [u0 + e, v1 - e]].map(p => loc(...p))), h0, h1]); };
      const Vw = CW + 1.95, ve = CW + .35, pa = Math.max(6.7, CW - 5);
      const hb = vis.H, hh = hb + CE; // dessous et dessus de la carte
      cadre(-2.5, 0, -Vw, Vw, 0, hh + 2.3); cadre(-1, 1.6, .5 - Vw, Vw - .5, 0, hb); cadre(CL - 2.1, CL - .1, -3, 3, 0, hb); if (CL > 36 && !vis.sous) cadre(CL / 2 - 1.5, CL / 2 + 1.5, -3, 3, 0, hb);
      for (const j of [-1, 1]) {
        const w = (a, b) => j > 0 ? [a, b] : [-b, -a];
        cadre(-1.2, 1.7, ...w(ve, Vw - .05), 0, hh); cadre(CL - .8, CL + 2.5, ...w(ve, Vw - .1), 0, hh); // côtés
        [.5, 1, 1.5, 2].forEach((u, k) => cadre(-1, u, ...w(CW - 3, Vw - .4), hh + .2 + k * .5, k < 3 ? hh + .7 + k * .5 : hh + 2.3)); // griffes fixes du côté de l'antenne
        cadre(CL, CL + .9, ...w(pa, ve - .4), 0, hh + 1.6); // clip souple : une lame de 0,9 mm qui plie vers la prise
        [[.6, .1, .6], [.4, .6, 1.1], [.2, 1.1, 1.6]].forEach(([u, a, b]) => cadre(CL - u, CL + .5, ...w(pa + .1, ve - .5), hh + a, hh + b)); // son crochet, en pente au-dessus
        cadre(CL + 1.7, CL + 3.4, ...w(pa, Vw), 0, hh + .6); // butée : le clip ne casse pas et la carte ne part pas quand on tire sur le câble
      }
      vis.air = []; if (o.vents) for (let u = 5; u <= CL - 5; u += 6) for (const v of [5 - CW, CW - 5]) { const [x, y] = loc(u, v); if (!bandes.some(l => x > l.x0 - 2 && x < l.x1 + 2 && Math.abs(l.y - y) < DR + 2)) vis.air.push([x, y, 1.6]); }
    }
    // bouton poussoir dans le couvercle : trou pour la tige, creux si elle est courte, deux murs autour du corps
    let btn = null, btnNon = ''; const bT = 2.4, bc = +o.btnC, bh = +o.btnH, tige = +o.btnT - bh, bp = Math.round(Math.min(bT, Math.max(.8, Math.floor((tige - 1) * 5 + 1e-6) / 5)) * 10) / 10, bm = Math.max(1.5, bh - (bT - bp)), bA = bc / 2 + 1.8, bB = bc / 2 + .4, btnBesoin = Math.ceil(o.black + .8 + 4 + bm + bT);
    if (o.btn) {
      if (tige - bp < .3) btnNon = 'tige'; else if (btnBesoin > o.depth + 1e-6) btnNon = 'profondeur';
      else {
        const q = bounds(S2), zone = offset(S2, -.5), but = o.btnPos === 'g' ? q[0] : o.btnPos === 'd' ? q[2] : cx, pd = o.btnPos === 'm' ? .3 : 1; let s = 1e9;
        const loin = (x, y, X, Y, a, b) => Math.abs(x - X) > a + bA + 1.5 || Math.abs(y - Y) > b + bB + 1.5;
        for (let y = q[1] + bB; y <= q[3] - bB; y += 1.5) for (let x = q[0] + bA; x <= q[2] - bA; x += 1.5) {
          const c = y - q[1] + pd * Math.abs(x - but); if (c >= s || (cable && !loin(x, y, cable[0], cable[1], cable[2], cable[2]))) continue;
          if (vis && !(vis.ou === 'support' ? x + bA + 1.5 < Math.min(vis.b[0], vis.f[0]) || x - bA - 1.5 > Math.max(vis.b[2], vis.f[2]) || y + bB + 1.5 < Math.min(vis.b[1], vis.f[1]) || y - bB - 1.5 > Math.max(vis.b[3], vis.f[3]) : vis.ou === 'socle' ? loin(x, y, vis.x, vis.y, vL / 2 + vR + 2, o.wall + 16) : loin(x, y, vis.x, vis.y, vL / 2 + 3, vl / 2 + 3))) continue;
          if (bandes.some(l => x + bA > l.x0 - 1 && x - bA < l.x1 + 1 && Math.abs(l.y - y) < bB + DR + .6)) continue;
          if (n > 1 && paths.some(p => p.some(r => Math.abs(r[0] - x) < bA + 4))) continue;
          if (big(diff(toC([bx(x - bA, y - bB, x + bA, y + bB)]), zone), .02).length) continue; s = c; btn = { x, y, t: [x, y, +o.btnD / 2 + .25] };
        }
        if (btn) holes.push(btn.t); else btnNon = 'place';
      }
    }
    if (o.vents) for (const p of offset(S2, -4)) { let d = 0; const m = p.length; for (let i = 0; i < m; i++) { const a = p[i], e = p[(i + 1) % m], l = Math.hypot(e.X - a.X, e.Y - a.Y) / S; while (d <= l && l > 0) { const x = (a.X + (e.X - a.X) * d / l) / S, y = (a.Y + (e.Y - a.Y) * d / l) / S; if ((!btn || Math.abs(btn.x - x) > bA + 2.6 || Math.abs(btn.y - y) > bB + 2.6) && holes.every(h => Math.hypot(h[0] - x, h[1] - y) > h[2] + 4.6)) holes.push([x, y, 1.6]); d += 14; } d -= l; } }
    // chaque tache allumée est d'une seule bobine : 0 blanc, 1 et 2 en couleur
    const taches = teintes.length ? outers(lit).map(p => { const A = Math.abs(area(p)); let b = .2, k = 0; for (const [c, q] of teintes) { const v = bool('ctIntersection', [p], q).reduce((s, r) => s + area(r), 0) / A; if (v > b) { b = v; k = c; } } return { p, A, k }; }).sort((a, b) => a.A - b.A) : [];
    const de = p => { if (!taches.length) return 0; const v = p[0], t = taches.find(t => t.p === p || (area(p) < 0 && Math.abs(area(p)) < t.A && ClipperLib.Clipper.PointInPolygon(v, t.p) !== 0)); return t ? t.k : 0; }, noms = [...new Set(taches.map(t => t.k))].filter(Boolean).sort();
    const G = (g, ps) => loops(ps).map(L => ({ g, L })), cO = G('O', O), cL = lit.flatMap(p => loops([p]).map(L => ({ g: 'L' + (de(p) || ''), L }))), cC = G('C', C0), cR = G('R', R), cP = G('P', P), cA = G('A', S1), cB = G('B', S2);
    // coupes du couvercle, décalées de celles du corps, sans toucher un trou ni longer un bord
    const lidX = paths.map(p => {
      const xs = p.map(q => q[0]), m = (Math.min(...xs) + Math.max(...xs)) / 2; let best = null, bs = 1e9;
      const pts = [...cP, ...cA, ...cB].flatMap(c => c.L.pts.map((a, i, q) => [a, q[(i + 1) % q.length]]));
      const lo = bO[2] - lim * (n - 1), hi = bO[0] + lim * (n - 1);
      for (let d = 14; d < 90; d += 1) for (const s of [1, -1]) { const x = m + s * d; if (n === 2 && (x < lo || x > hi)) continue; if (d >= bs || (vis && (vis.b ? x > vis.b[0] - 2 && x < vis.b[2] + 2 : Math.abs(vis.x - x) < vL / 2 + vR + 3)) || (btn && Math.abs(btn.x - x) < bA + 2) || (cable && Math.abs(cable[0] - x) < cable[2] + 2)) continue; if (pts.some(([a, e]) => Math.min(a[0], e[0]) - .4 < x && Math.max(a[0], e[0]) + .4 > x && Math.abs(e[0] - a[0]) < .3 * Math.hypot(e[0] - a[0], e[1] - a[1]))) continue; bs = d; best = x; }
      return best ?? (cable && Math.abs(cable[0] - m) < cable[2] + 3 ? cable[0] + cable[2] + 3 : m) + nudge;
    });
    if (btn && lidX.some(x => Math.abs(btn.x - x) < bA + 1)) { holes.splice(holes.indexOf(btn.t), 1); btn = null; btnNon = 'place'; }
    // rayon à peine retouché pour qu'un cercle ne frôle ni un sommet ni un bord (sinon : éclats de quelques centièmes)
    const net = (x, y, r0, cv) => {
      const seg = cv.flatMap(c => c.L.segs).filter(s => s.c ? Math.abs(Math.hypot(s.c[0] - x, s.c[1] - y)) < s.r + r0 + 1 : dseg2([x, y], s.a, s.b) < r0 + 1), rase = r => seg.some(s => { if (Math.abs(Math.hypot(s.a[0] - x, s.a[1] - y) - r) < .09) return true; if (s.c) { const D = Math.hypot(s.c[0] - x, s.c[1] - y); return Math.abs(D - s.r - r) < .05 || Math.abs(Math.abs(s.r - r) - D) < .05; } const l = dseg2([x, y], s.a, s.b); return Math.abs(l - r) < .05 && l < Math.min(Math.hypot(s.a[0] - x, s.a[1] - y), Math.hypot(s.b[0] - x, s.b[1] - y)) - 1e-6; });
      for (let k = 0; k < 14; k++) for (const e of k ? [k * .045, -k * .045] : [0]) if (!rase(r0 + e)) return r0 + e; return r0;
    };
    const dseg2 = (p, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(p[0] - a[0] - t * u, p[1] - a[1] - t * v); };
    // vis du couvercle : plots accrochés à la paroi du corps, répartis sur tout le tour
    const rb = 3.8, fixes = []; let fixeNon = '';
    const gene = (x, y, m) => bandes.some(l => x > l.x0 - m && x < l.x1 + m && Math.abs(l.y - y) < DR - .2 + m) || (vis?.b && [vis.b, vis.f].some(b => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m)) || (btn && Math.abs(btn.x - x) < bA + m && Math.abs(btn.y - y) < bB + m) || (cable && Math.hypot(cable[0] - x, cable[1] - y) < cable[2] + m);
    if (o.fixe) {
      const tete = offset(P, -3.35), murs = C0.flatMap(p => p.map((a, i) => [a, p[(i + 1) % p.length]])), cand = [];
      for (const p of offset(C0, -2.4)) { let r = 0; for (let i = 0; i < p.length; i++) { const a = p[i], e = p[(i + 1) % p.length], l = Math.hypot(e.X - a.X, e.Y - a.Y) / S; for (; r <= l; r += 1.5) { const x = (a.X + (e.X - a.X) * r / l) / S, y = (a.Y + (e.Y - a.Y) * r / l) / S; if (!l || gene(x, y, rb + 1) || paths.some(p => p.some(q => Math.hypot(q[0] - x, q[1] - y) < 12)) || lidX.some(v => Math.abs(v - x) < 6) || rowHits(tete, y).filter(h => h < x).length % 2 === 0) continue; if (vis?.ou === 'socle' && Math.abs(x - vis.x) < vL / 2 + vR + rb + 2 && y < vis.y + o.wall + 16) continue; cand.push([x, y, rowHits(lit, y).filter(h => h < x).length % 2 ? 14 : 0]); } r -= l; } }
      for (let i = 0; i < n; i++) {
        const a = i ? lidX[i - 1] : -1e9, b = i < n - 1 ? lidX[i] : 1e9, l = cand.filter(c => c[0] > a && c[0] < b), k = Math.min(6, Math.max(l.length > 60 ? 4 : 2, Math.round(l.length * 1.5 / 110))), pris = []; if (!l.length) continue;
        pris.push(l.reduce((m, c) => c[0] + c[2] < m[0] + m[2] ? c : m)); while (pris.length < k) { let m = null, s = 13; for (const c of l) { const v = Math.min(...pris.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))) - c[2]; if (v > s) { s = v; m = c; } } if (!m) break; pris.push(m); }
        for (const [x, y] of pris) { let d = 1e9, nx = 0, ny = 1; for (const [p, q] of murs) { const X = x * S, Y = y * S, u = q.X - p.X, v = q.Y - p.Y, t = Math.max(0, Math.min(1, ((X - p.X) * u + (Y - p.Y) * v) / (u * u + v * v || 1))), e = Math.hypot(X - p.X - t * u, Y - p.Y - t * v) / S; if (e < d && e > .01) { d = e; nx = (x - (p.X + t * u) / S) / e; ny = (y - (p.Y + t * v) / S) / e; } } const j = paths.filter(p => { const h = p.reduce((m, q) => Math.abs(q[1] - y) < Math.abs(m[1] - y) ? q : m); return h[0] < x; }).length; fixes.push({ x: x + .0043, y: y + .0037, nx, ny, d, i, j }); }
      }
      if (fixes.length < 2) { fixes.length = 0; fixeNon = 'place'; }
    }
    for (const b of bandes) b.i = lidX.filter(x => x < (b.x0 + b.x1) / 2).length;
    if (vis?.b || fixes.length || bandes.length) for (let k = holes.length - 1; k >= 0; k--) { const [x, y, r] = holes[k]; if (r === 1.6 && ((vis?.b && x > vis.b[0] - 2.2 && x < vis.b[2] + 2.2 && y > vis.b[1] - 2.2 && y < vis.b[3] + 2.2) || fixes.some(f => Math.hypot(f.x - x, f.y - y) < rb + 2.6) || bandes.some(b => x > b.x0 - 2 && x < b.x1 + 2 && Math.abs(b.y - y) < 8.4))) holes.splice(k, 1); }
    if (vis?.air) holes.push(...vis.air);
    for (const f of fixes) holes.push(f.t = [f.x, f.y, 1.7]);
    const cH = holes.filter((h, i) => (cable && !i) || vis?.trous?.includes(h) || h === btn?.t || fixes.some(f => f.t === h) || lidX.every(x => Math.abs(h[0] - x) > h[2] + 1)).map(h => ({ g: 'H', L: circle(...h) }));
    tape = null;
    const H = o.depth, a = o.black, w = o.black + .8, tl = 2.4, hs = 6, zT = H - tl - hs - .5, rd = v => Math.round(v * 1e4) / 1e4;
    const D = { miss, lost, width, height: bO[3] - bO[1], depth: H, bounds: bO, cable: !!cable, trouCable: cable ? cable[2] * 2 : 0, vis: vis ? vis.ou : '', visNon, btn: !!btn, btnNon, btnBesoin, btnSort: Math.round((tige - bp) * 10) / 10, btnXY: btn && [btn.x, btn.y, lidX.filter(x => x < btn.x).length], visBesoin: Math.ceil(o.black + .8 + 2 * vR + .7 + vl + 2.4), pieces: O.length, n, fixes: fixes.length, fixeNon, bandes, carte: vis?.ou === 'support' ? { x: vis.x, y: vis.y, d: vis.d, L: +o.carteL, W: +o.carteW, H: vis.H, E: CE, sous: vis.sous, i: lidX.filter(x => x < vis.x).length, fiche: vis.fiche } : null, litCut, keys: 0, ok: true, parts: [], area: S2.reduce((s, p) => s + area(p), 0) };
    const steps = Math.round(w / .2), sh2 = rd((steps - 1) * .2);
    const cuts = (s, tag, i, dx) => ({ g: tag, L: leftOf(paths[i], dx + s), cut: true });
    const keyAt = [];
    paths.forEach((p, i) => { // points où la coupe traverse la paroi, en bas et en haut
      const hit = []; for (let j = 0; j + 1 < p.length; j++) { const s = { a: [p[j][0] + sh2, p[j][1]], b: [p[j + 1][0] + sh2, p[j + 1][1]] }; for (const c of cC) for (const t of c.L.segs) hit.push(...cross(s, t)); }
      hit.sort((u, v) => u[1] - v[1]); if (hit.length < 2) return; const lo = hit[0], hi = hit[hit.length - 1], room = hi[1] - lo[1];
      if (room > 12) keyAt.push({ i, x: lo[0], y: lo[1], d: 1 }); if (room > 22) keyAt.push({ i, x: hi[0], y: hi[1], d: -1 });
    });
    const sd = Math.min(10, Math.max(3, zT - w - 3)), zS = rd(zT - sd), zC = zS - 9, useKeys = zS > w + .5; if (!useKeys) keyAt.length = 0;
    D.keys = keyAt.length;
    const bow = (q, e) => { const y = q.y + q.d * 4, pts = [[-7, -2.6], [0, -1.2], [7, -2.6], [7, 2.6], [0, 1.2], [-7, 2.6]].map(([u, v]) => [q.x + u, y + v]); return e ? loops(offset(toC([pts]), -e))[0] : polyline(pts); };
    const rect = (q, m) => { const hw = 1 + m, dp = .5 + m * .9375, bk = 1.5 + m * .06, y0 = q.d > 0 ? q.y - bk : q.y - dp, y1 = q.d > 0 ? q.y + dp : q.y + bk; return polyline([[q.x - hw, y0], [q.x + hw, y0], [q.x + hw, y1], [q.x - hw, y1]]); };
    // un trou couché est fait de fines tranches : c'est déjà ce que l'imprimante dépose
    const vc = [], vz = [], coupes = []; // courbes, hauteurs de coupe, [z0, z1, étiquettes]
    if (vis?.ou === 'socle') {
      let d = 0; const fait = (tag, r, pas) => { const m = Math.max(4, Math.ceil(r / pas)), ep = r / m; for (let k = 0; k < m; k++) { const l = Math.sqrt(r * r - ((k + .5) * ep) ** 2); d += .011; [-1, 1].forEach((s, c) => { const x = vis.x + s * vL / 2; vc.push({ g: `${tag}${c}_${k}`, L: polyline([[x - l, vis.y - 2 - d], [x + l, vis.y - 2 - d], [x + l, vis.y + o.wall + 1 + d], [x - l, vis.y + o.wall + 1 + d]]), cut: true }); }); for (const z of vis.z) for (const s of [-1, 1]) { const a = rd(z + s * k * ep), b = rd(z + s * (k + 1) * ep); vz.push(a, b); coupes.push([Math.min(a, b), Math.max(a, b), [`${tag}0_${k}`, `${tag}1_${k}`]]); } } };
      fait('v', vr, .3); fait('e', vR, .5); // passage, puis place pour la tête, limitée par la ligne Y
      const g = vL / 2 + vR + 2; vc.push({ g: 'Y', L: polyline([[vis.x - g, vis.y - 5], [vis.x + g, vis.y - 5], [vis.x + g, vis.y + Math.min(1.8, o.wall - 1.2)], [vis.x - g, vis.y + Math.min(1.8, o.wall - 1.2)]]), cut: true });
    }
    const basX = paths.map(p => p.reduce((a, q) => q[1] < a[1] ? q : a)[0]);
    const perce = (z0, z1) => { const m = (z0 + z1) / 2, t = coupes.filter(c => c[0] < m && c[1] > m).flatMap(c => c[2]); return t.length ? q => t.some(x => q(x) && (x[0] === 'v' || q('Y'))) : null; };
    const make = (cv, ly) => { const p = { curves: cv, layers: ly }; p.B = build(p); if (!p.B.ok) D.ok = false; if (p.B.tiny) D.tiny = true; return p; };
    for (let i = 0; i < n; i++) {
      const L = i > 0, Rr = i < n - 1, cut = L || Rr, kv = [], bl = [], wl = [], tests = {};
      // dedans(k) : la partie i à la tranche k ; la coupe est en biais sur la façade pour ne pas laisser passer la lumière
      const slice = tag => q => (!Rr || q('r' + tag)) && (!L || !q('l' + tag));
      const add = (tag, dx, gap) => { if (Rr) kv.push(cuts(0, 'r' + tag, i, dx - gap)); if (L) kv.push(cuts(0, 'l' + tag, i - 1, dx + gap)); };
      if (cut) { for (let k = 0; k < steps; k++) add(k, k * .2, 0); add('z', sh2, .1); }
      const white = [...cL, ...cC], black = [...cO, ...cL, ...cC, ...cR];
      const front = cut ? Array.from({ length: steps }, (_, k) => [rd(k * .2), rd((k + 1) * .2), slice(k)]) : [[0, a, () => true], [a, w, () => true]];
      for (const [z0, z1, f] of front) { const top = z0 > a - .01; bl.push({ z0, z1, f: top ? q => f(q) && q('O') && !q('C') : q => f(q) && q('O') && !q('L') && !q('L1') && !q('L2') }); wl.push({ z0, z1, f: top ? q => f(q) && q('C') : q => f(q) && q('L') }); }
      const fz = cut ? slice('z') : () => true, mine = keyAt.filter(q => q.i === i || q.i === i - 1), ext = [];
      mine.forEach((q, j) => { for (let m = 0; m <= 8; m++) ext.push({ g: `b${j}_${m}`, L: rect(q, m), cut: true }); ext.push({ g: 'K', L: bow(q, 0), cut: true }); });
      const zs = [w]; if (mine.length) { for (let m = 0; m <= 8; m++) if (zC + m > w + .01) zs.push(rd(zC + m)); zs.push(zS, zT); } zs.push(rd(H - tl));
      const ici = vis?.ou === 'socle' && basX.filter(x => x < vis.x).length === i; if (ici) { for (const z of vz) if (zs.every(y => Math.abs(y - z) > .02)) zs.push(z); zs.sort((p, q) => p - q); }
      const cone0 = [...cO, ...cC, ...cR, ...cL], fi = fixes.filter(f => f.j === i), cone = [], NC = 16, zh = rd(H - tl - 12), zp = rd(H - tl - 11); // plot de vis : un cône à 45° part de la paroi, sans support
      if (fi.length) { for (let k = 0; k <= NC; k++) { const z = rd(zh - (NC - k) * .4); if (z > w + .05 && zs.every(y => Math.abs(y - z) > .02)) zs.push(z); } if (zp > w + .05 && zs.every(y => Math.abs(y - zp) > .02)) zs.push(zp); zs.sort((p, q) => p - q);
        for (const f of fi) { for (let k = 0; k <= NC; k++) { const t = k / NC, e = (f.d + .05) * (t - 1), u = f.x + f.nx * e + k * .0007, v = f.y + f.ny * e - k * .0004; cone.push({ g: `c${k}`, L: circle(u, v, net(u, v, .3013 + (rb - .3) * t, cone0)), cut: true }); } cone.push({ g: 'p', L: circle(f.x, f.y, 1.25), cut: true }); } }
      for (let j = 0; j + 1 < zs.length; j++) { const z0 = zs[j], z1 = zs[j + 1], m = mine.length && z0 < zT - .01 && z0 >= zC - .01 ? Math.min(8, Math.floor(z0 - zC + .01)) : mine.length && z0 < zT - .01 && z0 > zC - 1 && zC + 0 > w ? -1 : mine.length && z0 < zC ? -1 : -1, slot = mine.length && z0 >= zS - .01 && z1 <= zT + .01, trou = ici ? perce(z0, z1) : null, ck = fi.length && z0 > zh - NC * .4 - .01 ? `c${z0 > zh - .01 ? NC : Math.min(NC, Math.round((z0 - zh) / .4 - .3) + NC)}` : '', av = fi.length && z0 > zp - .01; bl.push({ z0, z1, f: q => fz(q) && q('O') && !(av && q('p')) && !(trou && trou(q)) && (!q('C') || (ck && q(ck)) || (m >= 0 && mine.some((_, j) => q(`b${j}_${m}`)))) && !(slot && q('K')) }); }
      bl.push({ z0: rd(H - tl), z1: H, f: q => fz(q) && q('O') && !q('R') });
      const no = n > 1 ? ` ${i + 1}` : '';
      D.parts.push({ kind: 'black', i, name: `Corps${no} noir`, ...make([...black, ...kv, ...ext, ...(ici ? vc : []), ...cone], bl) }, { kind: 'white', i, name: `Corps${no} facade`, ...make([...white, ...kv.filter(c => c.g[1] !== 'z')], wl) });
      for (const k of noms) { const t = { kind: 'teinte', c: k, i, name: `Corps${no} couleur ${k}`, ...make([...cL, ...kv.filter(c => c.g[1] !== 'z')], front.filter(([z0]) => z0 <= a - .01).map(([z0, z1, f]) => ({ z0, z1, f: q => f(q) && q('L' + k) }))) }; if (t.B.vol > .5) D.parts.push(t); }
      const lv = [], strip = x => polyline([[x, bO[1] - 40], [x, bO[3] + 40], [-3000, bO[3] + 40], [-3000, bO[1] - 40]]);
      if (Rr) lv.push({ g: 'r', L: strip(lidX[i] - .05), cut: true }); if (L) lv.push({ g: 'l', L: strip(lidX[i - 1] + .05), cut: true });
      const enc = vis?.ou === 'socle' && lidX.filter(x => x < vis.x).length === i && vis.z[1] + vR + 1 > H - tl - hs ? [-1, 1].map(s => { const x = vis.x + s * vL / 2, l = vR + 1.2; return { g: 'N', L: polyline([[x - l, vis.y - 2], [x + l, vis.y - 2], [x + l, vis.y + o.wall + 6], [x - l, vis.y + o.wall + 6]]), cut: true }; }) : [];
      const fl = q => (!Rr || q('r')) && (!L || !q('l'));
      const ab = btn && lidX.filter(x => x < btn.x).length === i, re = (x0, y0, x1, y1, g) => ({ g, L: polyline([[btn.x + x0, btn.y + y0], [btn.x + x1, btn.y + y0], [btn.x + x1, btn.y + y1], [btn.x + x0, btn.y + y1]]), cut: true });
      const cM = ab ? [re(-bA, -bc / 2, -bc / 2 - .2, bc / 2, 'M'), re(bc / 2 + .2, -bc / 2, bA, bc / 2, 'M'), ...(bp < bT ? [re(-bc / 2 - .15, -bc / 2 - .15, bc / 2 + .15, bc / 2 + .15, 'U')] : [])] : [];
      // couches du couvercle, du dedans vers le dehors
      const fl2 = fixes.filter(f => f.i === i), moi = vis?.ou === 'support' && lidX.filter(x => x < vis.x).length === i, lp = [], cF = [];
      if (moi) porte.forEach(([L, h0, h1], k) => { cF.push({ g: `s${k}`, L, cut: true }); lp.push([`s${k}`, rd(H - tl - h1), rd(H - tl - h0)]); }); 
      for (const f of fl2) { cF.push({ g: 'n', L: circle(f.x, f.y, net(f.x, f.y, rb + .5, [...cP, ...cA, ...cB])), cut: true }); for (let k = 0; k < 7; k++) cF.push({ g: `f${k}`, L: circle(f.x, f.y, 1.85 + k * .22), cut: true }); }
      const zt = rd(H - tl), zm = rd(H - tl - bm), zr = rd(H - tl - hs), zl = [...new Set([...(lp.length ? [Math.min(zr, ...lp.map(l => l[1]))] : []), zr])].concat(zt, H), lay = [], met = z => { if (z > zl[0] - .001 && z < H && zl.every(y => Math.abs(y - z) > .02)) zl.push(z); };
      if (ab) { met(zm); if (bp < bT) met(rd(H - bp)); } for (const [, z0, z1] of lp) { met(z0); met(z1); } if (fl2.length) for (let k = 0; k < 7; k++) met(rd(H - 1.4 + k * .2)); zl.sort((a, b) => a - b);
      for (let j = 0; j + 1 < zl.length; j++) {
        const z0 = zl[j], z1 = zl[j + 1], m = (z0 + z1) / 2;
        if (m < zt) { const mur = ab && m > zm, tg = lp.filter(l => l[1] < m && l[2] > m).map(l => l[0]); lay.push({ z0, z1, f: q => fl(q) && ((m > zr && q('A') && !q('B') && !(enc.length && q('N')) && !(fl2.length && q('n'))) || (mur && q('M')) || tg.some(t => q(t))) }); }
        else { const creux = ab && bp < bT && m < H - bp, k = fl2.length ? Math.floor((m - (H - 1.4)) / .2) : -1; lay.push({ z0, z1, f: q => fl(q) && q('P') && !q('H') && !(creux && q('U')) && !(k >= 0 && q(`f${k}`)) }); }
      }
      D.parts.push({ kind: 'lid', i, name: `Couvercle${no}`, ...make([...cP, ...cA, ...cB, ...cH, ...lv, ...enc, ...cM, ...cF], lay) });
    }
    keyAt.forEach((q, j) => D.parts.push({ kind: 'key', i: q.i, name: `Cle ${j + 1}`, ...make([{ g: 'K', L: bow(q, .1) }], [{ z0: zS, z1: rd(zT - .3), f: q => q('K') }]) }));
    const vol = t => D.parts.filter(p => t.includes(p.kind)).reduce((s, p) => s + p.B.vol, 0) / 1000;
    D.cm3 = { body: vol(['black', 'lid', 'key']), white: vol(['white', 'teinte']) }; D.nt = noms.length; D.leds = bandes.reduce((s, b) => s + b.n, 0); D.conseil = conseil; D.H = H; D.w = w; D.lidX = lidX; D.paths = paths;
    D.maxPart = Math.max(...D.parts.map(p => p.B.box[2] - p.B.box[0]));
    return D;
  }

  // Maillage fermé pour l'impression : sommets partagés, arcs fins, aucune fente entre deux faces
  function solide(B, tri) {
    const v = [], ids = new Map(), t = [], fins = new Map();
    const som = (p, z) => { const k = `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)},${Math.round(z * 1e4)}`; let i = ids.get(k); if (i === undefined) { i = v.length; v.push([p[0], p[1], z]); ids.set(k, i); } return i; };
    const fin = s => { let p = fins.get(s.id); if (!p) { p = [...sample(s, s.c ? Math.min(.12, 2 * Math.acos(1 - Math.min(.5, .01 / s.r))) : 1), s.b]; fins.set(s.id, p); } return p; };
    const pose = (a, b, c) => { if (a !== b && b !== c && c !== a) t.push([a, b, c]); };
    const tour = l => l.c.flatMap(d => { const p = fin(d.e); return d.fwd ? p.slice(0, -1) : [...p].reverse().slice(0, -1); });
    for (const { faces } of B.bodies) for (const f of faces) {
      if (!f.side) { const o = tour(f.outer), h = f.holes.map(tour), all = [...o, ...h.flat()]; for (const [i, j, k] of tri(o, h)) { const [a, b, c] = [all[i], all[j], all[k]], s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), q = [a, b, c].map(p => som(p, f.z)); (s > 0) === !!f.up ? pose(q[0], q[1], q[2]) : pose(q[0], q[2], q[1]); } }
      else { const q = fin(f.e); for (let i = 0; i + 1 < q.length; i++) { const a = som(q[i], f.z0), b = som(q[i + 1], f.z0), c = som(q[i + 1], f.z1), d = som(q[i], f.z1); if (f.out) { pose(a, b, c); pose(a, c, d); } else { pose(a, c, b); pose(a, d, c); } } }
    }
    // une arête longue face à plusieurs arêtes courtes : on recoupe le triangle sur les sommets du voisin
    let reste = 0;
    for (let tour = 0; tour < 16; tour++) {
      const cle = (a, b) => a * 4194304 + b, n = new Map(); for (const [a, b, c] of t) for (const [i, j] of [[a, b], [b, c], [c, a]]) n.set(cle(i, j), (n.get(cle(i, j)) || 0) + 1);
      const libre = (i, j) => (n.get(cle(i, j)) || 0) > (n.get(cle(j, i)) || 0), bord = new Set(); t.forEach(([a, b, c]) => { for (const [i, j] of [[a, b], [b, c], [c, a]]) if (libre(i, j)) { bord.add(i); bord.add(j); } }); reste = bord.size; if (!reste) break;
      const vert = new Map(), plan = new Map(), met = (m, k, i) => { if (!m.has(k)) m.set(k, []); m.get(k).push(i); }; for (const i of bord) { met(vert, `${v[i][0].toFixed(3)},${v[i][1].toFixed(3)}`, i); met(plan, v[i][2].toFixed(3), i); }
      for (let x = t.length - 1; x >= 0; x--) for (let r = 0; r < 3; r++) {
        const a = t[x][r], b = t[x][(r + 1) % 3], c = t[x][(r + 2) % 3]; if (!libre(a, b)) continue; const A = v[a], Q = v[b], d = [Q[0] - A[0], Q[1] - A[1], Q[2] - A[2]], l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
        const pres = (Math.abs(d[2]) < 1e-4 ? plan.get(A[2].toFixed(3)) : Math.hypot(d[0], d[1]) < 1e-3 ? vert.get(`${A[0].toFixed(3)},${A[1].toFixed(3)}`) : null) || [], sur = [];
        for (const i of pres) { if (i === a || i === b) continue; const p = v[i], e = [p[0] - A[0], p[1] - A[1], p[2] - A[2]], k = (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / l2; if (k > 1e-6 && k < 1 - 1e-6 && Math.hypot(e[0] - k * d[0], e[1] - k * d[1], e[2] - k * d[2]) < 6e-4) sur.push([k, i]); }
        if (!sur.length) continue; if (sur.some(q => q[1] === c)) { t.splice(x, 1); break; } const ch = [a, ...sur.sort((p, q) => p[0] - q[0]).map(p => p[1]), b]; t[x] = [ch[0], ch[1], c]; for (let i = 1; i + 1 < ch.length; i++) t.push([ch[i], ch[i + 1], c]); break;
      }
    }
    return { v, t, ferme: !reste };
  }
  const FACE = new Set(['black', 'white', 'teinte']); // imprimées ensemble
  // Pièces à plat, façade contre le plateau ; le bas de l'enseigne est tourné vers l'arrière pour y cacher la couture
  function pieces(d, tri) {
    const a = aplat(d, tri, 1); if (a.every(p => p.ok)) return a; const b = aplat(d, tri, -1); return b.every(p => p.ok) ? b : a; // sinon, tout tourné d'un demi-tour
  }
  function aplat(d, tri, s) {
    const rd = v => Math.round(v * 1e4) / 1e4;
    return d.parts.map(p => {
      const flip = !FACE.has(p.kind), z0 = p.layers[0].z0, z1 = p.layers[p.layers.length - 1].z1;
      const layers = flip ? [...p.layers].reverse().map(l => ({ ...l, z0: rd(z1 - l.z1), z1: rd(z1 - l.z0) })) : p.layers, B = build({ curves: p.curves.map(c => ({ ...c, L: xform(c.L, s, flip ? s : -s) })), layers }), m = solide(B, tri);
      return { kind: p.kind, c: p.c || 0, i: p.i, nom: p.name, ok: B.ok && m.ferme, v: m.v, t: m.t };
    });
  }

  // Fichier final : l'objet réel (x en miroir car la face avant est posée sur le plateau)
  function exportStep(d, name, pick, layout, dark, light, teintes = []) {
    const put = [], rd = v => Math.round(v * 1e4) / 1e4; let y = 0, tag = null;
    for (const p of d.parts.filter(pick)) {
      const flip = layout === 'print' && !FACE.has(p.kind), sy = flip ? -1 : 1, m = new Map(), X = L => { if (!m.has(L)) m.set(L, xform(L, -1, sy)); return m.get(L); }, z0 = p.layers[0].z0, z1 = p.layers[p.layers.length - 1].z1;
      const layers = flip ? [...p.layers].reverse().map(l => ({ ...l, z0: rd(z1 - l.z1), z1: rd(z1 - l.z0) })) : p.layers, B = build({ curves: p.curves.map(c => ({ ...c, L: X(c.L) })), layers });
      let off = [0, -d.bounds[1]];
      if (layout === 'print') { const same = p.kind !== 'black' && FACE.has(p.kind) && put.length && put[put.length - 1].p.i === p.i && FACE.has(put[put.length - 1].p.kind); if (same) off = put[put.length - 1].off; else { off = [-(B.box[0] + B.box[2]) / 2, y - B.box[3]]; y -= B.box[3] - B.box[1] + 10; } }
      put.push({ p, name: p.name, B, off, rgb: p.kind === 'white' ? light : p.kind === 'teinte' ? teintes[p.c - 1] || light : dark });
    }
    return { ok: put.every(q => q.B.ok), text: step(name, put) };
  }
  const outils = { toC, loops, offset, union, diff, build, circle, big, open, textPolys, area }; // pour geo-qr.js
  return { outils, design, mesh, exportStep, pieces, SYMBOLS: Object.keys(SYMBOLS), symbol: k => SYMBOLS[k](), LUMIERES: Object.keys(LUMIERES), FORMES: Object.keys(FORMES).filter(k => k !== 'bulle0') };
})();
if (typeof module !== 'undefined') module.exports = Enseigne;
