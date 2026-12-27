// Comptes et commandes : Supabase quand la boutique est branchée, sinon une démonstration gardée dans ce navigateur.
import CONF from './boutique-config.js';
import { reglages, prix, envoi, contact, nettoie } from './tarif.js';
export const demo = !CONF.url;
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, ecrire = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const oups = t => Object.assign(Error(t), { clair: true });

// --- Supabase ---
const MSG = { invalid_credentials: 'E-mail ou mot de passe incorrect.', email_not_confirmed: 'Confirme d\'abord ton adresse avec le lien reçu par e-mail.', user_already_exists: 'Un compte existe déjà avec cet e-mail. Connecte-toi.', email_exists: 'Un compte existe déjà avec cet e-mail. Connecte-toi.', weak_password: 'Choisis un mot de passe plus solide, 8 caractères au minimum.', same_password: 'Choisis un mot de passe différent de l\'ancien.', over_email_send_rate_limit: 'Trop d\'e-mails envoyés. Réessaie dans quelques minutes.', over_request_rate_limit: 'Trop d\'essais. Patiente une minute.', email_address_invalid: 'Cette adresse e-mail n\'est pas valable.', signup_disabled: 'Les inscriptions sont fermées pour le moment.' };
let ses = demo ? null : lire('boutique-session', null), renouv = null;
const garde = j => { ses = j?.access_token ? { a: j.access_token, r: j.refresh_token, fin: Date.now() + (j.expires_in || 3600) * 1000, u: j.user ? { id: j.user.id, email: j.user.email, nom: j.user.user_metadata?.nom || '' } : ses?.u } : null; ecrire('boutique-session', ses); return ses; };
async function appel(chemin, { corps, methode, libre, tete } = {}) {
  let r; if (!libre) await frais();
  try { r = await fetch(CONF.url + chemin, { method: methode || (corps ? 'POST' : 'GET'), headers: { apikey: CONF.cle, ...(ses && !libre ? { authorization: `Bearer ${ses.a}` } : {}), ...(corps ? { 'content-type': 'application/json' } : {}), ...tete }, body: corps && JSON.stringify(corps) }); } catch { throw oups('Pas de connexion. Vérifie ton réseau et réessaie.'); }
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { /* réponse vide */ }
  if (!r.ok) { if (r.status === 401 && !libre) garde(null); throw Object.assign(oups(MSG[j?.error_code] || j?.erreur || 'Ça n\'a pas marché. Réessaie dans un instant.'), { reglages: j?.reglages, code: r.status }); } return j;
}
async function frais() { if (!ses || ses.fin - Date.now() > 60000) return; renouv ||= (async () => { try { const r = await fetch(`${CONF.url}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: CONF.cle, 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: ses.r }) }); if (r.ok) garde(await r.json()); else if (r.status < 500) garde(null); } finally { renouv = null; } })(); await renouv; }
const retour = () => encodeURIComponent(location.origin + location.pathname), vrai = {
  async depart() { // lien reçu par e-mail : confirmation du compte ou nouveau mot de passe
    const h = new URLSearchParams(location.hash.slice(1)), a = h.get('access_token'); if (h.get('error_code')) { history.replaceState(null, '', location.pathname); return 'perime'; }
    if (a) { history.replaceState(null, '', location.pathname); ses = { a, r: h.get('refresh_token'), fin: Date.now() + (+h.get('expires_in') || 3600) * 1000 }; try { const u = await appel('/auth/v1/user'); garde({ access_token: ses.a, refresh_token: ses.r, expires_in: +h.get('expires_in'), user: u }); return h.get('type') === 'recovery' ? 'motdepasse' : 'confirme'; } catch { garde(null); return 'perime'; } }
  },
  qui: () => ses?.u || null,
  async inscris({ nom, email, mdp }) { const j = await appel(`/auth/v1/signup?redirect_to=${retour()}`, { libre: true, corps: { email, password: mdp, data: { nom } } }); if (j.access_token) { garde(j); return 'ok'; } return 'mail'; },
  async connecte({ email, mdp }) { garde(await appel('/auth/v1/token?grant_type=password', { libre: true, corps: { email, password: mdp } })); },
  async quitte() { try { await appel('/auth/v1/logout', { methode: 'POST' }); } catch { /* déjà fermé */ } garde(null); },
  oublie: email => appel(`/auth/v1/recover?redirect_to=${retour()}`, { libre: true, corps: { email } }),
  change: mdp => appel('/auth/v1/user', { methode: 'PUT', corps: { password: mdp } }),
  async reglages() { return reglages((await appel('/rest/v1/reglages?id=eq.1&select=data', { libre: true }))[0]?.data); },
  commande: m => appel('/functions/v1/commander', { corps: m }), reprends: id => appel('/functions/v1/commander', { corps: { reprise: id } }),
  mesCommandes: () => ses ? appel(`/rest/v1/commandes?user_id=eq.${ses.u.id}&select=id,numero,cree,statut,vue,detail,port_centimes,total_centimes,suivi,nom:design->s->>name,mode:design->>mode,wifi:design->s->ledWifi,code:design->s->>ledCode&order=cree.desc&limit=50`) : Promise.resolve([]),
  // vendeur
  async admin() { return !!ses && (await appel('/rest/v1/admins?select=user_id')).length > 0; },
  toutes: () => appel('/rest/v1/commandes?select=id,numero,cree,paye,statut,email,contact,vue,detail,port_centimes,total_centimes,suivi,paiement,nom:design->s->>name,mode:design->>mode&order=cree.desc&limit=300'),
  async design(id) { return (await appel(`/rest/v1/commandes?id=eq.${id}&select=design`))[0]?.design; },
  async suis(id, o) { const l = await appel(`/rest/v1/commandes?id=eq.${id}`, { methode: 'PATCH', corps: o, tete: { prefer: 'return=representation' } }); if (!l?.length) throw oups('Cette commande n\'a pas pu être modifiée.'); },
  async regle(data) { const l = await appel('/rest/v1/reglages?id=eq.1', { methode: 'PATCH', corps: { data }, tete: { prefer: 'return=representation' } }); if (!l?.length) throw oups('Ce compte ne peut pas changer les réglages.'); }
};

// --- démonstration : même déroulement, aucun mot de passe gardé, aucun argent ---
const D = () => lire('boutique-demo', { u: null, l: [], n: 1001 }), G = d => { if (!ecrire('boutique-demo', d)) throw oups('Plus de place dans ce navigateur pour la démonstration.'); };
const faux = {
  async depart() { }, qui: () => D().u,
  async inscris({ nom, email }) { G({ ...D(), u: { id: 'demo', email, nom } }); return 'ok'; }, async connecte({ email }) { G({ ...D(), u: { id: 'demo', email, nom: D().u?.nom || '' } }); }, async quitte() { G({ ...D(), u: null }); }, async oublie() { }, async change() { },
  async reglages() { return { ...reglages(lire('boutique-reglages', {})), ouverte: true }; },
  async commande(m) { const R = await this.reglages(), q = nettoie(m.design); if (!q.ok) throw oups(q.erreur); const { c, manque } = contact(m.contact); if (manque) throw oups('Complète ton adresse.'); const p = prix(q.design, R), port = envoi(c.pays, p.total, R), d = D(), id = `d${Date.now().toString(36)}`; d.l.unshift({ id, numero: d.n++, cree: new Date().toISOString(), paye: null, statut: 'attente', email: d.u.email, contact: c, design: q.design, vue: m.vue, detail: p, port_centimes: Math.round(port * 100), total_centimes: Math.round((p.total + port) * 100), suivi: '' }); d.l = d.l.slice(0, 12); G(d); return { demo: id }; },
  async reprends(id) { return { demo: id }; }, async paie(id) { const d = D(), c = d.l.find(x => x.id === id); if (c && c.statut === 'attente') Object.assign(c, { statut: 'payee', paye: new Date().toISOString() }); G(d); },
  async mesCommandes() { return D().l.map(c => ({ ...c, nom: c.design.s.name, mode: c.design.mode, wifi: c.design.s.ledWifi, code: c.design.s.ledCode })); }, async admin() { return true; }, async toutes() { return this.mesCommandes(); }, async design(id) { return D().l.find(c => c.id === id)?.design; },
  async suis(id, o) { const d = D(); Object.assign(d.l.find(c => c.id === id) || {}, o); G(d); }, async regle(data) { if (!ecrire('boutique-reglages', data)) throw oups('Plus de place dans ce navigateur.'); }
};
export const C = demo ? faux : vrai;
export const STATUTS = { attente: 'Paiement en attente', payee: 'Payée', fabrication: 'En fabrication', expediee: 'Expédiée', terminee: 'Terminée', annulee: 'Annulée', remboursee: 'Remboursée' };
