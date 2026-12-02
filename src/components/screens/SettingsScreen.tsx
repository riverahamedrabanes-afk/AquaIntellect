/**
 * @file SettingsScreen.tsx
 * @description Clean mobile-first System Settings screen for AquaIntellect.
 * Provides Global Light/Dark Theme switching, Operating Mode selection,
 * Tank Capacity & Reserve limits, Sensor operating ranges, Alert preferences,
 * and Telemetry mode selection without exposed account or developer clutter.
 */

import React, { useState } from 'react';
import {
  Bell,
  Cpu,
  Database,
  Moon,
  Sliders,
  Sun,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import { OperatingMode } from '../../types/aqua';
import { StatusBadge } from '../common/StatusBadge';

export const SettingsScreen: React.FC = () => {
  const {
    theme,
    setTheme,
    tank,
    updateTankSettings,
    sensors,
    updateSensorThresholds,
    dataSourceMode,
    setDataSourceMode,
    operatingMode,
    setOperatingMode,
    alertPreferences,
    updateAlertPreferences,
  } = useAqua();

  const [tankMaxInput, setTankMaxInput] = useState(String(tank.maxCapacityLiters));
  const [lowThresholdInput, setLowThresholdInput] = useState(String(tank.lowWaterThresholdPct));
  const [minReserveInput, setMinReserveInput] = useState(String(tank.minProtectedReservePct));
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const handleSaveTankConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const maxCap = Math.max(1000, Number(tankMaxInput) || 6000);
    const lowPct = Math.min(50, Math.max(5, Number(lowThresholdInput) || 25));
    const minRes = Math.min(50, Math.max(10, Number(minReserveInput) || 20));
    updateTankSettings({
      maxCapacityLiters: maxCap,
      lowWaterThresholdPct: lowPct,
      minProtectedReservePct: minRes,
    });
    setSaveFeedback('Tank capacity and reserve thresholds saved.');
    setTimeout(() => setSaveFeedback(null), 3500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#073B5C] dark:text-[#F0F7FC]">
          System Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-[#94B8D0] mt-0.5">
          Configure appearance, operating mode, tank reserves, sensor ranges, and alerts.
        </p>
      </div>

      {saveFeedback && (
        <div className="rounded-xl bg-[#10B981]/12 border border-[#10B981]/30 px-4 py-2.5 text-xs font-semibold text-[#065F46] dark:text-[#34D399]">
          {saveFeedback}
        </div>
      )}

      {/* Global Theme & Operating Mode */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
            Appearance &amp; Theme
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94B8D0] mt-0.5">
            Switch between Soft Blue-White Daylight and Deep Space-Blue Dark Mode.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`min-h-[68px] p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                theme === 'light'
                  ? 'border-[#00B4D8] bg-[#F4F9FC] ring-2 ring-[#00B4D8]/25'
                  : 'border-slate-200 dark:border-[#1B3A54] hover:border-[#00B4D8]/50'
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <Sun className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                  Light Mode
                </p>
                <p className="text-[11px] text-slate-500 dark:text-[#94B8D0]">
                  Daylight view
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`min-h-[68px] p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                theme === 'dark'
                  ? 'border-[#48CAE4] bg-[#061B2B] ring-2 ring-[#48CAE4]/30'
                  : 'border-slate-200 dark:border-[#1B3A54] hover:border-[#48CAE4]/50'
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-[#073B5C] text-[#48CAE4] flex items-center justify-center shrink-0">
                <Moon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                  Dark Mode
                </p>
                <p className="text-[11px] text-slate-500 dark:text-[#94B8D0]">
                  Deep space-blue
                </p>
              </div>
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)] flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              System Operating Mode
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#94B8D0] mt-0.5">
              Control automated harvesting and valve scheduling behavior.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54]">
              {[OperatingMode.AUTOMATIC, OperatingMode.MANUAL, OperatingMode.MAINTENANCE].map(
                (mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setOperatingMode(mode)}
                    className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      operatingMode === mode
                        ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                        : 'text-slate-600 dark:text-[#94B8D0]'
                    }`}
                  >
                    {mode}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-[#16344D] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#00B4D8]" />
              <span className="text-xs font-medium text-slate-600 dark:text-[#94B8D0]">
                Telemetry Source
              </span>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54]">
              <button
                type="button"
                onClick={() => setDataSourceMode('simulated')}
                className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  dataSourceMode === 'simulated'
                    ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                    : 'text-slate-600 dark:text-[#94B8D0]'
                }`}
              >
                Demo Data
              </button>
              <button
                type="button"
                onClick={() => setDataSourceMode('live')}
                className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  dataSourceMode === 'live'
                    ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                    : 'text-slate-600 dark:text-[#94B8D0]'
                }`}
              >
                Live Hardware
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Tank Capacity Settings & Alert Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-4 h-4 text-[#00B4D8]" />
            <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              Tank Capacity &amp; Reserve Thresholds
            </h2>
          </div>

          <form onSubmit={handleSaveTankConfig} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-[#94B8D0] mb-1">
                  Max Capacity (L)
                </label>
                <input
                  type="number"
                  value={tankMaxInput}
                  onChange={(e) => setTankMaxInput(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-[#94B8D0] mb-1">
                  Low Alert (%)
                </label>
                <input
                  type="number"
                  value={lowThresholdInput}
                  onChange={(e) => setLowThresholdInput(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-[#94B8D0] mb-1">
                  Min Reserve (%)
                </label>
                <input
                  type="number"
                  value={minReserveInput}
                  onChange={(e) => setMinReserveInput(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-xs font-semibold"
            >
              Save Tank Settings
            </button>
          </form>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="w-4 h-4 text-[#00B4D8]" />
            <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              Alert Preferences
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#16344D]">
            {[
              { key: 'pushEnabled' as const, label: 'Real-Time Push Notifications' },
              { key: 'lowWaterPush' as const, label: 'Low Water Level Alerts' },
              { key: 'waterQualityAlerts' as const, label: 'Water Quality & Safety Lock Alerts' },
              { key: 'rainfallAlerts' as const, label: 'Rainfall & Harvesting Alerts' },
              { key: 'sensorDisconnectAlerts' as const, label: 'Hardware Connection Alerts' },
            ].map((pref) => (
              <label
                key={pref.key}
                className="flex items-center justify-between py-3 cursor-pointer min-h-[44px]"
              >
                <span className="text-xs sm:text-sm text-[#102A43] dark:text-[#F0F7FC]">
                  {pref.label}
                </span>
                <input
                  type="checkbox"
                  checked={alertPreferences[pref.key]}
                  onChange={(e) => updateAlertPreferences({ [pref.key]: e.target.checked })}
                  className="w-5 h-5 accent-[#00B4D8] rounded cursor-pointer"
                />
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Sensor Calibration Ranges */}
      <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#00B4D8]" />
            <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              Sensor Operating Ranges
            </h2>
          </div>
          <StatusBadge status="Active" compact />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {['ph', 'tds', 'turbidity'].map((id) => {
            const s = sensors[id];
            if (!s) return null;
            return (
              <div
                key={id}
                className="flex flex-col justify-between gap-3 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54] p-3.5"
              >
                <div>
                  <p className="text-xs font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                    {s.label} ({s.unit})
                  </p>
                  <p className="font-mono-nums text-[11px] text-slate-500 dark:text-[#94B8D0] mt-0.5">
                    Target: {s.minNormal} – {s.maxNormal} {s.unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateSensorThresholds(id, s.minNormal, s.maxNormal);
                    setSaveFeedback(`${s.label} calibration range verified.`);
                    setTimeout(() => setSaveFeedback(null), 3000);
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1B3A54] text-xs font-medium text-[#073B5C] dark:text-[#48CAE4] hover:bg-white dark:hover:bg-[#12304A] self-start"
                >
                  Verify Range
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
