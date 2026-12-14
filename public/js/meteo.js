'use strict';

(function () {
  const ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
  // Centre de Bezons. Pas besoin de géolocalisation côté navigateur.
  const LATITUDE = 48.9333;
  const LONGITUDE = 2.2167;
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

  // ---------------------------------------------------------------- Données

  async function getBezonsWeather() {
    if (new URLSearchParams(window.location.search).has('demo')) {
      return getDemoWeather();
    }

    const params = new URLSearchParams({
      latitude: LATITUDE,
      longitude: LONGITUDE,
      current:
        'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day',
      hourly: 'temperature_2m,weather_code,precipitation_probability',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max',
      timezone: 'Europe/Paris',
      forecast_days: 3,
    });

    return toViewModel(await fetchJson(`${ENDPOINT}?${params}`));
  }

  function toViewModel(data) {
    const startIndex = Math.max(0, data.hourly.time.findIndex((time) => time >= data.current.time));

    const hourly = data.hourly.time.slice(startIndex, startIndex + 8).map((time, offset) => {
      const index = startIndex + offset;
      const weather = getWeatherMeta(data.hourly.weather_code[index]);

      return {
        time: new Date(time),
        temperature: data.hourly.temperature_2m[index],
        rainProbability: data.hourly.precipitation_probability[index],
        icon: weather.icon,
        label: weather.label,
      };
    });

    const currentWeather = getWeatherMeta(data.current.weather_code);

    return {
      updatedAt: new Date(data.current.time),
      temperature: data.current.temperature_2m,
      apparentTemperature: data.current.apparent_temperature,
      humidity: data.current.relative_humidity_2m,
      precipitation: data.current.precipitation,
      windSpeed: data.current.wind_speed_10m,
      windDirection: getWindDirection(data.current.wind_direction_10m),
      isDay: data.current.is_day === 1,
      condition: currentWeather.label,
      icon: currentWeather.icon,
      max: data.daily.temperature_2m_max[0],
      min: data.daily.temperature_2m_min[0],
      rainProbabilityMax: data.daily.precipitation_probability_max[0],
      sunrise: new Date(data.daily.sunrise[0]),
      sunset: new Date(data.daily.sunset[0]),
      hourly,
    };
  }

  function getWeatherMeta(code) {
    if (code === 0) return { label: 'Ciel dégagé', icon: 'sun' };
    if ([1, 2].includes(code)) return { label: 'Éclaircies', icon: 'partly-cloudy' };
    if (code === 3) return { label: 'Couvert', icon: 'cloud' };
    if ([45, 48].includes(code)) return { label: 'Brouillard', icon: 'fog' };
    if ([51, 53, 55, 56, 57].includes(code)) return { label: 'Bruine', icon: 'drizzle' };
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: 'Pluie', icon: 'rain' };
    if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Neige', icon: 'snow' };
    if ([95, 96, 99].includes(code)) return { label: 'Orage', icon: 'storm' };
    return { label: 'Variable', icon: 'unknown' };
  }

  function getWindDirection(degrees) {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    return directions[Math.round(degrees / 45) % 8];
  }

  /** Données fictives pour un aperçu sans réseau : ajouter ?demo à l'URL. */
  function getDemoWeather() {
    const at = (hours, minutes = 0) => {
      const date = new Date();
      date.setHours(hours, minutes, 0, 0);
      return date;
    };
    const firstHour = new Date().getHours() + 1;
    const codes = [2, 3, 61, 63, 51, 3, 2, 0];
    const temperatures = [11, 12, 12, 11, 10, 9, 8, 8];

    return {
      updatedAt: at(new Date().getHours()),
      temperature: 10.6,
      apparentTemperature: 8.2,
      humidity: 78,
      precipitation: 0,
      windSpeed: 14,
      windDirection: 'SO',
      isDay: true,
      condition: 'Éclaircies',
      icon: 'partly-cloudy',
      max: 12.4,
      min: 6.1,
      rainProbabilityMax: 65,
      sunrise: at(8, 37),
      sunset: at(16, 54),
      hourly: codes.map((code, index) => ({
        time: at(firstHour + index),
        temperature: temperatures[index],
        rainProbability: [10, 25, 65, 60, 40, 20, 10, 5][index],
        ...getWeatherMeta(code),
      })),
    };
  }

  // ---------------------------------------------------------------- Icônes

  const ICON_SHAPES = {
    sun: `
      <g class="sun">
        <circle cx="32" cy="32" r="11" />
        <path d="M32 6v7M32 51v7M6 32h7M51 32h7M13.6 13.6l5 5M45.4 45.4l5 5M50.4 13.6l-5 5M18.6 45.4l-5 5" />
      </g>`,
    'partly-cloudy': `
      <g class="sun sun--small">
        <circle cx="24" cy="23" r="8" />
        <path d="M24 8v5M9 23h5M13.5 12.5l3.5 3.5M34.5 12.5 31 16" />
      </g>
      <path class="cloud cloud--fill" d="M18 48h29a9 9 0 0 0 .7-18A14 14 0 0 0 21 32.5 8 8 0 0 0 18 48Z" />`,
    cloud: `
      <path class="cloud cloud--back" d="M12 39h28a8 8 0 0 0 .7-16A13 13 0 0 0 16 25.5 7 7 0 0 0 12 39Z" />
      <path class="cloud cloud--fill" d="M21 51h28a8 8 0 0 0 .7-16A13 13 0 0 0 25 37.5 7 7 0 0 0 21 51Z" />`,
    fog: `
      <path class="cloud cloud--fill" d="M17 38h30a8 8 0 0 0 .7-16A13 13 0 0 0 22 24.5 7 7 0 0 0 17 38Z" />
      <path class="detail" d="M13 46h38M18 53h28" />`,
    drizzle: `
      <path class="cloud cloud--fill" d="M16 37h32a9 9 0 0 0 .7-18A14 14 0 0 0 21 21.5 8 8 0 0 0 16 37Z" />
      <path class="rain rain--soft" d="m23 44-2 5M34 44l-2 5M45 44l-2 5" />`,
    rain: `
      <path class="cloud cloud--fill" d="M16 35h32a9 9 0 0 0 .7-18A14 14 0 0 0 21 19.5 8 8 0 0 0 16 35Z" />
      <path class="rain" d="m22 42-3 8M34 42l-3 8M46 42l-3 8" />`,
    snow: `
      <path class="cloud cloud--fill" d="M16 34h32a9 9 0 0 0 .7-18A14 14 0 0 0 21 18.5 8 8 0 0 0 16 34Z" />
      <path class="snow" d="M20 43v10M15.7 45.5l8.6 5M24.3 45.5l-8.6 5M44 43v10M39.7 45.5l8.6 5M48.3 45.5l-8.6 5" />`,
    storm: `
      <path class="cloud cloud--fill" d="M15 34h34a9 9 0 0 0 .7-18A14 14 0 0 0 21 18.5 8 8 0 0 0 15 34Z" />
      <path class="bolt" d="M35 38 25 51h8l-3 9 11-14h-8l2-8Z" />`,
    unknown: `
      <circle class="unknown" cx="32" cy="32" r="18" />
      <path class="detail" d="M32 20v13l8 5" />`,
  };

  function weatherIcon(kind, label = 'Conditions météo', extraClass = '') {
    const shape = ICON_SHAPES[kind] ?? ICON_SHAPES.unknown;

    return `
      <span class="weather-icon ${extraClass}">
        <svg viewBox="0 0 64 64" role="img" aria-label="${escapeHtml(label)}">
          <defs>
            <linearGradient id="sky-stroke" x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
              <stop stop-color="#20d7e8" />
              <stop offset="1" stop-color="#7a1cf0" />
            </linearGradient>
            <linearGradient id="sun-fill" x1="20" y1="16" x2="45" y2="48" gradientUnits="userSpaceOnUse">
              <stop stop-color="#fff3a3" />
              <stop offset="1" stop-color="#ffc95c" />
            </linearGradient>
          </defs>
          ${shape}
        </svg>
      </span>`;
  }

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
      const weather = await getBezonsWeather();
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
