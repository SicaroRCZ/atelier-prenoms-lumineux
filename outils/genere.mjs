// Écrit animations.js à partir de animations.cpp : le même texte sert au programme et à l'aperçu.
// Usage : node outils/genere.mjs
import fs from 'fs';
const ici = new URL('.', import.meta.url), cpp = fs.readFileSync(new URL('animations.cpp', ici), 'utf8');
const js = cpp.replace(/^(?:Teinte|float|int) (\w+)\((.*?)\) \{/gm, (_, n, a) => `${n === 'animation' ? 'export ' : ''}function ${n}(${a.split(', ').map(x => x.split(' ').pop()).join(', ')}) {`)
  .replace(/\b(?:Teinte|float|int|bool) (\w+) =/g, 'let $1 =').replace(/(\d+\.\d+)f\b/g, (_, v) => String(+v)).replace(/\(int\)floorf\(/g, 'Math.floor(').replace(/\(int\)\(/g, 'Math.trunc(')
  .replace(/\b(sin|cos|pow|exp|floor)f\(/g, 'Math.$1(').replace(/\bfabsf\(/g, 'Math.abs(').replace(/\bfmaxf\(/g, 'Math.max(');
if (/\d\.\d+f\b|\(int\)|\bfloat\b/.test(js)) throw Error('conversion incomplète');
fs.writeFileSync(new URL('../animations.js', ici), `// Généré par outils/genere.mjs à partir de outils/animations.cpp : ne pas modifier à la main.
const DEUX_PI = 6.2831853, BLANC = [255, 255, 255]; let pal = [BLANC], nb = 1, fondu = true, motif = 1, fond = [0, 0, 0];
export const prepare = p => { pal = p.pal; nb = pal.length; fondu = p.fondu; motif = p.motif; fond = p.fond; };
const fraction = x => x - Math.floor(x), borne = x => Math.min(1, Math.max(0, x)), melange = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], fois = (a, k) => [a[0] * k, a[1] * k, a[2] * k], plus = (a, b) => [Math.min(255, a[0] + b[0]), Math.min(255, a[1] + b[1]), Math.min(255, a[2] + b[2])];
const quotient = (a, b) => Math.floor(a / b), reste = (a, b) => ((a % b) + b) % b, plusPetit = Math.min, largeur = x => Math.max(1, Math.floor(x + .5));
const canal = h => 255 * borne(Math.abs(h % 6 - 3) - 1), arcEnCiel = h => { h = fraction(h) * 6; return [canal(h), canal(h + 4), canal(h + 2)]; };
const hasard = a => { a = (Math.imul(a >>> 0, 374761393) + 668265263) >>> 0; a = Math.imul(a ^ (a >>> 13), 1274126177) >>> 0; a = (a ^ (a >>> 16)) >>> 0; return (a & 0xffff) / 65536; };
const bruit = (g, x) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f), a = hasard(g * 7919 + i), b = hasard(g * 7919 + i + 1); return a + (b - a) * k; };
${js}
export const CPP = ${JSON.stringify(cpp)};
`);
