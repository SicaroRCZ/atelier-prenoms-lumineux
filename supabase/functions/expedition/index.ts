// Prévient le client que sa commande est partie, ou prête à retirer. Réservé au vendeur.
import { base, change, env, envoie, pret } from '../_shared/envoi.ts';
import { expedition } from '../_shared/courriel.js';
const SITE = env('SITE_URL'), cors = { 'access-control-allow-origin': SITE ? new URL(SITE).origin : '*', 'access-control-allow-headers': 'authorization, apikey, content-type', 'access-control-allow-methods': 'POST, OPTIONS', vary: 'origin' };
const rep = (code: number, o: unknown) => new Response(JSON.stringify(o), { status: code, headers: { ...cors, 'content-type': 'application/json' } });
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors }); if (req.method !== 'POST') return rep(405, { erreur: 'Méthode refusée.' });
  try {
    const jeton = req.headers.get('authorization') ?? '', u = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, { headers: { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), authorization: jeton } }); if (!jeton || !u.ok) return rep(401, { erreur: 'Reconnecte-toi.' }); const user = await u.json();
    if (!/^[0-9a-f-]{36}$/.test(user?.id ?? '') || !(await base(`admins?user_id=eq.${user.id}&select=user_id`)).length) return rep(403, { erreur: 'Réservé au vendeur.' });
    const { id, encore } = await req.json().catch(() => ({})); if (!/^[0-9a-f-]{36}$/.test(id ?? '')) return rep(400, { erreur: 'Commande inconnue.' }); if (!pret()) return rep(503, { erreur: 'Les e-mails ne sont pas encore branchés.' });
    if (encore === true) await change(`id=eq.${id}&statut=eq.expediee`, { expedie: null });
    return rep(200, { envoye: await envoie(id, 'expedie', 'expediee', expedition) });
  } catch (e) { console.error(e); return rep(502, { erreur: 'L\'e-mail n\'est pas parti. Réessaie dans un instant.' }); }
});
