import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { timer, switchMap } from 'rxjs';
import { WeatherService, WeatherViewModel } from '../../core/weather.service';

@Component({
  selector: 'app-weather-page',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  templateUrl: './weather-page.component.html',
  styleUrl: './weather-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeatherPageComponent {
  private readonly weatherService = inject(WeatherService);
  private readonly destroyRef = inject(DestroyRef);

  readonly weather = signal<WeatherViewModel | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly now = signal(new Date());

  constructor() {
    timer(0, 60_000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.now.set(new Date()));

    timer(0, 10 * 60_000)
      .pipe(
        switchMap(() => this.weatherService.getBezonsWeather()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (weather) => {
          this.weather.set(weather);
          this.loading.set(false);
          this.error.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.error.set(true);
        },
      });
  }
}
