# 1G-Link TV starter

Starter source-only pour un projet Angular standalone récent (Angular 17+ et très confortable en Angular 20/21).

## Routes

- `/meteo` : page météo de Bezons fonctionnelle avec Open-Meteo, refresh toutes les 10 minutes.
- `/social` : layout finalisé pour un futur flux LinkedIn / 1G-Life.
- `/digi-news` : actualités françaises issues du flux officiel Service-Public, actualisées toutes les 15 minutes.
- `/transport` : prochains passages du T2 à Pont de Bezons et perturbations actives de la ligne.

## Installation dans un projet Angular existant

Copier `src/app`, `src/styles` et `src/styles.scss` dans le projet. Si votre projet possède déjà `app.config.ts`, fusionner les providers `provideHttpClient(withFetch())` et `provideRouter(routes)`.

Le logo est actuellement chargé depuis l'URL publique du site 1G-Link pour que le starter fonctionne immédiatement :

`https://1glink.com/assets/imgs/webp/logo-1glink.webp`

Pour la prod, mieux vaut télécharger l'asset officiel dans `src/assets/brand/` et remplacer les trois `src` d'image par un chemin local.

## SCSS

- `_tokens.scss` : couleurs, spacing, rayons, typo, safe-zone TV.
- `_mixins.scss` : mixins Sass réutilisables.
- `_reset.scss` : reset minimal.
- `_base.scss` : styles document.
- `_layout.scss` : structure TV, header, grille.
- `_components.scss` : panel, badge, métriques, titres.

Les composants utilisent surtout des CSS custom properties générées par les tokens. Cela évite de devoir `@use` les variables Sass dans chaque composant et permet de retoucher le thème global en un seul endroit.

## API météo

Open-Meteo ne nécessite pas de clé API pour cet usage. Les coordonnées utilisées sont celles de Bezons et le fuseau est `Europe/Paris`.

## Actualités Digi-news

La page consomme le flux RSS officiel de Service-Public via l'API JSON de `rss2json.com`. Aucune clé n'est nécessaire. La source reste indiquée dans l'interface, conformément aux conditions de rediffusion du portail Service-Public.

## Transport T2

La page `/transport` utilise les API PRIM d'Île-de-France Mobilités par l'intermédiaire de la fonction serveur `api/transport.js`. Ajoutez la variable d'environnement `IDFM_API_KEY` dans Vercel (Production, Preview et Development), puis redéployez le projet. La clé reste côté serveur et n'est jamais incluse dans l'application Angular.

Les horaires et l'état de la ligne sont rafraîchis toutes les 5 minutes afin de rester sous le quota gratuit de PRIM.

## Direction artistique

Le starter n'essaie pas de recopier le site corporate. Il reprend le contraste blanc/noir, le cyan et le violet du logo dans un langage plus adapté à un écran mural : grandes masses, très gros chiffres, peu de texte, safe-zones importantes et aucune dépendance UI externe.
