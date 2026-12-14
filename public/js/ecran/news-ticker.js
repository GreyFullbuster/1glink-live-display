'use strict';

/**
 * Zone 5 : bandeau d'actualités digi-news, qui défile à vitesse constante (≈ 80 px/s).
 * Si la configuration contient des messages internes, ils s'intercalent :
 * actus pendant `newsSeconds`, puis un message pendant `messageSeconds` (ou le temps de le lire
 * en entier s'il défile), et ainsi de suite.
 * Animations réduites : un titre à la fois, sans défilement.
 */
function createNewsTicker(zone, { messages, newsSeconds, messageSeconds, accueil }) {
  const SPEED = 80; // px du canevas par seconde
  const FRESH_MS = 25 * 60_000; // rafraîchi toutes les 15 min : au-delà de 25, on l'indique
  const SINGLE_TITLE_MS = 8_000;

  zone.innerHTML = `
    <div class="ticker__label" data-slot="label">ACTUS</div>
    <div class="ticker__stage" data-slot="stage">
      <div class="ticker__news" data-slot="news"></div>
      <div class="ticker__message" data-slot="message"></div>
    </div>
    <div class="ticker__source" data-slot="source"></div>`;

  const label = zone.querySelector('[data-slot="label"]');
  const stage = zone.querySelector('[data-slot="stage"]');
  const newsSlot = zone.querySelector('[data-slot="news"]');
  const messageSlot = zone.querySelector('[data-slot="message"]');
  const sourceSlot = zone.querySelector('[data-slot="source"]');

  let titles = [];
  let meta = null;
  let titlesKey = null;
  let singleIndex = 0;

  /** Titres à afficher : les actus, ou le message d'accueil tant qu'il n'y en a aucune. */
  const items = () => (titles.length ? titles : [accueil || 'Bienvenue chez 1G-Link']);

  // ---------------------------------------------------------------- Défilement des actus

  function renderNews() {
    const list = items();
    const key = JSON.stringify(list);
    if (key === titlesKey) return;
    titlesKey = key;
    singleIndex = 0;

    if (EcranCore.reducedMotion.matches) {
      renderSingleTitle();
      return;
    }

    const unit = list
      .map((title) => `<span class="ticker__item">${escapeHtml(title)}</span><span class="ticker__sep" aria-hidden="true">•</span>`)
      .join('');
    const track = (content) => `
      <div class="ticker__track">
        <div class="ticker__group">${content}</div>
        <div class="ticker__group" aria-hidden="true">${content}</div>
      </div>`;

    EcranCore.swap(newsSlot, track(unit));

    // Peu de titres : on les répète pour qu'un groupe couvre toute la largeur, sans trou.
    const width = newsSlot.querySelector('.ticker__group').offsetWidth;
    if (width > 0 && width < stage.clientWidth) {
      setHtml(newsSlot, track(unit.repeat(Math.ceil(stage.clientWidth / width))));
    }
    updateSpeed();
  }

  /** Durée d'un tour = largeur d'un groupe / vitesse : la vitesse reste constante quel que soit le texte. */
  function updateSpeed() {
    const group = newsSlot.querySelector('.ticker__group');
    const track = newsSlot.querySelector('.ticker__track');
    if (group && track) track.style.animationDuration = `${Math.max(group.offsetWidth / SPEED, 1)}s`;
  }

  function renderSingleTitle() {
    const list = items();
    EcranCore.swap(newsSlot, `<p class="ticker__single">${escapeHtml(list[singleIndex % list.length])}</p>`);
  }

  if (EcranCore.reducedMotion.matches) {
    window.setInterval(() => {
      if (zone.classList.contains('ecran-ticker--message')) return;
      singleIndex += 1;
      renderSingleTitle();
    }, SINGLE_TITLE_MS);
  }

  // La police définitive peut changer la largeur du texte : on recalcule la vitesse une fois chargée.
  document.fonts?.ready.then(updateSpeed);

  // ---------------------------------------------------------------- Source

  function renderSource() {
    const source = titles.length ? '<span>Source : Service-Public.fr</span>' : '';
    setHtml(sourceSlot, `${source}${EcranCore.staleBadge(meta, FRESH_MS)}`);
    sourceSlot.hidden = !sourceSlot.innerHTML.trim();
  }

  // ---------------------------------------------------------------- Messages internes

  let messageIndex = -1;

  function showNews() {
    zone.classList.remove('ecran-ticker--message');
    label.textContent = 'ACTUS';
    window.setTimeout(showMessage, newsSeconds * 1000);
  }

  function showMessage() {
    messageIndex = (messageIndex + 1) % messages.length;
    messageSlot.innerHTML = `<p>${escapeHtml(messages[messageIndex])}</p>`;
    zone.classList.add('ecran-ticker--message');
    label.textContent = '1G-LINK';

    const text = messageSlot.firstElementChild;
    const scrollSeconds = EcranCore.scrollIfLong(messageSlot, text, SPEED);
    window.setTimeout(showNews, Math.max(messageSeconds, scrollSeconds) * 1000);
  }

  renderNews();
  renderSource();
  if (messages.length) window.setTimeout(showMessage, newsSeconds * 1000);

  return {
    update(articles, newMeta) {
      if (articles?.length) titles = articles.map((article) => article.title).filter(Boolean);
      meta = newMeta;
      renderNews();
      renderSource();
    },
    /** Actualise l'indicateur « mise à jour il y a X min ». */
    refresh: renderSource,
  };
}
