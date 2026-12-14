'use strict';

// Écrans autonomes destinés aux régions dédiées des lecteurs de diffusion.
function createReader(section, nextEntry) {
  const box = section.querySelector('.copy');
  const label = section.querySelector('.kicker');
  let entries = [];
  let key = '';
  let index = 0;
  let timer;

  function show() {
    const entry = nextEntry ? nextEntry() : entries[index];
    section.dataset.severity = entry.severity || '';
    label.textContent = entry.label;
    const pages = readingPages(box, entry.text);
    let position = 0;
    function nextPage() {
      const text = pages[position++];
      if (pages.length > 1) label.textContent = entry.label + '   ·   ' + position + ' / ' + pages.length;
      displayText(box, text);
      if (!nextEntry && position === pages.length) index = (index + 1) % entries.length;
      if (nextEntry || pages.length > 1 || entries.length > 1) {
        timer = setTimeout(position < pages.length ? nextPage : show, readingTime(text, entry.minimum || 12_000));
      }
    }
    nextPage();
  }

  if (nextEntry) return show;
  return (list) => {
    const nextKey = JSON.stringify(list);
    if (key === nextKey) return;
    key = nextKey;
    entries = list;
    index = 0;
    clearTimeout(timer);
    show();
  };
}

function updateSource(meta, minutes, date) {
  const updated = document.getElementById('updated');
  const stale = staleText(meta, minutes);
  const stamp = date || meta?.savedAt;
  updated.textContent = stale || (stamp ? 'Mis à jour à ' + formatTime(stamp) : '');
}

function startWeather() {
  const outlook = document.querySelector('.outlook');
  const hours = document.querySelector('.hours');
  launchFeed('meteo', WeatherService.getBezonsWeather, 10, (data, meta) => {
    updateSource(meta, 15, data?.updatedAt);
    if (!data) {
      outlook.textContent = 'Météo de Bezons momentanément indisponible';
      return;
    }
    const metrics = [
      ['Ressenti', temperature(data.apparentTemperature)],
      ['Min. / Max.', temperature(data.min) + ' / ' + temperature(data.max)],
      ['Humidité', data.humidity + ' %'],
      ['Vent ' + data.windDirection, formatInteger(data.windSpeed) + ' km/h'],
      ['Risque de pluie', data.rainProbabilityMax + ' %'],
      ['Lever / Coucher', formatTime(data.sunrise) + ' / ' + formatTime(data.sunset)],
    ];
    setHtml(outlook, `
      <div>
        <h1 class="kicker">Bezons · Val-d’Oise</h1>
        <div class="reading">${weatherSymbol(data.icon)}${temperature(data.temperature)}</div>
        <p>${escapeHtml(data.condition)}</p>
      </div>
      <dl>${metrics.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>`);
    setHtml(hours, (data.hourly || []).slice(0, 8).map((hour) => `
      <div>
        <time>${formatTime(hour.time)}</time>
        ${weatherSymbol(hour.icon)}
        <strong>${temperature(hour.temperature)}</strong>
        <span>Pluie ${formatInteger(hour.rainProbability)} %</span>
      </div>`).join(''));
  });
}

function startTransport() {
  const schedule = document.querySelector('.schedule');
  const report = createReader(document.querySelector('.report'));
  let current;
  let meta;
  function refresh() {
    updateSource(meta, 8, current?.updatedAt);
    const trips = upcoming(current?.departures).slice(0, 3);
    if (!current?.configured || !trips.length) {
      setHtml(schedule, current?.configured ? 'Aucun passage annoncé' : 'Horaires en temps réel indisponibles');
      return;
    }
    setHtml(schedule, trips.map((item) => `
      <div>
        <span>Vers ${escapeHtml(item.destination || 'Porte de Versailles')}</span>
        <time>${parisClock.format(item.at)}</time>
        <strong>${departureText(item, Math.ceil)}</strong>
      </div>`).join(''));
  }
  launchFeed('transport', TransportService.getT2Status, 5, (data, freshness) => {
    current = data;
    meta = freshness;
    document.getElementById('source').textContent = 'Île-de-France Mobilités';
    refresh();
    const incidents = (data?.incidents || []).filter(incidentText);
    if (incidents.length) {
      report(incidents.map((item) => ({
        label: item.severity === 'critical' ? 'Alerte T2' : 'Perturbation',
        severity: item.severity, text: incidentText(item),
      })));
    } else {
      const text = data?.configured ? 'Aucune perturbation signalée sur le T2.' : 'État de la ligne indisponible.';
      report([{ label: 'Info trafic', text }]);
    }
  });
  setInterval(refresh, 10_000);
}

async function startNews() {
  // Les régies peuvent superposer le bandeau à une autre région vidéo.
  if (window.self !== window.top || new URLSearchParams(location.search).has('overlay')) {
    document.documentElement.classList.add('overlay');
    frameDisplay();
  }
  const config = await Feeds.loadConfig();
  let started = false;
  NewsService.start(config, (next) => {
    if (started) return;
    started = true;
    const show = createReader(document.querySelector('.article'), () => {
      const item = next();
      const hasCode = showArticleCode(item?.url);
      document.getElementById('source').textContent = item?.source || 'Actualités';
      updateSource(item?.meta, item?.press ? 10 : 25);
      if (!item) return { label: 'Actualités', text: 'Actualités momentanément indisponibles.' };
      return {
        minimum: hasCode ? 18_000 : 12_000,
        label: item.category || 'Actualités',
        text: [item.title, item.summary].filter(Boolean).join(' — '),
      };
    });
    show();
  });
}

async function startSocial() {
  const read = createReader(document.querySelector('.social'));
  const config = await Feeds.loadConfig();
  const messages = config.messagesInternes.length ? config.messagesInternes : ['Projets, équipes et expertises'];
  read(messages.map((text) => ({ label: '1G-Life', text })));
}

startClock();
document.fonts.ready.then(() => {
  const screens = { meteo: startWeather, transport: startTransport, 'digi-news': startNews, social: startSocial };
  screens[document.body.dataset.edition]();
});
