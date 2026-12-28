// Lecture de la base et envoi d'e-mails par Brevo, communs aux fonctions.
import { reglages } from './tarif.js';
export const env = (k: string) => Deno.env.get(k) ?? '';
const tete = () => ({ apikey: env('SUPABASE_SERVICE_ROLE_KEY'), authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`, 'content-type': 'application/json', prefer: 'return=representation' });
export const base = async (chemin: string, o: RequestInit = {}) => { const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/${chemin}`, { ...o, headers: tete() }); if (!r.ok) throw Error(`base ${r.status} ${await r.text()}`); return await r.json(); };
export const change = (filtre: string, o: unknown) => base(`commandes?${filtre}`, { method: 'PATCH', body: JSON.stringify(o) });
export const pret = () => !!env('BREVO_API_KEY') && !!env('MAIL_FROM');
// La commande est d'abord marquée, puis libérée si l'envoi échoue : jamais deux fois le même e-mail. Rend false s'il était déjà parti.
export async function envoie(id: string, colonne: string, statuts: string, lettre: (c: any, R: any, site: string) => { sujet: string, html: string, texte: string }, vendeur = false) {
  if (!pret()) { console.warn('E-mail non configuré', id); return false; }
  const R = reglages((await base('reglages?id=eq.1&select=data'))[0]?.data); if (vendeur && !R.email) return false;
  const [c] = await change(`id=eq.${id}&statut=in.(${statuts})&${colonne}=is.null`, { [colonne]: new Date().toISOString() }); if (!c) return false;
  try {
    const m = lettre(c, R, env('SITE_URL').replace(/\/$/, '')), client = { email: c.email, name: c.contact.nom };
    const r = await fetch(`${env('BREVO_API') || 'https://api.brevo.com'}/v3/smtp/email`, { method: 'POST', headers: { 'api-key': env('BREVO_API_KEY'), 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ sender: { name: R.nom || 'Prénéon', email: env('MAIL_FROM') }, to: [vendeur ? { email: R.email } : client], ...(vendeur ? { replyTo: client } : R.email ? { replyTo: { email: R.email } } : {}), subject: m.sujet, htmlContent: m.html, textContent: m.texte }) });
    if (!r.ok) throw Error(`brevo ${r.status} ${await r.text()}`); await r.body?.cancel(); return true;
  } catch (e) { await change(`id=eq.${id}`, { [colonne]: null }); throw e; }
}
