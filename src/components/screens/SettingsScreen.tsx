/**
 * @file SettingsScreen.tsx
 * @description Mobile-first System Settings screen for AquaIntellect.
 * Includes Appearance & Theme switching, Operating Mode, Tank Capacity &
 * Reserve limits, Sensor Operating Ranges, and a full Notification Management
 * interface to toggle alert categories and customize threshold values.
 */

import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  Cpu,
  Database,
  Moon,
  Sliders,
  Sun,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import { AlertPreferences, OperatingMode } from '../../types/aqua';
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
    updateAlertThresholds,
    requestPushPermission,
  } = useAqua();

  const [tankMaxInput, setTankMaxInput] = useState(String(tank.maxCapacityLiters));
  const [minReserveInput, setMinReserveInput] = useState(String(tank.minProtectedReservePct));

  const [thresholdDraft, setThresholdDraft] = useState(alertPreferences.thresholds);
  const [pushPerm, setPushPerm] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission;
  });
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

  const handleSaveThresholds = (e: React.FormEvent) => {
    e.preventDefault();
    updateAlertThresholds({
      lowWaterCriticalPct: Math.min(40, Math.max(5, Number(thresholdDraft.lowWaterCriticalPct) || 15)),
      lowWaterWarningPct: Math.min(60, Math.max(10, Number(thresholdDraft.lowWaterWarningPct) || 25)),
      sensorOfflineSec: Math.max(4, Number(thresholdDraft.sensorOfflineSec) || 12),
      minPh: Number(thresholdDraft.minPh) || 6.5,
      maxPh: Number(thresholdDraft.maxPh) || 8.5,
      maxTdsPpm: Math.max(50, Number(thresholdDraft.maxTdsPpm) || 500),
      maxTurbidityNtu: Math.max(0.5, Number(thresholdDraft.maxTurbidityNtu) || 5.0),
      minPumpFlowLpm: Math.max(0.5, Number(thresholdDraft.minPumpFlowLpm) || 3.0),
      minFilterHealthPct: Math.min(95, Math.max(30, Number(thresholdDraft.minFilterHealthPct) || 75)),
      minRainfallMmHr: Math.max(0.5, Number(thresholdDraft.minRainfallMmHr) || 2.0),
    });
    showToastFeedback('Custom notification thresholds updated.');
  };

  const handleEnableBrowserPush = async () => {
    const res = await requestPushPermission();
    setPushPerm(res);
    if (res === 'granted') {
      updateAlertPreferences({ pushEnabled: true });
      showToastFeedback('Local browser push notifications enabled.');
    }
  };

  const alertCategories: {
    key: keyof Omit<AlertPreferences, 'pushEnabled' | 'thresholds'>;
    label: string;
    detail: string;
    thresholdControl?: React.ReactNode;
  }[] = [
    {
      key: 'lowWaterPush',
      label: 'Low Water Level Alerts',
      detail: 'Triggers when storage drops below warning or critical tank %',
      thresholdControl: (
        <div className="grid grid-cols-2 gap-2 mt-2">
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
              Warning (%)
            </label>
            <input
              type="number"
              min={10}
              max={60}
              value={thresholdDraft.lowWaterWarningPct}
              onChange={(e) =>
                setThresholdDraft((p) => ({
                  ...p,
                  lowWaterWarningPct: Number(e.target.value),
                }))
              }
              className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
              Critical (%)
            </label>
            <input
              type="number"
              min={5}
              max={40}
              value={thresholdDraft.lowWaterCriticalPct}
              onChange={(e) =>
                setThresholdDraft((p) => ({
                  ...p,
                  lowWaterCriticalPct: Number(e.target.value),
                }))
              }
              className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
            />
          </div>
        </div>
      ),
    },
    {
      key: 'sensorDisconnectAlerts',
      label: 'Sensor Disconnection',
      detail: 'Triggers if ESP32 or a sensor stops reporting within timeout',
      thresholdControl: (
        <div className="mt-2 max-w-[180px]">
          <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
            Offline Timeout (sec)
          </label>
          <input
            type="number"
            min={4}
            max={120}
            value={thresholdDraft.sensorOfflineSec}
            onChange={(e) =>
              setThresholdDraft((p) => ({
                ...p,
                sensorOfflineSec: Number(e.target.value),
              }))
            }
            className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
          />
        </div>
      ),
    },
    {
      key: 'waterQualityAlerts',
      label: 'Water Quality Thresholds',
      detail: 'Triggers when filtered pH, TDS, or turbidity exceed limits',
      thresholdControl: (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
              Min pH
            </label>
            <input
              type="number"
              step="0.1"
              value={thresholdDraft.minPh}
              onChange={(e) =>
                setThresholdDraft((p) => ({ ...p, minPh: Number(e.target.value) }))
              }
              className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
              Max pH
            </label>
            <input
              type="number"
              step="0.1"
              value={thresholdDraft.maxPh}
              onChange={(e) =>
                setThresholdDraft((p) => ({ ...p, maxPh: Number(e.target.value) }))
              }
              className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
              Max TDS (ppm)
            </label>
            <input
              type="number"
              value={thresholdDraft.maxTdsPpm}
              onChange={(e) =>
                setThresholdDraft((p) => ({ ...p, maxTdsPpm: Number(e.target.value) }))
              }
              className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
              Max NTU
            </label>
            <input
              type="number"
              step="0.5"
              value={thresholdDraft.maxTurbidityNtu}
              onChange={(e) =>
                setThresholdDraft((p) => ({
                  ...p,
                  maxTurbidityNtu: Number(e.target.value),
                }))
              }
              className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
            />
          </div>
        </div>
      ),
    },
    {
      key: 'pumpFailureAlerts',
      label: 'Pump & Low-Flow Alerts',
      detail: 'Triggers when active pump line flow falls below minimum',
      thresholdControl: (
        <div className="mt-2 max-w-[180px]">
          <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
            Min Flow (L/min)
          </label>
          <input
            type="number"
            step="0.5"
            value={thresholdDraft.minPumpFlowLpm}
            onChange={(e) =>
              setThresholdDraft((p) => ({
                ...p,
                minPumpFlowLpm: Number(e.target.value),
              }))
            }
            className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
          />
        </div>
      ),
    },
    {
      key: 'filtrationAlerts',
      label: 'Filtration Maintenance Alerts',
      detail: 'Triggers when filter cartridge media health drops below limit',
      thresholdControl: (
        <div className="mt-2 max-w-[180px]">
          <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
            Min Media Health (%)
          </label>
          <input
            type="number"
            min={30}
            max={95}
            value={thresholdDraft.minFilterHealthPct}
            onChange={(e) =>
              setThresholdDraft((p) => ({
                ...p,
                minFilterHealthPct: Number(e.target.value),
              }))
            }
            className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
          />
        </div>
      ),
    },
    {
      key: 'rainfallAlerts',
      label: 'Rainfall Detection Alerts',
      detail: 'Triggers when incoming roof catchment intensity meets rate',
      thresholdControl: (
        <div className="mt-2 max-w-[180px]">
          <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
            Min Intensity (mm/hr)
          </label>
          <input
            type="number"
            step="0.5"
            value={thresholdDraft.minRainfallMmHr}
            onChange={(e) =>
              setThresholdDraft((p) => ({
                ...p,
                minRainfallMmHr: Number(e.target.value),
              }))
            }
            className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
          />
        </div>
      ),
    },
    {
      key: 'distributionAlerts',
      label: 'Distribution Cycle Completed',
      detail: 'Notifies when scheduled or manual valve allocations are applied',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#073B5C] dark:text-[#F0F7FC]">
          System Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-[#94B8D0] mt-0.5">
          Configure appearance, operating mode, tank reserves, and notification thresholds.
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

      {/* Notification Management & Custom Thresholds */}
      <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#16344D]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00B4D8]/12 dark:bg-[#48CAE4]/15 text-[#073B5C] dark:text-[#48CAE4] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                Notification Management &amp; Thresholds
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#94B8D0] mt-0.5">
                Toggle alert categories and customize the threshold values that trigger local push notifications.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {pushPerm !== 'granted' && pushPerm !== 'unsupported' && (
              <button
                type="button"
                onClick={() => void handleEnableBrowserPush()}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#00B4D8]/15 text-[#073B5C] dark:text-[#48CAE4] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <BellRing className="w-4 h-4" />
                Allow Browser Push
              </button>
            )}
            <label className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/80 dark:border-[#1B3A54] inline-flex items-center gap-2.5 cursor-pointer">
              <span className="text-xs font-semibold text-[#102A43] dark:text-[#F0F7FC] whitespace-nowrap">
                Local Push Alerts
              </span>
              <input
                type="checkbox"
                checked={alertPreferences.pushEnabled}
                onChange={(e) => updateAlertPreferences({ pushEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#00B4D8] rounded cursor-pointer"
              />
            </label>
          </div>
        </div>

        <form onSubmit={handleSaveThresholds} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {alertCategories.map((cat) => {
              const enabled = alertPreferences[cat.key];
              return (
                <div
                  key={cat.key}
                  className={`rounded-xl p-4 border transition-colors ${
                    enabled
                      ? 'bg-[#F4F9FC] dark:bg-[#061B2B] border-slate-200/80 dark:border-[#1B3A54]'
                      : 'bg-slate-50/50 dark:bg-[#061B2B]/40 border-slate-200/50 dark:border-[#16344D] opacity-70'
                  }`}
                >
                  <label className="flex items-start justify-between gap-3 cursor-pointer">
                    <div>
                      <p className="text-sm font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                        {cat.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#94B8D0] mt-0.5">
                        {cat.detail}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) =>
                        updateAlertPreferences({ [cat.key]: e.target.checked })
                      }
                      className="w-5 h-5 mt-0.5 accent-[#00B4D8] rounded cursor-pointer shrink-0"
                    />
                  </label>
                  {enabled && cat.thresholdControl}
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-xs sm:text-sm font-semibold transition-colors"
            >
              Save Alert Thresholds
            </button>
          </div>
        </form>
      </section>

      {/* Tank Capacity Settings & Sensor Operating Ranges */}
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
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#00B4D8]" />
              <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                Sensor Calibration Ranges
              </h2>
            </div>
            <StatusBadge status="Active" compact />
          </div>
          <div className="space-y-3">
            {['ph', 'tds', 'turbidity'].map((id) => {
              const s = sensors[id];
              if (!s) return null;
              return (
                <div
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54] p-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                      {s.label} ({s.unit})
                    </p>
                    <p className="font-mono-nums text-[11px] text-slate-500 dark:text-[#94B8D0]">
                      Target: {s.minNormal} – {s.maxNormal} {s.unit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateSensorThresholds(id, s.minNormal, s.maxNormal);
                      showToastFeedback(`${s.label} calibration range verified.`);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1B3A54] text-xs font-medium text-[#073B5C] dark:text-[#48CAE4] hover:bg-white dark:hover:bg-[#12304A]"
                  >
                    Verify Range
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
