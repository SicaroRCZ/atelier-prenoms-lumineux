// Fait le lien avec worker.js ; si le navigateur refuse les workers, le calcul se fait dans la page.
let repli = null; const charge = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.append(s); });
const secours = () => repli ||= (async () => { for (const f of ['vendor/opentype.min.js', 'vendor/clipper.js', 'vendor/earcut.min.js', 'geo.js', 'geo-qr.js', 'bambu.js', 'worker.js']) await charge(f); return self.Atelier; })();
export function calculateur() {
  let w = null, n = 0; const attente = new Map();
  try {
    w = new Worker('worker.js');
    w.onmessage = e => { const { id, r, err } = e.data, a = attente.get(id); attente.delete(id); err ? a?.ko(Error(err)) : a?.ok(r); };
    w.onerror = e => { e.preventDefault?.(); w = null; const l = [...attente.values()]; attente.clear(); for (const a of l) secours().then(A => A.traite(a.m)).then(a.ok, a.ko); };
  } catch { w = null; }
  return m => w ? new Promise((ok, ko) => { attente.set(++n, { ok, ko, m }); w.postMessage({ id: n, m }); }) : secours().then(A => A.traite(m));
}
export const demande = calculateur();
