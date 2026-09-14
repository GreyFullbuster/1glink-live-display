import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, switchMap, timer } from 'rxjs';
import {
  TransportData,
  TransportDeparture,
  TransportService,
} from '../../core/transport.service';

@Component({
  selector: 'app-transport-page',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './transport-page.component.html',
  styleUrl: './transport-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransportPageComponent {
  private readonly transportService = inject(TransportService);
  private readonly destroyRef = inject(DestroyRef);

  readonly data = signal<TransportData | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly now = signal(new Date());

  constructor() {
    timer(0, 30_000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.now.set(new Date()));

    timer(0, 5 * 60_000)
      .pipe(
        switchMap(() =>
          this.transportService.getT2Status().pipe(
            catchError(() => {
              this.loading.set(false);
              this.error.set(true);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => {
        this.data.set(data);
        this.loading.set(false);
        this.error.set(false);
      });
  }

  departureLabel(departure: TransportDeparture): string {
    if (departure.vehicleAtStop) return 'À quai';

    const minutes = Math.ceil((new Date(departure.expectedAt).getTime() - this.now().getTime()) / 60_000);
    if (minutes <= 0) return 'Imminent';
    if (minutes >= 60) return new Date(departure.expectedAt).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${minutes} min`;
  }
}
