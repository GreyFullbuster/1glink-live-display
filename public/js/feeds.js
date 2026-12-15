'use strict';

const Feeds = (function () {
  const params = new URLSearchParams(window.location.search);

  const CONFIG_URL = 'assets/ecran.config.json';

  const DEFAULT_CONFIG = {
    accueil: 'Bienvenue chez 1G-Link',
    videos: [],
    dureeAccueilSecondes: 15,
    messagesInternes: [],
    afficherVideo: true,
    sourcesPresse: ['tech', 'economie', 'bfmtv'],
    dureeActusSecondes: 45,
    dureeMessageSecondes: 10,
  };

  // ---------------------------------------------------------------- Cache local

  const prefix = 'ecran:';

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
  async function readConfig() {
    if (location.protocol === 'file:') return normalizeConfig({ videos: ['assets/videos/lunch-learn-octobre-rose.mp4'] });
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

    return config;
  }

  async function loadConfig() {
    const config = await readConfig();
    if (params.get('video') === 'off') config.afficherVideo = false;
    if (params.get('video') === 'preview') {
      config.afficherVideo = true;
      config.dureeAccueilSecondes = 4;
    }
    return config;
  }

  function normalizeConfig(raw) {
    const text = (value, fallback) => (typeof value === 'string' ? value.trim() : fallback);
    const list = (value) => (Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item.trim()) : []);
    const seconds = (value, fallback) => (Number.isFinite(value) && value >= 3 ? value : fallback);

    return {
      accueil: text(raw.accueil, DEFAULT_CONFIG.accueil),
      evenement: raw.evenement,
      videos: Array.isArray(raw.videos) ? raw.videos : [],
      dureeAccueilSecondes: seconds(raw.dureeAccueilSecondes, DEFAULT_CONFIG.dureeAccueilSecondes),
      messagesInternes: list(raw.messagesInternes).map((message) => message.trim()),
      afficherVideo: raw.afficherVideo !== false,
      sourcesPresse: Array.isArray(raw.sourcesPresse) ? list(raw.sourcesPresse) : DEFAULT_CONFIG.sourcesPresse,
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

  return { loadConfig, startFeed };
})();
