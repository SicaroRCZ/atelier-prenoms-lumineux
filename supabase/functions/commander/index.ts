// Crée une commande et ouvre la page de paiement Stripe. Le compte et le prix sont vérifiés ici.
import { contact, envoi, nettoie, OBLIGATOIRES, prix, reglages } from '../_shared/tarif.js';

const env = (k: string) => Deno.env.get(k) ?? '', BASE = env('SUPABASE_URL'), CLE = env('SUPABASE_SERVICE_ROLE_KEY'), SITE = env('SITE_URL').replace(/\/$/, ''), STRIPE = env('STRIPE_API') || 'https://api.stripe.com';
const cors = { 'access-control-allow-origin': SITE ? new URL(SITE).origin : '*', 'access-control-allow-headers': 'authorization, apikey, content-type', 'access-control-allow-methods': 'POST, OPTIONS', vary: 'origin' };
const rep = (code: number, o: unknown) => new Response(JSON.stringify(o), { status: code, headers: { ...cors, 'content-type': 'application/json' } });
const base = async (chemin: string, o: RequestInit = {}) => { const r = await fetch(`${BASE}/rest/v1/${chemin}`, { ...o, headers: { apikey: CLE, authorization: `Bearer ${CLE}`, 'content-type': 'application/json', prefer: 'return=representation', ...o.headers } }); if (!r.ok) throw Error(`base ${r.status} ${await r.text()}`); return await r.json(); };

async function session(c: any) {
  const f = new URLSearchParams({ mode: 'payment', locale: 'fr', customer_email: c.email, client_reference_id: c.id, 'metadata[commande]': c.id, 'payment_intent_data[metadata][commande]': c.id, 'payment_intent_data[description]': `Commande ${c.numero}`,
    success_url: `${SITE}/boutique.html#merci=${c.id}`, cancel_url: `${SITE}/boutique.html#commandes`, expires_at: String(Math.floor(Date.now() / 1000) + 3600) });
  const lignes = [[`${c.detail.lignes[0][0]} « ${c.design.s.name} »`, Math.round(c.detail.unite * 100), c.detail.qty], ...(c.port_centimes ? [['Livraison', c.port_centimes, 1]] : [])];
  lignes.forEach(([n, v, q], i) => { f.set(`line_items[${i}][quantity]`, String(q)); f.set(`line_items[${i}][price_data][currency]`, 'eur'); f.set(`line_items[${i}][price_data][unit_amount]`, String(v)); f.set(`line_items[${i}][price_data][product_data][name]`, String(n)); });
  const r = await fetch(`${STRIPE}/v1/checkout/sessions`, { method: 'POST', headers: { authorization: `Bearer ${env('STRIPE_SECRET_KEY')}`, 'content-type': 'application/x-www-form-urlencoded' }, body: f }), j = await r.json();
  if (!r.ok) throw Error(`stripe ${r.status} ${j?.error?.message}`);
  await base(`commandes?id=eq.${c.id}&statut=eq.attente`, { method: 'PATCH', body: JSON.stringify({ session: j.id }) }); return j.url;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors }); if (req.method !== 'POST') return rep(405, { erreur: 'Méthode refusée.' });
  try {
    const jeton = req.headers.get('authorization') ?? '', u = await fetch(`${BASE}/auth/v1/user`, { headers: { apikey: CLE, authorization: jeton } }); if (!jeton || !u.ok) { await u.body?.cancel(); return rep(401, { erreur: 'Reconnecte-toi pour commander.' }); }
    const user = await u.json(); if (!user?.id || !user.email) return rep(401, { erreur: 'Reconnecte-toi pour commander.' });
    const brut = await req.text(); if (brut.length > 2e6) return rep(413, { erreur: 'Image trop lourde.' }); let m: any; try { m = JSON.parse(brut); } catch { return rep(400, { erreur: 'Demande illisible.' }); }
    const R = reglages((await base('reglages?id=eq.1&select=data'))[0]?.data);
    if (!R.ouverte || OBLIGATOIRES.some(([k]: string[]) => !R[k])) return rep(403, { erreur: 'La boutique est fermée pour le moment.' });
    if (m?.reprise) { // paiement abandonné, puis repris
      if (!/^[0-9a-f-]{36}$/.test(m.reprise)) return rep(400, { erreur: 'Commande inconnue.' }); const [c] = await base(`commandes?id=eq.${m.reprise}&user_id=eq.${user.id}&statut=eq.attente&select=*`); if (!c) return rep(404, { erreur: 'Cette commande n\'attend plus de paiement.' });
      if (c.session) { // une seule page de paiement ouverte à la fois : jamais deux paiements pour une commande
        const r = await fetch(`${STRIPE}/v1/checkout/sessions/${c.session}`, { headers: { authorization: `Bearer ${env('STRIPE_SECRET_KEY')}` } }), j = await r.json(); if (!r.ok) throw Error(`stripe ${r.status}`);
        if (j.status === 'open') return rep(200, { url: j.url }); if (j.status === 'complete') return rep(409, { erreur: 'Ton paiement est en cours de confirmation.' });
      } return rep(200, { url: await session(c) });
    }
    const q = nettoie(m?.design); if (!q.ok) return rep(400, { erreur: q.erreur }); const { c: adr, manque } = contact(m?.contact); if (manque) return rep(400, { erreur: 'Complète ton adresse.', champ: manque }); if (m.accepte !== true) return rep(400, { erreur: 'Accepte les conditions pour commander.' });
    const p = prix(q.design, R), port = envoi(adr.pays, p.total, R); if (port === null) return rep(400, { erreur: 'Pas de livraison dans ce pays.' });
    const total = Math.round((p.total + port) * 100); if (m.total !== total) return rep(409, { erreur: 'Le prix vient de changer. Vérifie le nouveau total.', reglages: R });
    const depuis = new Date(Date.now() - 864e5).toISOString(); if ((await base(`commandes?user_id=eq.${user.id}&statut=eq.attente&cree=gt.${encodeURIComponent(depuis)}&select=id&limit=10`)).length >= 10) return rep(429, { erreur: 'Trop de commandes en attente. Termine d\'abord les précédentes.' });
    const vue = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,150000}$/.test(m.vue ?? '') ? m.vue : '';
    const [c] = await base('commandes', { method: 'POST', body: JSON.stringify({ user_id: user.id, email: user.email, contact: adr, design: q.design, vue, detail: p, port_centimes: Math.round(port * 100), total_centimes: total }) });
    return rep(200, { url: await session(c), numero: c.numero });
  } catch (e) { console.error(e); return rep(500, { erreur: 'Le paiement n\'a pas pu s\'ouvrir. Réessaie dans un instant.' }); }
});
