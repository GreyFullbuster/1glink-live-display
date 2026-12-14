'use strict';

// Petits utilitaires partagés par les écrans (aucune dépendance).

const LOCALE = 'fr-FR';

const timeFormatter = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' });
const integerFormatter = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** Heure au format HH:mm. */
function formatTime(value) {
  return timeFormatter.format(new Date(value));
}

/** Nombre arrondi à l'unité, au format français. */
function formatInteger(value) {
  return value == null || Number.isNaN(value) ? '' : integerFormatter.format(value);
}

/** Échappe une valeur avant de l'insérer dans du HTML. */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** N'accepte que les liens http(s), pour ne jamais injecter de `javascript:`. */
function safeUrl(value) {
  try {
    const url = new URL(value, window.location.href);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '#';
  } catch {
    return '#';
  }
}

/**
 * Remplace le contenu d'un élément seulement s'il a changé,
 * pour ne pas relancer les animations CSS à chaque rafraîchissement.
 * Renvoie true si le contenu a été remplacé.
 */
const renderedHtml = new WeakMap();
function setHtml(element, html) {
  if (renderedHtml.get(element) === html) return false;
  element.innerHTML = html;
  renderedHtml.set(element, html);
  return true;
}

/** Lance `task` tout de suite, puis toutes les `intervalMs` millisecondes. */
function every(intervalMs, task) {
  task();
  return window.setInterval(task, intervalMs);
}

/** Requête JSON qui échoue sur un statut HTTP d'erreur. */
async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
