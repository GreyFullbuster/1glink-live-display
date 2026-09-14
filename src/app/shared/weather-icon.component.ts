import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { WeatherIconKind } from '../core/weather.service';

@Component({
  selector: 'app-weather-icon',
  standalone: true,
  template: `
    <svg viewBox="0 0 64 64" role="img" [attr.aria-label]="label()">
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

      @switch (kind()) {
        @case ('sun') {
          <g class="sun">
            <circle cx="32" cy="32" r="11" />
            <path d="M32 6v7M32 51v7M6 32h7M51 32h7M13.6 13.6l5 5M45.4 45.4l5 5M50.4 13.6l-5 5M18.6 45.4l-5 5" />
          </g>
        }
        @case ('partly-cloudy') {
          <g class="sun sun--small">
            <circle cx="24" cy="23" r="8" />
            <path d="M24 8v5M9 23h5M13.5 12.5l3.5 3.5M34.5 12.5 31 16" />
          </g>
          <path class="cloud cloud--fill" d="M18 48h29a9 9 0 0 0 .7-18A14 14 0 0 0 21 32.5 8 8 0 0 0 18 48Z" />
        }
        @case ('cloud') {
          <path class="cloud cloud--back" d="M12 39h28a8 8 0 0 0 .7-16A13 13 0 0 0 16 25.5 7 7 0 0 0 12 39Z" />
          <path class="cloud cloud--fill" d="M21 51h28a8 8 0 0 0 .7-16A13 13 0 0 0 25 37.5 7 7 0 0 0 21 51Z" />
        }
        @case ('fog') {
          <path class="cloud cloud--fill" d="M17 38h30a8 8 0 0 0 .7-16A13 13 0 0 0 22 24.5 7 7 0 0 0 17 38Z" />
          <path class="detail" d="M13 46h38M18 53h28" />
        }
        @case ('drizzle') {
          <path class="cloud cloud--fill" d="M16 37h32a9 9 0 0 0 .7-18A14 14 0 0 0 21 21.5 8 8 0 0 0 16 37Z" />
          <path class="rain rain--soft" d="m23 44-2 5M34 44l-2 5M45 44l-2 5" />
        }
        @case ('rain') {
          <path class="cloud cloud--fill" d="M16 35h32a9 9 0 0 0 .7-18A14 14 0 0 0 21 19.5 8 8 0 0 0 16 35Z" />
          <path class="rain" d="m22 42-3 8M34 42l-3 8M46 42l-3 8" />
        }
        @case ('snow') {
          <path class="cloud cloud--fill" d="M16 34h32a9 9 0 0 0 .7-18A14 14 0 0 0 21 18.5 8 8 0 0 0 16 34Z" />
          <path class="snow" d="M20 43v10M15.7 45.5l8.6 5M24.3 45.5l-8.6 5M44 43v10M39.7 45.5l8.6 5M48.3 45.5l-8.6 5" />
        }
        @case ('storm') {
          <path class="cloud cloud--fill" d="M15 34h34a9 9 0 0 0 .7-18A14 14 0 0 0 21 18.5 8 8 0 0 0 15 34Z" />
          <path class="bolt" d="M35 38 25 51h8l-3 9 11-14h-8l2-8Z" />
        }
        @default {
          <circle class="unknown" cx="32" cy="32" r="18" />
          <path class="detail" d="M32 20v13l8 5" />
        }
      }
    </svg>
  `,
  styles: `
    :host { display: block; width: 100%; aspect-ratio: 1; }
    svg { display: block; width: 100%; height: 100%; overflow: visible; }
    path, circle { vector-effect: non-scaling-stroke; }
    .sun circle { fill: url(#sun-fill); stroke: #ffc95c; stroke-width: 1.5; }
    .sun path { fill: none; stroke: #ffc95c; stroke-width: 3; stroke-linecap: round; }
    .sun--small { opacity: 0.95; }
    .cloud { stroke: url(#sky-stroke); stroke-width: 2; stroke-linejoin: round; }
    .cloud--fill { fill: rgba(239, 246, 255, 0.94); }
    .cloud--back { fill: rgba(114, 123, 150, 0.3); opacity: 0.7; }
    .detail { fill: none; stroke: url(#sky-stroke); stroke-width: 3; stroke-linecap: round; }
    .rain { fill: none; stroke: #20d7e8; stroke-width: 3.5; stroke-linecap: round; }
    .rain--soft { stroke-width: 2.5; opacity: 0.8; }
    .snow { fill: none; stroke: #b7f7ff; stroke-width: 2; stroke-linecap: round; }
    .bolt { fill: #ffc95c; stroke: #ffc95c; stroke-linejoin: round; }
    .unknown { fill: rgba(32, 215, 232, 0.08); stroke: url(#sky-stroke); stroke-width: 2; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeatherIconComponent {
  readonly kind = input.required<WeatherIconKind>();
  readonly label = input('Conditions météo');
}
