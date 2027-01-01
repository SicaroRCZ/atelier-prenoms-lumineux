import { CATS, FONTS, catOf, STYLES, STYLES_LOGO, SHAPES, SYMBOLS, DECORS, plat, ANIMS, GLOW, BODY, SLIDERS, DEF, LOGO, LOOK, MODELS } from './catalogue.js';
import { TARIFS, ETSY, calcul } from './prix.js';
import V2D from './vignettes.js';
import { demande } from './moteur.js';
import { C as Boutique, demo, STATUTS } from './compte.js';
import { PAYEES, benefice, connue, mesure } from './ventes.js';
import { apercu } from './vue3d.js';
import { CARTES, EFFETS, FAMILLES, PALETTES, AMBIANCES, config, gabarit, applique, lis, verifie, images, allure, schema, materiel } from './led.js';

const $ = i => document.getElementById(i), $$ = q => document.querySelectorAll(q), fr = (v, n = 2) => String(+v.toFixed(n)).replace('.', ','), eur = v => v.toFixed(2).replace('.', ',') + ' €';
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, ecrire = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch { return false; } };
const STEPS = [['creer', 'Créer', 'M4 20l4-1L19 8l-3-3L5 16z'], ['style', 'Style', 'M12 3l2.6 6 6.4.5-5 4.200 1.600 6.300L12 16.600 6.400 20l1.600-6.300-5-4.200L9.400 9z'], ['couleurs', 'Couleurs', 'M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z'], ['taille', 'Taille', 'M4 14V4h10M20 10v10H10M4 4l16 16'], ['prix', 'Prix', 'M17 6.500A7 7 0 1 0 17 17.500M4 10.500h9M4 13.500h9'], ['fichiers', 'Fichier', 'M12 4v11M7 11l5 5 5-5M5 20h14'], ['code', 'Code LED', 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.500 4l-3 16'], ...(window.claude ? [] : [['ventes', 'Ventes', 'M5 8h14l1 13H4zM8.500 8V6.500a3.500 3.500 0 0 1 7 0V8']])]; // dans Claude, les commandes ne sont pas joignables

// --- état : deux espaces indépendants, un seul jeu de tarifs ---
const PORTEUR = { vis: 'support', visL: 22, visl: 12, visd: 3.2, fixe: true, ruban: 0, carteL: 22.5, carteW: 18, carteE: 1.6, carteH: 5 }, recent = x => 'carteE' in x ? {} : 'carteL' in x ? { carteE: 1.6, carteH: x.carteH === 9 ? 5 : x.carteH } : PORTEUR;
const st = { prenom: { ...DEF }, logo: { ...LOGO } }, P = { ...TARIFS };
let mode = 'prenom', step = 'creer', s = st.prenom, D = null, C = null, V = null, img = null, art = null, artKey = '', cat = '', view = 'front', on = true, cur = { prenom: '', logo: '' };
const save = () => { const o = st[mode === 'logo' ? 'prenom' : 'logo']; o.bed = s.bed; o.layout = s.layout; ecrire('enseigne', st.prenom); ecrire('enseigne-logo', st.logo); ecrire('enseigne-etat', { mode, step, cur }); };
const press = (box, f) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', f(b)));
let tt = 0; const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 3500); };

// --- annuler / rétablir ---
const hist = { prenom: { l: [], i: -1 }, logo: { l: [], i: -1 } }; let ht = 0;
const photo = () => ({ ...s, roles: { ...s.roles } }), pareil = (a, b) => Object.keys({ ...a, ...b }).every(k => k === 'what' || (k === 'roles' ? JSON.stringify(a[k] || {}) === JSON.stringify(b[k] || {}) : a[k] === b[k]));
function note(vite) { clearTimeout(ht); const m = mode, f = () => { if (m !== mode) return; const h = hist[mode]; if (h.i >= 0 && pareil(h.l[h.i], s)) return; h.l = h.l.slice(Math.max(0, h.i - 60), h.i + 1); h.l.push(photo()); h.i = h.l.length - 1; fleches(); }; vite ? f() : ht = setTimeout(f, 450); }
const fleches = () => { const h = hist[mode]; $('undo').disabled = h.i < 1; $('redo').disabled = h.i >= h.l.length - 1; };
function saute(d) { note(true); const h = hist[mode], n = h.i + d; if (n < 0 || n >= h.l.length) return; h.i = n; const src = s.src; Object.assign(s, h.l[n], { roles: { ...h.l[n].roles } }); fleches(); tout(); if (mode === 'logo') s.src !== src ? openLogo(s.src, s.name) : (analyseK !== cleAnalyse() && analyse(), zones()); }

// --- construction de l'interface ---
const svg = (t, c = '') => `<svg viewBox="${t.v}" aria-hidden="true"${c}>${t.o ? `<path class="o" d="${t.o}"/>` : ''}<path class="l" d="${t.l}"${t.o ? ' fill-rule="evenodd"' : ''}/></svg>`;
const row = ([k, l, a, b, p, u, h]) => `<div class="r" data-k="${k}"><label for="i-${k}">${l}${h ? `<small>${h}</small>` : ''}</label><output id="o-${k}"></output><input type="range" id="i-${k}" min="${a}" max="${b}" step="${p}"></div>`;
const ALL = Object.values(SLIDERS).flat();
const FAMS = { style: STYLES, shape: SHAPES, symbol: SYMBOLS }, fam = {}, vu = {}; // familles de vignettes, famille ouverte, dernier choix affiché
const COUTS = [
  ['Filament', '#3a4f85', ['noir', 'blanc'], [['noir', 'Filament du corps, le kilo', '€'], ['blanc', 'Filament blanc de façade, le kilo', '€'], ['pertes', 'Impressions ratées', '%']], c => `${Math.round(c.gNoir)} g pour le corps, ${Math.round(c.gBlanc)} g de blanc`],
  ['Ruban LED', '#f0b429', ['led'], [['led', 'Ruban WS2812B, le mètre', '€']], c => `${fr(c.metres)} m, environ ${c.leds} LED`],
  ['Électronique', '#2f7de0', ['elec'], [['ctrl', 'Contrôleur (ESP32)', '€'], ['alim', 'Alimentation 5 V', '€'], ['petit', 'Fils, fusible, résistance', '€'], ['autre', 'Autre composant', '€']], () => 'Par pièce'],
  ['Machine', '#8b98b8', ['machine'], [['hours', 'Temps d\'impression', 'h'], ['watt', 'Consommation moyenne', 'W'], ['kwh', 'Électricité, le kWh', '€'], ['usure', 'Usure, par heure', '€']], c => `${fr(c.h, 1)} h d'impression${s.hours ? '' : ', estimation'}`],
  ['Ton travail', '#e0574f', ['travail'], [['minutes', 'Temps par pièce', 'min'], ['taux', 'Ton heure', '€']], () => `${fr(+P.minutes || 0)} min à ${fr(+P.taux || 0)} € de l'heure`],
  ['Emballage et envoi', '#7a5bd0', ['envoi'], [['emb', 'Emballage', '€'], ['port', 'Envoi à ta charge', '€']], () => 'Par pièce'],
  ['Frais de vente', '#d6579a', null, [['frais', 'Commission de la plateforme', '%'], ['fixe', 'Frais fixes par vente', '€'], ['tva', 'TVA à ajouter', '%']], c => `${fr(+P.frais || 0)} % et ${eur(+P.fixe || 0)}${+P.tva ? `, TVA ${fr(+P.tva)} %` : ', sans TVA'}`]
];
function build() {
  $('steps').innerHTML = STEPS.filter(x => x[0] !== 'ventes').map(([k, l, p]) => `<button data-k="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>${l}</button>`).join('');
  $('lieu').hidden = !!window.claude; $('lieu').onclick = e => { const b = e.target.closest('button'); if (b) va(b.dataset.l === 'ventes' ? 'ventes' : pas); };
  $('steps').onclick = e => { const b = e.target.closest('button'); if (b) va(b.dataset.k); };
  $('next').onclick = () => va(STEPS[(STEPS.findIndex(x => x[0] === step) + 1) % STEPS.length][0]);
  for (const k in SLIDERS) $('r-' + k).innerHTML = SLIDERS[k].map(row).join('');
  for (const r of ALL) $('i-' + r[0]).oninput = e => { s[r[0]] = +e.target.value; $('o-' + r[0]).textContent = fr(s[r[0]]) + ' ' + r[5]; update(); };
  $('models').innerHTML = MODELS.map(([k, o]) => `<button data-s="${k}" style="--lum:${o.light === 'rgb' ? '#c9a8ff' : o.glowc || '#ffdf9f'}">${svg(V2D.model[k])}${k}</button>`).join('');
  for (const id in FAMS) {
    $(id).innerHTML = (id === 'symbol' ? '<button data-s=""><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>Aucun</span></button>' : '') + Object.entries(FAMS[id]).flatMap(([f, l]) => l.map(([k, n]) => `<button data-s="${k}" data-f="${f}">${svg(V2D[id][k])}<span>${n}</span></button>`)).join('');
    $('f-' + id).innerHTML = [...Object.keys(FAMS[id]), 'Tout'].map(f => `<button data-s="${f}">${f}</button>`).join('');
    $('f-' + id).onclick = e => { const b = e.target.closest('button'); if (b) { fam[id] = b.dataset.s; familles(); } };
  }
  for (const [id, l] of [['decor', DECORS], ['anim', ANIMS]]) $(id).innerHTML = l.map(([k, n]) => `<button data-s="${k}">${n}</button>`).join('');
  $('cats').innerHTML = Object.keys(CATS).map(k => `<button data-s="${k}">${k}</button>`).join('');
  const clic = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) f(b.dataset.s); });
  clic('mode', change); clic('cats', k => { cat = k; $('find').value = ''; polices(); }); $('find').oninput = polices;
  clic('style', v => { if (v === 'contour' && s.spacing === 0) s.spacing = 8; else if (v === 'plein' && s.spacing === 8) s.spacing = 0; s.style = v; tout(); });
  for (const id of ['shape', 'symbol', 'symPos', 'decor']) clic(id, v => { s[id] = v; update(); });
  clic('light', v => { s.light = v; s.ledPal = ''; peins(); }); clic('anim', v => { s.anim = v; s.ledEff = -1; s.ledSuite = ''; peins(); });
  clic('layout', v => { s.layout = v; labels(); save(); });
  $('fonts').onclick = e => { const b = e.target.closest('button'); if (b) { s.font = b.dataset.f; update(); } };
  $('name').oninput = e => { s.name = e.target.value; update(); }; $('name').onfocus = e => { if (e.target.value === 'Nathan') e.target.select(); };
  for (const k of ['base', 'vents', 'under', 'frame', 'split']) $('i-' + k).onchange = e => { s[k] = e.target.checked; update(); };
  $('bed').onchange = e => { s.bed = +e.target.value; update(); }; $('what').onchange = e => { s.what = e.target.value; save(); };
  $('shrink').onclick = () => { s.height = shrinkTo(); tout(); };
  clic('vis', v => { s.vis = v; update(); }); $('viscarte').onchange = e => { if (e.target.value) { const [a, b, c] = e.target.value.split(',').map(Number); Object.assign(s, { visL: a, visl: b, visd: c }); update(); } else $('visL').focus(); };
  for (const [k, a, b] of [['visL', 5, 100], ['visl', 5, 60], ['visd', 1.5, 6]]) { $(k).oninput = e => { const v = parseFloat(e.target.value.replace(',', '.')); if (v >= a && v <= b) { s[k] = Math.round(v * 100) / 100; update(); } else $('vismsg').textContent = `Mets une valeur entre ${fr(a)} et ${fr(b)} mm.`; }; $(k).onblur = visUI; }
  $('cartep').onchange = e => { if (e.target.value) { const [a, b] = e.target.value.split(',').map(Number); Object.assign(s, { carteL: a, carteW: b }); update(); } else $('carteL').focus(); }; clic('ruban', v => { s.ruban = +v; update(); });
  for (const [k, a, b] of [['carteL', 15, 90], ['carteW', 12, 60], ['carteE', .8, 2.5], ['carteH', 4, 14]]) { $(k).oninput = e => { const v = parseFloat(e.target.value.replace(',', '.')); if (v >= a && v <= b) { s[k] = Math.round(v * 10) / 10; update(); } else $('vismsg').textContent = `Mets une valeur entre ${fr(a)} et ${fr(b)} mm.`; }; $(k).onblur = visUI; }
  $('i-fixe').onchange = e => { s.fixe = e.target.checked; update(); }; $('fixevoir').onclick = () => { view = 'couv'; V?.go(view); marks(); if (innerWidth < 900) scrollTo(0, 0); };
  $('visvoir').onclick = () => { view = D.vis === 'support' ? 'couv' : D.vis === 'socle' ? 'dessous' : 'back'; V?.go(view); marks(); if (innerWidth < 900) scrollTo(0, 0); };
  clic('btn', v => { s.btn = v; s.ledBtn = v ? (s.ledBtn < 0 ? CARTES[s.ledCarte].bouton : s.ledBtn) : -1; if (s.ledBtn === s.ledPin) s.ledBtn = CARTES[s.ledCarte].broches.find(x => x !== s.ledPin); update(); }); clic('btnPos', v => { s.btnPos = v; update(); });
  for (const [k, a, b] of BTN) { $(k).oninput = e => { const v = parseFloat(e.target.value.replace(',', '.')); if (v >= a && v <= b) { s[k] = Math.round(v * 100) / 100; update(); } else $('btnmsg').textContent = `Mets une valeur entre ${fr(a)} et ${fr(b)} mm.`; }; $(k).onblur = btnUI; }
  $('btnvoir').onclick = () => { view = 'back'; V?.go(view); marks(); if (innerWidth < 900) scrollTo(0, 0); }; $('btnprof').onclick = () => { s.depth = D.btnBesoin; tout(); };
  $('visprof').onclick = () => { s.depth = D.visBesoin; tout(); };
  $('reset').onclick = () => { const o = mode === 'logo' ? LOGO : DEF; for (const r of [...SLIDERS.taille, ...SLIDERS.avance]) s[r[0]] = o[r[0]]; for (const k of ['vis', 'visL', 'visl', 'visd', 'fixe', 'ruban', 'carteL', 'carteW', 'carteE', 'carteH', 'btn', 'btnPos', ...BTN.map(b => b[0])]) s[k] = o[k]; s.base = s.vents = true; tout(); toast('Réglages d\'origine remis.'); };
  for (const [id, l] of [['glowc', GLOW], ['glow2', GLOW], ['bodyc', BODY]]) {
    $(id).innerHTML = l.map(([c, n]) => `<button data-s="${c}" style="background:${c}" aria-label="${n}" title="${n}"></button>`).join('') + `<input type="color" id="i-${id}" aria-label="Autre couleur" title="Autre couleur">`;
    const pose = c => { s[id] = c; if (id !== 'bodyc') s.ledPal = ''; peins(); }; clic(id, pose); $('i-' + id).oninput = e => pose(e.target.value);
  }
  const porte = m => { for (const k of LOOK) s[k] = k in m ? m[k] : DEF[k]; s.ledEff = -1; s.ledPal = s.ledSuite = ''; cat = catOf(s.font); polices(); tout(); };
  clic('models', k => porte(MODELS.find(m => m[0] === k)[1])); $('lucky').onclick = () => porte(hasard());
  $('undo').onclick = () => saute(-1); $('redo').onclick = () => saute(1);
  addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || /INPUT|TEXTAREA/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range') return; const k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); saute(k === 'y' || e.shiftKey ? 1 : -1); } });
  $('views').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'led') { on = !on; V?.paint(); } else { view = b.dataset.v; V?.go(view); } marks(); };
  // logo : fichier, glisser-déposer ou coller
  const prends = f => { if (!f) return; if (!/^image\//.test(f.type)) { $('lmsg').textContent = 'Ce fichier n\'est pas une image. Choisis un PNG, un SVG ou un JPG.'; return; } const u = URL.createObjectURL(f); openLogo(u, f.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Logo', /svg/.test(f.type) ? 'svg' : true).finally(() => URL.revokeObjectURL(u)); };
  $('pick').onclick = () => $('file').click(); $('file').onchange = e => { prends(e.target.files[0]); e.target.value = ''; };
  addEventListener('paste', e => { if (mode === 'logo' && e.clipboardData?.files.length) prends(e.clipboardData.files[0]); });
  addEventListener('dragover', e => { e.preventDefault(); if (mode === 'logo') $('drop').classList.add('over'); }); addEventListener('dragleave', () => $('drop').classList.remove('over'));
  addEventListener('drop', e => { e.preventDefault(); $('drop').classList.remove('over'); const f = e.dataTransfer.files[0]; if (f && /^image\//.test(f.type) && mode !== 'logo') change('logo'); if (f) prends(f); });
  $('zones').onclick = e => { const b = e.target.closest('button'); if (b) { st.logo.roles[b.dataset.k] = b.dataset.r; zones(); update(); } };
  const change3 = () => { zones(); update(); }; clic('rendus', i => { const [, r, t] = choix[+i]; Object.assign(st.logo, { roles: { ...r }, style: t, retouches: '' }); voir = false; change3(); }); clic('outil', v => { outil = v; voir = false; zones(); }); clic('facade', v => { st.logo.facade = v; change3(); });
  $('bob').oninput = e => { const B = bobines(); B[+e.target.dataset.i] = e.target.value; st.logo.bob = B.join(); change3(); };
  $('voir').onclick = () => { voir = !voir; zones(); }; $('gomme').onclick = () => { st.logo.retouches = ''; change3(); }; $('nb').onchange = e => { Object.assign(st.logo, { nb: +e.target.value, roles: {} }); analyse(); update(); }; $('i-photo').onchange = e => { Object.assign(st.logo, { photo: e.target.checked ? 'oui' : 'non', roles: {} }); analyse(); update(); }; $('i-fins').onchange = e => { st.logo.fins = e.target.checked; update(); };
  $('conseil').onclick = () => { s.height = D.conseil; tout(); };
  // retouche : un toucher change une zone, un cadre change tout ce qu'il contient
  { const p = $('plan'); let a = null, b = null; const lieu = e => { const q = p.getBoundingClientRect(); return [Math.min(.9999, Math.max(0, (e.clientX - q.left) / q.width)), Math.min(.9999, Math.max(0, (e.clientY - q.top) / q.height))]; }, dit = t => { $('planmsg').dataset.dit = '1'; $('planmsg').textContent = t; }, cadre = document.createElement('div'); cadre.id = 'lasso'; cadre.hidden = true; $('planbox').append(cadre);
    p.onpointerdown = e => { if (!img || voir || e.button) return; e.preventDefault(); a = b = lieu(e); p.setPointerCapture(e.pointerId); };
    p.onpointermove = e => { if (!a) return; b = lieu(e); const q = p.getBoundingClientRect(); if (Math.hypot((b[0] - a[0]) * q.width, (b[1] - a[1]) * q.height) < 9) return; const o = $('planbox').getBoundingClientRect(); cadre.hidden = false; cadre.style.cssText = `left:${q.left - o.left + Math.min(a[0], b[0]) * q.width}px;top:${q.top - o.top + Math.min(a[1], b[1]) * q.height}px;width:${Math.abs(a[0] - b[0]) * q.width}px;height:${Math.abs(a[1] - b[1]) * q.height}px`; };
    p.onpointercancel = () => { a = null; cadre.hidden = true; };
    p.onpointerup = e => { if (!a) return; b = lieu(e); const f = v => v.toFixed(4), q = !cadre.hidden, t = q ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])].map(f) : a.map(f); a = null; cadre.hidden = true; const l = st.logo, av = Trace.rolesDe(img, l.roles, l.retouches), n = [l.retouches, [...t, outil].join()].filter(Boolean).join(';'), ap = Trace.rolesDe(img, l.roles, n), c = ap.filter((r, i) => r !== av[i]).length;
      if (!c) { dit(q ? 'Rien à changer dans ce cadre. Entoure les zones en entier.' : img.morceaux[img.comp[Math.floor(+t[1] * img.h) * img.w + Math.floor(+t[0] * img.w)]].dehors ? 'C\'est le fond, autour du logo.' : 'Cette zone est déjà réglée comme ça.'); return; } l.retouches = n; change3(); }; }
  $('swap').onclick = () => { if (!img) return; for (const z of img.zones) { const r = roleOf(z); if (r !== 'off') st.logo.roles[z.k] = r === 'light' ? 'dark' : 'light'; } st.logo.retouches = st.logo.retouches.replace(/[ld](?=;|$)/g, c => c === 'l' ? 'd' : 'l'); zones(); update(); };
  // prix
  clic('pmode', v => { if (C && !C.erreur && C.benef > 0) { if (v === 'prix') P.prix = +C.ttc.toFixed(2); if (v === 'benef') P.benef = +Math.max(0, C.benef).toFixed(2); if (v === 'marge') P.marge = Math.min(80, Math.max(0, Math.round(C.marge))); } P.mode = v; tarifs(); });
  $('costs').innerHTML = COUTS.map(([n, c, , ch], i) => `<details id="c-${i}"><summary><i style="background:${c}"></i><span>${n}<small id="cn-${i}"></small></span><output id="co-${i}"></output></summary><div>${ch.map(([k, l, u]) => `<div class="n"><label for="p-${k}">${l} (${u})</label><input id="p-${k}" inputmode="decimal" autocomplete="off"></div>`).join('')}${n === 'Machine' ? '<p class="note">Laisse le temps vide pour garder l\'estimation. Le vrai temps s\'affiche dans Bambu Studio.</p>' : ''}${n === 'Frais de vente' ? '<div class="two"><button class="b" id="etsy">Frais Etsy</button><button class="b" id="direct">Vente directe</button></div><p class="note">Etsy prend 6,5 % de commission, 4 % + 0,30 € de paiement et environ 0,20 € de mise en vente. Mets la TVA à 21 % seulement si tu la factures.</p>' : ''}</div></details>`).join('') + '<p id="total"><span>Coût de revient</span><span id="cout"></span></p>';
  const nb = t => { const v = parseFloat(String(t).replace(',', '.').replace(/[^\d.]/g, '')); return Number.isFinite(v) ? v : 0; };
  for (const k of Object.keys(TARIFS)) { const e = $('p-' + k); if (!e) continue; e.addEventListener(e.tagName === 'SELECT' ? 'change' : 'input', () => { P[k] = nb(e.value); tarifs(k); }); if (e.type !== 'range') e.addEventListener('blur', () => tarifs()); }
  $('p-hours').oninput = e => { s.hours = nb(e.target.value); save(); money(); note(); };
  $('qty').oninput = e => { s.qty = Math.min(999, Math.max(1, Math.round(nb(e.target.value)))); save(); money(); note(); }; $('qty').onblur = () => $('qty').value = s.qty;
  $('etsy').onclick = () => { Object.assign(P, ETSY); tarifs(); }; $('direct').onclick = () => { P.frais = P.fixe = 0; tarifs(); };
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText($('quote').textContent); toast('Devis copié.'); } catch { getSelection().selectAllChildren($('quote')); toast('Le texte est sélectionné, copie-le.'); } };
  $('go').onclick = exporter; $('bambu').onclick = projetBambu; clic('plateaux', v => { s.seul3mf = v === 'un'; labels(); save(); }); clic('finition', v => { s.fin3mf = v === 'fin'; labels(); save(); }); lumiere();
  // mes créations
  $('keep').onclick = garde; $('open').onclick = () => { liste(); $('lib').showModal(); }; $('close').onclick = () => $('lib').close(); $('lib').onclick = e => { if (e.target === $('lib')) $('lib').close(); };
  $('list').onclick = e => { const b = e.target.closest('button'); if (b) action(b); };
  clic('vper', v => { periode = v; peinsVentes(); }); if (!window.claude) { setInterval(() => { if (!document.hidden && step === 'ventes') ventes(); }, 60000); addEventListener('visibilitychange', () => { if (!document.hidden) ventes(); }); if (step !== 'ventes') ventes(); }
  $('fresh').onclick = () => { cur[mode] = ''; const bed = s.bed; Object.assign(s, mode === 'logo' ? LOGO : DEF, { bed, roles: {}, name: mode === 'logo' ? 'Logo' : '' }); if (mode === 'logo') openLogo('', ''); $('lib').close(); va('creer'); tout(); if (mode === 'prenom') $('name').focus(); };
  $('backup').onclick = () => enregistre('mes_creations.json', JSON.stringify({ v: 1, projets: lire('enseigne-projets', []), tarifs: P }), m => $('libmsg').textContent = m);
  $('restore').onclick = () => $('rfile').click(); $('rfile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const d = JSON.parse(await f.text()); if (!Array.isArray(d.projets)) throw 0; const l = lire('enseigne-projets', []), ok = d.projets.filter(p => p && p.id && p.s && ['prenom', 'logo'].includes(p.mode)); if (!ecrire('enseigne-projets', [...ok, ...l.filter(p => !ok.some(q => q.id === p.id))])) throw 1; for (const k in TARIFS) if (typeof d.tarifs?.[k] === typeof TARIFS[k]) P[k] = d.tarifs[k]; tarifs(); liste(); $('libmsg').textContent = `${ok.length} création${ok.length > 1 ? 's' : ''} restaurée${ok.length > 1 ? 's' : ''}.`; } catch (x) { $('libmsg').textContent = x === 1 ? 'Plus assez de place dans ce navigateur. Supprime quelques créations.' : 'Ce fichier n\'est pas une sauvegarde de l\'atelier.'; } };
}
function hasard() {
  const un = a => a[Math.floor(Math.random() * a.length)], si = (p, v, z) => Math.random() < p ? v() : z, cle = l => l.map(x => x[0]).filter(Boolean);
  const m = { font: un(FONTS)[0], style: si(.35, () => 'plein', un(cle(plat(STYLES)))), shape: si(.45, () => 'silhouette', un(cle(plat(SHAPES)))), symbol: si(.4, () => un(cle(plat(SYMBOLS))), ''), symPos: un(['end', 'start', 'both']), frame: Math.random() < .3, light: un(['uni', 'uni', 'grad', 'rgb']), glowc: un(GLOW)[0], glow2: un(GLOW)[0], anim: si(.4, () => un(cle(ANIMS)), '') };
  if (m.style === 'contour') m.spacing = 8; if (m.shape !== 'silhouette' && m.style !== 'negatif') m.decor = si(.4, () => un(cle(DECORS)), '');
  const f = si(.5, () => un(SLIDERS.forme), null); if (f) m[f[0]] = Math.round((f[2] + Math.random() * (f[3] - f[2])) * .6 / f[4]) * f[4]; return m;
}
let pas = 'creer'; // dernière étape ouverte dans l'atelier
function va(k) { step = k; if (k !== 'ventes') pas = k; press($('lieu'), b => (b.dataset.l === 'ventes') === (k === 'ventes')); $$('[data-step]').forEach(e => e.hidden = e.dataset.step !== k); $$('#steps button').forEach(b => b.dataset.k === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); const i = STEPS.findIndex(x => x[0] === k); $('next').hidden = k === 'code' || k === 'ventes'; document.body.classList.toggle('ventes', k === 'ventes'); if (k === 'ventes') ventes(); if (STEPS[i + 1]) $('next').textContent = `Suivant : ${STEPS[i + 1][0] === 'code' ? 'code LED' : STEPS[i + 1][1].toLowerCase()}`; $('panel').scrollTop = 0; if (innerWidth < 900) scrollTo(0, 0); save(); led(); if (mode === 'logo' && k === 'creer') zones(); }
function change(m) { if (m === mode) return; note(true); save(); mode = m; s = st[m]; view = 'front'; V?.go(view); if (m === 'logo') zones(); fleches(); tout(); }

// --- polices : une famille se charge quand on l'ouvre ---
const faces = new Map(); const face = k => { if (!faces.has(k)) { const f = new FontFace('e-' + k, `url(fonts/${k}.woff)`); faces.set(k, f.load().then(() => document.fonts.add(f)).catch(() => faces.delete(k))); } return faces.get(k); };
function polices() { const q = $('find').value.trim().toLowerCase(), l = q ? FONTS.filter(f => f[1].toLowerCase().includes(q) || f[0].includes(q)) : CATS[cat]; press($('cats'), b => !q && b.dataset.s === cat); $('fonts').innerHTML = l.map(([k, n]) => `<button data-f="${k}"><b style="font-family:'e-${k}',sans-serif"></b><span>${n}</span></button>`).join('') || '<p class="note">Aucune police à ce nom.</p>'; l.forEach(f => face(f[0])); labels(); }

// --- affichage des réglages ---
function tout() { if (!s.ledCode) s.ledCode = String(10000000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000000); $('name').value = st.prenom.name; for (const r of ALL) { $('i-' + r[0]).value = s[r[0]] ?? 0; $('o-' + r[0]).textContent = fr(s[r[0]] ?? 0) + ' ' + r[5]; } for (const k of ['base', 'vents', 'under', 'frame', 'split']) $('i-' + k).checked = !!s[k]; $('bed').value = s.bed; $('p-hours').value = s.hours ? fr(s.hours) : ''; $('qty').value = s.qty || 1; V?.paint(); update(); }
function labels() {
  const logo = mode === 'logo'; press($('mode'), b => b.dataset.s === mode); $$('[data-only]').forEach(e => e.hidden = e.dataset.only !== mode);
  for (const id in FAMS) if (vu[id] !== s[id]) { vu[id] = s[id]; if (fam[id] !== 'Tout' || !s[id]) fam[id] = Object.keys(FAMS[id]).find(f => FAMS[id][f].some(x => x[0] === s[id])) || fam[id] || Object.keys(FAMS[id])[0]; }
  familles();
  for (const id of ['style', 'shape', 'symbol', 'symPos', 'decor', 'light', 'anim', 'layout']) press($(id), b => b.dataset.s === s[id]);
  for (const [id, l] of [['glowc', GLOW], ['glow2', GLOW], ['bodyc', BODY]]) { press($(id), b => b.dataset.s === s[id]); $('i-' + id).value = s[id]; $('i-' + id).classList.toggle('own', !l.some(x => x[0] === s[id])); }
  const m = logo ? '' : MODELS.find(([, o]) => LOOK.every(k => s[k] === (k in o ? o[k] : DEF[k])))?.[0]; press($('models'), b => b.dataset.s === m);
  const t = st.prenom.name.trim() || 'Prénom'; $$('#fonts b').forEach(b => b.textContent = t); press($('fonts'), b => b.dataset.f === st.prenom.font);
  document.querySelector('[data-k=spacing]').hidden = logo; document.querySelector('[data-k=glow]').hidden = !['contour', 'double', 'negatif'].includes(s.style);
  press($('plateaux'), b => (b.dataset.s === 'un') === (s.seul3mf !== false));
  press($('finition'), b => (b.dataset.s === 'fin') === (s.fin3mf !== false));
  $('decorbox').hidden = s.shape === 'silhouette' || s.style === 'negatif'; $('symPos').hidden = !s.symbol; $('i-base').closest('label').hidden = s.shape !== 'silhouette';
  $('glowc').hidden = s.light === 'rgb'; $('g2').hidden = s.light !== 'grad';
}
function familles() { // montre les vignettes de la famille ouverte
  const logo = mode === 'logo';
  for (const id in FAMS) { press($('f-' + id), b => b.dataset.s === fam[id]); for (const e of $(id).children) e.hidden = !!e.dataset.f && (fam[id] !== 'Tout' && e.dataset.f !== fam[id] || id === 'style' && logo && STYLES_LOGO[e.dataset.s] === ''); }
  for (const [k, n] of plat(STYLES)) if (STYLES_LOGO[k]) $('style').querySelector(`[data-s=${k}] span`).textContent = logo ? STYLES_LOGO[k] : n;
}
function marks() { $$('#views [data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view)); $('led').setAttribute('aria-pressed', on); }
function peins() { labels(); save(); led(); V?.paint(); note(); }
function dis(t, bad) { $('msg').textContent = t; $('msg').hidden = !t; $('msg').classList.toggle('bad', !!bad); }

// --- calcul : une seule demande à la fois, toujours la plus récente ---
let raf = 0, occupe = null, encore = false, tour = 0;
function update() { save(); labels(); note(); tour++; $('go').disabled = $('bambu').disabled = true; clearTimeout(raf); raf = setTimeout(compute, 140); }
async function compute() {
  if (occupe) { encore = true; return occupe; }
  return occupe = (async () => { do { encore = false; const n = tour; const r = await dessine(); if (n === tour || !encore) r(n === tour); } while (encore); occupe = null; })();
}
async function dessine() {
  const logo = mode === 'logo', t = logo ? 'Logo' : s.name.trim().replace(/\s+/g, ' '); let d = null, m = '', bad = true;
  const lent = setTimeout(() => dis('Calcul de l\'aperçu…'), 350);
  if (!t) { m = 'Écris un prénom pour voir l\'aperçu.'; bad = false; }
  else if (!logo || img) try {
    d = await demande({ type: 'dessin', texte: t, o: logo ? { ...s, src: '', art: logoArt(), symbol: '', under: false, spacing: 0, arc: 0, wave: 0, slant: 0, bulge: 0, taper: 0, rise: 0, bounce: 0 } : { ...s, src: '' } });
    if (d.miss?.length) m = `Cette police n'a pas : ${[...new Set(d.miss)].join(' ')}. Choisis-en une autre.`;
    else if (d.empty) m = logo ? 'Rien ne s\'allume. Mets au moins une couleur sur Lumière, ou agrandis le logo.' : 'Trop petit pour ces parois. Augmente la hauteur.';
    else if (!d.ok) m = 'Cette combinaison ne se découpe pas bien. Change un peu la hauteur ou l\'espacement.';
    if (m) d = null; else if (d.pieces > 1) m = 'Le corps est en plusieurs morceaux. Augmente le bord noir ou active le dessous plat.'; else if (logo && d.lost > .03) m = d.conseil ? `Des détails trop fins ont été retirés. Mets le logo à ${d.conseil} mm de haut pour les garder.` : 'Des détails trop fins ont été retirés. Retire le petit texte ou épaissis le trait.'; else if (!d.cable) m = 'Pas la place pour le trou du câble. Réduis-le ou agrandis la pièce.'; else bad = false;
  } catch (e) { console.error(e); d = null; m = e.message === 'police' ? 'Cette police ne s\'est pas chargée. Vérifie ta connexion.' : 'Cette combinaison ne passe pas. Change un réglage ou la police.'; }
  clearTimeout(lent); return dernier => { D = d; dis(m, bad); resultat(); $('go').disabled = !d || !dernier; $('bambu').disabled = $('go').disabled || s.bed !== 330 || d.height > 312; if (dernier) $('bambumsg').textContent = d && s.bed === 330 && d.height > 312 ? 'Trop haut pour le plateau de l\'A2L. Réduis la hauteur à l\'étape Taille.' : s.bed !== 330 ? 'Ce projet est préparé pour l\'A2L. Choisis-la à l\'étape Taille, ou utilise le fichier STEP.' : ''; };
}
const plateau = () => s.bed === 330 ? '330 × 320 mm' : `${s.bed} × ${s.bed} mm`;
const shrinkTo = () => D ? Math.max(25, Math.floor(s.height * (s.bed - 8 - 2 * s.margin) / (D.width - 2 * s.margin))) : s.height;
function resultat() {
  const n = D ? D.n : 1, haut = D && D.height > (s.bed === 330 ? 312 : s.bed - 4);
  $('dim').textContent = D ? `${Math.round(D.width)} × ${Math.round(D.height)} × ${s.depth} mm` : '–';
  $('fit').textContent = !D ? '' : haut ? `Trop haut pour ton plateau de ${plateau()}. Réduis la hauteur.` : n > 1 ? `Coupé en ${n} morceaux, chacun tient sur ton plateau.` : `Tient en un seul morceau sur ton plateau de ${plateau()}.`;
  $('cut').hidden = $('cuttip').hidden = n < 2; document.querySelector('[data-v=split]').hidden = n < 2; if (n < 2 && view === 'split') { view = 'front'; V?.go(view); marks(); }
  if (n > 1) { const h = shrinkTo(); $('cutmsg').textContent = (D.litCut < .5 ? 'La coupe passe dans le noir, elle se verra très peu.' : `La coupe traverse ${Math.round(D.litCut)} mm de zone lumineuse, une fine ligne peut se voir. ${mode === 'logo' ? 'Un logo moins haut peut l\'éviter.' : 'Une police non reliée ou plus d\'espacement peut l\'éviter.'}`) + (D.keys ? ` ${D.keys} clés cachées serrent les morceaux.` : ' Pas la place pour des clés : colle les morceaux.'); $('shrink').textContent = `Garder un seul morceau (${h} mm de haut)`; $('shrink').hidden = h >= s.height; }
  const opts = [['all', 'Tout'], ['body', 'Corps et façade'], ['lid', 'Couvercle'], ...(n > 1 ? [...Array.from({ length: n }, (_, i) => ['b' + i, `Corps, morceau ${i + 1}`]), ...Array.from({ length: n }, (_, i) => ['l' + i, `Couvercle, morceau ${i + 1}`]), ...(D.keys ? [['key', 'Clés d\'assemblage']] : [])] : [])];
  if (D && !opts.some(o => o[0] === s.what)) s.what = 'all'; $('what').innerHTML = opts.map(o => `<option value="${o[0]}">${o[1]}</option>`).join(''); $('what').value = s.what;
  $('layers').textContent = `Si tu ouvres ce STEP dans Bambu Studio : les deux couleurs se mélangent seulement sur les ${fr(s.black + .8)} premiers millimètres. Garde des couches de 0,2 mm à cet endroit, puis passe à 0,12 mm pour de beaux côtés.`;
  { const c = mode === 'logo' && D?.conseil && D.conseil > s.height ? D.conseil : 0; $('conseil').hidden = !c; $('conseil').textContent = `Agrandir à ${c} mm pour garder les détails`; }
  tropGrand(haut); V?.set(D); money(); led(); visUI(); btnUI();
}

// message sur l'aperçu quand la pièce dépasse le plateau
function tropGrand(haut) {
  const large = D && D.n > 1, logo = mode === 'logo'; let h = !D ? 0 : haut ? Math.floor(s.height * ((s.bed === 330 ? 310 : s.bed - 6) - 2 * s.margin) / (D.height - 2 * s.margin)) : shrinkTo(); if (haut && large && logo) h = Math.min(h, shrinkTo()); $('trop').hidden = !haut && !(large && logo); if ($('trop').hidden) return;
  $('trop').classList.toggle('avis', !haut); $('tropt').textContent = haut ? `${logo ? 'Logo' : 'Prénom'} trop grand` : 'Logo trop large'; $('tropd').textContent = haut ? `${Math.round(D.height)} mm de haut, ${s.bed === 330 ? 312 : s.bed - 4} au maximum sur ton plateau.` : `${Math.round(D.width)} mm de large : il sera coupé en ${D.n} morceaux.`;
  $('tropb').hidden = h < 25 || h >= s.height; $('tropb').textContent = `Réduire à ${h} mm`; $('tropb').onclick = () => { s.height = h; tout(); };
}

// --- prix ---
function tarifs(sauf) {
  ecrire('enseigne-tarifs', P); press($('pmode'), b => b.dataset.s === P.mode); for (const m of ['marge', 'benef', 'prix']) $('pm-' + m).hidden = P.mode !== m; $('roundbox').hidden = P.mode === 'prix';
  for (const k of Object.keys(TARIFS)) { const e = $('p-' + k); if (e && k !== sauf) e.value = e.tagName === 'SELECT' || e.type === 'range' ? P[k] : fr(+P[k] || 0); } money();
}
function money() {
  C = D ? calcul(D, P, s.hours, s.qty) : null; $('o-marge').textContent = `${P.marge} %`;
  if (!C) { $('price').textContent = '–'; $('gain').textContent = $('info').textContent = $('quote').textContent = $('bar').innerHTML = $('cout').textContent = ''; $('sum').textContent = 'Ta création s\'affichera ici.'; COUTS.forEach((_, i) => { $('co-' + i).textContent = ''; $('cn-' + i).textContent = ''; }); return; }
  $('margenote').textContent = `Sur 10 € vendus, tu gardes ${eur(P.marge / 10)}.`;
  $('p-hours').placeholder = fr(C.auto, 1);
  const parts = COUTS.map(([, col, cles]) => [col, cles ? cles.reduce((a, k) => a + C.c[k], 0) : C.frais + C.tva]);
  COUTS.forEach(([, , , , f], i) => { $('co-' + i).textContent = C.erreur && !COUTS[i][2] ? '–' : eur(parts[i][1]); $('cn-' + i).textContent = f(C); }); $('cout').textContent = eur(C.cout);
  if (C.erreur) { $('price').textContent = '–'; $('gain').textContent = C.erreur; $('gain').className = 'bad'; $('bar').innerHTML = ''; $('info').textContent = `${Math.round(D.width)} × ${Math.round(D.height)} mm`; $('quote').textContent = ''; $('copy').disabled = true; $('sum').textContent = ''; return; } $('copy').disabled = false;
  $('price').textContent = eur(C.ttc); const perd = C.benef < -.005; $('gain').className = perd ? 'bad' : '';
  $('gain').textContent = perd ? `Tu perds ${eur(-C.benef)} par pièce. Il te faut au moins ${eur((C.cout + (+P.fixe || 0)) / Math.max(.05, 1 - (+P.frais || 0) / 100 * (1 + (+P.tva || 0) / 100)) * (1 + (+P.tva || 0) / 100))}.` : `Tu gagnes ${eur(C.benef)} par pièce (${Math.round(C.marge)} %)${C.c.travail ? `, en plus de ${eur(C.c.travail)} pour ton travail` : ''}.`;
  $('bar').innerHTML = [...parts, ['var(--good)', Math.max(0, C.benef)]].filter(p => p[1] > 0).map(([c, v]) => `<i style="background:${c};flex:${v}"></i>`).join('');
  const nom = s.name.trim() || 'Logo', taille = `${Math.round(D.width / 10)} × ${Math.round(D.height / 10)} × ${fr(s.depth / 10)} cm`;
  $('info').innerHTML = `<span>${Math.round(D.width)} × ${Math.round(D.height)} mm</span><b>${eur(C.ttc)}</b>`;
  $('quote').textContent = `${mode === 'logo' ? 'Logo lumineux' : `Prénom lumineux « ${nom} »`}\nTaille : ${taille}\n${C.qty > 1 ? `${C.qty} × ${eur(C.ttc)}\n` : ''}Prix : ${eur(C.ttc * C.qty)}${+P.tva ? ' TVA comprise' : ''}`;
  $('sum').textContent = `${mode === 'logo' ? 'Logo' : nom}, ${taille}, ${Math.round(C.gNoir + C.gBlanc)} g de filament, environ ${fr(C.h, 1)} h d'impression.`;
  $('ledtip').textContent = `Prévois ${fr(C.metres)} m de ruban WS2812B 5 V à 60 LED/m, soit environ ${C.leds} LED. Colle-le à l'intérieur du couvercle, tourné vers la façade.`;
}

// --- logo ---
const roleOf = z => st.logo.roles[z.k] || z.role;
const example = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 400 400"><circle cx="200" cy="200" r="190" fill="#1f6f8b"/><circle cx="262" cy="120" r="38" fill="#ffc83d"/><path d="M48 262L150 120l66 94 42-54 94 102a165 165 0 0 1-304 0z" fill="#16222b"/><path d="M92 300q54-26 108 0t108 0" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/></svg>');
let bobVue = [], origine = null, outil = 'l', voir = false, ouvre = 0; // image recadrée, outil de retouche, vue de l'original
const toile = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(8, Math.round(w)), height: Math.max(8, Math.round(h)) }), donnees = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
async function openLogo(src, name, neuf) {
  const moi = ++ouvre;
  try {
    const im = new Image(); im.src = src || example; await im.decode(); if (moi !== ouvre) return;
    const W = im.naturalWidth || 600, H = im.naturalHeight || 600; let f = [0, 0, 1, 1];
    if (neuf || !src) { const k = Math.min(1, 420 / Math.max(W, H)), p = toile(W * k, H * k); p.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0, p.width, p.height); const d = donnees(p); Trace.eclaire(d.data, p.width, p.height); f = Trace.cadre(d.data, p.width, p.height) || f; }
    const w = (f[2] - f[0]) * W, h = (f[3] - f[1]) * H, k = 1000 / Math.max(w, h), c = toile(w * k, h * k), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, f[0] * W, f[1] * H, w, h, 0, 0, c.width, c.height);
    if (neuf) { Object.assign(st.logo, { roles: {}, retouches: '', nb: 0, photo: 'auto', bob: '', style: 'plein', name, flou: /svg/.test(im.src.slice(0, 40)) || neuf === 'svg' ? 1 : +Math.max(1, k).toFixed(2) }); let u = c.toDataURL('image/png'); if (u.length > 9e5 && !donnees(c).data.some((v, i) => i % 4 === 3 && v < 250)) u = c.toDataURL('image/jpeg', .92); st.logo.src = u; }
    origine = c; analyse(); $('fname').textContent = src ? st.logo.name : 'Ceci est un exemple. Importe ton image pour la remplacer.'; $('pick').textContent = src ? 'Changer d\'image' : 'Importer une image'; if (mode === 'logo') { update(); if (neuf) tout(); }
  } catch (e) { console.error(e); $('lmsg').textContent = 'Cette image ne s\'ouvre pas. Essaie un PNG ou un JPG.'; if (!img && src) { st.logo.src = ''; st.logo.name = 'Logo'; openLogo('', ''); } }
}
let analyseK = ''; const cleAnalyse = () => [st.logo.nb, st.logo.photo].join();
function analyse() { // relit l'image avec les réglages du moment
  const d = donnees(origine), l = st.logo; img = null; const corrige = l.photo !== 'non' && Trace.eclaire(d.data, d.width, d.height, l.photo === 'oui'); img = Trace.analyse(d.data, d.width, d.height, +l.nb || 0, l.src ? l.flou || 1 : 1); img.corrige = corrige; artKey = ''; analyseK = cleAnalyse(); zones();
}
const hexa = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''), rvb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), ecartLab = (a, b) => { a = Trace.lab(...a); b = Trace.lab(...b); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
// bobines de couleur : choisies par l'utilisateur, sinon les deux teintes qui comptent le plus
function bobines() {
  if (st.logo.bob) return st.logo.bob.split(','); if (!img) return []; const R = Trace.rolesDe(img, st.logo.roles, st.logo.retouches), part = new Map(); img.morceaux.forEach((m, c) => { if (R[c] === 'light') part.set(m.k, (part.get(m.k) || 0) + m.n); });
  let l = [...part].map(([k, n]) => ({ c: img.zones.find(z => z.k === k).rgb, n })).filter(z => ecartLab(z.c, [250, 250, 246]) > 28); while (l.length > 2) { let b = 1e18, p; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const v = ecartLab(l[i].c, l[j].c) * Math.sqrt(Math.min(l[i].n, l[j].n)); if (v < b) { b = v; p = l[i].n >= l[j].n ? j : i; } } l.splice(p, 1); }
  return l.map(z => hexa(z.c));
}
const bobineDe = (rgb, B) => { let b = ecartLab(rgb, [250, 250, 246]), k = 0; B.forEach((c, i) => { const v = ecartLab(rgb, rvb(c)); if (v < b) { b = v; k = i + 1; } }); return k; };
const teintes = () => mode === 'logo' && s.facade === 'couleur' ? bobines() : [];
function logoArt() {
  if (analyseK !== cleAnalyse()) analyse(); const l = st.logo, B = bobVue = l.facade === 'couleur' ? bobines() : [], k = JSON.stringify([l.roles, l.smooth, l.retouches, B, analyseK]);
  if (k !== artKey || !art) { art = Trace.art(img, l.roles, l.smooth, l.retouches, Object.fromEntries(B.length ? img.zones.map(z => [z.k, bobineDe(z.rgb, B)]) : [])); artKey = k; } return art;
}
// dessin à plat du résultat : R donne le rôle de chaque morceau
function peinsPlan(cv, R, larg, style) {
  const { w, h } = img, k = Math.min(1, larg / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), o = new ImageData(W, H), B = st.logo.facade === 'couleur' ? bobines() : [], glow = rvb(st.logo.light === 'rgb' ? '#ffe2a8' : st.logo.glowc), tz = new Map(img.zones.map(z => { const b = B.length ? bobineDe(z.rgb, B) : 0; return [z.k, b ? rvb(B[b - 1]) : B.length ? [255, 246, 224] : glow]; }));
  const role = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 'off' : R[img.comp[y * w + x]], e = Math.max(2, Math.round(3 / k));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = Math.min(w - 1, Math.floor((x + .5) / k)), Y = Math.min(h - 1, Math.floor((y + .5) / k)), r = role(X, Y), i = (y * W + x) * 4; let c = r === 'light' ? tz.get(img.id[Y * w + X]) : r === 'dark' ? [38, 34, 32] : null;
    if (style === 'contour') { const v = r === 'light'; let b = false; if (!v) for (const [u, z] of [[e, 0], [-e, 0], [0, e], [0, -e], [e * 2, 0], [-e * 2, 0], [0, e * 2], [0, -e * 2]]) if (role(X + u, Y + z) === 'light') b = true; c = b ? glow : v || r === 'dark' ? [38, 34, 32] : null; } if (style === 'negatif') c = r === 'light' ? [38, 34, 32] : glow;
    if (c) { o.data[i] = c[0]; o.data[i + 1] = c[1]; o.data[i + 2] = c[2]; o.data[i + 3] = 255; } }
  cv.width = W; cv.height = H; cv.getContext('2d').putImageData(o, 0, 0);
}
// rendus proposés : [nom, rôles, style]
function rendus() {
  const Z = img.zones, base = Object.fromEntries(Z.map(z => [z.k, z.role])), inv = Object.fromEntries(Z.map(z => [z.k, z.role === 'off' ? 'off' : z.role === 'light' ? 'dark' : 'light'])), tous = Object.fromEntries(Z.map(z => [z.k, z.bg ? 'off' : z.inner || z.clear ? 'dark' : 'light']));
  const l = [['Conseillé', base, 'plein'], ['Inversé', inv, 'plein'], ['Tout allumé', tous, 'plein'], ['Contour', tous, 'contour'], ['Fond lumineux', tous, 'negatif']], vus = new Set();
  return l.filter(([, r, t]) => { const c = JSON.stringify([r, t]); if (vus.has(c) || !Object.values(r).includes('light')) return false; vus.add(c); return true; });
}
let choix = [];
function zones() {
  if (!img) return; const l = st.logo, R = [['light', 'Lumière'], ['dark', 'Noir'], ['off', 'Retiré']];
  $('zones').innerHTML = img.zones.map(z => { const n = z.bg ? 'Fond' : z.clear ? 'Trou transparent' : z.inner ? 'Fond enfermé' : 'Couleur', c = z.clear ? 'repeating-conic-gradient(#bbb 0 25%,#fff 0 50%) 0 0/12px 12px' : `rgb(${z.rgb.map(Number).join()})`; return `<div><i style="background:${c}" title="${n}"></i><div class="seg" role="group" aria-label="${n}, ${Math.max(1, Math.round(z.share * 100))} % de l'image">${R.map(([r, l]) => `<button data-k="${z.k}" data-r="${r}" aria-pressed="${roleOf(z) === r}">${l}</button>`).join('')}</div></div>`; }).join('');
  const roles = Trace.rolesDe(img, l.roles, l.retouches), cle = [st.logo.src.length, analyseK, l.glowc, l.facade, bobines()].join('|'); if ($('rendus').dataset.c !== cle) { $('rendus').dataset.c = cle; choix = rendus(); $('rendus').innerHTML = choix.map(([n], i) => `<button data-s="${i}"><canvas></canvas><span>${n}</span></button>`).join(''); choix.forEach(([, r, t], i) => peinsPlan($('rendus').children[i].firstChild, Trace.rolesDe(img, r, ''), 200, t)); }
  press($('rendus'), b => { const [, r, t] = choix[+b.dataset.s]; return !l.retouches && l.style === t && img.zones.every(z => roleOf(z) === r[z.k]); });
  const p = $('plan'); if (voir) { p.width = origine.width; p.height = origine.height; p.getContext('2d').drawImage(origine, 0, 0); } else peinsPlan(p, roles, 900, '');
  press($('outil'), b => b.dataset.s === outil); $('voir').setAttribute('aria-pressed', voir); $('voir').textContent = voir ? 'Voir le résultat' : 'Voir l\'image d\'origine'; $('gomme').disabled = !l.retouches; const nr = l.retouches ? l.retouches.split(';').length : 0;
  if (!$('planmsg').dataset.dit) $('planmsg').textContent = nr ? `${nr} retouche${nr > 1 ? 's' : ''}. Touche une zone, ou trace un cadre autour de plusieurs.` : 'Touche une zone pour la changer, ou trace un cadre autour de plusieurs, comme un petit texte.'; $('planmsg').dataset.dit = '';
  $('i-split').closest('label').hidden = new Set(img.morceaux.filter((m, i) => roles[i] === 'light').map(m => m.k)).size < 2; $('nb').value = String(l.nb || 0); $('i-photo').checked = l.photo === 'oui' || (l.photo === 'auto' && img.corrige); $('i-fins').checked = l.fins !== false;
  press($('facade'), b => b.dataset.s === l.facade); $('bobbox').hidden = l.facade !== 'couleur'; if (l.facade === 'couleur') { const B = bobines(); if (document.activeElement?.closest?.('#bob') == null || $('bob').children.length !== B.length + 2) $('bob').innerHTML = `<div><i style="background:${l.bodyc}"></i><span>Corps</span></div><div><i style="background:#f8f6f0"></i><span>Blanc</span></div>` + B.map((c, i) => `<label><input type="color" data-i="${i}" value="${/^#[\da-f]{6}$/i.test(c) ? c : '#ffffff'}"><span>Couleur ${i + 1}</span></label>`).join('');
    const sombre = B.some(c => Trace.lab(...rvb(c))[0] < 38); $('bobmsg').textContent = !B.length ? 'Ce logo n\'allume que du blanc : une façade blanche suffit.' : sombre ? 'Une couleur foncée laisse passer très peu de lumière. Choisis une bobine plus claire, translucide si possible.' : 'Mets ici la vraie couleur de tes bobines. Les PLA clairs ou translucides s\'allument mieux.'; }
  $('lmsg').textContent = img.gone > .015 ? 'Des détails très fins ont disparu, comme un petit texte. Utilise une image plus grande, ou un logo sans ce texte.' : l.src && l.flou > 3 ? 'Ton image est petite : les bords sont devinés. Avec un SVG ou une image d\'au moins 500 pixels, ce sera plus net.' : '';
}

// --- fichiers : dans Claude par sa boîte de dialogue, ailleurs par le navigateur ---
async function enregistre(filename, data, dit) {
  try {
    const dl = await window.claude?.use?.('downloads');
    if (dl) { dit('Confirme l\'enregistrement…'); await dl.save({ filename, data }); }
    else { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' })); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
    dit(`${filename} est enregistré.`); return true;
  } catch (e) { dit(e?.code === 'declined' ? 'Enregistrement annulé.' : e?.code === 'rate_limited' ? 'Une demande est déjà ouverte. Attends un instant et réessaie.' : 'L\'enregistrement n\'a pas abouti. Réessaie depuis un navigateur sur ton PC.'); }
}
const fichier = () => (s.name.trim() || 'Logo').normalize('NFD').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/ +/g, '_') || mode;
async function exporter() {
  const dit = x => $('done').textContent = x, w = s.what, hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); $('go').disabled = true; dit('Préparation du fichier…');
  try { const q = await demande({ type: 'export', quoi: w, nom: s.name.trim() || 'Logo', layout: s.layout, corps: hex(s.bodyc), teintes: teintes().map(hex) }); if (!q.ok) dit('Ce réglage donne une forme que les logiciels pourraient refuser. Change un peu la hauteur, puis réessaie.'); else await enregistre(`${fichier()}_${{ all: 'complet', body: 'corps', lid: 'couvercle', key: 'cles' }[w] || (w[0] === 'b' ? 'corps_' : 'couvercle_') + (+w[1] + 1)}.step`, q.text, dit); }
  catch (e) { console.error(e); dit('L\'export n\'a pas abouti. Change un réglage puis réessaie.'); } $('go').disabled = !D;
}

const BTN = [['btnC', 4, 14], ['btnH', 2, 10], ['btnT', 3, 25], ['btnD', 2, 12]];
function btnUI() { // logement du bouton poussoir
  press($('btn'), b => b.dataset.s === (s.btn || '')); press($('btnPos'), b => b.dataset.s === s.btnPos); $('btnbox').hidden = !s.btn; for (const [k] of BTN) if (document.activeElement !== $(k)) $(k).value = fr(s[k]);
  const large = s.btn && s.btnD > s.btnC - .5, non = s.btn && D ? D.btnNon : '', prof = non === 'profondeur' && D.btnBesoin <= 60; $('btnprof').hidden = !prof; if (prof) $('btnprof').textContent = `Mettre la profondeur à ${D.btnBesoin} mm`; $('btnvoir').hidden = !s.btn || !D?.btn;
  $('btnmsg').classList.toggle('bad', !!non || large); $('btnmsg').textContent = !s.btn || !D ? '' : large ? 'La tige doit être plus fine que le corps. Vérifie tes mesures.' : non === 'tige' ? 'La tige est trop courte pour traverser le couvercle. Prends un bouton plus haut, 6 ou 7 mm au total.' : non === 'profondeur' ? 'L\'enseigne n\'est pas assez profonde pour ce bouton : le trou n\'est pas percé.' : non ? 'Pas la place pour le bouton dans le couvercle. Essaie un autre côté ou agrandis l\'enseigne.'
    : `Trou percé, bouton en rouge sur l\'aperçu. La tige dépasse de ${fr(D.btnSort)} mm à l'arrière. Glisse le bouton entre les deux murs, pattes vers les côtés ouverts, puis bloque-le avec un point de colle.${s.ledBtn < 0 ? ' Choisis aussi sa broche à l\'étape Code LED.' : ''}`;
}
// plan du ruban, dans l'ordre le plus court depuis la carte
function chemin() {
  const r = [...(D?.bandes || [])], l = []; if (!r.length) return l; let p = D.carte ? [D.carte.x, D.carte.y] : [D.bounds[0], D.bounds[1]];
  while (r.length) { let m = 1e9, k = 0, inv = false; r.forEach((b, i) => { for (const [x, v] of [[b.x0, false], [b.x1, true]]) { const e = Math.hypot(x - p[0], (b.y - p[1]) * 1.4); if (e < m) { m = e; k = i; inv = v; } } }); const b = r.splice(k, 1)[0]; l.push({ ...b, inv }); p = [inv ? b.x0 : b.x1, b.y]; } return l;
}
function planLed() {
  const l = chemin(); $('rubanbox').hidden = !l.length; if (!l.length) return; const [a, b, c, d] = D.bounds, w = c - a, h = d - b, X = x => (x - a).toFixed(1), Y = y => (d - y).toFixed(1), k = Math.max(4, w / 45), t = (x, y, v, f = '#13203f') => `<text x="${X(x)}" y="${(d - y + k * .36).toFixed(1)}" text-anchor="middle" font-size="${k.toFixed(1)}" font-weight="700" fill="${f}">${v}</text>`;
  let fils = '', p = null; for (const e of l) { const u = e.inv ? e.x1 : e.x0; if (p) fils += `<path d="M${X(p[0])} ${Y(p[1])}L${X(u)} ${Y(e.y)}" stroke="#ff9a3d" stroke-width="1.2" fill="none"/>`; p = [e.inv ? e.x0 : e.x1, e.y]; }
  const q = D.carte, bo = q && [0, q.L, q.W / 2], co = q && [[bo[0], -bo[2]], [bo[1], -bo[2]], [bo[1], bo[2]], [bo[0], bo[2]]].map(([u, v]) => `${X(q.x + u * q.d[0] - v * q.d[1])} ${Y(q.y + u * q.d[1] + v * q.d[0])}`).join('L');
  $('planled').innerHTML = `<svg viewBox="-4 -4 ${(w + 8).toFixed(0)} ${(h + 8).toFixed(0)}" role="img" aria-label="${l.length} bandes de ruban : ${l.map((e, i) => `bande ${i + 1}, ${e.n} LED`).join('. ')}"><rect x="0" y="0" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="5" fill="#13203f"/>${fils}${l.map((e, i) => `<rect x="${X(e.x0)}" y="${Y(e.y + 5)}" width="${(e.x1 - e.x0).toFixed(1)}" height="10" fill="#e9edf5"/><circle cx="${X(e.inv ? e.x1 - 3 : e.x0 + 3)}" cy="${Y(e.y)}" r="2" fill="#ff9a3d"/>${t((e.x0 + e.x1) / 2, e.y, `${i + 1} : ${e.n} LED`)}`).join('')}${q ? `<path d="M${co}Z" fill="#1f6b57"/>${t(q.x + (bo[0] + bo[1]) / 2 * q.d[0], q.y + (bo[0] + bo[1]) / 2 * q.d[1], 'ESP32', '#fff')}` : ''}</svg>`;
}
function visUI() { // trous de fixation de la carte
  const sup = s.vis === 'support', pre = mode === 'prenom'; $('vis').querySelector('[data-s=couvercle]').hidden = pre; $('i-fixe').checked = !!s.fixe; $('fixevoir').hidden = !D;
  $('visnote').textContent = 'Sur le couvercle, tout se démonte d\'un bloc : la carte et le bandeau viennent avec lui.'; const nb = D?.bandes?.length || 0, veut = +s.ruban || nb;
  press($('ruban'), b => +b.dataset.s === (+s.ruban || 0)); $('rubanmsg').classList.toggle('bad', !!(D && (!nb || nb < veut))); $('rubanmsg').textContent = !D ? '' : !nb ? 'Pas la place pour un bandeau droit. Agrandis l\'enseigne.' : `${nb < veut ? 'Pas la place pour 2 longs bandeaux : il n\'y en a qu\'un. Agrandis l\'enseigne pour en mettre 2. ' : ''}${nb > 1 ? `2 bandeaux identiques de ${D.bandes[0].n} LED (${fr(Math.round(D.bandes[0].x1 - D.bandes[0].x0) / 10)} cm), chacun d'un seul morceau.` : `1 bandeau d'un seul morceau : ${D.bandes[0].n} LED, ${fr(Math.round(D.bandes[0].x1 - D.bandes[0].x0) / 10)} cm.`}`;
  $('fixemsg').classList.toggle('bad', !!(s.fixe && D?.fixeNon)); $('fixemsg').textContent = !D || !s.fixe ? 'Sans vis, le couvercle tient par simple serrage.' : D.fixeNon ? 'Pas la place pour les vis. Agrandis l\'enseigne.' : `${D.fixes} vis à bois ou autotaraudeuses de 3 × 12 mm, à tête fraisée. Les têtes s'arrêtent au ras du couvercle. Serre à la main, sans forcer.`;
  press($('vis'), b => b.dataset.s === (s.vis || '')); $('visbox').hidden = !s.vis || sup; $('supbox').hidden = !sup; for (const k of ['carteL', 'carteW', 'carteE', 'carteH']) if (document.activeElement !== $(k)) $(k).value = fr(s[k]); const cp = [s.carteL, s.carteW].join(); $('cartep').value = [...$('cartep').options].some(o => o.value === cp) ? cp : ''; for (const k of ['visL', 'visl', 'visd']) if (document.activeElement !== $(k)) $(k).value = fr(s[k]);
  const cle = [s.visL, s.visl, s.visd].join(); $('viscarte').value = [...$('viscarte').options].some(o => o.value === cle) ? cle : '';
  const non = s.vis && D ? D.visNon : '', prof = non === 'profondeur' && D.visBesoin <= 60; $('visprof').hidden = !prof; $('visvoir').hidden = !s.vis || !D?.vis; if (prof) $('visprof').textContent = `Mettre la profondeur à ${D.visBesoin} mm`;
  $('visvoir').textContent = sup ? 'Voir le support' : 'Voir les trous';
  $('vismsg').classList.toggle('bad', !!non); $('vismsg').textContent = !s.vis || !D ? '' : sup && non ? 'Pas la place pour la carte dans cette enseigne : le support n\'est pas créé. Agrandis-la, ou réduis la hauteur sous la carte.' : sup ? `Support prêt, sans vis ni colle : la carte tient à ${fr(D.carte.H)} mm au-dessus du couvercle, l'air passe dessous. ${D.carte.d[1] === -1 ? 'La prise USB regarde vers le bas, au plus près du trou du câble.' : D.carte.d[1] ? 'La prise USB regarde vers le haut, juste à côté du trou du câble.' : 'La carte est couchée, au plus près du trou du câble.'}${D.carte.H < s.carteH - .15 ? ' Hauteur réduite à cause de la profondeur de l\'enseigne.' : ''}${D.carte.sous ? ` Le bandeau passe sous la carte${D.carte.H > s.carteH + .15 ? ', elle est donc un peu plus haute' : ''}.` : ''}${D.carte.fiche === 25 ? '' : ' La place est comptée : prends un câble USB-C coudé, ou agrandis un peu l\'enseigne.'} Mesure ta carte avant d'imprimer, surtout l'épaisseur.` : non === 'profondeur' ? 'La carte est trop large pour cette profondeur : les trous ne sont pas percés.' : non === 'plat' ? 'Le dessous n\'a pas assez de place plate pour ces trous. Agrandis l\'enseigne, active le dessous plat ou choisis le couvercle.' : non ? 'Pas la place dans le couvercle. Agrandis l\'enseigne ou réduis les écarts.'
    : s.vis === 'socle' ? 'Trous percés. Glisse les vis par-dessous : leur tête plate se cache dans le socle, et l\'écrou se met à l\'intérieur. Mesure ta carte avant d\'imprimer.' : 'Trous percés. Les têtes de vis se voient à l\'arrière, l\'écrou se met à l\'intérieur. Mesure ta carte avant d\'imprimer.';
}
async function projetBambu() {
  const dit = x => $('bambumsg').textContent = x; $('bambu').disabled = true; dit('Préparation du projet…');
  try {
    const q = await demande({ type: 'bambu', nom: mode === 'logo' ? 'Logo' : s.name.trim(), corps: s.bodyc, teintes: teintes(), fin: s.fin3mf !== false, seul: s.seul3mf !== false });
    if (!q.ok) dit('Ce réglage donne une forme difficile à imprimer. Change un peu la hauteur, puis réessaie.');
    else await enregistre(`${fichier()}_bambu.3mf`, q.data, m => dit(/est enregistré/.test(m) ? q.ensemble ? `${m} Tout est sur un seul plateau.${q.tour ? '' : ' Il n\'y a pas la place pour la tour de purge : vérifie bien le blanc.'}` : `${m} ${s.seul3mf !== false ? 'Tout ne tient pas sur un seul plateau. ' : ''}Il contient ${q.plateaux} plateaux : ${D?.n > 1 ? 'les corps' : 'le corps'} d'abord, puis ${D?.n > 1 ? 'les couvercles' : 'le couvercle'}.${q.tour ? '' : ' La pièce prend tout le plateau : il n\'y a pas de tour de purge, vérifie bien le blanc.'}` : m));
  } catch (e) { console.error(e); dit(e.message === 'profils' ? 'Les réglages de l\'A2L ne se sont pas chargés. Vérifie ta connexion, puis réessaie.' : 'L\'export n\'a pas abouti. Change un réglage puis réessaie.'); } $('bambu').disabled = !D || s.bed !== 330;
}

// --- code de la lumière ---
const DUREE = ['ledDuree', 'Durée de chaque animation', 5, 120, 5, 's'], REG = [['ledVit', 'Vitesse', 1, 100, 1, '%'], ['ledTaille', 'Taille du motif', 1, 100, 1, '%'], ['ledLum', 'Luminosité', 5, 100, 1, '%'], ['ledMa', 'Courant maximum du ruban', 100, 1500, 50, 'mA', ' ']];
let famLed = '', multi = false, passe = null, suiteT = 0, codeVu = '', bandeRaf = 0, ledT = 0, ledAvant = 0;
const cfg = () => config(s, D ? Math.max(.1, Math.ceil(D.area / 2500) / 10) : 0, D?.width, D?.bandes);
const programme = c => s.ledSrc ? applique(s.ledSrc, c) : gabarit(c);
function lumiere() {
  $('r-led').innerHTML = REG.map(row).join(''); const ok = v => { Object.assign(s, v); peins(); }, clic = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) f(b.dataset.s); });
  for (const r of REG) $('i-' + r[0]).oninput = e => ok({ [r[0]]: +e.target.value });
  $('r-suite').innerHTML = row(DUREE); $('i-ledDuree').oninput = e => ok({ ledDuree: +e.target.value });
  const degrade = p => { const l = p.split(','); return `linear-gradient(90deg,${l.map((c, i) => `${c} ${i / l.length * 100}% ${(i + 1) / l.length * 100}%`).join()})`; };
  $('ambi').innerHTML = AMBIANCES.map((a, i) => `<button data-s="${i}"><i style="background:${degrade(a.ledPal)}"></i>${a.nom}</button>`).join(''); clic('ambi', i => { const { nom, ledPal, ...a } = AMBIANCES[i]; multi = false; Object.assign(s, a, { ledSuite: '' }); couleurs(ledPal); famLed = ''; });
  $('palettes').innerHTML = PALETTES.map(([n, p]) => `<button data-s="${p}"><i style="background:${degrade(p)}"></i>${n}</button>`).join(''); clic('palettes', p => couleurs(p));
  $('ledluck').onclick = () => { const un = a => a[Math.floor(Math.random() * a.length)]; multi = false; famLed = ''; Object.assign(s, { ledSuite: '', ledEff: 1 + Math.floor(Math.random() * (EFFETS.length - 1)), ledVit: 35 + Math.floor(Math.random() * 35), ledTaille: 30 + Math.floor(Math.random() * 45), ledFondu: Math.random() < .75, ledSym: Math.random() < .25, ledFond: '#000000' }); couleurs(un(PALETTES)[1]); };
  $('ledFam').innerHTML = [...Object.keys(FAMILLES), 'Toutes'].map(f => `<button data-s="${f}">${f}</button>`).join(''); clic('ledFam', f => { famLed = f; led(); });
  clic('ledEff', v => { if (!multi) return ok({ ledEff: +v, ledSuite: '' }); let l = s.ledSuite.split(',').filter(Boolean); l = l.includes(v) ? l.filter(x => x !== v) : l.length < 20 ? [...l, v] : l; ok({ ledSuite: l.join(), ledEff: l.length ? +l[0] : -1 }); });
  $('ledMulti').onchange = e => { const c = cfg(); multi = e.target.checked; ok({ ledEff: c.EFFET, ledSuite: multi ? String(c.EFFET) : '' }); };
  $('pal').onclick = e => { const b = e.target.closest('button'); if (!b) return; const l = [...cfg().PALETTE]; b.dataset.i ? l.splice(+b.dataset.i, 1) : l.push(['#ff4fa0', '#ffe000', '#00d040', '#00a0ff', '#d000ff', '#ff3c00', '#ffffff', '#ffe2a8'].find(c => !l.includes(c)) || '#ffffff'); couleurs(l.join()); };
  $('pal').oninput = e => { const l = [...cfg().PALETTE]; l[+e.target.dataset.i] = e.target.value; couleurs(l.join()); };
  clic('ledFondu', v => ok({ ledFondu: v === '1' })); $('ledFond').oninput = e => ok({ ledFond: e.target.value }); $('ledSym').onchange = e => ok({ ledSym: e.target.checked });
  $('ledCarte').innerHTML = Object.entries(CARTES).map(([k, c]) => `<option value="${k}">${c.nom}</option>`).join('');
  $('ledCarte').onchange = e => { const c = CARTES[e.target.value]; ok({ ledCarte: e.target.value, ledPin: c.led, ledBtn: s.ledBtn < 0 ? -1 : c.bouton }); };
  $('ledPin').onchange = e => { const v = +e.target.value; ok({ ledPin: v, ...(v === s.ledBtn ? { ledBtn: s.ledPin } : {}) }); }; $('ledBtn').onchange = e => { const v = +e.target.value; ok({ ledBtn: v }); };
  for (const [k, max] of [['ledN', 1000], ['ledRang', 50]]) { $(k).oninput = e => { const v = parseInt(e.target.value); ok({ [k]: v > 0 ? Math.min(max, v) : 0 }); }; $(k).onblur = led; }
  $('ledOrdre').onchange = e => ok({ ledOrdre: e.target.value }); $('ledOff').onchange = e => ok({ ledOff: +e.target.value });
  for (const k of ['ledInv', 'ledWifi']) $(k).onchange = e => ok({ [k]: e.target.checked });
  $('ledNom').oninput = e => ok({ ledNom: e.target.value.replace(/["\\]/g, '') }); $('ledNom').onblur = $('ledCode').onblur = led;
  $('ledCode').oninput = e => { const v = e.target.value; if (/^[\x20-\x7e]{8,63}$/.test(v) && !/["\\]/.test(v)) ok({ ledCode: v }); else $('wifinote').textContent = 'Il faut 8 caractères au minimum, sans accent ni guillemet.'; };
  clic('ledAlim', v => ok({ ledAlim: v, ...(v === 'usb' && s.ledMa > 500 ? { ledMa: 500 } : {}) }));
  // éditeur : une ligne de réglage changée à la main remet les boutons à jour
  const src = $('src'); let ct = 0;
  const cale = () => { $('color').style.transform = `translate(${-src.scrollLeft}px,${-src.scrollTop}px)`; $('nums').style.transform = `translateY(${-src.scrollTop}px)`; }; src.onscroll = cale;
  src.oninput = () => { codeVu = src.value; colorie(codeVu); clearTimeout(ct); ct = setTimeout(relis, 350); }; src.onblur = () => { clearTimeout(ct); relis(); led(); };
  src.onkeydown = e => { if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey) { e.preventDefault(); src.setRangeText('  ', src.selectionStart, src.selectionEnd, 'end'); src.oninput(); } };
  const relis = () => { if (codeVu === programme(cfg())) return etatCode(codeVu); const { set } = lis(codeVu, cfg()); if (set.ledPal) couleursDe(set.ledPal); Object.assign(s, set); if ('ledSuite' in set) multi = set.ledSuite.includes(','); s.ledSrc = ''; const c = cfg(); if (gabarit(c) !== applique(codeVu, c)) s.ledSrc = codeVu; peins(); };
  $('codeback').onclick = () => { s.ledSrc = ''; peins(); toast('Programme d\'origine remis, avec tes réglages.'); };
  $('ino').onclick = () => enregistre(`${fichier().replace(/^[^A-Za-z0-9]+/, '') || 'enseigne'}_led.ino`, programme(cfg()), m => $('inomsg').textContent = m);
  $('codecopy').onclick = async () => { try { await navigator.clipboard.writeText(programme(cfg())); toast('Code copié.'); } catch { src.focus(); src.select(); toast('Le code est sélectionné, copie-le.'); } };
}
// la palette sert aussi à l'aperçu des autres étapes
function couleursDe(p) { const l = p.split(','); s.ledPal = p; s.glowc = l[0]; s.glow2 = l[1] || s.glow2; s.light = p === PALETTES[0][1] ? 'rgb' : l.length > 1 ? 'grad' : 'uni'; }
function couleurs(p) { couleursDe(p); peins(); }
const MOTS = /(\/\/.*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#\w+)|\b(const|int|bool|char|float|void|return|if|else|for|switch|case|default|struct|static|unsigned|long|true|false|uint8_t|uint32_t|String|static_assert)\b|\b(0x[\da-fA-F]+|\d[\d.]*(?:f|u|UL)?)\b/g;
function colorie(t) { // le HTML embarqué reste sans couleur
  const e = x => x.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), peint = x => { let o = '', i = 0; for (const m of x.matchAll(MOTS)) { o += e(x.slice(i, m.index)) + `<i class="k${[1, 2, 3, 4, 5].find(k => m[k] !== undefined)}">${e(m[0])}</i>`; i = m.index + m[0].length; } return o + e(x.slice(i)); };
  const [a, ...z] = t.split('R"HTML('), q = z.join('R"HTML('), j = q.indexOf(')HTML"');
  $('color').innerHTML = (z.length && j >= 0 ? peint(a) + 'R"HTML(' + e(q.slice(0, j)) + ')HTML"' + peint(q.slice(j + 6)) : peint(t)) + '\n'; $('nums').textContent = Array.from({ length: t.split('\n').length }, (_, i) => i + 1).join('\n');
}
function etatCode(t) { const { bad } = lis(t, cfg()), v = verifie(t) || (s.ledSrc && !/PALETTE\[\]/.test(t) ? 'Ce programme vient d\'une version précédente de l\'atelier. Touche « Effacer mes modifications » pour profiter des nouvelles animations.' : bad.length ? `Valeur absente ou hors limites : ${bad.join(', ')}. Les boutons ne la suivent plus.` : ''); $('codemsg').textContent = v || (s.ledSrc ? 'Programme modifié à la main. Les réglages du haut continuent de s\'y écrire. L\'IDE Arduino fera la vérification complète.' : ''); $('codemsg').classList.toggle('bad', !!v); }
const mets = (id, v) => { const e = $(id); if (document.activeElement !== e) e.value = v; };
function led() { // remet toute l'étape à jour
  const ici = step === 'code'; V?.bande(ici ? bande3d : null); if (!ici) { cancelAnimationFrame(bandeRaf); bandeRaf = 0; return; }
  const c = cfg(), k = CARTES[c.carte], liste = c.DUREE_SUITE ? c.SUITE : [c.EFFET], nc = Math.max(...liste.map(e => EFFETS[e][1])), bouge = liste.some(e => EFFETS[e][2]), usb = s.ledAlim === 'usb';
  if (s.ledSuite.includes(',')) multi = true; else if (!s.ledSuite) multi = false; const suite = multi ? s.ledSuite.split(',').filter(Boolean).map(Number) : [c.EFFET];
  if (!famLed || famLed !== 'Toutes' && !FAMILLES[famLed]) famLed = Object.keys(FAMILLES).find(f => FAMILLES[f].includes(c.EFFET)); press($('ledFam'), b => b.dataset.s === famLed);
  const ids = famLed === 'Toutes' ? EFFETS.map((_, i) => i) : FAMILLES[famLed], cle = `${ids}|${suite}|${multi}`; if ($('ledEff').dataset.c !== cle) { $('ledEff').dataset.c = cle; const f = document.activeElement?.closest?.('#ledEff') && document.activeElement.dataset.s; $('ledEff').innerHTML = ids.map(i => `<button data-s="${i}" aria-pressed="${suite.includes(i)}">${multi && suite.includes(i) ? `<b>${suite.indexOf(i) + 1}</b>` : ''}${EFFETS[i][0]}</button>`).join(''); if (f) $('ledEff').querySelector(`[data-s="${f}"]`)?.focus(); }
  $('ledMulti').checked = multi; $('suitebox').hidden = !multi; $('i-ledDuree').value = s.ledDuree; $('o-ledDuree').textContent = `${s.ledDuree} s`; $('suitemsg').textContent = suite.length > 1 ? `Dans l'ordre : ${suite.map(i => EFFETS[i][0]).join(', ')}. L'aperçu passe à la suivante toutes les 4 secondes.` : 'Touche les animations à enchaîner, dans l\'ordre. Il en faut au moins deux.';
  const P = c.PALETTE; $('palnote').textContent = !nc && !c.DUREE_SUITE ? 'Cette animation a ses propres couleurs.' : `${P.length} couleur${P.length > 1 ? 's' : ''} dans la même animation, 8 au maximum. Touche une pastille pour la changer.`;
  if ($('pal').querySelectorAll('input').length !== P.length || !$('pal').children.length) $('pal').innerHTML = P.map((_, i) => `<div><input type="color" data-i="${i}" aria-label="Couleur ${i + 1}">${P.length > 1 ? `<button data-i="${i}" aria-label="Retirer la couleur ${i + 1}">×</button>` : ''}</div>`).join('') + (P.length < 8 ? '<div><button class="plus" aria-label="Ajouter une couleur">+</button></div>' : ''); $('pal').querySelectorAll('input').forEach((e, i) => { if (document.activeElement !== e || !e.value) e.value = P[i]; else if (e.value !== P[i]) e.value = P[i]; });
  press($('palettes'), b => b.dataset.s === P.join()); press($('ambi'), b => { const a = AMBIANCES[b.dataset.s]; return !multi && Object.keys(a).every(k => k === 'nom' || s[k] === a[k]); }); press($('ledFondu'), b => (b.dataset.s === '1') === !!s.ledFondu); $('ledFond').value = s.ledFond; $('ledSym').checked = s.ledSym;
  $('i-ledMa').max = usb ? 500 : 1500; for (const r of REG) { $('i-' + r[0]).value = s[r[0]]; $('o-' + r[0]).textContent = `${s[r[0]]} ${r[5]}`; } document.querySelector('[data-k=ledVit]').hidden = !bouge; document.querySelector('[data-k=ledTaille]').hidden = !liste.some(e => EFFETS[e][3]);
  document.querySelector('[data-k=ledMa] small').textContent = s.ledMa > 500 ? 'Attention : au-dessus de 500 mA, ça chauffe. Le PLA ramollit vers 55 °C, garde l\'intérieur sous 45 °C.' : 'La carte baisse la lumière toute seule pour ne pas dépasser.'; document.querySelector('[data-k=ledMa] small').classList.toggle('bad', s.ledMa > 500);
  $('ledCarte').value = c.carte; const op = (l, v) => [...new Set([...l, v])].filter(x => x >= 0).sort((a, b) => a - b).map(x => `<option value="${x}">GPIO ${x}</option>`).join('');
  $('ledPin').innerHTML = op(k.broches, s.ledPin); $('ledPin').value = s.ledPin; $('ledBtn').innerHTML = '<option value="-1">Aucun</option>' + op(k.broches.filter(x => x !== s.ledPin), s.ledBtn); $('ledBtn').value = s.ledBtn;
  mets('ledN', c.NOMBRE_LED); $('ledNn').textContent = s.ledN ? 'Ton nombre. Vide la case pour revenir à l\'estimation.' : 'Estimation. Mets le vrai nombre après avoir coupé le ruban.'; mets('ledRang', c.NOMBRE_RANGEES);
  $('ledOrdre').value = s.ledOrdre; $('ledOff').value = s.ledOff; if ($('ledOff').value === '') { $('ledOff').add(new Option(`Après ${s.ledOff} h`, s.ledOff)); $('ledOff').value = s.ledOff; } $('ledInv').checked = s.ledInv; $('ledWifi').checked = s.ledWifi; $('wifibox').hidden = !s.ledWifi; mets('ledNom', c.WIFI_NOM); mets('ledCode', s.ledCode); if (document.activeElement !== $('ledCode')) $('wifinote').textContent = 'Donne-le à la personne qui reçoit l\'enseigne.';
  const t = programme(c); if (document.activeElement !== $('src') && t !== codeVu) { codeVu = t; const y = $('src').scrollTop, x = $('src').scrollLeft; $('src').value = t; colorie(t); $('src').scrollTop = y; $('src').scrollLeft = x; $('src').onscroll(); } etatCode(codeVu); $('codeback').hidden = !s.ledSrc;
  press($('ledAlim'), b => b.dataset.s === s.ledAlim); $('schema').innerHTML = schema(c, s.ledAlim);
  const li = (id, l) => $(id).innerHTML = l.map(x => `<li>${x}</li>`).join(''), par = Math.ceil(c.NOMBRE_LED / c.NOMBRE_RANGEES), n = D?.n || 1;
  li('materiel', [...materiel(c, s.ledAlim), ...(D?.fixes ? [`${D.fixes} vis à bois ou autotaraudeuses de 3 × 12 mm, tête fraisée, pour le couvercle`] : [])].map(esc)); planLed();
  li('montage', ['Mets d\'abord le code dans la carte (partie suivante), puis débranche tout avant de souder.',
    D?.bandes?.length ? `${D.bandes.length > 1 ? `Coupe 2 bandeaux d'un seul morceau : ${chemin().map(b => b.n).join(' et ')} LED. Colle chacun` : `Coupe 1 bandeau d'un seul morceau : ${D.bandes[0].n} LED. Colle-le`} au fond du couvercle, bien droit, en suivant le plan ci-dessous. Nettoie la place à l'alcool avant.` : `Coupe le ruban aux traits de découpe : ${c.NOMBRE_RANGEES > 1 ? `${c.NOMBRE_RANGEES} bandes d'environ ${par} LED` : `une bande de ${c.NOMBRE_LED} LED`}. Colle-les dans le couvercle, tournées vers la façade.`,
    ...(D?.bandes?.length > 1 ? ['Relie la fin de chaque bande au début de la suivante : 5V à 5V, GND à GND, DOUT à DIN. Les flèches du ruban suivent les numéros.'] : c.NOMBRE_RANGEES > 1 ? ['Pose une ligne sur deux dans l\'autre sens. Relie la fin de chaque ligne au début de la suivante : 5V à 5V, GND à GND, DOUT à DIN. Les flèches du ruban suivent le chemin.'] : ['Commence par le bout marqué d\'un point sur le plan : les flèches du ruban partent de là.']), ...(n > 1 ? [`Ton enseigne est en ${n} morceaux : fais passer ces trois fils d'un morceau à l'autre avant de fermer.`] : []),
    `Soude le 5V et le GND du ruban sur ${usb ? 'les broches 5V et GND de la carte' : 'l\'alimentation, avec le fusible sur le fil +. Relie aussi le 5V et le GND de la carte'}.`,
    `Soude la résistance entre GPIO ${c.BROCHE_LED} et DIN, près du ruban. Garde ce fil court, 10 à 15 cm.`, 'Soude le condensateur entre 5V et GND, à l\'entrée du ruban. La bande claire sur le côté marque le moins, côté GND.',
    ...(c.BROCHE_BOUTON >= 0 ? [`Relie le bouton entre GPIO ${c.BROCHE_BOUTON} et GND, sans résistance. S'il a quatre pattes, soude deux pattes en diagonale.`, ...(D?.btn ? ['Glisse-le entre les deux murs du couvercle, la tige dans le trou. Vérifie qu\'il clique, puis bloque le corps contre les murs avec un point de colle en gel, sans toucher la tige. Contourne-le avec le ruban.'] : [])] : []),
    ...(D?.vis === 'support' ? ['Pose la carte sur son support, composants vers toi et broches vers le couvercle : penche-la, glisse le bout sans prise à fond sous les deux griffes, puis appuie sur les deux coins du côté USB jusqu\'au clic. Pas de colle. Pour la retirer, pousse les deux clips vers l\'extérieur avec l\'ongle.'] : D?.vis ? [s.visL === 22 && s.visl === 12 ? 'Pose la carte entre les quatre trous et serre-la avec deux petits colliers passés dans les trous. Glisse un morceau de plastique isolant dessous.' : `Visse la carte dans les quatre trous ${D.vis === 'socle' ? 'du socle' : 'du couvercle'}, avec une entretoise en nylon de 3 mm sous chaque coin : les soudures ne doivent pas toucher le plastique.`] : []),
    'Vérifie au multimètre que le 5V et le GND ne se touchent pas. Isole les soudures avec de la gaine.', ...(D?.fixes ? [`Passe le câble USB dans le trou et branche-le. Pose le couvercle, puis serre les ${D.fixes} vis à la main, en croix.`] : []), usb ? 'Branche le chargeur, puis surveille les 2 premières heures. L\'intérieur doit rester sous 45 °C.' : 'Ne branche jamais l\'USB et l\'alimentation en même temps. Allume, puis surveille les 2 premières heures : l\'intérieur doit rester sous 45 °C.']);
  li('flash', ['Installe l\'<b>IDE Arduino 2</b> depuis <a href="https://www.arduino.cc/en/software" target="_blank" rel="noopener">arduino.cc</a>.', 'À gauche, ouvre le <b>gestionnaire de cartes</b>, cherche « esp32 » et installe <b>esp32 par Espressif Systems</b>, version 3. L\'autre, « Arduino ESP32 Boards », ne convient pas.', 'Ouvre le <b>gestionnaire de bibliothèques</b> et installe <b>Adafruit NeoPixel</b>.',
    'Exporte le code ici, puis ouvre le fichier .ino. L\'IDE propose de créer un dossier : accepte.', `Branche la carte. Dans <b>Outils &gt; Type de carte &gt; esp32</b>, choisis <b>${k.arduino}</b>, puis son port dans <b>Outils &gt; Port</b>.`,
    ...(k.cdc ? ['Mets <b>Outils &gt; USB CDC On Boot</b> sur <b>Enabled</b>.'] : []), 'Clique sur la flèche <b>Téléverser</b>. La première fois, compte quelques minutes.', 'Quand c\'est fini, appuie sur le bouton RESET (ou EN) de la carte. Débranche, câble le ruban et rebranche.',
    ...(s.ledWifi ? [`Sur ton téléphone, rejoins le Wi-Fi <b>${esc(c.WIFI_NOM)}</b> avec le code <b>${esc(c.WIFI_CODE)}</b>, puis ouvre <b>http://192.168.4.1</b>. Il n'y a pas d'internet sur ce Wi-Fi, c'est normal : reste connecté.`] : [])]);
  li('aide', ['<b>Aucun port n\'apparaît :</b> change de câble, beaucoup ne font que charger. Sur un ESP32 DevKit, installe aussi le pilote CP210x ou CH340.', '<b>Le téléversement échoue :</b> garde BOOT appuyé, appuie sur RESET, relâche RESET puis BOOT, et recommence.', '<b>Rien ne s\'allume :</b> vérifie que le fil de données arrive sur DIN et pas DOUT, et que tous les GND sont reliés.', '<b>Les couleurs sont fausses :</b> change l\'ordre des couleurs, puis téléverse à nouveau.',
    '<b>Les LED clignotent au hasard :</b> l\'ESP32 parle en 3,3 V et le ruban attend 5 V. Raccourcis le fil de données ou ajoute un convertisseur 74AHCT125.', '<b>La carte redémarre :</b> le chargeur est trop faible. Prends-en un de 2 A ou baisse le courant maximum.', '<b>Le dégradé est coupé :</b> corrige le nombre de LED et de lignes de ruban.', ...(c.carte === 's3' && usb ? ['<b>Pas de 5 V sur la broche 5V :</b> sur certaines cartes S3, il faut souder le pont IN-OUT au dos.'] : [])]);
  if (!bandeRaf) { ledAvant = 0; bandeRaf = requestAnimationFrame(peintBande); }
}
const calme = matchMedia('(prefers-reduced-motion:reduce)');
function colonnes(t) { // même enchaînement et même fondu que dans le programme
  const c = cfg(), n = Math.ceil(c.NOMBRE_LED / c.NOMBRE_RANGEES); if (c.DUREE_SUITE && !suiteT) suiteT = t; if (!c.DUREE_SUITE) suiteT = 0;
  const e = c.DUREE_SUITE ? c.SUITE[Math.floor((t - suiteT) / 4000) % c.SUITE.length] : c.EFFET; if (!passe) passe = { e, avant: e, t: -1e9 }; if (passe.e !== e) passe = { e, avant: passe.e, t };
  $('ledEff').querySelectorAll('button').forEach(b => b.classList.toggle('joue', !!c.DUREE_SUITE && +b.dataset.s === e)); return images(c, e, n, ledT, passe.avant, Math.min(1, (t - passe.t) / 800));
}
let colVues = null; const bande3d = () => colVues ||= colonnes(performance.now());
function peintBande(t) {
  bandeRaf = step === 'code' ? requestAnimationFrame(peintBande) : 0; if (ledAvant && t - ledAvant < 30) return;
  if (ledAvant && !calme.matches) ledT = (ledT + Math.min(.1, (t - ledAvant) / 1000) * allure(s.ledVit)) % 3600; else if (calme.matches) ledT = 2.3; ledAvant = t; colVues = colonnes(t);
  const cv = $('bande'), w = Math.round(cv.clientWidth * devicePixelRatio), h = Math.round(44 * devicePixelRatio); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const x = cv.getContext('2d'), p = w / colVues.length, r = Math.min(p * .38, h * .3); x.clearRect(0, 0, w, h);
  colVues.forEach((c, i) => { x.fillStyle = `rgb(${c.map(v => Math.round(v)).join()})`; x.beginPath(); x.roundRect(p * (i + .5) - r, h / 2 - r, 2 * r, 2 * r, r * .35); x.fill(); });
}

// --- mes créations ---
function garde() {
  if (!D) return toast('Termine d\'abord ta création : l\'aperçu doit s\'afficher.'); const l = lire('enseigne-projets', []), id = cur[mode] && l.some(p => p.id === cur[mode]) ? cur[mode] : Date.now().toString(36) + Math.random().toString(36).slice(2, 6), i = l.findIndex(p => p.id === id);
  const p = { id, mode, nom: s.name.trim() || 'Logo', date: Date.now(), prix: C && !C.erreur ? C.ttc : 0, taille: `${Math.round(D.width)} × ${Math.round(D.height)} mm`, vue: V?.photo() || '', s: photo() }; if (i >= 0) l.splice(i, 1); l.unshift(p);
  if (!ecrire('enseigne-projets', l)) return toast('Plus assez de place dans ce navigateur. Supprime quelques créations.'); cur[mode] = id; save(); toast(i >= 0 ? 'Création mise à jour.' : 'Création enregistrée.');
}
function liste() { const l = lire('enseigne-projets', []); $('list').innerHTML = l.filter(p => st[p.mode]).map(p => `<article><img alt="" src="${/^data:image\/jpeg;base64,[\w+/=]+$/.test(p.vue) ? p.vue : 'data:image/gif;base64,R0lGODlhAQABAAAAACw='}"><div><b>${esc(p.nom)}</b><span class="note">${p.mode === 'logo' ? 'Logo, ' : ''}${esc(p.taille)}${+p.prix ? `, ${eur(+p.prix)}` : ''}</span><div class="two"><button class="b main" data-a="ouvre" data-i="${esc(p.id)}">Ouvrir</button><button class="b" data-a="copie" data-i="${esc(p.id)}">Copier</button><button class="b" data-a="jette" data-i="${esc(p.id)}">Effacer</button></div></div></article>`).join('') || '<p>Rien ici pour l\'instant. Touche « Enregistrer » pour garder une création et la retrouver plus tard.</p>'; $('backup').disabled = !l.length; }
function action(b) {
  const l = lire('enseigne-projets', []), i = l.findIndex(p => p.id === b.dataset.i), p = l[i]; if (!p) return;
  if (b.dataset.a === 'ouvre') { if (mode !== p.mode) change(p.mode); note(true); const bed = s.bed; Object.assign(s, p.mode === 'logo' ? LOGO : DEF, p.s, recent(p.s), { bed, roles: { ...p.s.roles } }); cur[mode] = p.id; if (mode === 'prenom') { if (!catOf(s.font)) s.font = DEF.font; cat = catOf(s.font); polices(); } else openLogo(s.src, s.name); $('lib').close(); tout(); toast(`${p.nom} est ouvert.`); }
  else if (b.dataset.a === 'copie') { l.splice(i, 0, { ...p, id: Date.now().toString(36) + 'c', nom: `${p.nom} (copie)`.slice(0, 60), date: Date.now() }); ecrire('enseigne-projets', l) ? liste() : $('libmsg').textContent = 'Plus assez de place dans ce navigateur.'; }
  else if (b.textContent !== 'Sûr ?') { b.textContent = 'Sûr ?'; setTimeout(() => { if (b.isConnected) b.textContent = 'Effacer'; }, 3000); }
  else { l.splice(i, 1); ecrire('enseigne-projets', l); if (cur[p.mode] === p.id) cur[p.mode] = ''; liste(); }
}

// --- ventes : commandes payées de la boutique, avec le bénéfice de chacune ---
let recues = null, periode = 'mois', venteT = 0, aMesurer = new Map();
async function ventes() {
  const n = ++venteT, dit = t => { $('vmsg').textContent = t; $('vmsg').hidden = !t; };
  if (!demo && !Boutique.qui()) { recues = null; $('vbox').hidden = true; return dit('Touche « Gérer les commandes » pour te connecter avec ton compte vendeur, puis reviens ici.'); }
  if (!recues) dit('Chargement de tes commandes…');
  try { if (!await Boutique.admin()) { $('vbox').hidden = true; return dit('Ce compte n\'est pas un compte vendeur.'); } const l = await Boutique.toutes(); if (n !== venteT) return; recues = l.filter(c => PAYEES.includes(c.statut)).sort((a, b) => new Date(b.paye || b.cree) - new Date(a.paye || a.cree)); dit(demo ? 'Démonstration : ce sont les commandes d\'essai passées depuis ce navigateur.' : ''); peinsVentes(); }
  catch (e) { if (n === venteT) dit(e.clair ? e.message : 'Tes commandes ne se chargent pas. Réessaie dans un instant.'); }
}
function peinsVentes() {
  if (!recues) return; const b = $('lieu').querySelector('[data-l=ventes]'), nb = recues.filter(c => c.statut === 'payee').length; b.querySelector('b')?.remove(); if (nb) b.insertAdjacentHTML('beforeend', `<b aria-label="${nb} à fabriquer">${nb}</b>`);
  $('vbox').hidden = false; press($('vper'), x => x.dataset.s === periode); const j = new Date(), l = recues.filter(c => { const d = new Date(c.paye || c.cree); return periode === 'tout' || d.getFullYear() === j.getFullYear() && (periode === 'an' || d.getMonth() === j.getMonth()); });
  const g = l.map(c => connue(c.id) ? benefice(c, connue(c.id), P) : null), attend = l.filter((c, i) => !g[i] && !aMesurer.has(c.id)), rate = l.filter((c, i) => !g[i] && aMesurer.get(c.id) === 'rate').length, reste = g.filter(x => !x).length - rate, som = f => g.reduce((a, x) => a + (x ? f(x) : 0), 0), gain = som(x => x.gain);
  $('vsum').innerHTML = `<div><dt>Commandes</dt><dd>${l.length}</dd></div><div><dt>Ventes</dt><dd>${eur(l.reduce((a, c) => a + +c.detail.total, 0))}</dd></div><div class="gros${gain < 0 ? ' perte' : ''}"><dt>Ton bénéfice</dt><dd>${reste && !g.some(Boolean) ? 'calcul…' : eur(gain)}</dd></div>`;
  $('vnote').textContent = !l.length ? '' : `${reste ? `Calcul en cours pour ${reste} commande${reste > 1 ? 's' : ''}. ` : ''}${rate ? `${rate} commande${rate > 1 ? 's' : ''} sans bénéfice calculé, non comptée${rate > 1 ? 's' : ''}. ` : ''}Bénéfice après matière, électronique, machine, emballage${som(x => x.tva) ? ', TVA' : ''} et frais de paiement estimés${som(x => x.travail) ? `. En plus, ${eur(som(x => x.travail))} paient ton temps de travail` : ''}. Hors livraison, impôts et cotisations.`;
  $('vlist').innerHTML = l.map((c, i) => `<a href="commandes.html#c=${encodeURIComponent(c.id)}"><img alt="" src="${/^data:image\/jpeg;base64,[\w+/=]+$/.test(c.vue) ? c.vue : 'data:image/gif;base64,R0lGODlhAQABAAAAACw='}"><span><b>${esc(c.nom)}</b><small>N° ${esc(c.numero)}, ${new Date(c.paye || c.cree).toLocaleDateString('fr-BE')}${c.detail.qty > 1 ? `, × ${esc(c.detail.qty)}` : ''}<br>${esc(c.contact.nom)}<br>${STATUTS[c.statut]}</small></span><span class="vp"><b>${eur(+c.detail.total)}</b><small class="${g[i]?.gain < 0 ? 'perte' : 'gagne'}">${g[i] ? `${g[i].gain < 0 ? '−' : '+'} ${eur(Math.abs(g[i].gain))}` : aMesurer.get(c.id) === 'rate' ? 'à vérifier' : 'calcul…'}</small></span></a>`).join('') || '<p>Aucune commande payée sur cette période.</p>';
  if (step === 'ventes') for (const c of attend) { aMesurer.set(c.id, 'cours'); mesure(c.id, Boutique.design).then(() => aMesurer.delete(c.id), e => { console.error(e); aMesurer.set(c.id, 'rate'); }).then(peinsVentes); }
}

// --- démarrage ---
function start(h) {
  Object.assign(st.prenom, lire('enseigne', {})); Object.assign(st.logo, lire('enseigne-logo', {})); const e = lire('enseigne-etat', {}); Object.assign(P, lire('enseigne-tarifs', {}));
  for (const [k, c] of [['prenom', 'enseigne'], ['logo', 'enseigne-logo']]) Object.assign(st[k], recent(lire(c, {}))); // support surélevé et bandeau d'un seul tenant
  if (!localStorageVu()) for (const k in st) st[k].bed = 330; // ancienne version : passe au plateau de l'A2L
  if (h?.prenom) { Object.assign(st.prenom, h.prenom); Object.assign(st.logo, h.logo); Object.assign(P, h.P); Object.assign(e, h.e); }
  mode = e.mode === 'logo' ? 'logo' : 'prenom'; Object.assign(cur, e.cur); if (STEPS.some(x => x[0] === e.step)) step = e.step; s = st[mode]; if (!catOf(st.prenom.font)) st.prenom.font = DEF.font; cat = catOf(st.prenom.font);
  const o = lire('enseigne-ouvre', null); if (o?.s && st[o.mode]) { try { localStorage.removeItem('enseigne-ouvre'); } catch { /* lecture seule */ } mode = o.mode; s = st[mode]; Object.assign(s, mode === 'logo' ? LOGO : DEF, o.s, recent(o.s), { roles: { ...o.s.roles } }); cur[mode] = ''; step = 'fichiers'; if (!catOf(st.prenom.font)) st.prenom.font = DEF.font; cat = catOf(st.prenom.font); setTimeout(() => toast(`Commande ${o.nom} ouverte.`), 600); }
  build(); polices(); va(step); tarifs(); marks(); tout(); note(true); openLogo(st.logo.src, st.logo.name);
  apercu($('stage'), () => ({ s, on, vue: view, bob: bobVue }), m => $('wait').textContent = m).then(v => { V = v; if (v) { $('wait').remove(); v.set(D); led(); } });
}
function localStorageVu() { try { const v = localStorage.getItem('enseigne-v'); localStorage.setItem('enseigne-v', '2'); return v; } catch { return '2'; } }
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ ...st, P, e: { mode, step, cur } })); if (hot?.ready) hot.ready(start); else start(hot?.data);
