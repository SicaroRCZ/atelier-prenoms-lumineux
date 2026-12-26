# Atelier prénoms lumineux

Application web pour créer un prénom ou un logo lumineux à imprimer en 3D : aperçu 3D, prix, découpe selon le plateau et export STEP.

## Utiliser

C'est un site statique, sans installation ni compilation. Pour l'essayer sur ton PC :

```
python -m http.server 8000
```

puis ouvre http://localhost:8000. Ouvrir `index.html` par un double-clic ne suffit pas, car le navigateur bloque alors le chargement des polices.

## Fichiers

- `index.html` : interface, réglages et aperçu 3D
- `geo.js` : géométrie, découpe et export STEP
- `trace.js` : conversion d'une image de logo en contours
- `fonts/` : polices proposées
- `vendor/` : three.js, opentype.js et Clipper
- `licences/` : licences des polices et des bibliothèques

Les réglages, les tarifs et le logo importé restent dans le navigateur. Rien n'est envoyé sur un serveur.
