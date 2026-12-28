import { C, demo, STATUTS } from './compte.js';
import { PAYS, reglages } from './tarif.js';
import { esc, err, champ, secret, formulaire } from './formulaire.js';
const $ = i => document.getElementById(i), eur = v => v.toFixed(2).replace('.', ',') + ' €', clair = e => { if (!e.clair) console.error(e); return e.clair ? e.message : 'Ça n\'a pas marché. Réessaie dans un instant.'; };
const image = v => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v || '') ? `<img src="${v}" alt="">` : '<i></i>', jour = d => new Date(d).toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' });
let td = 0; const dit = t => { $('dit').textContent = t; $('dit').hidden = false; clearTimeout(td); td = setTimeout(() => $('dit').hidden = true, 3500); };
const ouvre = (titre, html) => { $('titre').textContent = titre; $('vue').innerHTML = html; if (!$('tiroir').open) $('tiroir').showModal(); return $('vue'); }, ferme = () => $('tiroir').close();
$('ferme').onclick = ferme; $('tiroir').onclick = e => { if (e.target === $('tiroir')) ferme(); };
let R = reglages({}), onglet = 'commandes', commandes = [], adresses = [];
const entete = () => { const u = C.qui(); $('bonjour').textContent = u.nom ? `Bonjour ${u.nom.split(' ')[0]}` : 'Mon compte'; $('mail').textContent = u.email; };

// --- commandes ---
const FIL = [['payee', 'Payée'], ['fabrication', 'Fabrication'], ['expediee', 'Expédiée'], ['terminee', 'Terminée']], PHRASE = { attente: 'Il reste à payer cette commande.', payee: 'Ta commande est dans la file de l\'atelier.', fabrication: 'Ton enseigne est en train de prendre forme.', expediee: 'Ton enseigne est en route.', terminee: 'Commande terminée.', annulee: 'Commande annulée.', remboursee: 'Commande remboursée.' };
const suivi = t => /^https:\/\/\S+$/.test(t) ? `<a href="${esc(t)}" target="_blank" rel="noopener noreferrer">Suivre le colis</a>` : esc(t);
function vueCommandes() {
  return commandes.map(c => {
    const i = FIL.findIndex(f => f[0] === c.statut), a = c.contact || {}, vivante = !['attente', 'annulee'].includes(c.statut), retrait = a.pays === 'retrait';
    return `<article class="cde" data-id="${esc(c.id)}"><div class="recap">${image(c.vue)}<div><b>${esc(c.nom)}</b><span class="note">N° ${esc(c.numero)}, ${jour(c.cree)}</span><strong>${eur(c.total_centimes / 100)}</strong></div></div>
${i >= 0 ? `<ol class="fil" aria-label="Avancement">${FIL.map(([k, n], j) => `<li class="${j <= i ? 'fait' : ''}${j === i ? ' ici' : ''}"${j === i ? ' aria-current="step"' : ''}>${k === 'expediee' && retrait ? 'Prête' : n}</li>`).join('')}</ol>` : ''}<p class="etat">${c.statut === 'expediee' && retrait ? 'Ton enseigne est prête, tu peux venir la chercher.' : PHRASE[c.statut] || STATUTS[c.statut]}</p>${c.suivi ? `<p>Suivi : ${suivi(c.suivi)}</p>` : ''}
<div class="actions">${c.statut === 'attente' ? `<button class="bouton fort" data-a="payer">Payer ${eur(c.total_centimes / 100)}</button>` : ''}<button class="bouton" data-a="refaire">${c.statut === 'attente' ? 'Modifier ma création' : 'Refaire la même'}</button></div>
<details><summary>Voir le détail</summary><div><dl>${c.detail.lignes.map(([n, v]) => `<dt>${esc(n)}</dt><dd>${eur(+v)}</dd>`).join('')}${c.detail.qty > 1 ? `<dt>Quantité</dt><dd>${esc(c.detail.qty)}</dd>` : ''}<dt>Livraison</dt><dd>${c.port_centimes ? eur(c.port_centimes / 100) : retrait ? 'Retrait sur place' : 'Offerte'}</dd><dt>Adresse</dt><dd>${esc(a.nom)}${retrait ? '' : `<br>${esc(a.rue)}<br>${esc(a.cp)} ${esc(a.ville)}, ${esc(PAYS[a.pays])}`}</dd>${c.wifi && c.code && vivante ? `<dt>Code Wi-Fi</dt><dd>${esc(c.code)}</dd>` : ''}</dl>${vivante && R.email ? `<a href="mailto:${encodeURIComponent(R.email)}?subject=${encodeURIComponent(`Commande ${c.numero}`)}">Poser une question sur cette commande</a>` : ''}</div></details><p class="erreur" role="alert"></p></article>`;
  }).join('') || '<div class="vide"><h2>Aucune commande pour l\'instant</h2><p>Crée ta première enseigne : elle apparaîtra ici avec son avancement.</p><a class="bouton fort" href="boutique.html">Créer une enseigne</a></div>';
}
async function agit(b) {
  const z = b.closest('article'), id = z.dataset.id; b.disabled = true; z.querySelector('.erreur').textContent = '';
  try {
    if (b.dataset.a === 'payer') { const r = await C.reprends(id); if (r.demo) location.href = `boutique.html#payer=${encodeURIComponent(r.demo)}`; else if (/^https:\/\/checkout\.stripe\.com\//.test(r.url)) location.href = r.url; else throw Error('adresse'); return; }
    const d = await C.design(id); if (!d) throw Error('création'); let e = {}; try { e = JSON.parse(localStorage.getItem('boutique')) || {}; } catch { /* rien d'enregistré */ }
    localStorage.setItem('boutique', JSON.stringify({ ...e, mode: d.mode, etape: 'creer', qty: d.qty, [d.mode]: d.s })); location.href = 'boutique.html';
  } catch (x) { z.querySelector('.erreur').textContent = clair(x); b.disabled = false; }
}

// --- adresses ---
const vueAdresses = () => `${adresses.map(a => `<article class="adr" data-id="${esc(a.id)}"><address><b>${esc(a.nom)}</b>${a.defaut ? ' <span class="puce">Par défaut</span>' : ''}<br>${esc(a.rue)}<br>${esc(a.cp)} ${esc(a.ville)}, ${esc(PAYS[a.pays])}${a.tel ? `<br>${esc(a.tel)}` : ''}</address><div class="actions"><button data-a="change">Modifier</button>${a.defaut ? '' : '<button data-a="defaut">Mettre par défaut</button>'}<button data-a="jette">Supprimer</button></div></article>`).join('') || '<div class="vide"><h2>Aucune adresse enregistrée</h2><p>Ajoute-en une pour commander plus vite.</p></div>'}${adresses.length < 10 ? '<button class="bouton fort" data-a="ajoute">Ajouter une adresse</button>' : ''}`;
function fiche(a) {
  const c = (id, l, o) => champ(id, l, `value="${esc(a?.[id] ?? (id === 'nom' ? C.qui().nom : ''))}" ${o}`), z = ouvre(a ? 'Modifier l\'adresse' : 'Nouvelle adresse', `<form>${c('nom', 'Nom', 'required autocomplete="name" maxlength="80" data-e="Écris un nom."')}${c('rue', 'Rue et numéro', 'required autocomplete="street-address" maxlength="120" data-e="Écris la rue et le numéro."')}<div class="deux">${c('cp', 'Code postal', 'required autocomplete="postal-code" maxlength="12" data-e="Écris le code postal."')}${c('ville', 'Ville', 'required autocomplete="address-level2" maxlength="80" data-e="Écris la ville."')}</div><label class="champ">Pays<select name="pays">${Object.entries(PAYS).filter(([k]) => R.port[k] >= 0 || a?.pays === k).map(([k, n]) => `<option value="${k}"${a?.pays === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>${c('tel', 'Téléphone, facultatif', 'type="tel" autocomplete="tel" maxlength="30"')}${adresses.length && !a?.defaut ? '<label class="case"><input type="checkbox" name="defaut"><span>Utiliser cette adresse par défaut</span></label>' : ''}${err}<button class="go">Enregistrer l'adresse</button></form>`);
  formulaire(z, async f => { const { defaut, ...v } = f; await C.gardeAdresse({ ...v, defaut: !!defaut || !!a?.defaut || !adresses.length }, a?.id); adresses = await C.adresses(); ferme(); peins(); dit('Adresse enregistrée.'); }, 'Enregistrement…');
}

// --- informations ---
const vueInfos = () => { const u = C.qui(); return `<div class="info"><div><span>Nom</span><b>${esc(u.nom || 'À compléter')}</b></div><button data-a="nom">Modifier</button></div><div class="info"><div><span>Adresse e-mail</span><b>${esc(u.email)}</b></div><button data-a="email">Modifier</button></div><div class="info"><div><span>Mot de passe</span><b aria-label="caché">••••••••</b></div><button data-a="mdp">Modifier</button></div><div class="actions" style="margin-top:26px"><button class="bouton" data-a="quitte">Me déconnecter</button></div><p class="note" style="margin-top:34px">Tu peux aussi <button class="lien" data-a="supprime" style="min-height:0;font-weight:500">supprimer mon compte</button>. <a href="conditions.html#donnees">Mes données personnelles</a></p>`; };
const FICHES = {
  nom: () => formulaire(ouvre('Ton nom', `<form>${champ('nom', 'Nom', `value="${esc(C.qui().nom)}" required maxlength="80" autocomplete="name" data-e="Écris ton nom."`)}${err}<button class="go">Enregistrer</button></form>`), async f => { await C.changeNom(f.nom.trim()); ferme(); entete(); peins(); dit('Nom enregistré.'); }, 'Enregistrement…'),
  email: () => formulaire(ouvre('Ton adresse e-mail', `<form>${champ('email', 'Nouvelle adresse e-mail', 'type="email" required autocomplete="email" data-e="Écris une adresse e-mail valable."')}${secret('mdp', 'Ton mot de passe')}${err}<button class="go">Changer mon e-mail</button></form>`), async f => { const r = await C.changeEmail(f.email.trim(), f.mdp); if (r === 'mail') { $('vue').innerHTML = `<p>Un lien de confirmation vient de partir vers <b>${esc(f.email.trim())}</b>. Ton ancienne adresse reste active jusqu'à ce que tu le touches.</p>`; return; } ferme(); entete(); peins(); dit('E-mail modifié.'); }, 'Modification…'),
  mdp: () => formulaire(ouvre('Ton mot de passe', `<form>${secret('ancien', 'Mot de passe actuel')}${secret('neuf', 'Nouveau mot de passe, 8 caractères au minimum', true)}${err}<button class="go">Changer mon mot de passe</button></form>`), async f => { await C.changeMdp(f.ancien, f.neuf); ferme(); dit('Mot de passe modifié.'); }, 'Modification…'),
  supprime: () => formulaire(ouvre('Supprimer mon compte', `<p>Tes adresses et ton accès seront effacés pour toujours. Le vendeur garde les commandes déjà payées, comme la loi le lui demande.</p><form>${secret('mdp', 'Ton mot de passe')}${err}<button class="go">Supprimer mon compte</button></form>`), async f => { await C.supprime(f.mdp); location.href = 'boutique.html'; }, 'Suppression…'),
  quitte: async () => { await C.quitte(); location.href = 'boutique.html'; }
};
function peins() { $('tabs').querySelectorAll('button').forEach(b => b.dataset.s === onglet ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); $('contenu').innerHTML = { commandes: vueCommandes, adresses: vueAdresses, infos: vueInfos }[onglet](); }
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { onglet = b.dataset.s; history.replaceState(null, '', `#${onglet}`); peins(); } };
$('contenu').onclick = async e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (onglet === 'commandes') return agit(b); if (onglet === 'infos') return FICHES[a](); if (a === 'ajoute') return fiche();
  const x = adresses.find(v => v.id === b.closest('article').dataset.id); if (a === 'change') return fiche(x); if (a === 'jette' && b.textContent !== 'Sûr ?') { b.textContent = 'Sûr ?'; setTimeout(() => { if (b.isConnected) b.textContent = 'Supprimer'; }, 3000); return; }
  b.disabled = true; try { a === 'jette' ? await C.jetteAdresse(x.id) : await C.gardeAdresse({ defaut: true }, x.id); adresses = await C.adresses(); peins(); dit(a === 'jette' ? 'Adresse supprimée.' : 'Adresse par défaut changée.'); } catch (z) { dit(clair(z)); b.disabled = false; }
};
$('demo').hidden = !demo; if (['adresses', 'infos'].includes(location.hash.slice(1))) onglet = location.hash.slice(1);
if (!C.qui()) location.replace('boutique.html#connexion'); else {
  entete(); $('contenu').innerHTML = '<p class="note">Chargement…</p>';
  try { [commandes, adresses, R] = await Promise.all([C.mesCommandes(), C.adresses(), C.reglages()]); C.qui() ? peins() : location.replace('boutique.html#connexion'); } catch (e) { if (!C.qui()) location.replace('boutique.html#connexion'); else $('contenu').innerHTML = `<p class="erreur">${esc(clair(e))}</p>`; }
}
