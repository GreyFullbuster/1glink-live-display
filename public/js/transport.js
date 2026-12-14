'use strict';

(function () {
  const API_URL = '/api/transport';
  const REFRESH_MS = 5 * 60_000;
  const CLOCK_MS = 30_000;

  // Mises en page (voir css/transport.css), de la plus complète à la plus simple.
  // Largeur et hauteur du contenu en rem : point de départ du calcul de js/fit.js.
  const LAYOUTS = [
    [
      { name: 'landscape', width: 40, height: 27 },
      { name: 'portrait', width: 22, height: 43 },
      { name: 'panorama', width: 52, height: 24 },
      { name: 'banner', width: 58, height: 15 },
      // Sans titres de section : retenue seulement si le texte y est nettement plus grand.
      { name: 'strip', width: 62, height: 10, bias: 0.85 },
    ],
    [
      { name: 'compact', width: 30, height: 18 },
      { name: 'compact-tall', width: 18, height: 28 },
      { name: 'compact-strip', width: 50, height: 8 },
    ],
    [
      { name: 'mini', width: 18, height: 12 },
      { name: 'mini-tall', width: 10, height: 18 },
    ],
  ];

  const board = document.getElementById('transport-board');
  const header = board.querySelector('.transport-header');
  const fit = fitScreen({ tiers: LAYOUTS, boxes: () => [board] });
  const state = { data: null, loading: true, error: false, now: new Date() };
  let requestId = 0;
  let currentView = null;

  // ---------------------------------------------------------------- Données

  async function getT2Status() {
    if (new URLSearchParams(window.location.search).has('demo')) {
      return getDemoData();
    }

    return fetchJson(API_URL);
  }

  function getDemoData() {
    const minutesFromNow = (minutes) => new Date(Date.now() + minutes * 60_000).toISOString();

    return {
      configured: true,
      demo: true,
      updatedAt: new Date().toISOString(),
      departures: [
        { destination: 'Porte de Versailles', expectedAt: minutesFromNow(3), aimedAt: null, vehicleAtStop: false, status: 'onTime' },
        { destination: 'Porte de Versailles', expectedAt: minutesFromNow(11), aimedAt: null, vehicleAtStop: false, status: 'onTime' },
        { destination: 'Porte de Versailles', expectedAt: minutesFromNow(19), aimedAt: null, vehicleAtStop: false, status: 'onTime' },
      ],
      incidents: [
        {
          id: 'demo-1',
          line: 'T2',
          title: 'Trafic perturbé',
          message: 'Un ralentissement est signalé entre La Défense et Suresnes Longchamp.',
          severity: 'warning',
        },
        {
          id: 'demo-2',
          line: 'T2',
          title: 'Station non desservie',
          message: 'À titre de démonstration, une seconde alerte défile automatiquement dans cette zone.',
          severity: 'critical',
        },
      ],
    };
  }

  function departureLabel(departure) {
    if (departure.vehicleAtStop) return 'À quai';

    const minutes = Math.ceil((new Date(departure.expectedAt).getTime() - state.now.getTime()) / 60_000);
    if (minutes <= 0) return 'Imminent';
    if (minutes >= 60) return formatTime(departure.expectedAt);
    return `${minutes} min`;
  }

  // ---------------------------------------------------------------- Gabarits

  const STATE_VIEWS = {
    loading: `
      <section class="transport-state" aria-live="polite">
        <span class="transport-state__pulse" aria-hidden="true"></span>
        <div>
          <p class="eyebrow">Connexion au réseau</p>
          <h2>Recherche des prochains T2…</h2>
        </div>
      </section>`,
    error: `
      <section class="transport-state" aria-live="polite">
        <span class="transport-state__icon transport-state__icon--warning" aria-hidden="true">!</span>
        <div>
          <p class="eyebrow">Service temporairement indisponible</p>
          <h2>Les horaires vont se reconnecter automatiquement.</h2>
        </div>
      </section>`,
    unconfigured: `
      <section class="transport-state" aria-live="polite">
        <span class="transport-state__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M8 11V8a4 4 0 0 1 8 0v3M6 11h12v10H6z" /></svg>
        </span>
        <div>
          <p class="eyebrow">Connexion à finaliser</p>
          <h2>Ajoutez la clé Île-de-France Mobilités dans Vercel.</h2>
          <p>La page est prête et affichera automatiquement les passages et perturbations.</p>
        </div>
      </section>`,
    content: `
      <section class="departures" aria-labelledby="departures-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Direction</p>
            <h2 id="departures-title">Porte de Versailles</h2>
          </div>
          <svg class="tram-icon" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M9 4h14c3 0 5 2.3 5 5v11c0 2.2-1.8 4-4 4H8c-2.2 0-4-1.8-4-4V9c0-2.7 2-5 5-5Z" />
            <path d="M8 9h16v8H8zM10 28l3-4m9 4-3-4M10 20h.1M22 20h.1" />
          </svg>
        </div>

        <div class="departure-list" data-slot="departures"></div>
      </section>

      <aside class="traffic" aria-live="polite" data-slot="traffic"></aside>

      <footer class="transport-footer" data-slot="footer"></footer>`,
  };

  function departuresHtml(departures) {
    if (!departures.length) {
      return `
        <div class="departures-empty">
          <strong>Aucun passage annoncé</strong>
          <span>Les données temps réel ne remontent pas encore.</span>
        </div>`;
    }

    return departures
      .slice(0, 3)
      .map(
        (departure, index) => `
          <article class="departure${index === 0 ? ' departure--next' : ''}">
            <span class="departure__order">${index === 0 ? 'Prochain' : 'Puis'}</span>
            <strong>${escapeHtml(departureLabel(departure))}</strong>
            <time datetime="${escapeHtml(departure.expectedAt)}">${formatTime(departure.expectedAt)}</time>
          </article>`,
      )
      .join('');
  }

  function incidentCards(incidents) {
    return incidents
      .map(
        (incident) => `
          <article class="incident-card" data-severity="${escapeHtml(incident.severity)}">
            <div class="incident-card__heading">
              <span class="incident-card__line">${escapeHtml(incident.line)}</span>
              <strong>${escapeHtml(incident.title)}</strong>
            </div>
            <p>${escapeHtml(incident.message)}</p>
          </article>`,
      )
      .join('');
  }

  function trafficHtml(incidents) {
    if (!incidents.length) {
      return `
        <div class="traffic-normal">
          <span class="traffic-normal__check" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="m6 12 4 4 8-9" /></svg>
          </span>
          <div>
            <p class="eyebrow">État de la ligne</p>
            <h2>Trafic normal</h2>
            <p>Aucune perturbation signalée sur le T2.</p>
          </div>
        </div>`;
    }

    const scrolling = incidents.length > 1;
    const title = scrolling ? `${incidents.length} alertes en cours` : 'Perturbation en cours';
    const cards = incidentCards(incidents);

    return `
      <div class="traffic__heading">
        <span class="traffic__signal" aria-hidden="true"></span>
        <div>
          <p class="eyebrow">Info trafic</p>
          <h2>${title}</h2>
        </div>
      </div>

      <div class="incident-viewport${scrolling ? ' incident-viewport--scrolling' : ''}">
        <div class="incident-track">
          <div class="incident-group">${cards}</div>
          ${scrolling ? `<div class="incident-group" aria-hidden="true">${cards}</div>` : ''}
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------- Rendu

  /**
   * Remplace tout ce qui suit l'en-tête du tableau quand l'écran change d'état.
   * Renvoie true si la vue a changé.
   */
  function showView(view) {
    if (currentView === view) return false;
    currentView = view;

    while (header.nextElementSibling) header.nextElementSibling.remove();
    header.insertAdjacentHTML('afterend', STATE_VIEWS[view]);
    board.classList.toggle('transport-board--state', view !== 'content');
    return true;
  }

  function currentViewName() {
    const { data, loading, error } = state;
    if (loading) return 'loading';
    if (error || !data) return 'error';
    if (!data.configured) return 'unconfigured';
    return 'content';
  }

  function render() {
    const view = currentViewName();
    const viewChanged = showView(view);

    if (view !== 'content') {
      if (viewChanged) fit();
      return;
    }

    const { data } = state;
    const incidents = data.incidents ?? [];
    const traffic = board.querySelector('[data-slot="traffic"]');
    traffic.classList.toggle('traffic--incident', incidents.length > 0);

    // setHtml ne touche au DOM que si le contenu change : le défilement des alertes n'est pas relancé.
    const departuresChanged = setHtml(board.querySelector('[data-slot="departures"]'), departuresHtml(data.departures ?? []));
    const trafficChanged = setHtml(traffic, trafficHtml(incidents));
    const footerChanged = setHtml(
      board.querySelector('[data-slot="footer"]'),
      `<span class="transport-footer__updated">Mis à jour à ${formatTime(data.updatedAt)}</span>
       <span>${data.demo ? 'Aperçu local · données de démonstration' : 'Source · Île-de-France Mobilités'}</span>`,
    );

    // Nouvelle mise en page si la structure change ; simple vérification si seuls les minutes bougent.
    if (viewChanged || trafficChanged || footerChanged) fit();
    else if (departuresChanged) fit.verify();
  }

  // ---------------------------------------------------------------- Boucles

  async function refreshTransport() {
    const id = ++requestId;

    try {
      const data = await getT2Status();
      if (id !== requestId) return;
      Object.assign(state, { data, loading: false, error: false });
    } catch (error) {
      if (id !== requestId) return;
      console.error(error);
      Object.assign(state, { loading: false, error: true });
    }

    render();
  }

  every(CLOCK_MS, () => {
    state.now = new Date();
    render();
  });

  every(REFRESH_MS, refreshTransport);
})();
