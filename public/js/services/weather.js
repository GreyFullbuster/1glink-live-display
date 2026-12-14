'use strict';

/**
 * Météo de Bezons (Open-Meteo, sans clé API). Partagé par /meteo et /ecran.
 */
const WeatherService = (function () {
  const ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
  // Centre de Bezons. Pas besoin de géolocalisation côté navigateur.
  const LATITUDE = 48.9333;
  const LONGITUDE = 2.2167;

  async function getBezonsWeather() {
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

  return { getBezonsWeather };
})();
