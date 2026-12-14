'use strict';

/** Zone 1 : logo, message d'accueil, date et heure de Paris (actualisées chaque seconde). */
function createHeader(zone, { accueil }) {
  const welcome = zone.querySelector('[data-slot="welcome"]');
  const dateSlot = zone.querySelector('[data-slot="date"]');
  const timeSlot = zone.querySelector('[data-slot="time"]');

  const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const timeFormatter = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  welcome.textContent = accueil;
  welcome.hidden = !accueil;

  function tick() {
    const now = new Date();
    const date = dateFormatter.format(now);
    const time = timeFormatter.format(now);
    // Ne toucher au DOM que si le texte change (une fois par minute).
    if (dateSlot.textContent !== date) dateSlot.textContent = date;
    if (timeSlot.textContent !== time) {
      timeSlot.textContent = time;
      timeSlot.dateTime = now.toISOString();
    }
  }

  tick();
  window.setInterval(tick, 1000);
}
