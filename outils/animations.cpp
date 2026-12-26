// Couleur numéro k de la palette, en boucle
Teinte tirage(int k) {
  return pal[reste(k, nb)];
}
// Avec une seule couleur, alterne avec le fond
Teinte suivante(int k) {
  if (nb > 1) return tirage(k);
  return reste(k, 2) == 0 ? pal[0] : fond;
}
// Couleur au hasard, toujours la même pour un même numéro
Teinte loterie(int k) {
  return tirage((int)(hasard(k) * nb));
}
// Toute la palette, d'un bout à l'autre (p de 0 à 1)
Teinte bout(float p) {
  float q = borne(p) * (fondu ? nb - 1.0f : nb * 0.9999f);
  int i = (int)floorf(q);
  return fondu ? melange(tirage(i), pal[plusPetit(i + 1, nb - 1)], q - i) : tirage(i);
}
// Toute la palette, en boucle sans raccord visible
Teinte palette(float p) {
  float q = fraction(p) * nb;
  int i = (int)floorf(q);
  return fondu ? melange(tirage(i), tirage(i + 1), q - i) : tirage(i);
}

// x : colonne de la LED, n : nombre de colonnes, t : temps en secondes
Teinte animation(int numero, int x, int n, float t) {
  float u = n > 1 ? x / (n - 1.0f) : 0.0f;
  switch (numero) {
    case 1:  // Dégradé
      return bout(u);
    case 2: {  // Respiration
      float p = t * 0.25f;
      return fois(tirage((int)floorf(p)), 0.12f + 0.88f * powf(0.5f - 0.5f * cosf(p * DEUX_PI), 1.5f));
    }
    case 3:  // Vague
      return palette(u / motif - t * 0.2f);
    case 4:  // Arc-en-ciel
      return arcEnCiel(u / motif - t * 0.12f);
    case 5:  // Couleurs qui changent
      return palette(t * 0.06f);
    case 6: {  // Chenillard
      int l = largeur(2.0f * motif), c = l * 2 + 1, p = x - (int)floorf(t * 6.0f);
      return reste(p, c) < l ? tirage(quotient(p, c)) : fond;
    }
    case 7: {  // Comète
      float p = t * 0.3f;
      int k = (int)floorf(p);
      float d = (p - k) * (n * 1.4f + 6.0f) - x;
      return d >= 0.0f ? melange(fond, tirage(k), expf(-d / (n * 0.1f * motif + 1.0f))) : fond;
    }
    case 8: {  // Scintillement
      float k = 0.5f + 0.5f * sinf(t * (1.0f + 2.0f * hasard(x)) + DEUX_PI * hasard(x + 500));
      return melange(fond, loterie(x + 77), 0.2f + 0.8f * k * k * k);
    }
    case 9: {  // Bougie
      float k = bruit(quotient(x, 3), t * 5.0f);
      return fois(bout(1.0f - k), 0.5f + 0.5f * k);
    }
    case 10: {  // Remplissage
      float p = t * 0.25f;
      int k = (int)floorf(p);
      return u < p - k ? suivante(k + 1) : suivante(k);
    }
    case 11: {  // Aller-retour
      float p = t * 0.4f;
      int k = (int)floorf(p);
      float q = (reste(k, 2) == 0 ? p - k : 1.0f - (p - k)) * (n - 1);
      return melange(fond, tirage(k), borne(1.0f - fabsf(x - q) / (2.5f * motif)));
    }
    case 12: {  // Étincelles
      float p = t * 2.5f + hasard(x + 900);
      int c = (int)floorf(p);
      float k = hasard(x * 131 + c) > 0.85f ? 1.0f - (p - c) : 0.0f;
      return melange(fois(tirage(0), 0.4f), nb > 1 ? tirage(1 + reste(c, nb - 1)) : BLANC, k);
    }
    case 13: {  // Cœur qui bat
      float p = t * 0.9f;
      int k = (int)floorf(p);
      float c = p - k - 0.12f, d = p - k - 0.34f;
      return fois(tirage(k), 0.2f + 0.8f * borne(expf(-c * c * 260.0f) + 0.75f * expf(-d * d * 260.0f)));
    }
    case 14:  // Blocs fixes
      return tirage(quotient(x, largeur(n * motif / nb)));
    case 15: {  // Blocs qui défilent
      float l = largeur(n * motif / nb), p = x / l - t * 0.35f;
      int k = (int)floorf(p);
      return melange(suivante(k), suivante(k + 1), borne((p - k - 1.0f) * l + 1.0f));
    }
    case 16: {  // Train de comètes
      float e = fmaxf(6.0f, n * 0.4f * motif), p = (t * 0.3f * n - x) / e;
      int k = (int)floorf(p);
      return melange(fond, tirage(k), expf(-(p - k) * 4.0f));
    }
    case 17: {  // Comètes croisées
      float p = t * 0.3f;
      int k = (int)floorf(p);
      float h = (p - k) * (n * 1.4f + 6.0f), q = n * 0.1f * motif + 1.0f, d = h - x, e = h - (n - 1 - x);
      Teinte a = fois(tirage(2 * k), d >= 0.0f ? expf(-d / q) : 0.0f);
      return plus(plus(fond, a), fois(tirage(2 * k + 1), e >= 0.0f ? expf(-e / q) : 0.0f));
    }
    case 18: {  // Météorite
      float p = t * 0.35f;
      int k = (int)floorf(p);
      float d = (p - k) * (n * 1.5f + 6.0f) - x, m = 0.25f + 0.75f * hasard(x * 17 + (int)floorf(t * 8.0f));
      return d >= 0.0f ? melange(fond, tirage(k), expf(-d / (n * 0.14f * motif + 1.0f)) * (d < 1.5f ? 1.0f : m)) : fond;
    }
    case 19: {  // Feu
      float k = 0.6f * bruit(x, t * 6.0f) + 0.4f * bruit(quotient(x, 4) + 300, t * 3.0f);
      return fois(bout(k), 0.2f + 0.8f * k);
    }
    case 20: {  // Aurore boréale
      float a = bruit(11, x / (6.0f * motif) + t * 0.3f), b = bruit(23, x / (9.0f * motif) - t * 0.2f);
      return fois(palette(a * 0.8f + t * 0.03f), 0.12f + 0.88f * b);
    }
    case 21: {  // Océan
      float k = 0.5f + 0.25f * sinf(x / (3.0f * motif) + t * 1.1f) + 0.25f * sinf(x / (5.0f * motif) - t * 0.7f);
      return melange(bout(k), BLANC, 0.6f * borne((k - 0.85f) / 0.15f));
    }
    case 22: {  // Lave
      float k = 0.6f * bruit(41, x / (5.0f * motif) + t * 0.15f) + 0.4f * bruit(42, x / (2.5f * motif) - t * 0.2f);
      return fois(bout(k * 1.4f - 0.2f), 0.4f + 0.6f * k);
    }
    case 23: {  // Orage
      float p = t * 0.35f;
      int k = (int)floorf(p);
      float eclair = hasard(k + 60) > 0.4f && fabsf(u - hasard(k + 90)) < 0.35f ? expf(-(p - k) * 9.0f) : 0.0f;
      return melange(fois(bout(bruit(51, x / (5.0f * motif) + t * 0.2f)), 0.3f), BLANC, eclair);
    }
    case 24: {  // Pluie
      float p = t * (0.4f + 0.5f * hasard(x + 200)) + 9.0f * hasard(x + 260);
      int c = (int)floorf(p);
      return melange(fond, loterie(x * 53 + c), hasard(x * 97 + c) > 0.5f ? expf(-(p - c) * 4.0f) : 0.0f);
    }
    case 25: {  // Neige
      float k = 0.5f + 0.5f * sinf(t * (0.4f + 0.8f * hasard(x + 31)) + DEUX_PI * hasard(x + 700));
      return melange(fois(palette(u / motif), 0.3f), BLANC, 0.9f * k * k * k * k);
    }
    case 26: {  // Ondes dans l'eau
      float p = t * 0.45f;
      int k = (int)floorf(p);
      float f = p - k, d = fabsf(fabsf(x - hasard(k + 130) * n) - f * n * 1.1f);
      return melange(fond, tirage(k), borne(1.0f - d / (2.5f * motif)) * (1.0f - f));
    }
    case 27: {  // Rideau
      float p = t * 0.35f;
      int k = (int)floorf(p);
      return fabsf(u - 0.5f) * 2.0f < p - k ? suivante(k + 1) : suivante(k);
    }
    case 28: {  // Fondu alterné
      float p = t * 0.5f;
      int k = (int)floorf(p), g = quotient(x, largeur(2.0f * motif)) + k;
      float f = p - k;
      return melange(suivante(g), suivante(g + 1), f * f * (3.0f - 2.0f * f));
    }
    case 29:  // Enseigne de cinéma
      return fois(tirage(x), reste(x - (int)floorf(t * 4.0f), 3) == 0 ? 1.0f : 0.12f);
    case 30: {  // Alternance gauche droite
      float p = t * 0.9f;
      int k = (int)floorf(p), cote = u < 0.5f ? 0 : 1;
      return reste(k + cote, 2) == 0 ? melange(fond, tirage(cote + 2 * quotient(k, 2)), sinf((p - k) * DEUX_PI / 2.0f)) : fond;
    }
    case 31: {  // Billes
      Teinte c = fond;
      for (int i = 0; i < nb; i++) {
        float q = (0.5f + 0.5f * sinf(t * (0.9f + 0.23f * i) + i * 2.1f)) * (n - 1);
        c = plus(c, fois(tirage(i), borne(1.0f - fabsf(x - q) / (2.5f * motif))));
      }
      return c;
    }
    case 32:  // Houle
      return fois(bout(u), 0.12f + 0.88f * (0.5f + 0.5f * sinf(u * DEUX_PI * 1.5f / motif - t * 2.2f)));
    case 33: {  // Confettis
      float p = t * 1.5f + hasard(x + 40);
      int c = (int)floorf(p);
      return melange(fond, loterie(x * 71 + c), 1.0f - 0.8f * (p - c));
    }
    case 34:  // Guirlande
      return fois(tirage(x), 0.25f + 0.75f * (0.5f + 0.5f * sinf(t * 2.0f + reste(x, 3) * 2.1f)));
    case 35: {  // Écriture
      float p = t * 0.25f;
      int k = (int)floorf(p);
      float f = p - k;
      if (f < 0.45f) return u <= f / 0.45f ? tirage(k) : fond;
      return f > 0.7f && u <= (f - 0.7f) / 0.3f ? fond : tirage(k);
    }
    case 36:  // Pastel
      return melange(arcEnCiel(u * 0.6f / motif - t * 0.07f), BLANC, 0.45f);
    case 37:  // Plasma
      return palette(0.25f * sinf(x / (4.0f * motif) + t) + 0.25f * sinf(x / (2.6f * motif) - t * 1.3f) + 0.3f * sinf(t * 0.5f));
    case 38: {  // Égaliseur
      float h = (0.15f + 0.85f * bruit(7, t * 3.0f)) * n;
      return melange(fond, bout(u), borne(h - x));
    }
    case 39:  // Tourbillon
      return palette(u * 1.5f / motif + 1.5f * sinf(t * 0.5f));
    case 40: {  // Lucioles
      float p = t * 0.3f + 5.0f * hasard(x + 610);
      int c = (int)floorf(p);
      float k = hasard(x * 211 + c) > 0.7f ? sinf((p - c) * DEUX_PI / 2.0f) : 0.0f;
      return melange(fond, loterie(x * 19 + c), k * k);
    }
    case 41: {  // Étoiles filantes
      float k = 0.5f + 0.5f * sinf(t * (0.6f + hasard(x)) + DEUX_PI * hasard(x + 50)), p = t * 0.22f;
      int c = (int)floorf(p);
      float d = (p - c) * 3.0f * (n + 8.0f) - x;
      Teinte ciel = plus(fond, fois(loterie(x + 5), 0.25f * k * k));
      return d >= 0.0f ? plus(ciel, fois(tirage(c), expf(-d / (n * 0.12f * motif + 1.0f)))) : ciel;
    }
    default:  // Fixe
      return pal[0];
  }
}
