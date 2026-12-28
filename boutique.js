import { CATS, FONTS, catOf, STYLES, STYLES_LOGO, SHAPES, SYMBOLS, plat, ANIMS, GLOW, BODY, DEF, LOGO, LOOK, MODELS } from './catalogue.js';
import V2D from './vignettes.js';
import { demande } from './moteur.js';
import { apercu } from './vue3d.js';
import { importe, lisLogo, bobines, artDe, rolesDe, peins, rendus, etat, dessin } from './logo.js';
import { nettoie, prix, envoi, reglages, PAYS } from './tarif.js';
import { C, demo } from './compte.js';
import { esc, err, champ, secret, formulaire as envoie } from './formulaire.js';

const $ = i => document.getElementById(i), $$ = q => document.querySelectorAll(q), eur = v => v.toFixed(2).replace('.', ',') + ' €';
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* navigation privée */ } };
const ETAPES = [['creer', 'Créer'], ['style', 'Style'], ['lumiere', 'Lumière'], ['taille', 'Taille']], TAILLES = { prenom: [['S', 50], ['M', 70], ['L', 100], ['XL', 130]], logo: [['S', 80], ['M', 100], ['L', 125], ['XL', 150]] };
const CHOIX = { // mis en avant ; le reste s'ouvre à la demande
  polices: ['pacifico', 'fredoka', 'lobster', 'titan-one', 'bangers', 'righteous', 'dancing-script', 'baloo-2', 'poppins', 'luckiest-guy', 'orbitron', 'permanent-marker', 'berkshire-swash', 'rye', 'press-start-2p', 'creepster'],
  style: ['plein', 'contour', 'neon', 'double', 'ombre', 'points', 'rayures', 'flammes', 'etoiles', 'coeurs', 'pixel', 'damier'], shape: plat(SHAPES).map(x => x[0]),
  symbol: ['', 'coeur', 'etoile', 'lune', 'couronne', 'eclair', 'patte', 'manette', 'foot', 'papillon', 'fleur', 'planete', 'note', 'drone']
};
const st = { prenom: { ...DEF, name: '', height: 70, ledWifi: false }, logo: { ...LOGO, name: 'Logo', ledWifi: false } }; let mode = 'prenom', etape = 'creer', qty = 1, s = st.prenom, D = null, V = null, R = reglages({}), img = null, art = null, on = true, vue = 'front', outil = 'l', bobVue = [], livraison = {}, reprise = null;
const tout = {}, garde = () => ecrire('boutique', { mode, etape, qty, livraison, prenom: st.prenom, logo: st.logo }), nom = () => s.name.trim() || (mode === 'logo' ? 'Logo' : 'Nathan');
const design = () => ({ mode, qty, s: { ...s, name: nom() } }), propre = () => nettoie(design());
const presse = (id, v) => $(id).querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === v)), clic = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) f(b.dataset.s, b); });
const svg = t => `<svg viewBox="${t.v}" aria-hidden="true">${t.o ? `<path class="o" d="${t.o}"/>` : ''}<path class="l" d="${t.l}"${t.o ? ' fill-rule="evenodd"' : ''}/></svg>`;

// --- polices, chargées quand elles arrivent à l'écran ---
const faces = new Map(), police = k => { if (!faces.has(k)) { const f = new FontFace('e-' + k, `url(fonts/${k}.woff)`); faces.set(k, f.load().then(() => document.fonts.add(f)).catch(() => faces.delete(k))); } };
const guette = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { police(e.target.dataset.s); guette.unobserve(e.target); } }), { rootMargin: '150px' });
const range = (l, k, v) => tout[k] ? l : [...l.filter(x => x[0] === v && !CHOIX[k].includes(v)), ...CHOIX[k].map(c => l.find(x => x[0] === c)).filter(Boolean)];
let famille = 'Populaires'; // catégorie d'écriture ouverte
function rails() {
  $('famille').innerHTML = ['Populaires', ...Object.keys(CATS)].map(k => `<button data-s="${k}" aria-pressed="${k === famille}">${k}</button>`).join('');
  $('polices').innerHTML = (CATS[famille] || CHOIX.polices.map(k => FONTS.find(f => f[0] === k))).map(([k, n]) => `<button data-s="${k}"><b style="font-family:'e-${k}',sans-serif"></b><span>${n}</span></button>`).join(''); $$('#polices button').forEach(b => guette.observe(b));
  for (const [k, l] of [['style', plat(STYLES)], ['shape', plat(SHAPES)], ['symbol', [['', 'Aucun'], ...plat(SYMBOLS)]]]) $(k).innerHTML = range(l, k, s[k]).filter(([v]) => !(k === 'style' && mode === 'logo' && STYLES_LOGO[v] === '')).map(([v, n]) => `<button data-s="${v}">${v ? svg(V2D[k][v]) : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5" stroke="currentColor" stroke-width="2"/></svg>'}<span>${k === 'style' && mode === 'logo' && STYLES_LOGO[v] || n}</span></button>`).join('');
  for (const k of ['polices', 'style', 'symbol']) { $(k).classList.toggle('tout', !!tout[k]); const b = document.querySelector(`[data-tout=${k}]`); b.dataset.plus ||= b.textContent; b.textContent = tout[k] ? 'Réduire' : b.dataset.plus; }
}
function construis() {
  $('demo').hidden = !demo; $('onglets').innerHTML = ETAPES.map(([k, n]) => `<button data-s="${k}">${n}</button>`).join(''); clic('onglets', va); $('suite').onclick = () => { const i = ETAPES.findIndex(e => e[0] === etape); i < 3 ? va(ETAPES[i + 1][0]) : commande(); };
  $('modeles').innerHTML = MODELS.map(([k, o]) => `<button data-s="${k}" style="--v:${o.light === 'rgb' ? '#c9a8ff' : o.glowc || '#ffdf9f'}">${svg(V2D.model[k])}<span>${k}</span></button>`).join('');
  clic('modeles', k => { const o = MODELS.find(m => m[0] === k)[1]; for (const c of LOOK) st.prenom[c] = c in o ? o[c] : DEF[c]; suisPolice(); rails(); maj(); });
  for (const [id, l] of [['glowc', GLOW], ['glow2', GLOW], ['bodyc', BODY]]) { $(id).innerHTML = l.map(([c, n]) => `<button data-s="${c}" style="--c:${c}" aria-label="${n}" title="${n}"></button>`).join(''); clic(id, v => { s[id] = v; maj(); }); }
  $('anim').innerHTML = ANIMS.map(([k, n]) => `<button data-s="${k}">${n}</button>`).join('');
  clic('mode', v => { mode = v; s = st[v]; rails(); maj(); if (v === 'logo') plan(); }); clic('polices', v => { st.prenom.font = v; police(v); maj(); }); for (const k of ['style', 'shape', 'symbol', 'symPos', 'light', 'anim']) clic(k, v => { s[k] = v; if (k === 'style' && v === 'contour' && s.spacing < 8) s.spacing = 8; maj(); });
  clic('famille', (v, b) => { famille = v; const x = $('famille').scrollLeft; rails(); $('famille').scrollLeft = x; $('polices').scrollLeft = 0; textes(); [...$('famille').children].find(e => e.dataset.s === v).scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); });
  $$('[data-tout]').forEach(b => b.onclick = () => { const k = b.dataset.tout; tout[k] = !tout[k]; rails(); textes(); });
  $('nom').oninput = e => { st.prenom.name = e.target.value; dis(''); maj(); }; $('nom').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
  for (const k of ['frame', 'ledWifi']) $(k).onchange = e => { s[k] = e.target.checked; maj(); }; $('btn').onchange = e => { s.btn = e.target.checked ? 'oui' : ''; maj(); };
  $('height').oninput = e => { s.height = +e.target.value; maj(); }; clic('tailles', v => { s.height = +v; maj(); }); $('moins').onclick = () => { qty = Math.max(1, qty - 1); maj(); }; $('plus').onclick = () => { qty = Math.min(20, qty + 1); maj(); };
  $('vues').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'lum') { on = !on; V?.paint(); } else { vue = b.dataset.v; V?.go(vue); } textes(); };
  // logo
  $('depot').onclick = () => $('fichier').click(); $('fichier').onchange = e => { charge(e.target.files[0]); e.target.value = ''; }; addEventListener('paste', e => { if (mode === 'logo' && e.clipboardData?.files.length) charge(e.clipboardData.files[0]); }); addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) { mode = 'logo'; s = st.logo; rails(); charge(f); } });
  clic('outil', v => { outil = v; textes(); }); clic('facade', v => { st.logo.facade = v; plan(); maj(); }); clic('rendus', i => { const [, r, t] = rendus(img)[+i]; Object.assign(st.logo, { roles: { ...r }, style: t, retouches: '' }); rails(); plan(); maj(); }); $('annule').onclick = () => { st.logo.retouches = ''; plan(); maj(); };
  $('plan').onclick = e => { if (!img) return; const q = e.target.getBoundingClientRect(), k = Math.min(q.width / img.w, q.height / img.h), x = (e.clientX - q.left - (q.width - img.w * k) / 2) / (img.w * k), y = (e.clientY - q.top - (q.height - img.h * k) / 2) / (img.h * k); if (x < 0 || y < 0 || x >= 1 || y >= 1) return; const l = st.logo; l.retouches = [l.retouches, [x.toFixed(4), y.toFixed(4), outil].join()].filter(Boolean).slice(-300).join(';'); plan(); maj(); };
  $('commander').onclick = commande; $('moi').onclick = () => C.qui() ? moncompte() : ouvre('entrer'); $('ferme').onclick = () => $('tiroir').close(); $('tiroir').onclick = e => { if (e.target === $('tiroir')) $('tiroir').close(); }; $('retour').onclick = () => { pile.pop(); montre(); };
}
// ouvre la catégorie de l'écriture choisie, sauf si elle est déjà à l'écran
function suisPolice() { const k = st.prenom.font; if (!(CATS[famille]?.some(f => f[0] === k) ?? CHOIX.polices.includes(k))) famille = CHOIX.polices.includes(k) ? 'Populaires' : catOf(k) || 'Populaires'; }
async function charge(f) {
  if (!f) return; if (!/^image\//.test(f.type)) return dis('Ce fichier n\'est pas une image. Choisis un PNG, un SVG ou un JPG.'); const u = URL.createObjectURL(f);
  try { Object.assign(st.logo, await importe(u, f.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Logo', /svg/.test(f.type))); img = await lisLogo(st.logo); rails(); plan(); maj(); } catch (e) { console.error(e); dis('Cette image ne s\'ouvre pas. Essaie un PNG ou un JPG.'); } finally { URL.revokeObjectURL(u); }
}
function plan() {
  $('logook').hidden = !img; $('depotnom').textContent = img ? 'Changer d\'image' : 'Importer mon logo'; if (!img) return; const l = st.logo; peins($('plan'), l, img, rolesDe(l, img), 700, l.style);
  const c = rendus(img); $('rendus').innerHTML = c.map(([n], i) => `<button data-s="${i}"><canvas></canvas><span>${n}</span></button>`).join(''); $$('#rendus button').forEach((b, i) => { const [, r, t] = c[i]; peins(b.firstChild, l, img, rolesDe(l, img, r, ''), 130, t); b.setAttribute('aria-pressed', !l.retouches && l.style === t && JSON.stringify(rolesDe(l, img)) === JSON.stringify(rolesDe(l, img, r, ''))); }); $('annule').hidden = !l.retouches;
}
function va(k) { etape = k; textes(); garde(); if (innerWidth < 900) scrollTo({ top: 0 }); else $('cote').scrollTop = 0; }

// --- affichage ---
let affiche = 0, rafp = 0;
function montant(v) { // le prix glisse vers sa nouvelle valeur
  cancelAnimationFrame(rafp); const de = affiche, t0 = performance.now(); affiche = v; if (!de || matchMedia('(prefers-reduced-motion:reduce)').matches) return $('total').textContent = eur(v);
  const f = t => { const k = Math.min(1, (t - t0) / 260), e = 1 - (1 - k) ** 3; $('total').textContent = eur(k < 1 ? de + (v - de) * e : v); if (k < 1) rafp = requestAnimationFrame(f); }; rafp = requestAnimationFrame(f);
}
function textes() {
  const lum = s.light === 'rgb' ? '#ffe2a8' : s.glowc; document.documentElement.style.setProperty('--lum', lum);
  $$('[data-p]').forEach(e => e.hidden = e.dataset.p !== etape); $$('[data-m]').forEach(e => e.hidden = e.dataset.m !== mode); $$('#onglets button').forEach(b => b.dataset.s === etape ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); const i = ETAPES.findIndex(e => e[0] === etape); $('suite').textContent = i < 3 ? `Suivant : ${ETAPES[i + 1][1].toLowerCase()}` : 'Voir le récapitulatif';
  presse('mode', mode); presse('polices', st.prenom.font); for (const k of ['style', 'shape', 'symbol', 'symPos', 'light', 'anim', 'glowc', 'glow2', 'bodyc']) presse(k, s[k]); presse('outil', outil); presse('facade', st.logo.facade); $('modeles').querySelectorAll('button').forEach(b => { const o = MODELS.find(m => m[0] === b.dataset.s)[1]; b.setAttribute('aria-pressed', LOOK.every(k => st.prenom[k] === (k in o ? o[k] : DEF[k]))); });
  $$('#polices b').forEach(b => b.textContent = st.prenom.name.trim() || 'Nathan'); if ($('nom').value !== st.prenom.name) $('nom').value = st.prenom.name;
  $('symPos').hidden = !s.symbol; $('glowc').hidden = s.light === 'rgb'; $('deux').hidden = s.light !== 'grad'; $('frame').checked = !!s.frame; $('btn').checked = !!s.btn; $('ledWifi').checked = !!s.ledWifi;
  $('tailles').innerHTML = TAILLES[mode].map(([n, h]) => `<button data-s="${h}" aria-pressed="${s.height === h}">${n}</button>`).join(''); $('height').value = s.height; $('cm').textContent = `${(s.height / 10).toFixed(1).replace('.', ',').replace(',0', '')} cm`; $('qte').textContent = qty;
  $('reel').textContent = D ? `L'enseigne terminée mesure ${Math.round(D.width / 10)} × ${Math.round(D.height / 10)} cm${D.n > 1 ? `, assemblée en ${D.n} parties` : ''}.` : ''; $('p-btn').textContent = `+ ${eur(R.bouton)}`; $('p-wifi').textContent = `+ ${eur(R.wifi)}`; $('delai').textContent = `Fabriquée à la main, à la demande : ${R.delai}`;
  $$('#vues [data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === vue)); $('lum').setAttribute('aria-pressed', on); $('lum').firstChild.textContent = on ? 'Allumée' : 'Éteinte'; document.documentElement.dataset.theme = on ? 'dark' : 'light'; document.querySelector('[name=theme-color]').content = on ? '#1a2c57' : '#cfdaf0'; echelle();
  if (R.nom) $('marque').textContent = R.nom; const q = mode === 'logo' && !img ? null : propre(); if (q?.ok) montant(prix(q.design, R).total); else { cancelAnimationFrame(rafp); affiche = 0; $('total').textContent = mode === 'logo' ? `dès ${eur(Math.ceil((R.base + R.logo + R.lettre * 2 + R.surface * 2 * .64) * 2) / 2)}` : '–'; }
  $('resume').textContent = D ? `${mode === 'logo' ? 'Logo' : nom()}, ${Math.round(D.width / 10)} × ${Math.round(D.height / 10)} cm${qty > 1 ? `, × ${qty}` : ''}` : mode === 'logo' && !img ? 'Importe ton logo' : '';
  $('commander').disabled = !D || !R.ouverte; $('commander').textContent = R.ouverte ? 'Commander' : 'Bientôt ouvert';
}
const LARGE = 800; // largeur maximale en mm
function trop(d) { // message sur l'aperçu quand la création est trop grande
  $('trop').hidden = !d; if (!d) return; const m = etat(design()).margin, h = Math.floor(s.height * (LARGE - 5 - 2 * m) / (d.width - 2 * m) / 5) * 5, ok = h >= 40; $('tropt').textContent = mode === 'logo' ? 'Ton logo est trop grand' : 'Ton enseigne est trop grande';
  $('tropd').textContent = `${Math.round(d.width / 10)} cm de large, 80 cm au maximum.${ok ? '' : mode === 'logo' ? ' Choisis un logo moins allongé.' : ' Choisis un texte plus court.'}`; $('tropb').hidden = !ok; $('tropb').textContent = `Réduire à ${String(h / 10).replace('.', ',')} cm`; $('tropb').onclick = () => { s.height = h; maj(); };
}
// la vraie taille, à côté d'un téléphone de 7 × 15 cm et d'une feuille A4
const xaPlace = w => w + 24 <= Math.max(48, w + 40) - 12 * Math.max(48, w + 40) / 354 - 10.5; // la feuille tient à côté
function echelle() {
  const z = $('echelle'); z.toggleAttribute('hidden', !D); if (!D) return; const w = D.width / 10, h = D.height / 10, W = Math.max(48, w + 40), k = 354 / W, H = Math.max(xaPlace(w) ? 32 : 18, h + 3) * k + 14, y = v => H - 14 - v * k, x0 = 12 / k, xe = x0 + 10.5, xa = xe + w + 3, lum = s.light === 'rgb' ? '#ffe2a8' : s.glowc, t = mode === 'logo' ? 'Ton logo' : nom(), r = (x, l, v, c, a) => `<rect class="${c}" x="${(x * k).toFixed(1)}" y="${y(v).toFixed(1)}" width="${(l * k).toFixed(1)}" height="${(v * k).toFixed(1)}" rx="${a}"/>`, place = xaPlace(w);
  z.setAttribute('viewBox', `0 0 354 ${(H + 12).toFixed(0)}`); z.setAttribute('aria-label', `Ton enseigne, ${Math.round(w)} sur ${Math.round(h)} centimètres, à côté d'un téléphone${place ? ' et d\'une feuille A4' : ''}`); z.style.setProperty('--v', on ? lum : 'var(--mat)');
  z.innerHTML = `${place ? r(xa, 21, 29.7, 'obj', 1) : ''}${r(x0, 7.2, 15, 'obj', 4)}${r(xe, w, h, 'ens', 6)}<text class="nm" x="${((xe + w / 2) * k).toFixed(1)}" y="${(y(h / 2) + Math.min(h * k * .2, 20)).toFixed(1)}" text-anchor="middle" textLength="${(w * k * .8).toFixed(1)}" lengthAdjust="spacingAndGlyphs" style="font:800 ${Math.max(9, h * k * .52).toFixed(1)}px ${mode === 'logo' ? 'Mona' : `'e-${s.font}'`},Mona,sans-serif">${esc(t)}</text><path class="tb" d="M0 ${(H - 14).toFixed(1)}H354" stroke-width="2"/><text x="${(x0 * k).toFixed(1)}" y="${(H + 3).toFixed(1)}">Téléphone</text><text x="${((xe + w / 2) * k).toFixed(1)}" y="${(H + 3).toFixed(1)}" text-anchor="middle">${Math.round(w)} × ${Math.round(h)} cm</text>${place ? `<text x="${((xa + 21) * k).toFixed(1)}" y="${(H + 3).toFixed(1)}" text-anchor="end">Feuille A4</text>` : ''}`;
}
function dis(t) { $('alerte').textContent = t; $('alerte').hidden = !t; }
let minuteur = 0, tour = 0, calcul = null, encore = false;
function maj() { garde(); textes(); V?.paint(); tour++; $('commander').disabled = true; clearTimeout(minuteur); minuteur = setTimeout(calcule, 150); }
async function calcule() {
  if (calcul) { encore = true; return; } calcul = (async () => { await 0; do {
    encore = false; const n = tour; let d = null, m = '', gros = null;
    if (mode === 'logo' && !img) { D = null; V?.set(null); trop(null); } else try {
      const q = propre(); if (!q.ok) throw Object.assign(Error(q.erreur), { clair: true }); const e = etat(q.design); let a = null; if (mode === 'logo') { bobVue = bobines(e, img); a = artDe(e, img, bobVue); } else bobVue = [];
      d = await demande(dessin(mode, e, a)); if (d.miss?.length) m = `Cette écriture n'a pas : ${[...new Set(d.miss)].join(' ')}. Choisis-en une autre.`; else if (d.empty) m = mode === 'logo' ? 'Rien ne s\'allume. Choisis un autre rendu.' : 'C\'est trop petit. Choisis une taille plus grande.'; else if (!d.ok) m = 'Cette combinaison ne se fabrique pas bien. Change un peu la taille ou le style.'; else if (d.pieces > 1) m = 'Ton enseigne serait en plusieurs morceaux. Choisis une autre forme ou une autre écriture.'; if (!m && d.width > LARGE) { gros = d; d = null; } else if (m) d = null; else if (mode === 'logo' && d.lost > .03) m = 'Les plus petits détails du logo ne passent pas à cette taille. Agrandis-le pour les garder.';
    } catch (x) { if (!x.clair) console.error(x); d = null; m = x.clair ? x.message : 'Cette combinaison ne passe pas. Change un réglage.'; }
    if (n === tour) { if (d || mode === 'prenom' || img) { D = d; if (d || gros) V?.set(d || gros); } trop(gros); dis(m); textes(); }
  } while (encore); calcul = null; })();
}

// --- compte et commande ---
let pile = []; const TITRES = { entrer: 'Connexion', inscrire: 'Ton compte', oubli: 'Mot de passe oublié', nouveau: 'Nouveau mot de passe', recap: 'Ta création', livrer: 'Livraison', payer: 'Paiement de démonstration', merci: 'Commande reçue', mail: 'Regarde tes e-mails' };
const ouvre = (v, racine = true) => { pile = racine ? [v] : [...pile, v]; montre(); if (!$('tiroir').open) $('tiroir').showModal(); }, puis = v => { pile = [...pile.filter(x => x !== v), v]; montre(); };
let photoVue = ''; function commande() { if (!D || !R.ouverte) return; if (mode === 'prenom' && !s.name.trim()) { va('creer'); dis('Écris d\'abord ton prénom ou ton mot.'); $('nom').focus(); return; } reprise = null; photoVue = V?.photo() || ''; if (photoVue.length > 150000) photoVue = ''; ouvre('recap'); }
const formulaire = (f, b) => envoie($('vue'), f, b, z => { if (z.reglages) { R = reglages(z.reglages); textes(); } });
const details = () => { const n = (l, k) => l.find(x => x[0] === k)?.[1] || '', l = [`${Math.round(D.width / 10)} × ${Math.round(D.height / 10)} cm`]; if (mode === 'prenom') l.push(n(FONTS, s.font)); l.push(n(plat(STYLES), s.style), s.light === 'rgb' ? 'Arc-en-ciel' : s.light === 'grad' ? 'Dégradé' : n(GLOW, s.glowc)); return l.filter(Boolean).join(', '); };
const moncompte = () => location.href = 'mon-compte.html';
let adresses = []; async function versLivraison() { try { adresses = await C.adresses(); } catch { adresses = []; } puis('livrer'); }
const apresConnexion = () => pile.includes('recap') ? versLivraison() : moncompte();
const src = v => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v || '') ? v : '';
const lignes = (p, port) => `<div class="lignes">${p.lignes.map(([n, v]) => `<div><span>${esc(n)}</span><span>${eur(v)}</span></div>`).join('')}${p.qty > 1 ? `<div><span>Quantité</span><span>× ${p.qty}</span></div>` : ''}${port === undefined ? '' : `<div><span>Livraison</span><span id="v-port">${port === null ? '–' : port ? eur(port) : 'Offerte'}</span></div>`}<div class="fin"><span>Total</span><span id="v-total">${eur(p.total + (port || 0))}</span></div></div>`;
async function part(r) { if (r.url) { if (!/^https:\/\/checkout\.stripe\.com\//.test(r.url)) throw Error('adresse'); location.href = r.url; } else { reprise = r.demo; puis('payer'); } }
const VUES = {
  recap() { const p = prix(propre().design, R); return [`<div class="recap">${photoVue ? `<img src="${src(photoVue)}" alt="Aperçu de ta création">` : ''}<div><b>${esc(nom())}</b><span class="note">${esc(details())}</span></div></div>${lignes(p)}<p class="note">Livraison calculée à l'étape suivante.</p><button class="go">${C.qui() ? 'Continuer' : 'Continuer avec un compte'}</button>`, () => $('vue').querySelector('.go').onclick = () => C.qui() ? versLivraison() : puis('inscrire')]; },
  inscrire: () => [`<p class="note">Il sert à payer et à suivre ta commande.</p><form>${champ('nom', 'Ton nom', 'required autocomplete="name" maxlength="80" data-e="Écris ton nom."')}${champ('email', 'E-mail', 'type="email" required autocomplete="email" data-e="Écris une adresse e-mail valable."')}${secret('mdp', 'Mot de passe, 8 caractères au minimum', true)}${demo ? '<p class="note">Démonstration : invente un mot de passe d\'essai, il reste dans ce navigateur.</p>' : ''}${err}<button class="go">Créer mon compte</button></form><button class="lien" data-va="entrer">J'ai déjà un compte</button><p class="note">Tes données servent seulement à ta commande. <a href="conditions.html#donnees" target="_blank">En savoir plus</a></p>`, () => formulaire(async f => { const r = await C.inscris({ nom: f.nom.trim(), email: f.email.trim(), mdp: f.mdp }); r === 'mail' ? puis('mail') : apresConnexion(); }, 'Création…')],
  entrer: () => [`<form>${champ('email', 'E-mail', 'type="email" required autocomplete="email" data-e="Écris une adresse e-mail valable."')}${secret('mdp', 'Mot de passe')}${err}<button class="go">Me connecter</button></form>${demo ? '' : '<button class="lien" data-va="oubli">Mot de passe oublié</button>'}<button class="lien" data-va="inscrire">Créer un compte</button>`, () => formulaire(async f => { await C.connecte({ email: f.email.trim(), mdp: f.mdp }); apresConnexion(); }, 'Connexion…')],
  oubli: () => [`<form>${champ('email', 'E-mail de ton compte', 'type="email" required autocomplete="email" data-e="Écris une adresse e-mail valable."')}${err}<button class="go">Recevoir un lien</button></form>`, () => formulaire(async f => { await C.oublie(f.email.trim()); puis('mail'); }, 'Envoi…')],
  nouveau: () => [`<form>${secret('mdp', 'Nouveau mot de passe', true)}${err}<button class="go">Enregistrer</button></form>`, () => formulaire(async f => { await C.change(f.mdp); moncompte(); }, 'Enregistrement…')],
  mail: () => ['<p>Si l\'adresse est correcte, un message vient de partir. Touche le lien qu\'il contient pour continuer. Ta création reste enregistrée ici.</p><p class="note">Rien reçu ? Regarde dans les indésirables.</p>'],
  livrer() {
    const p = prix(propre().design, R), dep = adresses.find(x => x.rue === livraison.rue && x.cp === livraison.cp) || (livraison.rue || livraison.pays === 'retrait' ? null : adresses[0]), a = { nom: C.qui()?.nom || '', pays: 'BE', ...livraison, ...(dep ? { nom: dep.nom, rue: dep.rue, cp: dep.cp, ville: dep.ville, pays: dep.pays, tel: dep.tel } : {}) }, ch = (id, l, o) => champ(id, l, `value="${esc(a[id] || '')}" ${o}`), port = () => envoi($('f-pays').value, p.total, R), sujet = [...Object.keys(PAYS).filter(k => R.port[k] >= 0).map(k => [k, PAYS[k]]), ...(R.retrait ? [['retrait', 'Retrait sur place']] : [])];
    return [`<form>${adresses.length ? `<label class="champ">Mes adresses<select id="f-choix">${adresses.map((x, i) => `<option value="${i}"${x === dep ? ' selected' : ''}>${esc(x.rue)}, ${esc(x.ville)}</option>`).join('')}<option value=""${dep ? '' : ' selected'}>Autre adresse</option></select></label>` : ''}${ch('nom', 'Nom', 'required autocomplete="name" maxlength="80" data-e="Écris ton nom."')}<label class="champ">Pays ou retrait<select name="pays" id="f-pays">${sujet.map(([k, n]) => `<option value="${k}"${a.pays === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label><div class="g" id="adr">${ch('rue', 'Rue et numéro', 'required autocomplete="street-address" maxlength="120" data-e="Écris ta rue et ton numéro."')}<div class="deux">${ch('cp', 'Code postal', 'required autocomplete="postal-code" maxlength="12" data-e="Écris ton code postal."')}${ch('ville', 'Ville', 'required autocomplete="address-level2" maxlength="80" data-e="Écris ta ville."')}</div>${adresses.length < 10 ? '<label class="case" id="g-garde"><input type="checkbox" name="garde" checked><span>Garder cette adresse dans mon compte</span></label>' : ''}</div>${ch('tel', 'Téléphone, pour la livraison', 'type="tel" autocomplete="tel" maxlength="30"')}<label class="champ">Un mot pour l'atelier, facultatif<textarea name="note" maxlength="500">${esc(a.note || '')}</textarea></label>${lignes(p, 0)}
<label class="case"><input type="checkbox" name="ok" required data-e="Accepte les conditions pour commander."><span>J'accepte les <a href="conditions.html" target="_blank">conditions de vente</a>. Je sais que cette enseigne est fabriquée pour moi : elle ne peut pas être annulée sous 14 jours comme un achat classique.</span></label>${mode === 'logo' ? '<label class="case"><input type="checkbox" name="droit" required data-e="Confirme que tu peux utiliser ce logo."><span>J\'ai le droit d\'utiliser ce logo.</span></label>' : ''}${err}<button class="go"></button></form>`, () => {
      const f = $('vue').querySelector('form'), neuve = () => !adresses.some(x => ['rue', 'cp', 'ville', 'pays'].every(k => x[k] === f.elements[k].value.trim())), suit = () => { $('g-garde')?.toggleAttribute('hidden', !neuve()); const r = $('f-pays').value === 'retrait', v = port(); $('adr').hidden = r; $('adr').querySelectorAll('input').forEach(i => i.disabled = r); $('v-port').textContent = v ? eur(v) : r ? 'Sur place' : 'Offerte'; $('v-total').textContent = eur(p.total + v); f.querySelector('.go').textContent = `Commander et payer ${eur(p.total + v)}`; };
      if ($('f-choix')) $('f-choix').onchange = e => { const x = adresses[e.target.value]; for (const k of ['nom', 'rue', 'cp', 'ville', 'tel', 'pays']) f.elements[k].value = x ? x[k] : k === 'pays' ? 'BE' : k === 'nom' ? C.qui()?.nom || '' : ''; f.oninput(); };
      suit(); f.oninput = () => { livraison = { ...livraison, ...Object.fromEntries([...new FormData(f)].filter(([k]) => !['ok', 'droit', 'garde'].includes(k))) }; garde(); suit(); };
      formulaire(async d => { const { ok, droit, garde: retient, ...contact } = d; try { if (retient && contact.rue && neuve()) { const { note, ...x } = contact; await C.gardeAdresse({ ...x, defaut: !adresses.length }).then(() => C.adresses()).then(l => adresses = l, () => { /* la commande passe avant le carnet */ }); } await part(await C.commande({ design: propre().design, contact, vue: photoVue, accepte: true, total: Math.round((p.total + port()) * 100) })); } catch (z) { if (z.reglages) { R = reglages(z.reglages); textes(); montre(); $('vue').querySelector('.erreur').textContent = z.message; return; } if (z.code === 401) { puis('entrer'); $('vue').querySelector('.erreur').textContent = z.message; return; } throw z; } }, 'Ouverture du paiement…');
    }];
  },
  payer: () => ['<p>Ici, le client arrivera sur la page sécurisée de Stripe pour payer par carte ou Bancontact.</p><p class="note">C\'est une démonstration : ne donne aucun numéro de carte.</p><button class="go">Simuler le paiement</button>', () => $('vue').querySelector('.go').onclick = async () => { await C.paie(reprise); ouvre('merci'); }],
  merci: () => [`<h1 class="pret">Merci, ça va briller.</h1><p>Ta commande part à l'atelier dès que le paiement est confirmé. Compte ${esc(R.delai)}.</p><button class="go">Suivre ma commande</button>`, () => $('vue').querySelector('.go').onclick = moncompte]
};
function montre() { const v = pile[pile.length - 1]; if (!v) return $('tiroir').close(); const [h, f] = VUES[v](); $('titre').textContent = TITRES[v]; $('retour').hidden = pile.length < 2 || v === 'merci'; $('vue').innerHTML = h; $('vue').querySelectorAll('[data-va]').forEach(b => b.onclick = () => puis(b.dataset.va)); f?.(); $('tiroir').scrollTop = 0; }

// --- démarrage ---
const h = location.hash, e = lire('boutique', {}); for (const m of ['prenom', 'logo']) if (e[m]) { const q = nettoie({ mode: m, s: { ...e[m], name: e[m].name || 'x' } }); if (q.ok) Object.assign(st[m], q.design.s, { name: e[m].name || '' }); }
for (const m in st) if (!CHOIX.shape.includes(st[m].shape)) st[m].shape = 'silhouette'; // forme retirée du catalogue
for (const m in st) st[m].ledCode ||= String(10000000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000000);
mode = e.mode === 'logo' ? 'logo' : 'prenom'; s = st[mode]; if (ETAPES.some(x => x[0] === e.etape)) etape = e.etape; qty = Math.min(20, Math.max(1, +e.qty || 1)); livraison = e.livraison && typeof e.livraison === 'object' ? e.livraison : {};
suisPolice(); construis(); police(st.prenom.font); rails(); textes(); if (st.logo.src) try { img = await lisLogo(st.logo); plan(); } catch { st.logo.src = ''; }
maj(); apercu($('scene'), () => ({ s, on, vue, bob: bobVue }), m => $('attente').textContent = m).then(v => { V = v; if (v) { $('attente').remove(); v.set(D); } });
C.reglages().then(r => { R = r; textes(); }, x => dis(x.clair ? x.message : 'Les prix ne se chargent pas. Recharge la page.'));
C.depart().then(r => { if (r === 'motdepasse') ouvre('nouveau'); else if (r === 'confirme') moncompte(); else if (r === 'perime') { ouvre('entrer'); $('vue').querySelector('.erreur').textContent = 'Ce lien n\'est plus valable. Connecte-toi ou demandes-en un nouveau.'; } else if (/^#merci/.test(h)) { history.replaceState(null, '', location.pathname); ouvre('merci'); } else if (h === '#connexion') { history.replaceState(null, '', location.pathname); C.qui() ? moncompte() : ouvre('entrer'); } else if (demo && /^#payer=/.test(h)) { history.replaceState(null, '', location.pathname); reprise = decodeURIComponent(h.slice(7)); ouvre('payer'); } });
