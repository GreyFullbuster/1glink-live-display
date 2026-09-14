import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface TransportDeparture {
  destination: string;
  expectedAt: string;
  aimedAt: string | null;
  vehicleAtStop: boolean;
  status: string | null;
}

export interface TransportIncident {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface TransportData {
  configured: boolean;
  departures: TransportDeparture[];
  incidents: TransportIncident[];
  updatedAt: string;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class TransportService {
  private readonly http = inject(HttpClient);

  getT2Status(): Observable<TransportData> {
    return this.http.get<TransportData>('/api/transport');
  }
}
