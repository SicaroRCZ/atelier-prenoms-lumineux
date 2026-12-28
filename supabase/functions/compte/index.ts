// Suppression d'un compte à la demande de son propriétaire. Les commandes restent pour la comptabilité, sans lien avec le compte.
const env = (k: string) => Deno.env.get(k) ?? '', BASE = env('SUPABASE_URL'), CLE = env('SUPABASE_SERVICE_ROLE_KEY'), SITE = env('SITE_URL');
const cors = { 'access-control-allow-origin': SITE ? new URL(SITE).origin : '*', 'access-control-allow-headers': 'authorization, apikey, content-type', 'access-control-allow-methods': 'POST, OPTIONS', vary: 'origin' };
const rep = (code: number, o: unknown) => new Response(JSON.stringify(o), { status: code, headers: { ...cors, 'content-type': 'application/json' } }), cle = { apikey: CLE, authorization: `Bearer ${CLE}`, 'content-type': 'application/json' };
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors }); if (req.method !== 'POST') return rep(405, { erreur: 'Méthode refusée.' });
  try {
    const jeton = req.headers.get('authorization') ?? '', u = await fetch(`${BASE}/auth/v1/user`, { headers: { apikey: CLE, authorization: jeton } }); if (!jeton || !u.ok) return rep(401, { erreur: 'Reconnecte-toi.' }); const user = await u.json();
    const { mdp } = await req.json().catch(() => ({})); // le mot de passe est redemandé : une session oubliée ouverte ne suffit pas
    const ok = await fetch(`${BASE}/auth/v1/token?grant_type=password`, { method: 'POST', headers: cle, body: JSON.stringify({ email: user.email, password: String(mdp ?? '') }) }); await ok.body?.cancel(); if (!ok.ok) return rep(403, { erreur: 'Mot de passe incorrect.' });
    const lis = async (c: string) => { const r = await fetch(`${BASE}/rest/v1/${c}`, { headers: cle }); if (!r.ok) throw Error(`base ${r.status}`); return await r.json(); };
    if ((await lis(`admins?user_id=eq.${user.id}&select=user_id`)).length) return rep(403, { erreur: 'Le compte vendeur ne peut pas être supprimé ici.' });
    if ((await lis(`commandes?user_id=eq.${user.id}&statut=in.(payee,fabrication,expediee)&select=id&limit=1`)).length) return rep(409, { erreur: 'Une commande est en cours. Tu pourras supprimer ton compte quand elle sera terminée.' });
    const r = await fetch(`${BASE}/auth/v1/admin/users/${user.id}`, { method: 'DELETE', headers: cle }); if (!r.ok) throw Error(`auth ${r.status}`); return rep(200, { ok: true });
  } catch (e) { console.error(e); return rep(500, { erreur: 'La suppression n\'a pas abouti. Réessaie dans un instant.' }); }
});
