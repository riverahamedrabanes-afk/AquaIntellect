/**
 * @file HarvestingScreen.tsx
 * @description Automated Rainwater Harvesting workflow screen visualizing
 * Rain Detection → First-Flush Diversion → Water Collection → Filtration →
 * Storage → Distribution with animated water drops and manual/automatic controls.
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CloudRain,
  Database,
  Droplets,
  Filter,
  GitBranch,
  Power,
  RotateCw,
  Waves,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import { OperatingMode } from '../../types/aqua';
import { ConfirmModal } from '../common/ConfirmModal';
import { StatusBadge } from '../common/StatusBadge';

const WORKFLOW_STAGES = [
  { id: 'rain', title: 'Rain Detection', subtitle: 'Optical & tipping-bucket gauge', Icon: CloudRain },
  { id: 'flush', title: 'First-Flush Diversion', subtitle: 'Initial roof runoff purge', Icon: RotateCw },
  { id: 'collect', title: 'Water Collection', subtitle: 'Roof gutter intake manifold', Icon: Droplets },
  { id: 'filter', title: 'Filtration', subtitle: '4-stage sediment + UF + UV-C', Icon: Filter },
  { id: 'storage', title: 'Storage', subtitle: '6,000 L smart campus tank', Icon: Database },
  { id: 'distribute', title: 'Distribution', subtitle: 'Solenoid zone delivery', Icon: GitBranch },
];

export const HarvestingScreen: React.FC = () => {
  const {
    harvesting,
    tank,
    operatingMode,
    setOperatingMode,
    togglePumpManual,
    triggerFirstFlush,
    setActiveHarvestStage,
    setActiveScreen,
  } = useAqua();

  const [confirmPumpOpen, setConfirmPumpOpen] = useState(false);

  const tankPct = Math.round((tank.currentVolumeLiters / tank.maxCapacityLiters) * 100);
  const firstFlushPct = Math.min(
    100,
    Math.round((harvesting.firstFlushDivertedLiters / harvesting.firstFlushTargetLiters) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => setActiveScreen('dashboard')}
            aria-label="Back to Dashboard"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] text-[#073B5C] dark:text-[#48CAE4] hover:border-[#00B4D8] transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#073B5C] dark:text-[#F0F7FC]">
              Automated Rainwater Harvesting
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#94B8D0] mt-0.5">
              Real-time roof catchment, first-flush diversion, and automated intake pipeline.
            </p>
          </div>
        </div>

        {/* Operating Mode Switcher */}
        <div className="flex items-center p-1 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] self-start sm:self-auto">
          {[OperatingMode.AUTOMATIC, OperatingMode.MANUAL].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setOperatingMode(mode)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                operatingMode === mode
                  ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                  : 'text-slate-600 dark:text-[#94B8D0]'
              }`}
            >
              {mode} Mode
            </button>
          ))}
        </div>
      </div>

      {/* Animated Rainwater Catchment Visual Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#073B5C] via-[#08466D] to-[#052940] dark:from-[#0B253B] dark:to-[#071929] text-white p-5 sm:p-6 shadow-[0_16px_38px_rgba(7,59,92,0.2)] dark:shadow-[0_16px_38px_rgba(0,0,0,0.45)]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Animated Raindrop SVG */}
          <div className="md:col-span-4 flex items-center justify-center">
            <svg viewBox="0 0 180 150" className="w-44 h-36" aria-hidden="true">
              {/* Cloud */}
              <path
                d="M46 58C35 58 27 50 27 40C27 31 34 23 43 22C47 13 56 8 67 8C80 8 91 16 94 28C96 27 99 27 102 27C114 27 123 36 123 47C123 53 119 58 113 58H46Z"
                fill="rgba(255,255,255,0.18)"
                stroke="#90E0EF"
                strokeWidth="1.8"
              />
              {/* Animated Raindrops when rainDetected */}
              {harvesting.rainDetected && (
                <g fill="#48CAE4">
                  <path d="M52 68 C52 68 47 76 47 80 A5 5 0 0 0 57 80 C57 76 52 68 52 68 Z" className="animate-rain-1" />
                  <path d="M75 72 C75 72 70 80 70 84 A5 5 0 0 0 80 84 C80 80 75 72 75 72 Z" className="animate-rain-2" />
                  <path d="M98 66 C98 66 93 74 93 78 A5 5 0 0 0 103 78 C103 74 98 66 98 66 Z" className="animate-rain-3" />
                </g>
              )}
              {/* Roof Gutter & Collection Channel */}
              <path
                d="M22 108 L84 88 L145 108"
                stroke="rgba(255,255,255,0.65)"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M145 108 V136"
                stroke={harvesting.collectionActive ? '#10B981' : 'rgba(255,255,255,0.35)'}
                strokeWidth="5"
                strokeLinecap="round"
              />
              <circle
                cx="145"
                cy="122"
                r="5"
                fill={harvesting.collectionActive ? '#48CAE4' : '#64748B'}
              />
            </svg>
          </div>

          <div className="md:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-[#90E0EF]">Catchment Sensor Telemetry</p>
                <h2 className="font-display text-xl sm:text-2xl font-bold mt-0.5">
                  {harvesting.rainDetected
                    ? `Active Rainfall · ${harvesting.rainfallIntensityMmHr} mm/hr`
                    : 'Dry Weather · Collection Standby'}
                </h2>
              </div>
              <StatusBadge
                status={harvesting.collectionActive ? 'Active' : 'Standby'}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono-nums">
              <div className="rounded-xl bg-white/10 p-3">
                <span className="text-white/70 block">Intake Flow</span>
                <span className="text-base font-bold mt-0.5 block">
                  {harvesting.intakeFlowLpm} L/min
                </span>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <span className="text-white/70 block">First-Flush Diverter</span>
                <span className="text-base font-bold mt-0.5 block">
                  {harvesting.firstFlushStatus}
                </span>
              </div>
              <div className="rounded-xl bg-white/10 p-3 col-span-2 sm:col-span-1">
                <span className="text-white/70 block">Tank Fill Level</span>
                <span className="text-base font-bold mt-0.5 block">
                  {tankPct}% ({tank.currentVolumeLiters.toLocaleString()} L)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={triggerFirstFlush}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00B4D8] hover:bg-[#48CAE4] text-[#061B2B] text-xs font-bold transition-colors whitespace-nowrap"
              >
                Run First-Flush Purge
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen('quality')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Check Water Quality
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6-Stage End-to-End Harvesting Workflow */}
      <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
        <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-4">
          End-to-End Harvesting Pipeline
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {WORKFLOW_STAGES.map((stage, idx) => {
            const Icon = stage.Icon;
            const isActive = idx === harvesting.activeStageIndex;
            const isCompleted = idx < harvesting.activeStageIndex;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveHarvestStage(idx)}
                className={`relative text-left rounded-2xl p-4 border transition-all ${
                  isActive
                    ? 'bg-[#073B5C] text-white border-[#073B5C] dark:bg-[#00B4D8]/20 dark:border-[#48CAE4] shadow-md'
                    : isCompleted
                    ? 'bg-[#10B981]/8 dark:bg-[#10B981]/12 border-[#10B981]/30'
                    : 'bg-[#F4F9FC] dark:bg-[#061B2B] border-slate-200/70 dark:border-[#1B3A54]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      isActive
                        ? 'bg-white/15 text-[#48CAE4]'
                        : isCompleted
                        ? 'bg-[#10B981]/20 text-[#059669] dark:text-[#34D399]'
                        : 'bg-[#00B4D8]/12 text-[#073B5C] dark:text-[#48CAE4]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span
                    className={`font-mono-nums text-[11px] font-bold ${
                      isActive ? 'text-[#90E0EF]' : 'text-slate-400 dark:text-[#6B93B0]'
                    }`}
                  >
                    0{idx + 1}
                  </span>
                </div>
                <p
                  className={`mt-3 text-sm font-semibold ${
                    isActive ? 'text-white' : 'text-[#102A43] dark:text-[#F0F7FC]'
                  }`}
                >
                  {stage.title}
                </p>
                <p
                  className={`mt-0.5 text-[11px] ${
                    isActive ? 'text-white/75' : 'text-slate-500 dark:text-[#94B8D0]'
                  }`}
                >
                  {stage.subtitle}
                </p>
                {idx < WORKFLOW_STAGES.length - 1 && (
                  <ArrowRight className="hidden lg:block w-4 h-4 text-[#00B4D8] absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 bg-white dark:bg-[#0B2235] rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* First-Flush & Pump Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              First-Flush Mechanism
            </h2>
            <StatusBadge
              status={
                harvesting.firstFlushStatus === 'Completed'
                  ? 'Active'
                  : harvesting.firstFlushStatus === 'Diverting'
                  ? 'Pending'
                  : 'Standby'
              }
              compact
            />
          </div>
          <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0]">
            Automatically diverts the initial {harvesting.firstFlushTargetLiters} L of roof runoff
            carrying dust and bird droppings before opening the filtration intake valve.
          </p>
          <div className="mt-4 space-y-1.5">
            <div className="flex justify-between text-xs font-mono-nums">
              <span className="text-slate-500 dark:text-[#94B8D0]">Diversion Chamber</span>
              <span className="font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                {harvesting.firstFlushDivertedLiters} / {harvesting.firstFlushTargetLiters} L
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-[#12304A] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#10B981] transition-all duration-500"
                style={{ width: `${firstFlushPct}%` }}
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                Pump &amp; Storage Control
              </h2>
              <StatusBadge status={harvesting.pumpRunning ? 'Active' : 'Standby'} compact />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs font-mono-nums">
              <div className="rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] p-3">
                <span className="text-slate-500 dark:text-[#94B8D0] block">Pump Speed</span>
                <span className="text-base font-bold text-[#073B5C] dark:text-[#48CAE4]">
                  {harvesting.pumpRpm} RPM
                </span>
              </div>
              <div className="rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] p-3">
                <span className="text-slate-500 dark:text-[#94B8D0] block">Operating Mode</span>
                <span className="text-base font-bold text-[#102A43] dark:text-[#F0F7FC]">
                  {operatingMode}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmPumpOpen(true)}
              className="min-h-[44px] flex-1 px-4 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Power className="w-4 h-4" />
              {harvesting.pumpRunning ? 'Stop Booster Pump' : 'Start Booster Pump'}
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('quality')}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1B3A54] text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Waves className="w-4 h-4" />
              Filtration Details
            </button>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={confirmPumpOpen}
        title={harvesting.pumpRunning ? 'Stop Main Booster Pump?' : 'Start Main Booster Pump?'}
        description={
          harvesting.pumpRunning
            ? 'Stopping the main booster pump will pause pressurized distribution to campus flushing and cleaning pipelines.'
            : 'Starting the booster pump will energize active distribution lines according to the current valve schedule.'
        }
        confirmLabel={harvesting.pumpRunning ? 'Stop Pump' : 'Start Pump'}
        variant={harvesting.pumpRunning ? 'warning' : 'primary'}
        onConfirm={() => {
          togglePumpManual();
          setConfirmPumpOpen(false);
        }}
        onCancel={() => setConfirmPumpOpen(false)}
      />
    </div>
  );
};
