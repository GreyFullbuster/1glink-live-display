'use strict';

// Les écrans partagent la sélection éditoriale. Chaque flux possède son propre
// cache et son propre minuteur afin qu'une panne reste limitée à une rubrique.
const NewsService = (function () {
  const ENDPOINT = 'https://api.rss2json.com/v1/api.json';
  const feeds = {
    public: {
      source: 'Service-Public.fr', label: 'Actualités',
      url: 'https://www.service-public.gouv.fr/abonnements/rss/actu-actualites-particuliers.rss',
    },
    tech: {
      source: 'Tech&Co', label: 'Tech',
      url: 'https://www.bfmtv.com/rss/tech/',
    },
    economie: {
      source: 'BFM Business', label: 'Économie',
      url: 'https://www.bfmtv.com/rss/economie/',
    },
    bfmtv: {
      source: 'BFMTV', label: 'Actualités',
      url: 'https://www.bfmtv.com/rss/info/flux-rss/flux-toutes-les-actualites/',
    },
  };

  function suitable(item, id) {
    const url = new URL(item.link, location.href);
    if (url.hostname !== 'www.bfmtv.com' && url.hostname !== 'bfmtv.com') return false;
    const path = url.pathname;
    if (item.title.length > 130 || /\/(bons-plans|replay|shopping|partenaires|podcast|sponsorise)/i.test(path)) return false;
    if (/^(direct|en direct|alerte|live|replay)\b|\b(promo|promotions?|soldes|offre|meurtre|fusillade|attentat|agression|braquage|décès|morts?|violences?)\b/i.test(item.title)) return false;
    if (id === 'bfmtv') return /^\/(sciences?|culture|environnement|meteo|transports|conso\/transports|planete|societe\/education)\//.test(path);
    return id === 'tech' ? path.startsWith('/tech/') : path.startsWith('/economie/');
  }

  async function load(id) {
    const params = new URLSearchParams({ rss_url: feeds[id].url });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(ENDPOINT + '?' + params, { signal: controller.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (data.status !== 'ok' || !Array.isArray(data.items)) throw new Error('Flux RSS indisponible');
      const articles = [];
      for (const item of data.items.slice(0, 10)) {
        if (typeof item?.title !== 'string' || !item.title.trim()) continue;
        if (item.link && (typeof item.link !== 'string' || safeUrl(item.link) === '#')) continue;
        if (id !== 'public' && (!item.link || !suitable(item, id))) continue;
        articles.push({
          id: item.link || item.title,
          title: item.title.trim(),
          category: id === 'public' ? getCategory(item.title, item.link || '') : feeds[id].label,
          summary: id === 'public' ? stripHtml(item.description) : '',
          url: item.link,
          publishedAt: parseFeedDate(item.pubDate),
        });
      }
      return articles;
    } finally {
      clearTimeout(timeout);
    }
  }

  function titleKey(title) {
    return title.toLocaleLowerCase('fr').replace(/[^\p{L}\p{N}]+/gu, '');
  }

  function start(config, notify) {
    const press = [...new Set(config.sourcesPresse)].filter((id) =>
      id !== 'public' && Object.hasOwn(feeds, id));
    const pools = new Map();
    const recent = [];
    let turn = 0;
    let pressIndex = 0;

    // Ne jamais recommencer une série lors d'un rafraîchissement. Les titres
    // les moins récemment vus passent en premier, quelle que soit leur source.
    function pick(id, hasPublic) {
      const pool = pools.get(id);
      if (!pool) return null;
      let best = null;
      let rank = Infinity;
      for (const item of pool.items) {
        if (id !== 'public') {
          const age = Date.now() - new Date(item.publishedAt).getTime();
          if (!item.publishedAt || !Number.isFinite(age) || age < 0 || age > 86_400_000) continue;
        }
        const key = titleKey(item.title);
        const position = recent.lastIndexOf(key);
        if (!key || position >= rank) continue;
        // Même si deux rubriques partagent le même titre, laisser passer six autres titres.
        if (id !== 'public' && hasPublic && position >= 0 && recent.length - position <= 6) continue;
        rank = position;
        best = item;
        if (rank < 0) break;
      }
      if (!best) return null;
      recent.push(titleKey(best.title));
      if (recent.length > 40) recent.shift();
      const { source, label } = feeds[id];
      return { ...best, label, source, meta: pool.meta, press: id !== 'public' };
    }

    function next() {
      const hasPublic = !!pools.get('public')?.items.length;
      let article;
      if (!hasPublic || turn === 1) {
        for (let i = 0; i < press.length && !article; i++) {
          article = pick(press[pressIndex % press.length], hasPublic);
          pressIndex++;
        }
      }
      if (!article) article = pick('public', hasPublic);
      if (article && hasPublic) turn = (turn + 1) % 3;
      if (article && !hasPublic) article.publicUnavailable = true;
      return article;
    }

    // Laisser Service-Public ouvrir le bandeau même si les autres flux répondent avant.
    for (const id of ['public', ...press]) {
      const name = id === 'public' ? 'actus' : 'actus-' + id;
      launchFeed(name, () => load(id), id === 'public' ? 15 : 5, (items, meta) => {
        pools.set(id, { items: items || [], meta });
        if (pools.has('public')) notify(next);
      });
    }
  }

  function stripHtml(value) {
    const document = new DOMParser().parseFromString(value ?? '', 'text/html');
    return (document.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  function parseFeedDate(value) {
    if (typeof value !== 'string') return null;
    const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
    return new Date(normalized);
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

  return { start, getFrenchNews: () => load('public') };
})();
