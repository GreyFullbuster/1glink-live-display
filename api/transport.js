const IDFM_BASE_URL = 'https://prim.iledefrance-mobilites.fr/marketplace';
const T2_LINE_REF = 'STIF:Line::C01390:';
const T2_NAVITIA_LINE = 'line:IDFM:C01390';
const PONT_DE_BEZONS_STOPS = ['23445', '25647'];

module.exports = async function transportHandler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ message: 'Méthode non autorisée.' });
  }

  const apiKey = process.env.IDFM_API_KEY;
  const updatedAt = new Date().toISOString();

  response.setHeader('Cache-Control', 's-maxage=240, stale-while-revalidate=120');

  if (!apiKey) {
    return response.status(200).json({
      configured: false,
      departures: [],
      incidents: [],
      updatedAt,
      message: 'La variable IDFM_API_KEY doit être configurée côté serveur.',
    });
  }

  const departureRequests = PONT_DE_BEZONS_STOPS.map((stopId) => {
    const url = new URL(`${IDFM_BASE_URL}/stop-monitoring`);
    url.searchParams.set('MonitoringRef', `STIF:StopPoint:Q:${stopId}:`);
    url.searchParams.set('LineRef', T2_LINE_REF);
    return fetchIdfm(url, apiKey);
  });

  const incidentUrl = new URL(
    `${IDFM_BASE_URL}/v2/navitia/line_reports/lines/${encodeURIComponent(T2_NAVITIA_LINE)}/line_reports`,
  );
  incidentUrl.searchParams.set('count', '20');

  const results = await Promise.allSettled([
    ...departureRequests,
    fetchIdfm(incidentUrl, apiKey),
  ]);

  const departures = results
    .slice(0, PONT_DE_BEZONS_STOPS.length)
    .flatMap((result) => result.status === 'fulfilled' ? parseDepartures(result.value) : []);

  const incidentResult = results[PONT_DE_BEZONS_STOPS.length];
  const incidents = incidentResult.status === 'fulfilled' ? parseIncidents(incidentResult.value) : [];
  const allFailed = results.every((result) => result.status === 'rejected');

  return response.status(allFailed ? 502 : 200).json({
    configured: true,
    departures: dedupeDepartures(departures).slice(0, 4),
    incidents,
    updatedAt,
    ...(allFailed ? { message: 'Île-de-France Mobilités ne répond pas pour le moment.' } : {}),
  });
};

async function fetchIdfm(url, apiKey) {
  const upstream = await fetch(url, {
    headers: {
      Accept: 'application/json',
      apiKey,
    },
  });

  if (!upstream.ok) {
    throw new Error(`IDFM ${upstream.status}`);
  }

  return upstream.json();
}

function parseDepartures(payload) {
  const deliveries = payload?.Siri?.ServiceDelivery?.StopMonitoringDelivery ?? [];
  const visits = deliveries.flatMap((delivery) => delivery?.MonitoredStopVisit ?? []);

  return visits.flatMap((visit) => {
    const journey = visit?.MonitoredVehicleJourney;
    const call = journey?.MonitoredCall;
    const expectedAt = call?.ExpectedDepartureTime ?? call?.ExpectedArrivalTime ?? call?.AimedDepartureTime;
    const destination = textValue(journey?.DestinationName) || 'Porte de Versailles';

    if (!expectedAt || normalize(destination).includes('pont de bezons')) return [];

    return [{
      destination,
      expectedAt,
      aimedAt: call?.AimedDepartureTime ?? null,
      vehicleAtStop: Boolean(call?.VehicleAtStop),
      status: call?.DepartureStatus ?? null,
    }];
  });
}

function dedupeDepartures(departures) {
  const seen = new Set();

  return departures
    .filter((departure) => new Date(departure.expectedAt).getTime() > Date.now() - 90_000)
    .sort((left, right) => new Date(left.expectedAt) - new Date(right.expectedAt))
    .filter((departure) => {
      const key = `${normalize(departure.destination)}-${departure.expectedAt}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function parseIncidents(payload) {
  const now = Date.now();
  const disruptions = payload?.disruptions ?? [];

  return disruptions
    .filter((disruption) => isT2Disruption(disruption))
    .filter((disruption) => isActive(disruption?.application_periods, now))
    .map((disruption, index) => {
      const message = disruption?.messages?.find((item) => item?.text)?.text;
      const effect = disruption?.severity?.effect ?? '';

      return {
        id: disruption?.id ?? `incident-${index}`,
        line: 'T2',
        title: cleanText(disruption?.cause || disruption?.severity?.name || 'Perturbation sur le T2'),
        message: cleanText(message || disruption?.category || 'Consultez les annonces en station.'),
        severity: severityFromEffect(effect),
      };
    })
    .filter((incident) => incident.message);
}

function isT2Disruption(disruption) {
  return JSON.stringify(disruption?.impacted_objects ?? []).includes(T2_NAVITIA_LINE);
}

function isActive(periods, now) {
  if (!Array.isArray(periods) || periods.length === 0) return true;

  return periods.some((period) => {
    const start = parseNavitiaDate(period?.begin);
    const end = parseNavitiaDate(period?.end);
    return (!start || start <= now) && (!end || end >= now);
  });
}

function parseNavitiaDate(value) {
  if (!value) return null;
  const match = String(value).match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/);
  if (!match) return Date.parse(value) || null;

  const localParts = match.slice(1).map(Number);
  const utcGuess = Date.UTC(
    localParts[0],
    localParts[1] - 1,
    localParts[2],
    localParts[3],
    localParts[4],
    localParts[5],
  );
  const parisParts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Paris',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(utcGuess))
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  );
  const parisAtGuess = Date.UTC(
    parisParts.year,
    parisParts.month - 1,
    parisParts.day,
    parisParts.hour,
    parisParts.minute,
    parisParts.second,
  );

  return utcGuess - (parisAtGuess - utcGuess);
}

function severityFromEffect(effect) {
  if (['NO_SERVICE', 'REDUCED_SERVICE', 'SIGNIFICANT_DELAYS'].includes(effect)) return 'critical';
  if (['DETOUR', 'MODIFIED_SERVICE', 'OTHER_EFFECT'].includes(effect)) return 'warning';
  return 'info';
}

function textValue(value) {
  if (Array.isArray(value)) return value.map((item) => item?.value ?? item).find(Boolean) ?? '';
  return value?.value ?? value ?? '';
}

function cleanText(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
