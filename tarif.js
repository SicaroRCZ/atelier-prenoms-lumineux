// Barème et contrôle des commandes. Le même fichier sert à la page client et au serveur :
// le serveur recalcule toujours le prix lui-même, celui envoyé par le navigateur n'est jamais utilisé.
export const REGLAGES = {
  ouverte: false,
  base: 33, lettre: 1, surface: 3.4,          // € par pièce, par lettre, et par lettre de 10 cm de haut
  logo: 5, couleurs: 6, plaque: 3,            // logo importé, façade en couleurs, corps en forme de plaque
  neon: 45, neonm: 30,                        // néon : prix de départ, et par mètre de tube estimé
  neonL: 6, neonH: 12, neonC: 25,             // ta gaine : largeur, hauteur, distance entre deux coupes (mm)
  bouton: 4, wifi: 5,                         // options
  port: { BE: 6.9, FR: 12, LU: 12, NL: 12 }, retrait: true, gratuit: 0, // livraison ; gratuit : à partir de (0 = jamais)
  delai: '7 à 14 jours', rayon: '',
  nom: 'Prénéon', responsable: '', adresse: '', bce: '', email: '', tel: '', tva: '' // affichés dans les mentions légales
};
export const PAYS = { BE: 'Belgique', FR: 'France', LU: 'Luxembourg', NL: 'Pays-Bas' };
export const OBLIGATOIRES = [['nom', 'Nom de l\'enseigne'], ['responsable', 'Nom et prénom ou société'], ['adresse', 'Adresse'], ['bce', 'Numéro d\'entreprise'], ['email', 'E-mail'], ['tva', 'Régime de TVA']];
const c2 = v => Math.round(v * 100) / 100, borne = (v, a, b) => Math.min(b, Math.max(a, v));

// largeur et hauteur en pixels d'une image PNG ou JPEG en data URL
export function dimImage(src) {
  const m = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(src || ''); if (!m) return null;
  let b; try { b = atob(m[2].slice(0, m[1] === 'png' ? 64 : 400000).replace(/=+$/, '').replace(/^((?:.{4})*).*$/s, '$1')); } catch { return null; } const o = i => b.charCodeAt(i), u16 = i => o(i) * 256 + o(i + 1);
  if (m[1] === 'png') return b.slice(1, 4) === 'PNG' && b.slice(12, 16) === 'IHDR' ? { w: u16(16) * 65536 + u16(18), h: u16(20) * 65536 + u16(22) } : null;
  if (u16(0) !== 0xffd8) return null; let i = 2;
  while (i + 9 < b.length) { if (o(i) !== 0xff) return null; const t = o(i + 1); if (t >= 0xc0 && t <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(t)) return { h: u16(i + 5), w: u16(i + 7) }; i += 2 + u16(i + 2); }
  return null;
}

const COUL = /^#[0-9a-f]{6}$/i, MOT = /^[a-z0-9-]{0,40}$/;
const MOTS = ['font', 'style', 'shape', 'symbol', 'decor', 'anim'], NOMBRES = { height: [40, 150], spacing: [-10, 30], bold: [-1, 3], glow: [2.5, 9], smooth: [.5, 4], arc: [-120, 120], wave: [0, 25], slant: [-20, 25], bulge: [-40, 70], taper: [-45, 45], rise: [-15, 15], bounce: [0, 70], nb: [0, 8], flou: [1, 200] };
const NEONS = 'pacifico dancing-script grand-hotel cookie satisfy damion marck-script sofia leckerli-one sacramento playwrite-be-vlg comfortaa quicksand nunito kodchasan delius caveat patrick-hand architects-daughter handlee bad-script mynerve poiret-one josefin-sans raleway megrim'.split(' ');
// ne garde que ce qui est connu et raisonnable ; rend { ok, design } ou { ok: false, erreur }
export function nettoie(d) {
  const non = erreur => ({ ok: false, erreur }), e = d?.s; if (!e || typeof e !== 'object' || !['prenom', 'logo', 'neon'].includes(d.mode)) return non('Création illisible.');
  const s = {}, logo = d.mode === 'logo';
  if (d.mode === 'neon') {
    const v = Number(e.height); if (!NEONS.includes(e.font)) return non('Écriture inconnue.'); if (!COUL.test(e.glowc) || !COUL.test(e.bodyc)) return non('Couleur refusée.');
    s.name = String(e.name ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().replace(/\s+/g, ' '); const n = [...s.name].length; if (!n) return non('Écris un prénom.'); if (n > 14) return non('14 caractères au maximum.');
    Object.assign(s, { font: e.font, height: borne(Math.round(Number.isFinite(v) ? v : 130), 80, 250), support: ['contour', 'plaque', 'pilule'].includes(e.support) ? e.support : 'contour', light: e.light === 'rgb' ? 'rgb' : 'uni', glowc: e.glowc.toLowerCase(), bodyc: e.bodyc.toLowerCase() });
    return { ok: true, design: { mode: 'neon', qty: borne(Math.round(Number(d.qty)) || 1, 1, 20), s } };
  }
  for (const k of MOTS) if (e[k] !== undefined) { if (typeof e[k] !== 'string' || !MOT.test(e[k])) return non(`Réglage refusé : ${k}.`); s[k] = e[k]; }
  for (const k of ['glowc', 'glow2', 'bodyc']) if (e[k] !== undefined) { if (!COUL.test(e[k])) return non('Couleur refusée.'); s[k] = e[k].toLowerCase(); }
  for (const k in NOMBRES) if (e[k] !== undefined) { const v = Number(e[k]); if (!Number.isFinite(v)) return non(`Réglage refusé : ${k}.`); s[k] = borne(v, ...NOMBRES[k]); }
  s.height = Math.round(s.height || (logo ? 100 : 60));
  for (const k of ['under', 'frame', 'split', 'fins', 'ledWifi']) if (e[k] !== undefined) s[k] = e[k] === true;
  if (['uni', 'grad', 'rgb'].includes(e.light)) s.light = e.light; if (['end', 'start', 'both'].includes(e.symPos)) s.symPos = e.symPos;
  s.btn = e.btn ? 'oui' : ''; s.ledWifi = e.ledWifi === true; if (/^\d{8}$/.test(e.ledCode || '')) s.ledCode = e.ledCode;
  s.name = String(e.name ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().replace(/\s+/g, ' ');
  if (!logo) { const n = [...s.name].length; if (!n) return non('Écris un prénom.'); if (n > 14) return non('14 caractères au maximum.'); }
  else {
    s.name = [...s.name].slice(0, 40).join('') || 'Logo'; if (typeof e.src !== 'string' || e.src.length > 1.6e6) return non('Image trop lourde.');
    const t = dimImage(e.src); if (!t || !t.w || !t.h || t.w > 4000 || t.h > 4000) return non('Image illisible.'); s.src = e.src;
    s.roles = {}; for (const [k, v] of Object.entries(e.roles || {}).slice(0, 60)) if (/^[\w,.#:-]{1,60}$/.test(k) && !/^(__proto__|constructor|prototype)$/.test(k) && ['light', 'dark', 'off'].includes(v)) s.roles[k] = v;
    s.retouches = /^[\d.,;ldo]{0,8000}$/.test(e.retouches || '') ? e.retouches || '' : ''; s.photo = ['auto', 'oui', 'non'].includes(e.photo) ? e.photo : 'auto';
    s.facade = e.facade === 'couleur' ? 'couleur' : 'blanc'; s.bob = String(e.bob || '').split(',').filter(c => COUL.test(c)).slice(0, 2).join();
  }
  return { ok: true, design: { mode: d.mode, qty: borne(Math.round(Number(d.qty)) || 1, 1, 20), s } };
}
export const reglages = r => ({ ...REGLAGES, ...r, port: { ...REGLAGES.port, ...r?.port } });

// prix d'une création déjà nettoyée
export function prix({ mode, qty = 1, s }, R) {
  if (mode === 'neon') { // environ 2 mm de tube par lettre et par mm de hauteur
    const n = Math.max(2, [...String(s.name).replace(/\s/g, '')].length), unite = Math.ceil((R.neon + R.neonm * n * s.height * .00205 + (s.support !== 'contour' ? R.plaque : 0)) * 2 - 1e-6) / 2; return { lignes: [['Néon', unite]], unite, qty, total: c2(unite * qty) };
  }
  const logo = mode === 'logo', t = logo ? dimImage(s.src) : null, n = logo ? Math.max(2, (t ? t.w / t.h : 1) / .6) : Math.max(2, [...String(s.name).replace(/\s/g, '')].length + (s.symbol ? s.symPos === 'both' ? 2 : 1 : 0));
  const lignes = [[logo ? 'Logo lumineux' : 'Prénom lumineux', Math.ceil((R.base + R.lettre * n + R.surface * n * s.height * s.height / 1e4 + (logo ? R.logo : 0) + (s.shape && s.shape !== 'silhouette' ? R.plaque : 0)) * 2 - 1e-6) / 2]];
  if (logo && s.facade === 'couleur') lignes.push(['Façade en couleurs', R.couleurs]);
  if (s.btn) lignes.push(['Bouton au dos', R.bouton]); if (s.ledWifi) lignes.push(['Réglages au téléphone', R.wifi]);
  const unite = c2(lignes.reduce((a, l) => a + l[1], 0)); return { lignes, unite, qty, total: c2(unite * qty) };
}
export const envoi = (pays, total, R) => pays === 'retrait' ? (R.retrait ? 0 : null) : !(pays in PAYS) || !(R.port[pays] >= 0) ? null : R.gratuit > 0 && total >= R.gratuit ? 0 : +R.port[pays];
// adresse et contact du client
export function contact(a) {
  const t = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n), c = { nom: t(a?.nom, 80), tel: t(a?.tel, 30), pays: t(a?.pays, 8), rue: t(a?.rue, 120), cp: t(a?.cp, 12), ville: t(a?.ville, 80), note: t(a?.note, 500) };
  const manque = !c.nom ? 'nom' : !(c.pays in PAYS || c.pays === 'retrait') ? 'pays' : c.pays !== 'retrait' && !c.rue ? 'rue' : c.pays !== 'retrait' && !c.cp ? 'cp' : c.pays !== 'retrait' && !c.ville ? 'ville' : ''; return { c, manque };
}
