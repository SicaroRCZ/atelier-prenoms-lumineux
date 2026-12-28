import { avis, recapitulatif } from '../_shared/courriel.js';
import { change, env, envoie } from '../_shared/envoi.ts';
// Reçoit les confirmations de Stripe. Une commande ne devient « payée » qu'ici, après contrôle de la signature et du montant.
const pareil = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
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
      // le client et le vendeur sont prévenus chacun de leur côté ; en cas d'échec, Stripe relance et seul l'e-mail manquant repart
      const r = await Promise.allSettled([envoie(id, 'courriel', 'payee', recapitulatif), envoie(id, 'avis', 'payee', avis, true)]), rate = r.find(x => x.status === 'rejected') as PromiseRejectedResult | undefined; if (rate) throw rate.reason;
    }
    if (e.type === 'charge.refunded' && o.refunded === true) await change(`id=eq.${id}&statut=neq.attente`, { statut: 'remboursee' });
    return new Response('ok');
  } catch (x) { console.error(x); return new Response('erreur', { status: 500 }); }
});
