'use strict';

// Les dates du fichier sont des dates civiles à Paris, indépendantes du lecteur.
function validEventDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(value + 'T12:00:00Z');
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value;
}

function setupEvent(welcome, event, welcomeMs) {
  const preview = new URLSearchParams(location.search).get('evenement') === 'apercu';
  if (!event || (!preview && event.actif !== true)) return;
  const { date, heure, titre, lieu, afficherDes } = event;
  if (!validEventDate(date) || typeof titre !== 'string' || !titre.trim()) return;
  if (afficherDes && (!validEventDate(afficherDes) || afficherDes > date)) return;
  if (heure && (typeof heure !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(heure))) return;

  const panel = welcome.querySelector('.event');
  const greeting = [...welcome.children].filter(child => child !== panel && !child.hidden);
  const day = new Date(date + 'T12:00:00Z');
  const format = options => day.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', ...options });
  panel.querySelector('time').dateTime = date;
  panel.querySelector('strong').textContent = format({ day: '2-digit' });
  panel.querySelector('time span').textContent = format({ month: 'long', year: 'numeric' });
  panel.querySelector('h2').textContent = titre.trim();
  panel.querySelector('.intro').textContent = [
    format({ weekday: 'long' }), heure ? heure.replace(':', ' h ') : '', lieu,
  ].filter(Boolean).join(' · ');

  const paris = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit',
  });
  let timer;
  function rotate(first = false) {
    clearTimeout(timer);
    const now = new Date();
    const today = paris.format(now);
    const expired = today > date || (today === date && heure && parisClock.format(now) >= heure);
    const eligible = !expired && (!afficherDes || today >= afficherDes);
    const show = panel.hidden && (preview || (!first && eligible));
    for (const child of greeting) child.hidden = show;
    panel.hidden = !show;
    if (expired && !preview) return;
    // Sans vidéo disponible, alterner les deux écrans toutes les 30 s au minimum.
    let delay = Math.max(30000, welcomeMs + 5000);
    if (show && !preview && today === date) {
      const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
      const left = minutes(heure || '24:00') - minutes(parisClock.format(now));
      delay = Math.min(delay, left * 60000 - now.getSeconds() * 1000 - now.getMilliseconds());
    }
    timer = setTimeout(rotate, delay);
  }
  rotate(true);
  return { pause: () => clearTimeout(timer), resume: rotate };
}
