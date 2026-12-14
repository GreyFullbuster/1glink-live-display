'use strict';

(function () {
  const REFRESH_MS = 15 * 60_000;

  // Mises en page (voir css/digi-news.css). Zone plus large que haute : bandeau horizontal,
  // dont la hauteur fixe la taille ; sinon colonne verticale, dont la largeur fixe la taille.
  // Une dimension à 0 n'est pas contrainte : les cartes défilent dans ce sens.
  // En bandeau, la largeur limite aussi la taille pour garder environ 2,5 cartes visibles,
  // sans descendre sous 12 px : une zone étroite montre moins de cartes, pas un texte minuscule.
  const MIN_FONT_SIZE = 12;
  const rowLayouts = (width) => {
    const cardsWidth = Math.min(76, width / MIN_FONT_SIZE);
    return [
      [{ name: 'row', width: cardsWidth, height: 22.5, maxGrowth: 1 }],
      [{ name: 'row-compact', width: cardsWidth, height: 11, maxGrowth: 1 }],
      [{ name: 'row-mini', width: cardsWidth, height: 6, maxGrowth: 1 }],
    ];
  };
  const COLUMN_LAYOUTS = [
    [{ name: 'column', width: 31.75, height: 0, maxGrowth: 1 }],
    [{ name: 'column-compact', width: 22, height: 0, maxGrowth: 1 }],
  ];

  const page = document.getElementById('news-page');
  const fit = fitScreen({
    minFontSize: MIN_FONT_SIZE,
    tiers: (width, height) => (width >= height * 1.1 ? rowLayouts(width) : COLUMN_LAYOUTS),
    // Les cartes défilent : c'est une carte (pas la bande entière) qui doit contenir son texte.
    boxes: () => [page.querySelector('.news-card:not(.news-card--lead)') ?? page],
  });

  const state = { articles: [], loading: true, error: false };
  let requestId = 0;

  // ---------------------------------------------------------------- Données : NewsService (js/services/news.js)

  // ---------------------------------------------------------------- Rendu

  function newsCard(article, index, duplicate) {
    // La seconde copie sert uniquement à boucler le défilement : hors du parcours clavier.
    const linkAttributes = duplicate ? 'tabindex="-1"' : 'target="_blank" rel="noopener noreferrer"';

    return `
      <a class="news-card${index === 0 ? ' news-card--lead' : ''}" href="${escapeHtml(safeUrl(article.url))}" ${linkAttributes}>
        <div class="news-card__topline">
          <span>${escapeHtml(article.category)}</span>
          <span>Service Public</span>
        </div>
        <h2>${escapeHtml(article.title)}</h2>
        <p>${escapeHtml(article.summary)}</p>
        <span class="news-card__arrow" aria-hidden="true">↗</span>
      </a>`;
  }

  function render() {
    if (setHtml(page, pageHtml())) fit();
  }

  function pageHtml() {
    const { articles, loading } = state;

    if (loading) {
      return `
        <section class="news-state" aria-live="polite">
          <span class="news-state__pulse" aria-hidden="true"></span>
          <strong>Chargement des actualités…</strong>
        </section>`;
    }

    // En cas d'erreur, on garde les dernières actualités reçues tant qu'il y en a.
    if (!articles.length) {
      return `
        <section class="news-state news-state--error" aria-live="polite">
          <span aria-hidden="true">!</span>
          <strong>Actualités momentanément indisponibles</strong>
        </section>`;
    }

    const cards = articles.map((article, index) => newsCard(article, index, false)).join('');
    const copies = articles.map((article, index) => newsCard(article, index, true)).join('');

    return `
      <section class="news-strip" aria-label="Actualités françaises">
        <div class="news-strip__track">
          <div class="news-strip__group">${cards}</div>
          <div class="news-strip__group" aria-hidden="true">${copies}</div>
        </div>
      </section>`;
  }

  // ---------------------------------------------------------------- Boucle

  async function refreshNews() {
    const id = ++requestId;

    try {
      const articles = await NewsService.getFrenchNews();
      if (id !== requestId) return;
      Object.assign(state, { articles, loading: false, error: false });
    } catch (error) {
      if (id !== requestId) return;
      console.error(error);
      Object.assign(state, { loading: false, error: true });
    }

    render();
  }

  render();
  every(REFRESH_MS, refreshNews);
})();
