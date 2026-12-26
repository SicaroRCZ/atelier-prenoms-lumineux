// Généré par outils/genere.mjs à partir de outils/animations.cpp : ne pas modifier à la main.
const DEUX_PI = 6.2831853, BLANC = [255, 255, 255]; let pal = [BLANC], nb = 1, fondu = true, motif = 1, fond = [0, 0, 0];
export const prepare = p => { pal = p.pal; nb = pal.length; fondu = p.fondu; motif = p.motif; fond = p.fond; };
const fraction = x => x - Math.floor(x), borne = x => Math.min(1, Math.max(0, x)), melange = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], fois = (a, k) => [a[0] * k, a[1] * k, a[2] * k], plus = (a, b) => [Math.min(255, a[0] + b[0]), Math.min(255, a[1] + b[1]), Math.min(255, a[2] + b[2])];
const quotient = (a, b) => Math.floor(a / b), reste = (a, b) => ((a % b) + b) % b, plusPetit = Math.min, largeur = x => Math.max(1, Math.floor(x + .5));
const canal = h => 255 * borne(Math.abs(h % 6 - 3) - 1), arcEnCiel = h => { h = fraction(h) * 6; return [canal(h), canal(h + 4), canal(h + 2)]; };
const hasard = a => { a = (Math.imul(a >>> 0, 374761393) + 668265263) >>> 0; a = Math.imul(a ^ (a >>> 13), 1274126177) >>> 0; a = (a ^ (a >>> 16)) >>> 0; return (a & 0xffff) / 65536; };
const bruit = (g, x) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f), a = hasard(g * 7919 + i), b = hasard(g * 7919 + i + 1); return a + (b - a) * k; };
// Couleur numéro k de la palette, en boucle
function tirage(k) {
  return pal[reste(k, nb)];
}
// Avec une seule couleur, alterne avec le fond
function suivante(k) {
  if (nb > 1) return tirage(k);
  return reste(k, 2) == 0 ? pal[0] : fond;
}
// Couleur au hasard, toujours la même pour un même numéro
function loterie(k) {
  return tirage(Math.trunc(hasard(k) * nb));
}
// Toute la palette, d'un bout à l'autre (p de 0 à 1)
function bout(p) {
  let q = borne(p) * (fondu ? nb - 1 : nb * 0.9999);
  let i = Math.floor(q);
  return fondu ? melange(tirage(i), pal[plusPetit(i + 1, nb - 1)], q - i) : tirage(i);
}
// Toute la palette, en boucle sans raccord visible
function palette(p) {
  let q = fraction(p) * nb;
  let i = Math.floor(q);
  return fondu ? melange(tirage(i), tirage(i + 1), q - i) : tirage(i);
}

// x : colonne de la LED, n : nombre de colonnes, t : temps en secondes
export function animation(numero, x, n, t) {
  let u = n > 1 ? x / (n - 1) : 0;
  switch (numero) {
    case 1:  // Dégradé
      return bout(u);
    case 2: {  // Respiration
      let p = t * 0.25;
      return fois(tirage(Math.floor(p)), 0.12 + 0.88 * Math.pow(0.5 - 0.5 * Math.cos(p * DEUX_PI), 1.5));
    }
    case 3:  // Vague
      return palette(u / motif - t * 0.2);
    case 4:  // Arc-en-ciel
      return arcEnCiel(u / motif - t * 0.12);
    case 5:  // Couleurs qui changent
      return palette(t * 0.06);
    case 6: {  // Chenillard
      let l = largeur(2 * motif), c = l * 2 + 1, p = x - Math.floor(t * 6);
      return reste(p, c) < l ? tirage(quotient(p, c)) : fond;
    }
    case 7: {  // Comète
      let p = t * 0.3;
      let k = Math.floor(p);
      let d = (p - k) * (n * 1.4 + 6) - x;
      return d >= 0 ? melange(fond, tirage(k), Math.exp(-d / (n * 0.1 * motif + 1))) : fond;
    }
    case 8: {  // Scintillement
      let k = 0.5 + 0.5 * Math.sin(t * (1 + 2 * hasard(x)) + DEUX_PI * hasard(x + 500));
      return melange(fond, loterie(x + 77), 0.2 + 0.8 * k * k * k);
    }
    case 9: {  // Bougie
      let k = bruit(quotient(x, 3), t * 5);
      return fois(bout(1 - k), 0.5 + 0.5 * k);
    }
    case 10: {  // Remplissage
      let p = t * 0.25;
      let k = Math.floor(p);
      return u < p - k ? suivante(k + 1) : suivante(k);
    }
    case 11: {  // Aller-retour
      let p = t * 0.4;
      let k = Math.floor(p);
      let q = (reste(k, 2) == 0 ? p - k : 1 - (p - k)) * (n - 1);
      return melange(fond, tirage(k), borne(1 - Math.abs(x - q) / (2.5 * motif)));
    }
    case 12: {  // Étincelles
      let p = t * 2.5 + hasard(x + 900);
      let c = Math.floor(p);
      let k = hasard(x * 131 + c) > 0.85 ? 1 - (p - c) : 0;
      return melange(fois(tirage(0), 0.4), nb > 1 ? tirage(1 + reste(c, nb - 1)) : BLANC, k);
    }
    case 13: {  // Cœur qui bat
      let p = t * 0.9;
      let k = Math.floor(p);
      let c = p - k - 0.12, d = p - k - 0.34;
      return fois(tirage(k), 0.2 + 0.8 * borne(Math.exp(-c * c * 260) + 0.75 * Math.exp(-d * d * 260)));
    }
    case 14:  // Blocs fixes
      return tirage(quotient(x, largeur(n * motif / nb)));
    case 15: {  // Blocs qui défilent
      let l = largeur(n * motif / nb), p = x / l - t * 0.35;
      let k = Math.floor(p);
      return melange(suivante(k), suivante(k + 1), borne((p - k - 1) * l + 1));
    }
    case 16: {  // Train de comètes
      let e = Math.max(6, n * 0.4 * motif), p = (t * 0.3 * n - x) / e;
      let k = Math.floor(p);
      return melange(fond, tirage(k), Math.exp(-(p - k) * 4));
    }
    case 17: {  // Comètes croisées
      let p = t * 0.3;
      let k = Math.floor(p);
      let h = (p - k) * (n * 1.4 + 6), q = n * 0.1 * motif + 1, d = h - x, e = h - (n - 1 - x);
      let a = fois(tirage(2 * k), d >= 0 ? Math.exp(-d / q) : 0);
      return plus(plus(fond, a), fois(tirage(2 * k + 1), e >= 0 ? Math.exp(-e / q) : 0));
    }
    case 18: {  // Météorite
      let p = t * 0.35;
      let k = Math.floor(p);
      let d = (p - k) * (n * 1.5 + 6) - x, m = 0.25 + 0.75 * hasard(x * 17 + Math.floor(t * 8));
      return d >= 0 ? melange(fond, tirage(k), Math.exp(-d / (n * 0.14 * motif + 1)) * (d < 1.5 ? 1 : m)) : fond;
    }
    case 19: {  // Feu
      let k = 0.6 * bruit(x, t * 6) + 0.4 * bruit(quotient(x, 4) + 300, t * 3);
      return fois(bout(k), 0.2 + 0.8 * k);
    }
    case 20: {  // Aurore boréale
      let a = bruit(11, x / (6 * motif) + t * 0.3), b = bruit(23, x / (9 * motif) - t * 0.2);
      return fois(palette(a * 0.8 + t * 0.03), 0.12 + 0.88 * b);
    }
    case 21: {  // Océan
      let k = 0.5 + 0.25 * Math.sin(x / (3 * motif) + t * 1.1) + 0.25 * Math.sin(x / (5 * motif) - t * 0.7);
      return melange(bout(k), BLANC, 0.6 * borne((k - 0.85) / 0.15));
    }
    case 22: {  // Lave
      let k = 0.6 * bruit(41, x / (5 * motif) + t * 0.15) + 0.4 * bruit(42, x / (2.5 * motif) - t * 0.2);
      return fois(bout(k * 1.4 - 0.2), 0.4 + 0.6 * k);
    }
    case 23: {  // Orage
      let p = t * 0.35;
      let k = Math.floor(p);
      let eclair = hasard(k + 60) > 0.4 && Math.abs(u - hasard(k + 90)) < 0.35 ? Math.exp(-(p - k) * 9) : 0;
      return melange(fois(bout(bruit(51, x / (5 * motif) + t * 0.2)), 0.3), BLANC, eclair);
    }
    case 24: {  // Pluie
      let p = t * (0.4 + 0.5 * hasard(x + 200)) + 9 * hasard(x + 260);
      let c = Math.floor(p);
      return melange(fond, loterie(x * 53 + c), hasard(x * 97 + c) > 0.5 ? Math.exp(-(p - c) * 4) : 0);
    }
    case 25: {  // Neige
      let k = 0.5 + 0.5 * Math.sin(t * (0.4 + 0.8 * hasard(x + 31)) + DEUX_PI * hasard(x + 700));
      return melange(fois(palette(u / motif), 0.3), BLANC, 0.9 * k * k * k * k);
    }
    case 26: {  // Ondes dans l'eau
      let p = t * 0.45;
      let k = Math.floor(p);
      let f = p - k, d = Math.abs(Math.abs(x - hasard(k + 130) * n) - f * n * 1.1);
      return melange(fond, tirage(k), borne(1 - d / (2.5 * motif)) * (1 - f));
    }
    case 27: {  // Rideau
      let p = t * 0.35;
      let k = Math.floor(p);
      return Math.abs(u - 0.5) * 2 < p - k ? suivante(k + 1) : suivante(k);
    }
    case 28: {  // Fondu alterné
      let p = t * 0.5;
      let k = Math.floor(p), g = quotient(x, largeur(2 * motif)) + k;
      let f = p - k;
      return melange(suivante(g), suivante(g + 1), f * f * (3 - 2 * f));
    }
    case 29:  // Enseigne de cinéma
      return fois(tirage(x), reste(x - Math.floor(t * 4), 3) == 0 ? 1 : 0.12);
    case 30: {  // Alternance gauche droite
      let p = t * 0.9;
      let k = Math.floor(p), cote = u < 0.5 ? 0 : 1;
      return reste(k + cote, 2) == 0 ? melange(fond, tirage(cote + 2 * quotient(k, 2)), Math.sin((p - k) * DEUX_PI / 2)) : fond;
    }
    case 31: {  // Billes
      let c = fond;
      for (let i = 0; i < nb; i++) {
        let q = (0.5 + 0.5 * Math.sin(t * (0.9 + 0.23 * i) + i * 2.1)) * (n - 1);
        c = plus(c, fois(tirage(i), borne(1 - Math.abs(x - q) / (2.5 * motif))));
      }
      return c;
    }
    case 32:  // Houle
      return fois(bout(u), 0.12 + 0.88 * (0.5 + 0.5 * Math.sin(u * DEUX_PI * 1.5 / motif - t * 2.2)));
    case 33: {  // Confettis
      let p = t * 1.5 + hasard(x + 40);
      let c = Math.floor(p);
      return melange(fond, loterie(x * 71 + c), 1 - 0.8 * (p - c));
    }
    case 34:  // Guirlande
      return fois(tirage(x), 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2 + reste(x, 3) * 2.1)));
    case 35: {  // Écriture
      let p = t * 0.25;
      let k = Math.floor(p);
      let f = p - k;
      if (f < 0.45) return u <= f / 0.45 ? tirage(k) : fond;
      return f > 0.7 && u <= (f - 0.7) / 0.3 ? fond : tirage(k);
    }
    case 36:  // Pastel
      return melange(arcEnCiel(u * 0.6 / motif - t * 0.07), BLANC, 0.45);
    case 37:  // Plasma
      return palette(0.25 * Math.sin(x / (4 * motif) + t) + 0.25 * Math.sin(x / (2.6 * motif) - t * 1.3) + 0.3 * Math.sin(t * 0.5));
    case 38: {  // Égaliseur
      let h = (0.15 + 0.85 * bruit(7, t * 3)) * n;
      return melange(fond, bout(u), borne(h - x));
    }
    case 39:  // Tourbillon
      return palette(u * 1.5 / motif + 1.5 * Math.sin(t * 0.5));
    case 40: {  // Lucioles
      let p = t * 0.3 + 5 * hasard(x + 610);
      let c = Math.floor(p);
      let k = hasard(x * 211 + c) > 0.7 ? Math.sin((p - c) * DEUX_PI / 2) : 0;
      return melange(fond, loterie(x * 19 + c), k * k);
    }
    case 41: {  // Étoiles filantes
      let k = 0.5 + 0.5 * Math.sin(t * (0.6 + hasard(x)) + DEUX_PI * hasard(x + 50)), p = t * 0.22;
      let c = Math.floor(p);
      let d = (p - c) * 3 * (n + 8) - x;
      let ciel = plus(fond, fois(loterie(x + 5), 0.25 * k * k));
      return d >= 0 ? plus(ciel, fois(tirage(c), Math.exp(-d / (n * 0.12 * motif + 1)))) : ciel;
    }
    default:  // Fixe
      return pal[0];
  }
}

export const CPP = "// Couleur numéro k de la palette, en boucle\nTeinte tirage(int k) {\n  return pal[reste(k, nb)];\n}\n// Avec une seule couleur, alterne avec le fond\nTeinte suivante(int k) {\n  if (nb > 1) return tirage(k);\n  return reste(k, 2) == 0 ? pal[0] : fond;\n}\n// Couleur au hasard, toujours la même pour un même numéro\nTeinte loterie(int k) {\n  return tirage((int)(hasard(k) * nb));\n}\n// Toute la palette, d'un bout à l'autre (p de 0 à 1)\nTeinte bout(float p) {\n  float q = borne(p) * (fondu ? nb - 1.0f : nb * 0.9999f);\n  int i = (int)floorf(q);\n  return fondu ? melange(tirage(i), pal[plusPetit(i + 1, nb - 1)], q - i) : tirage(i);\n}\n// Toute la palette, en boucle sans raccord visible\nTeinte palette(float p) {\n  float q = fraction(p) * nb;\n  int i = (int)floorf(q);\n  return fondu ? melange(tirage(i), tirage(i + 1), q - i) : tirage(i);\n}\n\n// x : colonne de la LED, n : nombre de colonnes, t : temps en secondes\nTeinte animation(int numero, int x, int n, float t) {\n  float u = n > 1 ? x / (n - 1.0f) : 0.0f;\n  switch (numero) {\n    case 1:  // Dégradé\n      return bout(u);\n    case 2: {  // Respiration\n      float p = t * 0.25f;\n      return fois(tirage((int)floorf(p)), 0.12f + 0.88f * powf(0.5f - 0.5f * cosf(p * DEUX_PI), 1.5f));\n    }\n    case 3:  // Vague\n      return palette(u / motif - t * 0.2f);\n    case 4:  // Arc-en-ciel\n      return arcEnCiel(u / motif - t * 0.12f);\n    case 5:  // Couleurs qui changent\n      return palette(t * 0.06f);\n    case 6: {  // Chenillard\n      int l = largeur(2.0f * motif), c = l * 2 + 1, p = x - (int)floorf(t * 6.0f);\n      return reste(p, c) < l ? tirage(quotient(p, c)) : fond;\n    }\n    case 7: {  // Comète\n      float p = t * 0.3f;\n      int k = (int)floorf(p);\n      float d = (p - k) * (n * 1.4f + 6.0f) - x;\n      return d >= 0.0f ? melange(fond, tirage(k), expf(-d / (n * 0.1f * motif + 1.0f))) : fond;\n    }\n    case 8: {  // Scintillement\n      float k = 0.5f + 0.5f * sinf(t * (1.0f + 2.0f * hasard(x)) + DEUX_PI * hasard(x + 500));\n      return melange(fond, loterie(x + 77), 0.2f + 0.8f * k * k * k);\n    }\n    case 9: {  // Bougie\n      float k = bruit(quotient(x, 3), t * 5.0f);\n      return fois(bout(1.0f - k), 0.5f + 0.5f * k);\n    }\n    case 10: {  // Remplissage\n      float p = t * 0.25f;\n      int k = (int)floorf(p);\n      return u < p - k ? suivante(k + 1) : suivante(k);\n    }\n    case 11: {  // Aller-retour\n      float p = t * 0.4f;\n      int k = (int)floorf(p);\n      float q = (reste(k, 2) == 0 ? p - k : 1.0f - (p - k)) * (n - 1);\n      return melange(fond, tirage(k), borne(1.0f - fabsf(x - q) / (2.5f * motif)));\n    }\n    case 12: {  // Étincelles\n      float p = t * 2.5f + hasard(x + 900);\n      int c = (int)floorf(p);\n      float k = hasard(x * 131 + c) > 0.85f ? 1.0f - (p - c) : 0.0f;\n      return melange(fois(tirage(0), 0.4f), nb > 1 ? tirage(1 + reste(c, nb - 1)) : BLANC, k);\n    }\n    case 13: {  // Cœur qui bat\n      float p = t * 0.9f;\n      int k = (int)floorf(p);\n      float c = p - k - 0.12f, d = p - k - 0.34f;\n      return fois(tirage(k), 0.2f + 0.8f * borne(expf(-c * c * 260.0f) + 0.75f * expf(-d * d * 260.0f)));\n    }\n    case 14:  // Blocs fixes\n      return tirage(quotient(x, largeur(n * motif / nb)));\n    case 15: {  // Blocs qui défilent\n      float l = largeur(n * motif / nb), p = x / l - t * 0.35f;\n      int k = (int)floorf(p);\n      return melange(suivante(k), suivante(k + 1), borne((p - k - 1.0f) * l + 1.0f));\n    }\n    case 16: {  // Train de comètes\n      float e = fmaxf(6.0f, n * 0.4f * motif), p = (t * 0.3f * n - x) / e;\n      int k = (int)floorf(p);\n      return melange(fond, tirage(k), expf(-(p - k) * 4.0f));\n    }\n    case 17: {  // Comètes croisées\n      float p = t * 0.3f;\n      int k = (int)floorf(p);\n      float h = (p - k) * (n * 1.4f + 6.0f), q = n * 0.1f * motif + 1.0f, d = h - x, e = h - (n - 1 - x);\n      Teinte a = fois(tirage(2 * k), d >= 0.0f ? expf(-d / q) : 0.0f);\n      return plus(plus(fond, a), fois(tirage(2 * k + 1), e >= 0.0f ? expf(-e / q) : 0.0f));\n    }\n    case 18: {  // Météorite\n      float p = t * 0.35f;\n      int k = (int)floorf(p);\n      float d = (p - k) * (n * 1.5f + 6.0f) - x, m = 0.25f + 0.75f * hasard(x * 17 + (int)floorf(t * 8.0f));\n      return d >= 0.0f ? melange(fond, tirage(k), expf(-d / (n * 0.14f * motif + 1.0f)) * (d < 1.5f ? 1.0f : m)) : fond;\n    }\n    case 19: {  // Feu\n      float k = 0.6f * bruit(x, t * 6.0f) + 0.4f * bruit(quotient(x, 4) + 300, t * 3.0f);\n      return fois(bout(k), 0.2f + 0.8f * k);\n    }\n    case 20: {  // Aurore boréale\n      float a = bruit(11, x / (6.0f * motif) + t * 0.3f), b = bruit(23, x / (9.0f * motif) - t * 0.2f);\n      return fois(palette(a * 0.8f + t * 0.03f), 0.12f + 0.88f * b);\n    }\n    case 21: {  // Océan\n      float k = 0.5f + 0.25f * sinf(x / (3.0f * motif) + t * 1.1f) + 0.25f * sinf(x / (5.0f * motif) - t * 0.7f);\n      return melange(bout(k), BLANC, 0.6f * borne((k - 0.85f) / 0.15f));\n    }\n    case 22: {  // Lave\n      float k = 0.6f * bruit(41, x / (5.0f * motif) + t * 0.15f) + 0.4f * bruit(42, x / (2.5f * motif) - t * 0.2f);\n      return fois(bout(k * 1.4f - 0.2f), 0.4f + 0.6f * k);\n    }\n    case 23: {  // Orage\n      float p = t * 0.35f;\n      int k = (int)floorf(p);\n      float eclair = hasard(k + 60) > 0.4f && fabsf(u - hasard(k + 90)) < 0.35f ? expf(-(p - k) * 9.0f) : 0.0f;\n      return melange(fois(bout(bruit(51, x / (5.0f * motif) + t * 0.2f)), 0.3f), BLANC, eclair);\n    }\n    case 24: {  // Pluie\n      float p = t * (0.4f + 0.5f * hasard(x + 200)) + 9.0f * hasard(x + 260);\n      int c = (int)floorf(p);\n      return melange(fond, loterie(x * 53 + c), hasard(x * 97 + c) > 0.5f ? expf(-(p - c) * 4.0f) : 0.0f);\n    }\n    case 25: {  // Neige\n      float k = 0.5f + 0.5f * sinf(t * (0.4f + 0.8f * hasard(x + 31)) + DEUX_PI * hasard(x + 700));\n      return melange(fois(palette(u / motif), 0.3f), BLANC, 0.9f * k * k * k * k);\n    }\n    case 26: {  // Ondes dans l'eau\n      float p = t * 0.45f;\n      int k = (int)floorf(p);\n      float f = p - k, d = fabsf(fabsf(x - hasard(k + 130) * n) - f * n * 1.1f);\n      return melange(fond, tirage(k), borne(1.0f - d / (2.5f * motif)) * (1.0f - f));\n    }\n    case 27: {  // Rideau\n      float p = t * 0.35f;\n      int k = (int)floorf(p);\n      return fabsf(u - 0.5f) * 2.0f < p - k ? suivante(k + 1) : suivante(k);\n    }\n    case 28: {  // Fondu alterné\n      float p = t * 0.5f;\n      int k = (int)floorf(p), g = quotient(x, largeur(2.0f * motif)) + k;\n      float f = p - k;\n      return melange(suivante(g), suivante(g + 1), f * f * (3.0f - 2.0f * f));\n    }\n    case 29:  // Enseigne de cinéma\n      return fois(tirage(x), reste(x - (int)floorf(t * 4.0f), 3) == 0 ? 1.0f : 0.12f);\n    case 30: {  // Alternance gauche droite\n      float p = t * 0.9f;\n      int k = (int)floorf(p), cote = u < 0.5f ? 0 : 1;\n      return reste(k + cote, 2) == 0 ? melange(fond, tirage(cote + 2 * quotient(k, 2)), sinf((p - k) * DEUX_PI / 2.0f)) : fond;\n    }\n    case 31: {  // Billes\n      Teinte c = fond;\n      for (int i = 0; i < nb; i++) {\n        float q = (0.5f + 0.5f * sinf(t * (0.9f + 0.23f * i) + i * 2.1f)) * (n - 1);\n        c = plus(c, fois(tirage(i), borne(1.0f - fabsf(x - q) / (2.5f * motif))));\n      }\n      return c;\n    }\n    case 32:  // Houle\n      return fois(bout(u), 0.12f + 0.88f * (0.5f + 0.5f * sinf(u * DEUX_PI * 1.5f / motif - t * 2.2f)));\n    case 33: {  // Confettis\n      float p = t * 1.5f + hasard(x + 40);\n      int c = (int)floorf(p);\n      return melange(fond, loterie(x * 71 + c), 1.0f - 0.8f * (p - c));\n    }\n    case 34:  // Guirlande\n      return fois(tirage(x), 0.25f + 0.75f * (0.5f + 0.5f * sinf(t * 2.0f + reste(x, 3) * 2.1f)));\n    case 35: {  // Écriture\n      float p = t * 0.25f;\n      int k = (int)floorf(p);\n      float f = p - k;\n      if (f < 0.45f) return u <= f / 0.45f ? tirage(k) : fond;\n      return f > 0.7f && u <= (f - 0.7f) / 0.3f ? fond : tirage(k);\n    }\n    case 36:  // Pastel\n      return melange(arcEnCiel(u * 0.6f / motif - t * 0.07f), BLANC, 0.45f);\n    case 37:  // Plasma\n      return palette(0.25f * sinf(x / (4.0f * motif) + t) + 0.25f * sinf(x / (2.6f * motif) - t * 1.3f) + 0.3f * sinf(t * 0.5f));\n    case 38: {  // Égaliseur\n      float h = (0.15f + 0.85f * bruit(7, t * 3.0f)) * n;\n      return melange(fond, bout(u), borne(h - x));\n    }\n    case 39:  // Tourbillon\n      return palette(u * 1.5f / motif + 1.5f * sinf(t * 0.5f));\n    case 40: {  // Lucioles\n      float p = t * 0.3f + 5.0f * hasard(x + 610);\n      int c = (int)floorf(p);\n      float k = hasard(x * 211 + c) > 0.7f ? sinf((p - c) * DEUX_PI / 2.0f) : 0.0f;\n      return melange(fond, loterie(x * 19 + c), k * k);\n    }\n    case 41: {  // Étoiles filantes\n      float k = 0.5f + 0.5f * sinf(t * (0.6f + hasard(x)) + DEUX_PI * hasard(x + 50)), p = t * 0.22f;\n      int c = (int)floorf(p);\n      float d = (p - c) * 3.0f * (n + 8.0f) - x;\n      Teinte ciel = plus(fond, fois(loterie(x + 5), 0.25f * k * k));\n      return d >= 0.0f ? plus(ciel, fois(tirage(c), expf(-d / (n * 0.12f * motif + 1.0f)))) : ciel;\n    }\n    default:  // Fixe\n      return pal[0];\n  }\n}\n";
