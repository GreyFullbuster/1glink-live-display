'use strict';

(function () {
  const REFRESH_MS = 10 * 60_000;
  const CLOCK_MS = 60_000;

  // Mises en page (voir css/meteo.css), de la plus complète à la plus simple.
  // Largeur et hauteur du contenu en rem : point de départ du calcul de js/fit.js.
  const LAYOUTS = [
    [
      { name: 'landscape', width: 46.5, height: 27 },
      { name: 'portrait', width: 26, height: 40 },
      { name: 'square', width: 42, height: 36 },
      { name: 'panorama', width: 66, height: 22 },
      { name: 'banner', width: 76, height: 14.5 },
      { name: 'strip', width: 95, height: 10.5 },
    ],
    [
      { name: 'compact', width: 34, height: 22 },
      { name: 'compact-tall', width: 24, height: 31 },
      { name: 'compact-strip', width: 72, height: 8 },
    ],
    [
      { name: 'mini', width: 22, height: 13 },
      { name: 'mini-wide', width: 30, height: 8.5 },
      { name: 'mini-tall', width: 12, height: 21 },
    ],
  ];

  const page = document.getElementById('weather-page');
  const dateFormatter = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
  const fit = fitScreen({ tiers: LAYOUTS, boxes: () => [page, page.firstElementChild] });

  const state = { weather: null, loading: true, error: false, now: new Date() };
  let requestId = 0;

  // ---------------------------------------------------------------- Données : WeatherService (js/services/weather.js), icônes : weatherIcon (js/shared/weather-icon.js)

  // ---------------------------------------------------------------- Rendu

  /** clockOnly : seule l'heure a changé, inutile de recalculer la mise en page. */
  function render({ clockOnly = false } = {}) {
    page.classList.toggle('weather-page--day', Boolean(state.weather?.isDay));
    if (!setHtml(page, pageHtml())) return;
    if (clockOnly) fit.verify();
    else fit();
  }

  function pageHtml() {
    const { weather, loading, error, now } = state;

    if (loading) {
      return `
        <section class="weather-loading panel" aria-live="polite">
          <div class="weather-loading__orb"></div>
          <p>Connexion à la météo de Bezons…</p>
        </section>`;
    }

    if (error || !weather) {
      return `
        <section class="weather-loading panel" aria-live="polite">
          <p class="eyebrow">Service temporairement indisponible</p>
          <h1>Impossible de récupérer la météo.</h1>
          <p>La page réessaiera automatiquement dans quelques minutes.</p>
        </section>`;
    }

    const hours = weather.hourly
      .map(
        (hour) => `
          <article class="hour-card">
            <time>${formatTime(hour.time)}</time>
            ${weatherIcon(hour.icon, hour.label, 'hour-card__icon')}
            <strong>${formatInteger(hour.temperature)}°</strong>
            <span class="hour-card__rain">${escapeHtml(hour.rainProbability)}%</span>
          </article>`,
      )
      .join('');

    return `
      <article class="weather-dashboard panel">
        <div class="weather-dashboard__glow" aria-hidden="true"></div>

        <header class="weather-head">
          <div class="weather-head__title">
            <p class="eyebrow">Bezons · Val-d’Oise</p>
            <h1>Bonjour Bezons</h1>
          </div>
          <div class="weather-head__date">
            <strong>${formatTime(now)}</strong>
            <span>${dateFormatter.format(now)}</span>
          </div>
        </header>

          <section class="weather-current" aria-label="Conditions actuelles">
            <div class="weather-symbol">
              ${weatherIcon(weather.icon, weather.condition)}
            </div>

            <div class="weather-current__reading">
              <div class="weather-temperature">
                ${formatInteger(weather.temperature)}<sup>°</sup>
              </div>
              <p class="weather-current__condition">${escapeHtml(weather.condition)}</p>
              <div class="weather-current__range">
                <span>Max <strong>${formatInteger(weather.max)}°</strong></span>
                <i aria-hidden="true"></i>
                <span>Min <strong>${formatInteger(weather.min)}°</strong></span>
                <i class="weather-current__range-detail" aria-hidden="true"></i>
                <span class="weather-current__range-detail">Ressenti <strong>${formatInteger(weather.apparentTemperature)}°</strong></span>
              </div>
            </div>
          </section>

          <section class="weather-metrics" aria-label="Informations complémentaires">
            <article class="metric-card metric-card--secondary">
              <span class="metric-card__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M12 3s5 5.6 5 10a5 5 0 0 1-10 0c0-4.4 5-10 5-10Z" /></svg>
              </span>
              <div><span>Humidité</span><strong>${escapeHtml(weather.humidity)}%</strong></div>
            </article>

            <article class="metric-card">
              <span class="metric-card__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M3 8h11.5a2.5 2.5 0 1 0-2.3-3.5M3 12h16a2.5 2.5 0 1 1-2.3 3.5M3 16h8" /></svg>
              </span>
              <div><span>Vent · ${escapeHtml(weather.windDirection)}</span><strong>${formatInteger(weather.windSpeed)} <small>km/h</small></strong></div>
            </article>

            <article class="metric-card">
              <span class="metric-card__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M12 3s5 5.6 5 10a5 5 0 0 1-10 0c0-4.4 5-10 5-10Z" /><path d="M10 16c.7.6 1.3.8 2 .8" /></svg>
              </span>
              <div><span>Risque de pluie</span><strong>${escapeHtml(weather.rainProbabilityMax)}%</strong></div>
            </article>

            <article class="metric-card metric-card--secondary">
              <span class="metric-card__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.5" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" /></svg>
              </span>
              <div><span>Lever · Coucher</span><strong>${formatTime(weather.sunrise)} <small>· ${formatTime(weather.sunset)}</small></strong></div>
            </article>
          </section>

        <section class="hourly" aria-labelledby="hourly-title">
          <div class="hourly__heading">
            <div>
              <p class="eyebrow">Prochaines heures</p>
              <h2 id="hourly-title">La suite de la journée</h2>
            </div>
            <span>Prévisions heure par heure</span>
          </div>

          <div class="hourly__rail">${hours}</div>
        </section>

        <footer class="weather-dashboard__footer">
          <span class="weather-dashboard__updated">Mis à jour à ${formatTime(weather.updatedAt)}</span>
          <span>Source · Open-Meteo</span>
        </footer>
      </article>`;
  }

  // ---------------------------------------------------------------- Boucles

  async function refreshWeather() {
    const id = ++requestId;

    try {
      const weather = await WeatherService.getBezonsWeather();
      if (id !== requestId) return;
      Object.assign(state, { weather, loading: false, error: false });
    } catch (error) {
      if (id !== requestId) return;
      console.error(error);
      Object.assign(state, { loading: false, error: true });
    }

    render();
  }

  every(CLOCK_MS, () => {
    state.now = new Date();
    render({ clockOnly: true });
  });

  every(REFRESH_MS, refreshWeather);
})();
