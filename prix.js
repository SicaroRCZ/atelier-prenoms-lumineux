// Calcul du prix de vente. Aucune dépendance à la page : tout entre par les paramètres.
// Prix de départ relevés le 26 décembre 2026 quand c'est indiqué, sinon estimations à ajuster.
export const TARIFS = {
  noir: 20, blanc: 20, pertes: 5,            // € le kilo de PLA (relevé : 17 à 20 € la bobine), % de ratés
  led: 4.5,                                  // € le mètre de WS2812B 60 LED/m (relevé : environ 20 à 22 € les 5 m)
  ctrl: 5.5, alim: 6, petit: 2, autre: 0,    // ESP32-C3 (relevé : 10,59 € les 2), alimentation, fils et fusible, autre
  watt: 110, kwh: .35, usure: .15,           // consommation moyenne, € le kWh, € d'usure par heure
  minutes: 30, taux: 15,                     // temps passé et € de l'heure
  emb: 2, port: 0,                           // emballage et envoi offert au client
  frais: 0, fixe: 0, tva: 0,                 // plateforme (% et €), TVA %
  mode: 'marge', marge: 30, benef: 15, prix: 45, arrondi: .5
};
export const ETSY = { frais: 10.5, fixe: .5 }; // 6,5 % + 4 % + 0,30 € + mise en vente
export const DENSITE = 1.24; // PLA, g/cm³

// d : { cm3: { body, white }, area, n, w } issus de la géométrie
export function calcul(d, P, hours = 0, qty = 1) {
  const N = v => Number.isFinite(+v) ? Math.max(0, +v) : 0, couches = Math.round(d.w / .2), purge = couches * d.n * .7 * (1 + (d.nt || 0));
  const k = 1 + N(P.pertes) / 100, gNoir = (d.cm3.body * DENSITE + purge / 2) * k, gBlanc = (d.cm3.white * DENSITE + purge / 2) * k;
  const metres = d.leds ? Math.ceil(d.leds / 6) / 10 : Math.max(.1, Math.ceil(d.area / 25 / 100) / 10), leds = d.leds || Math.round(metres * 60); // ruban posé dans les guides, sinon estimé
  // environ 22 g/h en couches fines, plus une minute et demie par changement de couleur
  const auto = (d.cm3.body + d.cm3.white) * DENSITE / 22 + couches * d.n * 1.5 * (1 + (d.nt || 0)) / 60, h = N(hours) || auto;
  const c = {
    noir: gNoir / 1000 * N(P.noir), blanc: gBlanc / 1000 * N(P.blanc), led: metres * N(P.led),
    elec: N(P.ctrl) + N(P.alim) + N(P.petit) + N(P.autre), machine: h * (N(P.watt) / 1000 * N(P.kwh) + N(P.usure)),
    travail: N(P.minutes) / 60 * N(P.taux), envoi: N(P.emb) + N(P.port)
  };
  const cout = Object.values(c).reduce((a, b) => a + b, 0), t = N(P.tva) / 100, f = N(P.frais) / 100, fixe = N(P.fixe);
  let ttc, erreur = '';
  if (P.mode === 'prix') ttc = N(P.prix);
  else {
    // ht(1 - f(1+t) - marge) = coût + frais fixes, ou + bénéfice voulu
    const m = P.mode === 'marge' ? N(P.marge) / 100 : 0, reste = 1 - f * (1 + t) - m;
    if (reste < .05) erreur = 'La marge et les frais dépassent le prix de vente. Baisse la marge.';
    ttc = erreur ? 0 : (cout + fixe + (P.mode === 'benef' ? N(P.benef) : 0)) / reste * (1 + t);
    const a = +P.arrondi; if (a === .99) ttc = Math.max(.99, Math.ceil(ttc - .99 - 1e-9) + .99); else if (a > 0) ttc = Math.ceil(ttc / a - 1e-9) * a;
  }
  const ht = ttc / (1 + t), tva = ttc - ht, frais = ttc ? ttc * f + fixe : 0, benef = ht - frais - cout;
  return { c, cout, ttc, ht, tva, frais, benef, marge: ht ? benef / ht * 100 : 0, gNoir, gBlanc, metres, leds, h, auto, purge, qty: Math.max(1, Math.round(N(qty)) || 1), erreur };
}
