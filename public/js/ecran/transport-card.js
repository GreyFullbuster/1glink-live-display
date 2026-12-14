'use strict';

/**
 * Zone 4 : T2 à Pont de Bezons. Les 2 prochains passages par direction, en minutes,
 * décomptés localement entre deux appels à /api/transport (toutes les 5 min, quota PRIM),
 * et un bandeau orange ou rouge si une perturbation est active.
 */
function createTransportCard(zone) {
  const FRESH_MS = 8 * 60_000; // rafraîchi toutes les 5 min : au-delà de 8, on l'indique
  const DEPARTED_MS = 30_000; // un passage disparaît 30 s après l'heure prévue
  let current = null;
  let meta = null;

  zone.innerHTML = `
    <div class="transport-card">
      <div class="zone-head" data-slot="head"></div>
      <div data-slot="departures"></div>
      <div class="line-status" data-slot="status"></div>
    </div>`;

  const headSlot = zone.querySelector('[data-slot="head"]');
  const departuresSlot = zone.querySelector('[data-slot="departures"]');
  const statusSlot = zone.querySelector('[data-slot="status"]');

  /** Passages encore à venir, groupés par destination, 2 par direction, 2 directions au plus. */
  function directions(departures) {
    const now = Date.now();
    const groups = new Map();

    departures
      .map((departure) => ({ ...departure, at: new Date(departure.expectedAt).getTime() }))
      .filter((departure) => Number.isFinite(departure.at) && departure.at > now - DEPARTED_MS)
      .sort((a, b) => a.at - b.at)
      .forEach((departure) => {
        const name = departure.destination || 'Porte de Versailles';
        if (!groups.has(name)) groups.set(name, []);
        const list = groups.get(name);
        if (list.length < 2) list.push(departure);
      });

    return Array.from(groups, ([name, list]) => ({ name, list })).slice(0, 2);
  }

  function timeHtml(departure, index) {
    const minutes = Math.floor((departure.at - Date.now()) / 60_000);
    const next = index === 0 ? ' departure-time--next' : '';

    if (minutes < 1) {
      return `<span class="departure-time departure-time--approach"><strong>à l’approche</strong></span>`;
    }
    if (minutes >= 60) {
      return `<span class="departure-time${next}"><strong>${formatTime(departure.at)}</strong></span>`;
    }
    return `<span class="departure-time${next}"><strong>${minutes}</strong><span>min</span></span>`;
  }

  function departuresHtml() {
    if (!current) {
      return `<p class="transport-message">${meta?.failing ? 'Horaires momentanément indisponibles, nouvel essai dans quelques minutes.' : 'Recherche des prochains passages…'}</p>`;
    }
    if (current.configured === false) {
      return '<p class="transport-message">Horaires en temps réel bientôt disponibles.</p>';
    }

    const groups = directions(current.departures ?? []);
    if (!groups.length) {
      return '<p class="transport-message">Aucun passage annoncé pour le moment.</p>';
    }

    return `
      <div class="directions directions--${groups.length}">
        ${groups
          .map(
            (group) => `
              <div class="direction">
                <p class="direction__name">Vers ${escapeHtml(group.name)}</p>
                <div class="direction__times">${group.list.map(timeHtml).join('')}</div>
              </div>`,
          )
          .join('')}
      </div>`;
  }

  function statusHtml() {
    const incidents = current?.incidents ?? [];
    if (!current || current.configured === false) return { kind: 'none', html: '' };
    if (!incidents.length) return { kind: 'ok', html: '<span>Trafic normal sur la ligne</span>' };

    const critical = incidents.some((incident) => incident.severity === 'critical');
    const text = incidents
      .map((incident) => `${incident.title} : ${incident.message}`)
      .join('   •   ');
    return {
      kind: critical ? 'critical' : 'warning',
      html: `<span class="line-status__text">${escapeHtml(text)}</span>`,
    };
  }

  function render() {
    EcranCore.swap(
      headSlot,
      `<span class="t2-badge" aria-hidden="true">T2</span>
       <h2 class="transport-card__title" aria-label="T2 · Pont de Bezons">Pont de Bezons</h2>
       ${EcranCore.staleBadge(meta, FRESH_MS)}`,
    );
    EcranCore.swap(departuresSlot, departuresHtml());

    const status = statusHtml();
    statusSlot.className = `line-status line-status--${status.kind}`;
    statusSlot.hidden = status.kind === 'none';
    // Le défilement n'est recalculé que si le texte change : il n'est pas relancé à chaque minute.
    if (EcranCore.swap(statusSlot, status.html)) {
      const text = statusSlot.querySelector('.line-status__text');
      if (text) EcranCore.scrollIfLong(statusSlot, text, 70);
    }
  }

  render();

  return {
    update(data, newMeta) {
      if (data) current = data;
      meta = newMeta;
      render();
    },
    /** Décompte local des minutes et indicateur de fraîcheur. */
    refresh: render,
  };
}
