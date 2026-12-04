/**
 * @file ForecastScreen.tsx
 * @description Live Open-Meteo Weather Forecast & Predictive Water Allocation
 * Engine for Quezon City University. Retrieves real meteorological data
 * (current, 24h hourly, tomorrow, and 7-day forecast), caches the latest
 * successful snapshot with staleness/error states, connects forecast rainfall
 * to tank level and historical demand for water availability modeling, and
 * clearly separates Weather Forecast, Actual Rainfall Detection, Water Tank
 * Monitoring, and Predicted Water Availability.
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Cloud,
  CloudLightning,
  CloudOff,
  CloudRain,
  CloudSun,
  Compass,
  Droplets,
  FileBarChart2,
  Gauge,
  Info,
  Moon,
  RefreshCw,
  Sun,
  TrendingUp,
  Waves,
  Wind,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAqua } from '../../context/AquaContext';
import { formatSyncTimestamp } from '../../services/weatherService';
import { DailyForecastItem, WeatherCondition } from '../../types/aqua';
import {
  ForecastAvailabilityChart,
  HourlyWeatherChart,
  WeeklyAnalyticsChart,
} from '../common/Charts';
import { SkeletonCard } from '../common/SkeletonCard';

function WeatherIcon({
  condition,
  isDay = true,
  className = 'w-5 h-5',
}: {
  condition: WeatherCondition;
  isDay?: boolean;
  className?: string;
}) {
  switch (condition) {
    case 'Thunderstorm':
      return <CloudLightning className={`${className} text-[#00B4D8] dark:text-[#48CAE4]`} />;
    case 'Rainy':
    case 'Showers':
      return <CloudRain className={`${className} text-[#00B4D8] dark:text-[#48CAE4]`} />;
    case 'Cloudy':
      return <Cloud className={`${className} text-slate-500 dark:text-[#94B8D0]`} />;
    case 'Partly Cloudy':
      return isDay ? (
        <CloudSun className={`${className} text-[#F59E0B]`} />
      ) : (
        <Moon className={`${className} text-[#90E0EF]`} />
      );
    case 'Sunny':
    default:
      return isDay ? (
        <Sun className={`${className} text-[#F59E0B]`} />
      ) : (
        <Moon className={`${className} text-[#90E0EF]`} />
      );
  }
}

function WeatherHeroAnimation({
  condition,
  isDay,
}: {
  condition: WeatherCondition;
  isDay: boolean;
}) {
  const isRaining =
    condition === 'Rainy' || condition === 'Showers' || condition === 'Thunderstorm';

  return (
    <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center shrink-0">
      {/* Subtle ambient glow */}
      <motion.div
        animate={{ scale: [1, 1.1, 1], opacity: [0.45, 0.7, 0.45] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute inset-1 rounded-full blur-md ${
          isRaining
            ? 'bg-[#00B4D8]/30'
            : isDay
            ? 'bg-[#F59E0B]/25'
            : 'bg-[#48CAE4]/25'
        }`}
      />
      <motion.div
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10"
      >
        <WeatherIcon
          condition={condition}
          isDay={isDay}
          className="w-11 h-11 sm:w-12 sm:h-12"
        />
      </motion.div>

      {/* Subtle animated raindrops for rainy conditions */}
      {isRaining && (
        <div
          aria-hidden="true"
          className="absolute bottom-0 inset-x-3 flex justify-around pointer-events-none"
        >
          <span className="w-0.5 h-2.5 rounded-full bg-[#48CAE4] animate-rain-1" />
          <span className="w-0.5 h-3 rounded-full bg-[#00B4D8] animate-rain-2" />
          <span className="w-0.5 h-2 rounded-full bg-[#90E0EF] animate-rain-3" />
        </div>
      )}
    </div>
  );
}

export const ForecastScreen: React.FC = () => {
  const {
    tank,
    harvesting,
    weatherForecast,
    refreshWeather,
    forecast,
    insights,
    weeklyAnalytics,
    recommendedAllocation,
    allocation,
    setPrefilledAllocation,
    setActiveScreen,
  } = useAqua();

  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const safeIdx = Math.min(selectedDayIdx, Math.max(0, forecast.length - 1));
  const selectedDay: DailyForecastItem | undefined = forecast[safeIdx];
  const tomorrowForecast: DailyForecastItem | undefined = forecast[1];

  const capacityPct = Math.min(
    100,
    Math.max(0, Math.round((tank.currentVolumeLiters / tank.maxCapacityLiters) * 100))
  );

  const total7DayExpectedCollection = forecast.reduce(
    (sum, d) => sum + d.expectedCollectionLiters,
    0
  );
  const total7DayRainfallMm = forecast.reduce((sum, d) => sum + d.rainfallMm, 0);
  const total7DayPredictedDemand = forecast.reduce(
    (sum, d) => sum + d.predictedDemandLiters,
    0
  );
  const minProjectedLiters =
    forecast.length > 0
      ? Math.min(...forecast.map((d) => d.projectedTankLiters))
      : tank.currentVolumeLiters;
  const lowThresholdLiters = Math.round(
    (tank.maxCapacityLiters * tank.lowWaterThresholdPct) / 100
  );
  const hasShortageRisk =
    forecast.length > 0 && minProjectedLiters <= lowThresholdLiters + 300;

  const handleApplyRecommendation = () => {
    setPrefilledAllocation(recommendedAllocation);
    setActiveScreen('distribution');
  };

  const lastSyncFormatted = formatSyncTimestamp(weatherForecast.lastSuccessfulSyncIso);
  const hasWeatherData = Boolean(weatherForecast.current && forecast.length > 0);

  return (
    <div className="space-y-6">
      {/* Header + Live Sync Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#073B5C] dark:text-[#F0F7FC]">
            Weather Forecast &amp; Water Availability
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0]">
            <span>Open-Meteo API · {weatherForecast.locationName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">
              Last updated: {lastSyncFormatted}
            </span>
            <span aria-hidden="true">·</span>
            <span>Auto-refresh every 20 min</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={weatherForecast.isFetching}
            onClick={() => void refreshWeather()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8]/20 dark:hover:bg-[#00B4D8]/30 dark:border dark:border-[#48CAE4]/40 text-white dark:text-[#48CAE4] text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw
              className={`w-4 h-4 ${weatherForecast.isFetching ? 'animate-spin' : ''}`}
            />
            {weatherForecast.isFetching ? 'Syncing Forecast...' : 'Refresh Forecast'}
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('reports')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4] inline-flex items-center gap-2 hover:border-[#00B4D8] transition-colors whitespace-nowrap"
          >
            <FileBarChart2 className="w-4 h-4" />
            View Reports
          </button>
        </div>
      </div>

      {/* Explicit API Error / Outdated Data Banner */}
      {(weatherForecast.errorMessage || weatherForecast.isOutdated) && hasWeatherData && (
        <div
          role="status"
          className="rounded-2xl bg-[#F59E0B]/12 dark:bg-[#F59E0B]/15 border border-[#F59E0B]/40 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
        >
          <div className="flex items-start gap-2.5 text-[#78350F] dark:text-[#FDE68A]">
            <AlertTriangle className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {weatherForecast.errorMessage
                  ? 'Live Weather API Unavailable — Showing Latest Cached Forecast'
                  : 'Weather Forecast Outdated (>30 mins since last sync)'}
              </p>
              <p className="mt-0.5 text-xs opacity-90">
                Displaying last successfully retrieved Open-Meteo data from{' '}
                <span className="font-mono-nums font-medium">{lastSyncFormatted}</span>.
                {weatherForecast.errorMessage ? ` (${weatherForecast.errorMessage})` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={weatherForecast.isFetching}
            onClick={() => void refreshWeather()}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#073B5C] dark:bg-[#F59E0B] text-white dark:text-slate-950 text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
          >
            Retry Now
          </button>
        </div>
      )}

      {/* Clear 4-Pillar Separation: Forecast vs Physical Rain Sensor vs Tank vs Predicted Availability */}
      <section aria-labelledby="data-separation-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <h2
            id="data-separation-heading"
            className="font-display text-sm sm:text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]"
          >
            Live System Readings vs. Forecast Estimates
          </h2>
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">
            Estimates never overwrite physical sensor measurements
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. Weather Forecast (API Estimate) */}
          <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#94B8D0]">
              <span className="font-medium">Weather Forecast</span>
              <span className="text-[#00B4D8] dark:text-[#48CAE4] font-medium">
                API Estimate
              </span>
            </div>
            {weatherForecast.current ? (
              <>
                <p className="mt-1.5 font-mono-nums text-lg font-bold text-[#102A43] dark:text-[#F0F7FC]">
                  {weatherForecast.current.temperatureC}°C · {weatherForecast.current.conditionDetail}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-[#94B8D0]">
                  Tomorrow: {tomorrowForecast?.rainProbabilityPct ?? 0}% chance ·{' '}
                  {tomorrowForecast?.rainfallMm ?? 0} mm
                </p>
              </>
            ) : (
              <p className="mt-2 text-xs text-slate-500 dark:text-[#94B8D0]">
                {weatherForecast.isFetching ? 'Loading Open-Meteo...' : 'Forecast unavailable'}
              </p>
            )}
          </div>

          {/* 2. Actual Rainfall Detection (Physical Facility Rain Sensor) */}
          <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#94B8D0]">
              <span className="font-medium">Actual Rainfall Detection</span>
              <span className="text-[#10B981] font-medium">Facility Sensor</span>
            </div>
            <p className="mt-1.5 font-mono-nums text-lg font-bold text-[#102A43] dark:text-[#F0F7FC]">
              {harvesting.rainDetected
                ? `${harvesting.rainfallIntensityMmHr} mm/hr`
                : '0.0 mm/hr (Dry)'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#94B8D0]">
              {harvesting.rainDetected
                ? `Active intake · First-Flush: ${harvesting.firstFlushStatus}`
                : 'Optical rain sensor standing by'}
            </p>
          </div>

          {/* 3. Water Tank Monitoring (Ultrasonic Level Sensor) */}
          <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#94B8D0]">
              <span className="font-medium">Water Tank Monitoring</span>
              <span className="text-[#073B5C] dark:text-[#48CAE4] font-medium">
                Measured Level
              </span>
            </div>
            <p className="mt-1.5 font-mono-nums text-lg font-bold text-[#102A43] dark:text-[#F0F7FC]">
              {tank.currentVolumeLiters.toLocaleString()} L{' '}
              <span className="text-sm font-semibold text-[#00B4D8] dark:text-[#48CAE4]">
                ({capacityPct}%)
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#94B8D0]">
              Actual ultrasonic storage of {tank.maxCapacityLiters.toLocaleString()} L
            </p>
          </div>

          {/* 4. Predicted Water Availability (Model Estimate) */}
          <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#94B8D0]">
              <span className="font-medium">Predicted Availability</span>
              <span className="text-[#B45309] dark:text-[#FBBF24] font-medium">
                Model Estimate
              </span>
            </div>
            {tomorrowForecast ? (
              <>
                <p className="mt-1.5 font-mono-nums text-lg font-bold text-[#059669] dark:text-[#34D399]">
                  ~{tomorrowForecast.projectedTankLiters.toLocaleString()} L
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-[#94B8D0]">
                  Est. tomorrow end · 7-day low ~{minProjectedLiters.toLocaleString()} L
                </p>
              </>
            ) : (
              <p className="mt-2 text-xs text-slate-500 dark:text-[#94B8D0]">
                Awaiting live weather forecast
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Initial Loading State (when no cached data exists yet) */}
      {weatherForecast.status === 'loading' && !hasWeatherData && (
        <div className="space-y-4">
          <SkeletonCard heightClass="h-44" />
          <SkeletonCard heightClass="h-56" />
        </div>
      )}

      {/* Completely Unavailable Error State (no cached Open-Meteo data available) */}
      {weatherForecast.status === 'unavailable' && !hasWeatherData && (
        <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-red-200 dark:border-red-500/35 p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-[#EF4444] mx-auto flex items-center justify-center">
            <CloudOff className="w-6 h-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#102A43] dark:text-[#F0F7FC]">
            Unable to Retrieve Open-Meteo Weather Forecast
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0] max-w-md mx-auto">
            {weatherForecast.errorMessage ??
              'The Open-Meteo API could not be reached and no previously cached forecast is stored on this device.'}
          </p>
          <button
            type="button"
            disabled={weatherForecast.isFetching}
            onClick={() => void refreshWeather()}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${weatherForecast.isFetching ? 'animate-spin' : ''}`} />
            Retry Open-Meteo Sync
          </button>
        </section>
      )}

      {/* Main Weather + Predictive Content when live or cached Open-Meteo data is present */}
      {hasWeatherData && weatherForecast.current && (
        <>
          {/* Current Conditions + Tomorrow's Weather & Collection Outlook */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Current Weather Card */}
            <section className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#073B5C] via-[#08466D] to-[#062942] dark:from-[#0B253B] dark:via-[#0D2E4A] dark:to-[#071929] text-white p-5 sm:p-6 shadow-[0_14px_38px_rgba(7,59,92,0.2)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.42)] border border-white/10 dark:border-[#1E4466] flex flex-col justify-between">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#90E0EF]">
                    Current Weather Forecast · {weatherForecast.coordinatesLabel}
                  </p>
                  <div className="mt-2 flex items-baseline gap-3">
                    <span className="font-mono-nums text-4xl sm:text-5xl font-bold tracking-tight">
                      {weatherForecast.current.temperatureC}°C
                    </span>
                    <span className="text-sm sm:text-base font-medium text-white/90">
                      {weatherForecast.current.conditionDetail}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-white/75">
                    Feels like {weatherForecast.current.apparentTempC}°C ·{' '}
                    {weatherForecast.isOutdated ? 'Cached Snapshot' : 'Live Open-Meteo'}
                  </p>
                </div>
                <WeatherHeroAnimation
                  condition={weatherForecast.current.condition}
                  isDay={weatherForecast.current.isDay}
                />
              </div>

              <div className="mt-5 pt-4 border-t border-white/12 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-white/65 inline-flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 text-[#48CAE4]" />
                    Rain Probability
                  </span>
                  <p className="mt-1 font-mono-nums text-sm font-semibold">
                    {weatherForecast.current.rainProbabilityNowPct}%
                  </p>
                </div>
                <div>
                  <span className="text-white/65 inline-flex items-center gap-1">
                    <CloudRain className="w-3.5 h-3.5 text-[#48CAE4]" />
                    Forecast Precip.
                  </span>
                  <p className="mt-1 font-mono-nums text-sm font-semibold">
                    {weatherForecast.current.precipitationMm} mm
                  </p>
                </div>
                <div>
                  <span className="text-white/65 inline-flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-[#90E0EF]" />
                    Humidity
                  </span>
                  <p className="mt-1 font-mono-nums text-sm font-semibold">
                    {weatherForecast.current.humidityPct}%
                  </p>
                </div>
                <div>
                  <span className="text-white/65 inline-flex items-center gap-1">
                    <Wind className="w-3.5 h-3.5 text-[#90E0EF]" />
                    Wind Speed
                  </span>
                  <p className="mt-1 font-mono-nums text-sm font-semibold">
                    {weatherForecast.current.windSpeedKmh} km/h
                  </p>
                </div>
              </div>
            </section>

            {/* Tomorrow's Weather & Projected Collection Card */}
            {tomorrowForecast && (
              <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 sm:p-6 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)] flex flex-col justify-between">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#00B4D8] dark:text-[#48CAE4]">
                      Tomorrow&apos;s Outlook · {tomorrowForecast.dateLabel}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-[#102A43] dark:text-[#F0F7FC]">
                      {tomorrowForecast.conditionDetail}
                    </h2>
                    <p className="mt-0.5 font-mono-nums text-xs text-slate-500 dark:text-[#94B8D0]">
                      Low {tomorrowForecast.tempMinC}°C · High {tomorrowForecast.tempMaxC}°C
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54] flex items-center justify-center">
                    <WeatherIcon condition={tomorrowForecast.condition} className="w-6 h-6" />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] p-3 border border-slate-200/60 dark:border-[#1B3A54]">
                    <span className="text-[11px] text-slate-500 dark:text-[#94B8D0]">
                      Rain Chance / Amount
                    </span>
                    <p className="mt-1 font-mono-nums text-sm font-bold text-[#073B5C] dark:text-[#48CAE4]">
                      {tomorrowForecast.rainProbabilityPct}% · {tomorrowForecast.rainfallMm} mm
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] p-3 border border-slate-200/60 dark:border-[#1B3A54]">
                    <span className="text-[11px] text-slate-500 dark:text-[#94B8D0]">
                      Est. Potential Intake
                    </span>
                    <p className="mt-1 font-mono-nums text-sm font-bold text-[#059669] dark:text-[#34D399]">
                      +{tomorrowForecast.expectedCollectionLiters.toLocaleString()} L
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-[#16344D] flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-[#94B8D0] inline-flex items-center gap-1.5">
                    <Waves className="w-3.5 h-3.5 text-[#00B4D8]" />
                    Projected End-of-Day Supply
                  </span>
                  <span className="font-mono-nums font-bold text-[#102A43] dark:text-[#F0F7FC]">
                    ~{tomorrowForecast.projectedTankLiters.toLocaleString()} L
                  </span>
                </div>
              </section>
            )}
          </div>

          {/* Explicit Forecast Disclaimer Banner */}
          <div className="rounded-xl bg-[#00B4D8]/10 dark:bg-[#48CAE4]/12 border border-[#00B4D8]/30 px-4 py-3 flex items-start gap-2.5 text-xs text-[#073B5C] dark:text-[#C5DCEE]">
            <Info className="w-4 h-4 text-[#00B4D8] dark:text-[#48CAE4] shrink-0 mt-0.5" />
            <span>
              <strong>Forecast Notice:</strong> Weather forecasts retrieved from Open-Meteo are
              statistical estimates, not confirmed rainfall. Estimated rainwater intake and
              projected tank availability never overwrite actual facility rain-sensor or ultrasonic
              tank telemetry.
            </span>
          </div>

          {/* Hourly Weather Forecast (Chart + Scrollable 24-Hour Strip) */}
          {weatherForecast.hourly.length > 0 && (
            <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                    24-Hour Hourly Forecast
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[#94B8D0]">
                    Hourly rainfall probability (%), expected mm, and temperature for Quezon City
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-[#94B8D0]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#00B4D8]" />
                    Rain Prob (%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-[#F59E0B]" />
                    Temp (°C)
                  </span>
                </div>
              </div>

              <HourlyWeatherChart data={weatherForecast.hourly} />

              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {weatherForecast.hourly.slice(0, 16).map((hr) => (
                  <div
                    key={hr.isoTime}
                    className="min-w-[74px] rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54] p-2.5 flex flex-col items-center gap-1 shrink-0"
                  >
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-[#94B8D0]">
                      {hr.timeLabel}
                    </span>
                    <WeatherIcon condition={hr.condition} className="w-4 h-4" />
                    <span className="font-mono-nums text-xs font-bold text-[#102A43] dark:text-[#F0F7FC]">
                      {hr.temperatureC}°C
                    </span>
                    <span className="font-mono-nums text-[10px] text-[#00B4D8] dark:text-[#48CAE4]">
                      {hr.rainProbabilityPct}% · {hr.precipitationMm}mm
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Water Shortage Warning Banner when dry window dips projected supply */}
          {hasShortageRisk && (
            <section className="rounded-2xl bg-[#F59E0B]/12 dark:bg-[#F59E0B]/15 border border-[#F59E0B]/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F59E0B] text-slate-950 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#92400E] dark:text-[#FDE68A]">
                    Estimated 7-Day Low Reserve Warning
                  </h2>
                  <p className="text-xs sm:text-sm text-[#78350F] dark:text-[#FEF3C7] mt-0.5 leading-relaxed">
                    Projected storage may dip to ~{minProjectedLiters.toLocaleString()} L during
                    drier intervals. Adjusting Protected Reserve to{' '}
                    {recommendedAllocation.protectedReserve}% is advised.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleApplyRecommendation}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#F59E0B] dark:text-slate-950 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Adjust Reserve Plan
              </button>
            </section>
          )}

          {/* Predictive Summary Metrics */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
              <span className="text-xs text-slate-500 dark:text-[#94B8D0]">
                Est. 7-Day Collection
              </span>
              <p className="mt-1 font-mono-nums text-xl font-bold text-[#059669] dark:text-[#34D399]">
                +{total7DayExpectedCollection.toLocaleString()} L
              </p>
              <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF]">
                From {total7DayRainfallMm.toFixed(1)} mm forecast rain
              </span>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
              <span className="text-xs text-slate-500 dark:text-[#94B8D0]">
                Est. 7-Day Demand
              </span>
              <p className="mt-1 font-mono-nums text-xl font-bold text-[#073B5C] dark:text-[#48CAE4]">
                -{total7DayPredictedDemand.toLocaleString()} L
              </p>
              <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF]">
                Historical consumption baseline
              </span>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
              <span className="text-xs text-slate-500 dark:text-[#94B8D0]">
                Current Tank Level
              </span>
              <p className="mt-1 font-mono-nums text-xl font-bold text-[#102A43] dark:text-[#F0F7FC]">
                {tank.currentVolumeLiters.toLocaleString()} L
              </p>
              <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF]">
                Max {tank.maxCapacityLiters.toLocaleString()} L
              </span>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
              <span className="text-xs text-slate-500 dark:text-[#94B8D0]">
                Lowest Est. Reserve
              </span>
              <p className="mt-1 font-mono-nums text-xl font-bold text-[#B45309] dark:text-[#FBBF24]">
                ~{minProjectedLiters.toLocaleString()} L
              </p>
              <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF]">
                Est. minimum over next 7 days
              </span>
            </div>
          </section>

          {/* 7-Day Rainfall & Collection Forecast Scroller */}
          <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                  7-Day Rainfall &amp; Collection Forecast
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#94B8D0]">
                  Tap any day to inspect expected rainwater yield and campus demand
                </p>
              </div>
              <span className="text-xs font-mono-nums font-medium text-[#00B4D8] dark:text-[#48CAE4]">
                {weatherForecast.coordinatesLabel}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 overflow-x-auto pb-1">
              {forecast.map((item, idx) => {
                const active = idx === safeIdx;
                return (
                  <button
                    key={item.isoDate}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className={`min-w-[74px] rounded-xl p-2.5 flex flex-col items-center gap-1 border transition-all ${
                      active
                        ? 'bg-[#073B5C] text-white border-[#073B5C] dark:bg-[#00B4D8]/20 dark:border-[#48CAE4] dark:text-[#F0F7FC]'
                        : 'bg-[#F4F9FC] dark:bg-[#061B2B] border-slate-200/70 dark:border-[#1B3A54] text-[#102A43] dark:text-[#C5DCEE] hover:border-[#00B4D8]/50'
                    }`}
                  >
                    <span className="text-[11px] font-semibold">{item.day}</span>
                    <WeatherIcon condition={item.condition} />
                    <span className="font-mono-nums text-[11px] font-medium opacity-85">
                      {item.tempMinC}°/{item.tempMaxC}°
                    </span>
                    <span className="font-mono-nums text-xs font-bold">{item.rainfallMm} mm</span>
                    <span
                      className={`text-[10px] font-mono-nums ${
                        active ? 'text-[#90E0EF]' : 'text-slate-500 dark:text-[#7FA4BF]'
                      }`}
                    >
                      {item.rainProbabilityPct}% rain
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected day inspection row */}
            {selectedDay && (
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-[#16344D] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-[#94B8D0]">Selected Day</span>
                  <p className="mt-0.5 font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                    {selectedDay.day}, {selectedDay.dateLabel} · {selectedDay.conditionDetail}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-[#94B8D0]">Est. Roof Collection</span>
                  <p className="mt-0.5 font-mono-nums font-bold text-[#059669] dark:text-[#34D399]">
                    +{selectedDay.expectedCollectionLiters.toLocaleString()} L
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-[#94B8D0]">Predicted Demand</span>
                  <p className="mt-0.5 font-mono-nums font-bold text-[#073B5C] dark:text-[#48CAE4]">
                    -{selectedDay.predictedDemandLiters.toLocaleString()} L
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-[#94B8D0]">Est. End-of-Day Storage</span>
                  <p className="mt-0.5 font-mono-nums font-bold text-[#102A43] dark:text-[#F0F7FC]">
                    ~{selectedDay.projectedTankLiters.toLocaleString()} L
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Water Availability Prediction Chart & Historical Demand */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-4 h-4 text-[#00B4D8] dark:text-[#48CAE4]" />
                <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                  Water Availability Prediction
                </h2>
              </div>
              <ForecastAvailabilityChart
                data={forecast}
                maxCapacityLiters={tank.maxCapacityLiters}
                lowThresholdLiters={lowThresholdLiters}
              />
            </section>

            <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-1">
                Historical Consumption Baseline
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#94B8D0] mb-3">
                Past 7 days used to calibrate predictive demand
              </p>
              <WeeklyAnalyticsChart data={weeklyAnalytics} />
            </section>
          </div>
        </>
      )}

      {/* Recommended Allocation vs Current + AI-Powered Water Insights (Always Preserved) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* AI-Powered Water Insights */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#00B4D8] dark:text-[#48CAE4]" />
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                AI-Powered Water Insights
              </h2>
            </div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-[#94B8D0]">
              Estimated Guidance
            </span>
          </div>

          <div className="space-y-3">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className="rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                    {ins.title}
                  </h3>
                  <span
                    className={`text-[11px] font-semibold ${
                      ins.severity === 'warning'
                        ? 'text-[#B45309] dark:text-[#FBBF24]'
                        : ins.severity === 'action'
                        ? 'text-[#059669] dark:text-[#34D399]'
                        : 'text-[#00B4D8] dark:text-[#48CAE4]'
                    }`}
                  >
                    {ins.severity === 'warning'
                      ? 'Supply Caution'
                      : ins.severity === 'action'
                      ? 'Optimization'
                      : 'Forecast Note'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0] leading-relaxed">
                  {ins.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Recommended Allocation Comparison */}
        <section className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#073B5C] to-[#052940] dark:from-[#0C2942] dark:to-[#071A2B] text-white p-5 shadow-[0_14px_34px_rgba(7,59,92,0.2)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.4)] flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold">
              Recommended Allocation
            </h2>
            <p className="text-xs text-[#90E0EF] mt-0.5">
              Suggested distribution shift for upcoming 7-day weather window (Estimate)
            </p>

            <div className="mt-4 space-y-3 text-sm">
              {[
                {
                  label: 'Toilet Flushing',
                  cur: allocation.toiletFlushing,
                  rec: recommendedAllocation.toiletFlushing,
                },
                {
                  label: 'Garden Irrigation',
                  cur: allocation.gardenIrrigation,
                  rec: recommendedAllocation.gardenIrrigation,
                },
                {
                  label: 'Cleaning & Dishwashing',
                  cur: allocation.cleaning,
                  rec: recommendedAllocation.cleaning,
                },
                {
                  label: 'Protected Potable Reserve',
                  cur: allocation.protectedReserve,
                  rec: recommendedAllocation.protectedReserve,
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between py-2 border-b border-white/12"
                >
                  <span className="text-xs sm:text-sm text-white/90">{row.label}</span>
                  <div className="font-mono-nums text-xs sm:text-sm flex items-center gap-2">
                    <span className="text-white/55">{row.cur}%</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#48CAE4]" />
                    <span className="font-bold text-[#48CAE4]">{row.rec}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleApplyRecommendation}
            className="mt-5 w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#00B4D8] hover:bg-[#48CAE4] text-[#061B2B] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            Review in Smart Distribution
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </div>
    </div>
  );
};
