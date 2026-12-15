/**
 * @file DashboardScreen.tsx
 * @description Main Home Screen for AquaIntellect featuring the Welcome Header,
 * modular AnimatedWaterTank component showing percentage and liters, interactive
 * Live Sensor Status Indicators, 5 Water Statistics KPI cards, Quick Action
 * cards with deep ocean blue and aqua styling, and Weekly Consumption Analytics.
 */

import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CloudRain,
  Droplets,
  FileBarChart2,
  FlaskConical,
  Gauge,
  GitBranch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Waves,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAqua } from '../../context/AquaContext';
import { AppScreen, SensorStatus } from '../../types/aqua';
import { WeeklyAnalyticsChart } from '../common/Charts';
import { SkeletonCard } from '../common/SkeletonCard';
import { StatusBadge } from '../common/StatusBadge';
import { AnimatedWaterTank } from '../dashboard/AnimatedWaterTank';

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

  const liveSensorIndicators: {
    name: string;
    shortLabel: string;
    detail: string;
    status: SensorStatus | 'Active' | 'Standby';
    targetScreen: AppScreen;
    Icon: React.FC<{ className?: string }>;
  }[] = [
    {
      name: 'Water Level Sensor',
      shortLabel: 'Tank Level',
      detail: `${tank.currentVolumeLiters.toLocaleString()} L · ${capacityPct}%`,
      status: sensors.waterLevel?.status ?? SensorStatus.NORMAL,
      targetScreen: 'monitoring',
      Icon: Waves,
    },
    {
      name: 'pH Sensor',
      shortLabel: 'pH Balance',
      detail: `${sensors.ph?.value ?? 7.2} pH`,
      status: sensors.ph?.status ?? SensorStatus.NORMAL,
      targetScreen: 'quality',
      Icon: FlaskConical,
    },
    {
      name: 'TDS Sensor',
      shortLabel: 'TDS Purity',
      detail: `${sensors.tds?.value ?? 142} ppm`,
      status: sensors.tds?.status ?? SensorStatus.NORMAL,
      targetScreen: 'quality',
      Icon: Sparkles,
    },
    {
      name: 'Turbidity Sensor',
      shortLabel: 'Turbidity',
      detail: `${sensors.turbidity?.value ?? 1.4} NTU`,
      status: sensors.turbidity?.status ?? SensorStatus.NORMAL,
      targetScreen: 'quality',
      Icon: Droplets,
    },
    {
      name: 'Flow Sensor',
      shortLabel: 'Intake Flow',
      detail: `${sensors.flowRate?.value ?? 18.6} L/min`,
      status: sensors.flowRate?.status ?? SensorStatus.NORMAL,
      targetScreen: 'monitoring',
      Icon: Gauge,
    },
    {
      name: 'Pump Status',
      shortLabel: 'Booster Pump',
      detail: harvesting.pumpRunning ? `${harvesting.pumpRpm} RPM` : 'Standby (0 RPM)',
      status: harvesting.pumpRunning ? ('Active' as const) : ('Standby' as const),
      targetScreen: 'harvesting',
      Icon: Activity,
    },
    {
      name: 'UV-C Disinfection Status',
      shortLabel: 'UV-C Reactor',
      detail: quality.uvcActive
        ? `${quality.uvcIntensityMwCm2} mW/cm²`
        : 'Offline · Locked',
      status: quality.uvcActive ? ('Active' as const) : SensorStatus.CRITICAL,
      targetScreen: 'quality',
      Icon: Zap,
    },
  ];

  const quickActions = [
    {
      label: 'View Water Quality',
      subtitle: quality.potableDispenseLocked ? 'Safety Lock Active' : 'PNSDW Compliant',
      Icon: quality.potableDispenseLocked ? ShieldAlert : ShieldCheck,
      screen: 'quality' as const,
      cardTint:
        'bg-white dark:bg-[#0B2235] border-slate-200/80 dark:border-[#1B3A54] hover:border-[#00B4D8]/65 dark:hover:border-[#48CAE4]/65',
      iconTint:
        'bg-[#073B5C] text-[#48CAE4] dark:bg-[#00B4D8]/18 dark:text-[#48CAE4]',
    },
    {
      label: 'Manage Distribution',
      subtitle: 'Valves & Allocations',
      Icon: GitBranch,
      screen: 'distribution' as const,
      cardTint:
        'bg-white dark:bg-[#0B2235] border-slate-200/80 dark:border-[#1B3A54] hover:border-[#00B4D8]/65 dark:hover:border-[#48CAE4]/65',
      iconTint:
        'bg-[#00B4D8]/15 text-[#073B5C] dark:bg-[#48CAE4]/15 dark:text-[#48CAE4]',
    },
    {
      label: 'Predictive Allocation',
      subtitle: weatherForecast.current
        ? `${weatherForecast.current.temperatureC}°C · ${weatherForecast.current.rainProbabilityNowPct}% rain`
        : '7-Day Rain & AI Insights',
      Icon: CloudRain,
      screen: 'forecast' as const,
      cardTint:
        'bg-white dark:bg-[#0B2235] border-slate-200/80 dark:border-[#1B3A54] hover:border-[#00B4D8]/65 dark:hover:border-[#48CAE4]/65',
      iconTint:
        'bg-[#073B5C]/10 text-[#073B5C] dark:bg-[#00B4D8]/20 dark:text-[#90E0EF]',
    },
    {
      label: 'Generate Report',
      subtitle: 'PDF & CSV Administration',
      Icon: FileBarChart2,
      screen: 'reports' as const,
      cardTint:
        'bg-white dark:bg-[#0B2235] border-slate-200/80 dark:border-[#1B3A54] hover:border-[#00B4D8]/65 dark:hover:border-[#48CAE4]/65',
      iconTint:
        'bg-[#00B4D8]/12 text-[#0077B6] dark:bg-[#48CAE4]/15 dark:text-[#90E0EF]',
    },
  ];

  if (isRefreshing) {
    return (
      <div className="space-y-4">
        <SkeletonCard heightClass="h-24" />
        <SkeletonCard heightClass="h-64" />
        <SkeletonCard heightClass="h-28" />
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
      {/* Welcome Header */}
      <motion.section
        initial={justLaunched ? { opacity: 0, y: 12 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: justLaunched ? 0.04 : 0, ease: revealEase }}
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-1"
      >
        <div>
          <p className="text-xs font-semibold text-[#0077B6] dark:text-[#48CAE4]">
            Quezon City University · Smart Water Station
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#073B5C] dark:text-[#F0F7FC] text-balance">
            Campus Water Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#94B8D0]">
            Real-time rainwater harvesting, multi-stage filtration, and campus distribution control.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0]">
          <span>{formattedDate}</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setActiveScreen('forecast')}
            className="min-h-[36px] inline-flex items-center gap-1.5 font-medium text-[#073B5C] dark:text-[#48CAE4] hover:underline text-left"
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
          {/* Modular Animated Smart Water Tank Component */}
          <div className="md:col-span-5 flex flex-col items-center justify-center">
            <AnimatedWaterTank
              capacityPct={capacityPct}
              animatedCapacityPct={animatedCapacityPct}
              currentLiters={tank.currentVolumeLiters}
              animatedLiters={animatedVolumeLiters}
              maxCapacityLiters={tank.maxCapacityLiters}
              status={tankStatus}
              isHarvesting={harvesting.rainDetected}
              justLaunched={justLaunched}
            />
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
                      : 'bg-gradient-to-r from-[#00B4D8] to-[#48CAE4]'
                  }`}
                  style={{ width: `${animatedCapacityPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-white/75 font-mono-nums">
                <span>Low Alert: {tank.lowWaterThresholdPct}%</span>
                <span>Protected Reserve: {tank.potableReserveLiters.toLocaleString()} L</span>
              </div>
            </div>

            {/* Action links to Harvesting & Distribution */}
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

      {/* Live Sensor Status Indicators */}
      <motion.section
        aria-labelledby="live-sensors-heading"
        initial={justLaunched ? { opacity: 0, y: 16 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: justLaunched ? 0.18 : 0, ease: revealEase }}
        className="space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2
              id="live-sensors-heading"
              className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]"
            >
              Live Sensor Status Indicators
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#94B8D0]">
              Tap any channel to inspect real-time telemetry and calibration ranges
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('monitoring')}
            className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4] hover:bg-[#00B4D8]/10 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Activity className="w-3.5 h-3.5 text-[#00B4D8]" />
            <span>Open Telemetry</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          {liveSensorIndicators.map((sensor) => {
            const Icon = sensor.Icon;
            return (
              <button
                key={sensor.name}
                type="button"
                onClick={() => setActiveScreen(sensor.targetScreen)}
                className="min-h-[88px] text-left rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] hover:border-[#00B4D8]/60 dark:hover:border-[#48CAE4]/60 p-3 shadow-[0_4px_14px_rgba(7,59,92,0.04)] dark:shadow-[0_6px_20px_rgba(0,0,0,0.28)] transition-all active:scale-[0.98] flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="w-7 h-7 rounded-lg bg-[#073B5C]/8 dark:bg-[#00B4D8]/15 text-[#073B5C] dark:text-[#48CAE4] flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <StatusBadge status={sensor.status} compact />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-[#94B8D0] truncate">
                    {sensor.shortLabel}
                  </p>
                  <p className="font-mono-nums text-xs font-bold text-[#102A43] dark:text-[#F0F7FC] truncate mt-0.5">
                    {sensor.detail}
                  </p>
                </div>
              </button>
            );
          })}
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

      {/* Quick Action Cards (Deep Ocean Blue & Aqua Styling) */}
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
                className={`group min-h-[78px] text-left rounded-2xl border p-4 shadow-[0_4px_16px_rgba(7,59,92,0.05)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.28)] transition-all active:scale-[0.98] flex items-center justify-between gap-3 ${action.cardTint}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${action.iconTint}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#073B5C] dark:text-[#F0F7FC] truncate">
                      {action.label}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#94B8D0] truncate">
                      {action.subtitle}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#00B4D8] dark:text-[#48CAE4] opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 hidden sm:block" />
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
            {liveSensorIndicators.map((item, idx) => (
              <motion.button
                key={item.name}
                type="button"
                onClick={() => setActiveScreen(item.targetScreen)}
                initial={justLaunched ? { opacity: 0, x: 10 } : false}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.34,
                  delay: justLaunched ? 0.62 + idx * 0.04 : 0,
                  ease: revealEase,
                }}
                className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F4F9FC]/70 dark:hover:bg-[#061B2B]/60 rounded-lg px-1.5 -mx-1.5 transition-colors"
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
              </motion.button>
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
