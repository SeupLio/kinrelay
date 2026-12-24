import { REGIONS, WEATHER_SIMULATIONS } from '../data/regions.mjs';

const weatherCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

function weatherCodeToChinese(code) {
  if (code === 0) return '晴朗';
  if (code <= 3) return '多云';
  if (code <= 48) return '雾/霾';
  if (code <= 67) return '降雨';
  if (code <= 77) return '降雪';
  if (code <= 82) return '阵雨';
  return '雷雨/强对流';
}

export async function getRegionWeather(regionId, simulatedMode = 'live') {
  const region = REGIONS[regionId] || REGIONS.harbin;

  if (simulatedMode && simulatedMode !== 'live' && WEATHER_SIMULATIONS[simulatedMode]) {
    const sim = WEATHER_SIMULATIONS[simulatedMode];
    return {
      source: 'simulation',
      simulatedMode,
      simulationLabel: sim.label,
      city: region.city,
      tempC: sim.tempC,
      apparentTempC: sim.apparentTempC,
      humidity: sim.humidity,
      windKmh: sim.windKmh,
      uvIndex: sim.uvIndex,
      tempSwingC: sim.tempSwingC,
      condition: sim.condition,
      aqiLabel: sim.aqiLabel,
      updatedAt: new Date().toISOString()
    };
  }

  const cached = weatherCache.get(region.id);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${region.lat}&longitude=${region.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,uv_index_max&timezone=Asia%2FShanghai&forecast_days=1`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      const cur = json.current || {};
      const daily = json.daily || {};
      const maxT = daily.temperature_2m_max?.[0] ?? cur.temperature_2m ?? region.fallbackWeather.tempC;
      const minT = daily.temperature_2m_min?.[0] ?? cur.temperature_2m ?? region.fallbackWeather.tempC;
      const data = {
        source: 'open-meteo-live',
        simulatedMode: 'live',
        simulationLabel: '实时气象数据',
        city: region.city,
        tempC: Math.round(cur.temperature_2m ?? region.fallbackWeather.tempC),
        apparentTempC: Math.round(cur.apparent_temperature ?? region.fallbackWeather.apparentTempC),
        humidity: Math.round(cur.relative_humidity_2m ?? region.fallbackWeather.humidity),
        windKmh: Math.round(cur.wind_speed_10m ?? region.fallbackWeather.windKmh),
        uvIndex: Number((daily.uv_index_max?.[0] ?? region.fallbackWeather.uvIndex).toFixed(1)),
        tempSwingC: Math.round(Math.abs(maxT - minT)),
        condition: weatherCodeToChinese(cur.weather_code ?? 0),
        aqiLabel: region.fallbackWeather.aqiLabel,
        updatedAt: new Date().toISOString()
      };
      weatherCache.set(region.id, { fetchedAt: Date.now(), data });
      return data;
    }
  } catch {
    // Fallback smoothly to regional seasonal baseline when offline
  }

  return {
    source: 'regional-baseline',
    simulatedMode: 'live',
    simulationLabel: '地域基准气象（离线兜底）',
    city: region.city,
    ...region.fallbackWeather,
    updatedAt: new Date().toISOString()
  };
}
