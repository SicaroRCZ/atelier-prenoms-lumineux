// Néons : un prénom tracé d'une seule ligne -> tubes souples, et le support à imprimer qui les tient.
// Repère : x vers la droite, y vers le haut, z = profondeur depuis le haut des parois (le tube dépasse en z négatif).
self.Neon = (() => {
  const { S, C, toC, area, offset, union, diff, inter, outers, bounds, loops, circle, polyline, build, close } = Enseigne.outils;
  const hyp = Math.hypot, long = p => { let l = 0; for (let i = 1; i < p.length; i++) l += hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; }, rd = v => Math.round(v * 1e4) / 1e4;
  const ferme = p => p.length > 8 && hyp(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 1.5;
  // un point tous les pas, bouts gardés
  function pas(p, d = 1) { const L = long(p), n = Math.max(1, Math.round(L / d)), r = [p[0]]; let i = 1, a = p[0], reste = L / n; while (r.length < n && i < p.length) { const b = p[i], l = hyp(b[0] - a[0], b[1] - a[1]); if (l < reste) { reste -= l; a = b; i++; } else { a = [a[0] + (b[0] - a[0]) * reste / l, a[1] + (b[1] - a[1]) * reste / l]; r.push(a); reste = L / n; } } r.push(p.at(-1)); return r; }
  function lisse(p, tours, ou) { const f = ferme(p), n = p.length; for (let t = 0; t < tours; t++) { const q = p; p = q.map((c, i) => { if (ou && !ou(i)) return c; if (!f && (i === 0 || i === n - 1)) return c; const a = q[i ? i - 1 : n - 2], b = q[i < n - 1 ? i + 1 : 1]; return [(a[0] + 2 * c[0] + b[0]) / 4, (a[1] + 2 * c[1] + b[1]) / 4]; }); } return p; }
  const dir = (p, i, k = 3) => { const a = p[Math.max(0, i - k)], b = p[Math.min(p.length - 1, i + k)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const angle = (u, v) => Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));

  // --- texte -> lignes, en millimètres ; height = hauteur d'une majuscule ---
  function ecris(F, texte, h, ecart = 0) {
    const cap = Math.max(...F.g.H.slice(1).flat().map(p => p[1])), k = h / cap, miss = [], r = []; let x = 0, avant = '', g = 0;
    for (const c of texte) {
      if (c === ' ') { x += (F.g.o?.[0] || 500) * .55; avant = ''; continue; } const G = F.g[c]; if (!G) { miss.push(c); continue; }
      if (avant) x += (F.k[avant + c] || 0); for (const l of G.slice(1)) r.push(Object.assign(l.map(([a, b]) => [(a + x) * k + g * ecart, b * k]), { n: g })); x += G[0]; avant = c; g++;
    }
    return { lignes: r, miss, k };
  }
  // les lettres attachées se suivent : le bout de l'une continue dans la suivante
  function attache(l, k) {
    const pres = 55 * k, fin = 190 * k; let fait = true;
    while (fait) {
      fait = false;
      boucle: for (const a of l) for (const b of l) {
        if (a === b || a.n === b.n || Math.abs(a.n1 - b.n0) > 1 && Math.abs(a.n0 - b.n1) > 1 || ferme(a.p) || ferme(b.p) || a.p.length < 8 || b.p.length < 8) continue;
        for (const ra of [0, 1]) for (const rb of [0, 1]) {
          const A = ra ? [...a.p].reverse() : a.p, B = rb ? [...b.p].reverse() : b.p, e = A.at(-1), u = dir(A, A.length - 1, 6); let m = pres, j = -1; for (let i = 0; i < B.length - 6 && i <= fin && i < B.length * .45; i++) { const d = hyp(B[i][0] - e[0], B[i][1] - e[1]); if (d < m) { m = d; j = i; } }
          if (j < 0 || angle(u, dir(B, j, 5)) > .75) continue; if (m > 2) { const v = [(B[j][0] - e[0]) / m, (B[j][1] - e[1]) / m]; if (angle(u, v) > 1.2 && m > 12 * k) continue; }
          let p = pas([...A, ...B.slice(j)]); const c = A.length; p = lisse(p, 12, i => Math.abs(i - c) < 14); l.splice(l.indexOf(a), 1); l.splice(l.indexOf(b), 1, { p, n0: Math.min(a.n0, b.n0), n1: Math.max(a.n1, b.n1) }); fait = true; break boucle;
        }
      }
    } return l;
  }
  // angle trop vif : le tube est coupé ; angle doux : arrondi au rayon que la gaine accepte
  function plie(p, R, mini) {
    p = lisse(pas(p), 2); const f = ferme(p), n = p.length, coupes = [], dt = i => angle(dir(p, i - 5, 2), dir(p, i + 5, 2));
    if (long(p) > mini * 1.4) for (let i = 8; i < n - 8; i++) { const t = dt(i); if (t > 1.62 && (!coupes.length || i - coupes.at(-1)[0] > 14)) coupes.push([i, t]); else if (t > 1.62 && t > coupes.at(-1)[1]) coupes[coupes.length - 1] = [i, t]; }
    let l = [], a = 0; for (const [i] of coupes) { l.push(p.slice(a, i + 1)); a = i; } l.push(p.slice(a)); if (f && l.length > 1) { l[l.length - 1] = [...l.at(-1), ...l[0].slice(1)]; l.shift(); }
    return l.map(q => { for (let t = 0; t < 14; t++) { const m = q.length, vif = q.map((_, i) => i > 3 && i < m - 4 && rayon(q, i) < R), z = q.map((_, i) => vif.slice(Math.max(0, i - 4), i + 5).some(Boolean)); if (!vif.some(Boolean)) break; q = pas(lisse(q, 4, i => z[i])); } return q; });
  }
  function rayon(p, i, k = 4) { const a = p[Math.max(0, i - k)], b = p[i], c = p[Math.min(p.length - 1, i + k)], x = hyp(b[0] - a[0], b[1] - a[1]), y = hyp(c[0] - b[0], c[1] - b[1]), z = hyp(c[0] - a[0], c[1] - a[1]), s = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; return s < 1e-6 ? 1e6 : x * y * z / 4 / s; }

  // --- deux tubes ne peuvent pas se croiser : le deuxième s'arrête contre le premier ---
  function pose(l, w, mini) {
    const cases = new Map(), T = 8, lim = w / 2 + .5, met = (x, y, o) => { const k = Math.floor(x / T) * 65536 + Math.floor(y / T); if (!cases.has(k)) cases.set(k, []); cases.get(k).push([x, y, ...o]); };
    const pris = (x, y, n, i) => { const X = Math.floor(x / T), Y = Math.floor(y / T); for (let a = X - 1; a < X + 2; a++) for (let b = Y - 1; b < Y + 2; b++) for (const q of cases.get(a * 65536 + b) || []) if (hyp(q[0] - x, q[1] - y) < lim && (q[2] !== n || Math.abs(q[3] - i) > w * 2.6 && Math.abs(q[3] - i) < q[4])) return true; return false; };
    const tubes = []; let perdu = 0; const pertes = new Set();
    l.forEach((p, n) => {
      const f = ferme(p), m = p.length, tourC = f ? m - w * 2.6 : 1e9; let r = [], debut = true; const fins = [];
      const clos = libre => { if (r.length > 1) fins.push({ p: r, a: debut, b: libre }); r = []; debut = false; };
      for (let i = 0; i < m; i++) { const [x, y] = p[i], [u, v] = dir(p, i, 2), h = w / 2 - .4, b = pris(x, y, n, i) || pris(x - v * h, y + u * h, n, i) || pris(x + v * h, y - u * h, n, i); if (b) { if (r.length) clos(false); debut = false; } else { r.push(p[i]); met(x, y, [n, i, tourC]); } }
      clos(true);
      for (const e of fins) {
        let L = long(e.p); if (L < 6) { if (long(p) >= 6 && L > 3) perdu += 0; continue; }
        if (L < mini + 1 && !f && (e.a || e.b) && L >= mini * .45) { const d = Math.ceil(mini + 1 - L), q = e.b ? e.p : [...e.p].reverse(), u = dir(q, q.length - 1, 4), z = q.at(-1); let libre = true; const plus = []; for (let k = 1; k <= d; k++) { const x = z[0] + u[0] * k, y = z[1] + u[1] * k; if (pris(x, y, n, 1e9)) { libre = false; break; } plus.push([x, y]); } if (libre) { e.p = [...q, ...plus]; plus.forEach(([x, y]) => met(x, y, [n, 1e6, 1e9])); L = long(e.p); } }
        if (L < mini) { perdu += L; pertes.add(p); continue; } tubes.push(e.p);
      }
    });
    return { tubes, perdu, pertes };
  }
  function trace(F, texte, o, vite) {
    const { lignes, miss, k } = ecris(F, texte, o.height, o.spacing || 0); if (miss.length || !lignes.length) return { miss, empty: true };
    const w = o.gaineL, mini = o.coupe; let l = [], petits = [];
    for (const q of lignes) { // points et accents : allongés jusqu'à une longueur de coupe
      const L = long(q); if (L < 14 * k && q.length > 1 && !(Math.max(...q.map(p => p[1])) > 480 * k)) continue;
      const seul = !lignes.some(r => r !== q && q.some(a => r.some((b, i) => i && dseg(a, r[i - 1], b) < 30 * k)));
      if (seul && L < mini + 2) { let [a, b] = [q[0], q.at(-1)]; if (a[1] > b[1]) [a, b] = [b, a]; let u = [b[0] - a[0], b[1] - a[1]], m = hyp(...u); u = m < 30 * k || ferme(q) ? [.26, .966] : [u[0] / m, u[1] / m]; const z = mini + 2; petits.push({ p: pas([a, [a[0] + u[0] * z, a[1] + u[1] * z]]), n0: q.n, n1: q.n, seul: true }); }
      else l.push({ p: pas(q), n0: q.n, n1: q.n });
    }
    l.forEach(e => { e.n = e.n0 === e.n1 ? e.n0 : -1; }); l = attache(l, k); let brins = l.flatMap(e => plie(e.p, o.rayon, mini)).filter(p => p.length > 3).sort((a, b) => long(b) - long(a)); brins.push(...petits.map(e => e.p));
    let r = pose(brins, w, mini); for (let t = 0; t < (vite ? 3 : 14) && r.perdu > 1; t++) { let mieux = null; for (const p of [...r.pertes].slice(0, 6)) { const e = [p, ...brins.filter(q => q !== p)], v = pose(e, w, mini); if (v.perdu < r.perdu - 1 && (!mieux || v.perdu < mieux.v.perdu)) mieux = { e, v }; } if (!mieux) break; brins = mieux.e; r = mieux.v; }
    const total = brins.reduce((a, p) => a + long(p), 0); let serre = 1e9; for (const p of r.tubes) for (let i = 4; i < p.length - 4; i++) serre = Math.min(serre, rayon(p, i)); return { miss, tubes: r.tubes, perdu: r.perdu / total, serre, k };
  }
  const dseg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return hyp(p[0] - a[0] - t * x, p[1] - a[1] - t * y); };
  const corde = (ls, d, bout) => { const o = new C.ClipperOffset(2, 12), r = []; o.AddPaths(ls.map(p => p.map(([x, y]) => ({ X: Math.round(x * S), Y: Math.round(y * S) }))), C.JoinType.jtRound, C.EndType[bout]); o.Execute(r, d * S); return C.Clipper.CleanPolygons(r, 10).filter(p => p.length > 2); };
  const simple = (p, e) => { if (p.length < 3) return p; const a = p[0], b = p.at(-1); let m = 0, j = 0; p.forEach((q, i) => { const d = dseg(q, a, b); if (d > m) { m = d; j = i; } }); return m > e ? [...simple(p.slice(0, j + 1), e).slice(0, -1), ...simple(p.slice(j), e)] : [a, b]; };
  const dedans = (ps, x, y) => { let c = false; const X = x * S, Y = y * S + .5; for (const p of ps) for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].Y > Y) !== (p[j].Y > Y) && X < (p[j].X - p[i].X) * (Y - p[i].Y) / (p[j].Y - p[i].Y) + p[i].X) c = !c; return c; };

  // --- chemin des fils au dos, sans sortir du support ---
  function chemins(O, liens, sortie) {
    const G = 2.5, b = bounds(O), nx = Math.ceil((b[2] - b[0]) / G) + 5, ny = Math.ceil((b[3] - b[1]) / G) + 5, X = i => b[0] + (i - 2) * G, Y = j => b[1] + (j - 2) * G, sur = offset(O, -6), z = new Uint8Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z[j * nx + i] = dedans(sur, X(i), Y(j)) ? 1 : dedans(O, X(i), Y(j)) ? 2 : 0;
    const usage = new Uint8Array(nx * ny), V = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    const va = (a, fini, bas) => {
      const D = new Float64Array(nx * ny).fill(1e9), P = new Int32Array(nx * ny).fill(-1), tas = [], s0 = Math.round((a[1] - Y(0)) / G) * nx + Math.round((a[0] - X(0)) / G); D[s0] = 0;
      const push = (d, i) => { tas.push([d, i]); let c = tas.length - 1; while (c) { const p = c - 1 >> 1; if (tas[p][0] <= tas[c][0]) break; [tas[p], tas[c]] = [tas[c], tas[p]]; c = p; } }, pop = () => { const t = tas[0], l = tas.pop(); if (tas.length) { tas[0] = l; let c = 0; for (;;) { let m = c; for (const q of [2 * c + 1, 2 * c + 2]) if (q < tas.length && tas[q][0] < tas[m][0]) m = q; if (m === c) break; [tas[m], tas[c]] = [tas[c], tas[m]]; c = m; } } return t; };
      push(0, s0); while (tas.length) { const [d, i] = pop(); if (d > D[i]) continue; const x = i % nx, y = i / nx | 0; if (fini(x, y, z[i])) { const r = []; for (let c = i; c >= 0; c = P[c]) r.push([X(c % nx), Y(c / nx | 0)]); return r.reverse(); } for (const [u, v, l] of V) { const p = x + u, q = y + v; if (p < 0 || q < 0 || p >= nx || q >= ny) continue; const j = q * nx + p; if (!z[j] && !bas) continue; const e = d + l * (z[j] === 1 ? 1 : 6) * (usage[j] ? 1.6 : 1) + (bas && v > 0 ? 3 : 0); if (e < D[j]) { D[j] = e; P[j] = i; push(e, j); } } } return null;
    };
    const r = []; for (const [a, c] of liens) { if (hyp(a[0] - c[0], a[1] - c[1]) < 4) { r.push([a, c]); continue; } const i = Math.round((c[0] - X(0)) / G), j = Math.round((c[1] - Y(0)) / G), p = va(a, (x, y) => x === i && y === j); if (!p) return null; for (const [x, y] of p) usage[Math.round((y - Y(0)) / G) * nx + Math.round((x - X(0)) / G)] = 1; r.push(simple([a, ...p.slice(1, -1), c], 1.6)); }
    const s = va(sortie, (x, y, v) => !v, true); if (s) { const p = simple([sortie, ...s.slice(1)], 1.6), a = p.at(-2), e = p.at(-1), l = hyp(e[0] - a[0], e[1] - a[1]) || 1; p.push([e[0] + (e[0] - a[0]) / l * 8, e[1] + (e[1] - a[1]) / l * 8]); r.push(p); } return r;
  }
  // relie les tubes les uns après les autres, au plus court
  function ordre(tubes) {
    let best = null, bl = 1e18; const n = tubes.length, d = (a, b) => hyp(a[0] - b[0], a[1] - b[1]);
    for (let dep = 0; dep < Math.min(n, 4); dep++) for (const inv of [0, 1]) { const reste = [...tubes].sort((a, b) => Math.min(...a.map(p => p[0])) - Math.min(...b.map(p => p[0]))), t = reste.splice(dep, 1)[0], r = [inv ? [...t].reverse() : t]; let l = 0; while (reste.length) { const e = r.at(-1).at(-1); let m = 1e9, k = 0, v = 0; reste.forEach((q, i) => { const a = d(e, q[0]), b = d(e, q.at(-1)); if (a < m) { m = a; k = i; v = 0; } if (b < m) { m = b; k = i; v = 1; } }); const q = reste.splice(k, 1)[0]; r.push(v ? [...q].reverse() : q); l += m; } if (l < bl) { bl = l; best = r; } }
    return best;
  }
  const rect = (a, b, c, d, r) => { if (!r) return toC([[[a, b], [c, b], [c, d], [a, d]]]); return offset(toC([[[a + r, b + r], [c - r, b + r], [c - r, d - r], [a + r, d - r]]]), r); };

  function design(F, texte, o) {
    let D = null; const t0 = o.essai ? { miss: [], tubes: [tubeEssai()], perdu: 0, serre: 1e9 } : trace(F, texte, o); for (const dec of [0, .137, .291, -.173, .411, -.337]) { D = compute(t0, o, dec); if (D.miss.length || D.empty || D.ok && !D.tiny) break; }
    if (D.ok && !D.empty && !D.miss.length && (D.perdu > .02 || D.serre < o.rayon * .72)) { for (let h = Math.ceil((o.height + 1) / 10) * 10, e = 0; h <= 400 && e < 9; h += e < 4 ? 10 : 30, e++) { const t = trace(F, texte, { ...o, height: h }, true); if (t.perdu <= .02 && t.serre >= o.rayon * .72) { D.conseil = h; break; } } } return D;
  }
  function compute(t, o, dec) {
    const miss = t.miss; if (t.empty || !t.tubes.length) return { miss, empty: true, parts: [], ok: true };
    const w = o.gaineL, jeu = o.jeu, mur = o.mur, hw = rd(o.gaineH * o.tenue / 100), f = 2.4, g = 4, lev = 1.6, tubes = ordre(t.tubes), H = rd(hw + f + g);
    let Cn = corde(tubes, w / 2 + jeu / 2, 'etOpenRound'); Cn = close(union(Cn), mur / 2); const W = union(offset(Cn, mur)), b0 = bounds(W); let O;
    if (o.support === 'contour') { O = []; for (const r of [18, 28, 42, 62, 90, 125]) { O = outers(offset(offset(outers(offset(offset(W, o.marge + r), -r)), -7), 7)); if (O.length === 1 && !diff(offset(W, 1.5), O).length) break; } if (diff(offset(W, 1.5), O).length) O = outers(union(O, offset(W, o.marge))); }
    else { const m = o.marge + 4, h = b0[3] - b0[1] + 2 * m, r = o.support === 'pilule' ? h / 2 - .5 : 12, e = o.support === 'pilule' ? h * .22 : 0; O = rect(b0[0] - m - e, b0[1] - m, b0[2] + m + e, b0[3] + m, Math.min(r, (b0[2] - b0[0] + 2 * m) / 2 - .5)); if (diff(offset(W, 2), O).length) O = outers(union(O, offset(W, o.marge))); }
    const pieces = O.length; if (pieces > 1) O = outers(union(O)); const bO = bounds(O), width = bO[2] - bO[0], height = bO[3] - bO[1];
    // trous et rainures des fils
    const rT = Math.min(3, w / 2 - .35), bouts = [], met = p => { if (!bouts.some(q => hyp(p[0] - q[0], p[1] - q[1]) < .8)) bouts.push(p); }; tubes.forEach((p, i) => { met(p[0]); if (i < tubes.length - 1) met(p.at(-1)); });
    const liens = tubes.slice(1).map((p, i) => [tubes[i].at(-1), p[0]]), ch = chemins(O, liens, tubes[0][0]) || [], fils = ch.reduce((a, p) => a + long(p), 0);
    const trous = close(union(toC(bouts.map(([x, y]) => Array.from({ length: 36 }, (_, i) => [x + dec + rT * Math.cos(i * Math.PI / 18), y + rT * Math.sin(i * Math.PI / 18)])))), .7).filter(p => area(p) > 0 || area(p) < -12); let rain = ch.length ? close(union(corde(ch.map(p => p.map(([x, y]) => [x + dec * .7, y + dec * .4])), 3.5, 'etOpenRound')), 1) : [];
    { const m = outers(diff(O, union(trous, rain))).filter(p => area(p) < 15); if (m.length) rain = union(rain, offset(m, .3)); } // pas d'éclat isolé entre deux rainures
    // découpe pour le plateau : tenons en queue d'aronde, le morceau de droite se pose par-dessus
    const util = o.bed - 8.5, LT = 11; let n = Math.max(1, Math.ceil((width - LT) / (util - LT) - 1e-6)); const regions = [], xs = [], plan = x => rect(-4000, bO[1] - 60, x, bO[3] + 60, 0), Ov = O.map(p => p.map(q => ({ X: q.Y, Y: q.X }))); let coupeOk = true, av = null, net = true;
    const tenons = x => { // place des tenons le long de la coupe
      const ys = Enseigne.outils.rowHits(Ov, x).sort((a, b) => a - b), r = [];
      for (let k = 0; k + 1 < ys.length; k += 2) { const a = ys[k], L = ys[k + 1] - a, m = Math.max(1, Math.min(3, Math.floor(L / 55))); for (let q = 0; q < m; q++) for (const [c, e, l] of [[5, 8.5, 11], [3.4, 5.6, 9]]) { const y0 = a + L * (q + .5) / m, t = Math.max(0, L / m / 2 - e - 2); let by = null, bc = 60; for (let y = y0 - t; y <= y0 + t + .1; y += 2) { let s = Math.abs(y - y0) * .1; if (![[-2, -c - 2.5], [-2, c + 2.5], [l + 2.5, -e - 2], [l + 2.5, e + 2]].every(([u, v]) => dedans(O, x + u, y + v))) continue; for (const [u, v] of bouts) if (Math.abs(u - x - l / 2) < l / 2 + 6 && Math.abs(v - y) < e + 4) s += 20; for (const p of tubes) for (const [u, v] of p) if (u > x - 2 && u < x + l + 2 && Math.abs(Math.abs(v - y) - e + 1) < 4) s += .4; if (s < bc) { bc = s; by = y; } } if (by !== null) { r.push([[x - 1, by - c], [x + l, by - e], [x + l, by + e], [x - 1, by + c]]); break; } } } return r;
    };
    for (let essai = n > 1 ? 0 : 2; essai < 2; essai++) { // un morceau de plus si aucune coupe n'est nette
    regions.length = xs.length = 0; coupeOk = net = true; av = null; for (let i = 1; i < n; i++) {
      const vise = bO[0] + width * i / n, lo = Math.max(bO[2] - (n - i) * (util - LT) - (i === n - 1 ? LT : 0), vise - 90), hi = Math.min((i > 1 ? xs[i - 2] : bO[0]) + util - LT, vise + 90), essais = [];
      for (let x = lo + .4; x <= hi - .4; x += 1.5) { let c = Math.abs(x - vise) * .05; for (const p of tubes) for (let j = 0; j + 1 < p.length; j++) if (Math.abs(p[j][0] - x) < 6) c += Math.abs(p[j + 1][0] - p[j][0]) < .5 ? 3 : .15; for (const [a] of bouts) if (Math.abs(a - x) < 12) c += 14; essais.push([c, x]); }
      if (!essais.length) essais.push([0, Math.min(hi, Math.max(lo, vise))]); essais.sort((a, b) => a[0] - b[0]); const seul = (x, T) => { const P = union(plan(x), toC(T)), g = inter(O, offset(P, -.1)); return big(av ? diff(g, av) : g) < 2 && big(diff(O, offset(P, .1))) < 2; };
      const vus = [], bon = essais.find(e => { if (vus.length > 11 || vus.some(v => Math.abs(v - e[1]) < 4)) return false; const T = tenons(e[1]); if (!T.length) return false; vus.push(e[1]); return seul(e[1], T); }); if (!bon) net = false; const x = (bon || essais.find(e => tenons(e[1]).length) || essais[0])[1] + dec * .3, T = tenons(x); xs.push(x); if (!T.length) coupeOk = false; const P = T.length ? union(plan(x), toC(T)) : plan(x); av = P; regions.push([offset(P, -.1), offset(P, .1)]);
    } if (net || essai) break; n++; }
    // accroches murales : deux trous de serrure, en haut
    const clefs = []; if (o.mural) { const zone = diff(diff(diff(offset(O, -4), offset(rain, 2)), offset(trous, 2)), xs.length ? xs.flatMap(x => rect(x - 4, bO[1] - 9, x + 16, bO[3] + 9, 0)) : []), ok = offset(diff(zone, []), -5.2), lieu = (x0, x1, vers) => { let m = null, s = -1e9; for (let y = bO[3]; y > bO[1]; y -= 2) for (let x = x0; x <= x1; x += 3) { const v = y * 1.0 - Math.abs(x - vers) * .35; if (v > s && dedans(ok, x, y) && dedans(ok, x, y - 5) && dedans(ok, x, y - 10)) { s = v; m = [x, y]; } } return m; }; const a = lieu(bO[0], bO[0] + width * .42, bO[0] + width * .2), b = lieu(bO[0] + width * .58, bO[2], bO[0] + width * .8); if (a && b) { const y = Math.min(a[1], b[1]); for (const c of [a, b]) { const e = [c[0], y]; clefs.push(dedans(ok, ...e) && dedans(ok, e[0], y - 5) && dedans(ok, e[0], y - 10) ? e : c); } } }
    const kT = clefs.flatMap(([x, y]) => corde([[[x + .031, y], [x + .031, y - 9]]], 4.6, 'etOpenRound')), kF = clefs.flatMap(([x, y]) => union(corde([[[x + .031, y], [x + .031, y - 9]]], 2.2, 'etOpenRound'), loopsCercle(x + .031, y - 9, 4.4)));
    const D = { miss, ok: true, tiny: false, empty: false, neon: true, perdu: t.perdu, serre: t.serre, width, height, depth: H, bounds: bO, n, pieces, coupeOk, mural: clefs.length, clefs, fils: Math.ceil(fils), parts: [], area: 0, tubes: tubes.map(p => ({ l: long(p), u: Math.floor((long(p) + .01) / o.coupe) * o.coupe })), traces: tubes.map(p => simple(p, .25).map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10])), dos: ch, bouts, xs, w: .2, nt: 0 };
    const G = (gr, ps, cut) => loops(ps).map(L => ({ g: gr, L, cut })), cR = [...G('T', trous, true), ...G('G', rain, true), ...G('K', kT, true), ...G('k', kF, true)], cO = [...G('O', O), ...G('W', W), ...G('C', Cn)], tub = corde(tubes, w / 2, 'etOpenButt'), sort = rd(o.gaineH - hw), cTu = [...G('U', union(tub)), ...G('u', union(offset(union(tub), -.9)))];
    for (let i = 0; i < n; i++) {
      const lim = [...(i < n - 1 ? G('r', regions[i][0], true) : []), ...(i ? G('l', regions[i - 1][1], true) : [])], la = q => (i === n - 1 || q('r')) && (!i || !q('l')), z1 = rd(hw + f), z2 = rd(H - lev);
      const fait = (kind, name, curves, layers) => { const p = { kind, i, name, curves, layers }; p.B = build(p); if (!p.B.ok) D.ok = false; if (p.B.tiny) D.tiny = true; D.parts.push(p); return p; };
      fait('base', `Support${n > 1 ? ` ${i + 1}` : ''}`, [...cO, ...cR, ...lim], [{ z0: 0, z1: hw, f: q => la(q) && q('W') && !q('C') && !q('T') }, { z0: hw, z1, f: q => la(q) && q('O') && !q('T') }, { z0: z1, z1: z2, f: q => la(q) && q('O') && !q('T') && !q('G') && !q('K') }, { z0: z2, z1: H, f: q => la(q) && q('O') && !q('T') && !q('G') && !q('k') }]);
      const v = { kind: 'white', i, name: 'Gaine', curves: [...cTu, ...lim], layers: [{ z0: -sort, z1: rd(1 - sort), f: q => la(q) && q('u') }, { z0: rd(1 - sort), z1: rd(hw - .1), f: q => la(q) && q('U') }], vue: true }; v.B = build(v); D.parts.push(v);
    }
    const B = D.parts.filter(p => !p.vue); D.cm3 = B.reduce((a, p) => a + p.B.vol, 0) / 1000; D.metres = D.tubes.reduce((a, q) => a + q.l, 0) / 1000; D.maxPart = Math.max(...B.map(p => p.B.box[2] - p.B.box[0])); D.haut = Math.max(...B.map(p => p.B.box[3] - p.B.box[1])); D.morceaux = B.reduce((a, p) => a + p.B.bodies.length, 0); return D;
  }
  const big = ps => outers(ps).filter(p => area(p) > .4).length;
  // morceau d'essai : 35 mm droits, puis un quart de tour de 16 mm de rayon
  const tubeEssai = () => { const p = []; for (let x = 0; x <= 35; x++) p.push([x, 0]); for (let a = 1; a <= 25; a++) p.push([35 + 16 * Math.sin(a * Math.PI / 50), 16 - 16 * Math.cos(a * Math.PI / 50)]); return p; };
  const loopsCercle = (x, y, r) => toC([Array.from({ length: 48 }, (_, i) => [x + r * Math.cos(i * Math.PI / 24), y + r * Math.sin(i * Math.PI / 24)])]);
  return { design, ecris, trace };
})();
