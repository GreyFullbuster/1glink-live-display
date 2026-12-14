'use strict';

/**
 * Passages du T2 à Pont de Bezons et perturbations, via la fonction serveur /api/transport
 * (la clé Île-de-France Mobilités reste côté serveur). Partagé par /transport et /ecran.
 * Ajouter ?demo à l'URL de la page renvoie des données fictives, sans réseau.
 */
const TransportService = (function () {
  const API_URL = '/api/transport';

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

  return { getT2Status };
})();
