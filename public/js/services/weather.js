'use strict';

/**
 * Météo de Bezons (Open-Meteo, sans clé API). Partagé par /meteo et /ecran.
 * Ajouter ?demo à l'URL de la page renvoie des données fictives, sans réseau.
 */
const WeatherService = (function () {
  const ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
  // Centre de Bezons. Pas besoin de géolocalisation côté navigateur.
  const LATITUDE = 48.9333;
  const LONGITUDE = 2.2167;

  async function getBezonsWeather() {
    if (new URLSearchParams(window.location.search).has('demo')) {
      return getDemoWeather();
    }

    const params = new URLSearchParams({
      latitude: LATITUDE,
      longitude: LONGITUDE,
      current:
        'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day',
      hourly: 'temperature_2m,weather_code,precipitation_probability',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max',
      timezone: 'Europe/Paris',
      forecast_days: 3,
    });

    return toViewModel(await fetchJson(`${ENDPOINT}?${params}`));
  }

  function toViewModel(data) {
    const startIndex = Math.max(0, data.hourly.time.findIndex((time) => time >= data.current.time));

    const hourly = data.hourly.time.slice(startIndex, startIndex + 8).map((time, offset) => {
      const index = startIndex + offset;
      const weather = getWeatherMeta(data.hourly.weather_code[index]);

      return {
        time: new Date(time),
        temperature: data.hourly.temperature_2m[index],
        rainProbability: data.hourly.precipitation_probability[index],
        icon: weather.icon,
        label: weather.label,
      };
    });

    const daily = data.daily.time.map((time, index) => {
      const weather = getWeatherMeta(data.daily.weather_code[index]);

      return {
        // Date seule (« 2026-12-14 ») : midi local, pour ne jamais changer de jour avec le fuseau.
        date: new Date(`${time}T12:00:00`),
        max: data.daily.temperature_2m_max[index],
        min: data.daily.temperature_2m_min[index],
        rainProbability: data.daily.precipitation_probability_max[index],
        icon: weather.icon,
        label: weather.label,
      };
    });

    const currentWeather = getWeatherMeta(data.current.weather_code);

    return {
      updatedAt: new Date(data.current.time),
      temperature: data.current.temperature_2m,
      apparentTemperature: data.current.apparent_temperature,
      humidity: data.current.relative_humidity_2m,
      precipitation: data.current.precipitation,
      windSpeed: data.current.wind_speed_10m,
      windDirection: getWindDirection(data.current.wind_direction_10m),
      isDay: data.current.is_day === 1,
      condition: currentWeather.label,
      icon: currentWeather.icon,
      max: data.daily.temperature_2m_max[0],
      min: data.daily.temperature_2m_min[0],
      rainProbabilityMax: data.daily.precipitation_probability_max[0],
      sunrise: new Date(data.daily.sunrise[0]),
      sunset: new Date(data.daily.sunset[0]),
      hourly,
      daily,
    };
  }

  function getWeatherMeta(code) {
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

  function getWindDirection(degrees) {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    return directions[Math.round(degrees / 45) % 8];
  }

  /** Données fictives pour un aperçu sans réseau. */
  function getDemoWeather() {
    const at = (hours, minutes = 0, days = 0) => {
      const date = new Date();
      date.setDate(date.getDate() + days);
      date.setHours(hours, minutes, 0, 0);
      return date;
    };
    const firstHour = new Date().getHours() + 1;
    const codes = [2, 3, 61, 63, 51, 3, 2, 0];
    const temperatures = [11, 12, 12, 11, 10, 9, 8, 8];

    return {
      updatedAt: at(new Date().getHours()),
      temperature: 10.6,
      apparentTemperature: 8.2,
      humidity: 78,
      precipitation: 0,
      windSpeed: 14,
      windDirection: 'SO',
      isDay: true,
      condition: 'Éclaircies',
      icon: 'partly-cloudy',
      max: 12.4,
      min: 6.1,
      rainProbabilityMax: 65,
      sunrise: at(8, 37),
      sunset: at(16, 54),
      hourly: codes.map((code, index) => ({
        time: at(firstHour + index),
        temperature: temperatures[index],
        rainProbability: [10, 25, 65, 60, 40, 20, 10, 5][index],
        ...getWeatherMeta(code),
      })),
      daily: [
        { date: at(12, 0, 0), max: 12.4, min: 6.1, rainProbability: 65, ...getWeatherMeta(2) },
        { date: at(12, 0, 1), max: 10.2, min: 4.8, rainProbability: 80, ...getWeatherMeta(61) },
        { date: at(12, 0, 2), max: 8.9, min: 2.3, rainProbability: 10, ...getWeatherMeta(0) },
      ],
    };
  }

  return { getBezonsWeather };
})();
