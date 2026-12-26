// Image de logo -> couleurs principales -> contours vectoriels (y vers le haut, hauteur de l'image = 1)
const Trace = (() => {
  const lab = (r, g, b) => { const f = v => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }, q = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; r = f(r); g = f(g); b = f(b); const x = q((.4124 * r + .3576 * g + .1805 * b) / .9505), y = q(.2126 * r + .7152 * g + .0722 * b), z = q((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

  // regroupe les pixels en 8 couleurs au plus ; classe 0 = transparent
  function analyse(px, w, h) {
    const n = w * h, L = new Float32Array(n * 3), op = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const q = lab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]); L.set(q, i * 3); op[i] = px[i * 4 + 3] > 127 ? 1 : 0; }
    const at = i => [L[i * 3], L[i * 3 + 1], L[i * 3 + 2]], smp = [], step = Math.max(1, Math.floor(n / 12000));
    // on n'apprend les couleurs que sur les zones unies, pas sur les bords flous
    for (let i = 0; i < n; i += step) { const x = i % w, y = i / w | 0; if (!op[i] || x < 2 || y < 2 || x > w - 3 || y > h - 3) continue; const a = at(i); if (d2(a, at(i + 2)) < 60 && d2(a, at(i + 2 * w)) < 60 && d2(a, at(i - 2)) < 60 && d2(a, at(i - 2 * w)) < 60) smp.push(a); }
    if (smp.length < 20) for (let i = 0; i < n; i += step) if (op[i]) smp.push(at(i));
    let C = smp.length ? [smp[0]] : [];
    while (C.length && C.length < 10) { let b = 0, bi = -1; smp.forEach((p, i) => { if (i % 7) return; const m = Math.min(...C.map(c => d2(c, p))); if (m > b) { b = m; bi = i; } }); if (b < 500) break; C.push(smp[bi]); }
    for (let t = 0; t < 10; t++) { const s = C.map(() => [0, 0, 0, 0]); for (const p of smp) { let b = 1e9, k = 0; C.forEach((c, j) => { const v = d2(c, p); if (v < b) { b = v; k = j; } }); s[k][0] += p[0]; s[k][1] += p[1]; s[k][2] += p[2]; s[k][3]++; } C = C.map((c, j) => s[j][3] ? [s[j][0] / s[j][3], s[j][1] / s[j][3], s[j][2] / s[j][3]] : c); }
    const merged = []; for (const c of C) if (!merged.some(m => d2(m, c) < 420)) merged.push(c); C = merged;
    let id = new Uint8Array(n); const assign = () => { for (let i = 0; i < n; i++) { if (!op[i]) { id[i] = 0; continue; } let b = 1e9, k = 0; const p = at(i); for (let j = 0; j < C.length; j++) { const v = d2(C[j], p); if (v < b) { b = v; k = j; } } id[i] = k + 1; } };
    const major = () => { const o = new Uint8Array(id), c = new Uint8Array(12); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x; if (id[i] === id[i - 1] && id[i] === id[i + 1] && id[i] === id[i - w] && id[i] === id[i + w]) continue; c.fill(0); for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) c[id[i + v * w + u]]++; let b = id[i]; for (let k = 0; k < 12; k++) if (c[k] > c[b]) b = k; o[i] = b; } id = o; };
    assign(); const first = new Uint8Array(id); major();
    let cnt = C.map((_, j) => { let c = 0; for (let i = 0; i < n; i++) if (id[i] === j + 1) c++; return c; }); const vis = cnt.reduce((a, b) => a + b, 0) || 1;
    const keep = C.map((c, j) => ({ c, n: cnt[j] })).sort((a, b) => b.n - a.n).filter((c, j) => j < 8 && c.n > vis * .004).map(c => c.c); if (keep.length < C.length && keep.length) { C = keep; assign(); }
    major(); major();
    // le fond : la couleur du bord ; ses morceaux enfermés dans le logo deviennent une zone à part
    const edge = new Array(12).fill(0); for (let x = 0; x < w; x++) { edge[id[x]]++; edge[id[(h - 1) * w + x]]++; } for (let y = 0; y < h; y++) { edge[id[y * w]]++; edge[id[y * w + w - 1]]++; }
    const bg = edge.indexOf(Math.max(...edge)); const e0 = new Array(12).fill(0); for (let x = 0; x < w; x++) { e0[first[x]]++; e0[first[(h - 1) * w + x]]++; } const bg0 = e0.indexOf(Math.max(...e0));
    let was = 0, gone = 0; for (let i = 0; i < n; i++) if (first[i] !== bg0) { was++; if (id[i] === bg) gone++; }
    const out = new Uint8Array(n), st = []; const push = i => { if (!out[i] && id[i] === bg) { out[i] = 1; st.push(i); } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (st.length) { const i = st.pop(), x = i % w; if (x) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < n - w) push(i + w); }
    const IN = C.length + 1; for (let i = 0; i < n; i++) if (id[i] === bg && !out[i]) id[i] = IN;
    const total = new Array(IN + 1).fill(0), sum = Array.from({ length: IN + 1 }, () => [0, 0, 0]); for (let i = 0; i < n; i++) { const k = id[i]; total[k]++; for (let c = 0; c < 3; c++) sum[k][c] += px[i * 4 + c]; }
    const zones = []; for (let k = 0; k <= IN; k++) if (total[k] > n * (k === IN ? .002 : 0) && total[k]) { const rgb = sum[k].map(v => Math.round(v / total[k])); zones.push({ k, rgb, share: total[k] / n, clear: k === 0 || (k === IN && bg === 0), bg: k === bg, inner: k === IN, L: lab(...rgb)[0] }); }
    // choix de départ : le fond est retiré, les couleurs s'allument, le très foncé reste noir
    const fg = zones.filter(z => !z.bg && !z.inner && !z.clear), sh = a => a.reduce((v, z) => v + z.share, 0), pale = fg.filter(z => z.L > 30), light = sh(pale) > .6 * sh(fg.filter(z => z.L <= 30)) ? pale : [];
    for (const z of zones) z.role = z.bg ? 'off' : z.inner || z.clear ? 'dark' : light.length ? (z.L > 30 ? 'light' : 'dark') : 'light';
    return { id, w, h, zones, gone: was ? gone / was : 0 };
  }

  function blur(a, w, h, s) {
    const r = Math.ceil(s * 2.5), k = []; let t = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * s * s)); k.push(v); t += v; }
    const b = new Float32Array(a.length), o = new Float32Array(a.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) { const u = x + i; if (u >= 0 && u < w) v += a[y * w + u] * k[i + r]; } b[y * w + x] = v / t; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) { const u = y + i; if (u >= 0 && u < h) v += b[u * w + x] * k[i + r]; } o[y * w + x] = v / t; }
    return o;
  }
  // contours à mi-hauteur, au sous-pixel près
  function contours(img, keys, smooth) {
    const P = 8, w = img.w + 2 * P, h = img.h + 2 * P, on = new Set(keys); let a = new Float32Array(w * h);
    for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (on.has(img.id[y * img.w + x])) a[(y + P) * w + x + P] = 1;
    a = blur(a, w, h, smooth);
    const next = new Map(), H = (x, y) => (y * w + x) * 2, V = (x, y) => (y * w + x) * 2 + 1;
    const T = { 1: [[3, 2]], 2: [[2, 1]], 3: [[3, 1]], 4: [[1, 0]], 6: [[2, 0]], 7: [[3, 0]], 8: [[0, 3]], 9: [[0, 2]], 11: [[0, 1]], 12: [[1, 3]], 13: [[1, 2]], 14: [[2, 3]] };
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
      const i = y * w + x, A = a[i], B = a[i + 1], Cc = a[i + w + 1], D = a[i + w], c = (A > .5) * 8 + (B > .5) * 4 + (Cc > .5) * 2 + (D > .5); if (!c || c === 15) continue;
      const e = [H(x, y), V(x + 1, y), H(x, y + 1), V(x, y)], mid = (A + B + Cc + D) / 4 > .5;
      const s = c === 5 ? (mid ? [[3, 0], [1, 2]] : [[3, 2], [1, 0]]) : c === 10 ? (mid ? [[0, 1], [2, 3]] : [[0, 3], [2, 1]]) : T[c];
      for (const [f, t] of s) next.set(e[f], e[t]);
    }
    const pt = e => { const i = e >> 1, x = i % w, y = i / w | 0, j = e & 1 ? i + w : i + 1, t = (.5 - a[i]) / (a[j] - a[i]); return e & 1 ? [x, y + t] : [x + t, y]; }, out = [];
    for (const s of [...next.keys()]) { if (!next.has(s)) continue; const p = []; let e = s; while (next.has(e)) { p.push(pt(e)); const n = next.get(e); next.delete(e); e = n; } if (p.length > 7) out.push(p); }
    let sum = 0; const R = out.map(p => { let q = p.map(([x, y]) => [(x - P) / img.h, 1 - (y - P) / img.h]); let s = 0; for (let i = 0, j = q.length - 1; i < q.length; j = i++) s += q[j][0] * q[i][1] - q[i][0] * q[j][1]; sum += s; return q; });
    return sum < 0 ? R.map(p => p.reverse()) : R;
  }
  // roles : { numéro de zone: 'light' | 'dark' | 'off' }
  function art(img, roles, smooth) {
    const of = r => img.zones.filter(z => (roles[z.k] || z.role) === r).map(z => z.k), L = of('light'), D = of('dark');
    return { light: L.map(k => contours(img, [k], smooth)).filter(p => p.length), all: L.length + D.length ? contours(img, [...L, ...D], smooth) : [], merged: L.length ? contours(img, L, smooth) : [] };
  }
  return { analyse, art };
})();
if (typeof module !== 'undefined') module.exports = Trace;
