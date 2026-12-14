'use strict';

/**
 * Icônes météo en SVG (styles dans css/weather-icon.css). Partagé par /meteo et /ecran.
 * kind : sun, partly-cloudy, cloud, fog, drizzle, rain, snow, storm ou unknown
 * (valeurs `icon` renvoyées par WeatherService).
 */
const WEATHER_ICON_SHAPES = {
  sun: `
    <g class="sun">
      <circle cx="32" cy="32" r="11" />
      <path d="M32 6v7M32 51v7M6 32h7M51 32h7M13.6 13.6l5 5M45.4 45.4l5 5M50.4 13.6l-5 5M18.6 45.4l-5 5" />
    </g>`,
  'partly-cloudy': `
    <g class="sun sun--small">
      <circle cx="24" cy="23" r="8" />
      <path d="M24 8v5M9 23h5M13.5 12.5l3.5 3.5M34.5 12.5 31 16" />
    </g>
    <path class="cloud cloud--fill" d="M18 48h29a9 9 0 0 0 .7-18A14 14 0 0 0 21 32.5 8 8 0 0 0 18 48Z" />`,
  cloud: `
    <path class="cloud cloud--back" d="M12 39h28a8 8 0 0 0 .7-16A13 13 0 0 0 16 25.5 7 7 0 0 0 12 39Z" />
    <path class="cloud cloud--fill" d="M21 51h28a8 8 0 0 0 .7-16A13 13 0 0 0 25 37.5 7 7 0 0 0 21 51Z" />`,
  fog: `
    <path class="cloud cloud--fill" d="M17 38h30a8 8 0 0 0 .7-16A13 13 0 0 0 22 24.5 7 7 0 0 0 17 38Z" />
    <path class="detail" d="M13 46h38M18 53h28" />`,
  drizzle: `
    <path class="cloud cloud--fill" d="M16 37h32a9 9 0 0 0 .7-18A14 14 0 0 0 21 21.5 8 8 0 0 0 16 37Z" />
    <path class="rain rain--soft" d="m23 44-2 5M34 44l-2 5M45 44l-2 5" />`,
  rain: `
    <path class="cloud cloud--fill" d="M16 35h32a9 9 0 0 0 .7-18A14 14 0 0 0 21 19.5 8 8 0 0 0 16 35Z" />
    <path class="rain" d="m22 42-3 8M34 42l-3 8M46 42l-3 8" />`,
  snow: `
    <path class="cloud cloud--fill" d="M16 34h32a9 9 0 0 0 .7-18A14 14 0 0 0 21 18.5 8 8 0 0 0 16 34Z" />
    <path class="snow" d="M20 43v10M15.7 45.5l8.6 5M24.3 45.5l-8.6 5M44 43v10M39.7 45.5l8.6 5M48.3 45.5l-8.6 5" />`,
  storm: `
    <path class="cloud cloud--fill" d="M15 34h34a9 9 0 0 0 .7-18A14 14 0 0 0 21 18.5 8 8 0 0 0 15 34Z" />
    <path class="bolt" d="M35 38 25 51h8l-3 9 11-14h-8l2-8Z" />`,
  unknown: `
    <circle class="unknown" cx="32" cy="32" r="18" />
    <path class="detail" d="M32 20v13l8 5" />`,
};

function weatherIcon(kind, label = 'Conditions météo', extraClass = '') {
  const shape = WEATHER_ICON_SHAPES[kind] ?? WEATHER_ICON_SHAPES.unknown;

  return `
    <span class="weather-icon weather-icon--${escapeHtml(kind in WEATHER_ICON_SHAPES ? kind : 'unknown')} ${extraClass}">
      <svg viewBox="0 0 64 64" role="img" aria-label="${escapeHtml(label)}">
        <defs>
          <linearGradient id="sky-stroke" x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
            <stop stop-color="#20d7e8" />
            <stop offset="1" stop-color="#7a1cf0" />
          </linearGradient>
          <linearGradient id="sun-fill" x1="20" y1="16" x2="45" y2="48" gradientUnits="userSpaceOnUse">
            <stop stop-color="#fff3a3" />
            <stop offset="1" stop-color="#ffc95c" />
          </linearGradient>
        </defs>
        ${shape}
      </svg>
    </span>`;
}
