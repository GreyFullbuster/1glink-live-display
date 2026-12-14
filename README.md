# 1G-Link TV

Écrans TV 1G-Link en HTML, CSS et JavaScript simples : aucun framework, aucune étape de build, aucune dépendance npm.

## Écrans

- `/meteo` : météo de Bezons avec Open-Meteo, rafraîchie toutes les 10 minutes.
- `/social` : layout finalisé pour un futur flux LinkedIn / 1G-Life.
- `/digi-news` : actualités françaises issues du flux officiel Service-Public, rafraîchies toutes les 15 minutes.
- `/transport` : prochains passages du T2 à Pont de Bezons et perturbations actives de la ligne.
- `/ecran` : écran tout-en-un pour la TV d'accueil (vidéos, météo, T2, actus), voir [Écran tout-en-un](#écran-tout-en-un).

La racine `/` redirige vers `/meteo`.

## Structure

```
public/            Site statique (servi tel quel)
  meteo.html       Un fichier HTML par écran
  social.html
  digi-news.html
  transport.html
  ecran.html       Écran tout-en-un
  css/base.css     Tokens, reset, layout TV et composants communs
  css/<écran>.css  Styles propres à chaque écran
  css/weather-icon.css  Icônes météo (partagées)
  js/common.js     Utilitaires partagés (format des heures, échappement HTML, rafraîchissement)
  js/fit.js        Adaptation de chaque écran à la taille de sa zone d'affichage
  js/services/     Données partagées : météo, transport, actualités
  js/shared/       Icônes météo partagées
  js/<écran>.js    Rendu de chaque écran
  js/ecran/        Écran tout-en-un : un module par zone
  assets/          Logo, police Inter (licence OFL), vidéos et configuration de /ecran
api/transport.js   Fonction serveur (Vercel) qui interroge Île-de-France Mobilités
server.js          Serveur local qui sert public/ et exécute api/transport.js
vercel.json        Déploiement Vercel : site statique + URL sans .html
```

## Lancer en local

Il faut Node.js 20.12 ou plus récent. Il n'y a rien à installer :

```bash
npm start
```

Les écrans sont ensuite sur http://localhost:4200/meteo, `/social`, `/digi-news`, `/transport` et `/ecran`.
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

## Écran tout-en-un

`/ecran` réunit sur une seule page, pour la TV d'accueil, ce qui était réparti en 5 zones dans Xibo :

```
┌──────────────────────────────────┬──────────────────┐
│ En-tête : logo · accueil · heure │                  │
├──────────────────────────────────┤   Météo Bezons   │
│                                  │                  │
│          Vidéos (16:9)           ├──────────────────┤
│                                  │  T2 Pont de      │
│                                  │  Bezons          │
├──────────────────────────────────┴──────────────────┤
│ ACTUS : titres Service-Public qui défilent          │
└─────────────────────────────────────────────────────┘
```

### Dans Xibo

1. Mise en page de 1920×1080 avec une seule région plein écran.
2. Widget **Page web**, URL de l'écran (voir ci-dessous), durée longue (la page tourne en continu).
3. Mode d'ouverture « natif » de préférence (meilleures performances sur le lecteur).

URL à mettre dans Xibo :

- **Vercel** (recommandé, vrais horaires du T2) : `https://<votre-projet>.vercel.app/ecran`
- **GitHub Pages** : https://abdelmoumenzaid.github.io/TV/ecran. Sans fonction serveur, la carte T2 y affiche « Horaires momentanément indisponibles ».

Paramètres d'URL :

| Paramètre | Effet |
| --- | --- |
| `?video=off` | Zone vidéo transparente (fond percé à son emplacement) : Xibo peut jouer les vidéos dans une région placée en dessous. |
| `?demo` | Données fictives pour la météo, le T2 et les actus (test sans réseau). |

Les deux se combinent : `/ecran?video=off&demo`.

### Configuration : `public/assets/ecran.config.json`

| Clé | Rôle | Par défaut |
| --- | --- | --- |
| `accueil` | Message au centre de l'en-tête (vide = masqué). Une quarantaine de caractères au plus. | « Bienvenue chez 1G-Link » |
| `videos` | Playlist, dans l'ordre : chemins relatifs (`assets/videos/team.mp4`) ou URL https. | aucune |
| `messagesInternes` | Messages 1G-Link (anniversaires, événements, accueil des visiteurs) intercalés dans le bandeau. | aucun |
| `afficherVideo` | `false` = même effet que `?video=off`. | `true` |
| `previsionsMeteo` | `"heures"` (3 prochaines heures) ou `"jours"` (3 jours). | `"heures"` |
| `dureeActusSecondes` | Durée des actus entre deux messages internes. | 30 |
| `dureeMessageSecondes` | Durée d'un message interne (plus longue s'il doit défiler en entier). | 10 |

La configuration est lue au chargement de la page : une modification s'applique au prochain rechargement (chaque nuit à 4 h, ou en relançant la mise en page dans Xibo).

### Vidéos

Déposer les fichiers dans `public/assets/videos/` et les lister dans `videos`. Format conseillé : MP4 H.264, 1920×1080 ou 1280×720, sans son (la lecture est muette), option « faststart » pour démarrer sans attendre la fin du téléchargement. Une vidéo illisible (codec, 404, blocage de plus de 30 s) est sautée sans message. Si aucune n'est lisible, un visuel de marque (logo et message d'accueil) les remplace et la playlist est retentée toutes les 5 minutes.

### Robustesse (écran allumé 24 h/24)

- **Canevas fixe** de 1920×1080, mis à l'échelle sans déformation ni barre de défilement. Sur un écran d'un autre format, des bandes apparaissent sur les côtés.
- **Aucune zone vide** : les dernières données reçues sont gardées dans le navigateur (localStorage) et réaffichées au démarrage. En cas d'erreur, la carte indique « Mise à jour il y a X min ».
- **Rafraîchissements** : météo toutes les 10 min, T2 toutes les 5 min (quota PRIM), actus toutes les 15 min. Après un échec, un nouvel essai a lieu au bout de 2 min. Entre deux appels, les minutes du T2 sont décomptées localement (« à l'approche » sous 1 min).
- **Rechargement complet chaque nuit à 4 h** (heure de Paris), seulement si le serveur répond, pour ne pas remplacer l'écran par une page d'erreur.
- **Anti-marquage** : tout le contenu se décale de ±4 px toutes les 10 minutes.
- **Animations discrètes** (fondus de 300 ms). Avec « réduire les animations » activé sur le lecteur, les textes ne défilent plus : les actus s'affichent une par une.
- Aucune dépendance externe pour l'interface. Le logo et la police Inter sont servis en local. Aucune clé API côté navigateur.

Testé en 1920×1080, 1280×720 et 1024×768 : aucune barre de défilement, aucun texte coupé, y compris avec deux directions de T2, une perturbation et un message interne.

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
