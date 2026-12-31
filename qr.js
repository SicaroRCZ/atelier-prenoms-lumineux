// Section QR code de l'atelier : lit un QR code, le redessine et en fait un panneau lumineux.
import { GLOW, BODY, CATS, FONTS, catOf } from './catalogue.js';
import { TARIFS, calcul } from './prix.js';
import { demande } from './moteur.js';
import { apercu } from './vue3d.js';
import { toile, pixels, releve, choisis, proche, blanc, prendsLogo, analyseImage } from './lecture-qr.js';
import { qrcode } from './vendor/qrcode.mjs';

qrcode.stringToBytes = t => [...new TextEncoder().encode(t)]; // les accents passent
const $ = i => document.getElementById(i), fr = (v, n = 2) => String(+v.toFixed(n)).replace('.', ','), eur = v => v.toFixed(2).replace('.', ',') + ' €';
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const EXEMPLE = 'https://example.com', NOIR = '#1b1a1a', BLANC = '#f6f4ee';
const DEF = { nom: '', lien: EXEMPLE, motif: 'traits', coins: 'carres', orig: null, fort: false, bodyc: NOIR, qrc: '', glowc: '#f4f8ff', taille: 250, depth: 40, bord: 16, haut: '', bas: '', police: 'poppins', texteH: 16, support: 'pieds', part: 28, fond: 'original', logo: null, bobs: [], fin: true, light: 'uni', glow2: '#ffffff', anim: '' };
const STEPS = [['code', 'QR code', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z'], ['texte', 'Texte', 'M5 7V5h14v2M12 5v14M9 19h6'], ['logo', 'Logo', 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4'], ['couleurs', 'Couleurs', 'M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z'], ['taille', 'Taille', 'M4 14V4h10M20 10v10H10M4 4l16 16'], ['fichiers', 'Fichier', 'M12 4v11M7 11l5 5 5-5M5 20h14']];
const REG = { taille: [['taille', 'Côté du panneau', 150, 300, 10], ['depth', 'Profondeur', 32, 60, 1], ['bord', 'Largeur du cadre', 15, 30, 1]], logo: [['part', 'Taille du logo', 14, 38, 1]], texte: [['texteH', 'Hauteur des lettres', 8, 30, 1]] };

let s = { ...DEF, ...lire('enseigne-qr', {}) }, step = 'code', view = 'front', on = true, D = null, V = null, img = null, imgQR = null, art = null, trace = null, pertes = [], libres = [], tour = 0, encours = false, id = lire('enseigne-qr-id', '');
const P = { ...TARIFS, ...lire('enseigne-tarifs', {}) };
const press = (box, v) => $(box).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === v));
let tt = 0; const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 3500); };
const dis = (t, bad) => { $('msg').textContent = t; $('msg').hidden = !t; $('msg').classList.toggle('bad', !!bad); };

// --- lecture d'un QR code ---
let lecteur = null; const jsqr = () => lecteur ||= new Promise((ok, ko) => { const e = document.createElement('script'); e.src = 'vendor/jsqr.js'; e.onload = () => ok(self.jsQR); e.onerror = () => { lecteur = null; ko(Error('lecteur')); }; document.head.append(e); });
async function lisQR(im, W, H) { // plusieurs tailles, avec une marge blanche : une capture serrée passe aussi
  const lit = await jsqr(), max = Math.max(W, H);
  for (const t of [600, 1000, 380, 1600]) { const k = t / max; if (k > 4) continue; const m = Math.round(t * .08), c = toile(W * k + 2 * m, H * k + 2 * m), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, m, m, W * k, H * k); const r = lit(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); if (r?.data) return { texte: r.data, r, c }; }
  if ('BarcodeDetector' in self) try { const r = await new BarcodeDetector({ formats: ['qr_code'] }).detect(im); if (r[0]?.rawValue) return { texte: r[0].rawValue }; } catch { /* pas pris en charge */ }
  return null;
}
async function importeQR(f) {
  if (!f) return; const dit = t => $('qrdit').textContent = t; if (!/^image\//.test(f.type)) return dit('Ce fichier n\'est pas une image. Choisis un PNG, un JPG ou un SVG.');
  dit('Lecture du QR code…'); const u = URL.createObjectURL(f);
  try { const im = new Image(); im.src = u; await im.decode(); let q = await lisQR(im, im.naturalWidth || 800, im.naturalHeight || 800); const t = q?.texte; if (!t) dit('Je n\'arrive pas à lire ce QR code. Prends une image nette, bien en face, ou colle le lien ci-dessous.'); else if (t.length > 400) dit('Ce QR code contient trop de texte pour un panneau. Utilise un lien plus court.'); else { s.lien = t; await reprends(q); peins(); update(); dit(s.orig ? 'QR code repris à l\'identique. Le panneau est à jour.' : 'Lien lu, mais le dessin n\'a pas pu être repris : il est refait. Essaie une image plus nette, bien en face.'); } }
  catch (e) { console.error(e); dit(e.message === 'lecteur' ? 'Le lecteur ne s\'est pas chargé. Vérifie ta connexion, puis réessaie.' : 'Cette image ne s\'ouvre pas. Essaie un PNG ou un JPG.'); } finally { URL.revokeObjectURL(u); }
}
function matrice(t) { const q = qrcode(0, 'H'); q.addData(t); q.make(); const n = q.getModuleCount(); return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c))); }

// garde le dessin exact : les cases si ce sont de simples carrés, l'image redressée sinon
async function reprends({ r, c }) {
  s.orig = null; imgQR = null; s.fort = false; const o = r && releve(c, r); if (!o) { if (s.motif === 'original') s.motif = 'traits'; return; }
  const cases = o.M.map(l => l.map(v => v ? 1 : 0).join('')).join('|'), modele = toile((o.n + 8) * 8), x = modele.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, 1e4, 1e4); x.fillStyle = '#000'; o.M.forEach((l, y) => l.forEach((v, k) => { if (v) x.fillRect((k + 4) * 8, (y + 4) * 8, 8, 8); }));
  const d = pixels(modele), juste = (await jsqr())(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' })?.data === s.lien; if (!juste && o.simple) { if (s.motif === 'original') s.motif = 'traits'; return; }
  s.orig = { n: o.n, cases, juste, vue: o.simple ? '' : o.vue.toDataURL('image/png'), apercu: reduit(o.vue) }; s.motif = 'original'; s.coins = 'carres'; await ouvreQR();
  // la couleur du QR code suit l'original quand elle n'est ni noire ni celle du corps
  const m = o.simple ? o.teinte : sombreDe(imgQR)?.rgb || o.teinte, vif = Math.max(...m) - Math.min(...m) > 45; s.qrc = vif && proche(m, [rgb(s.bodyc)])[1] > 16 ? enHex(m) : ''; s.bobs = [];
}
const reduit = c => { const o = toile(220, 220 * c.height / c.width); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/png'); };
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), enHex = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
async function ouvreQR() { imgQR = null; if (s.orig?.vue) try { imgQR = await analyseImage(s.orig.vue, 1); } catch (e) { console.error(e); s.orig = null; } }
const sombreDe = i => i?.zones.filter(z => !z.bg && !z.clear && !z.inner && z.L < 65).sort((a, b) => b.share - a.share)[0]; // la couleur des cases
const grille = () => s.orig && !s.fort && (s.motif === 'original' || s.orig.juste) ? s.orig.cases.split('|').map(l => [...l].map(v => v === '1')) : null;

// --- logo ---
const places = () => s.qrc ? 1 : 2; // bobines libres, sur les quatre de l'AMS
async function importeLogo(f) {
  if (!f) return; if (!/^image\//.test(f.type)) { $('logodit').textContent = 'Ce fichier n\'est pas une image.'; return; } const u = URL.createObjectURL(f);
  try { s.logo = await prendsLogo(u, f.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Logo', /svg/.test(f.type)); s.bobs = []; await ouvreLogo(); const v = img && visibles('original').every(z => blanc(z.rgb)); s.fond = v ? 'corps' : 'original'; s.part = Math.max(s.part, 28); part0 = s.part; ajuste = true; peins(); update(); }
  catch (e) { console.error(e); s.logo = null; img = null; peins(); $('logodit').textContent = 'Cette image ne s\'ouvre pas. Essaie un PNG ou un JPG.'; } finally { URL.revokeObjectURL(u); }
}
async function ouvreLogo() { img = null; if (s.fond === true || s.fond === false) s.fond = 'original'; if (s.logo) try { img = await analyseImage(s.logo.src, s.logo.flou || 1); } catch (e) { console.error(e); s.logo = null; } }
const visibles = f => img.zones.filter(z => !z.clear && !((z.bg || z.inner && img.zones.some(q => q.bg)) && f === 'sans'));
// image -> contours : chaque couleur va à la bobine la plus proche ; gris : zone des cases du QR code
function contours(im, garde, cible) {
  const roles = {}, teinte = {}, T = [rgb(BLANC), rgb(s.bodyc), ...(s.qrc ? [rgb(s.qrc)] : []), ...libres], base = s.qrc ? 1 : 0;
  for (const z of im.zones) {
    if (z.clear) { roles[z.k] = garde === 'corps' ? 'dark' : 'off'; continue; } if ((z.bg || z.inner) && (garde === 'sans' || garde === 'corps' && im.zones.some(q => q.bg && !q.clear))) { roles[z.k] = garde === 'corps' ? 'dark' : 'off'; continue; }
    if (z === cible) { roles[z.k] = s.qrc ? 'light' : 'dark'; teinte[z.k] = 1; continue; } const [k, e] = blanc(z.rgb) ? [0, 0] : proche(z.rgb, T); if (e > 12 && z.share > .012) pertes.push([enHex(z.rgb), k]);
    if (!k) roles[z.k] = 'off'; else if (k === 1) roles[z.k] = 'dark'; else { roles[z.k] = 'light'; teinte[z.k] = k - 1; }
  }
  const a = Trace.art(im, roles, .7, '', teinte); return { ...a, large: im.largeur / im.hauteur };
}
function prepare() { // bobines du moment, puis contours du QR code et du logo
  const items = [], q = s.motif === 'original' && !s.fort && imgQR, cible = q && sombreDe(imgQR); pertes = [];
  if (q) for (const z of imgQR.zones) if (z !== cible && !z.clear && !blanc(z.rgb) && z.share > .003) items.push({ rgb: z.rgb, w: z.share }); if (img && s.logo) for (const z of visibles(s.fond === 'corps' ? 'sans' : s.fond)) if (!blanc(z.rgb) && z.share > .004) items.push({ rgb: z.rgb, w: z.share * .12 });
  libres = choisis(items, [rgb(BLANC), rgb(s.bodyc), ...(s.qrc ? [rgb(s.qrc)] : [])], places()); if (s.bobs.length !== libres.length) s.bobs = libres.map(enHex);
  trace = q && cible ? contours(imgQR, 'original', cible) : null; art = img && s.logo ? contours(img, s.fond) : null; if (art && !art.all.length) art = null;
}
const teintes = () => [...(s.qrc ? [s.qrc] : []), ...s.bobs];

// --- calcul : une demande à la fois, toujours la plus récente ---
const net = t => t.trim().replace(/\s+/g, ' ');
let raf = 0; function update() { ecrire('enseigne-qr', s); tour++; $('go').disabled = $('bambu').disabled = true; clearTimeout(raf); raf = setTimeout(compute, 160); }
async function compute() {
  if (encours) return; encours = true;
  for (let n = -1; n !== tour;) { n = tour; let d = null, m = ''; const lent = setTimeout(() => dis('Calcul de l\'aperçu…'), 400);
    try {
      const t = s.lien.trim(); if (!t) m = 'Importe un QR code ou colle un lien.';
      else { const qr = grille() || matrice(t); prepare(); let zone = null; if (art) { const n = qr.length, a = Math.sqrt(art.large), max = Math.min(n * .56, n - 15); let w = n * s.part / 100 * a, h = n * s.part / 100 / a; const k = Math.min(1, max / Math.max(w, h)); w *= k; h *= k; zone = [w, h]; }
        d = await demande({ type: 'qr', o: { qr, taille: s.taille, depth: s.depth, bord: s.bord, motif: s.motif === 'original' ? 'carres' : s.motif, coins: s.motif === 'original' ? 'carres' : s.coins, trace, support: s.support, qrPart: !!s.qrc, art, zone, haut: net(s.haut), bas: net(s.bas), police: s.police, texteH: s.texteH } }); if (!d.ok) { d = null; m = 'Cette combinaison ne passe pas. Change un peu la taille du logo ou le style.'; } }
    } catch (e) { console.error(e); d = null; m = e.message === 'police' ? 'Cette police ne s\'est pas chargée. Vérifie ta connexion.' : 'Cette combinaison ne passe pas. Change un réglage.'; }
    clearTimeout(lent); if (n !== tour) continue; D = d; dis(m, true); await resultat(); }
  encours = false;
}
async function resultat() {
  const pret = !!D; $('go').disabled = $('bambu').disabled = !pret; V?.set(D); argent(); if (!D) { $('dim').textContent = '–'; $('fit').textContent = $('lecture').textContent = ''; return; }
  $('dim').textContent = `${D.width} × ${Math.round(D.height)} × ${D.depth} mm`; $('fit').textContent = `${D.height >= 312 ? 'Hauteur maximum de ton A2L : le QR code est un peu réduit pour laisser la place au texte. ' : 'Tient en un seul morceau sur ton A2L. '}Un point du QR code mesure ${fr(D.cell, 1)} mm.`;
  $('textedit').textContent = D.miss.length ? `Cette police n'a pas : ${[...new Set(D.miss)].join(' ')}. Choisis-en une autre.` : D.fin ? 'Des traits sont trop fins pour ta buse. Agrandis les lettres ou choisis une police plus épaisse.' : D.reduit ? 'Texte long : les lettres sont réduites pour tenir sur la largeur.' : ''; $('textedit').classList.toggle('bad', !!(D.miss.length || D.fin));
  await verifie();
}

// --- la façade à plat : sert d'aperçu et de test de lecture ---
const rvb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), hex = c => '#' + c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join(''), mele = (a, b) => hex(rvb(a).map((v, i) => v * rvb(b)[i]));
const lum = c => { const [r, g, b] = rvb(c).map(v => v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92); return .2126 * r + .7152 * g + .0722 * b; }, contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const sombre = () => s.qrc || s.bodyc;
function dessine(px, allume, flou = 0) {
  const { S, H, B, K, N, T } = D.face, k = px / S, c = toile(px, H * k), x = c.getContext('2d', { willReadFrequently: true }), chemin = l => { x.beginPath(); for (const p of l) { p.forEach(([a, b], i) => i ? x.lineTo((a + S / 2) * k, (H - b) * k) : x.moveTo((a + S / 2) * k, (H - b) * k)); x.closePath(); } x.fill(); };
  if (flou) x.filter = `blur(${flou}px)`; x.fillStyle = s.bodyc; x.fillRect(0, 0, px, c.height); x.fillStyle = allume ? s.glowc : BLANC; x.fillRect(B * k, B * k, (S - 2 * B) * k, (H - 2 * B) * k);
  x.fillStyle = sombre(); chemin(K); x.fillStyle = s.bodyc; chemin(N); const l = teintes(); for (const [i, p] of T) { x.fillStyle = allume ? mele(l[i - 1] || '#ffffff', s.glowc) : l[i - 1] || '#ffffff'; chemin(p); } return c;
}
let essai = 0, ajuste = false, part0 = 0; // après l'import d'un logo, sa taille descend jusqu'à ce que le QR code se lise
async function verifie() {
  const vuTour = tour, moi = ++essai, e = $('lecture'), f = $('face'), g = dessine(720, on); f.width = g.width; f.height = g.height; f.getContext('2d').drawImage(g, 0, 0);
  const r = contraste(sombre(), s.glowc), r2 = contraste(sombre(), BLANC), faible = Math.min(r, r2) < 4 || lum(sombre()) > Math.min(lum(s.glowc), lum(BLANC));
  $('contraste').textContent = faible ? 'Le QR code ne ressort pas assez. Choisis un corps plus foncé, une lumière plus claire, ou un QR code noir.' : 'Le contraste est bon pour un téléphone.'; $('contraste').classList.toggle('bad', faible);
  e.className = 'attend'; e.textContent = 'Test de lecture…'; const lus = { true: 0, false: 0 }, tailles = [420, 600, 840];
  try { const lit = await jsqr(); for (const a of [true, false]) for (const px of tailles) { const c = dessine(px, a, px / 600), d = c.getContext('2d').getImageData(0, 0, px, c.height); if (lit(d.data, px, c.height, { inversionAttempts: 'dontInvert' })?.data === s.lien.trim()) lus[a]++; } } catch { if (moi === essai) e.textContent = 'Le test de lecture ne s\'est pas chargé.'; return; }
  if (moi !== essai || tour !== vuTour) return; const pire = Math.min(lus.true, lus.false), ok = pire > 0 && !faible; if (ajuste && !pire && s.part > 14) { s.part = Math.max(14, s.part - 3); peins(); return update(); } if (ajuste) { ajuste = false; if (pire && s.part < part0) toast(`Logo réduit à ${s.part} % pour garder ton QR code lisible.`); } e.className = ok ? '' : 'bad';
  e.textContent = ok ? 'Lisible à l\'écran, allumé et éteint.' : !lus.true && !lus.false ? 'Illisible. Réduis le logo ou choisis le style Carrés.' : 'Lecture fragile. Réduis le logo, choisis des repères carrés ou une couleur plus foncée.'; $('renfort').hidden = !s.orig || s.fort || !s.logo || ok && s.part >= 24;
}

function argent() {
  if (!D) { $('info').textContent = $('gain').textContent = $('sum').textContent = ''; $('price').textContent = '–'; return; }
  const c = calcul(D, P), g = Math.round(c.gNoir + c.gBlanc), taille = `${fr(D.width / 10)} × ${fr(D.height / 10, 1)} × ${fr(D.depth / 10)} cm`;
  $('info').innerHTML = `<span>${D.width} × ${Math.round(D.height)} mm</span><b>${c.erreur ? '' : eur(c.ttc)}</b>`; $('price').textContent = c.erreur ? '–' : eur(c.ttc); $('gain').className = c.benef < 0 ? 'bad' : ''; $('gain').textContent = c.erreur || `Coût de revient ${eur(c.cout)}, bénéfice ${eur(c.benef)}.`;
  $('sum').textContent = `Panneau ${s.nom.trim() || 'sans nom'}, ${taille}, ${g} g de filament, environ ${fr(c.h, 0)} h d'impression.`;
  $('montage').innerHTML = [`Coupe ${D.lignes} bandes de ruban WS2812B 5 V, soit ${fr(D.metres)} m et ${D.leds} LED. Colle-les en lignes droites dans le couvercle, tournées vers la façade, sans les plier.`, 'Relie la fin de chaque bande au début de la suivante avec trois petits fils, en suivant les flèches.', `Dans l'atelier, l'étape Code LED écrit le programme de l'ESP32. Mets ${D.leds} LED et 500 mA au maximum. Fixe la carte dans le couvercle avec un isolant dessous.`, 'Passe le câble USB par le trou ovale et bloque-le avec un collier dans les deux petits trous à côté.', 'Ferme avec quatre vis de 3 × 10 mm.', s.support === 'mur' ? 'Accroche le panneau sur deux vis à tête de 8 mm au maximum. Vérifie qu\'il ne bouge pas.' : 'Glisse le cadre dans les deux pieds et bloque-les avec un point de colle. Mets des patins en caoutchouc dessous et fixe le câble au comptoir.'].map(t => `<li>${esc(t)}</li>`).join('');
}

// --- fichiers ---
const nomFichier = () => ('QR ' + (s.nom.trim() || 'panneau')).normalize('NFD').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/ +/g, '_');
function enregistre(nom, data) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' })); a.href = u; a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
async function projet() {
  const dit = t => $('bambumsg').textContent = t; $('bambu').disabled = true; dit('Préparation du projet…');
  try { const q = await demande({ type: 'bambu', nom: s.nom.trim() || 'Panneau QR', corps: s.bodyc, teintes: teintes(), fin: s.fin, seul: false }); if (!q.ok) dit('Cette forme est difficile à imprimer. Change un peu la taille, puis réessaie.'); else { enregistre(nomFichier() + '.3mf', q.data); dit(`Projet enregistré, avec ${q.plateaux} plateau${q.plateaux > 1 ? 'x' : ''}.${q.tour ? '' : ' Il n\'y a pas la place pour la tour de purge : vérifie bien le blanc.'}${s.lien.trim() === EXEMPLE ? ' Attention : le QR code mène encore à la page d\'exemple.' : ''}`); } }
  catch (e) { console.error(e); dit(e.message === 'profils' ? 'Les réglages de l\'A2L ne se sont pas chargés. Vérifie ta connexion.' : 'L\'export n\'a pas abouti. Réessaie.'); } $('bambu').disabled = !D;
}
async function step3d() {
  const dit = t => $('done').textContent = t; $('go').disabled = true; dit('Préparation du fichier…');
  try { const q = await demande({ type: 'export', quoi: 'all', nom: s.nom.trim() || 'Panneau QR', layout: 'print', corps: rvb(s.bodyc), teintes: teintes().map(rvb) }); if (!q.ok) dit('Cette forme ne passe pas. Change un réglage.'); else { enregistre(nomFichier() + '.step', q.text); dit('Fichier enregistré.'); } } catch (e) { console.error(e); dit('L\'export n\'a pas abouti. Réessaie.'); } $('go').disabled = !D;
}

// --- affichage ---
const pastilles = (idc, l) => { $(idc).innerHTML = l.map(([c, n]) => `<button data-s="${c}" style="background:${c}" aria-label="${n}" title="${n}"></button>`).join('') + `<input type="color" id="i-${idc}" aria-label="Autre couleur" title="Autre couleur">`; };
function peins() {
  if (document.activeElement !== $('lien')) $('lien').value = s.lien; if (document.activeElement !== $('nom')) $('nom').value = s.nom;
  $('qrdit').textContent = s.lien.trim() === EXEMPLE ? 'Ceci est un exemple. Importe le QR code du magasin pour le remplacer.' : 'Importe une autre image pour changer de QR code.';
  for (const k of ['motif', 'coins', 'support']) press(k, s[k]); press('finition', s.fin ? 'fin' : 'rapide'); press('qrseg', s.qrc ? 'autre' : 'corps'); $('qrc').hidden = !s.qrc;
  for (const [k, l] of [['bodyc', BODY], ['qrc', BODY], ['glowc', GLOW]]) { press(k, s[k]); $('i-' + k).value = s[k] || NOIR; $('i-' + k).classList.toggle('own', !!s[k] && !l.some(x => x[0] === s[k])); }
  $('coinsnote').textContent = s.coins !== 'carres' ? 'Plus décoratifs, mais certains lecteurs ne les reconnaissent pas. Teste avec plusieurs téléphones avant de vendre.' : 'Les repères carrés sont les plus faciles à lire.';
  $('supnote').textContent = s.support === 'pieds' ? 'Les pieds s\'impriment à part et tiennent le bas du cadre.' : 'Deux trous en forme de serrure sont percés dans le dos.';
  for (const r of Object.values(REG).flat()) { $('i-' + r[0]).value = s[r[0]]; $('o-' + r[0]).textContent = s[r[0]] + (r[0] === 'part' ? ' %' : ' mm'); }
  $('vueqr').hidden = !s.orig; if (s.orig) $('vueqr').src = s.orig.apercu; $('motif').querySelector('[data-s=original]').hidden = !s.orig; $('coinsbox').hidden = s.motif === 'original'; $('fortnote').hidden = !s.fort;
  const l = !!s.logo && !!img; $('logobox').hidden = $('xlogo').hidden = $('logovue').hidden = !l; $('plogo').textContent = l ? 'Changer de logo' : 'Importer un logo'; $('logodit').textContent = l ? s.logo.name : 'Aucun logo ajouté. Si le QR code importé en contient déjà un, il est gardé.'; press('fond', s.fond); prepare();
  if (l) $('logovue').src = s.logo.src; const n = !!(trace || l); $('bobbox').hidden = !n;
  if (n && !document.activeElement?.closest('#bob')) $('bob').innerHTML = [['Corps', s.bodyc], ['Blanc', BLANC], ...(s.qrc ? [['QR code', s.qrc]] : [])].map(([a, c]) => `<div><i style="background:${esc(c)}"></i><span>${a}</span></div>`).join('') + s.bobs.map((c, i) => `<label><input type="color" data-i="${i}" value="${/^#[\da-f]{6}$/i.test(c) ? c : '#ffffff'}"><span>Couleur ${i + 1}</span></label>`).join('');
  const P0 = [['blanc', BLANC], ['corps', s.bodyc], ...(s.qrc ? [['QR', s.qrc]] : []), ...s.bobs.map((c, i) => ['', c])], carre = c => `<i class="teinte" style="background:${esc(c)}"></i>`; const deg = (trace && imgQR?.degrade) || (l && img.degrade) ? 'Un dégradé ou des teintes très proches deviennent une couleur unie : une imprimante à bobines ne peut pas faire mieux. ' : ''; $('bobdit').innerHTML = !n ? '' : deg + (pertes.length ? `Ton imprimante a 4 bobines, donc ces couleurs changent : ${pertes.slice(0, 5).map(([a, k]) => `${carre(a)} devient ${carre(P0[k]?.[1] || BLANC)}`).join(', ')}. Mettre le corps dans une couleur du logo libère une bobine.` : deg ? '' : 'Toutes les couleurs de l\'image sont gardées. Mets ici la vraie couleur de tes bobines.');
  for (const k of ['haut', 'bas']) if (document.activeElement !== $('t-' + k)) $('t-' + k).value = s[k]; if (!catOf(s.police)) s.police = DEF.police;
  marks(); V?.paint();
}
let cat = ''; const faces = new Set(), face = k => { if (faces.has(k)) return; faces.add(k); const f = new FontFace('e-' + k, `url(fonts/${k}.woff)`); f.load().then(() => document.fonts.add(f)).catch(() => faces.delete(k)); };
function polices() { press('cats', cat); $('fonts').innerHTML = CATS[cat].map(([k, n]) => `<button data-s="${k}"><b style="font-family:'e-${k}',sans-serif"></b><span>${n}</span></button>`).join(''); const t = net(s.bas || s.haut).slice(0, 14) || 'Scannez-moi'; $('fonts').querySelectorAll('b').forEach(b => b.textContent = t); CATS[cat].forEach(f => face(f[0])); press('fonts', s.police); }
function marks() { document.querySelectorAll('#views [data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view)); $('led').setAttribute('aria-pressed', on); }
function va(k) { step = k; document.querySelectorAll('[data-step]').forEach(e => e.hidden = e.dataset.step !== k); $('steps').querySelectorAll('button').forEach(b => b.dataset.k === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); const n = STEPS[STEPS.findIndex(x => x[0] === k) + 1]; $('next').hidden = !n; if (k === 'texte') { cat = catOf(s.police); polices(); } if (n) $('next').textContent = `Suivant : ${n[1].toLowerCase()}`; $('panel').scrollTop = 0; if (innerWidth < 900) scrollTo(0, 0); }

function build() {
  $('steps').innerHTML = STEPS.map(([k, l, p]) => `<button data-k="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>${l}</button>`).join(''); $('steps').onclick = e => { const b = e.target.closest('button'); if (b) va(b.dataset.k); }; $('next').onclick = () => va(STEPS[STEPS.findIndex(x => x[0] === step) + 1][0]);
  $('lieu').onclick = e => { const l = e.target.closest('a')?.dataset.l; if (!l) return; const o = lire('enseigne-etat', {}); if (l === 'ventes' || o.step === 'ventes') ecrire('enseigne-etat', { ...o, step: l }); };
  for (const k in REG) { $('r-' + k).innerHTML = REG[k].map(([i, n, a, b, p]) => `<div class="r"><label for="i-${i}">${n}</label><output id="o-${i}"></output><input type="range" id="i-${i}" min="${a}" max="${b}" step="${p}"></div>`).join(''); for (const [i] of REG[k]) $('i-' + i).oninput = e => { s[i] = +e.target.value; $('o-' + i).textContent = s[i] + (i === 'part' ? ' %' : ' mm'); update(); }; }
  for (const k of ['haut', 'bas']) $('t-' + k).oninput = e => { s[k] = e.target.value; update(); }; $('t-suggere').onclick = e => { const b = e.target.closest('button'); if (b) { s.bas = b.textContent; $('t-bas').value = s.bas; update(); } };
  $('cats').innerHTML = Object.keys(CATS).map(k => `<button data-s="${k}">${k}</button>`).join(''); $('cats').onclick = e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.s; polices(); } }; $('fonts').onclick = e => { const b = e.target.closest('button'); if (b) { s.police = b.dataset.s; press('fonts', s.police); update(); } };
  const clic = (i, f) => $(i).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { f(b.dataset.s); peins(); update(); } });
  for (const k of ['motif', 'coins', 'support']) clic(k, v => { s[k] = v; if (k === 'motif' && v === 'original') s.fort = false; }); clic('finition', v => s.fin = v === 'fin'); clic('qrseg', v => { s.qrc = v === 'corps' ? '' : s.qrc || NOIR; });
  for (const [k, l] of [['bodyc', BODY], ['qrc', BODY], ['glowc', GLOW]]) { pastilles(k, l); clic(k, v => s[k] = v); $('i-' + k).oninput = e => { s[k] = e.target.value; peins(); update(); }; }
  $('nom').oninput = e => { s.nom = e.target.value; ecrire('enseigne-qr', s); argent(); }; $('lien').oninput = e => { s.lien = e.target.value; if (s.orig) { s.orig = null; imgQR = null; s.fort = false; if (s.motif === 'original') s.motif = 'carres'; $('vueqr').hidden = true; press('motif', s.motif); $('motif').querySelector('[data-s=original]').hidden = true; $('coinsbox').hidden = false; } update(); }; $('lien').onblur = peins;
  for (const [b, f, d, g] of [['pqr', 'fqr', 'dqr', importeQR], ['plogo', 'flogo', 'dlogo', importeLogo]]) { $(b).onclick = () => $(f).click(); $(f).onchange = e => { g(e.target.files[0]); e.target.value = ''; }; $(d).ondragover = e => { e.preventDefault(); $(d).classList.add('over'); }; $(d).ondragleave = () => $(d).classList.remove('over'); $(d).ondrop = e => { e.preventDefault(); $(d).classList.remove('over'); g(e.dataTransfer.files[0]); }; }
  addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => e.preventDefault()); addEventListener('paste', e => { const f = e.clipboardData?.files[0]; if (f) (step === 'logo' ? importeLogo : importeQR)(f); });
  $('xlogo').onclick = () => { s.logo = null; img = art = null; s.bobs = []; s.fort = false; peins(); update(); }; clic('fond', v => { s.fond = v; s.bobs = []; }); $('renfort').onclick = () => { s.fort = true; s.part = part0 = 28; ajuste = true; if (s.motif === 'original') s.motif = 'carres'; peins(); update(); }; $('bob').oninput = e => { s.bobs[+e.target.dataset.i] = e.target.value; update(); };
  $('views').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'led') { on = !on; V?.set(D); V?.paint(); if (D) verifie(); } else { view = b.dataset.v; V?.go(view); } marks(); };
  $('bambu').onclick = projet; $('go').onclick = step3d;
  $('open').onclick = () => { liste(); $('lib').showModal(); }; $('close').onclick = () => $('lib').close(); $('lib').onclick = e => { if (e.target === $('lib')) $('lib').close(); };
  $('keep').onclick = () => { if (!D) return toast('Attends que l\'aperçu s\'affiche.'); const l = lire('enseigne-qr-projets', []), i = l.findIndex(p => p.id === id); if (i < 0) id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); else l.splice(i, 1); l.unshift({ id, nom: s.nom.trim() || 'Panneau sans nom', lien: s.lien, vue: V?.photo() || '', s }); if (!ecrire('enseigne-qr-projets', l)) return toast('Plus assez de place dans ce navigateur. Efface quelques panneaux.'); ecrire('enseigne-qr-id', id); toast(i < 0 ? 'Panneau enregistré.' : 'Panneau mis à jour.'); };
  $('fresh').onclick = () => charge({ ...DEF, bobs: [] }, ''); $('list').onclick = e => { const b = e.target.closest('button'); if (!b) return; const l = lire('enseigne-qr-projets', []), i = l.findIndex(p => p.id === b.dataset.i); if (i < 0) return; if (b.dataset.a === 'ouvre') charge({ ...DEF, ...l[i].s }, l[i].id); else if (b.dataset.a === 'copie') charge({ ...DEF, ...l[i].s, nom: `${l[i].nom} (copie)`.slice(0, 40) }, ''); else if (b.textContent !== 'Sûr ?') { b.textContent = 'Sûr ?'; setTimeout(() => { if (b.isConnected) b.textContent = 'Effacer'; }, 3000); } else { l.splice(i, 1); ecrire('enseigne-qr-projets', l); if (id === b.dataset.i) id = ''; liste(); } };
}
async function charge(n, i) { s = n; id = i; ecrire('enseigne-qr-id', id); await ouvreLogo(); await ouvreQR(); $('lib').close(); va('code'); peins(); update(); }
function liste() { $('list').innerHTML = lire('enseigne-qr-projets', []).map(p => `<article><img alt="" src="${/^data:image\/jpeg;base64,[\w+/=]+$/.test(p.vue) ? p.vue : 'data:image/gif;base64,R0lGODlhAQABAAAAACw='}"><div><b>${esc(p.nom)}</b><span class="note">${esc(p.lien.slice(0, 60))}</span><div class="two"><button class="b main" data-a="ouvre" data-i="${esc(p.id)}">Ouvrir</button><button class="b" data-a="copie" data-i="${esc(p.id)}">Copier</button><button class="b" data-a="jette" data-i="${esc(p.id)}">Effacer</button></div></div></article>`).join('') || '<p>Rien ici pour l\'instant. Touche « Enregistrer » pour garder un panneau.</p>'; }

build(); va(step); await ouvreLogo(); await ouvreQR(); peins(); update();
apercu($('stage'), () => ({ s, on, vue: view, bob: teintes() }), m => $('wait').textContent = m).then(v => { V = v; if (v) { $('wait').remove(); v.set(D); } });
