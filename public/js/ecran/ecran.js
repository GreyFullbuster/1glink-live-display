'use strict';

/**
 * Démarrage de l'écran tout-en-un /ecran : mise à l'échelle du canevas 1920×1080,
 * zones, rafraîchissements, anti-marquage et rechargement de nuit.
 *
 * Paramètres d'URL : ?video=off (zone vidéo transparente), ?demo (données fictives).
 */
(async function () {
  const WIDTH = 1920;
  const HEIGHT = 1080;
  const root = document.getElementById('ecran');
  const videoZone = document.getElementById('zone-video');

  // ---------------------------------------------------------------- Mise à l'échelle

  // Le canevas garde ses proportions : il remplit l'écran sans déformation ni défilement.
  function applyScale() {
    const scale = Math.min(document.documentElement.clientWidth / WIDTH, document.documentElement.clientHeight / HEIGHT);
    root.style.setProperty('--scale', String(scale));
  }

  applyScale();
  window.addEventListener('resize', applyScale);

  // ---------------------------------------------------------------- Anti-marquage

  // Toutes les 10 minutes, tout le contenu se décale très légèrement (±4 px).
  window.setInterval(() => {
    const offset = () => `${Math.round(Math.random() * 8 - 4)}px`;
    root.style.setProperty('--shift-x', offset());
    root.style.setProperty('--shift-y', offset());
  }, 10 * 60_000);

  // ---------------------------------------------------------------- Rechargement de nuit

  // Chaque nuit à 4 h (heure de Paris), rechargement complet pour éviter les fuites de mémoire.
  // On vérifie d'abord que la page répond : sans réseau, mieux vaut garder l'écran actuel.
  const loadedAt = Date.now();
  const parisHour = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: 'numeric', hourCycle: 'h23' });

  window.setInterval(async () => {
    if (Number(parisHour.format(new Date())) !== 4 || Date.now() - loadedAt < 60 * 60_000) return;
    try {
      const response = await fetch(window.location.href, { method: 'HEAD', cache: 'no-store' });
      if (response.ok) window.location.reload();
    } catch {
      // Réseau indisponible : nouvel essai dans une minute, jusqu'à 5 h.
    }
  }, 60_000);

  // ---------------------------------------------------------------- Zones

  const config = await EcranCore.loadConfig();

  document.documentElement.classList.toggle('ecran-video-off', !config.afficherVideo);
  if (!config.afficherVideo) {
    // Trou dans le fond, à l'emplacement exact de la zone vidéo (coordonnées du canevas).
    root.style.setProperty('--hole-left', `${videoZone.offsetLeft}px`);
    root.style.setProperty('--hole-top', `${videoZone.offsetTop}px`);
    root.style.setProperty('--hole-right', `${videoZone.offsetLeft + videoZone.offsetWidth}px`);
    root.style.setProperty('--hole-bottom', `${videoZone.offsetTop + videoZone.offsetHeight}px`);
  }

  createHeader(document.getElementById('zone-header'), { accueil: config.accueil });

  createVideoPlayer(videoZone, {
    videos: config.videos,
    enabled: config.afficherVideo,
    accueil: config.accueil,
  });

  const weather = createWeatherCard(document.getElementById('zone-weather'), {
    forecastMode: config.previsionsMeteo,
  });
  const transport = createTransportCard(document.getElementById('zone-transport'));
  const ticker = createNewsTicker(document.getElementById('zone-ticker'), {
    messages: config.messagesInternes,
    newsSeconds: config.dureeActusSecondes,
    messageSeconds: config.dureeMessageSecondes,
    accueil: config.accueil,
  });

  EcranCore.startFeed({
    name: 'meteo',
    load: WeatherService.getBezonsWeather,
    intervalMs: 10 * 60_000,
    retryMs: 2 * 60_000,
    onUpdate: weather.update,
  });
  EcranCore.startFeed({
    name: 'transport',
    load: TransportService.getT2Status,
    intervalMs: 5 * 60_000,
    retryMs: 2 * 60_000,
    onUpdate: transport.update,
  });
  EcranCore.startFeed({
    name: 'actus',
    load: NewsService.getFrenchNews,
    intervalMs: 15 * 60_000,
    retryMs: 2 * 60_000,
    onUpdate: ticker.update,
  });

  // Décompte des minutes du T2 et indicateurs « mise à jour il y a X min ».
  window.setInterval(() => {
    transport.refresh();
    weather.refresh();
    ticker.refresh();
  }, 10_000);

  // Accès pour le débogage depuis la console du lecteur.
  window.Ecran = { config, weather, transport, ticker };
})();
