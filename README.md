# 1G-Link TV

Écrans TV 1G-Link en HTML, CSS et JavaScript simples : aucun framework, aucune étape de build, aucune dépendance npm.

## Écrans

- `/meteo` : météo de Bezons avec Open-Meteo, rafraîchie toutes les 10 minutes.
- `/social` : layout finalisé pour un futur flux LinkedIn / 1G-Life.
- `/digi-news` : actualités françaises issues du flux officiel Service-Public, rafraîchies toutes les 15 minutes.
- `/transport` : prochains passages du T2 à Pont de Bezons et perturbations actives de la ligne.

La racine `/` redirige vers `/meteo`.

## Structure

```
public/            Site statique (servi tel quel)
  meteo.html       Un fichier HTML par écran
  social.html
  digi-news.html
  transport.html
  css/base.css     Tokens, reset, layout TV et composants communs
  css/<écran>.css  Styles propres à chaque écran
  js/common.js     Utilitaires partagés (format des heures, échappement HTML, rafraîchissement)
  js/fit.js        Adaptation de chaque écran à la taille de sa zone d'affichage
  js/<écran>.js    Récupération des données et rendu de chaque écran
api/transport.js   Fonction serveur (Vercel) qui interroge Île-de-France Mobilités
server.js          Serveur local qui sert public/ et exécute api/transport.js
vercel.json        Déploiement Vercel : site statique + URL sans .html
```

## Lancer en local

Il faut Node.js 20.12 ou plus récent. Il n'y a rien à installer :

```bash
npm start
```

Les écrans sont ensuite sur http://localhost:4200/meteo, `/social`, `/digi-news` et `/transport`.
Variables facultatives : `PORT` (4200 par défaut) et `HOST` (`localhost` par défaut ; `0.0.0.0` pour y accéder depuis une TV du réseau local).

Sans serveur, on peut aussi ouvrir directement `public/meteo.html`, `social.html` ou `digi-news.html` dans un navigateur. L'écran transport a besoin du serveur pour `/api/transport`, sauf en mode démo (`transport.html?demo`).

Ajouter `?demo` à l'URL de `/meteo`, `/transport` ou `/digi-news` affiche des données fictives, sans réseau : pratique pour tester la mise en page.

## Transport T2

La page `/transport` utilise les API PRIM d'Île-de-France Mobilités par l'intermédiaire de la fonction serveur `api/transport.js`. La clé reste côté serveur et n'est jamais envoyée au navigateur.

- **En local** : créer un fichier `.env` à la racine (ignoré par git) contenant `IDFM_API_KEY=votre-clé`, puis relancer `npm start`.
- **Sur Vercel** : ajouter la variable d'environnement `IDFM_API_KEY` (Production, Preview et Development), puis redéployer.

Les horaires et l'état de la ligne sont rafraîchis toutes les 5 minutes afin de rester sous le quota gratuit de PRIM. Ajouter `?demo` à l'URL affiche des données fictives.

## Déploiement Vercel

`vercel.json` indique à Vercel qu'il n'y a pas de framework ni de build : le dossier `public/` est servi tel quel, `api/transport.js` devient une fonction serveur, et `cleanUrls` garde les adresses `/meteo`, `/social`, etc.

## GitHub Pages

Le workflow `.github/workflows/pages.yml` publie le dossier `public/` sur https://abdelmoumenzaid.github.io/TV/ à chaque push sur `main`. Écrans disponibles : `/TV/meteo`, `/TV/digi-news`, `/TV/social` et `/TV/transport?demo`.

GitHub Pages ne sert que des fichiers statiques : la fonction `api/transport.js` n'y tourne pas, donc l'écran transport n'y affiche que les données de démonstration. Pour les vrais horaires du T2, il faut déployer sur Vercel.

## Toutes les tailles d'écran

Chaque écran s'adapte à n'importe quelle zone d'affichage : TV 4K ou Full HD, paysage ou portrait, bandeau très large et très bas, petite vignette, iframe ou zone d'un logiciel d'affichage dynamique. La page ne défile jamais.

- Toutes les tailles des feuilles CSS sont en `rem`.
- `js/fit.js` essaie les mises en page prévues pour l'écran et calcule pour chacune la plus grande taille de `1rem` sans débordement. Il garde celle qui donne le plus grand texte et l'applique avec l'attribut `data-layout` de `<html>`. Il recommence à chaque redimensionnement.
- Les mises en page sont classées de la plus complète à la plus simple, par niveaux (complète → compacte → mini). Un niveau plus simple, qui masque du texte secondaire, n'est utilisé que si le texte deviendrait plus petit que 12 px.
- La liste des mises en page et leur taille approximative en `rem` sont en tête de chaque `js/<écran>.js`. Les styles correspondants sont dans `css/<écran>.css`, sous des sélecteurs `[data-layout='…']`.

| Écran | Mises en page |
| --- | --- |
| Météo | landscape, portrait, square, panorama, banner, strip · compact, compact-tall, compact-strip · mini, mini-wide, mini-tall |
| Transport | landscape, portrait, panorama, banner, strip · compact, compact-tall, compact-strip · mini, mini-tall |
| Social | landscape, portrait, panorama, banner · compact, compact-tall, strip · mini, mini-wide |
| Digi-news | row, row-compact, row-mini (défilement horizontal) · column, column-compact (défilement vertical) |

Pour ajouter un bloc à un écran, il faut éviter deux choses dans les grilles, sinon le débordement passe inaperçu :
- `overflow: hidden` (ou `min-height: 0`) sur un bloc de grille ;
- un bloc à cheval sur plusieurs rangées ou colonnes dont l'une est en `fr`.

Utiliser plutôt des pistes `auto`, qui sont étirées par défaut.

## Logo

Le logo est chargé depuis l'URL publique du site 1G-Link :

`https://1glink.com/assets/imgs/webp/logo-1glink.webp`

Pour la prod, mieux vaut télécharger l'asset officiel dans `public/assets/brand/` et remplacer le `src` de l'image dans `public/social.html` par ce chemin local.

## CSS

`public/css/base.css` est organisé en sections :

- **Tokens** : couleurs, spacing, rayons, typo et safe-zone TV, sous forme de variables CSS (`--color-*`, `--space-*`, `--radius-*`). On retouche le thème global à cet endroit.
- **Reset** : reset minimal.
- **Base** : styles du document.
- **Layout TV** : structure TV, header, grille.
- **Composants** : panel, badge, métriques, titres.

Chaque écran charge `base.css` puis sa propre feuille, qui peut surcharger les styles communs.

## API météo

Open-Meteo ne nécessite pas de clé API pour cet usage. Les coordonnées utilisées sont celles de Bezons et le fuseau est `Europe/Paris`.

## Actualités Digi-news

La page consomme le flux RSS officiel de Service-Public via l'API JSON de `rss2json.com`. Aucune clé n'est nécessaire. La source reste indiquée dans l'interface, conformément aux conditions de rediffusion du portail Service-Public.

La page n'a pas de fond : seules les cartes défilent, par-dessus le fond de la zone qui l'affiche (iframe, logiciel d'affichage dynamique, OBS). Ouverte seule dans un onglet, elle apparaît sur fond blanc, car c'est le navigateur qui peint ce blanc. Zone plus large que haute : bandeau horizontal, dont la hauteur fixe la taille des cartes. Zone plus haute que large : colonne à défilement vertical.

## Direction artistique

Le projet n'essaie pas de recopier le site corporate. Il reprend le contraste blanc/noir, le cyan et le violet du logo dans un langage plus adapté à un écran mural : grandes masses, très gros chiffres, peu de texte, safe-zones importantes et aucune dépendance UI externe.
