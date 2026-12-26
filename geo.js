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
  const circle = (x, y, r) => { const p = [[x + r, y], [x - r, y]]; return loop(p.map((a, i) => ({ a, b: p[1 - i], c: [x, y], r, ccw: true }))); };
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
    const e = s => (L.push(`#${++n}=${s};`), '#' + n), f = v => { const s = (Math.abs(v) < 1e-9 ? 0 : v).toFixed(6).replace(/0+$/, ''); return s; };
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
    let g, miss = [], whole = null; TOL = o.art ? .07 : .04;
    if (o.art) { // logo : les contours viennent de l'image, le texte n'intervient pas
      const b = fbox(o.art.all); if (!o.art.all.length || !o.art.merged.length) return { miss, empty: true };
      const k = o.height / (b[3] - b[1]), cx = (b[0] + b[2]) / 2, put = ps => toC(ps.map(p => p.map(([x, y]) => [(x - cx) * k, (y - b[1]) * k])));
      whole = union(put(o.art.all));
      g = o.split && o.art.light.length > 1 ? o.art.light.reduce((a, ps) => union(a, offset(union(put(ps)), -.8)), []) : union(put(o.art.merged));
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
      for (let t = 0; ; t++) { const p = solidShape(open(FORMS[o.shape](w + t * h * .06, h + t * h * (o.shape === 'pilule' || o.shape === 'plaque' ? 0 : .02)), 2)).map(p => p.map(v => ({ X: v.X + Math.round(cx * S), Y: v.Y + Math.round(cy * S) }))); if (t > 25 || !big(diff(need, p), .05).length) return p; }
    };
    let lit = g, field = null; const raw = whole ? union(g) : null;
    if (o.style === 'contour') lit = diff(offset(g, o.glow), open(g, .4));
    else if (o.style === 'double') lit = union(g, diff(offset(g, 2 + o.glow * .7), offset(g, 2)));
    else if (o.style === 'neon') lit = diff(offset(g, .6), offset(g, -2.4));
    else if (o.style === 'negatif') { field = plate ? around(whole ? union(whole, g) : g, o.glow + 2) : outers(close(offset(whole ? union(whole, g) : g, o.glow + 1), 8)); lit = diff(field, open(g, .4)); }
    else if (o.style === 'rayures') { const q = bounds(g), h = q[3] - q[1], bars = []; for (let i = 0; i < 5; i++) { const y = q[1] + h * (.1 + i * .115), t = Math.max(1, h * (.034 - i * .004)); bars.push([[q[0] - 1, y - t / 2], [q[2] + 1, y - t / 2], [q[2] + 1, y + t / 2], [q[0] - 1, y + t / 2]]); } lit = diff(g, toC(bars)); }
    else if (o.style === 'ombre') { const d = o.height * .13, n = Math.ceil(d / .9), sw = []; for (let i = 0; i <= n; i++) for (const p of g) sw.push(p.map(v => ({ X: v.X + Math.round(d * i / n * S), Y: v.Y - Math.round(d * .8 * i / n * S) }))); lit = union(g, diff(close(union(sw), .5), offset(g, 1.6))); }
    else if (o.style === 'echo') lit = union(union(g, diff(offset(g, 4.4), offset(g, 2))), diff(offset(g, 8.8), offset(g, 6.4)));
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
    let lost = 0; if (raw && o.style === 'plein') { const A = raw.reduce((v, p) => v + area(p), 0); lost = A ? diff(raw, offset(lit, .15)).reduce((v, p) => v + area(p), 0) / A : 0; }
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
          const sz = o.decor === 'points' ? 2.4 + rnd() * 2.6 : (o.decor === 'fleur' ? 9 : 5.5) + rnd() * 5, x = q[0] + rnd() * (q[2] - q[0]), y = q[1] + rnd() * (q[3] - q[1]), a = (rnd() - .5) * .8; if (put.some(p => Math.hypot(p.x - x, p.y - y) < (p.sz + sz) / 2 + 1.6)) continue;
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
    const holes = []; let cable = null, cost = 1e9;
    for (const p of offset(S2, -(o.cable / 2 + 1.5))) p.forEach((q, i) => { const e = p[(i + 1) % p.length], m = Math.max(1, Math.ceil(Math.hypot(e.X - q.X, e.Y - q.Y) / S)); for (let j = 0; j < m; j++) { const x = (q.X + (e.X - q.X) * j / m) / S, y = (q.Y + (e.Y - q.Y) * j / m) / S, c = y + .15 * Math.abs(x - cx); if (c < cost) { cost = c; cable = [x, y, o.cable / 2]; } } });
    if (cable) holes.push(cable);
    if (o.vents) for (const p of offset(S2, -4)) { let d = 0; const m = p.length; for (let i = 0; i < m; i++) { const a = p[i], e = p[(i + 1) % m], l = Math.hypot(e.X - a.X, e.Y - a.Y) / S; while (d <= l && l > 0) { const x = (a.X + (e.X - a.X) * d / l) / S, y = (a.Y + (e.Y - a.Y) * d / l) / S; if (holes.every(h => Math.hypot(h[0] - x, h[1] - y) > h[2] + 4.6)) holes.push([x, y, 1.6]); d += 14; } d -= l; } }
    const G = (g, ps) => loops(ps).map(L => ({ g, L })), cO = G('O', O), cL = G('L', lit), cC = G('C', C0), cR = G('R', R), cP = G('P', P), cA = G('A', S1), cB = G('B', S2);
    // coupes du couvercle, décalées de celles du corps, sans toucher un trou ni longer un bord
    const lidX = paths.map(p => {
      const xs = p.map(q => q[0]), m = (Math.min(...xs) + Math.max(...xs)) / 2; let best = null, bs = 1e9;
      const pts = [...cP, ...cA, ...cB].flatMap(c => c.L.pts.map((a, i, q) => [a, q[(i + 1) % q.length]]));
      const lo = bO[2] - lim * (n - 1), hi = bO[0] + lim * (n - 1);
      for (let d = 14; d < 90; d += 1) for (const s of [1, -1]) { const x = m + s * d; if (n === 2 && (x < lo || x > hi)) continue; if (d >= bs || (cable && Math.abs(cable[0] - x) < cable[2] + 2)) continue; if (pts.some(([a, e]) => Math.min(a[0], e[0]) - .4 < x && Math.max(a[0], e[0]) + .4 > x && Math.abs(e[0] - a[0]) < .3 * Math.hypot(e[0] - a[0], e[1] - a[1]))) continue; bs = d; best = x; }
      return best ?? (cable && Math.abs(cable[0] - m) < cable[2] + 3 ? cable[0] + cable[2] + 3 : m) + nudge;
    });
    const cH = holes.filter((h, i) => (cable && !i) || lidX.every(x => Math.abs(h[0] - x) > h[2] + 1)).map(h => ({ g: 'H', L: circle(...h) }));
    tape = null;
    const H = o.depth, a = o.black, w = o.black + .8, tl = 2.4, hs = 6, zT = H - tl - hs - .5, rd = v => Math.round(v * 1e4) / 1e4;
    const D = { miss, lost, width, height: bO[3] - bO[1], depth: H, bounds: bO, cable: !!cable, pieces: O.length, n, litCut, keys: 0, ok: true, parts: [], area: S2.reduce((s, p) => s + area(p), 0) };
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
    const make = (cv, ly) => { const p = { curves: cv, layers: ly }; p.B = build(p); if (!p.B.ok) D.ok = false; if (p.B.tiny) D.tiny = true; return p; };
    for (let i = 0; i < n; i++) {
      const L = i > 0, Rr = i < n - 1, cut = L || Rr, kv = [], bl = [], wl = [], tests = {};
      // dedans(k) : la partie i à la tranche k ; la coupe est en biais sur la façade pour ne pas laisser passer la lumière
      const slice = tag => q => (!Rr || q('r' + tag)) && (!L || !q('l' + tag));
      const add = (tag, dx, gap) => { if (Rr) kv.push(cuts(0, 'r' + tag, i, dx - gap)); if (L) kv.push(cuts(0, 'l' + tag, i - 1, dx + gap)); };
      if (cut) { for (let k = 0; k < steps; k++) add(k, k * .2, 0); add('z', sh2, .1); }
      const white = [...cL, ...cC], black = [...cO, ...cL, ...cC, ...cR];
      const front = cut ? Array.from({ length: steps }, (_, k) => [rd(k * .2), rd((k + 1) * .2), slice(k)]) : [[0, a, () => true], [a, w, () => true]];
      for (const [z0, z1, f] of front) { const top = z0 > a - .01; bl.push({ z0, z1, f: top ? q => f(q) && q('O') && !q('C') : q => f(q) && q('O') && !q('L') }); wl.push({ z0, z1, f: top ? q => f(q) && q('C') : q => f(q) && q('L') }); }
      const fz = cut ? slice('z') : () => true, mine = keyAt.filter(q => q.i === i || q.i === i - 1), ext = [];
      mine.forEach((q, j) => { for (let m = 0; m <= 8; m++) ext.push({ g: `b${j}_${m}`, L: rect(q, m), cut: true }); ext.push({ g: 'K', L: bow(q, 0), cut: true }); });
      const zs = [w]; if (mine.length) { for (let m = 0; m <= 8; m++) if (zC + m > w + .01) zs.push(rd(zC + m)); zs.push(zS, zT); } zs.push(rd(H - tl));
      for (let j = 0; j + 1 < zs.length; j++) { const z0 = zs[j], z1 = zs[j + 1], m = mine.length && z0 < zT - .01 && z0 >= zC - .01 ? Math.min(8, Math.floor(z0 - zC + .01)) : mine.length && z0 < zT - .01 && z0 > zC - 1 && zC + 0 > w ? -1 : mine.length && z0 < zC ? -1 : -1, slot = mine.length && z0 >= zS - .01 && z1 <= zT + .01; bl.push({ z0, z1, f: q => fz(q) && q('O') && (!q('C') || (m >= 0 && mine.some((_, j) => q(`b${j}_${m}`)))) && !(slot && q('K')) }); }
      bl.push({ z0: rd(H - tl), z1: H, f: q => fz(q) && q('O') && !q('R') });
      const no = n > 1 ? ` ${i + 1}` : '';
      D.parts.push({ kind: 'black', i, name: `Corps${no} noir`, ...make([...black, ...kv, ...ext], bl) }, { kind: 'white', i, name: `Corps${no} facade`, ...make([...white, ...kv.filter(c => c.g[1] !== 'z')], wl) });
      const lv = [], strip = x => polyline([[x, bO[1] - 40], [x, bO[3] + 40], [-3000, bO[3] + 40], [-3000, bO[1] - 40]]);
      if (Rr) lv.push({ g: 'r', L: strip(lidX[i] - .05), cut: true }); if (L) lv.push({ g: 'l', L: strip(lidX[i - 1] + .05), cut: true });
      const fl = q => (!Rr || q('r')) && (!L || !q('l'));
      D.parts.push({ kind: 'lid', i, name: `Couvercle${no}`, ...make([...cP, ...cA, ...cB, ...cH, ...lv], [{ z0: rd(H - tl - hs), z1: rd(H - tl), f: q => fl(q) && q('A') && !q('B') }, { z0: rd(H - tl), z1: H, f: q => fl(q) && q('P') && !q('H') }]) });
    }
    keyAt.forEach((q, j) => D.parts.push({ kind: 'key', i: q.i, name: `Cle ${j + 1}`, ...make([{ g: 'K', L: bow(q, .1) }], [{ z0: zS, z1: rd(zT - .3), f: q => q('K') }]) }));
    const vol = t => D.parts.filter(p => t.includes(p.kind)).reduce((s, p) => s + p.B.vol, 0) / 1000;
    D.cm3 = { body: vol(['black', 'lid', 'key']), white: vol(['white']) }; D.H = H; D.w = w; D.lidX = lidX; D.paths = paths;
    D.maxPart = Math.max(...D.parts.map(p => p.B.box[2] - p.B.box[0]));
    return D;
  }

  // Fichier final : l'objet réel (x en miroir car la face avant est posée sur le plateau)
  function exportStep(d, name, pick, layout, dark, light) {
    const put = [], rd = v => Math.round(v * 1e4) / 1e4; let y = 0, tag = null;
    for (const p of d.parts.filter(pick)) {
      const flip = layout === 'print' && p.kind !== 'black' && p.kind !== 'white', sy = flip ? -1 : 1, m = new Map(), X = L => { if (!m.has(L)) m.set(L, xform(L, -1, sy)); return m.get(L); }, z0 = p.layers[0].z0, z1 = p.layers[p.layers.length - 1].z1;
      const layers = flip ? [...p.layers].reverse().map(l => ({ ...l, z0: rd(z1 - l.z1), z1: rd(z1 - l.z0) })) : p.layers, B = build({ curves: p.curves.map(c => ({ ...c, L: X(c.L) })), layers });
      let off = [0, -d.bounds[1]];
      if (layout === 'print') { const same = p.kind === 'white' && put.length && put[put.length - 1].p.i === p.i && put[put.length - 1].p.kind === 'black'; if (same) off = put[put.length - 1].off; else { off = [-(B.box[0] + B.box[2]) / 2, y - B.box[3]]; y -= B.box[3] - B.box[1] + 10; } }
      put.push({ p, name: p.name, B, off, rgb: p.kind === 'white' ? light : dark });
    }
    return { ok: put.every(q => q.B.ok), text: step(name, put) };
  }
  return { design, mesh, exportStep, SYMBOLS: Object.keys(SYMBOLS), symbol: k => SYMBOLS[k]() };
})();
if (typeof module !== 'undefined') module.exports = Enseigne;
