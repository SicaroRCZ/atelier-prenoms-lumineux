# Atelier prénoms lumineux

Application web pour créer un prénom, un logo ou un panneau QR code lumineux à imprimer en 3D : aperçu 3D, prix de vente, découpe selon le plateau, export Bambu Studio (.3mf) et STEP, et programme ESP32 pour les LED.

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
- `qr.html`, `qr.js` : section QR code (test de lecture, exports) ; `lecture-qr.js` : reprise à l'identique du QR code et du logo importés ; `geo-qr.js` : volumes du panneau, avec les outils de `geo.js`
- `trace.js` : conversion d'une image de logo en contours
- `vignettes.js` : dessins des boutons, générés à partir de `geo.js`
- `fonts/`, `vendor/`, `licences/` : polices, bibliothèques et leurs licences

## Essayer sur ton PC

```
python -m http.server 8000
```

puis ouvre http://localhost:8000. Un double-clic sur `index.html` ne suffit pas.

Les créations, les tarifs et les logos restent dans le navigateur. Rien n'est envoyé sur un serveur.

## Boutique pour les clients

- `boutique.html` : page des clients (création, prix, compte, commande). `commandes.html` : espace vendeur. `conditions.html` : conditions et mentions légales.
- `mon-compte.html` et `mon-compte.js` : page du client (commandes, adresses, informations).
- `tarif.js` : barème et contrôle des commandes, copié dans `supabase/functions/_shared/tarif.js`. `courriel.js` (récapitulatif) y est copié aussi. **Après chaque changement, recopie-les et redéploie les fonctions.**
- `boutique-config.js` : vide = démonstration. Rempli avec l'adresse et la clé publique Supabase = vraie boutique.

### Mise en service

1. **Hébergement** : GitHub Pages interdit les boutiques. Publier ce dépôt sur un hébergeur qui les accepte (Cloudflare, Netlify).
2. **Supabase** : appliquer `supabase/migrations`, déployer les fonctions `commander`, `paiement`, `compte` et `expedition` (sans vérification JWT, elles contrôlent elles-mêmes), mettre l'adresse du site dans les URL autorisées de l'authentification, et brancher un serveur d'e-mails (SMTP de Brevo). Activer la confirmation d'e-mail et mettre `supabase/templates/confirmation.html` comme modèle « Confirm signup » : il contient le code.
3. **Stripe** : créer un webhook vers `/functions/v1/paiement` avec `checkout.session.completed`, `checkout.session.async_payment_succeeded` et `charge.refunded`.
4. **Secrets des fonctions** : `SITE_URL` (adresse du site, sans `/` final), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `BREVO_API_KEY` et `MAIL_FROM` (adresse d'envoi validée chez Brevo). Ils ne vont jamais dans ce dépôt.
5. **Compte vendeur** : créer un compte dans la boutique, puis `insert into public.admins select id from auth.users where email = '...';`
6. Remplir « Ma boutique » dans l'espace vendeur, tester en mode test Stripe, puis ouvrir.

`ventes.js` calcule le bénéfice de chaque commande payée, d'après les tarifs de l'étape Prix (gardés dans le navigateur). Il sert à l'onglet Ventes de l'atelier et à `commandes.html`.

Design : police Mona Sans (`fonts/ui/mona.woff2`), bleu nuit `#13203f` et lumière `#ffe2a8`. Dans la boutique, l'interrupteur de l'aperçu change `data-theme` : `dark` allumée, `light` éteinte. Le sol de l'aperçu 3D suit la variable `--sol`.

## Couvercle vissé et porteur

- `vis: 'support'` : support sans vis pour l'ESP32, sur la face intérieure du couvercle. `carteL` × `carteW` × `carteE` : taille de la carte. `carteH` : air sous la carte, 5 mm par défaut (9 avec des broches soudées). Maintien sans colle : deux griffes fixes côté antenne, deux clips souples de 0,9 mm côté USB, et une butée derrière chaque clip. Le trou du câble est toujours en bas au centre ; la carte se place au plus près, prise vers lui.
- `ruban` : 0 auto, 1 ou 2 bandeaux LED. Un seul : au milieu du logo. Deux : même longueur, alignés, de part et d'autre du milieu. Chacun est d'un seul tenant et sa longueur tombe sur un trait de découpe (60 LED/m).
- `fixe` : plots de vis 3 × 12 mm dans le corps. Prénoms et logos ont le même montage.
