'use strict';

function createConditions() {
  const weather = document.getElementById('weather');
  let meta;

  function refresh() {
    const age = weather.querySelector('.age');
    if (age) age.textContent = staleText(meta, 15);
  }

  function update(data, freshness) {
    meta = freshness;
    if (!data) {
      setHtml(weather, '<p class="unavailable">Météo de Bezons momentanément indisponible</p>');
      return;
    }
    setHtml(weather, `
      ${weatherSymbol(data.icon)}
      <div class="observation">
        <h2>Bezons</h2>
        <strong>${temperature(data.temperature)}</strong>
      </div>
      <p class="condition">${escapeHtml(data.condition)}<br />Ressenti ${temperature(data.apparentTemperature)}</p>
      <small class="age"></small>`);
    weather.classList.toggle('wide', temperature(data.temperature).length > 3);
    weather.querySelector('.condition').classList.toggle('wide',
      data.condition.length > 10 || temperature(data.apparentTemperature).length > 3);
    refresh();
  }

  return { update, refresh };
}

function createDepartures(bulletins) {
  const times = document.getElementById('times');
  const traffic = document.getElementById('traffic');
  let data;
  let meta;

  function passage(item) {
    if (!item) return '<span class="wait">—</span>';
    const value = departureText(item);
    const minutes = value.match(/^(\d+) min$/);
    if (minutes) return `<span class="wait"><strong>${minutes[1]}</strong> min</span>`;
    return `<span class="wait short">${value}</span>`;
  }

  function refresh() {
    let html = '';
    if (!data || !data.configured) {
      html = '<p class="unavailable">Horaires en temps réel indisponibles</p>';
    } else {
      const groups = new Map();
      for (const item of upcoming(data.departures)) {
        const name = item.destination || 'Porte de Versailles';
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(item);
      }
      const routes = [...groups].slice(0, 2);
      times.classList.toggle('split', routes.length === 2);
      html = routes.map(([name, list]) => `
        <div class="route">
          <p class="${name.length > 26 ? 'long' : ''}">Vers ${escapeHtml(name)}</p>
          <div class="waits">${passage(list[0])}${passage(list[1])}</div>
        </div>`).join('') || '<p class="unavailable">Aucun passage annoncé</p>';
    }
    setHtml(times, html);
    const stale = staleText(meta, 8);
    const incidents = data?.incidents || [];
    const critical = incidents.some((incident) => incident.severity === 'critical');
    const status = incidents.length ? (critical ? 'Alerte T2' : 'Trafic perturbé') : '';
    const note = [status, stale].filter(Boolean).join(' · ');
    if (traffic.textContent !== note) traffic.textContent = note;
    traffic.dataset.severity = incidents.length ? (critical ? 'critical' : 'warning') : '';
  }

  return {
    update(value, freshness) {
      data = value;
      meta = freshness;
      refresh();
      bulletins.setAlerts(data?.incidents || []);
    },
    refresh,
  };
}

(async function startReception() {
  startClock();
  nightlyReload();
  const config = await Feeds.loadConfig();
  const greeting = document.getElementById('greeting');
  greeting.textContent = config.accueil;
  greeting.hidden = !config.accueil;
  greeting.classList.toggle('long', config.accueil.length > 26);
  startMedia(config);
  await document.fonts.ready;
  const ticker = createBulletins(config);
  const weather = createConditions();
  const transport = createDepartures(ticker);
  launchFeed('meteo', WeatherService.getBezonsWeather, 10, weather.update);
  launchFeed('transport', TransportService.getT2Status, 5, transport.update);
  NewsService.start(config, ticker.update);
  setInterval(() => {
    weather.refresh();
    transport.refresh();
  }, 10_000);
  window.Ecran = { config, weather, transport, ticker };
})();
