import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

export interface TransportDeparture {
  destination: string;
  expectedAt: string;
  aimedAt: string | null;
  vehicleAtStop: boolean;
  status: string | null;
}

export interface TransportIncident {
  id: string;
  line: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface TransportData {
  configured: boolean;
  demo?: boolean;
  departures: TransportDeparture[];
  incidents: TransportIncident[];
  updatedAt: string;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class TransportService {
  private readonly http = inject(HttpClient);

  getT2Status(): Observable<TransportData> {
    if (new URLSearchParams(window.location.search).has('demo')) {
      return of(this.getDemoData());
    }

    return this.http.get<TransportData>('/api/transport');
  }

  private getDemoData(): TransportData {
    const minutesFromNow = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

    return {
      configured: true,
      demo: true,
      updatedAt: new Date().toISOString(),
      departures: [
        { destination: 'Porte de Versailles', expectedAt: minutesFromNow(3), aimedAt: null, vehicleAtStop: false, status: 'onTime' },
        { destination: 'Porte de Versailles', expectedAt: minutesFromNow(11), aimedAt: null, vehicleAtStop: false, status: 'onTime' },
        { destination: 'Porte de Versailles', expectedAt: minutesFromNow(19), aimedAt: null, vehicleAtStop: false, status: 'onTime' },
      ],
      incidents: [
        {
          id: 'demo-1',
          line: 'T2',
          title: 'Trafic perturbé',
          message: 'Un ralentissement est signalé entre La Défense et Suresnes Longchamp.',
          severity: 'warning',
        },
        {
          id: 'demo-2',
          line: 'T2',
          title: 'Station non desservie',
          message: 'À titre de démonstration, une seconde alerte défile automatiquement dans cette zone.',
          severity: 'critical',
        },
      ],
    };
  }
}
