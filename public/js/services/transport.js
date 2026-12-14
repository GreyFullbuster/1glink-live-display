'use strict';

/**
 * Passages du T2 à Pont de Bezons et perturbations, via la fonction serveur /api/transport
 * (la clé Île-de-France Mobilités reste côté serveur). Partagé par /transport et /ecran.
 */
const TransportService = (function () {
  const API_URL = '/api/transport';

  async function getT2Status() {
    return fetchJson(API_URL);
  }

  return { getT2Status };
})();
