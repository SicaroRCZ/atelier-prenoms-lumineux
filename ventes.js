// Ce que rapporte une commande de la boutique. Sert à l'onglet Ventes de l'atelier et à la page Commandes.
import { nettoie } from './tarif.js';
import { etatNeon, dessinNeon } from './neons.js';
import { lisLogo, artDe, etat, dessin } from './logo.js';
import { calcul, TARIFS } from './prix.js';
import { calculateur } from './moteur.js';
export const PAYEES = ['payee', 'fabrication', 'expediee', 'terminee'], STRIPE = { taux: 1.5, fixe: .25 }; // frais de paiement estimés, en % et en €
const N = v => Number.isFinite(+v) ? Math.max(0, +v) : 0, lire = () => { try { return JSON.parse(localStorage.getItem('ventes-mesures')) || {}; } catch { return {}; } };
let calcule = null, file = Promise.resolve(), mesures = lire(); // un calcul à part : l'aperçu en cours n'est jamais remplacé
// matière, surface et découpe d'une commande : calculées une fois, puis gardées
export const connue = id => mesures[id];
export const mesure = (id, charge) => file = file.catch(() => { }).then(async () => {
  if (mesures[id]) return mesures[id]; const q = nettoie(await charge(id)); if (!q.ok) throw Error('Création illisible'); const d = q.design, neon = d.mode === 'neon', s = neon ? etatNeon(d) : etat(d); let a = null; if (d.mode === 'logo') a = artDe(s, await lisLogo(s));
  calcule ||= calculateur(); const r = await calcule({ ...(neon ? dessinNeon(s) : dessin(d.mode, s, a)), type: 'mesure' }); if (!r.ok) throw Error('Création à ajuster'); mesures = { ...lire(), [id]: r.m }; const k = Object.keys(mesures); for (const x of k.slice(0, Math.max(0, k.length - 1000))) delete mesures[x]; try { localStorage.setItem('ventes-mesures', JSON.stringify(mesures)); } catch { /* plus de place : sera recalculé */ } return r.m;
});
// c : commande, m : ses mesures, P : tes tarifs de l'étape Prix. La livraison payée par le client est mise de côté pour le transporteur.
export function benefice(c, m, P) {
  const T = { ...TARIFS, ...P }, g = calcul(m, { ...T, mode: 'marge', marge: 0, frais: 0, fixe: 0, tva: 0 }, 0, 1), qty = c.detail.qty, vente = +c.detail.total, total = c.total_centimes / 100;
  const cout = g.cout * qty, travail = g.c.travail * qty, frais = total * STRIPE.taux / 100 + STRIPE.fixe, tva = vente - vente / (1 + N(T.tva) / 100); return { vente, cout, travail, frais, tva, gain: vente - tva - cout - frais };
}
