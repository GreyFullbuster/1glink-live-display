import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

interface OpenMeteoResponse {
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    is_day: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
    precipitation_probability: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
    precipitation_probability_max: number[];
  };
}

export interface HourForecast {
  time: Date;
  temperature: number;
  rainProbability: number;
  icon: WeatherIconKind;
  label: string;
}

export interface WeatherViewModel {
  updatedAt: Date;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  precipitation: number;
  windSpeed: number;
  windDirection: string;
  isDay: boolean;
  condition: string;
  icon: WeatherIconKind;
  max: number;
  min: number;
  rainProbabilityMax: number;
  sunrise: Date;
  sunset: Date;
  hourly: HourForecast[];
}

export type WeatherIconKind =
  | 'sun'
  | 'partly-cloudy'
  | 'cloud'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm'
  | 'unknown';

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = 'https://api.open-meteo.com/v1/forecast';

  // Centre de Bezons. Pas besoin de géolocalisation côté navigateur.
  private readonly latitude = 48.9333;
  private readonly longitude = 2.2167;

  getBezonsWeather(): Observable<WeatherViewModel> {
    const params = new HttpParams()
      .set('latitude', this.latitude)
      .set('longitude', this.longitude)
      .set(
        'current',
        'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day',
      )
      .set('hourly', 'temperature_2m,weather_code,precipitation_probability')
      .set(
        'daily',
        'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max',
      )
      .set('timezone', 'Europe/Paris')
      .set('forecast_days', 3);

    return this.http
      .get<OpenMeteoResponse>(this.endpoint, { params })
      .pipe(map((data) => this.toViewModel(data)));
  }

  private toViewModel(data: OpenMeteoResponse): WeatherViewModel {
    const startIndex = Math.max(
      0,
      data.hourly.time.findIndex((time) => time >= data.current.time),
    );

    const hourly = data.hourly.time
      .slice(startIndex, startIndex + 8)
      .map((time, offset) => {
        const index = startIndex + offset;
        const weather = this.getWeatherMeta(data.hourly.weather_code[index]);

        return {
          time: new Date(time),
          temperature: data.hourly.temperature_2m[index],
          rainProbability: data.hourly.precipitation_probability[index],
          icon: weather.icon,
          label: weather.label,
        };
      });

    const currentWeather = this.getWeatherMeta(data.current.weather_code);

    return {
      updatedAt: new Date(data.current.time),
      temperature: data.current.temperature_2m,
      apparentTemperature: data.current.apparent_temperature,
      humidity: data.current.relative_humidity_2m,
      precipitation: data.current.precipitation,
      windSpeed: data.current.wind_speed_10m,
      windDirection: this.getWindDirection(data.current.wind_direction_10m),
      isDay: data.current.is_day === 1,
      condition: currentWeather.label,
      icon: currentWeather.icon,
      max: data.daily.temperature_2m_max[0],
      min: data.daily.temperature_2m_min[0],
      rainProbabilityMax: data.daily.precipitation_probability_max[0],
      sunrise: new Date(data.daily.sunrise[0]),
      sunset: new Date(data.daily.sunset[0]),
      hourly,
    };
  }

  private getWeatherMeta(code: number): { label: string; icon: WeatherIconKind } {
    if (code === 0) return { label: 'Ciel dégagé', icon: 'sun' };
    if ([1, 2].includes(code)) return { label: 'Éclaircies', icon: 'partly-cloudy' };
    if (code === 3) return { label: 'Couvert', icon: 'cloud' };
    if ([45, 48].includes(code)) return { label: 'Brouillard', icon: 'fog' };
    if ([51, 53, 55, 56, 57].includes(code)) return { label: 'Bruine', icon: 'drizzle' };
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: 'Pluie', icon: 'rain' };
    if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Neige', icon: 'snow' };
    if ([95, 96, 99].includes(code)) return { label: 'Orage', icon: 'storm' };
    return { label: 'Variable', icon: 'unknown' };
  }

  private getWindDirection(degrees: number): string {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    return directions[Math.round(degrees / 45) % 8];
  }
}
