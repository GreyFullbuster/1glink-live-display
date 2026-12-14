'use strict';

/**
 * Actualités françaises : flux RSS officiel de Service-Public, lu via rss2json (sans clé).
 * Partagé par /digi-news et /ecran.
 * Ajouter ?demo à l'URL de la page renvoie des données fictives, sans réseau.
 */
const NewsService = (function () {
  const ENDPOINT = 'https://api.rss2json.com/v1/api.json';
  const FEED_URL = 'https://www.service-public.gouv.fr/abonnements/rss/actu-actualites-particuliers.rss';

  async function getFrenchNews() {
    if (new URLSearchParams(window.location.search).has('demo')) {
      return getDemoNews();
    }

    const params = new URLSearchParams({ rss_url: FEED_URL });
    const response = await fetchJson(`${ENDPOINT}?${params}`);

    if (response.status !== 'ok') {
      throw new Error('Le flux d’actualités a retourné une erreur.');
    }

    return response.items.slice(0, 10).map((item, index) => ({
      id: item.link || `${item.pubDate}-${index}`,
      category: getCategory(item.title, item.link),
      title: item.title,
      summary: stripHtml(item.description),
      url: item.link,
      publishedAt: parseFeedDate(item.pubDate),
    }));
  }

  function stripHtml(value) {
    const document = new DOMParser().parseFromString(value ?? '', 'text/html');
    return (document.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  function parseFeedDate(value) {
    const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
    return new Date(normalized);
  }

  /** Actualités fictives pour un aperçu sans réseau. */
  function getDemoNews() {
    const titles = [
      ['Comment donner procuration à un autre électeur ?', 'Vous ne pourrez pas vous rendre au bureau de vote ? Vous pouvez donner procuration en ligne ou au commissariat.'],
      ['Recensement de la population : quand et où a-t-il lieu ?', 'Vous serez peut-être sollicité pour participer au recensement. Voici comment cela se passe.'],
      ['Pensions de retraite : le calendrier des paiements', 'Retrouvez les dates de versement des pensions de retraite pour l’année à venir.'],
      ['Logement : ce qui change pour les locataires', 'Révision des loyers, diagnostics, aides au logement : les nouveautés à connaître.'],
      ['Carte Vitale : l’application mobile se généralise', 'La carte Vitale dématérialisée est désormais disponible pour tous les assurés.'],
    ];

    return titles.map(([title, summary], index) => ({
      id: `demo-${index}`,
      category: getCategory(title, ''),
      title,
      summary,
      url: 'https://www.service-public.gouv.fr/',
      publishedAt: new Date(),
    }));
  }

  function getCategory(title, url) {
    const normalizedTitle = title.toLocaleLowerCase('fr');

    if (url.includes('entreprendre.')) return 'Entreprises';
    if (/emploi|salaire|alternant|travail/.test(normalizedTitle)) return 'Travail';
    if (/logement|apl|loyer/.test(normalizedTitle)) return 'Logement';
    if (/santé|vitale|handicap/.test(normalizedTitle)) return 'Santé';
    if (/prix|impôt|gaz|carburant|aide/.test(normalizedTitle)) return 'Pouvoir d’achat';
    return 'Vie pratique';
  }

  return { getFrenchNews };
})();
