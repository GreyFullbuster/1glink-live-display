import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'meteo',
    loadComponent: () =>
      import('./pages/weather/weather-page.component').then((m) => m.WeatherPageComponent),
  },
  {
    path: 'social',
    loadComponent: () =>
      import('./pages/social/social-page.component').then((m) => m.SocialPageComponent),
  },
  {
    path: 'digi-news',
    loadComponent: () =>
      import('./pages/digi-news/digi-news-page.component').then((m) => m.DigiNewsPageComponent),
  },
  {
    path: 'transport',
    loadComponent: () =>
      import('./pages/transport/transport-page.component').then((m) => m.TransportPageComponent),
  },
  { path: '', pathMatch: 'full', redirectTo: 'meteo' },
  { path: '**', redirectTo: 'meteo' },
];
