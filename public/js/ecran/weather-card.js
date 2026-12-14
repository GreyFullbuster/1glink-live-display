'use strict';

/**
 * Zone 3 : météo de Bezons. Température en très grand, ressenti, vent, pluie,
 * puis 3 prochaines heures ou 3 jours (config « previsionsMeteo »).
 */
function createWeatherCard(zone, { forecastMode }) {
  const FRESH_MS = 15 * 60_000; // rafraîchie toutes les 10 min : au-delà de 15, on l'indique
  const dayFormatter = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });
  let current = null;
  let meta = null;

  function forecastHtml(weather) {
    if (forecastMode === 'jours' && weather.daily?.length) {
      const labels = ['Aujourd’hui', 'Demain'];
      return weather.daily
        .slice(0, 3)
        .map((day, index) => {
          const label = labels[index] ?? dayFormatter.format(new Date(day.date));
          return `
            <div class="forecast-item">
              <span class="forecast-item__label">${escapeHtml(label)}</span>
              ${weatherIcon(day.icon, day.label)}
              <span class="forecast-item__temp">${formatInteger(day.max)}° <small>${formatInteger(day.min)}°</small></span>
            </div>`;
        })
        .join('');
    }

    return (weather.hourly ?? [])
      .slice(0, 3)
      .map(
        (hour) => `
          <div class="forecast-item">
            <span class="forecast-item__label">${formatTime(hour.time)}</span>
            ${weatherIcon(hour.icon, hour.label)}
            <span class="forecast-item__temp">${formatInteger(hour.temperature)}°</span>
          </div>`,
      )
      .join('');
  }

  function cardHtml() {
    const head = `
      <div class="zone-head">
        <span class="zone-head__title">Météo · Bezons</span>
        ${EcranCore.staleBadge(meta, FRESH_MS)}
      </div>`;

    if (!current) {
      return `
        <div class="weather-card">
          ${head}
          <p class="transport-message">${meta?.failing ? 'Météo momentanément indisponible, nouvel essai dans quelques minutes.' : 'Chargement de la météo…'}</p>
        </div>`;
    }

    const weather = current;
    return `
      <div class="weather-card">
        ${head}

        <div class="weather-now">
          <div class="weather-now__icon">${weatherIcon(weather.icon, weather.condition)}</div>
          <div>
            <div class="weather-now__temp">${formatInteger(weather.temperature)}<sup>°</sup></div>
            <p class="weather-now__condition">${escapeHtml(weather.condition)}</p>
          </div>
        </div>

        <div class="weather-details">
          <div><span>Ressenti</span><strong>${formatInteger(weather.apparentTemperature)}°</strong></div>
          <div><span>Vent · ${escapeHtml(weather.windDirection)}</span><strong>${formatInteger(weather.windSpeed)} <small>km/h</small></strong></div>
          <div><span>Pluie</span><strong>${formatInteger(weather.rainProbabilityMax)} <small>%</small></strong></div>
        </div>

        <div class="weather-forecast">${forecastHtml(weather)}</div>
      </div>`;
  }

  function render() {
    EcranCore.swap(zone, cardHtml());
    fitHeight();
  }

  /** Sans assez de hauteur (la carte T2 au-dessous a grandi), on retire les prévisions. */
  function fitHeight() {
    const overflows = () => zone.scrollHeight > zone.clientHeight + 1;
    zone.classList.remove('ecran-weather--compact', 'ecran-weather--tiny');
    if (overflows()) zone.classList.add('ecran-weather--compact');
    if (overflows()) zone.classList.replace('ecran-weather--compact', 'ecran-weather--tiny');
  }

  if ('ResizeObserver' in window) new ResizeObserver(fitHeight).observe(zone);
  render();

  return {
    update(weather, newMeta) {
      if (weather) current = weather;
      meta = newMeta;
      render();
    },
    /** Actualise l'indicateur « mise à jour il y a X min ». */
    refresh: render,
  };
}
