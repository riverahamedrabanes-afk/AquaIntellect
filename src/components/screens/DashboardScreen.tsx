/**
 * @file DashboardScreen.tsx
 * @description Main Home Screen for AquaIntellect featuring the Welcome banner,
 * animated smart water tank visualization, 5 water resource KPI cards,
 * interactive weekly consumption analytics, 7-point hardware system overview,
 * and quick action controls.
 */

import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CloudRain,
  Droplets,
  FileBarChart2,
  GitBranch,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Waves,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAqua } from '../../context/AquaContext';
import { SensorStatus } from '../../types/aqua';
import { WeeklyAnalyticsChart } from '../common/Charts';
import { SkeletonCard } from '../common/SkeletonCard';
import { StatusBadge } from '../common/StatusBadge';

export const DashboardScreen: React.FC = () => {
  const {
    tank,
    sensors,
    quality,
    harvesting,
    weeklyAnalytics,
    weatherForecast,
    setActiveScreen,
    isRefreshing,
    justLaunched,
  } = useAqua();

  const capacityPct = Math.min(
    100,
    Math.max(0, Math.round((tank.currentVolumeLiters / tank.maxCapacityLiters) * 100))
  );

  // Smooth water level rise & volume count-up during the post-launch reveal
  const [introProgress, setIntroProgress] = useState<number>(() => (justLaunched ? 0 : 1));

  useEffect(() => {
    if (!justLaunched) {
      setIntroProgress(1);
      return;
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setIntroProgress(1);
      return;
    }

    let rafId = 0;
    const duration = 980;
    const delayMs = 140;
    const start = performance.now() + delayMs;

    const tick = (now: number) => {
      if (now < start) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const t = Math.min(1, (now - start) / duration);
      // Cubic ease-out for natural fluid settling
      const eased = 1 - Math.pow(1 - t, 3);
      setIntroProgress(eased);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [justLaunched]);

  const animatedCapacityPct = Math.round(capacityPct * introProgress);
  const animatedVolumeLiters = Math.round(tank.currentVolumeLiters * introProgress);

  const tankStatus: SensorStatus =
    capacityPct <= tank.criticalWaterThresholdPct
      ? SensorStatus.CRITICAL
      : capacityPct <= tank.lowWaterThresholdPct
      ? SensorStatus.WARNING
      : SensorStatus.NORMAL;

  // Dynamic fill height in SVG tank (inner chamber height = 160px, y from 26 to 186)
  const fillHeight = (animatedCapacityPct / 100) * 160;
  const waterSurfaceY = 186 - fillHeight;

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const stats = [
    {
      label: 'Total Collected Rainwater',
      value: `${tank.totalCollectedLiters.toLocaleString()} L`,
      sub: 'Cumulative campus yield',
      accent: 'text-[#00B4D8] dark:text-[#48CAE4]',
    },
    {
      label: 'Available Water Supply',
      value: `${tank.currentVolumeLiters.toLocaleString()} L`,
      sub: `${capacityPct}% of ${tank.maxCapacityLiters.toLocaleString()} L tank`,
      accent: 'text-[#073B5C] dark:text-[#F0F7FC]',
    },
    {
      label: 'Potable Water Reserve',
      value: `${tank.potableReserveLiters.toLocaleString()} L`,
      sub: quality.potableDispenseLocked ? 'Safety Lock Active' : 'PNSDW Lab Verified',
      accent: quality.potableDispenseLocked
        ? 'text-[#D97706] dark:text-[#FBBF24]'
        : 'text-[#10B981]',
    },
    {
      label: 'Non-Potable Reserve',
      value: `${tank.nonPotableReserveLiters.toLocaleString()} L`,
      sub: 'Flushing, irrigation & cleaning',
      accent: 'text-[#00B4D8] dark:text-[#48CAE4]',
    },
    {
      label: 'Daily Water Consumption',
      value: `${tank.dailyConsumptionLiters.toLocaleString()} L`,
      sub: 'Avg. campus draw today',
      accent: 'text-[#073B5C] dark:text-[#F0F7FC]',
    },
  ];

  const systemItems = [
    {
      name: 'Water Level Sensor',
      detail: `${tank.currentVolumeLiters.toLocaleString()} L · ${capacityPct}%`,
      status: sensors.waterLevel?.status ?? SensorStatus.NORMAL,
    },
    {
      name: 'pH Sensor',
      detail: `${sensors.ph?.value ?? 7.2} pH`,
      status: sensors.ph?.status ?? SensorStatus.NORMAL,
    },
    {
      name: 'TDS Sensor',
      detail: `${sensors.tds?.value ?? 142} ppm`,
      status: sensors.tds?.status ?? SensorStatus.NORMAL,
    },
    {
      name: 'Turbidity Sensor',
      detail: `${sensors.turbidity?.value ?? 1.4} NTU`,
      status: sensors.turbidity?.status ?? SensorStatus.NORMAL,
    },
    {
      name: 'Flow Sensor',
      detail: `${sensors.flowRate?.value ?? 18.6} L/min`,
      status: sensors.flowRate?.status ?? SensorStatus.NORMAL,
    },
    {
      name: 'Pump Status',
      detail: harvesting.pumpRunning ? `Running (${harvesting.pumpRpm} RPM)` : 'Standby (0 RPM)',
      status: harvesting.pumpRunning ? ('Active' as const) : ('Standby' as const),
    },
    {
      name: 'UV-C Disinfection Status',
      detail: quality.uvcActive
        ? `Active · ${quality.uvcIntensityMwCm2} mW/cm²`
        : 'Offline · Potable Locked',
      status: quality.uvcActive ? ('Active' as const) : SensorStatus.CRITICAL,
    },
  ];

  const quickActions = [
    {
      label: 'View Water Quality',
      subtitle: quality.potableDispenseLocked ? 'Safety Lock Active' : 'PNSDW Compliant',
      Icon: quality.potableDispenseLocked ? ShieldAlert : ShieldCheck,
      screen: 'quality' as const,
      tint: 'bg-[#00B4D8]/12 text-[#073B5C] dark:text-[#48CAE4]',
    },
    {
      label: 'Manage Distribution',
      subtitle: 'Valves & Allocations',
      Icon: GitBranch,
      screen: 'distribution' as const,
      tint: 'bg-[#10B981]/12 text-[#059669] dark:text-[#34D399]',
    },
    {
      label: 'View Forecast',
      subtitle: weatherForecast.current
        ? `${weatherForecast.current.temperatureC}°C · ${weatherForecast.current.rainProbabilityNowPct}% rain`
        : 'Open-Meteo 7-Day Engine',
      Icon: CloudRain,
      screen: 'forecast' as const,
      tint: 'bg-[#073B5C]/10 dark:bg-[#48CAE4]/12 text-[#073B5C] dark:text-[#48CAE4]',
    },
    {
      label: 'Generate Report',
      subtitle: 'Yield & CSV Analytics',
      Icon: FileBarChart2,
      screen: 'reports' as const,
      tint: 'bg-[#F59E0B]/12 text-[#B45309] dark:text-[#FBBF24]',
    },
  ];

  if (isRefreshing) {
    return (
      <div className="space-y-4">
        <SkeletonCard heightClass="h-24" />
        <SkeletonCard heightClass="h-64" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <SkeletonCard heightClass="h-28" />
          <SkeletonCard heightClass="h-28" />
          <SkeletonCard heightClass="h-28" />
          <SkeletonCard heightClass="h-28" />
          <SkeletonCard heightClass="h-28" />
        </div>
      </div>
    );
  }

  const revealEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <motion.section
        initial={justLaunched ? { opacity: 0, y: 12 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: justLaunched ? 0.04 : 0, ease: revealEase }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#073B5C] dark:text-[#F0F7FC] text-balance">
            Campus Water Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#94B8D0]">
            Quezon City University rainwater harvesting, filtration, and smart distribution.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0]">
          <span>{formattedDate}</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setActiveScreen('forecast')}
            className="inline-flex items-center gap-1.5 font-medium text-[#073B5C] dark:text-[#48CAE4] hover:underline text-left"
          >
            <CloudRain className="w-4 h-4 text-[#00B4D8] shrink-0" />
            {weatherForecast.current ? (
              <span>
                QCU Forecast: {weatherForecast.current.temperatureC}°C ·{' '}
                {weatherForecast.current.conditionDetail}
                {weatherForecast.isOutdated ? ' (Outdated)' : ''}
              </span>
            ) : weatherForecast.isFetching ? (
              <span>QCU Forecast: Syncing Open-Meteo...</span>
            ) : (
              <span>QCU Forecast: Unavailable</span>
            )}
          </button>
          {harvesting.rainDetected && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-[#059669] dark:text-[#34D399]">
                Rain Sensor: {harvesting.rainfallIntensityMmHr} mm/hr
              </span>
            </>
          )}
        </div>
      </motion.section>

      {/* Main Smart Water Tank Hero Card */}
      <motion.section
        initial={justLaunched ? { opacity: 0, y: 18, scale: 0.985 } : false}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, delay: justLaunched ? 0.1 : 0, ease: revealEase }}
        className="rounded-3xl bg-gradient-to-br from-[#073B5C] via-[#08466D] to-[#062942] dark:from-[#0B253B] dark:via-[#0D2E4A] dark:to-[#071929] text-white p-5 sm:p-7 shadow-[0_18px_45px_rgba(7,59,92,0.22)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.45)] border border-white/10 dark:border-[#1E4466]"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Animated Smart Water Tank Visual */}
          <div className="md:col-span-5 flex flex-col items-center justify-center">
            <div className="relative w-48 sm:w-56">
              <svg
                viewBox="0 0 220 225"
                className="w-full h-auto drop-shadow-[0_14px_24px_rgba(0,0,0,0.3)]"
                role="img"
                aria-label={`Main campus water tank at ${capacityPct}% capacity (${tank.currentVolumeLiters} of ${tank.maxCapacityLiters} liters)`}
              >
                <defs>
                  <linearGradient id="tankShell" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
                    <stop offset="25%" stopColor="#FFFFFF" stopOpacity="0.06" />
                    <stop offset="85%" stopColor="#00B4D8" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.22" />
                  </linearGradient>
                  <linearGradient id="waterFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={tankStatus === SensorStatus.CRITICAL ? '#F87171' : '#48CAE4'}
                    />
                    <stop
                      offset="55%"
                      stopColor={tankStatus === SensorStatus.CRITICAL ? '#EF4444' : '#00B4D8'}
                    />
                    <stop
                      offset="100%"
                      stopColor={tankStatus === SensorStatus.CRITICAL ? '#991B1B' : '#055B87'}
                    />
                  </linearGradient>
                  <clipPath id="tankChamberClip">
                    <rect x="44" y="26" width="132" height="160" rx="18" />
                  </clipPath>
                </defs>

                {/* Inlet pipe */}
                <path
                  d="M110 4 V26"
                  stroke="#48CAE4"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <rect x="92" y="18" width="36" height="9" rx="4" fill="#90E0EF" fillOpacity="0.85" />

                {/* Tank Outer Shell */}
                <rect
                  x="40"
                  y="22"
                  width="140"
                  height="168"
                  rx="22"
                  fill="url(#tankShell)"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="2"
                />

                {/* Animated Water Volume inside clipped chamber */}
                <g clipPath="url(#tankChamberClip)">
                  <rect
                    x="44"
                    y={waterSurfaceY}
                    width="132"
                    height={fillHeight + 10}
                    fill="url(#waterFill)"
                    className={justLaunched ? undefined : 'transition-all duration-700'}
                  />

                  {/* Animated Wave Layers */}
                  {animatedCapacityPct > 2 && (
                    <g transform={`translate(0, ${waterSurfaceY - 8})`}>
                      <g className="animate-wave-slow">
                        <path
                          d="M0 8 Q 22 0 44 8 T 88 8 T 132 8 T 176 8 T 220 8 T 264 8 T 308 8 V 28 H 0 Z"
                          fill="#90E0EF"
                          fillOpacity="0.45"
                        />
                      </g>
                      <g className="animate-wave-fast">
                        <path
                          d="M0 10 Q 22 17 44 10 T 88 10 T 132 10 T 176 10 T 220 10 T 264 10 T 308 10 V 28 H 0 Z"
                          fill={tankStatus === SensorStatus.CRITICAL ? '#FCA5A5' : '#48CAE4'}
                          fillOpacity="0.65"
                        />
                      </g>
                    </g>
                  )}

                  {/* Rising bubbles when harvesting */}
                  {harvesting.rainDetected && capacityPct > 15 && (
                    <g fill="white" fillOpacity="0.55">
                      <circle cx="80" cy="172" r="2.5" className="animate-bubble-1" />
                      <circle cx="115" cy="176" r="2" className="animate-bubble-2" />
                      <circle cx="142" cy="170" r="3" className="animate-bubble-3" />
                    </g>
                  )}

                  {/* Glass specular highlight */}
                  <rect
                    x="52"
                    y="34"
                    width="12"
                    height="140"
                    rx="6"
                    fill="white"
                    fillOpacity="0.14"
                  />
                </g>

                {/* Graduation Ticks */}
                {[
                  { pct: '100%', y: 34 },
                  { pct: '75%', y: 74 },
                  { pct: '50%', y: 114 },
                  { pct: '25%', y: 154 },
                ].map((tick) => (
                  <g key={tick.pct}>
                    <line
                      x1="168"
                      x2="180"
                      y1={tick.y}
                      y2={tick.y}
                      stroke="rgba(255,255,255,0.45)"
                      strokeWidth="1.5"
                    />
                    <text
                      x="185"
                      y={tick.y + 3.5}
                      fill="rgba(255,255,255,0.72)"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tick.pct}
                    </text>
                  </g>
                ))}

                {/* Base stand & outlet */}
                <rect x="60" y="190" width="100" height="8" rx="4" fill="rgba(255,255,255,0.22)" />
                <path
                  d="M110 198 V214 H148"
                  stroke="#10B981"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            </div>
          </div>

          {/* Tank Telemetry Details */}
          <div className="md:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#90E0EF]">
                  QCU Main Smart Storage Tank · Ultrasonic Level
                </p>
                <div className="mt-1.5 flex items-baseline gap-3">
                  <span className="font-mono-nums text-4xl sm:text-5xl font-bold tracking-tight">
                    {animatedCapacityPct}%
                  </span>
                  <span className="text-sm sm:text-base text-white/80 font-medium">
                    Capacity
                  </span>
                </div>
              </div>
              <StatusBadge status={tankStatus} />
            </div>

            <div className="font-mono-nums text-lg sm:text-xl font-semibold text-white/95">
              {animatedVolumeLiters.toLocaleString()} L{' '}
              <span className="text-white/55 font-normal">
                / {tank.maxCapacityLiters.toLocaleString()} L
              </span>
            </div>

            {/* Clean capacity progress bar */}
            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    justLaunched ? '' : 'transition-all duration-700'
                  } ${
                    tankStatus === SensorStatus.CRITICAL
                      ? 'bg-[#EF4444]'
                      : tankStatus === SensorStatus.WARNING
                      ? 'bg-[#F59E0B]'
                      : 'bg-gradient-to-r from-[#00B4D8] to-[#10B981]'
                  }`}
                  style={{ width: `${animatedCapacityPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-white/75 font-mono-nums">
                <span>Low Alert: {tank.lowWaterThresholdPct}%</span>
                <span>Protected Reserve: {tank.potableReserveLiters.toLocaleString()} L</span>
              </div>
            </div>

            {/* Action link to Harvesting Pipeline */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setActiveScreen('harvesting')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white/14 hover:bg-white/22 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Droplets className="w-4 h-4 text-[#48CAE4]" />
                <span>Harvesting Pipeline</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-80" />
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen('distribution')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00B4D8] hover:bg-[#48CAE4] text-[#061B2B] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <GitBranch className="w-4 h-4" />
                <span>Manage Distribution</span>
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Water Statistics Grid */}
      <motion.section
        aria-labelledby="water-stats-heading"
        initial={justLaunched ? { opacity: 0, y: 16 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: justLaunched ? 0.24 : 0, ease: revealEase }}
      >
        <h2
          id="water-stats-heading"
          className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-3"
        >
          Water Statistics
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={justLaunched ? { opacity: 0, y: 14 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: justLaunched ? 0.26 + idx * 0.05 : 0,
                ease: revealEase,
              }}
              className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4 shadow-[0_4px_18px_rgba(7,59,92,0.04)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.3)]"
            >
              <p className="text-xs font-medium text-slate-500 dark:text-[#94B8D0] leading-snug">
                {stat.label}
              </p>
              <p className={`mt-2 font-mono-nums text-xl sm:text-2xl font-bold ${stat.accent}`}>
                {stat.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-[#7FA4BF] truncate">
                {stat.sub}
              </p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Quick Actions */}
      <motion.section
        aria-labelledby="quick-actions-heading"
        initial={justLaunched ? { opacity: 0, y: 16 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: justLaunched ? 0.42 : 0, ease: revealEase }}
      >
        <h2
          id="quick-actions-heading"
          className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-3"
        >
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.map((action, idx) => {
            const Icon = action.Icon;
            return (
              <motion.button
                key={action.label}
                type="button"
                initial={justLaunched ? { opacity: 0, y: 14 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.38,
                  delay: justLaunched ? 0.44 + idx * 0.045 : 0,
                  ease: revealEase,
                }}
                onClick={() => setActiveScreen(action.screen)}
                className="min-h-[76px] text-left rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4 shadow-[0_4px_16px_rgba(7,59,92,0.04)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.28)] hover:border-[#00B4D8]/60 dark:hover:border-[#48CAE4]/60 transition-all active:scale-[0.98] flex items-center gap-3.5"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${action.tint}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#102A43] dark:text-[#F0F7FC] truncate">
                    {action.label}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#94B8D0] truncate">
                    {action.subtitle}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.section>

      {/* Weekly Consumption Analytics + Real-Time System Overview */}
      <motion.div
        initial={justLaunched ? { opacity: 0, y: 18 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: justLaunched ? 0.56 : 0, ease: revealEase }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
      >
        {/* Interactive Weekly Consumption Chart */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_4px_18px_rgba(7,59,92,0.04)] dark:shadow-[0_6px_24px_rgba(0,0,0,0.3)] flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                Weekly Consumption Analytics
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#94B8D0] mt-0.5">
                Campus water demand vs. harvested rainwater intake (7-day rolling)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveScreen('reports')}
              className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#073B5C] dark:text-[#48CAE4] hover:bg-slate-100 dark:hover:bg-[#12304A] transition-colors whitespace-nowrap shrink-0"
            >
              Full Reports
            </button>
          </div>
          <WeeklyAnalyticsChart data={weeklyAnalytics} />
        </section>

        {/* System Overview Conditions */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_4px_18px_rgba(7,59,92,0.04)] dark:shadow-[0_6px_24px_rgba(0,0,0,0.3)]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              System Overview
            </h2>
            <button
              type="button"
              onClick={() => setActiveScreen('monitoring')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#00B4D8] dark:text-[#48CAE4] hover:underline"
            >
              <Activity className="w-3.5 h-3.5" />
              Live Sensors
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#16344D]">
            {systemItems.map((item, idx) => (
              <motion.div
                key={item.name}
                initial={justLaunched ? { opacity: 0, x: 10 } : false}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.34,
                  delay: justLaunched ? 0.62 + idx * 0.04 : 0,
                  ease: revealEase,
                }}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#102A43] dark:text-[#F0F7FC] truncate">
                    {item.name}
                  </p>
                  <p className="text-xs font-mono-nums text-slate-500 dark:text-[#94B8D0]">
                    {item.detail}
                  </p>
                </div>
                <StatusBadge status={item.status} compact />
              </motion.div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-[#16344D] flex items-center justify-between text-xs text-slate-500 dark:text-[#94B8D0]">
            <span className="inline-flex items-center gap-1.5">
              <Thermometer className="w-3.5 h-3.5 text-[#00B4D8]" />
              Temp: {sensors.temperature?.value ?? 26.8} °C
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Waves className="w-3.5 h-3.5 text-[#10B981]" />
              First-Flush: {harvesting.firstFlushStatus}
            </span>
          </div>
        </section>
      </motion.div>
    </div>
  );
};
