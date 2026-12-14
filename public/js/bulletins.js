'use strict';

// Un seul minuteur pour les titres, les communications et les alertes.
// Un rafraîchissement du flux laisse finir le texte déjà à l'écran.
function createBulletins(config) {
  const box = document.getElementById('story');
  const topic = document.getElementById('topic');
  const strip = box.parentElement;
  const messages = config.messagesInternes;
  let nextArticle = () => null;
  let alerts = [];
  let elapsed = 0;
  let messageIndex = 0;
  let alertIndex = 0;
  let alertDue = false;
  let current = '';
  let timer;
  let repaginate;

  function selectEntry() {
    if (alerts.length && alertDue) {
      alertDue = false;
      const item = alerts[alertIndex % alerts.length];
      alertIndex++;
      return { type: 'alert', label: 'Info T2', text: incidentText(item), severity: item.severity };
    }
    alertDue = alerts.length > 0;
    const pause = elapsed >= config.dureeActusSecondes * 1000 && messages.length > 0;
    const article = pause ? null : nextArticle();
    if (!article) {
      elapsed = 0;
      if (messages.length) {
        const text = messages[messageIndex++ % messages.length];
        return { type: 'message', label: '1G-Link', text };
      }
      return { type: 'waiting', label: 'Actualités', text: 'Actualités momentanément indisponibles.' };
    }
    return { type: 'news', label: article.label, text: article.title, article };
  }

  function play() {
    clearTimeout(timer);
    const entry = selectEntry();
    const hasCode = showArticleCode(entry.article?.url);
    const pages = readingPages(box, entry.text);
    const minimum = entry.type === 'message' ? config.dureeMessageSecondes * 1000 : hasCode ? 18_000 : 12_000;
    current = entry.type;
    const source = entry.article?.source || '';
    const stale = entry.article ? staleText(entry.article.meta, entry.article.press ? 10 : 25) : '';
    strip.dataset.severity = entry.severity || '';
    topic.setAttribute('aria-label', [entry.label, source, stale].filter(Boolean).join(' · '));
    let position = 0;
    let duration = 0;
    function nextPage(resizing = false) {
      const text = pages[position++];
      duration = readingTime(text, minimum);
      if (entry.article?.publicUnavailable) elapsed = config.dureeActusSecondes * 1000;
      else if (entry.type === 'news') elapsed += duration;
      const page = pages.length > 1 ? position + ' / ' + pages.length : '';
      const detail = [source, page].filter(Boolean).join(' · ');
      topic.textContent = entry.label;
      if (detail) {
        const note = document.createElement('small');
        note.textContent = detail;
        topic.replaceChildren(entry.label, note);
      }
      if (stale) {
        const note = document.createElement('small');
        note.textContent = stale;
        topic.append(note);
      }
      if (resizing) {
        box.firstElementChild.textContent = text;
      } else {
        if (box.firstElementChild && box.firstElementChild.textContent !== text) heading.classList.add('reveal');
        displayText(box, text);
      }
      timer = setTimeout(position < pages.length ? nextPage : play, duration);
    }
    // Au passage en plein écran, garder la page en cours et redistribuer la suite.
    repaginate = () => {
      const start = position - 1;
      const rest = readingPages(box, pages.slice(start).join(' '));
      const unchanged = rest[0] === pages[start] && rest.length === pages.length - start;
      pages.splice(start, pages.length - start, ...rest);
      if (unchanged) return;
      clearTimeout(timer);
      if (entry.type === 'news') elapsed -= duration;
      position = start;
      nextPage(true);
    };
    nextPage();
  }

  window.addEventListener('resize', () => repaginate?.());
  const heading = strip.querySelector('.kicker');
  heading.addEventListener('animationend', () => heading.classList.remove('reveal'));
  timer = setTimeout(play, 4000);
  return {
    update(next) {
      nextArticle = next;
      if (!current || current === 'waiting') play();
    },
    setAlerts(incidents) {
      const next = incidents.filter(incidentText).sort((a, b) =>
        Number(b.severity === 'critical') - Number(a.severity === 'critical'));
      if (JSON.stringify(alerts) === JSON.stringify(next)) return;
      alerts = next;
      alertIndex = 0;
      alertDue = alerts.length > 0;
      if (alertDue || current === 'alert') play();
    },
  };
}
