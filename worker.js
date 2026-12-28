// Géométrie en arrière-plan : la page reste fluide pendant le calcul.
const surFil = typeof importScripts === 'function';
if (surFil) importScripts('vendor/opentype.min.js', 'vendor/clipper.js', 'vendor/earcut.min.js', 'geo.js', 'neon.js', 'bambu.js');
self.Atelier = (() => {
  const polices = new Map(); let dernier = null, profils = null;
  const police = async k => { if (!polices.has(k)) { const r = await fetch(`fonts/${k}.woff`); if (!r.ok) throw Error('police'); polices.set(k, opentype.parse(await r.arrayBuffer())); } return polices.get(k); };
  const tri = (o, trous) => { const plat = [], h = []; let n = o.length; for (const p of o) plat.push(p[0], p[1]); for (const t of trous) { h.push(n); n += t.length; for (const p of t) plat.push(p[0], p[1]); } const i = earcut(plat, h), r = []; for (let k = 0; k < i.length; k += 3) r.push([i[k], i[k + 1], i[k + 2]]); return r; };
  const lignes = new Map(), ligne = async k => { if (!lignes.has(k)) { const r = await fetch(`neon/${k}.json`); if (!r.ok) throw Error('police'); lignes.set(k, await r.json()); } return lignes.get(k); };
  async function traite(m) {
    if (m.neon) { // tube souple : le support seul s'imprime, la gaine ne sert qu'à l'aperçu
      const d = Neon.design(await ligne(m.o.font), m.texte, m.o); if (m.type !== 'mesure') dernier = null; if (d.miss.length || d.empty || !d.ok) return { ok: d.ok && !d.empty && !d.miss.length, miss: d.miss, empty: d.empty };
      if (m.type === 'mesure') return { ok: true, m: { neon: true, cm3: { body: d.cm3, white: 0 }, metres: d.metres, tubes: d.tubes.length, area: 0, n: d.n, w: 0, nt: 0, width: d.width, height: d.height } };
      dernier = { ...d, parts: d.parts.filter(p => !p.vue) }; const { parts, ...reste } = d;
      return { ...reste, cm3: { body: d.cm3, white: 0 }, parts: parts.map(p => { const q = Enseigne.mesh(p.B, tri); return { kind: p.kind, c: 0, i: p.i, pos: new Float32Array(q.pos), nor: new Float32Array(q.nor) }; }) };
    }
    if (m.type === 'dessin') {
      const d = Enseigne.design(m.o.art ? null : await police(m.o.font), m.texte, m.o); dernier = null;
      if (d.miss.length || d.empty || !d.parts.length || !d.ok) return { miss: d.miss, empty: d.empty || !d.parts?.length, ok: d.ok };
      dernier = d; const { miss, lost, width, height, depth, bounds, cable, pieces, n, litCut, keys, area, cm3, w, vis, visNon, visBesoin, btn, btnNon, btnBesoin, btnSort, btnXY, trouCable, nt, conseil } = d;
      return { ok: true, miss, lost, width, height, depth, bounds, cable, pieces, n, litCut, keys, area, cm3, w, vis, visNon, visBesoin, btn, btnNon, btnBesoin, btnSort, btnXY, trouCable, nt, conseil, parts: d.parts.map(p => { const q = Enseigne.mesh(p.B, tri); return { kind: p.kind, c: p.c || 0, i: p.i, pos: new Float32Array(q.pos), nor: new Float32Array(q.nor) }; }) };
    }
    if (m.type === 'mesure') { // seulement les quantités, sans toucher à la pièce en cours
      const d = Enseigne.design(m.o.art ? null : await police(m.o.font), m.texte, m.o); if (d.miss.length || d.empty || !d.parts.length || !d.ok) return { ok: false };
      return { ok: true, m: { cm3: d.cm3, area: d.area, n: d.n, w: d.w, nt: d.nt, width: d.width, height: d.height } };
    }
    if (m.type === 'bambu') {
      if (!dernier) throw Error('vide'); const ps = Enseigne.pieces(dernier, tri); if (ps.some(p => !p.ok)) return { ok: false };
      profils ||= await (async () => { const r = await fetch('bambu-a2l.json'); if (!r.ok) throw Error('profils'); return r.json(); })();
      return { ok: true, ...await Bambu.projet({ pieces: ps, nom: m.nom, corps: m.corps, teintes: m.teintes, w: dernier.w, fin: m.fin, seul: m.seul, profils }) };
    }
    if (m.type === 'export') {
      if (!dernier) throw Error('vide'); const w = m.quoi, corps = p => p.kind === 'base' || p.kind === 'black' || p.kind === 'white' || p.kind === 'teinte';
      return Enseigne.exportStep(dernier, m.nom, p => w === 'all' || (w === 'body' ? corps(p) : w === 'lid' || w === 'key' ? p.kind === w : p.i === +w[1] && (w[0] === 'b' ? corps(p) : p.kind === 'lid')), m.layout, m.corps, [.97, .97, .95], m.teintes);
    }
  }
  return { traite };
})();
if (surFil) onmessage = async e => { const { id, m } = e.data; try { const r = await Atelier.traite(m); postMessage({ id, r }, r.parts ? r.parts.flatMap(p => [p.pos.buffer, p.nor.buffer]) : r.data ? [r.data.buffer] : []); } catch (x) { postMessage({ id, err: String(x?.message || x) }); } };
