/**
 * @file SettingsScreen.tsx
 * @description Clean, mobile-first System Settings screen for AquaIntellect.
 * Provides Appearance & Theme switching, Operating Mode, a clean link to the
 * dedicated Notification Settings screen, Tank Capacity & Reserve settings,
 * Water Quality Standards reference, and optional PWA app install.
 */

import React, { useState } from 'react';
import {
  Bell,
  ChevronRight,
  Database,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import { OperatingMode } from '../../types/aqua';
import { PWAInstallButton } from '../common/PWAInstallButton';

export const SettingsScreen: React.FC = () => {
  const {
    theme,
    setTheme,
    tank,
    updateTankSettings,
    sensors,
    operatingMode,
    setOperatingMode,
    alertPreferences,
    updateAlertPreferences,
    setActiveScreen,
  } = useAqua();

  const [tankMaxInput, setTankMaxInput] = useState(String(tank.maxCapacityLiters));
  const [minReserveInput, setMinReserveInput] = useState(String(tank.minProtectedReservePct));
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const showToastFeedback = (msg: string) => {
    setSaveFeedback(msg);
    setTimeout(() => setSaveFeedback(null), 3500);
  };

  const handleSaveTankConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const maxCap = Math.max(1000, Number(tankMaxInput) || 6000);
    const minRes = Math.min(50, Math.max(10, Number(minReserveInput) || 20));
    updateTankSettings({
      maxCapacityLiters: maxCap,
      minProtectedReservePct: minRes,
    });
    showToastFeedback('Tank capacity and reserve limits saved.');
  };

  const enabledAlertCount = [
    alertPreferences.lowWaterPush,
    alertPreferences.waterQualityAlerts,
    alertPreferences.sensorDisconnectAlerts,
    alertPreferences.pumpFailureAlerts,
    alertPreferences.filtrationAlerts,
    alertPreferences.rainfallAlerts,
    alertPreferences.distributionAlerts,
  ].filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#073B5C] dark:text-[#F0F7FC]">
          Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-[#94B8D0] mt-0.5">
          Manage appearance, operating mode, alerts, and storage tank limits.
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
            Switch between Daylight Mode and Deep Space Dark Mode.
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
                <p className="text-[11px] text-slate-500 dark:text-[#94B8D0]">Daylight view</p>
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
                <p className="text-[11px] text-slate-500 dark:text-[#94B8D0]">Deep space-blue</p>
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
              Select automated harvesting and distribution valve mode.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54]">
              {[OperatingMode.AUTOMATIC, OperatingMode.MANUAL, OperatingMode.MAINTENANCE].map(
                (mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setOperatingMode(mode)}
                    className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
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

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500 dark:text-[#94B8D0]">
              Active Mode: <strong className="text-[#102A43] dark:text-[#F0F7FC]">{operatingMode}</strong>
            </span>
            <PWAInstallButton />
          </div>
        </section>
      </div>

      {/* Notifications & Alert Triggers Shortcut Card */}
      <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00B4D8]/12 dark:bg-[#48CAE4]/15 text-[#073B5C] dark:text-[#48CAE4] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                Notifications &amp; Alert Thresholds
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#94B8D0] mt-0.5">
                {enabledAlertCount} of 7 alert categories active · Low tank alert at ≤{' '}
                {alertPreferences.thresholds.lowWaterCriticalPct}% critical
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={alertPreferences.pushEnabled}
              onClick={() => updateAlertPreferences({ pushEnabled: !alertPreferences.pushEnabled })}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                alertPreferences.pushEnabled
                  ? 'bg-[#10B981]/12 border-[#10B981]/35 text-[#059669] dark:text-[#34D399]'
                  : 'bg-[#F4F9FC] dark:bg-[#061B2B] border-slate-200 dark:border-[#1B3A54] text-slate-500 dark:text-[#94B8D0]'
              }`}
            >
              Push Alerts: {alertPreferences.pushEnabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('notificationSettings')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <span>Customize Triggers</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Tank Capacity Settings & Water Quality Standards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-4 h-4 text-[#00B4D8]" />
            <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              Tank Capacity &amp; Protected Reserve
            </h2>
          </div>

          <form onSubmit={handleSaveTankConfig} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  Min Protected Reserve (%)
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
            <ShieldCheck className="w-4 h-4 text-[#10B981]" />
            <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              PNSDW Safety Targets
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#16344D]">
            {['ph', 'tds', 'turbidity'].map((id) => {
              const s = sensors[id];
              if (!s) return null;
              return (
                <div
                  key={id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                      {s.label}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#94B8D0]">
                      Current: {s.value} {s.unit}
                    </p>
                  </div>
                  <span className="font-mono-nums text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4]">
                    {s.minNormal} – {s.maxNormal} {s.unit}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
