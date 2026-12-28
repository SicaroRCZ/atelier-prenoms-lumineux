import { recapitulatif } from '../_shared/courriel.js';
import { reglages } from '../_shared/tarif.js';
// Reçoit les confirmations de Stripe. Une commande ne devient « payée » qu'ici, après contrôle de la signature et du montant.
const env = (k: string) => Deno.env.get(k) ?? '', BASE = env('SUPABASE_URL'), CLE = env('SUPABASE_SERVICE_ROLE_KEY');
const change = async (filtre: string, o: unknown) => { const r = await fetch(`${BASE}/rest/v1/commandes?${filtre}`, { method: 'PATCH', headers: { apikey: CLE, authorization: `Bearer ${CLE}`, 'content-type': 'application/json', prefer: 'return=representation' }, body: JSON.stringify(o) }); if (!r.ok) throw Error(`base ${r.status} ${await r.text()}`); return await r.json(); };
const pareil = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
// Récapitulatif au client. La commande est d'abord marquée, puis libérée si l'envoi échoue : jamais deux e-mails, et Stripe relance en cas d'échec.
async function envoie(id: string) {
  const cle = env('BREVO_API_KEY'), de = env('MAIL_FROM'); if (!cle || !de) { console.warn('E-mail non configuré', id); return; }
  const [c] = await change(`id=eq.${id}&statut=eq.payee&courriel=is.null`, { courriel: new Date().toISOString() }); if (!c) return;
  try {
    const g = await fetch(`${BASE}/rest/v1/reglages?id=eq.1&select=data`, { headers: { apikey: CLE, authorization: `Bearer ${CLE}` } }); if (!g.ok) throw Error(`base ${g.status}`); const R = reglages((await g.json())[0]?.data), m = recapitulatif(c, R, env('SITE_URL').replace(/\/$/, ''));
    const r = await fetch(`${env('BREVO_API') || 'https://api.brevo.com'}/v3/smtp/email`, { method: 'POST', headers: { 'api-key': cle, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ sender: { name: R.nom || 'Prénéon', email: de }, to: [{ email: c.email, name: c.contact.nom }], ...(R.email ? { replyTo: { email: R.email } } : {}), subject: m.sujet, htmlContent: m.html, textContent: m.texte }) }); if (!r.ok) throw Error(`brevo ${r.status} ${await r.text()}`); await r.body?.cancel();
  } catch (e) { await change(`id=eq.${id}`, { courriel: null }); throw e; }
}
async function signe(corps: string, entete: string) {
  const p = entete.split(',').map(x => x.split('=')), t = p.find(x => x[0] === 't')?.[1] ?? '', secret = env('STRIPE_WEBHOOK_SECRET'); if (!secret || !/^\d+$/.test(t) || Math.abs(Date.now() / 1000 - +t) > 300) return false;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), h = [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${t}.${corps}`)))].map(v => v.toString(16).padStart(2, '0')).join('');
  return p.some(([n, v]) => n === 'v1' && pareil(v ?? '', h));
}
Deno.serve(async req => {
  const corps = await req.text(); if (!await signe(corps, req.headers.get('stripe-signature') ?? '')) return new Response('signature', { status: 400 });
  try {
    const e = JSON.parse(corps), o = e.data?.object ?? {}, id = o.metadata?.commande ?? ''; if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('ok');
    if ((e.type === 'checkout.session.completed' && o.payment_status === 'paid') || e.type === 'checkout.session.async_payment_succeeded') {
      // rejouer le même message ne change rien ; un montant différent n'est jamais accepté
      const l = o.currency === 'eur' ? await change(`id=eq.${id}&statut=in.(attente,annulee)&total_centimes=eq.${Number(o.amount_total)}`, { statut: 'payee', paye: new Date().toISOString(), session: o.id, paiement: String(o.payment_intent ?? '') }) : [];
      if (!l.length) console.warn('Paiement déjà noté ou montant inattendu', id, o.amount_total);
      await envoie(id);
    }
    if (e.type === 'charge.refunded' && o.refunded === true) await change(`id=eq.${id}&statut=neq.attente`, { statut: 'remboursee' });
    return new Response('ok');
  } catch (x) { console.error(x); return new Response('erreur', { status: 500 }); }
});
