/**
 * @file ForecastScreen.tsx
 * @description Predictive Water Allocation Screen for AquaIntellect (QCU).
 * Combines live Open-Meteo 7-day & 24h weather forecasts, an interactive
 * 7-day rainfall forecast chart, server-side Gemini AI-powered water insights,
 * interactive smart reserve adjustment recommendations, and clear 4-pillar
 * separation between forecast estimates and physical facility sensors.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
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
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  TrendingUp,
  Waves,
  Wind,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAqua } from '../../context/AquaContext';
import { formatSyncTimestamp } from '../../services/weatherService';
import {
  AiWaterAllocationAnalysis,
  DailyForecastItem,
  DistributionAllocation,
  WeatherCondition,
} from '../../types/aqua';
import {
  ForecastAvailabilityChart,
  HourlyWeatherChart,
  SevenDayRainfallChart,
  WeeklyAnalyticsChart,
} from '../common/Charts';
import { ConfirmModal } from '../common/ConfirmModal';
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

type ReservePreset = 'recommended' | 'rainCapture' | 'conserve';

function rebalanceForProtectedReserve(
  base: DistributionAllocation,
  targetReserve: number,
  minReserve: number
): DistributionAllocation {
  const clampedReserve = Math.max(minReserve, Math.min(55, Math.round(targetReserve)));
  const remaining = 100 - clampedReserve;
  const nonReserveSum = base.toiletFlushing + base.gardenIrrigation + base.cleaning;

  if (nonReserveSum <= 0) {
    return {
      toiletFlushing: Math.round(remaining * 0.55),
      gardenIrrigation: Math.round(remaining * 0.25),
      cleaning: remaining - Math.round(remaining * 0.55) - Math.round(remaining * 0.25),
      protectedReserve: clampedReserve,
    };
  }

  let toilet = Math.round((base.toiletFlushing / nonReserveSum) * remaining);
  let garden = Math.round((base.gardenIrrigation / nonReserveSum) * remaining);
  let cleaning = remaining - toilet - garden;

  if (cleaning < 5) {
    const deficit = 5 - cleaning;
    cleaning = 5;
    if (garden >= deficit) {
      garden -= deficit;
    } else {
      toilet = Math.max(10, toilet - deficit);
    }
  }

  return {
    toiletFlushing: toilet,
    gardenIrrigation: garden,
    cleaning,
    protectedReserve: clampedReserve,
  };
}

export const ForecastScreen: React.FC = () => {
  const {
    tank,
    quality,
    harvesting,
    weatherForecast,
    refreshWeather,
    forecast,
    insights,
    weeklyAnalytics,
    recommendedAllocation,
    allocation,
    applyAllocation,
    setPrefilledAllocation,
    setActiveScreen,
  } = useAqua();

  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const safeIdx = Math.min(selectedDayIdx, Math.max(0, forecast.length - 1));
  const selectedDay: DailyForecastItem | undefined = forecast[safeIdx];
  const tomorrowForecast: DailyForecastItem | undefined = forecast[1];

  // Server-side Gemini AI Insights State
  const [aiAnalysis, setAiAnalysis] = useState<AiWaterAllocationAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const autoTriggeredRef = useRef(false);

  // Smart Reserve Adjustment State
  const [activePreset, setActivePreset] = useState<ReservePreset>('recommended');
  const [customReservePct, setCustomReservePct] = useState<number | null>(null);
  const [confirmPlanOpen, setConfirmPlanOpen] = useState(false);
  const [applyingPlan, setApplyingPlan] = useState(false);
  const [planAppliedFeedback, setPlanAppliedFeedback] = useState<string | null>(null);

  const fetchAiInsights = useCallback(async () => {
    if (forecast.length === 0) return;
    setAiLoading(true);
    setAiError(null);

    try {
      const response = await fetch('/api/ai/water-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tank: {
            currentVolumeLiters: tank.currentVolumeLiters,
            maxCapacityLiters: tank.maxCapacityLiters,
            lowWaterThresholdPct: tank.lowWaterThresholdPct,
            minProtectedReservePct: tank.minProtectedReservePct,
            dailyConsumptionLiters: tank.dailyConsumptionLiters,
          },
          allocation,
          quality: {
            potableDispenseLocked: quality.potableDispenseLocked,
            uvcActive: quality.uvcActive,
            labVerificationStatus: quality.labVerificationStatus,
          },
          harvesting: {
            rainDetected: harvesting.rainDetected,
            rainfallIntensityMmHr: harvesting.rainfallIntensityMmHr,
          },
          forecast,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as Partial<
        AiWaterAllocationAnalysis & { error?: string }
      >;

      if (!response.ok) {
        throw new Error(
          payload.error || `AI analysis endpoint returned HTTP ${response.status}.`
        );
      }

      if (!payload.insights || !payload.recommendedAllocation) {
        throw new Error('Incomplete AI analysis returned by server.');
      }

      setAiAnalysis(payload as AiWaterAllocationAnalysis);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Unable to reach AI water insights service.'
      );
    } finally {
      setAiLoading(false);
    }
  }, [
    allocation,
    forecast,
    harvesting.rainDetected,
    harvesting.rainfallIntensityMmHr,
    quality.labVerificationStatus,
    quality.potableDispenseLocked,
    quality.uvcActive,
    tank.currentVolumeLiters,
    tank.dailyConsumptionLiters,
    tank.lowWaterThresholdPct,
    tank.maxCapacityLiters,
    tank.minProtectedReservePct,
  ]);

  // Automatically invoke AI analysis once Open-Meteo 7-day data becomes available
  useEffect(() => {
    if (forecast.length > 0 && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      void fetchAiInsights();
    }
  }, [fetchAiInsights, forecast.length]);

  const baseRecommended: DistributionAllocation = useMemo(() => {
    if (activePreset === 'rainCapture') {
      return {
        toiletFlushing: 45,
        gardenIrrigation: 25,
        cleaning: 10,
        protectedReserve: Math.max(tank.minProtectedReservePct, 20),
      };
    }
    if (activePreset === 'conserve') {
      return {
        toiletFlushing: 35,
        gardenIrrigation: 10,
        cleaning: 15,
        protectedReserve: Math.max(tank.minProtectedReservePct, 40),
      };
    }
    return aiAnalysis?.recommendedAllocation ?? recommendedAllocation;
  }, [
    activePreset,
    aiAnalysis?.recommendedAllocation,
    recommendedAllocation,
    tank.minProtectedReservePct,
  ]);

  const targetAllocation: DistributionAllocation = useMemo(() => {
    if (customReservePct === null) return baseRecommended;
    return rebalanceForProtectedReserve(
      baseRecommended,
      customReservePct,
      tank.minProtectedReservePct
    );
  }, [baseRecommended, customReservePct, tank.minProtectedReservePct]);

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

  // Reserve impact calculations
  const currentReserveLiters = Math.round(
    (tank.currentVolumeLiters * allocation.protectedReserve) / 100
  );
  const targetReserveLiters = Math.round(
    (tank.currentVolumeLiters * targetAllocation.protectedReserve) / 100
  );
  const reserveDeltaLiters = targetReserveLiters - currentReserveLiters;
  const potableDailyNeedEst = Math.max(180, Math.round(tank.dailyConsumptionLiters * 0.24));
  const targetAutonomyDays = (targetReserveLiters / potableDailyNeedEst).toFixed(1);

  const isTargetSameAsCurrent =
    targetAllocation.toiletFlushing === allocation.toiletFlushing &&
    targetAllocation.gardenIrrigation === allocation.gardenIrrigation &&
    targetAllocation.cleaning === allocation.cleaning &&
    targetAllocation.protectedReserve === allocation.protectedReserve;

  const handleOpenDistributionEditor = () => {
    setPrefilledAllocation(targetAllocation);
    setActiveScreen('distribution');
  };

  const handleApplyReservePlan = async () => {
    setApplyingPlan(true);
    try {
      await applyAllocation(targetAllocation);
      setConfirmPlanOpen(false);
      setPlanAppliedFeedback(
        `Applied ${targetAllocation.protectedReserve}% Protected Reserve (${targetReserveLiters.toLocaleString()} L safeguarded) across campus valves.`
      );
    } finally {
      setApplyingPlan(false);
    }
  };

  const lastSyncFormatted = formatSyncTimestamp(weatherForecast.lastSuccessfulSyncIso);
  const hasWeatherData = Boolean(weatherForecast.current && forecast.length > 0);

  return (
    <div className="space-y-6">
      {/* Page Header + Sync Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#073B5C] dark:text-[#F0F7FC]">
            Predictive Water Allocation
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0]">
            <span>Open-Meteo Forecast · {weatherForecast.locationName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">Last updated: {lastSyncFormatted}</span>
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
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#073B5C] dark:bg-[#F59E0B] text-white dark:text-slate-950 text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
          >
            Retry Now
          </button>
        </div>
      )}

      {/* 4-Pillar Separation: Weather Forecast vs Physical Rain Sensor vs Tank vs Predicted Availability */}
      <section aria-labelledby="data-separation-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <h2
            id="data-separation-heading"
            className="font-display text-sm sm:text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]"
          >
            Live Telemetry vs. Forecast Estimates
          </h2>
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">
            Estimates never overwrite physical sensor measurements
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#94B8D0]">
              <span className="font-medium">Weather Forecast</span>
              <span className="text-[#00B4D8] dark:text-[#48CAE4] font-medium">API Estimate</span>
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
              Ultrasonic reading of {tank.maxCapacityLiters.toLocaleString()} L tank
            </p>
          </div>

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
                  Tomorrow end · 7-day low ~{minProjectedLiters.toLocaleString()} L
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

      {/* Initial Loading State */}
      {weatherForecast.status === 'loading' && !hasWeatherData && (
        <div className="space-y-4">
          <SkeletonCard heightClass="h-56" />
          <SkeletonCard heightClass="h-44" />
        </div>
      )}

      {/* Unavailable Weather State */}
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

      {/* Main Forecast & Allocation Content */}
      {hasWeatherData && weatherForecast.current && (
        <>
          {/* PRIMARY FOCAL SECTION: 7-Day Rainfall Forecast Chart + Day Inspector */}
          <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)] space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                  7-Day Rainfall Forecast &amp; Yield Chart
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#94B8D0] mt-0.5">
                  Interactive precipitation volume (mm), rain probability (%), and projected roof intake vs. campus demand
                </p>
              </div>
              <div className="text-xs font-mono-nums text-[#00B4D8] dark:text-[#48CAE4] font-medium">
                {total7DayRainfallMm.toFixed(1)} mm total · +{total7DayExpectedCollection.toLocaleString()} L est. yield
              </div>
            </div>

            <SevenDayRainfallChart
              data={forecast}
              selectedIndex={safeIdx}
              onSelectDay={setSelectedDayIdx}
            />

            {/* Interactive 7-Day Selector Strip */}
            <div className="flex sm:grid sm:grid-cols-7 gap-2 overflow-x-auto pb-1">
              {forecast.map((item, idx) => {
                const active = idx === safeIdx;
                return (
                  <button
                    key={item.isoDate}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className={`min-w-[78px] sm:min-w-0 min-h-[44px] rounded-xl p-2.5 flex flex-col items-center gap-1 border transition-all shrink-0 ${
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

            {/* Selected Day Breakdown */}
            {selectedDay && (
              <div className="pt-4 border-t border-slate-100 dark:border-[#16344D] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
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
                    drier intervals. Raising Protected Reserve to{' '}
                    {targetAllocation.protectedReserve}% is advised.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmPlanOpen(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#F59E0B] dark:text-slate-950 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Apply Reserve Plan
              </button>
            </section>
          )}
        </>
      )}

      {/* AI-POWERED WATER INSIGHTS + SMART RESERVE ADJUSTMENT RECOMMENDATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* AI-Powered Water Insights (Gemini + Hydrological Model) */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)] flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#00B4D8]/12 dark:bg-[#48CAE4]/15 text-[#00B4D8] dark:text-[#48CAE4] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                    AI-Powered Water Insights
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[#94B8D0]">
                    {aiAnalysis
                      ? `${aiAnalysis.strategyLabel} · Updated ${formatSyncTimestamp(aiAnalysis.generatedAtIso)}`
                      : 'Forecast-driven operational guidance for QCU campus'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={aiLoading || forecast.length === 0}
                onClick={() => void fetchAiInsights()}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/80 dark:border-[#1B3A54] hover:border-[#00B4D8] text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4] inline-flex items-center gap-1.5 transition-colors disabled:opacity-55 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                {aiLoading ? 'Analyzing...' : aiAnalysis ? 'Refresh AI Insights' : 'Run AI Analysis'}
              </button>
            </div>

            {/* AI Loading State */}
            {aiLoading && (
              <div className="space-y-2.5">
                <SkeletonCard heightClass="h-20" />
                <SkeletonCard heightClass="h-24" />
                <SkeletonCard heightClass="h-24" />
              </div>
            )}

            {/* Explicit API Error Notice (Never silently replaced with fake AI output) */}
            {!aiLoading && aiError && (
              <div
                role="alert"
                className="rounded-xl bg-[#F59E0B]/10 dark:bg-[#F59E0B]/12 border border-[#F59E0B]/35 p-3.5 text-xs text-[#78350F] dark:text-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-semibold">AI Analysis Temporarily Busy</p>
                    <p className="mt-0.5 opacity-90 leading-relaxed">{aiError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchAiInsights()}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#073B5C] text-white dark:bg-[#F59E0B] dark:text-slate-950 font-semibold whitespace-nowrap self-start sm:self-center shrink-0"
                >
                  Retry Now
                </button>
              </div>
            )}

            {/* Live Gemini Executive Summary + Structured Insights */}
            {!aiLoading && aiAnalysis && (
              <div className="space-y-3">
                {aiAnalysis.executiveSummary && (
                  <div className="rounded-xl bg-[#073B5C]/[0.04] dark:bg-[#48CAE4]/[0.08] border border-[#00B4D8]/25 p-3.5">
                    <p className="text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4]">
                      AI Strategy Brief · {aiAnalysis.strategyLabel}
                    </p>
                    <p className="mt-1 text-xs sm:text-sm text-[#102A43] dark:text-[#E2F0FA] leading-relaxed">
                      {aiAnalysis.executiveSummary}
                    </p>
                  </div>
                )}

                {aiAnalysis.insights.map((ins) => (
                  <div
                    key={ins.id}
                    className="rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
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
                        {ins.impactLabel} · {ins.timeframe}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0] leading-relaxed">
                      {ins.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Deterministic Hydrological Guidance (Always available as baseline telemetry reference) */}
            {!aiLoading && !aiAnalysis && (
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
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-[#16344D] flex items-center justify-between text-[11px] text-slate-500 dark:text-[#7FA4BF]">
            <span className="inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#00B4D8]" />
              Grounded in live Open-Meteo 7-day data &amp; QCU tank sensors
            </span>
            <span>Estimated guidance</span>
          </div>
        </section>

        {/* Smart Reserve Adjustment Recommendations */}
        <section className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#073B5C] via-[#084469] to-[#052940] dark:from-[#0C2942] dark:to-[#071A2B] text-white p-5 shadow-[0_14px_34px_rgba(7,59,92,0.22)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.4)] flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base sm:text-lg font-semibold">
                  Smart Reserve Adjustment
                </h2>
                <p className="text-xs text-[#90E0EF] mt-0.5">
                  Optimize campus zone ratios &amp; protected reserve for the next 7 days
                </p>
              </div>
              <ShieldCheck className="w-5 h-5 text-[#48CAE4] shrink-0 mt-0.5" />
            </div>

            {/* Strategy Preset Buttons */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/20 border border-white/10">
              {(
                [
                  { id: 'recommended', label: aiAnalysis ? 'AI Optimal' : 'Balanced' },
                  { id: 'rainCapture', label: 'Rain-Capture' },
                  { id: 'conserve', label: 'Conserve' },
                ] as const
              ).map((preset) => {
                const isSelected = activePreset === preset.id && customReservePct === null;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setActivePreset(preset.id);
                      setCustomReservePct(null);
                      setPlanAppliedFeedback(null);
                    }}
                    className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#00B4D8] text-[#061B2B]'
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Interactive Protected Reserve Slider */}
            <div className="rounded-xl bg-white/[0.07] border border-white/12 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/85 font-medium inline-flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#48CAE4]" />
                  Target Protected Reserve
                </span>
                <span className="font-mono-nums font-bold text-[#48CAE4]">
                  {targetAllocation.protectedReserve}% · {targetReserveLiters.toLocaleString()} L
                </span>
              </div>
              <input
                type="range"
                aria-label="Target Protected Potable Reserve Percentage"
                min={tank.minProtectedReservePct}
                max={55}
                step={1}
                value={targetAllocation.protectedReserve}
                onChange={(e) => {
                  setCustomReservePct(Number(e.target.value));
                  setPlanAppliedFeedback(null);
                }}
                className="w-full accent-[#48CAE4] cursor-pointer h-2"
              />
              <div className="flex items-center justify-between text-[11px] font-mono-nums text-white/70">
                <span>
                  Delta:{' '}
                  <strong className="text-white">
                    {reserveDeltaLiters >= 0
                      ? `+${reserveDeltaLiters.toLocaleString()} L`
                      : `${reserveDeltaLiters.toLocaleString()} L`}
                  </strong>
                </span>
                <span>
                  Potable Buffer: <strong className="text-[#90E0EF]">~{targetAutonomyDays} days</strong>
                </span>
              </div>
            </div>

            {/* Zone-by-Zone Shift Breakdown */}
            <div className="space-y-2.5 text-sm">
              {[
                {
                  label: 'Toilet Flushing',
                  cur: allocation.toiletFlushing,
                  rec: targetAllocation.toiletFlushing,
                },
                {
                  label: 'Garden Irrigation',
                  cur: allocation.gardenIrrigation,
                  rec: targetAllocation.gardenIrrigation,
                },
                {
                  label: 'Cleaning & Dishwashing',
                  cur: allocation.cleaning,
                  rec: targetAllocation.cleaning,
                },
                {
                  label: 'Protected Potable Reserve',
                  cur: allocation.protectedReserve,
                  rec: targetAllocation.protectedReserve,
                },
              ].map((row) => {
                const liters = Math.round((tank.currentVolumeLiters * row.rec) / 100);
                return (
                  <div
                    key={row.label}
                    className="py-2 border-b border-white/12 last:border-b-0 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm text-white/90">{row.label}</span>
                      <div className="font-mono-nums text-xs sm:text-sm flex items-center gap-1.5 shrink-0">
                        <span className="text-white/55">{row.cur}%</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#48CAE4]" />
                        <span className="font-bold text-[#48CAE4]">{row.rec}%</span>
                        <span className="text-[11px] text-white/65">
                          ({liters.toLocaleString()} L)
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#48CAE4] transition-all duration-200"
                        style={{ width: `${row.rec}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {aiAnalysis?.reserveRationale && activePreset === 'recommended' && customReservePct === null && (
              <p className="text-xs text-[#C5E8F7] leading-relaxed">
                {aiAnalysis.reserveRationale}
              </p>
            )}

            {planAppliedFeedback && (
              <div className="rounded-xl bg-[#10B981]/20 border border-[#10B981]/45 px-3 py-2 text-xs text-[#D1FAE5] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                <span>{planAppliedFeedback}</span>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={isTargetSameAsCurrent}
              onClick={() => setConfirmPlanOpen(true)}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#00B4D8] hover:bg-[#48CAE4] disabled:opacity-55 text-[#061B2B] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              {isTargetSameAsCurrent ? 'Current Allocation Matches Plan' : 'Apply Smart Reserve Plan'}
              {!isTargetSameAsCurrent && <CheckCircle2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleOpenDistributionEditor}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              Customize in Smart Distribution
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* Water Availability Prediction + Historical Consumption Baseline */}
      {hasWeatherData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-[#00B4D8] dark:text-[#48CAE4]" />
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                7-Day Tank Storage Trajectory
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
              Past 7 days used to calibrate predictive campus demand
            </p>
            <WeeklyAnalyticsChart data={weeklyAnalytics} />
          </section>
        </div>
      )}

      {/* Current Weather Conditions, Tomorrow's Outlook & 24-Hour Hourly Forecast */}
      {hasWeatherData && weatherForecast.current && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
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
        </>
      )}

      {/* Explicit Forecast Disclaimer Banner */}
      <div className="rounded-xl bg-[#00B4D8]/10 dark:bg-[#48CAE4]/12 border border-[#00B4D8]/30 px-4 py-3 flex items-start gap-2.5 text-xs text-[#073B5C] dark:text-[#C5DCEE]">
        <Info className="w-4 h-4 text-[#00B4D8] dark:text-[#48CAE4] shrink-0 mt-0.5" />
        <span>
          <strong>Forecast Notice:</strong> Weather forecasts retrieved from Open-Meteo are
          statistical estimates, not confirmed rainfall. Estimated rainwater intake and projected
          tank availability never overwrite actual facility rain-sensor or ultrasonic tank telemetry.
        </span>
      </div>

      {/* Confirmation Dialog for Smart Reserve Plan */}
      <ConfirmModal
        open={confirmPlanOpen}
        title="Apply Smart Reserve Plan"
        description="Update campus valve allocation ratios across all four distribution zones based on your selected reserve recommendation?"
        confirmLabel="Apply Allocation"
        isLoading={applyingPlan}
        onCancel={() => setConfirmPlanOpen(false)}
        onConfirm={() => void handleApplyReservePlan()}
        details={[
          {
            label: 'Toilet Flushing',
            value: `${targetAllocation.toiletFlushing}% (${Math.round((tank.currentVolumeLiters * targetAllocation.toiletFlushing) / 100).toLocaleString()} L)`,
          },
          {
            label: 'Garden Irrigation',
            value: `${targetAllocation.gardenIrrigation}% (${Math.round((tank.currentVolumeLiters * targetAllocation.gardenIrrigation) / 100).toLocaleString()} L)`,
          },
          {
            label: 'Cleaning & Dishwashing',
            value: `${targetAllocation.cleaning}% (${Math.round((tank.currentVolumeLiters * targetAllocation.cleaning) / 100).toLocaleString()} L)`,
          },
          {
            label: 'Protected Potable Reserve',
            value: `${targetAllocation.protectedReserve}% (${targetReserveLiters.toLocaleString()} L)`,
          },
        ]}
      />
    </div>
  );
};
