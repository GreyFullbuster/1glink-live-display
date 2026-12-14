'use strict';

/**
 * Outils communs aux zones de l'écran tout-en-un : configuration, cache local,
 * rafraîchissement des données, fondu des mises à jour, défilement.
 */
const EcranCore = (function () {
  const params = new URLSearchParams(window.location.search);
  const demo = params.has('demo');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const CONFIG_URL = 'assets/ecran.config.json';

  const DEFAULT_CONFIG = {
    accueil: 'Bienvenue chez 1G-Link',
    videos: [],
    messagesInternes: [],
    afficherVideo: true,
    previsionsMeteo: 'heures',
    dureeActusSecondes: 30,
    dureeMessageSecondes: 10,
  };

  // ---------------------------------------------------------------- Cache local

  // Les données de démonstration ne doivent jamais remplacer les vraies dans le cache.
  const prefix = demo ? 'ecran-demo:' : 'ecran:';

  const store = {
    load(key) {
      try {
        const raw = window.localStorage.getItem(prefix + key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },
    save(key, data) {
      try {
        window.localStorage.setItem(prefix + key, JSON.stringify({ savedAt: Date.now(), data }));
      } catch {
        // Stockage plein ou désactivé : l'écran continue sans cache.
      }
    },
  };

  // ---------------------------------------------------------------- Configuration

  /** Lit assets/ecran.config.json ; en cas d'échec, la dernière configuration lue, sinon les valeurs par défaut. */
  async function loadConfig() {
    let config;
    try {
      const response = await fetch(CONFIG_URL, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      config = normalizeConfig(await response.json());
      store.save('config', config);
    } catch (error) {
      console.warn('Configuration de l’écran indisponible, valeurs précédentes utilisées.', error);
      config = normalizeConfig(store.load('config')?.data ?? {});
    }

    // ?video=off l'emporte sur la configuration.
    if (params.get('video') === 'off') config.afficherVideo = false;
    return config;
  }

  function normalizeConfig(raw) {
    const text = (value, fallback) => (typeof value === 'string' ? value.trim() : fallback);
    const list = (value) => (Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item.trim()) : []);
    const seconds = (value, fallback) => (Number.isFinite(value) && value >= 3 ? value : fallback);

    return {
      accueil: text(raw.accueil, DEFAULT_CONFIG.accueil),
      videos: list(raw.videos),
      messagesInternes: list(raw.messagesInternes).map((message) => message.trim()),
      afficherVideo: raw.afficherVideo !== false,
      previsionsMeteo: raw.previsionsMeteo === 'jours' ? 'jours' : 'heures',
      dureeActusSecondes: seconds(raw.dureeActusSecondes, DEFAULT_CONFIG.dureeActusSecondes),
      dureeMessageSecondes: seconds(raw.dureeMessageSecondes, DEFAULT_CONFIG.dureeMessageSecondes),
    };
  }

  // ---------------------------------------------------------------- Données

  /**
   * Charge une source de données tout de suite puis toutes les `intervalMs`, en réessayant
   * plus tôt (`retryMs`) après un échec. Les dernières données reçues restent affichées
   * (cache local), avec leur date : onUpdate(data, { savedAt, failing }).
   */
  function startFeed({ name, load, intervalMs, retryMs, onUpdate }) {
    let last = store.load(name);
    if (last) onUpdate(last.data, { savedAt: last.savedAt, failing: false });

    async function refresh() {
      let delay = intervalMs;
      try {
        const data = await load();
        store.save(name, data);
        last = { savedAt: Date.now(), data };
        onUpdate(data, { savedAt: last.savedAt, failing: false });
      } catch (error) {
        console.warn(`Mise à jour « ${name} » impossible, dernières données conservées.`, error);
        onUpdate(last?.data ?? null, { savedAt: last?.savedAt ?? null, failing: true });
        delay = Math.min(intervalMs, retryMs);
      }
      window.setTimeout(refresh, delay);
    }

    refresh();
  }

  /** « Mise à jour il y a 12 min » si les données datent de plus de `freshMs` ou si la dernière mise à jour a échoué. */
  function staleBadge(meta, freshMs) {
    if (!meta?.savedAt) return '';
    const age = Date.now() - meta.savedAt;
    if (!meta.failing && age < freshMs) return '';

    const minutes = Math.max(1, Math.round(age / 60_000));
    const label = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
    return `<span class="stale-badge">Mise à jour il y a ${label}</span>`;
  }

  // ---------------------------------------------------------------- Rendu

  /**
   * Remplace le contenu d'un élément s'il a changé, avec un fondu de 300 ms
   * (sauf au premier affichage et si les animations sont réduites).
   */
  function swap(element, html) {
    const first = !element.hasAttribute('data-filled');
    if (!setHtml(element, html)) return false;
    element.setAttribute('data-filled', '');
    if (!first && !reducedMotion.matches && element.animate) {
      element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
    }
    return true;
  }

  /**
   * Fait défiler `text` dans `box` s'il est plus large qu'elle, à `speed` px/s.
   * Renvoie la durée d'un passage complet en secondes (0 si le texte tient).
   */
  function scrollIfLong(box, text, speed = 80) {
    if (text.scrollWidth <= box.clientWidth + 1 || reducedMotion.matches) return 0;

    // Deux copies côte à côte : le début reste lisible et la boucle se fait sans trou.
    const content = text.innerHTML;
    text.innerHTML = `<span class="ecran-scroll__copy">${content}</span><span class="ecran-scroll__copy" aria-hidden="true">${content}</span>`;
    text.classList.add('ecran-scroll');
    const seconds = text.firstElementChild.offsetWidth / speed;
    text.style.animationDuration = `${seconds}s`;
    return seconds;
  }

  return { demo, reducedMotion, loadConfig, startFeed, staleBadge, swap, scrollIfLong };
})();
