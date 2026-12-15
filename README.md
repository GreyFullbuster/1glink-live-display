# 1G-Link Display

Affichage TV 16:9 en HTML, CSS et JavaScript, sans dépendance npm ni compilation.

## Lancer en local

Avec Node.js 20.12 ou plus récent, lancer `npm start` puis ouvrir [l’accueil](http://localhost:4200/ecran). La racine ouvre l’accueil et transmet les paramètres d’URL.

Le serveur écoute sur `localhost:4200`. Les variables `HOST` et `PORT` permettent de changer cette adresse. Pour un lecteur sur le réseau local, utiliser `HOST=0.0.0.0` et l’adresse du serveur sur ce réseau.

| Écran | Contenu |
| --- | --- |
| `/ecran` | Accueil, vidéos, horloge de Paris, météo de Bezons, T2 et bandeau d’information |
| `/meteo` | Conditions actuelles et huit prévisions horaires Open-Meteo |
| `/transport` | Prochains passages et perturbations du T2 à Pont de Bezons |
| `/digi-news` | Actualités de Service-Public et sélection de titres de presse |
| `/social` | Communications internes 1G-Life issues de la configuration locale |

Les écrans utilisent les données réelles, y compris avec les anciens liens contenant `?demo`.

Pour superposer les actualités à une vidéo, ouvrir `/digi-news?overlay`. Le bandeau occupe les 156 pixels du bas en Full HD et laisse le reste transparent. Ce mode est automatique pour Digi-news en iframe.

## Transport T2

Les pages `/transport` et `/ecran` utilisent les API PRIM d'Île-de-France Mobilités par l'intermédiaire de la fonction serveur `api/transport.js`. La clé reste côté serveur et n'est jamais envoyée au navigateur.

- **En local** : créer un fichier `.env.local` ou `.env` à la racine (ignoré par git) contenant `IDFM_API_KEY=votre-clé`, puis relancer `npm start`.
- **Sur Vercel** : ajouter la variable d'environnement `IDFM_API_KEY` (Production, Preview et Development), puis redéployer.

Les horaires et l'état de la ligne sont rafraîchis toutes les 5 minutes afin de rester sous le quota gratuit de PRIM.

## Déploiement Vercel

`vercel.json` indique à Vercel qu'il n'y a pas de framework ni de build : le dossier `public/` est servi tel quel, `api/transport.js` devient une fonction serveur, et `cleanUrls` garde les adresses `/meteo`, `/social`, etc.


## Écran tout-en-un

La grille de référence de 1920 × 1080 occupe toute la fenêtre, sans défilement. Sur les écrans larges, la zone illustrée et le bandeau gagnent en largeur. Sur les écrans plus hauts, les rangées se répartissent la hauteur disponible. Le logo, les caractères et les pictogrammes conservent leurs proportions. Sur ordinateur, le mode plein écran masque les barres du navigateur.

Les informations pratiques conservent leur position pendant les transitions. Les textes longs sont paginés selon la place disponible et la durée de lecture augmente avec le nombre de mots. Le bandeau adapte les pages restantes à chaque redimensionnement. Les alertes T2 réelles sont prioritaires et restent signalées sous les horaires.

### Dans Xibo

1. Créer une mise en page de 1920 × 1080 avec une région plein écran.
2. Ajouter un widget **Page web** et utiliser l’URL `https://<votre-projet>.vercel.app/ecran`. Choisir une durée longue et l’ouverture native si disponible.
3. Si Xibo gère la vidéo, ajouter `?video=off` et placer la vidéo **sous** la page web, dans la zone transparente de **1056 × 594 px** à **x = 80, y = 238**. Vérifier la prise en charge de la transparence sur le lecteur. Pour tester cette disposition, ouvrir `/ecran?video=off`.

### Configuration

Modifier `public/assets/ecran.config.json` puis recharger la page. L’accueil tente également un rechargement chaque nuit à 4 h, heure de Paris, si le serveur répond.

| Clé | Rôle |
| --- | --- |
| `accueil` | Ligne d’accueil au-dessus du titre. Une chaîne vide la masque. Privilégier un texte court, jusqu’à 40 caractères. |
| `videos` | Liste ordonnée de chemins relatifs ou d’URL HTTPS, avec créneaux facultatifs. Utiliser `[]` pour garder le visuel d’accueil. |
| `dureeAccueilSecondes` | Durée minimale de l’accueil au démarrage et entre chaque vidéo, y compris si la liste ne contient qu’un film. Par défaut 15 s, minimum 3 s. |
| `afficherVideo` | `false` réserve une région transparente à Xibo, comme `?video=off`. |
| `messagesInternes` | Messages du bandeau et de la page 1G-Life. |
| `sourcesPresse` | Rubriques complémentaires en rotation, par défaut `["tech", "economie", "bfmtv"]`. Utiliser `[]` pour garder uniquement Service-Public comme source d’actualités. |
| `dureeActusSecondes` | Temps consacré aux titres avant l’insertion d’autres informations, 45 s par défaut. Le dernier titre reste affiché jusqu’à la fin de sa lecture. |
| `dureeMessageSecondes` | Durée minimale de chaque page d’un message interne, 10 s par défaut. |

### Save the date

Dans `public/assets/ecran.config.json`, modifier le bloc `evenement` puis recharger l’écran. Un seul événement est prévu à la fois. Les informations publiées dans ce fichier sont publiques, même avec `actif` à `false`.

- Renseigner `titre`, `date` (AAAA-MM-JJ), `heure` (HH:MM) et `lieu`. Privilégier un titre et un lieu courts.
- Définir `afficherDes` pour commencer à minuit le jour choisi. Une chaîne vide autorise la diffusion immédiate.
- [Vérifier le rendu](http://localhost:4200/ecran?evenement=apercu) avant publication. Cet aperçu affiche l’annonce dès l’ouverture et ignore les dates de diffusion et le statut.
- Passer `actif` à `true` pour diffuser. L’annonce remplace le message d’accueil un retour de vidéo sur deux, pendant la même durée. Elle disparaît à l’heure de l’événement ou en fin de journée si l’heure est vide (heure de Paris).

### Vidéos

La page [d’accueil](http://localhost:4200/ecran) diffuse 19 séquences en boucle.

1. Les Traîtres – `v2-9.mp4` (1 min 25 s, intégrale)
2. Lunch & Learn – Octobre Rose (1 min 54 s)
3. `tv-1.mp4` (1 min 19 s)
4. ADN 1G-Link (28 s, depuis 1glink.com)
5. `tv-2.mp4` (1 min 21 s)

Les 14 films suivants sont 31, 112, 109, 87, 97, 111, 108, 35, 30, 96, 110, 77, 38 et 92, dans cet ordre. Le lecteur détecte automatiquement les vidéos verticales, affiche leur image entière et prolonge leurs couleurs dans les marges avec un fond flouté. Aucun paramètre supplémentaire n’est nécessaire. Pour un film horizontal monté avec des titres centrés, ajouter `"cadrage": "centre"` à son entrée dans la playlist pour rapprocher le sujet du centre de la zone visible.

L’accueil reste visible 15 secondes avant chaque vidéo. [L’aperçu animé](http://localhost:4200/ecran?video=preview) utilise la même programmation avec un délai de 4 secondes.

Les raccourcis fonctionnent lorsque la page a le focus. **→** lance la prochaine vidéo autorisée par son créneau, ou rejoue la vidéo si elle est seule. **←** revient à l’accueil et relance son délai. La rotation reprend automatiquement. Ces touches restent inactives en mode Xibo externe (`?video=off`).

Pour remplacer le clip fourni, déposer les films dans `public/assets/videos/` puis adapter la liste dans `public/assets/ecran.config.json`. Privilégier le MP4 H.264 avec démarrage rapide. La lecture est muette.

Exemple de programmation avec une vidéo disponible en permanence et une autre le matin

```json
{
  "dureeAccueilSecondes": 15,
  "videos": [
    "assets/videos/team.mp4",
    { "src": "assets/videos/matin.mp4", "debut": "08:00", "fin": "12:30" }
  ]
}
```

Les horaires suivent l’heure de Paris au format `HH:mm`. Un créneau peut franchir minuit. Il inclut l’heure de début et exclut l’heure de fin. Un film déjà commencé se termine normalement. Quand aucun créneau n’est ouvert, l’accueil reste affiché. Le lecteur ignore les entrées invalides, saute les vidéos illisibles ou bloquées pendant 30 s et réessaie après 5 minutes si toute la liste disponible échoue.

Le volet s’ouvre sur la première image décodée et se referme sur la dernière. Le film remplit la zone à gauche de la diagonale, avec un cadrage ancré à gauche. En mode `?video=off`, Xibo gère sa propre région et la rotation interne est désactivée.

#### Consignes de montage

Exporter uniquement le film, sans l’habillage TV, en MP4 H.264, 1920 × 1080 (16:9), pixels carrés, progressif, SDR Rec. 709, 25 ou 30 images/s selon la source, débit vidéo cible de 6 à 8 Mbit/s, démarrage rapide. Prévoir des sous-titres incrustés pour toute parole indispensable, car la diffusion est muette.

Placer le [calque transparent de cadrage](docs/1glink-zone-texte-1920x1080.png) au-dessus du montage à 100 % et le masquer avant export. Il simule le lecteur interne sur une TV 16:9. Les images vont jusqu’aux bords. La diagonale masque la partie droite et le logo occupe le coin supérieur gauche. Garder titres, noms et sous-titres dans le rectangle cyan (x de 96 à 864 px, y de 216 à 972 px). Centrer les sous-titres dans ce rectangle, sur deux lignes maximum avec un fond contrasté.

### Rotation des actualités

L’accueil et Digi-news utilisent les mêmes fils RSS via rss2json. Quand les flux sont disponibles, deux actualités sur trois proviennent de Service-Public. Le troisième créneau alterne entre Tech&Co (`tech`), BFM Business (`economie`) et une sélection BFMTV (`bfmtv`, notamment culture, sciences et transports). Chaque titre indique sa source.

Sur l’accueil, la séquence habituelle comporte un titre Service-Public, un titre de presse, un second titre Service-Public, puis une annonce interne. Les articles avec un lien affichent un QR code pendant au moins 18 secondes par page. Le lecteur génère le code localement avec qrcode-generator 1.4.4 (MIT). La météo reste dans la colonne de droite. Les alertes T2 passent en priorité. Quand Service-Public est indisponible sans données en cache, une pause pour les informations internes suit chaque titre de presse disponible.

Les titres de presse de plus de 24 h ou de plus de 130 caractères sont écartés. Le filtre limite les contenus promotionnels, les replays et les sujets sensibles. Il ne garantit pas une modération exhaustive. Avant la diffusion en entreprise, vérifier les droits de reprise auprès des éditeurs. Aucun accès payant ni identifiant ne doit être placé dans la configuration publique.

### Actualisation

- T2 et presse toutes les 5 minutes, météo toutes les 10 minutes et Service-Public toutes les 15 minutes. La fraîcheur des titres dépend également du cache de rss2json. Le décompte des passages est actualisé localement toutes les 10 secondes.
- En cas d’échec, les dernières données reçues sont conservées dans le navigateur et une nouvelle tentative est effectuée après 2 minutes. Les passages expirés sont retirés.
- Les transitions respectent la préférence système de réduction des animations.

## GitHub Pages

Le workflow `.github/workflows/pages.yml` publie le dossier `public/` sur https://abdelmoumenzaid.github.io/TV/ à chaque push sur `main`. Écrans disponibles : `/TV/ecran`, `/TV/meteo`, `/TV/digi-news`, `/TV/social` et `/TV/transport`.

GitHub Pages ne sert que des fichiers statiques : la fonction `api/transport.js` n'y tourne pas, donc l'écran transport y indique que les horaires sont indisponibles. Pour les vrais horaires du T2, il faut déployer sur Vercel.


## Structure

- `public/js/services/` et `api/transport.js` fournissent les données. `public/js/feeds.js` gère la configuration, le cache et les actualisations.
- `public/js/display.js` regroupe le canevas, l’horloge, les pictogrammes et la pagination. Les utilitaires de formatage et de requête sont dans `common.js`.
- `public/js/reception.js`, `media.js` et `bulletins.js` composent l’accueil. Les quatre écrans autonomes utilisent `editions.js`.
- `public/css/display.css` définit les variables visuelles communes. `reception.css` et `editions.css` définissent les compositions.
- `public/assets/` contient le logo original, l’illustration de façade, la police DM Sans et sa licence OFL, la configuration et le dossier vidéo.
