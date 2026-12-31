// Code de la lumière : programme ESP32, aperçu des animations, schéma et liste de montage.
// Les animations viennent de animations.js, généré par outils/genere.mjs.
import { CPP, animation, prepare } from './animations.js';
export const CARTES = {
  c3: { nom: 'ESP32-C3 Super Mini', arduino: 'ESP32C3 Dev Module', cdc: true, led: 4, bouton: 3, broches: [0, 1, 3, 4, 5, 6, 7, 10] },
  esp32: { nom: 'ESP32 DevKit (30 ou 38 broches)', arduino: 'ESP32 Dev Module', cdc: false, led: 16, bouton: 27, broches: [13, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33] },
  s3: { nom: 'ESP32-S3 DevKit', arduino: 'ESP32S3 Dev Module', cdc: true, led: 4, bouton: 5, broches: [4, 5, 6, 7, 8, 15, 16, 17, 18] }
};
// [nom, couleurs au minimum (0 : couleurs propres), bouge, taille réglable]. L'ordre est celui des numéros du programme.
export const EFFETS = [['Fixe', 1, 0, 0], ['Dégradé', 2, 0, 0], ['Respiration', 1, 1, 0], ['Vague', 2, 1, 1], ['Arc-en-ciel', 0, 1, 1], ['Couleurs qui changent', 2, 1, 0], ['Chenillard', 1, 1, 1], ['Comète', 1, 1, 1], ['Scintillement', 1, 1, 0], ['Bougie', 1, 1, 0], ['Remplissage', 1, 1, 0], ['Aller-retour', 1, 1, 1], ['Étincelles', 1, 1, 0], ['Cœur qui bat', 1, 1, 0],
  ['Blocs fixes', 2, 0, 1], ['Blocs qui défilent', 1, 1, 1], ['Train de comètes', 1, 1, 1], ['Comètes croisées', 1, 1, 1], ['Météorite', 1, 1, 1], ['Feu', 1, 1, 0], ['Aurore boréale', 2, 1, 1], ['Océan', 2, 1, 1], ['Lave', 2, 1, 1], ['Orage', 1, 1, 1], ['Pluie', 1, 1, 0], ['Neige', 1, 1, 1], ['Ondes dans l\'eau', 1, 1, 1], ['Rideau', 1, 1, 0], ['Fondu alterné', 1, 1, 1], ['Enseigne de cinéma', 1, 1, 0], ['Gauche droite', 2, 1, 0], ['Billes', 1, 1, 1], ['Houle', 1, 1, 1], ['Confettis', 2, 1, 0], ['Guirlande', 2, 1, 0], ['Écriture', 1, 1, 0], ['Pastel', 0, 1, 1], ['Plasma', 2, 1, 1], ['Égaliseur', 1, 1, 0], ['Tourbillon', 2, 1, 1], ['Lucioles', 1, 1, 0], ['Étoiles filantes', 1, 1, 1]];
export const FAMILLES = { 'Calmes': [0, 1, 14, 2, 5, 28, 32, 36, 9], 'Vagues': [3, 4, 15, 39, 37, 21, 20, 22], 'Qui courent': [7, 16, 17, 18, 6, 11, 31, 10, 27, 35], 'Qui brillent': [8, 12, 34, 33, 40, 41, 29], 'Nature': [19, 23, 24, 25, 26, 21, 20, 22, 40, 41], 'Fête': [38, 30, 13, 33, 34, 29, 31, 6] };
export const PALETTES = [['Arc-en-ciel', '#ff0000,#ff8000,#ffe000,#00d040,#00a0ff,#5030ff,#d000ff'], ['Feu', '#ff1500,#ff5a00,#ffb020'], ['Coucher de soleil', '#ff3c00,#ff9a3d,#ff4f8a,#7a30d0'], ['Océan', '#0020a0,#0070ff,#00d0e0'], ['Aurore', '#00ff80,#00c8c0,#5a3cff,#c040ff'], ['Forêt', '#0a5a1e,#30c040,#b8e040'], ['Bonbon', '#ff4fa0,#ffb0d8,#80e0ff,#fff0a0'], ['Néon', '#ff00c8,#00f0ff,#a8ff00'], ['Cyberpunk', '#ff0090,#7000ff,#00d0ff'], ['Pastel', '#ffb3ba,#ffdfba,#ffffba,#baffc9,#bae1ff'], ['Lavande', '#7a40ff,#c090ff,#ffd0f8'], ['Glace', '#4080ff,#a0e8ff,#f4f8ff'], ['Or', '#ff8a10,#ffc040,#ffe8b0'], ['Tropical', '#ff5a36,#ffc21a,#00c896,#0088ff'], ['Noël', '#ff1010,#10c030,#ffe2a8'], ['Halloween', '#ff6000,#7a00d0,#50ff20'], ['Saint-Valentin', '#ff0030,#ff70a0,#ffffff'], ['Belgique', '#000000,#ffd000,#ff1010'], ['France', '#1030ff,#ffffff,#ff1010']];
const PAL = Object.fromEntries(PALETTES);
// [nom, animation, palette, vitesse, taille, fondu, symétrie, fond]
export const AMBIANCES = [['Feu de camp', 19, 'Feu', 50, 50, true, false], ['Aurore boréale', 20, 'Aurore', 45, 60, true, false], ['Fond marin', 21, 'Océan', 45, 60, true, false], ['Gamer', 3, 'Cyberpunk', 60, 50, true, false], ['Fête', 33, 'Néon', 65, 50, true, false], ['Lampe à lave', 22, 'Coucher de soleil', 40, 65, true, false], ['Ciel étoilé', 41, 'Glace', 45, 50, true, false, '#000414'], ['Sapin de Noël', 34, 'Noël', 45, 50, true, false], ['Halloween', 23, 'Halloween', 50, 50, true, false], ['Bonbon', 15, 'Bonbon', 40, 50, false, false], ['Amour', 13, 'Saint-Valentin', 45, 50, true, false], ['Cinéma', 29, 'Or', 50, 50, true, false], ['Comètes', 16, 'Tropical', 55, 50, true, false], ['Lucioles', 40, 'Forêt', 45, 50, true, false], ['Lever de rideau', 27, 'Coucher de soleil', 45, 50, true, false], ['Relaxation', 5, 'Lavande', 30, 50, true, false], ['Miroir', 3, 'Tropical', 50, 50, true, true], ['Veilleuse', 9, 'Or', 35, 50, true, false]].map(([nom, ledEff, p, ledVit, ledTaille, ledFondu, ledSym, ledFond = '#000000']) => ({ nom, ledPal: PAL[p], ledEff, ledVit, ledTaille, ledFondu, ledSym, ledFond }));
export const LED = { ledCarte: 'c3', ledPin: 4, ledBtn: -1, ledN: 0, ledRang: 0, ledOrdre: 'GRB', ledAlim: 'usb', ledMa: 500, ledLum: 60, ledVit: 50, ledTaille: 50, ledFondu: true, ledSym: false, ledFond: '#000000', ledPal: '', ledSuite: '', ledDuree: 20, ledEff: -1, ledInv: false, ledOff: 0, ledWifi: true, ledNom: '', ledCode: '', ledSrc: '' };
const borne = (v, a, b) => Math.min(b, Math.max(a, v)), ascii = t => String(t).normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/["\\]/g, '').trim();

// réglages complets, une fois les valeurs automatiques remplacées
export function config(s, metres, largeur, bandes = []) {
  const pose = bandes.reduce((a, b) => a + b.n, 0), etages = bandes.reduce((l, b) => l.some(y => Math.abs(y - b.y) < 7) ? l : [...l, b.y], []).length;
  const n = s.ledN || pose || borne(Math.round((metres || .7) * 60), 1, 600), rang = s.ledRang || etages || borne(Math.round((metres || .7) * 1000 / Math.max(60, (largeur || 200) - 20)), 1, 12);
  const suite = String(s.ledSuite || '').split(',').filter(Boolean).map(Number).filter(v => EFFETS[v]).slice(0, 20), enchaine = suite.length > 1;
  const auto = s.light === 'rgb' ? 4 : { breathe: 2, flow: 3, chase: 6, twinkle: 8 }[s.anim] ?? (s.light === 'grad' ? 1 : 0);
  const EFFET = enchaine ? suite[0] : s.ledEff < 0 ? auto : s.ledEff, mini = Math.max(...(enchaine ? suite : [EFFET]).map(v => EFFETS[v][1]));
  let PALETTE = s.ledPal ? s.ledPal.split(',').slice(0, 8) : s.light === 'rgb' ? PAL['Arc-en-ciel'].split(',') : s.light === 'grad' ? [s.glowc, s.glow2] : [s.glowc]; if (!s.ledPal && mini > 1 && PALETTE.length < 2) PALETTE = [s.glowc, s.glow2];
  return { carte: CARTES[s.ledCarte] ? s.ledCarte : 'c3', BROCHE_LED: s.ledPin, BROCHE_BOUTON: s.ledBtn, NOMBRE_LED: n, NOMBRE_RANGEES: Math.min(rang, n), ORDRE_COULEURS: 'NEO_' + s.ledOrdre, LUMINOSITE: s.ledLum, COURANT_MAX_MA: s.ledMa, EFFET, PALETTE, COULEURS_FONDUES: !!s.ledFondu, COULEUR_FOND: s.ledFond, SUITE: enchaine ? suite : [EFFET], DUREE_SUITE: enchaine ? s.ledDuree : 0, VITESSE: s.ledVit, TAILLE_MOTIF: s.ledTaille, SYMETRIE: !!s.ledSym, SENS_INVERSE: !!s.ledInv, ARRET_AUTO_HEURES: s.ledOff, WIFI_ACTIF: !!s.ledWifi, WIFI_NOM: ascii(s.ledNom || s.name || 'Enseigne').slice(0, 28) || 'Enseigne', WIFI_CODE: ascii(s.ledCode), titre: ascii(s.name) || 'Logo' };
}

// --- lecture et écriture des lignes de réglage dans le code ---
const hex = c => '0x' + String(c).replace('#', '').toUpperCase(), ecrit = (k, v) => k === 'PALETTE' ? `{ ${v.map(hex).join(', ')} }` : k === 'SUITE' ? `{ ${v.join(', ')} }` : k === 'COULEUR_FOND' ? hex(v) : typeof v === 'boolean' ? String(v) : /^WIFI_(NOM|CODE)$/.test(k) ? `"${v}"` : String(v);
export const CLES = ['BROCHE_LED', 'BROCHE_BOUTON', 'NOMBRE_LED', 'NOMBRE_RANGEES', 'ORDRE_COULEURS', 'EFFET', 'SUITE', 'DUREE_SUITE', 'PALETTE', 'COULEURS_FONDUES', 'COULEUR_FOND', 'VITESSE', 'TAILLE_MOTIF', 'SYMETRIE', 'LUMINOSITE', 'COURANT_MAX_MA', 'SENS_INVERSE', 'ARRET_AUTO_HEURES', 'WIFI_ACTIF', 'WIFI_NOM', 'WIFI_CODE'];
const ligne = k => new RegExp(`^([ \\t]*const[ \\t]+\\w+[ \\t]+${k}(?:\\[\\])?[ \\t]*=[ \\t]*)("[^"\\n]*"|[^;"\\n]*)(;)`, 'm');
export const applique = (code, c) => CLES.reduce((t, k) => t.replace(ligne(k), (_, a, v, z) => a + ecrit(k, c[k]) + z), code);
const LIT = {
  BROCHE_LED: v => /^\d+$/.test(v) && +v < 49 && { ledPin: +v }, BROCHE_BOUTON: v => /^-?\d+$/.test(v) && +v < 49 && { ledBtn: Math.max(-1, +v) },
  NOMBRE_LED: v => /^\d+$/.test(v) && +v > 0 && +v <= 1000 && { ledN: +v }, NOMBRE_RANGEES: v => /^\d+$/.test(v) && +v > 0 && +v <= 50 && { ledRang: +v },
  ORDRE_COULEURS: v => /^NEO_(GRB|RGB|BRG)$/.test(v) && { ledOrdre: v.slice(4) }, EFFET: v => /^\d+$/.test(v) && +v < EFFETS.length && { ledEff: +v },
  SUITE: v => { const l = v.replace(/[{}\s]/g, '').replace(/,$/, ''); return /^\{.*\}$/.test(v) && /^\d+(,\d+){0,19}$/.test(l) && l.split(',').every(x => +x < EFFETS.length) && { ledSuite: l } }, DUREE_SUITE: v => /^\d+$/.test(v) && +v <= 3600 && (+v ? { ledDuree: +v } : { ledSuite: '' }),
  PALETTE: v => { const l = v.replace(/[{}\s]/g, '').replace(/,$/, ''); return /^\{.*\}$/.test(v) && /^0x[\da-f]{6}(,0x[\da-f]{6}){0,7}$/i.test(l) && { ledPal: l.toLowerCase().replace(/0x/g, '#') } },
  COULEURS_FONDUES: v => /^(true|false)$/.test(v) && { ledFondu: v === 'true' }, SYMETRIE: v => /^(true|false)$/.test(v) && { ledSym: v === 'true' }, COULEUR_FOND: v => /^0x[\da-f]{6}$/i.test(v) && { ledFond: '#' + v.slice(2).toLowerCase() },
  TAILLE_MOTIF: v => /^\d+$/.test(v) && +v > 0 && +v <= 100 && { ledTaille: +v },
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
export const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const place = (c, x, n) => { if (c.SENS_INVERSE) x = n - 1 - x; return c.SYMETRIE ? Math.min(x, n - 1 - x) : x; };
// les couleurs des n colonnes ; avant et k : animation précédente et avancée du fondu entre deux animations
export function images(c, effet, n, t, avant = effet, k = 1) {
  prepare({ pal: c.PALETTE.map(rgb), fondu: c.COULEURS_FONDUES, motif: Math.pow(2, (c.TAILLE_MOTIF - 50) / 25), fond: rgb(c.COULEUR_FOND) }); const m = c.SYMETRIE ? Math.ceil(n / 2) : n;
  return Array.from({ length: n }, (_, i) => { const x = place(c, i, n), a = animation(effet, x, m, t); if (k >= 1 || avant === effet) return a; const b = animation(avant, x, m, t); return a.map((v, j) => b[j] + (v - b[j]) * k); });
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
const int      SUITE[]           = ${v('SUITE')};  // animations à enchaîner
const int      DUREE_SUITE       = ${v('DUREE_SUITE')};         // secondes pour chacune, 0 : pas d'enchaînement
const uint32_t PALETTE[]         = ${v('PALETTE')};  // 1 à 8 couleurs
const bool     COULEURS_FONDUES  = ${v('COULEURS_FONDUES')};      // false : couleurs nettes
const uint32_t COULEUR_FOND      = ${v('COULEUR_FOND')};  // entre les motifs, 0x000000 : éteint
const int      VITESSE           = ${v('VITESSE')};        // 1 à 100
const int      TAILLE_MOTIF      = ${v('TAILLE_MOTIF')};        // 1 à 100
const int      LUMINOSITE        = ${v('LUMINOSITE')};        // 1 à 100 %
const int      COURANT_MAX_MA    = ${v('COURANT_MAX_MA')};       // limite du ruban, garde 500 dans un boîtier en PLA

const bool     SYMETRIE          = ${v('SYMETRIE')};     // part du centre, comme un miroir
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
const int TAILLE_SUITE = sizeof(SUITE) / sizeof(SUITE[0]);
const int MAX_COULEURS = 8;
static_assert(sizeof(PALETTE) / sizeof(PALETTE[0]) <= MAX_COULEURS, "8 couleurs au maximum");
static_assert(!WIFI_ACTIF || sizeof(WIFI_CODE) > 8, "WIFI_CODE doit avoir au moins 8 caracteres");

Adafruit_NeoPixel ruban(NOMBRE_LED, BROCHE_LED, ORDRE_COULEURS + NEO_KHZ800);
Preferences memoire;
WebServer serveur(80);

// Ce que le bouton et le téléphone peuvent changer
bool allume = true;
bool enchaine = DUREE_SUITE > 0 && TAILLE_SUITE > 1;
bool fondu = COULEURS_FONDUES;
int effet = EFFET, vitesse = VITESSE, luminosite = LUMINOSITE, taille = TAILLE_MOTIF;
uint32_t couleurs[MAX_COULEURS];
int nb = 0;  // nombre de couleurs

uint8_t tampon[NOMBRE_LED][3];
float temps = 0;
unsigned long derniereImage = 0, derniereAction = 0, aSauver = 0, debutEffet = 0;
int effetAvant = EFFET, effetVu = EFFET, rangSuite = 0;

// ---------- Couleurs ----------
struct Teinte { float r, v, b; };
const float DEUX_PI = 6.2831853f;
const Teinte BLANC = { 255.0f, 255.0f, 255.0f };
Teinte pal[MAX_COULEURS], fond;
float motif = 1.0f;

float fraction(float x) { return x - floorf(x); }
Teinte depuis(uint32_t c) { return { (float)((c >> 16) & 255), (float)((c >> 8) & 255), (float)(c & 255) }; }
Teinte melange(Teinte a, Teinte b, float k) { return { a.r + (b.r - a.r) * k, a.v + (b.v - a.v) * k, a.b + (b.b - a.b) * k }; }
Teinte fois(Teinte a, float k) { return { a.r * k, a.v * k, a.b * k }; }

Teinte plus(Teinte a, Teinte b) { return { fminf(255.0f, a.r + b.r), fminf(255.0f, a.v + b.v), fminf(255.0f, a.b + b.b) }; }

float borne(float x) { return x < 0.0f ? 0.0f : x > 1.0f ? 1.0f : x; }
int plusPetit(int a, int b) { return a < b ? a : b; }
int reste(int a, int b) { return ((a % b) + b) % b; }
int quotient(int a, int b) { return (a - reste(a, b)) / b; }
int largeur(float x) { return x < 1.5f ? 1 : (int)floorf(x + 0.5f); }

float canal(float h) { return 255.0f * borne(fabsf(fmodf(h, 6.0f) - 3.0f) - 1.0f); }
Teinte arcEnCiel(float h) {
  h = fraction(h) * 6.0f;
  return { canal(h), canal(h + 4.0f), canal(h + 2.0f) };
}

float hasard(uint32_t a) {
  a = a * 374761393u + 668265263u;
  a = (a ^ (a >> 13)) * 1274126177u;
  a = a ^ (a >> 16);
  return (a & 0xFFFF) / 65536.0f;
}
float bruit(int graine, float x) {
  int i = (int)floorf(x);
  float f = x - i, k = f * f * (3.0f - 2.0f * f);
  float a = hasard(graine * 7919 + i), b = hasard(graine * 7919 + i + 1);
  return a + (b - a) * k;
}

// ---------- Animations ----------
${CPP}
// Le ruban fait des allers-retours : on retrouve la colonne de chaque LED
int colonne(int i) {
  int rangee = i / COLONNES, x = i % COLONNES;
  if (rangee % 2) x = COLONNES - 1 - x;
  if (SENS_INVERSE) x = COLONNES - 1 - x;
  return SYMETRIE ? plusPetit(x, COLONNES - 1 - x) : x;
}

// ---------- Ruban ----------
void dessine() {
  float force = allume ? luminosite / 100.0f : 0.0f, somme = 0;
  for (int i = 0; i < nb; i++) pal[i] = depuis(couleurs[i]);
  fond = depuis(COULEUR_FOND);
  motif = powf(2.0f, (taille - 50) / 25.0f);
  const int n = SYMETRIE ? (COLONNES + 1) / 2 : COLONNES;

  // Fondu de 0,8 seconde quand l'animation change
  if (effet != effetVu) {
    effetAvant = effetVu;
    effetVu = effet;
    debutEffet = millis();
  }
  float passage = (millis() - debutEffet) / 800.0f;
  for (int i = 0; i < NOMBRE_LED; i++) {
    Teinte c = animation(effet, colonne(i), n, temps);
    if (passage < 1.0f) c = melange(animation(effetAvant, colonne(i), n, temps), c, passage);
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
  memoire.putInt("taille", taille);
  memoire.putBool("fondu", fondu);
  memoire.putBool("suite", enchaine);
  memoire.putBytes("couleurs", couleurs, nb * sizeof(uint32_t));
}
void relit() {
  nb = sizeof(PALETTE) / sizeof(PALETTE[0]);
  for (int i = 0; i < nb; i++) couleurs[i] = PALETTE[i];
  if (memoire.getString("version", "") != VERSION) return;
  allume = memoire.getBool("allume", true);
  effet = constrain(memoire.getInt("effet", EFFET), 0, NOMBRE_EFFETS - 1);
  vitesse = constrain(memoire.getInt("vitesse", VITESSE), 1, 100);
  luminosite = constrain(memoire.getInt("lumiere", LUMINOSITE), 1, 100);
  taille = constrain(memoire.getInt("taille", TAILLE_MOTIF), 1, 100);
  fondu = memoire.getBool("fondu", COULEURS_FONDUES);
  enchaine = memoire.getBool("suite", enchaine) && TAILLE_SUITE > 1;
  size_t lu = memoire.getBytes("couleurs", couleurs, sizeof(couleurs)) / sizeof(uint32_t);
  if (lu > 0) nb = lu;
}
void change() {  // appelé après chaque choix, l'écriture attend 3 secondes de calme
  derniereAction = millis();
  aSauver = derniereAction + 3000;
  if (!aSauver) aSauver = 1;
}

// ---------- Suite d'animations ----------
void avance() {  // passe à l'animation suivante de la suite
  rangSuite = (rangSuite + 1) % TAILLE_SUITE;
  effet = SUITE[rangSuite];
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
    if (!allume) allume = true;
    else if (enchaine) avance();
    else effet = (effet + 1) % NOMBRE_EFFETS;
    change();
  }
  avant = appui;
}

// ---------- Page pour le téléphone ----------
const char PAGE[] PROGMEM = R"HTML(<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Enseigne</title>
<style>body{margin:0;padding:24px 20px;font:18px system-ui;background:#1d1512;color:#f7ebe2;display:grid;gap:20px;max-width:460px;margin:auto}h1{margin:0;font-size:26px}button,select,input{font:inherit;width:100%;box-sizing:border-box}button,select{min-height:54px;border:0;border-radius:12px;padding:0 14px;background:#33271f;color:inherit}button.on{background:#ffe2a8;color:#1d1512;font-weight:600}label{display:grid;gap:8px}input[type=range]{height:36px;accent-color:#ffe2a8}input[type=color]{height:54px;border:0;border-radius:12px;padding:4px;background:#33271f}.d{display:grid;grid-template-columns:1fr 1fr;gap:12px}#c{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}[hidden]{display:none!important}</style>
<h1 id="n"></h1><button id="on"></button><button id="s">Enchaîner les animations</button><label>Animation<select id="e"></select></label>
<div><p style="margin:0 0 8px">Couleurs</p><div id="c"></div></div><div class="d"><button id="p">Ajouter</button><button id="r">Retirer</button></div><button id="f">Couleurs fondues</button>
<label>Luminosité<input type="range" id="l" min="1" max="100"></label><label>Vitesse<input type="range" id="v" min="1" max="100"></label><label>Taille du motif<input type="range" id="m" min="1" max="100"></label>
<script>
const $=i=>document.getElementById(i),E=${JSON.stringify(EFFETS.map(e => e[0]))};let d={c:[]},w=0,q={};
E.forEach((n,i)=>$('e').add(new Option(n,i)));
const vue=x=>{d=x;$('n').textContent=d.n;for(const k of'elvm')$(k).value=d[k];$('on').textContent=d.on?'Éteindre':'Allumer';for(const k of['on','s','f'])$(k).className=d[k]?'on':'';$('s').hidden=!d.q;$('p').disabled=d.c.length>7;$('r').disabled=d.c.length<2;
if($('c').children.length!=d.c.length)$('c').replaceChildren(...d.c.map(()=>{const i=document.createElement('input');i.type='color';i.oninput=couleurs;return i}));[...$('c').children].forEach((i,k)=>{if(i!=document.activeElement)i.value=d.c[k]})};
const envoie=(k,x)=>{q[k]=x;clearTimeout(w);w=setTimeout(()=>{const p=new URLSearchParams(q);q={};fetch('/regle?'+p).then(r=>r.json()).then(vue)},120)};
const liste=l=>envoie('c',l.map(x=>x.slice(1)).join('-')),couleurs=()=>liste([...$('c').children].map(i=>i.value));
for(const k of'elvm')$(k).oninput=()=>envoie(k,$(k).value);for(const k of['on','s','f'])$(k).onclick=()=>envoie(k,d[k]?0:1);
$('p').onclick=()=>liste([...d.c,'#ffffff']);$('r').onclick=()=>liste(d.c.slice(0,-1));
fetch('/etat').then(r=>r.json()).then(vue)
</script></html>)HTML";

String texteCouleur(uint32_t c) {
  char t[8];
  snprintf(t, sizeof(t), "#%06lx", (unsigned long)(c & 0xFFFFFF));
  return t;
}
void envoieEtat() {
  String j = String("{\\"n\\":\\"") + WIFI_NOM + "\\",\\"on\\":" + (allume ? "1" : "0") + ",\\"e\\":" + effet + ",\\"l\\":" + luminosite + ",\\"v\\":" + vitesse
             + ",\\"m\\":" + taille + ",\\"f\\":" + (fondu ? "1" : "0") + ",\\"s\\":" + (enchaine ? "1" : "0") + ",\\"q\\":" + (TAILLE_SUITE > 1 ? "1" : "0") + ",\\"c\\":[";
  for (int i = 0; i < nb; i++) j += String(i ? "," : "") + "\\"" + texteCouleur(couleurs[i]) + "\\"";
  serveur.send(200, "application/json", j + "]}");
}
void lisCouleurs(const String& t) {  // « ff0000-00ff00 »
  int n = 0;
  for (unsigned int i = 0; i + 6 <= t.length() && n < MAX_COULEURS; i += 7) couleurs[n++] = strtoul(t.substring(i, i + 6).c_str(), nullptr, 16);
  if (n > 0) nb = n;
}
void regle() {
  if (serveur.hasArg("on")) allume = serveur.arg("on") == "1";
  if (serveur.hasArg("s")) enchaine = serveur.arg("s") == "1" && TAILLE_SUITE > 1;
  if (serveur.hasArg("e")) {
    effet = constrain((int)serveur.arg("e").toInt(), 0, NOMBRE_EFFETS - 1);
    enchaine = false;
  }
  if (serveur.hasArg("l")) luminosite = constrain((int)serveur.arg("l").toInt(), 1, 100);
  if (serveur.hasArg("v")) vitesse = constrain((int)serveur.arg("v").toInt(), 1, 100);
  if (serveur.hasArg("m")) taille = constrain((int)serveur.arg("m").toInt(), 1, 100);
  if (serveur.hasArg("f")) fondu = serveur.arg("f") == "1";
  if (serveur.hasArg("c")) lisCouleurs(serveur.arg("c"));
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
  static unsigned long debutSuite = 0;
  static int effetSuite = -1;
  if (effet != effetSuite) {  // le compte repart à chaque changement
    effetSuite = effet;
    debutSuite = t;
  }
  if (enchaine && allume && DUREE_SUITE > 0 && t - debutSuite >= DUREE_SUITE * 1000UL) {
    debutSuite = t;
    avance();
  }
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
