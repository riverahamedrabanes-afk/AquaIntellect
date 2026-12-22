/**
 * @file weatherService.ts
 * @description Live Open-Meteo Weather Forecast API integration for Quezon City
 * University (14.7006° N, 121.0332° E, Asia/Manila). Retrieves real current
 * conditions, 24-hour hourly forecast, tomorrow's outlook, and 7-day daily
 * forecast, caches the latest successful API payload in localStorage, flags
 * outdated/unavailable states cleanly, and models estimated rainwater collection
 * + projected tank availability using historical campus consumption records.
 */

import {
  CurrentWeatherInfo,
  DailyForecastItem,
  HourlyForecastItem,
  WeatherCondition,
  WeatherForecastState,
  WeeklyConsumptionPoint,
} from '../types/aqua';

export const QCU_COORDINATES = {
  latitude: 14.7006,
  longitude: 121.0332,
  locationName: 'Quezon City University, Quezon City, PH',
  coordinatesLabel: '14.7006° N, 121.0332° E',
};

const WEATHER_CACHE_KEY = 'aquaintellect-openmeteo-v2';

// Forecast considered outdated after 30 minutes without a successful live sync
export const WEATHER_STALE_MS = 30 * 60 * 1000;
// Auto-refresh interval: 20 minutes
export const WEATHER_REFRESH_INTERVAL_MS = 20 * 60 * 1000;

// QCU Catchment Parameters (85 m² effective roof collector * 0.85 runoff coefficient = 72.25 L per mm)
const EFFECTIVE_LITERS_PER_MM = 85 * 0.85;

export interface CachedWeatherPayload {
  fetchedAtIso: string;
  current: CurrentWeatherInfo;
  hourly: HourlyForecastItem[];
  daily: DailyForecastItem[];
}

interface OpenMeteoApiResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    is_day?: number;
    precipitation?: number;
    rain?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    precipitation_probability?: number[];
    precipitation?: number[];
    rain?: number[];
    weather_code?: number[];
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_sum?: number[];
    precipitation_probability_max?: number[];
  };
}

export function mapWmoWeatherCode(code: number): {
  condition: WeatherCondition;
  detail: string;
} {
  if (code === 0) return { condition: 'Sunny', detail: 'Clear Sky' };
  if (code === 1) return { condition: 'Partly Cloudy', detail: 'Mainly Clear' };
  if (code === 2) return { condition: 'Partly Cloudy', detail: 'Partly Cloudy' };
  if (code === 3) return { condition: 'Cloudy', detail: 'Overcast' };
  if (code === 45 || code === 48) return { condition: 'Cloudy', detail: 'Misty / Fog' };
  if (code >= 51 && code <= 55) return { condition: 'Showers', detail: 'Light Drizzle' };
  if (code === 56 || code === 57) return { condition: 'Showers', detail: 'Drizzle' };
  if (code === 61) return { condition: 'Showers', detail: 'Light Rain' };
  if (code === 63) return { condition: 'Rainy', detail: 'Moderate Rain' };
  if (code === 65) return { condition: 'Rainy', detail: 'Heavy Rain' };
  if (code === 66 || code === 67) return { condition: 'Rainy', detail: 'Rain' };
  if (code === 80) return { condition: 'Showers', detail: 'Light Rain Showers' };
  if (code === 81) return { condition: 'Showers', detail: 'Moderate Showers' };
  if (code === 82) return { condition: 'Rainy', detail: 'Heavy Rain Showers' };
  if (code === 95) return { condition: 'Thunderstorm', detail: 'Thunderstorm' };
  if (code === 96 || code === 99) {
    return { condition: 'Thunderstorm', detail: 'Severe Thunderstorm' };
  }
  return { condition: 'Partly Cloudy', detail: 'Variable Clouds' };
}

/**
 * Estimates campus water demand for a given calendar day based on
 * historical weekly consumption averages (weekday academic load vs. weekend).
 */
export function estimateHistoricalDailyDemand(
  isoDate: string,
  weeklyAnalytics: WeeklyConsumptionPoint[]
): number {
  const weekdayPts = weeklyAnalytics.filter(
    (d) => d.day !== 'Sat' && d.day !== 'Sun'
  );
  const weekendPts = weeklyAnalytics.filter(
    (d) => d.day === 'Sat' || d.day === 'Sun'
  );

  const avgWeekday =
    weekdayPts.length > 0
      ? Math.round(
          weekdayPts.reduce((s, d) => s + d.consumedLiters, 0) / weekdayPts.length
        )
      : 1220;
  const avgWeekend =
    weekendPts.length > 0
      ? Math.round(
          weekendPts.reduce((s, d) => s + d.consumedLiters, 0) / weekendPts.length
        )
      : 660;

  const dt = new Date(`${isoDate}T12:00:00+08:00`);
  const dayNum = dt.getDay();
  if (dayNum === 0) return Math.round(avgWeekend * 0.9);
  if (dayNum === 6) return Math.round(avgWeekend * 1.1);
  return avgWeekday;
}

/**
 * Estimates rainwater intake (L) from forecast rainfall amount & rain probability.
 * Explicitly an estimate, never actual collected water.
 */
export function estimateCollectionLiters(
  rainfallMm: number,
  rainProbabilityPct: number
): number {
  if (rainfallMm <= 0) return 0;
  // Probability-adjusted yield factor: accounts for confidence while honoring forecast mm
  const confidenceFactor = 0.45 + 0.55 * (Math.min(100, Math.max(0, rainProbabilityPct)) / 100);
  return Math.round(rainfallMm * EFFECTIVE_LITERS_PER_MM * confidenceFactor);
}

/**
 * Connects forecast days + current tank volume + historical demand into projected daily availability.
 */
export function projectWaterAvailability(
  daily: DailyForecastItem[],
  currentTankLiters: number,
  maxCapacityLiters: number,
  weeklyAnalytics: WeeklyConsumptionPoint[]
): DailyForecastItem[] {
  let runningVol = currentTankLiters;
  return daily.map((item) => {
    const demand = estimateHistoricalDailyDemand(item.isoDate, weeklyAnalytics);
    const estCollection = estimateCollectionLiters(
      item.rainfallMm,
      item.rainProbabilityPct
    );
    runningVol = Math.min(
      maxCapacityLiters,
      Math.max(0, runningVol + estCollection - demand)
    );
    return {
      ...item,
      expectedCollectionLiters: estCollection,
      predictedDemandLiters: demand,
      projectedTankLiters: runningVol,
    };
  });
}

export function isTimestampOutdated(isoString: string | null): boolean {
  if (!isoString) return true;
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return true;
  return Date.now() - ts > WEATHER_STALE_MS;
}

export function formatSyncTimestamp(isoString: string | null): string {
  if (!isoString) return 'Not yet synced';
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return 'Unknown';
  const now = new Date();
  const sameDay =
    dt.getFullYear() === now.getFullYear() &&
    dt.getMonth() === now.getMonth() &&
    dt.getDate() === now.getDate();

  if (sameDay) {
    return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return dt.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function loadCachedWeather(): CachedWeatherPayload | null {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedWeatherPayload;
    if (
      !parsed ||
      !parsed.fetchedAtIso ||
      !parsed.current ||
      !Array.isArray(parsed.daily) ||
      parsed.daily.length === 0
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createInitialWeatherState(): WeatherForecastState {
  const cached = loadCachedWeather();
  if (cached) {
    const outdated = isTimestampOutdated(cached.fetchedAtIso);
    return {
      status: outdated ? 'outdated' : 'live',
      isFetching: true,
      lastSuccessfulSyncIso: cached.fetchedAtIso,
      lastAttemptIso: null,
      errorMessage: null,
      isOutdated: outdated,
      locationName: QCU_COORDINATES.locationName,
      coordinatesLabel: QCU_COORDINATES.coordinatesLabel,
      current: cached.current,
      hourly: cached.hourly ?? [],
      daily: cached.daily,
    };
  }

  return {
    status: 'loading',
    isFetching: true,
    lastSuccessfulSyncIso: null,
    lastAttemptIso: null,
    errorMessage: null,
    isOutdated: false,
    locationName: QCU_COORDINATES.locationName,
    coordinatesLabel: QCU_COORDINATES.coordinatesLabel,
    current: null,
    hourly: [],
    daily: [],
  };
}

function formatHourlyManilaLabel(isoTime: string): string {
  // Open-Meteo returns local Asia/Manila ISO strings like "2026-12-04T14:00"
  const parts = isoTime.split('T');
  const timePart = parts[1] ?? '00:00';
  const hour = Number(timePart.split(':')[0] ?? 0);
  if (hour === 0) return '12 AM';
  if (hour === 12) return '12 PM';
  return hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
}

export async function fetchOpenMeteoQuezonCity(): Promise<CachedWeatherPayload> {
  const params = new URLSearchParams({
    latitude: String(QCU_COORDINATES.latitude),
    longitude: String(QCU_COORDINATES.longitude),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,wind_speed_10m',
    hourly:
      'temperature_2m,precipitation_probability,precipitation,rain,weather_code',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
    timezone: 'Asia/Manila',
    forecast_days: '7',
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 9000);
  let response: Response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
  if (!response.ok) {
    throw new Error(`Open-Meteo API returned HTTP ${response.status}`);
  }

  const data = (await response.json()) as OpenMeteoApiResponse;

  if (
    !data.current ||
    !data.daily ||
    !Array.isArray(data.daily.time) ||
    data.daily.time.length === 0
  ) {
    throw new Error('Open-Meteo returned an incomplete forecast payload.');
  }

  // Parse next 24 hours starting at current Manila hour
  const hourlyAllTimes = data.hourly?.time ?? [];
  const currentTimePrefix = (data.current.time ?? '').slice(0, 13); // "YYYY-MM-DDTHH"
  let startHourIdx = hourlyAllTimes.findIndex((t) => t.slice(0, 13) >= currentTimePrefix);
  if (startHourIdx < 0) startHourIdx = 0;

  const hourly: HourlyForecastItem[] = hourlyAllTimes
    .slice(startHourIdx, startHourIdx + 24)
    .map((isoTime, offset) => {
      const idx = startHourIdx + offset;
      const code = Number(data.hourly?.weather_code?.[idx] ?? 2);
      const mapped = mapWmoWeatherCode(code);
      const precipMm = Number((data.hourly?.precipitation?.[idx] ?? 0).toFixed(1));
      const probPct = Math.round(data.hourly?.precipitation_probability?.[idx] ?? 0);
      return {
        isoTime,
        timeLabel: offset === 0 ? 'Now' : formatHourlyManilaLabel(isoTime),
        temperatureC: Math.round(data.hourly?.temperature_2m?.[idx] ?? 28),
        rainProbabilityPct: probPct,
        precipitationMm: precipMm,
        weatherCode: code,
        condition: mapped.condition,
        estimatedCollectionLiters: estimateCollectionLiters(precipMm, probPct),
      };
    });

  // Parse 7-day daily forecast
  const daily: DailyForecastItem[] = data.daily.time.map((isoDate, idx) => {
    const dt = new Date(`${isoDate}T12:00:00+08:00`);
    const day =
      idx === 0
        ? 'Today'
        : idx === 1
        ? 'Tomorrow'
        : dt.toLocaleDateString('en-US', { weekday: 'short' });
    const dateLabel = dt.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });

    const code = Number(data.daily?.weather_code?.[idx] ?? 2);
    const mapped = mapWmoWeatherCode(code);
    const rainfallMm = Number((data.daily?.precipitation_sum?.[idx] ?? 0).toFixed(1));
    const rainProbabilityPct = Math.round(
      data.daily?.precipitation_probability_max?.[idx] ?? 0
    );
    const tempMaxC = Math.round(data.daily?.temperature_2m_max?.[idx] ?? 30);
    const tempMinC = Math.round(data.daily?.temperature_2m_min?.[idx] ?? 24);

    return {
      day,
      dateLabel,
      isoDate,
      condition: mapped.condition,
      conditionDetail: mapped.detail,
      weatherCode: code,
      rainfallMm,
      rainProbabilityPct,
      expectedCollectionLiters: estimateCollectionLiters(rainfallMm, rainProbabilityPct),
      predictedDemandLiters: 1180,
      projectedTankLiters: 0,
      tempC: tempMaxC,
      tempMinC,
      tempMaxC,
    };
  });

  const currentCode = Number(data.current.weather_code ?? 2);
  const currentMapped = mapWmoWeatherCode(currentCode);
  const current: CurrentWeatherInfo = {
    temperatureC: Math.round(data.current.temperature_2m ?? daily[0].tempMaxC),
    apparentTempC: Math.round(
      data.current.apparent_temperature ?? data.current.temperature_2m ?? daily[0].tempMaxC
    ),
    humidityPct: Math.round(data.current.relative_humidity_2m ?? 75),
    windSpeedKmh: Number((data.current.wind_speed_10m ?? 0).toFixed(1)),
    precipitationMm: Number(
      (data.current.rain ?? data.current.precipitation ?? 0).toFixed(1)
    ),
    rainProbabilityNowPct: hourly[0]?.rainProbabilityPct ?? daily[0].rainProbabilityPct,
    weatherCode: currentCode,
    condition: currentMapped.condition,
    conditionDetail: currentMapped.detail,
    isDay: (data.current.is_day ?? 1) === 1,
    observationTimeIso: data.current.time ?? new Date().toISOString(),
  };

  const payload: CachedWeatherPayload = {
    fetchedAtIso: new Date().toISOString(),
    current,
    hourly,
    daily,
  };

  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }

  return payload;
}
