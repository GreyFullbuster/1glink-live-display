'use strict';

/**
 * Zone 2 : playlist de vidéos MP4 (H.264) en boucle, sans son.
 * Une vidéo qui échoue (codec, 404, blocage) est sautée sans message.
 * Si aucune vidéo n'est lisible, un visuel de marque s'affiche et la playlist est retentée
 * toutes les 5 minutes : la zone n'est jamais vide.
 * enabled = false (?video=off) : zone transparente, pour une vidéo Xibo placée en dessous.
 */
function createVideoPlayer(zone, { videos, enabled, accueil }) {
  if (!enabled) {
    zone.classList.add('ecran-video--off');
    zone.setAttribute('aria-hidden', 'true');
    return;
  }

  const RETRY_ALL_MS = 5 * 60_000;
  const STALL_MS = 30_000;
  const playlist = videos.map((url) => safeUrl(url)).filter((url) => url !== '#');

  zone.innerHTML = `
    <video muted autoplay playsinline preload="auto" disablepictureinpicture></video>
    <div class="ecran-video__fallback">
      <img src="assets/brand/logo-1glink.webp" alt="" width="250" height="86" />
      ${accueil ? `<p>${escapeHtml(accueil)}</p>` : ''}
    </div>`;

  const video = zone.querySelector('video');
  video.muted = true; // la propriété, pas seulement l'attribut : condition de la lecture automatique

  let index = -1;
  let attempt = 0;
  let failedAttempt = 0;
  let failuresInRow = 0;
  let lastProgressAt = Date.now();
  let retryTimer = 0;

  const showFallback = (visible) => zone.classList.toggle('ecran-video--fallback', visible);

  function playNext() {
    window.clearTimeout(retryTimer);

    // Toute la playlist a échoué d'affilée : visuel de marque, puis nouvel essai plus tard.
    if (!playlist.length || failuresInRow >= playlist.length) {
      showFallback(true);
      video.classList.remove('is-playing');
      video.removeAttribute('src');
      video.load();
      failuresInRow = 0;
      if (playlist.length) retryTimer = window.setTimeout(playNext, RETRY_ALL_MS);
      return;
    }

    index = (index + 1) % playlist.length;
    const id = ++attempt;
    lastProgressAt = Date.now();
    video.classList.remove('is-playing');
    video.src = playlist[index];
    const playing = video.play();
    if (playing) playing.catch((error) => {
      // AbortError : une autre vidéo a été chargée entre-temps, ce n'est pas un échec.
      if (error?.name !== 'AbortError') fail(id);
    });
  }

  function fail(id) {
    if (id !== attempt || id === failedAttempt) return;
    failedAttempt = id;
    failuresInRow += 1;
    playNext();
  }

  video.addEventListener('playing', () => {
    failuresInRow = 0;
    lastProgressAt = Date.now();
    video.classList.add('is-playing');
    showFallback(false);
  });
  video.addEventListener('timeupdate', () => {
    lastProgressAt = Date.now();
  });
  video.addEventListener('ended', () => playNext());
  video.addEventListener('error', () => fail(attempt));

  // Vidéo bloquée (réseau, décodeur) : on passe à la suivante.
  window.setInterval(() => {
    if (video.getAttribute('src') && Date.now() - lastProgressAt > STALL_MS) fail(attempt);
  }, 10_000);

  playNext();
}
