'use strict';

// Le format de référence fixe une taille minimale de grille, pas un cadre 16:9.
function frameDisplay() {
  const height = document.documentElement.classList.contains('overlay') ? 156 : 1080;
  const scale = Math.min(innerWidth / 1920, innerHeight / height) || 1;
  document.documentElement.style.setProperty('--scale', scale);
}

frameDisplay();
window.addEventListener('resize', frameDisplay);

const parisClock = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function startClock() {
  const clock = document.querySelector('.clock time');
  const weekday = document.querySelector('[data-weekday]');
  const day = document.querySelector('[data-date]');
  const dayFormat = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long' });
  const weekFormat = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long' });
  let previousTime;

  function tick() {
    const now = new Date();
    const time = parisClock.format(now);
    if (previousTime !== time) {
      previousTime = time;
      clock.replaceChildren(...Array.from(time, (digit) => {
        const cell = document.createElement('span');
        cell.textContent = digit;
        return cell;
      }));
      clock.setAttribute('aria-label', time);
      clock.dateTime = now.toISOString();
      weekday.textContent = weekFormat.format(now);
      day.textContent = dayFormat.format(now);
      day.parentElement.classList.toggle('long', day.textContent.length > 11);
    }
    setTimeout(tick, 60_000 - (Date.now() % 60_000));
  }
  tick();
}

function staleText(meta, minutes) {
  if (!meta?.savedAt) return '';
  const age = Math.max(1, Math.round((Date.now() - meta.savedAt) / 60_000));
  if (!meta.failing && age < minutes) return '';
  const label = age < 60 ? age + ' min' : Math.floor(age / 60) + ' h';
  return 'Mise à jour il y a ' + label;
}

function upcoming(departures = []) {
  const cutoff = Date.now() - 30_000;
  return departures
    .map((item) => ({ ...item, at: Date.parse(item.expectedAt) }))
    .filter((item) => item.at > cutoff)
    .sort((a, b) => a.at - b.at);
}

function departureText(departure, round = Math.floor) {
  if (departure.vehicleAtStop) return 'À quai';
  const minutes = round((departure.at - Date.now()) / 60_000);
  if (minutes < 1) return 'À l’approche';
  if (minutes >= 60) return parisClock.format(departure.at);
  return minutes + ' min';
}

function incidentText(incident) {
  return [incident.title, incident.message].filter(Boolean).join(' — ').trim();
}

function temperature(value) {
  return Number.isFinite(value) ? formatInteger(value) + '°' : '—';
}

// Pictogrammes communs, dessinés dans la même grille optique.
function weatherSymbol(kind) {
  const sun = '<g class="sun"><circle r="16" stroke-width="6"/><path stroke-width="4" d="M0 -25v-7M0 25v7M25 0h7M-25 0h-7M18 -18l5 -5M-18 -18l-5 -5M18 18l5 5M-18 18l-5 5"/></g>';
  const cloud = '<path fill="currentColor" d="M20 68a15 15 0 0 1-1-30 20 20 0 0 1 39-4 17 17 0 0 1 1 34Z"/>';
  const details = {
    rain: '<path d="M28 66l-5 10M45 66l-5 10M62 66l-5 10"/>',
    drizzle: '<path d="M28 68v2M44 68v2M60 68v2"/>',
    storm: '<path class="lightning" d="M47 48L34 68h10l-2 12 16-21H47z"/>',
    fog: '<path d="M17 66h52M25 76h37"/>',
    snow: '<path d="M28 66v10M23 71h10M56 66v10M51 71h10"/>',
  };
  let shape;
  if (kind === 'sun') {
    shape = '<g transform="translate(46 42) scale(1.16)">' + sun + '</g>';
  } else if (kind === 'partly-cloudy') {
    shape = '<g transform="translate(29 30) scale(.86)">' + sun + '</g><g transform="translate(13 7)">' + cloud + '</g>';
  } else {
    shape = '<g transform="translate(6 ' + (details[kind] ? -12 : -4) + ')">' + cloud + '</g>' + (details[kind] || '');
  }
  return '<svg class="symbol" viewBox="0 0 94 84" aria-hidden="true">' + shape + '</svg>';
}

// Mesure les lignes dans la zone de diffusion pour respecter les métriques de la police locale.
function readingPages(box, value) {
  const text = value.trim().replace(/\s+/gu, ' ').replace(/ ([?!:;])/gu, '\u00a0$1');
  if (!text) return [];
  const probe = document.createElement('p');
  probe.className = 'measure';
  probe.setAttribute('aria-hidden', 'true');
  box.append(probe);
  const pages = [];
  let start = 0;
  while (start < text.length) {
    let low = start + 1;
    let high = Math.min(text.length, start + 1200);
    while (low < high) {
      const end = Math.ceil((low + high) / 2);
      probe.textContent = text.slice(start, end);
      if (probe.offsetHeight <= box.clientHeight) low = end;
      else high = end - 1;
    }
    let cut = low;
    if (cut < text.length) {
      const sentence = text.lastIndexOf('. ', cut - 1) + 1;
      const word = text.lastIndexOf(' ', cut);
      if (sentence > start + (cut - start) * 0.5) cut = sentence;
      else if (word > start) cut = word;
      else if (/[\uD800-\uDBFF]/.test(text[cut - 1])) cut++;
    }
    pages.push(text.slice(start, cut).trim());
    start = cut + Number(text[cut] === ' ');
  }
  probe.remove();
  return pages;
}

function readingTime(text, minimum = 10_000) {
  return Math.max(minimum, 2600 + text.split(/\s+/).length * 400);
}

function displayText(box, text) {
  if (box.firstElementChild?.textContent === text) return;
  const next = document.createElement('p');
  next.textContent = text;
  if (box.firstElementChild) next.className = 'enter';
  box.replaceChildren(next);
}

function launchFeed(name, load, minutes, onUpdate) {
  Feeds.startFeed({ name, load, intervalMs: minutes * 60_000, retryMs: 120_000, onUpdate });
}

function nightlyReload() {
  const loaded = Date.now();
  setInterval(async () => {
    if (!parisClock.format(Date.now()).startsWith('04:') || Date.now() - loaded < 3600_000) return;
    try {
      const response = await fetch(location.href, { method: 'HEAD', cache: 'no-store' });
      if (response.ok) location.reload();
    } catch {
      // Le dernier affichage reste disponible hors ligne.
    }
  }, 60_000);
}
