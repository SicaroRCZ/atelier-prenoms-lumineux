// Image de logo -> couleurs principales -> contours vectoriels (y vers le haut, hauteur de l'image = 1)
const Trace = (() => {
  const lab = (r, g, b) => { const f = v => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }, q = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; r = f(r); g = f(g); b = f(b); const x = q((.4124 * r + .3576 * g + .1805 * b) / .9505), y = q(.2126 * r + .7152 * g + .0722 * b), z = q((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

  // cadre utile : ce qui dépasse du fond uni, en fractions de l'image ; null si le fond n'est pas uni
  function cadre(px, w, h) {
    const at = (x, y) => { const i = (y * w + x) * 4, a = px[i + 3] / 255; return [px[i] * a, px[i + 1] * a, px[i + 2] * a, px[i + 3]]; }, e = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
    const c = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)], f = c[0].map((_, i) => c.map(p => p[i]).sort((a, b) => a - b).slice(1, 3).reduce((a, b) => a + b) / 2); if (c.filter(p => e(p, f) < 26).length < 3) return null;
    const X = new Uint32Array(w), Y = new Uint32Array(h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (e(at(x, y), f) > 38) { X[x]++; Y[y]++; }
    const bord = a => { let i = 0, j = a.length - 1; while (i < j && a[i] < 2) i++; while (j > i && a[j] < 2) j--; return [i, j + 1]; }, [x0, x1] = bord(X), [y0, y1] = bord(Y); if (x1 - x0 < 4 || y1 - y0 < 4) return null;
    const m = Math.max(x1 - x0, y1 - y0) * .04 + 1; return [Math.max(0, x0 - m) / w, Math.max(0, y0 - m) / h, Math.min(w, x1 + m) / w, Math.min(h, y1 + m) / h];
  }
  // photo : l'éclairage inégal du fond est estimé par une surface douce, puis retiré ; rend vrai si c'était utile
  function eclaire(px, w, h, force) {
    const pts = [], pas = Math.max(1, Math.round(Math.max(w, h) / 160)); for (let i = 0; i < w; i += pas) pts.push([i, 1], [i, h - 2]); for (let j = 0; j < h; j += pas) pts.push([1, j], [w - 2, j]);
    const val = (x, y) => { const i = (y * w + x) * 4; return [px[i], px[i + 1], px[i + 2]]; }, L = pts.map(([x, y]) => { const c = val(x, y); return (c[0] + c[1] + c[2]) / 3; }).sort((a, b) => a - b), med = L[L.length >> 1], ecart = L[Math.floor(L.length * .9)] - L[Math.floor(L.length * .1)];
    for (let i = 3; i < px.length; i += 4 * 97) if (px[i] < 250) return false; if (med < 70 || (!force && (ecart < 12 || ecart > 110))) return false;
    const base = (x, y) => { x = x / w - .5; y = y / h - .5; return [1, x, y, x * x, x * y, y * y]; }, ech = []; for (let y = 1; y < h; y += pas * 2) for (let x = 1; x < w; x += pas * 2) ech.push([x, y]);
    const cale = (P, k) => { const A = Array.from({ length: 6 }, () => new Float64Array(7)); for (const [x, y] of P) { const b = base(x, y), v = val(x, y)[k]; for (let i = 0; i < 6; i++) { for (let j = 0; j < 6; j++) A[i][j] += b[i] * b[j]; A[i][6] += b[i] * v; } } for (let i = 0; i < 6; i++) { A[i][i] += 1e-6; for (let j = 0; j < 6; j++) if (j !== i) { const m = A[j][i] / A[i][i]; for (let q = i; q < 7; q++) A[j][q] -= m * A[i][q]; } } return A.map((l, i) => l[6] / l[i]); };
    const lit = (c, x, y) => base(x, y).reduce((s, b, i) => s + b * c[i], 0); let P = pts, C = [0, 1, 2].map(k => cale(P, k));
    for (let t = 0; t < 4; t++) { P = [...pts, ...ech].filter(([x, y]) => val(x, y).every((v, k) => Math.abs(v - lit(C[k], x, y)) < 26)); if (P.length < 30) return false; C = [0, 1, 2].map(k => cale(P, k)); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0, i = (y * w + x) * 4; k < 3; k++) px[i + k] = Math.min(255, px[i + k] * 246 / Math.max(40, lit(C[k], x, y)));
    return true;
  }

  // regroupe les pixels en 8 couleurs au plus ; classe 0 = transparent ; nb : nombre de couleurs voulu, fond compris (0 : automatique)
  function analyse(px, w, h, nb = 0, flou = 1) { // flou : agrandissement déjà subi par l'image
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
    // un dégradé donne plusieurs couleurs voisines sans vraie frontière : elles ne forment qu'une zone
    { const m = C.length + 1, tot = new Float64Array(m * m), doux = new Float64Array(m * m); for (let y = 2; y < h - 3; y++) for (let x = 2; x < w - 3; x++) { const i = y * w + x, a = id[i]; for (const j of [i + 1, i + w]) { const b = id[j]; if (a === b || !a || !b) continue; const e = j === i + 1 ? 2 : 2 * w, k = Math.min(a, b) * m + Math.max(a, b); tot[k]++; if (d2(at(i - e), at(j + e)) < 90) doux[k]++; } }
      const chef = Array.from({ length: m }, (_, i) => i), pere = i => { while (chef[i] !== i) i = chef[i]; return i; }; for (let a = 1; a < m; a++) for (let b = a + 1; b < m; b++) if (tot[a * m + b] > 12 && doux[a * m + b] > .55 * tot[a * m + b]) chef[pere(b)] = pere(a);
      if (chef.some((v, i) => v !== i)) for (let i = 0; i < n; i++) id[i] = pere(id[i]); }
    // liseré : couleur mince, à mi-chemin entre deux autres, née du flou des bords
    { const r = Math.min(9, Math.max(2, Math.round(flou * .9))), m = C.length + 1, tot = new Float64Array(m), gros = new Float64Array(m), sm = Array.from({ length: m }, () => [0, 0, 0]), v = Array.from({ length: m }, () => new Float64Array(m));
      for (let y = r; y < h - r; y++) for (let x = r; x < w - r; x++) { const i = y * w + x, k = id[i]; tot[k]++; for (let c = 0; c < 3; c++) sm[k][c] += px[i * 4 + c]; if (id[i - r] === k && id[i + r] === k && id[i - r * w] === k && id[i + r * w] === k) gros[k]++; else { v[k][id[i - r]]++; v[k][id[i + r]]++; v[k][id[i - r * w]]++; v[k][id[i + r * w]]++; } }
      const moy = sm.map((q, k) => q.map(x => x / (tot[k] || 1))), jeter = new Set(); for (let k = 1; k < m; k++) { if (!tot[k] || gros[k] > .1 * tot[k]) continue; const o = [...v[k].keys()].filter(j => j && j !== k && tot[j] > tot[k]).sort((a, b) => v[k][b] - v[k][a]).slice(0, 2); if (o.length < 2 || v[k][o[1]] < .15 * v[k][o[0]]) continue; const [A, B] = o.map(j => moy[j]), u = B.map((x, c) => x - A[c]), l2 = u.reduce((s, x) => s + x * x, 0), t = u.reduce((s, x, c) => s + x * (moy[k][c] - A[c]), 0) / l2; if (t > .08 && t < .92 && Math.sqrt(moy[k].reduce((s, x, c) => s + (x - A[c] - t * u[c]) ** 2, 0)) < 26 + 4 * Math.min(6, flou)) jeter.add(k); }
      if (jeter.size) for (let i = 0; i < n; i++) if (jeter.has(id[i])) { let b = 1e9, q = id[i]; const p = at(i); for (let j = 0; j < C.length; j++) if (!jeter.has(j + 1) && tot[j + 1]) { const e = d2(C[j], p); if (e < b) { b = e; q = j + 1; } } id[i] = q; } }
    if (nb) { // réunit les couleurs les plus proches jusqu'au nombre demandé
      for (;;) { const s = new Map(); for (let i = 0; i < n; i++) if (id[i]) { let q = s.get(id[i]); if (!q) s.set(id[i], q = [0, 0, 0, 0]); q[0] += L[i * 3]; q[1] += L[i * 3 + 1]; q[2] += L[i * 3 + 2]; q[3]++; } const l = [...s].map(([k, q]) => ({ k, c: q.slice(0, 3).map(v => v / q[3]), n: q[3] })); if (l.length <= nb) break;
        let b = 1e18, p = null; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const v = d2(l[i].c, l[j].c) * Math.sqrt(Math.min(l[i].n, l[j].n)); if (v < b) { b = v; p = l[i].n > l[j].n ? [l[i].k, l[j].k] : [l[j].k, l[i].k]; } } for (let i = 0; i < n; i++) if (id[i] === p[1]) id[i] = p[0]; } }
    major(); major();
    // poussières : un îlot minuscule prend la couleur voisine
    { const mini = Math.max(14, (flou * 2.2) ** 2), vu = new Uint8Array(n); for (let i = 0; i < n; i++) { if (vu[i]) continue; const k = id[i], l = [i]; vu[i] = 1; for (let q = 0; q < l.length; q++) { const j = l[q], x = j % w; for (const e of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (e >= 0 && e < n && !vu[e] && id[e] === k) { vu[e] = 1; l.push(e); } } if (l.length < mini) { const g = i % w ? id[i - 1] : i >= w ? id[i - w] : k; for (const j of l) id[j] = g; } } }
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
    // morceaux d'un seul tenant, pour les retouches au doigt
    const comp = new Int32Array(n).fill(-1), morceaux = []; for (let i = 0; i < n; i++) { if (comp[i] >= 0) continue; const k = id[i], c = morceaux.length, b = [w, h, 0, 0]; let m = 0; comp[i] = c; st.push(i); while (st.length) { const j = st.pop(), x = j % w, y = j / w | 0; m++; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; const va = q => { if (comp[q] < 0 && id[q] === k) { comp[q] = c; st.push(q); } }; if (x) va(j - 1); if (x < w - 1) va(j + 1); if (y) va(j - w); if (y < h - 1) va(j + w); } morceaux.push({ k, n: m, b, dehors: k === bg }); }
    return { id, w, h, flou, zones, px, comp, morceaux, gone: was ? gone / was : 0 };
  }

  function blur(a, w, h, s) {
    const r = Math.ceil(s * 2.5), k = []; let t = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * s * s)); k.push(v); t += v; }
    const b = new Float32Array(a.length), o = new Float32Array(a.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) { const u = x + i; if (u >= 0 && u < w) v += a[y * w + u] * k[i + r]; } b[y * w + x] = v / t; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) { const u = y + i; if (u >= 0 && u < h) v += b[u * w + x] * k[i + r]; } o[y * w + x] = v / t; }
    return o;
  }
  // part de chaque pixel dans le masque : au bord, le mélange des couleurs donne la position au sous-pixel
  function couvre(img, on) {
    const { w, h, px } = img, a = new Float32Array(w * h), m = (x, y) => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x] ? 1 : 0, val = (x, y) => { x = Math.min(w - 1, Math.max(0, Math.round(x))); y = Math.min(h - 1, Math.max(0, Math.round(y))); const i = (y * w + x) * 4, t = px[i + 3] / 255; return [px[i] * t, px[i + 1] * t, px[i + 2] * t, px[i + 3]]; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, v = on[i] ? 1 : 0; a[i] = v; if (!x || !y || x === w - 1 || y === h - 1) continue; let s = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) s += on[i + q * w + p] ? 1 : 0; if (s === 0 || s === 9) continue;
      let gx = 0, gy = 0; for (let q = -2; q < 3; q++) for (let p = -2; p < 3; p++) if (m(x + p, y + q)) { gx += p; gy += q; } const l = Math.hypot(gx, gy); if (l < .5) continue; gx /= l; gy /= l;
      for (const d of [2.6, 1.8]) { if (!m(Math.round(x + gx * d), Math.round(y + gy * d)) || m(Math.round(x - gx * d), Math.round(y - gy * d))) continue; const A = val(x + gx * d, y + gy * d), B = val(x - gx * d, y - gy * d), c = val(x, y); let t = 0, e = 0; for (let k = 0; k < 4; k++) { const u = A[k] - B[k]; t += (c[k] - B[k]) * u; e += u * u; } if (e > 900) a[i] = Math.min(1, Math.max(0, t / e)); break; }
    }
    return a;
  }
  // lisse un contour fermé en gardant ses angles vifs et ses lignes droites
  function lisse(p, s) {
    const q = []; let r = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (r < l) { q.push([a[0] + (b[0] - a[0]) * r / l, a[1] + (b[1] - a[1]) * r / l]); r += 1; } r -= l; }
    const n = q.length, at = i => q[(i % n + n) % n]; if (n < 14) return p; const K = 5, ang = q.map((c, i) => { const a = at(i - K), b = at(i + K), u = Math.atan2(c[1] - a[1], c[0] - a[0]), v = Math.atan2(b[1] - c[1], b[0] - c[0]); return Math.abs(((v - u + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); });
    const droite = (i, d) => { const P = []; for (let k = 3; k <= 11; k++) P.push(at(i + d * k)); const mx = P.reduce((t, v) => t + v[0], 0) / 9, my = P.reduce((t, v) => t + v[1], 0) / 9; let xx = 0, xy = 0, yy = 0; for (const [x, y] of P) { xx += (x - mx) ** 2; xy += (x - mx) * (y - my); yy += (y - my) ** 2; } const t = Math.atan2(2 * xy, xx - yy) / 2, u = [Math.cos(t), Math.sin(t)]; return { m: [mx, my], u, e: Math.max(...P.map(v => Math.abs((v[0] - mx) * u[1] - (v[1] - my) * u[0]))) }; };
    const coins = []; if (n > 40) for (let i = 0; i < n; i++) { if (ang[i] < .62) continue; let max = true; for (let k = -6; k <= 6 && max; k++) { const v = ang[((i + k) % n + n) % n]; if (v > ang[i] || (v === ang[i] && k < 0)) max = false; } if (!max) continue; const a = droite(i, -1), b = droite(i, 1); if (a.e > .9 || b.e > .9) continue; const d = a.u[0] * b.u[1] - a.u[1] * b.u[0]; if (Math.abs(d) < .3) continue; const t = ((b.m[0] - a.m[0]) * b.u[1] - (b.m[1] - a.m[1]) * b.u[0]) / d, c = [a.m[0] + a.u[0] * t, a.m[1] + a.u[1] * t]; if (Math.hypot(c[0] - q[i][0], c[1] - q[i][1]) < 4.5) coins.push([i, c]); }
    const R = Math.ceil(s * 2.6), W = []; for (let k = -R; k <= R; k++) W.push(Math.exp(-k * k / (2 * s * s))); const passe = (l, ferme) => { const m = l.length; return l.map((c, i) => { if (!ferme && (!i || i === m - 1)) return c; const lim = ferme ? R : Math.min(R, i, m - 1 - i); let x = 0, y = 0, t = 0; for (let k = -lim; k <= lim; k++) { const v = l[((i + k) % m + m) % m], g = W[k + R]; x += v[0] * g; y += v[1] * g; t += g; } return [x / t, y / t]; }); };
    const simple = l => { const g = new Uint8Array(l.length); g[0] = g[l.length - 1] = 1; const pile = [[0, l.length - 1]]; while (pile.length) { const [i, j] = pile.pop(), a = l[i], b = l[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = .09, k = -1; for (let q = i + 1; q < j; q++) { const d = L < 1e-9 ? Math.hypot(l[q][0] - a[0], l[q][1] - a[1]) : Math.abs((l[q][0] - a[0]) * (b[1] - a[1]) - (l[q][1] - a[1]) * (b[0] - a[0])) / L; if (d > m) { m = d; k = q; } } if (k > 0) { g[k] = 1; pile.push([i, k], [k, j]); } } return l.filter((_, i) => g[i]); };
    if (!coins.length) { const l = passe(q, true); return simple([...l, l[0]]).slice(0, -1); }
    const out = []; coins.forEach(([i, c], k) => { const [j0, e] = coins[(k + 1) % coins.length], j = j0 <= i ? j0 + n : j0; let l = [c]; for (let m = i + 4; m <= j - 4; m++) l.push(at(m)); l.push(e); let dr = l.length > 3; for (const v of l) { const L = Math.hypot(e[0] - c[0], e[1] - c[1]); if (L < 6 || Math.abs((v[0] - c[0]) * (e[1] - c[1]) - (v[1] - c[1]) * (e[0] - c[0])) / L > .55) { dr = false; break; } } out.push(...(dr ? [c] : simple(passe(l, false)).slice(0, -1))); });
    return out.length > 2 ? out : p;
  }
  // contours à mi-hauteur, au sous-pixel près ; on : masque de l'image
  function contours(img, on, smooth) {
    const P = 8, w = img.w + 2 * P, h = img.h + 2 * P, cv = couvre(img, on); let a = new Float32Array(w * h);
    for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) a[(y + P) * w + x + P] = cv[y * img.w + x];
    a = blur(a, w, h, .55);
    const next = new Map(), H = (x, y) => (y * w + x) * 2, V = (x, y) => (y * w + x) * 2 + 1;
    const T = { 1: [[3, 2]], 2: [[2, 1]], 3: [[3, 1]], 4: [[1, 0]], 6: [[2, 0]], 7: [[3, 0]], 8: [[0, 3]], 9: [[0, 2]], 11: [[0, 1]], 12: [[1, 3]], 13: [[1, 2]], 14: [[2, 3]] };
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
      const i = y * w + x, A = a[i], B = a[i + 1], Cc = a[i + w + 1], D = a[i + w], c = (A > .5) * 8 + (B > .5) * 4 + (Cc > .5) * 2 + (D > .5); if (!c || c === 15) continue;
      const e = [H(x, y), V(x + 1, y), H(x, y + 1), V(x, y)], mid = (A + B + Cc + D) / 4 > .5;
      const s = c === 5 ? (mid ? [[3, 0], [1, 2]] : [[3, 2], [1, 0]]) : c === 10 ? (mid ? [[0, 1], [2, 3]] : [[0, 3], [2, 1]]) : T[c];
      for (const [f, t] of s) next.set(e[f], e[t]);
    }
    const pt = e => { const i = e >> 1, x = i % w, y = i / w | 0, j = e & 1 ? i + w : i + 1, t = (.5 - a[i]) / (a[j] - a[i]); return e & 1 ? [x, y + t] : [x + t, y]; }, out = [];
    for (const s of [...next.keys()]) { if (!next.has(s)) continue; const p = []; let e = s; while (next.has(e)) { p.push(pt(e)); const n = next.get(e); next.delete(e); e = n; } if (p.length > 7) out.push(lisse(p, smooth * Math.max(img.w, img.h) / 640 * Math.sqrt(Math.max(1, (img.flou || 1) / 2)))); }
    let sum = 0; const R = out.map(p => { let q = p.map(([x, y]) => [(x - P) / img.h, 1 - (y - P) / img.h]); let s = 0; for (let i = 0, j = q.length - 1; i < q.length; j = i++) s += q[j][0] * q[i][1] - q[i][0] * q[j][1]; sum += s; return q; });
    return sum < 0 ? R.map(p => p.reverse()) : R;
  }
  // retouches : « x,y,rôle » ou « x0,y0,x1,y1,rôle » en fractions de l'image, séparées par des points-virgules ; rend le rôle de chaque morceau
  function rolesDe(img, roles, retouches) {
    const z = new Map(img.zones.map(z => [z.k, roles[z.k] || z.role])), R = img.morceaux.map(m => m.dehors ? (z.get(m.k) === 'off' ? 'off' : z.get(m.k)) : z.get(m.k) || 'off'), lettre = { l: 'light', d: 'dark', o: 'off' };
    for (const t of String(retouches || '').split(';')) { const v = t.split(','), r = lettre[v[v.length - 1]]; if (!r) continue; const n = v.slice(0, -1).map(Number); if (n.some(x => !(x >= 0 && x <= 1))) continue;
      if (n.length === 2) { const c = img.comp[Math.min(img.h - 1, Math.floor(n[1] * img.h)) * img.w + Math.min(img.w - 1, Math.floor(n[0] * img.w))]; if (!img.morceaux[c].dehors) R[c] = r; }
      else if (n.length === 4) img.morceaux.forEach((m, c) => { if (!m.dehors && m.b[0] >= n[0] * img.w && m.b[1] >= n[1] * img.h && m.b[2] <= n[2] * img.w && m.b[3] <= n[3] * img.h) R[c] = r; }); }
    return R;
  }
  // teinte : { numéro de zone: numéro de bobine } ; 0 = blanc
  function art(img, roles, smooth, retouches, teinte = {}) {
    const R = rolesDe(img, roles, retouches), n = img.w * img.h, mask = f => { const m = new Uint8Array(n); let t = 0; for (let i = 0; i < n; i++) if (f(R[img.comp[i]], img.id[i])) { m[i] = 1; t++; } return t ? m : null; }, trace = m => m ? contours(img, m, smooth) : [];
    const L = [...new Set(img.morceaux.filter((m, c) => R[c] === 'light').map(m => m.k))], light = L.map(k => ({ ps: trace(mask((r, z) => r === 'light' && z === k)), c: teinte[k] || 0 })).filter(p => p.ps.length);
    return { light: light.map(l => l.ps), teintes: light.map(l => l.c), all: trace(mask(r => r === 'light' || r === 'dark')), merged: light.length === 1 ? light[0].ps : trace(mask(r => r === 'light')) };
  }
  return { analyse, art, cadre, eclaire, rolesDe, lab };
})();
if (typeof module !== 'undefined') module.exports = Trace;
