'use strict';

// Une entrée simple reste valable toute la journée. Les créneaux sont en heure de Paris.
function mediaEntry(value) {
  const item = typeof value === 'string' ? { src: value } : value;
  if (typeof item?.src !== 'string' || !item.src.trim()) return null;
  const localVideo = location.protocol === 'file:' && /^assets\/videos\/[\w-]+\.(mp4|webm)$/i.test(item.src);
  const src = localVideo ? item.src : safeUrl(item.src);
  if (src === '#') return null;
  const { debut, fin } = item;
  if (debut == null && fin == null) return { src };
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!time.test(debut) || !time.test(fin) || debut === fin) return null;
  return { src, debut, fin };
}

function inSlot({ debut, fin }, time) {
  if (!debut) return true;
  return debut < fin ? time >= debut && time < fin : time >= debut || time < fin;
}

async function startMedia(config) {
  if (!config.afficherVideo) {
    document.documentElement.classList.add('external');
    return;
  }
  const playlist = config.videos.map(mediaEntry).filter(Boolean);
  if (!playlist.length) return;

  const stage = document.querySelector('.reception');
  const projection = stage.querySelector('.projection');
  const video = projection.querySelector('video');
  const welcome = stage.querySelector('.welcome');
  const welcomeMs = config.dureeAccueilSecondes * 1000;
  video.muted = true;

  // Un seul cycle, même quand les flèches interrompent un chargement ou un fondu.
  let command = '';
  let interrupt;
  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    if (event.repeat) return;
    command = event.key === 'ArrowRight' ? 'next' : 'home';
    interrupt?.();
  });

  function waitAtHome(ms) {
    return new Promise((resolve) => {
      const timer = setTimeout(done, ms);
      function done() {
        clearTimeout(timer);
        interrupt = null;
        resolve();
      }
      interrupt = done;
    });
  }

  // Attendre la fin du volet CSS, sans imposer de délai en mode mouvement réduit.
  async function reveal(visible) {
    stage.classList.toggle('show-media', visible);
    welcome.setAttribute('aria-hidden', String(visible));
    projection.setAttribute('aria-hidden', String(!visible));
    const motions = [projection, ...welcome.children].flatMap((node) => node.getAnimations?.() || []);
    await Promise.allSettled(motions.map((motion) => motion.finished));
  }

  function playClip(item) {
    return new Promise((resolve) => {
      let finished = false;
      let stalled;

      function watch() {
        clearTimeout(stalled);
        stalled = setTimeout(() => finish(false), 30_000);
      }

      async function finish(completed) {
        if (finished) return;
        finished = true;
        interrupt = null;
        clearTimeout(stalled);
        video.oncanplay = video.onerror = video.onended = video.ontimeupdate = null;
        video.pause();
        // La dernière image reste sous le volet jusqu'au retour complet du texte.
        const shown = stage.classList.contains('show-media');
        if (shown) await reveal(false);
        video.removeAttribute('src');
        video.load();
        resolve(completed || shown);
      }

      interrupt = () => finish(false);
      video.onerror = () => {
        console.warn('Vidéo indisponible', video.error?.message);
        finish(false);
      };
      video.onended = () => finish(true);
      video.ontimeupdate = () => { if (!video.paused) watch(); };
      video.oncanplay = async () => {
        video.oncanplay = null;
        if (!inSlot(item, parisClock.format(Date.now()))) return finish(false);
        // Ouvrir sur la première image décodée et conserver tout le début du film.
        await reveal(true);
        if (!finished) video.play().catch((error) => {
          if (finished) return;
          console.warn('Lecture vidéo impossible', error.message);
          finish(false);
        });
      };
      watch();
      video.src = item.src;
    });
  }

  let index = 0;
  let waitMs = welcomeMs;
  while (true) {
    if (!command) await waitAtHome(waitMs);
    if (command === 'home') {
      command = '';
      waitMs = welcomeMs;
      continue;
    }
    command = '';
    let attempted = false;
    let displayed = false;
    for (let count = 0; count < playlist.length; count++) {
      const item = playlist[index];
      index = (index + 1) % playlist.length;
      if (!inSlot(item, parisClock.format(Date.now()))) continue;
      attempted = true;
      displayed = await playClip(item);
      if (displayed || command) break;
    }
    // Aucune requête hors créneau. Après un tour en échec, espacer les tentatives.
    const nextMinute = 60_000 - (Date.now() % 60_000);
    waitMs = displayed ? welcomeMs : (attempted ? 300_000 : nextMinute);
  }
}
