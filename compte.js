// Comptes et commandes : Supabase quand la boutique est branchée, sinon une démonstration gardée dans ce navigateur.
import CONF from './boutique-config.js';
import { reglages, prix, envoi, contact, nettoie } from './tarif.js';
export const demo = !CONF.url;
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, ecrire = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const oups = t => Object.assign(Error(t), { clair: true });

// --- Supabase ---
const MSG = { invalid_credentials: 'E-mail ou mot de passe incorrect.', email_not_confirmed: 'Confirme d\'abord ton adresse avec le code reçu par e-mail.', otp_expired: 'Ce code est faux ou n\'est plus valable.', user_already_exists: 'Un compte existe déjà avec cet e-mail. Connecte-toi.', email_exists: 'Un compte existe déjà avec cet e-mail. Connecte-toi.', weak_password: 'Choisis un mot de passe plus solide, 8 caractères au minimum.', same_password: 'Choisis un mot de passe différent de l\'ancien.', over_email_send_rate_limit: 'Trop d\'e-mails envoyés. Réessaie dans quelques minutes.', over_request_rate_limit: 'Trop d\'essais. Patiente une minute.', email_address_invalid: 'Cette adresse e-mail n\'est pas valable.', signup_disabled: 'Les inscriptions sont fermées pour le moment.' };
let ses = demo ? null : lire('boutique-session', null), renouv = null;
const garde = j => { ses = j?.access_token ? { a: j.access_token, r: j.refresh_token, fin: Date.now() + (j.expires_in || 3600) * 1000, u: j.user ? { id: j.user.id, email: j.user.email, nom: j.user.user_metadata?.nom || '' } : ses?.u } : null; ecrire('boutique-session', ses); return ses; };
async function appel(chemin, { corps, methode, libre, tete } = {}) {
  let r; if (!libre) await frais();
  try { r = await fetch(CONF.url + chemin, { method: methode || (corps ? 'POST' : 'GET'), headers: { apikey: CONF.cle, ...(ses && !libre ? { authorization: `Bearer ${ses.a}` } : {}), ...(corps ? { 'content-type': 'application/json' } : {}), ...tete }, body: corps && JSON.stringify(corps) }); } catch { throw oups('Pas de connexion. Vérifie ton réseau et réessaie.'); }
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { /* réponse vide */ }
  if (!r.ok) { if (r.status === 401 && !libre) garde(null); throw Object.assign(oups(MSG[j?.error_code] || j?.erreur || 'Ça n\'a pas marché. Réessaie dans un instant.'), { reglages: j?.reglages, code: r.status, motif: j?.error_code }); } return j;
}
async function frais() { if (!ses || ses.fin - Date.now() > 60000) return; renouv ||= (async () => { try { const r = await fetch(`${CONF.url}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: CONF.cle, 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: ses.r }) }); if (r.ok) garde(await r.json()); else if (r.status < 500) garde(null); } finally { renouv = null; } })(); await renouv; }
const retour = () => encodeURIComponent(new URL('boutique.html', location.href).href), vrai = {
  async depart() { // lien reçu par e-mail : confirmation du compte ou nouveau mot de passe
    const h = new URLSearchParams(location.hash.slice(1)), a = h.get('access_token'); if (h.get('error_code')) { history.replaceState(null, '', location.pathname); return 'perime'; }
    if (a) { history.replaceState(null, '', location.pathname); ses = { a, r: h.get('refresh_token'), fin: Date.now() + (+h.get('expires_in') || 3600) * 1000 }; try { const u = await appel('/auth/v1/user'); garde({ access_token: ses.a, refresh_token: ses.r, expires_in: +h.get('expires_in'), user: u }); return h.get('type') === 'recovery' ? 'motdepasse' : 'confirme'; } catch { garde(null); return 'perime'; } }
  },
  qui: () => ses?.u || null,
  async inscris({ nom, email, mdp }) { const j = await appel(`/auth/v1/signup?redirect_to=${retour()}`, { libre: true, corps: { email, password: mdp, data: { nom } } }); if (j.access_token) { garde(j); return 'ok'; } return 'mail'; },
  async valide(email, code) { garde(await appel('/auth/v1/verify', { libre: true, corps: { type: 'signup', email, token: code } })); if (!ses) throw oups(MSG.otp_expired); },
  renvoie: email => appel('/auth/v1/resend', { libre: true, corps: { type: 'signup', email } }),
  async connecte({ email, mdp }) { garde(await appel('/auth/v1/token?grant_type=password', { libre: true, corps: { email, password: mdp } })); },
  async quitte() { try { await appel('/auth/v1/logout', { methode: 'POST' }); } catch { /* déjà fermé */ } garde(null); },
  oublie: email => appel(`/auth/v1/recover?redirect_to=${retour()}`, { libre: true, corps: { email } }),
  change: mdp => appel('/auth/v1/user', { methode: 'PUT', corps: { password: mdp } }),
  async reglages() { return reglages((await appel('/rest/v1/reglages?id=eq.1&select=data', { libre: true }))[0]?.data); },
  commande: m => appel('/functions/v1/commander', { corps: m }), reprends: id => appel('/functions/v1/commander', { corps: { reprise: id } }),
  // le mot de passe est redemandé avant tout changement sensible
  async verifie(mdp) { try { garde(await appel('/auth/v1/token?grant_type=password', { libre: true, corps: { email: ses.u.email, password: mdp } })); } catch (e) { throw e.code === 400 ? oups('Mot de passe actuel incorrect.') : e; } },
  async changeMdp(ancien, neuf) { await this.verifie(ancien); await this.change(neuf); },
  async changeNom(nom) { await appel('/auth/v1/user', { methode: 'PUT', corps: { data: { nom } } }); ses.u.nom = nom; ecrire('boutique-session', ses); },
  async changeEmail(email, mdp) { await this.verifie(mdp); const u = await appel(`/auth/v1/user?redirect_to=${retour()}`, { methode: 'PUT', corps: { email } }); if (u?.email !== email) return 'mail'; ses.u.email = email; ecrire('boutique-session', ses); },
  async supprime(mdp) { await appel('/functions/v1/compte', { corps: { mdp } }); garde(null); },
  adresses: () => ses ? appel(`/rest/v1/adresses?user_id=eq.${ses.u.id}&select=id,nom,rue,cp,ville,pays,tel,defaut&order=defaut.desc,cree.asc`) : Promise.resolve([]),
  async gardeAdresse(a, id) {
    if (a.defaut) await appel(`/rest/v1/adresses?user_id=eq.${ses.u.id}&defaut=eq.true`, { methode: 'PATCH', corps: { defaut: false } });
    if (id) { const l = await appel(`/rest/v1/adresses?id=eq.${id}`, { methode: 'PATCH', corps: a, tete: { prefer: 'return=representation' } }); if (!l?.length) throw oups('Cette adresse n\'existe plus.'); } else await appel('/rest/v1/adresses', { corps: a });
  },
  async jetteAdresse(id) { await appel(`/rest/v1/adresses?id=eq.${id}`, { methode: 'DELETE' }); const l = await this.adresses(); if (l.length && !l[0].defaut) await this.gardeAdresse({ defaut: true }, l[0].id); },
  mesCommandes: () => ses ? appel(`/rest/v1/commandes?user_id=eq.${ses.u.id}&select=id,numero,cree,statut,contact,vue,detail,port_centimes,total_centimes,suivi,nom:design->s->>name,mode:design->>mode,wifi:design->s->ledWifi,code:design->s->>ledCode&order=cree.desc&limit=50`) : Promise.resolve([]),
  // vendeur
  async admin() { return !!ses && (await appel('/rest/v1/admins?select=user_id')).length > 0; },
  toutes: () => appel('/rest/v1/commandes?select=id,numero,cree,paye,statut,email,contact,vue,detail,port_centimes,total_centimes,suivi,paiement,courriel,avis,expedie,nom:design->s->>name,mode:design->>mode&order=cree.desc&limit=300'),
  async design(id) { return (await appel(`/rest/v1/commandes?id=eq.${id}&select=design`))[0]?.design; },
  async suis(id, o) { const l = await appel(`/rest/v1/commandes?id=eq.${id}`, { methode: 'PATCH', corps: o, tete: { prefer: 'return=representation' } }); if (!l?.length) throw oups('Cette commande n\'a pas pu être modifiée.'); },
  avertis: (id, encore) => appel('/functions/v1/expedition', { corps: { id, encore: !!encore } }),
  async regle(data) { const l = await appel('/rest/v1/reglages?id=eq.1', { methode: 'PATCH', corps: { data }, tete: { prefer: 'return=representation' } }); if (!l?.length) throw oups('Ce compte ne peut pas changer les réglages.'); }
};

// --- démonstration : même déroulement dans ce navigateur, aucun argent. Seule une empreinte du mot de passe est gardée. ---
const D = () => { const d = { u: null, l: [], n: 1001, c: {}, ...lire('boutique-demo', {}) }; if (d.u && !d.c[d.u.email]) d.u = null; return d; }, G = d => { if (!ecrire('boutique-demo', d)) throw oups('Plus de place dans ce navigateur pour la démonstration.'); };
// empreinte lente et salée : le mot de passe lui-même n'est jamais écrit
async function empreinte(mdp, sel = [...crypto.getRandomValues(new Uint8Array(16))]) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(sel), iterations: 210000 }, k, 256); return { sel, cle: btoa(String.fromCharCode(...new Uint8Array(b))) }; }
const hasard6 = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');
const faux = {
  async depart() { }, qui: () => D().u,
  async inscris({ nom, email, mdp }) { const d = D(), k = email.toLowerCase(); if (d.c[k] && !d.c[k].attend) throw oups(MSG.user_already_exists); d.c[k] = { nom, adr: [], ...await empreinte(mdp), attend: hasard6() }; G(d); return 'mail'; },
  async valide(email, code) { const d = D(), k = email.toLowerCase(), c = d.c[k]; if (!c || c.attend !== code) throw oups(MSG.otp_expired); delete c.attend; d.u = { id: 'demo', email: k, nom: c.nom }; G(d); }, async renvoie(email) { const d = D(), c = d.c[email.toLowerCase()]; if (c) c.attend = hasard6(); G(d); }, codeDemo: email => D().c[email.toLowerCase()]?.attend || '',
  async connecte({ email, mdp }) { const d = D(), k = email.toLowerCase(); if (!d.c[k] || (await empreinte(mdp, d.c[k].sel)).cle !== d.c[k].cle) throw oups(MSG.invalid_credentials); if (d.c[k].attend) throw Object.assign(oups(MSG.email_not_confirmed), { motif: 'email_not_confirmed' }); d.u = { id: 'demo', email: k, nom: d.c[k].nom }; G(d); }, async quitte() { G({ ...D(), u: null }); }, async oublie() { }, async change() { },
  async verifie(mdp) { const d = D(), c = d.c[d.u.email]; if ((await empreinte(mdp, c.sel)).cle !== c.cle) throw oups('Mot de passe actuel incorrect.'); return d; },
  async changeMdp(ancien, neuf) { const d = await this.verifie(ancien); Object.assign(d.c[d.u.email], await empreinte(neuf)); G(d); }, async changeNom(nom) { const d = D(); d.u.nom = d.c[d.u.email].nom = nom; G(d); },
  async changeEmail(email, mdp) { const d = await this.verifie(mdp), a = d.u.email, k = email.toLowerCase(); if (k === a) return; if (d.c[k]) throw oups('Cette adresse e-mail est déjà utilisée.'); d.c[k] = d.c[a]; delete d.c[a]; d.u.email = k; for (const x of d.l) if (x.email === a) x.email = k; G(d); },
  async supprime(mdp) { const d = await this.verifie(mdp); if (d.l.some(c => c.email === d.u.email && ['payee', 'fabrication', 'expediee'].includes(c.statut))) throw oups('Une commande est en cours. Tu pourras supprimer ton compte quand elle sera terminée.'); delete d.c[d.u.email]; d.u = null; G(d); },
  async adresses() { const d = D(); return d.u ? [...d.c[d.u.email].adr].sort((a, b) => b.defaut - a.defaut) : []; },
  async gardeAdresse(a, id) { const d = D(), l = d.c[d.u.email].adr; if (a.defaut) l.forEach(x => x.defaut = false); if (id) Object.assign(l.find(x => x.id === id), a); else l.push({ ...a, id: `a${Date.now().toString(36)}` }); G(d); },
  async jetteAdresse(id) { const d = D(), c = d.c[d.u.email]; c.adr = c.adr.filter(x => x.id !== id); if (c.adr.length && !c.adr.some(x => x.defaut)) c.adr[0].defaut = true; G(d); },
  async reglages() { return { ...reglages(lire('boutique-reglages', {})), ouverte: true }; },
  async commande(m) { const R = await this.reglages(), q = nettoie(m.design); if (!q.ok) throw oups(q.erreur); const { c, manque } = contact(m.contact); if (manque) throw oups('Complète ton adresse.'); const p = prix(q.design, R), port = envoi(c.pays, p.total, R), d = D(), id = `d${Date.now().toString(36)}`; d.l.unshift({ id, numero: d.n++, cree: new Date().toISOString(), paye: null, statut: 'attente', email: d.u.email, contact: c, design: q.design, vue: m.vue, detail: p, port_centimes: Math.round(port * 100), total_centimes: Math.round((p.total + port) * 100), suivi: '' }); d.l = d.l.slice(0, 12); G(d); return { demo: id }; },
  async reprends(id) { return { demo: id }; }, async paie(id) { const d = D(), c = d.l.find(x => x.id === id); if (c && c.statut === 'attente') Object.assign(c, { statut: 'payee', paye: new Date().toISOString() }); G(d); },
  async mesCommandes() { const d = D(); return (await this.toutes()).filter(c => c.email === d.u?.email); }, async toutes() { return D().l.map(c => ({ ...c, nom: c.design.s.name, mode: c.design.mode, wifi: c.design.s.ledWifi, code: c.design.s.ledCode })); }, async admin() { return true; }, async design(id) { return D().l.find(c => c.id === id)?.design; },
  async suis(id, o) { const d = D(); Object.assign(d.l.find(c => c.id === id) || {}, o); G(d); }, async avertis() { return { demo: true }; }, async regle(data) { if (!ecrire('boutique-reglages', data)) throw oups('Plus de place dans ce navigateur.'); }
};
export const C = demo ? faux : vrai;
export const STATUTS = { attente: 'Paiement en attente', payee: 'Payée', fabrication: 'En fabrication', expediee: 'Expédiée', terminee: 'Terminée', annulee: 'Annulée', remboursee: 'Remboursée' };
