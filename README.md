# Atelier prénoms lumineux

Application web pour créer un prénom ou un logo lumineux à imprimer en 3D : aperçu 3D, prix de vente, découpe selon le plateau, export Bambu Studio (.3mf) et STEP, et programme ESP32 pour les LED.

**Ouvrir l'application :** https://sicarorcz.github.io/atelier-prenoms-lumineux/

## Fichiers

- `index.html`, `style.css`, `app.js` : interface en sept étapes
- `prix.js` : tarifs de départ et calcul du prix
- `catalogue.js` : polices, styles, formes, symboles, couleurs et modèles
- `geo.js` : géométrie, découpe et export STEP
- `led.js` : programme ESP32 des LED, palettes, schéma et montage
- `outils/animations.cpp` : les animations ; `node outils/genere.mjs` écrit `animations.js` pour l'aperçu et le programme
- `bambu.js`, `bambu-a2l.json` : projet .3mf pour Bambu Studio, avec les profils A2L exportés par Bambu Studio 2.9.2
- `worker.js`, `moteur.js` : calcul en arrière-plan
- `vue3d.js` : aperçu 3D
- `trace.js` : conversion d'une image de logo en contours
- `vignettes.js` : dessins des boutons, générés à partir de `geo.js`
- `fonts/`, `vendor/`, `licences/` : polices, bibliothèques et leurs licences

## Essayer sur ton PC

```
python -m http.server 8000
```

puis ouvre http://localhost:8000. Un double-clic sur `index.html` ne suffit pas.

Les créations, les tarifs et les logos restent dans le navigateur. Rien n'est envoyé sur un serveur.
