// Projet Bambu Studio (.3mf) : pièces posées sur les plateaux, filaments et réglages déjà choisis.
// bambu-a2l.json contient les profils A2L 0,4 mm exportés par Bambu Studio 2.9.2.
self.Bambu = (() => {
  const LARGE = 330, PROF = 320, MARGE = 4, ECART = 8, PAS = 1.2, TOUR = 48; // plateau A2L, distance entre plateaux, place de la tour de purge
  const xml = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), n4 = v => +v.toFixed(4);
  const boite = ps => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of ps) for (const s of p.v) for (let k = 0; k < 3; k++) { if (s[k] < b[k]) b[k] = s[k]; if (s[k] > b[k + 3]) b[k + 3] = s[k]; } return b; };
  // range des objets en lignes, du fond du plateau vers l'avant ; rend des plateaux
  function range(objets, garde) {
    const plats = []; let p = null, x = 0, y = 0, h = 0;
    for (const o of [...objets].sort((a, b) => b.d - a.d)) {
      const neuf = () => { p = { objets: [], bas: PROF - MARGE }; plats.push(p); x = MARGE; y = PROF - MARGE; h = 0; }; if (!p) neuf();
      if (x > MARGE && x + o.l > LARGE - MARGE + .01) { x = MARGE; y -= h + ECART; h = 0; } if (p.objets.length && y - o.d < garde) neuf();
      p.objets.push({ o, x: x + o.l / 2, y: y - o.d / 2 }); x += o.l + ECART; h = Math.max(h, o.d); p.bas = Math.min(p.bas, y - o.d);
    }
    for (const q of plats) { // au centre : l'A2L y chauffe plus vite ; la tour de purge garde sa place devant
      const g = Math.min(...q.objets.map(e => e.x - e.o.l / 2)), d = Math.max(...q.objets.map(e => e.x + e.o.l / 2)), dx = (LARGE - g - d) / 2, haut = Math.max(...q.objets.map(e => e.y + e.o.d / 2)), dy = Math.max(garde - q.bas, PROF / 2 - (haut + q.bas) / 2); for (const e of q.objets) { e.x += dx; e.y += dy; } q.bas += dy;
    }
    return plats;
  }
  const crcT = Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? i >>> 1 ^ 0xEDB88320 : i >>> 1; return i >>> 0; });
  async function zip(fichiers) {
    const enc = new TextEncoder(), morceaux = [], table = []; let pos = 0; const u = (n, v) => { const a = []; for (let i = 0; i < n; i++) a.push(v / 2 ** (8 * i) & 255); return a; };
    for (const [nom, texte] of fichiers) {
      const brut = enc.encode(texte), n = enc.encode(nom); let c = 0xFFFFFFFF; for (const b of brut) c = crcT[(c ^ b) & 255] ^ c >>> 8; c = (c ^ 0xFFFFFFFF) >>> 0; let data = brut, m = 0;
      try { data = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); m = 8; } catch { /* navigateur ancien : sans compression */ }
      const e = [...u(2, 20), ...u(2, 0x800), ...u(2, m), ...u(2, 0), ...u(2, 0x5921), ...u(4, c), ...u(4, data.length), ...u(4, brut.length), ...u(2, n.length), ...u(2, 0)];
      morceaux.push(new Uint8Array([0x50, 0x4b, 3, 4, ...e]), n, data); table.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u(2, 20), ...e, ...u(2, 0), ...u(2, 0), ...u(2, 0), ...u(4, 0), ...u(4, pos)]), n); pos += 30 + n.length + data.length;
    }
    const t = table.reduce((a, b) => a + b.length, 0), fin = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u(2, fichiers.length), ...u(2, fichiers.length), ...u(4, t), ...u(4, pos), 0, 0]), r = new Uint8Array(pos + t + 22); let k = 0;
    for (const b of [...morceaux, ...table, fin]) { r.set(b, k); k += b.length; } return r;
  }
  const uuid = (a, b) => `${a.toString(16).padStart(8, '0')}-${b.toString(16).padStart(4, '0')}-4a70-8e1d-6174656c6965`;

  // pieces : Enseigne.pieces() ; w : épaisseur de la partie à deux couleurs
  async function projet({ pieces, nom, corps, w, fin, profils, seul, teintes = [] }) {
    const objets = [], n = Math.max(...pieces.map(p => p.i)) + 1, no = i => n > 1 ? ` ${i + 1}` : '';
    for (let i = 0; i < n; i++) { const ps = pieces.filter(p => p.i === i && (p.kind === 'black' || p.kind === 'white' || p.kind === 'teinte')); if (ps.length) objets.push({ nom: `${nom}, corps${no(i)}`, ps, bi: true }); }
    for (const p of pieces) if (p.kind === 'lid' || p.kind === 'key') objets.push({ nom: p.kind === 'lid' ? `${nom}, couvercle${no(p.i)}` : p.nom, ps: [p], bi: false });
    for (const p of pieces) if (p.kind === 'base') objets.push({ nom: `${nom}, support${no(p.i)}`, ps: [p], bi: false, creux: true });
    const util = [...new Set(pieces.filter(p => p.kind === 'teinte').map(p => p.c))].sort(); // bobines vraiment utilisées
    let id = 1; for (const o of objets) { const b = boite(o.ps); o.c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, b[2]]; o.l = b[3] - b[0]; o.d = b[4] - b[1]; o.parts = o.ps.map(p => ({ p, id: id++, filament: p.kind === 'white' ? 2 : p.kind === 'teinte' ? 3 + util.indexOf(p.c) : 1 })); o.id = id++; }
    const haut = Math.max(0, ...objets.filter(o => o.bi).map(o => o.d)), tour = haut + TOUR + 2 * MARGE <= PROF;
    // tout ensemble si ça tient ; la tour de purge veut alors les mêmes couches pour toutes les pièces
    const un = seul ? range(objets, tour ? TOUR : MARGE) : [], ensemble = un.length === 1;
    const plats = ensemble ? [{ ...un[0], bi: true, tout: true }] : [...range(objets.filter(o => o.bi), tour ? TOUR : MARGE).map(p => ({ ...p, bi: true })), ...range(objets.filter(o => !o.bi), MARGE)], cols = Math.ceil(Math.sqrt(plats.length) - 1e-9);
    const ordre = []; plats.forEach((p, k) => p.objets.forEach(e => ordre.push({ ...e, k, ox: e.x + k % cols * LARGE * PAS, oy: e.y - Math.floor(k / cols) * PROF * PAS })));

    const reg = { ...profils.base, ...(fin ? profils.fin : {}) }, change = { wall_loops: '3', seam_position: 'back', brim_type: 'no_brim', enable_prime_tower: tour && objets.some(o => o.bi) ? '1' : '0' };
    const diff = Object.keys(change).filter(k => reg[k] !== change[k]); Object.assign(reg, change); reg.different_settings_to_system = [diff.join(';'), '', '', ''];
    const clair = [1, 3, 5].reduce((a, i, j) => a + parseInt(corps.slice(i, i + 2), 16) * [.3, .59, .11][j], 0) > 140;
    const nf = Math.max(2, ...objets.flatMap(o => o.parts.map(q => q.filament))), bob = [corps, '#FFFFFF', ...util.map(c => teintes[c - 1] || '#FFFFFF')].map(c => c.toUpperCase()), lum = c => [1, 3, 5].reduce((a, i, j) => a + parseInt(c.slice(i, i + 2), 16) * [.3, .59, .11][j], 0);
    if (nf > 2) for (const k of profils.fil) if (Array.isArray(reg[k])) { const u = reg[k].length / 2; reg[k] = Array.from({ length: nf * u }, (_, i) => reg[k][i % u]); }
    if (nf > 2) { reg.different_settings_to_system = [diff.join(';'), ...Array(nf + 1).fill('')]; reg.inherits_group = Array(nf + 2).fill(''); reg.filament_self_index = bob.map((_, i) => String(i + 1)); }
    // purge : beaucoup pour passer du foncé au clair, moins dans l'autre sens
    const purge = (a, b) => a === b ? 0 : bob.length === 2 ? (a ? 200 : clair ? 300 : 620) : Math.round(Math.min(620, 220 + Math.max(0, lum(bob[b]) - lum(bob[a])) * 1.75) / 10) * 10;
    Object.assign(reg, { filament_colour: bob, filament_multi_colour: bob, flush_volumes_matrix: bob.flatMap((_, a) => bob.map((_, b) => String(purge(a, b)))), flush_volumes_vector: Array(nf * 2).fill('140'), curr_bed_type: 'Textured PEI Plate', wipe_tower_x: plats.map(() => '20'), wipe_tower_y: plats.map(() => '6') });

    const model = (id, m, c) => `  <object id="${id}" p:UUID="${uuid(id, 1)}" type="model">\n   <mesh>\n    <vertices>\n${m.v.map(p => `     <vertex x="${n4(p[0] - c[0])}" y="${n4(p[1] - c[1])}" z="${n4(p[2] - c[2])}"/>`).join('\n')}\n    </vertices>\n    <triangles>\n${m.t.map(t => `     <triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join('\n')}\n    </triangles>\n   </mesh>\n  </object>\n`;
    const tete = '<?xml version="1.0" encoding="UTF-8"?>\n', ouvre = tete + '<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p">\n';
    const rel = l => `${tete}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n${l.map((t, i) => ` <Relationship Target="${t}" Id="rel-${i + 1}" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>\n`).join('')}</Relationships>`, chemin = o => `/3D/Objects/object_${o.id}.model`;
    const jour = new Date().toISOString().slice(0, 10), meta = (k, v) => `<metadata key="${k}" value="${xml(v)}"/>`, propre = objet => objet.bi ? '' : objet.creux ? `    ${meta('layer_height', '0.2')}\n` : `${ensemble ? '' : `    ${meta('layer_height', '0.2')}\n`}    ${meta('sparse_infill_density', '100%')}\n    ${meta('sparse_infill_pattern', 'zig-zag')}\n`;
    const F = [['[Content_Types].xml', `${tete}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>\n</Types>`], ['_rels/.rels', rel(['/3D/3dmodel.model'])],
      ['3D/3dmodel.model', `${ouvre} <metadata name="Application">BambuStudio-${reg.version}</metadata>\n <metadata name="BambuStudio:3mfVersion">1</metadata>\n <metadata name="CreationDate">${jour}</metadata>\n <metadata name="ModificationDate">${jour}</metadata>\n <metadata name="Title">${xml(nom)}</metadata>\n <resources>\n${ordre.map(({ o }) => `  <object id="${o.id}" p:UUID="${uuid(o.id, 2)}" type="model">\n   <components>\n${o.parts.map(q => `    <component p:path="${chemin(o)}" objectid="${q.id}" p:UUID="${uuid(q.id, 3)}" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>\n`).join('')}   </components>\n  </object>\n`).join('')} </resources>\n <build p:UUID="${uuid(0, 4)}">\n${ordre.map(({ o, ox, oy }) => `  <item objectid="${o.id}" p:UUID="${uuid(o.id, 5)}" transform="1 0 0 0 1 0 0 0 1 ${n4(ox)} ${n4(oy)} 0" printable="1"/>\n`).join('')} </build>\n</model>`],
      ['3D/_rels/3dmodel.model.rels', rel(ordre.map(({ o }) => chemin(o)))], ...ordre.map(({ o }) => [chemin(o).slice(1), `${ouvre} <metadata name="BambuStudio:3mfVersion">1</metadata>\n <resources>\n${o.parts.map(q => model(q.id, q.p, o.c)).join('')} </resources>\n <build/>\n</model>`]),
      ['Metadata/model_settings.config', `${tete}<config>\n${ordre.map(({ o }) => `  <object id="${o.id}">\n    ${meta('name', o.nom)}\n    ${meta('extruder', '1')}\n${propre(o)}${o.parts.map(q => `    <part id="${q.id}" subtype="normal_part">\n      ${meta('name', o.bi ? (q.filament === 2 ? 'Façade blanche' : q.filament > 2 ? `Couleur ${q.filament - 2}` : 'Corps') : o.nom)}\n      ${meta('matrix', '1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1')}\n      ${meta('extruder', q.filament)}\n      <mesh_stat face_count="${q.p.t.length}" edges_fixed="0" degenerate_facets="0" facets_removed="0" facets_reversed="0" backwards_edges="0"/>\n    </part>\n`).join('')}  </object>\n`).join('')}${plats.map((p, k) => `  <plate>\n    ${meta('plater_id', k + 1)}\n    ${meta('plater_name', p.tout ? `Tout, ${2 + util.length} couleurs` : p.bi ? `Corps, ${2 + util.length} couleurs` : 'Couvercle')}\n    ${meta('locked', 'false')}\n${ordre.filter(e => e.k === k).map(({ o }) => `    <model_instance>\n      ${meta('object_id', o.id)}\n      ${meta('instance_id', 0)}\n      ${meta('identify_id', 100 + o.id)}\n    </model_instance>\n`).join('')}  </plate>\n`).join('')}  <assemble>\n${ordre.map(({ o, ox, oy }) => `   <assemble_item object_id="${o.id}" instance_id="0" transform="1 0 0 0 1 0 0 0 1 ${n4(ox)} ${n4(oy)} 0" offset="0 0 0" />\n`).join('')}  </assemble>\n</config>`],
      ['Metadata/project_settings.config', JSON.stringify(reg, null, 1)]];
    if (fin) F.push(['Metadata/layer_config_ranges.xml', `${tete}<objects>\n${ordre.map(({ o }, i) => o.bi || ensemble ? ` <object id="${i + 1}">\n  <range min_z="0" max_z="${n4(w)}">\n   <option opt_key="extruder">0</option>\n   <option opt_key="layer_height">0.2</option>\n  </range>\n </object>\n` : '').join('')}</objects>`]);
    return { data: await zip(F), plateaux: plats.length, tour, ensemble };
  }
  return { projet };
})();
