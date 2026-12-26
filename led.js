// Code de la lumière : programme ESP32, aperçu des animations, schéma et liste de montage.
// Les animations existent deux fois, en C++ dans gabarit() et en JS dans couleur() : garder les deux identiques.
export const CARTES = {
  c3: { nom: 'ESP32-C3 Super Mini', arduino: 'ESP32C3 Dev Module', cdc: true, led: 4, bouton: 3, broches: [0, 1, 3, 4, 5, 6, 7, 10] },
  esp32: { nom: 'ESP32 DevKit (30 ou 38 broches)', arduino: 'ESP32 Dev Module', cdc: false, led: 16, bouton: 27, broches: [13, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33] },
  s3: { nom: 'ESP32-S3 DevKit', arduino: 'ESP32S3 Dev Module', cdc: true, led: 4, bouton: 5, broches: [4, 5, 6, 7, 8, 15, 16, 17, 18] }
};
// [nom, couleurs utilisées, bouge]
export const EFFETS = [['Fixe', 1, 0], ['Dégradé', 2, 0], ['Respiration', 1, 1], ['Vague', 2, 1], ['Arc-en-ciel', 0, 1], ['Couleurs qui changent', 0, 1], ['Chenillard', 2, 1], ['Comète', 2, 1], ['Scintillement', 1, 1], ['Bougie', 2, 1], ['Remplissage', 2, 1], ['Aller-retour', 2, 1], ['Étincelles', 1, 1], ['Cœur qui bat', 1, 1]];
export const LED = { ledCarte: 'c3', ledPin: 4, ledBtn: 3, ledN: 0, ledRang: 0, ledOrdre: 'GRB', ledAlim: 'usb', ledMa: 500, ledLum: 60, ledVit: 50, ledEff: -1, ledInv: false, ledOff: 0, ledWifi: true, ledNom: '', ledCode: '', ledSrc: '' };
const borne = (v, a, b) => Math.min(b, Math.max(a, v)), ascii = t => String(t).normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/["\\]/g, '').trim();

// réglages complets, une fois les valeurs automatiques remplacées
export function config(s, metres, largeur) {
  const n = s.ledN || borne(Math.round((metres || .7) * 60), 1, 600), rang = s.ledRang || borne(Math.round((metres || .7) * 1000 / Math.max(60, (largeur || 200) - 20)), 1, 12);
  const auto = s.light === 'rgb' ? 4 : { breathe: 2, flow: 3, chase: 6, twinkle: 8 }[s.anim] ?? (s.light === 'grad' ? 1 : 0);
  return { carte: CARTES[s.ledCarte] ? s.ledCarte : 'c3', BROCHE_LED: s.ledPin, BROCHE_BOUTON: s.ledBtn, NOMBRE_LED: n, NOMBRE_RANGEES: Math.min(rang, n), ORDRE_COULEURS: 'NEO_' + s.ledOrdre, LUMINOSITE: s.ledLum, COURANT_MAX_MA: s.ledMa, EFFET: s.ledEff < 0 ? auto : s.ledEff, VITESSE: s.ledVit, COULEUR_1: s.glowc, COULEUR_2: s.glow2, SENS_INVERSE: !!s.ledInv, ARRET_AUTO_HEURES: s.ledOff, WIFI_ACTIF: !!s.ledWifi, WIFI_NOM: ascii(s.ledNom || s.name || 'Enseigne').slice(0, 28) || 'Enseigne', WIFI_CODE: ascii(s.ledCode), titre: ascii(s.name) || 'Logo' };
}

// --- lecture et écriture des lignes de réglage dans le code ---
const hex = c => '0x' + String(c).replace('#', '').toUpperCase(), ecrit = (k, v) => /^COULEUR/.test(k) ? hex(v) : typeof v === 'boolean' ? String(v) : /^WIFI_(NOM|CODE)$/.test(k) ? `"${v}"` : String(v);
export const CLES = ['BROCHE_LED', 'BROCHE_BOUTON', 'NOMBRE_LED', 'NOMBRE_RANGEES', 'ORDRE_COULEURS', 'EFFET', 'COULEUR_1', 'COULEUR_2', 'VITESSE', 'LUMINOSITE', 'COURANT_MAX_MA', 'SENS_INVERSE', 'ARRET_AUTO_HEURES', 'WIFI_ACTIF', 'WIFI_NOM', 'WIFI_CODE'];
const ligne = k => new RegExp(`^([ \\t]*const[ \\t]+\\w+[ \\t]+${k}(?:\\[\\])?[ \\t]*=[ \\t]*)("[^"\\n]*"|[^;"\\n]*)(;)`, 'm');
export const applique = (code, c) => CLES.reduce((t, k) => t.replace(ligne(k), (_, a, v, z) => a + ecrit(k, c[k]) + z), code);
const LIT = {
  BROCHE_LED: v => /^\d+$/.test(v) && +v < 49 && { ledPin: +v }, BROCHE_BOUTON: v => /^-?\d+$/.test(v) && +v < 49 && { ledBtn: Math.max(-1, +v) },
  NOMBRE_LED: v => /^\d+$/.test(v) && +v > 0 && +v <= 1000 && { ledN: +v }, NOMBRE_RANGEES: v => /^\d+$/.test(v) && +v > 0 && +v <= 50 && { ledRang: +v },
  ORDRE_COULEURS: v => /^NEO_(GRB|RGB|BRG)$/.test(v) && { ledOrdre: v.slice(4) }, EFFET: v => /^\d+$/.test(v) && +v < EFFETS.length && { ledEff: +v },
  COULEUR_1: v => /^0x[\da-f]{6}$/i.test(v) && { glowc: '#' + v.slice(2).toLowerCase() }, COULEUR_2: v => /^0x[\da-f]{6}$/i.test(v) && { glow2: '#' + v.slice(2).toLowerCase() },
  VITESSE: v => /^\d+$/.test(v) && +v > 0 && +v <= 100 && { ledVit: +v }, LUMINOSITE: v => /^\d+$/.test(v) && +v > 0 && +v <= 100 && { ledLum: +v },
  COURANT_MAX_MA: v => /^\d+$/.test(v) && +v >= 100 && +v <= 1500 && { ledMa: +v }, SENS_INVERSE: v => /^(true|false)$/.test(v) && { ledInv: v === 'true' },
  ARRET_AUTO_HEURES: v => /^\d+$/.test(v) && +v <= 24 && { ledOff: +v }, WIFI_ACTIF: v => /^(true|false)$/.test(v) && { ledWifi: v === 'true' },
  WIFI_NOM: v => /^"[^"]{1,28}"$/.test(v) && { ledNom: v.slice(1, -1) }, WIFI_CODE: v => /^"[\x20-\x7e]{8,63}"$/.test(v) && { ledCode: v.slice(1, -1) }
};
// rend ce qui a changé par rapport à c, et les lignes illisibles
export function lis(code, c) {
  const set = {}, bad = [];
  for (const k of CLES) { const m = code.match(ligne(k)), v = m?.[2].trim(); if (v === undefined) { bad.push(k); continue; } if (v.toUpperCase() === ecrit(k, c[k]).toUpperCase()) continue; const r = LIT[k](v); r ? Object.assign(set, r) : bad.push(k); }
  return { set, bad };
}
// contrôle rapide : accolades et parenthèses hors textes et commentaires
export function verifie(code) {
  const t = code.replace(/R"HTML\([\s\S]*?\)HTML"/g, m => m.replace(/[^\n]/g, ' ')).replace(/\/\*[\s\S]*?\*\/|\/\/.*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, m => m.replace(/[^\n]/g, ' ')), p = []; let l = 1;
  for (const x of t) { if (x === '\n') l++; else if ('({['.includes(x)) p.push([x, l]); else if (')}]'.includes(x)) { const o = p.pop(); if (!o || '({['.indexOf(o[0]) !== ')}]'.indexOf(x)) return `Vérifie la ligne ${l} : « ${x} » est en trop ou mal placé.`; } }
  return p.length ? `Il manque la fermeture de « ${p[p.length - 1][0]} » ouvert à la ligne ${p[p.length - 1][1]}.` : '';
}

// --- animations, version aperçu ---
const DPI = 6.2831853, fr = x => x - Math.floor(x), mel = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), fois = (a, k) => a.map(v => v * k);
const teinte = h => { h = fr(h) * 6; const f = x => 255 * borne(Math.abs(((h + x) % 6) - 3) - 1, 0, 1); return [f(0), f(4), f(2)]; };
export const hasard = a => { a = (Math.imul(a >>> 0, 374761393) + 668265263) >>> 0; a = Math.imul(a ^ (a >>> 13), 1274126177) >>> 0; a = (a ^ (a >>> 16)) >>> 0; return (a & 0xffff) / 65535; };
const bruit = (g, x) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f), a = hasard(g * 7919 + i), b = hasard(g * 7919 + i + 1); return a + (b - a) * k; };
export const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export function couleur(effet, x, n, t, a, b) {
  const u = n > 1 ? x / (n - 1) : 0;
  switch (effet) {
    case 1: return mel(a, b, u);
    case 2: return fois(a, .15 + .85 * Math.pow(.5 - .5 * Math.cos(t * 1.6), 1.5));
    case 3: return mel(a, b, .5 + .5 * Math.sin(u * DPI * 1.5 - t * 1.5));
    case 4: return teinte(u - t * .12);
    case 5: return teinte(t * .06);
    case 6: { const k = (x + 100000 - Math.floor(t * 6)) % 5; return k < 2 ? a : fois(b, .15); }
    case 7: { const d = fr(t * .3) * (n * 1.4 + 6) - x; return d >= 0 ? mel(fois(b, .06), a, Math.exp(-d / (n * .1 + 1))) : fois(b, .06); }
    case 8: return fois(a, .25 + .75 * Math.pow(.5 + .5 * Math.sin(t * (1 + 2 * hasard(x)) + DPI * hasard(x + 500)), 3));
    case 9: { const k = bruit(Math.floor(x / 3), t * 5); return fois(mel(b, a, .4 + .6 * k), .5 + .5 * k); }
    case 10: { const p = fr(t * .125) * 2; return p < 1 ? (u < p ? a : b) : (u < p - 1 ? b : a); }
    case 11: { const p = fr(t * .2) * 2, q = (p < 1 ? p : 2 - p) * (n - 1), k = Math.max(0, 1 - Math.abs(x - q) / 3); return mel(fois(b, .1), a, k); }
    case 12: { const p = t * 2.5 + hasard(x + 900), c = Math.floor(p), k = hasard(x * 131 + c) > .85 ? 1 - (p - c) : 0; return mel(fois(a, .4), [255, 255, 255], k); }
    case 13: { const p = fr(t * .9), g = m => Math.exp(-(p - m) * (p - m) * 260), k = Math.min(1, g(.12) + .75 * g(.34)); return fois(a, .25 + .75 * k); }
    default: return a;
  }
}
export const allure = v => Math.pow(2, (v - 50) / 20);

// --- le programme ---
export function gabarit(c) {
  const k = CARTES[c.carte], v = x => ecrit(x, c[x]);
  return `// Enseigne lumineuse : ${c.titre}
// Carte : ${k.nom}. Dans l'IDE Arduino, choisis « ${k.arduino} »${k.cdc ? '\n// et mets Outils > USB CDC On Boot sur Enabled' : ''}.
// Bibliothèque à installer : Adafruit NeoPixel

#include <Adafruit_NeoPixel.h>
#include <Preferences.h>
#include <WebServer.h>
#include <WiFi.h>

// ==================== RÉGLAGES ====================
const int      BROCHE_LED        = ${v('BROCHE_LED')};         // fil de données du ruban
const int      BROCHE_BOUTON     = ${v('BROCHE_BOUTON')};         // -1 : pas de bouton
const int      NOMBRE_LED        = ${v('NOMBRE_LED')};        // compte-les sur ton ruban
const int      NOMBRE_RANGEES    = ${v('NOMBRE_RANGEES')};         // ruban posé en zigzag : nombre de lignes
const int      ORDRE_COULEURS    = ${v('ORDRE_COULEURS')};   // NEO_RGB si le rouge et le vert sont inversés

const int      EFFET             = ${v('EFFET')};         // voir la liste plus bas
const uint32_t COULEUR_1         = ${v('COULEUR_1')};
const uint32_t COULEUR_2         = ${v('COULEUR_2')};
const int      VITESSE           = ${v('VITESSE')};        // 1 à 100
const int      LUMINOSITE        = ${v('LUMINOSITE')};        // 1 à 100 %
const int      COURANT_MAX_MA    = ${v('COURANT_MAX_MA')};       // limite du ruban, garde 500 dans un boîtier en PLA

const bool     SENS_INVERSE      = ${v('SENS_INVERSE')};
const int      ARRET_AUTO_HEURES = ${v('ARRET_AUTO_HEURES')};         // 0 : reste allumé

const bool     WIFI_ACTIF        = ${v('WIFI_ACTIF')};
const char     WIFI_NOM[]        = ${v('WIFI_NOM')};
const char     WIFI_CODE[]       = ${v('WIFI_CODE')};   // 8 caractères au minimum

// Effets :
${EFFETS.map((e, i) => `//  ${String(i).padStart(2)} ${e[0]}`).join('\n')}
// ==================================================

const int NOMBRE_EFFETS = ${EFFETS.length};
const int COLONNES = (NOMBRE_LED + NOMBRE_RANGEES - 1) / NOMBRE_RANGEES;
static_assert(NOMBRE_LED > 0 && NOMBRE_RANGEES > 0, "Il faut au moins une LED et une rangee");
static_assert(!WIFI_ACTIF || sizeof(WIFI_CODE) > 8, "WIFI_CODE doit avoir au moins 8 caracteres");

Adafruit_NeoPixel ruban(NOMBRE_LED, BROCHE_LED, ORDRE_COULEURS + NEO_KHZ800);
Preferences memoire;
WebServer serveur(80);

// Ce que le bouton et le téléphone peuvent changer
bool allume = true;
int effet = EFFET, vitesse = VITESSE, luminosite = LUMINOSITE;
uint32_t couleur1 = COULEUR_1, couleur2 = COULEUR_2;

uint8_t tampon[NOMBRE_LED][3];
float temps = 0;
unsigned long derniereImage = 0, derniereAction = 0, aSauver = 0;

// ---------- Couleurs ----------
struct Teinte { float r, v, b; };
const float DEUX_PI = 6.2831853f;

float fraction(float x) { return x - floorf(x); }
Teinte depuis(uint32_t c) { return { (float)((c >> 16) & 255), (float)((c >> 8) & 255), (float)(c & 255) }; }
Teinte melange(Teinte a, Teinte b, float k) { return { a.r + (b.r - a.r) * k, a.v + (b.v - a.v) * k, a.b + (b.b - a.b) * k }; }
Teinte fois(Teinte a, float k) { return { a.r * k, a.v * k, a.b * k }; }

float canal(float h) {
  float k = fabsf(fmodf(h, 6.0f) - 3.0f) - 1.0f;
  return 255.0f * constrain(k, 0.0f, 1.0f);
}
Teinte arcEnCiel(float h) {
  h = fraction(h) * 6.0f;
  return { canal(h), canal(h + 4.0f), canal(h + 2.0f) };
}

float hasard(uint32_t a) {
  a = a * 374761393u + 668265263u;
  a = (a ^ (a >> 13)) * 1274126177u;
  a = a ^ (a >> 16);
  return (a & 0xFFFF) / 65535.0f;
}
float bruit(int graine, float x) {
  int i = (int)floorf(x);
  float f = x - i, k = f * f * (3.0f - 2.0f * f);
  float a = hasard(graine * 7919 + i), b = hasard(graine * 7919 + i + 1);
  return a + (b - a) * k;
}

// ---------- Animations ----------
// x : colonne de la LED, n : nombre de colonnes, t : temps en secondes
Teinte animation(int numero, int x, int n, float t, Teinte a, Teinte b) {
  float u = n > 1 ? (float)x / (n - 1) : 0.0f;
  switch (numero) {
    case 1:  // Dégradé
      return melange(a, b, u);
    case 2:  // Respiration
      return fois(a, 0.15f + 0.85f * powf(0.5f - 0.5f * cosf(t * 1.6f), 1.5f));
    case 3:  // Vague
      return melange(a, b, 0.5f + 0.5f * sinf(u * DEUX_PI * 1.5f - t * 1.5f));
    case 4:  // Arc-en-ciel
      return arcEnCiel(u - t * 0.12f);
    case 5:  // Couleurs qui changent
      return arcEnCiel(t * 0.06f);
    case 6: {  // Chenillard
      int k = (x + 100000 - (int)floorf(t * 6.0f)) % 5;
      return k < 2 ? a : fois(b, 0.15f);
    }
    case 7: {  // Comète
      float d = fraction(t * 0.3f) * (n * 1.4f + 6.0f) - x;
      Teinte fond = fois(b, 0.06f);
      return d >= 0 ? melange(fond, a, expf(-d / (n * 0.1f + 1.0f))) : fond;
    }
    case 8:  // Scintillement
      return fois(a, 0.25f + 0.75f * powf(0.5f + 0.5f * sinf(t * (1.0f + 2.0f * hasard(x)) + DEUX_PI * hasard(x + 500)), 3.0f));
    case 9: {  // Bougie
      float k = bruit(x / 3, t * 5.0f);
      return fois(melange(b, a, 0.4f + 0.6f * k), 0.5f + 0.5f * k);
    }
    case 10: {  // Remplissage
      float p = fraction(t * 0.125f) * 2.0f;
      if (p < 1.0f) return u < p ? a : b;
      return u < p - 1.0f ? b : a;
    }
    case 11: {  // Aller-retour
      float p = fraction(t * 0.2f) * 2.0f, q = (p < 1.0f ? p : 2.0f - p) * (n - 1);
      return melange(fois(b, 0.1f), a, fmaxf(0.0f, 1.0f - fabsf(x - q) / 3.0f));
    }
    case 12: {  // Étincelles
      float p = t * 2.5f + hasard(x + 900);
      int coup = (int)floorf(p);
      float k = hasard(x * 131 + coup) > 0.85f ? 1.0f - (p - coup) : 0.0f;
      return melange(fois(a, 0.4f), { 255.0f, 255.0f, 255.0f }, k);
    }
    case 13: {  // Cœur qui bat
      float p = fraction(t * 0.9f), c = p - 0.12f, d = p - 0.34f;
      float k = fminf(1.0f, expf(-c * c * 260.0f) + 0.75f * expf(-d * d * 260.0f));
      return fois(a, 0.25f + 0.75f * k);
    }
    default:  // Fixe
      return a;
  }
}

// Le ruban fait des allers-retours : on retrouve la colonne de chaque LED
int colonne(int i) {
  int rangee = i / COLONNES, x = i % COLONNES;
  if (rangee % 2) x = COLONNES - 1 - x;
  return SENS_INVERSE ? COLONNES - 1 - x : x;
}

// ---------- Ruban ----------
void dessine() {
  float force = allume ? luminosite / 100.0f : 0.0f, somme = 0;
  Teinte a = depuis(couleur1), b = depuis(couleur2);
  for (int i = 0; i < NOMBRE_LED; i++) {
    Teinte c = animation(effet, colonne(i), COLONNES, temps, a, b);
    tampon[i][0] = Adafruit_NeoPixel::gamma8((uint8_t)constrain(c.r, 0.0f, 255.0f)) * force;
    tampon[i][1] = Adafruit_NeoPixel::gamma8((uint8_t)constrain(c.v, 0.0f, 255.0f)) * force;
    tampon[i][2] = Adafruit_NeoPixel::gamma8((uint8_t)constrain(c.b, 0.0f, 255.0f)) * force;
    somme += tampon[i][0] + tampon[i][1] + tampon[i][2];
  }
  // Environ 20 mA par couleur à fond, plus 1 mA par LED : on baisse tout si la limite est dépassée
  float courant = somme * 20.0f / 255.0f, permis = fmaxf(0.0f, (float)(COURANT_MAX_MA - NOMBRE_LED));
  float frein = courant > permis ? permis / courant : 1.0f;
  for (int i = 0; i < NOMBRE_LED; i++)
    ruban.setPixelColor(i, tampon[i][0] * frein, tampon[i][1] * frein, tampon[i][2] * frein);
  ruban.show();
}

// ---------- Mémoire ----------
// Les choix sont gardés sans courant. Un nouveau téléversement repart des réglages du haut.
const char VERSION[] = __DATE__ " " __TIME__;

void sauve() {
  memoire.putString("version", VERSION);
  memoire.putBool("allume", allume);
  memoire.putInt("effet", effet);
  memoire.putInt("vitesse", vitesse);
  memoire.putInt("lumiere", luminosite);
  memoire.putUInt("c1", couleur1);
  memoire.putUInt("c2", couleur2);
}
void relit() {
  if (memoire.getString("version", "") != VERSION) return;
  allume = memoire.getBool("allume", true);
  effet = constrain(memoire.getInt("effet", EFFET), 0, NOMBRE_EFFETS - 1);
  vitesse = constrain(memoire.getInt("vitesse", VITESSE), 1, 100);
  luminosite = constrain(memoire.getInt("lumiere", LUMINOSITE), 1, 100);
  couleur1 = memoire.getUInt("c1", COULEUR_1);
  couleur2 = memoire.getUInt("c2", COULEUR_2);
}
void change() {  // appelé après chaque choix, l'écriture attend 3 secondes de calme
  derniereAction = millis();
  aSauver = derniereAction + 3000;
  if (!aSauver) aSauver = 1;
}

// ---------- Bouton : appui court = effet suivant, appui long = marche / arrêt ----------
void lisBouton() {
  static bool avant = false, fait = false;
  static unsigned long depuisQuand = 0;
  if (BROCHE_BOUTON < 0) return;
  bool appui = digitalRead(BROCHE_BOUTON) == LOW;
  unsigned long duree = millis() - depuisQuand;
  if (appui && !avant) {
    depuisQuand = millis();
    fait = false;
  } else if (appui && !fait && duree > 800) {
    allume = !allume;
    fait = true;
    change();
  } else if (!appui && avant && !fait && duree > 30) {
    if (allume) effet = (effet + 1) % NOMBRE_EFFETS;
    else allume = true;
    change();
  }
  avant = appui;
}

// ---------- Page pour le téléphone ----------
const char PAGE[] PROGMEM = R"HTML(<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Enseigne</title>
<style>body{margin:0;padding:24px 20px;font:18px system-ui;background:#1d1512;color:#f7ebe2;display:grid;gap:20px;max-width:460px;margin:auto}h1{margin:0;font-size:26px}button,select,input{font:inherit;width:100%;box-sizing:border-box}button,select{min-height:54px;border:0;border-radius:12px;padding:0 14px;background:#33271f;color:inherit}button.on{background:#ffe2a8;color:#1d1512;font-weight:600}label{display:grid;gap:8px}input[type=range]{height:36px;accent-color:#ffe2a8}input[type=color]{height:54px;border:0;border-radius:12px;padding:4px;background:#33271f}.d{display:grid;grid-template-columns:1fr 1fr;gap:12px}</style>
<h1 id="n"></h1><button id="on"></button><label>Animation<select id="e"></select></label>
<label>Luminosité<input type="range" id="l" min="1" max="100"></label><label>Vitesse<input type="range" id="v" min="1" max="100"></label>
<div class="d"><label>Couleur 1<input type="color" id="a"></label><label>Couleur 2<input type="color" id="b"></label></div>
<script>
const $=i=>document.getElementById(i),E=${JSON.stringify(EFFETS.map(e => e[0]))};let on=1,w=0,q={};
E.forEach((n,i)=>$('e').add(new Option(n,i)));
const vue=d=>{on=d.on;$('n').textContent=d.n;for(const k of'elvab')$(k).value=d[k];$('on').textContent=on?'Éteindre':'Allumer';$('on').className=on?'on':''};
const envoie=(k,x)=>{q[k]=x;clearTimeout(w);w=setTimeout(()=>{const p=new URLSearchParams(q);q={};fetch('/regle?'+p).then(r=>r.json()).then(vue)},120)};
for(const k of'elvab')$(k).oninput=()=>envoie(k,$(k).value);$('on').onclick=()=>envoie('on',on?0:1);
fetch('/etat').then(r=>r.json()).then(vue)
</script></html>)HTML";

String texteCouleur(uint32_t c) {
  char t[8];
  snprintf(t, sizeof(t), "#%06lx", (unsigned long)(c & 0xFFFFFF));
  return t;
}
void envoieEtat() {
  String j = String("{\\"n\\":\\"") + WIFI_NOM + "\\",\\"on\\":" + (allume ? "1" : "0") + ",\\"e\\":" + effet + ",\\"l\\":" + luminosite + ",\\"v\\":" + vitesse
             + ",\\"a\\":\\"" + texteCouleur(couleur1) + "\\",\\"b\\":\\"" + texteCouleur(couleur2) + "\\"}";
  serveur.send(200, "application/json", j);
}
uint32_t lisCouleur(const char* nom, uint32_t sinon) {
  String t = serveur.arg(nom);
  return t.length() == 7 && t[0] == '#' ? strtoul(t.c_str() + 1, nullptr, 16) : sinon;
}
void regle() {
  if (serveur.hasArg("on")) allume = serveur.arg("on") == "1";
  if (serveur.hasArg("e")) effet = constrain((int)serveur.arg("e").toInt(), 0, NOMBRE_EFFETS - 1);
  if (serveur.hasArg("l")) luminosite = constrain((int)serveur.arg("l").toInt(), 1, 100);
  if (serveur.hasArg("v")) vitesse = constrain((int)serveur.arg("v").toInt(), 1, 100);
  couleur1 = lisCouleur("a", couleur1);
  couleur2 = lisCouleur("b", couleur2);
  change();
  envoieEtat();
}
void lanceWifi() {
  WiFi.mode(WIFI_AP);
  WiFi.softAP(WIFI_NOM, WIFI_CODE);
  WiFi.setTxPower(WIFI_POWER_8_5dBm);  // assez pour une pièce, et plus stable sur les petites cartes
  serveur.on("/", []() { serveur.send_P(200, "text/html; charset=utf-8", PAGE); });
  serveur.on("/etat", envoieEtat);
  serveur.on("/regle", regle);
  serveur.onNotFound([]() { serveur.sendHeader("Location", "http://192.168.4.1/"); serveur.send(302, "text/plain", ""); });
  serveur.begin();
}

// ---------- Démarrage et boucle ----------
void setup() {
  Serial.begin(115200);
  ruban.begin();
  ruban.clear();
  ruban.show();
  if (BROCHE_BOUTON >= 0) pinMode(BROCHE_BOUTON, INPUT_PULLUP);
  memoire.begin("enseigne", false);
  relit();
  if (WIFI_ACTIF) lanceWifi();
  delay(300);
  Serial.println("Enseigne prete");
  if (WIFI_ACTIF) Serial.printf("Wi-Fi : %s, page : http://192.168.4.1\\n", WIFI_NOM);
  derniereImage = derniereAction = millis();
}

void loop() {
  if (WIFI_ACTIF) serveur.handleClient();
  lisBouton();

  unsigned long t = millis();
  if (ARRET_AUTO_HEURES > 0 && allume && t - derniereAction > ARRET_AUTO_HEURES * 3600000UL) allume = false;
  if (aSauver && (long)(t - aSauver) > 0) {
    aSauver = 0;
    sauve();
  }
  if (t - derniereImage >= 20) {  // 50 images par seconde
    temps = fmodf(temps + (t - derniereImage) / 1000.0f * powf(2.0f, (vitesse - 50) / 20.0f), 3600.0f);
    derniereImage = t;
    dessine();
  }
  delay(1);
}
`;
}

// --- schéma de câblage ---
export function schema(c, alim) {
  const usb = alim === 'usb', btn = c.BROCHE_BOUTON >= 0, R = '#d6382d', N = 'currentColor', G = '#1e9e57', B = '#2f7de0';
  const f = (d, col) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linejoin="round"/>`, pt = (x, y, col) => `<circle cx="${x}" cy="${y}" r="5" fill="${col}"/>`;
  const tx = (x, y, t, a = 'start', s = 13, w = 400) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${s}" font-weight="${w}" fill="currentColor">${t}</text>`;
  const bloc = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="var(--soft)" stroke="currentColor" stroke-width="1.6"/>`, d = usb ? 0 : 96, y0 = 24 + d;
  const y5 = y0 + 40, yg = y0 + 78, yd = y0 + 140, yb = y0 + 196, H = y0 + 262;
  let o = '';
  if (!usb) o += bloc(8, 10, 116, 82) + tx(66, 34, 'Alimentation', 'middle', 14, 600) + tx(66, 52, '5 V', 'middle', 14, 600) + tx(66, 78, `${c.COURANT_MAX_MA > 1000 ? 3 : 2} A minimum`, 'middle', 12)
    + f(`M124 34H146M196 34H214V${y5}`, R) + `<rect x="146" y="24" width="50" height="20" rx="5" fill="var(--bg)" stroke="${R}" stroke-width="2.5"/>` + tx(171, 16, 'Fusible 2 A', 'middle', 12) + f(`M124 68H176V${yg}`, N) + tx(130, 28, '+', 'start', 14, 700) + tx(130, 62, '−', 'start', 14, 700) + pt(214, y5, R) + pt(176, yg, N);
  o += f(`M124 ${y5}H292`, R) + f(`M124 ${yg}H292`, N) + f(`M124 ${yd}H196M252 ${yd}H292`, G);
  o += `<rect x="196" y="${yd - 9}" width="56" height="18" rx="4" fill="var(--bg)" stroke="${G}" stroke-width="2.5"/>` + tx(224, yd + 28, '330 Ω', 'middle', 12);
  // condensateur entre + et −
  o += pt(258, y5, R) + pt(258, yg, N) + f(`M258 ${y5}V${y5 + 15}M248 ${y5 + 15}H268`, R) + f(`M248 ${y5 + 23}H268M258 ${y5 + 23}V${yg}`, N) + tx(258, y5 - 12, '1000 µF', 'middle', 12);
  o += bloc(8, y0, 116, 230) + tx(16, y0 + 22, 'ESP32', 'start', 15, 700) + tx(116, y5 + 5, '5V', 'end', 14, 600) + tx(116, yg + 5, 'GND', 'end', 14, 600) + tx(116, yd + 5, `GPIO ${c.BROCHE_LED}`, 'end', 14, 600);
  if (usb) o += tx(16, y0 + 172, 'USB : chargeur', 'start', 12) + tx(16, y0 + 187, '5 V, 2 A', 'start', 12);
  if (btn) o += tx(116, yb + 14, `GPIO ${c.BROCHE_BOUTON}`, 'end', 14, 600) + f(`M124 ${yb + 9}H156M196 ${yb + 9}H230`, B) + `<circle cx="160" cy="${yb + 9}" r="4" fill="${B}"/><circle cx="192" cy="${yb + 9}" r="4" fill="${B}"/><path d="M160 ${yb + 1}L192 ${yb - 7}" stroke="${B}" stroke-width="3.5"/>` + tx(176, yb + 32, 'Bouton', 'middle', 12) + tx(236, yb + 14, 'vers GND', 'start', 12);
  o += bloc(292, y0, 60, 172) + tx(322, y0 + 18, 'Ruban', 'middle', 13, 700) + tx(300, y5 + 5, '+5V', 'start', 13, 600) + tx(300, yg + 5, 'GND', 'start', 13, 600) + tx(300, yd + 5, 'DIN', 'start', 13, 600) + `<path d="M322 ${yd + 12}v12m-5-5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/>`;
  return `<svg viewBox="0 0 360 ${H - 8}" role="img" aria-label="Schéma : 5V et GND de l'ESP32 vers le ruban, GPIO ${c.BROCHE_LED} vers DIN à travers une résistance de 330 ohms, condensateur de 1000 microfarads entre 5V et GND${btn ? `, bouton entre GPIO ${c.BROCHE_BOUTON} et GND` : ''}${usb ? '' : ', alimentation 5 V avec un fusible de 2 ampères'}">${o}</svg>`;
}
export const materiel = (c, alim) => [`1 ${CARTES[c.carte].nom.replace(/ \(.*/, '')}`, `Ruban WS2812B 5 V, ${c.NOMBRE_LED} LED`, '1 résistance de 330 Ω', '1 condensateur de 1000 µF, 6,3 V ou plus', ...(c.BROCHE_BOUTON >= 0 ? ['1 bouton poussoir'] : []), ...(alim === 'usb' ? ['1 chargeur USB 5 V, 2 A, et son câble'] : [`1 alimentation 5 V, ${c.COURANT_MAX_MA > 1000 ? 3 : 2} A minimum`, '1 fusible de 2 A et son support']), 'Fil souple de 0,5 mm² pour le 5V et le GND'];
