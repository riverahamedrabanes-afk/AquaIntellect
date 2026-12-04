/**
 * @file NotificationSettingsScreen.tsx
 * @description Dedicated Notification Settings Screen for AquaIntellect.
 * Enables users to manage local push notification delivery, alert cooldowns,
 * category toggles, and custom numeric/slider threshold triggers for critical
 * alerts (low tank levels, sensor disconnection, water quality drops, pump
 * failure, filtration health, rainfall events, and distribution cycles).
 */

import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Bell,
  BellRing,
  CheckCircle2,
  CloudRain,
  Droplets,
  Filter,
  Gauge,
  RotateCcw,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import { AlertPreferences } from '../../types/aqua';
import { StatusBadge } from '../common/StatusBadge';

export const NotificationSettingsScreen: React.FC = () => {
  const {
    alertPreferences,
    updateAlertPreferences,
    updateAlertThresholds,
    resetAlertPreferences,
    requestPushPermission,
    setActiveScreen,
    tank,
    sensors,
    quality,
    esp32,
  } = useAqua();

  const [thresholdDraft, setThresholdDraft] = useState(alertPreferences.thresholds);
  const [pushPerm, setPushPerm] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission;
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setThresholdDraft(alertPreferences.thresholds);
  }, [alertPreferences.thresholds]);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleEnableBrowserPush = async () => {
    const res = await requestPushPermission();
    setPushPerm(res);
    if (res === 'granted') {
      updateAlertPreferences({ pushEnabled: true });
      showFeedback('Browser push notifications enabled.');
    } else if (res === 'denied') {
      showFeedback('Browser notification permission was denied in browser settings.');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const criticalPct = Math.min(40, Math.max(5, Number(thresholdDraft.lowWaterCriticalPct) || 15));
    const warningPct = Math.min(
      65,
      Math.max(criticalPct + 5, Number(thresholdDraft.lowWaterWarningPct) || 25)
    );

    updateAlertThresholds({
      lowWaterCriticalPct: criticalPct,
      lowWaterWarningPct: warningPct,
      sensorOfflineSec: Math.max(4, Number(thresholdDraft.sensorOfflineSec) || 12),
      minPh: Number(thresholdDraft.minPh) || 6.5,
      maxPh: Number(thresholdDraft.maxPh) || 8.5,
      maxTdsPpm: Math.max(50, Number(thresholdDraft.maxTdsPpm) || 500),
      maxTurbidityNtu: Math.max(0.5, Number(thresholdDraft.maxTurbidityNtu) || 5.0),
      minUvcIntensityMwCm2: Math.max(10, Number(thresholdDraft.minUvcIntensityMwCm2) || 30),
      minPumpFlowLpm: Math.max(0.5, Number(thresholdDraft.minPumpFlowLpm) || 3.0),
      minFilterHealthPct: Math.min(
        95,
        Math.max(30, Number(thresholdDraft.minFilterHealthPct) || 75)
      ),
      minRainfallMmHr: Math.max(0.5, Number(thresholdDraft.minRainfallMmHr) || 2.0),
    });
    showFeedback('Custom notification triggers saved and active.');
  };

  const handleRestoreDefaults = () => {
    resetAlertPreferences();
    showFeedback('Restored recommended campus notification thresholds.');
  };

  const currentTankPct = Math.round(
    (tank.currentVolumeLiters / Math.max(1, tank.maxCapacityLiters)) * 100
  );

  const renderToggle = (
    checked: boolean,
    onChange: (next: boolean) => void,
    label: string
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B4D8] ${
        checked ? 'bg-[#00B4D8] dark:bg-[#48CAE4]' : 'bg-slate-300 dark:bg-[#1B3A54]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-[#061B2B] shadow-sm transition duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );

  const categoryCards: {
    key: keyof Omit<AlertPreferences, 'pushEnabled' | 'cooldownSec' | 'thresholds'>;
    title: string;
    description: string;
    Icon: React.FC<{ className?: string }>;
    accentClass: string;
    liveValue: string;
    controls?: React.ReactNode;
  }[] = [
    {
      key: 'lowWaterPush',
      title: 'Low Tank Level Alerts',
      description: 'Push alerts when tank storage crosses warning or critical percentage.',
      Icon: Droplets,
      accentClass: 'bg-[#00B4D8]/12 text-[#073B5C] dark:text-[#48CAE4]',
      liveValue: `Current: ${currentTankPct}%`,
      controls: (
        <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-[#1B3A54] space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-600 dark:text-[#94B8D0]">Critical Alert Trigger</span>
              <span className="font-mono-nums font-bold text-[#DC2626] dark:text-[#F87171]">
                ≤ {thresholdDraft.lowWaterCriticalPct}%
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={35}
              step={1}
              value={thresholdDraft.lowWaterCriticalPct}
              onChange={(e) =>
                setThresholdDraft((p) => ({
                  ...p,
                  lowWaterCriticalPct: Number(e.target.value),
                }))
              }
              className="w-full accent-[#EF4444] cursor-pointer h-2 rounded-lg"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-600 dark:text-[#94B8D0]">Warning Alert Trigger</span>
              <span className="font-mono-nums font-bold text-[#B45309] dark:text-[#FBBF24]">
                ≤ {thresholdDraft.lowWaterWarningPct}%
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={60}
              step={1}
              value={thresholdDraft.lowWaterWarningPct}
              onChange={(e) =>
                setThresholdDraft((p) => ({
                  ...p,
                  lowWaterWarningPct: Number(e.target.value),
                }))
              }
              className="w-full accent-[#F59E0B] cursor-pointer h-2 rounded-lg"
            />
          </div>
        </div>
      ),
    },
    {
      key: 'sensorDisconnectAlerts',
      title: 'Sensor Disconnection',
      description: 'Immediate critical alert if ESP32 or a sensor channel goes offline.',
      Icon: WifiOff,
      accentClass: 'bg-[#EF4444]/12 text-[#DC2626] dark:text-[#F87171]',
      liveValue: esp32.connected
        ? `${esp32.activeSensors}/${esp32.totalSensors} Online`
        : 'Disconnected',
      controls: (
        <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-[#1B3A54]">
          <div className="flex items-center justify-between gap-3">
            <label className="text-xs text-slate-600 dark:text-[#94B8D0]">
              Heartbeat Offline Timeout (sec)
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
              className="w-24 min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs text-right"
            />
          </div>
        </div>
      ),
    },
    {
      key: 'waterQualityAlerts',
      title: 'Water Quality Drops',
      description: 'Alerts when pH, TDS, turbidity, or UV-C disinfection drops below safety limits.',
      Icon: ShieldAlert,
      accentClass: 'bg-[#F59E0B]/12 text-[#B45309] dark:text-[#FBBF24]',
      liveValue: `${sensors.ph?.value ?? 7.2} pH · ${sensors.turbidity?.value ?? 1.4} NTU`,
      controls: (
        <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-[#1B3A54] grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
              className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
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
              className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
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
              className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
              Max Turbidity (NTU)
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
              className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
            />
          </div>
          <div className="col-span-2 sm:col-span-2">
            <label className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
              Min UV-C Dose (mW/cm²) · Live: {quality.uvcIntensityMwCm2}
            </label>
            <input
              type="number"
              min={10}
              max={60}
              value={thresholdDraft.minUvcIntensityMwCm2}
              onChange={(e) =>
                setThresholdDraft((p) => ({
                  ...p,
                  minUvcIntensityMwCm2: Number(e.target.value),
                }))
              }
              className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs"
            />
          </div>
        </div>
      ),
    },
    {
      key: 'pumpFailureAlerts',
      title: 'Pump & Flow Failure',
      description: 'Triggers when booster pump runs with abnormally low line flow.',
      Icon: Gauge,
      accentClass: 'bg-[#073B5C]/10 dark:bg-[#48CAE4]/15 text-[#073B5C] dark:text-[#48CAE4]',
      liveValue: `Flow: ${sensors.flowRate?.value ?? 18.6} L/min`,
      controls: (
        <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-[#1B3A54] flex items-center justify-between gap-3">
          <label className="text-xs text-slate-600 dark:text-[#94B8D0]">
            Minimum Flow Rate (L/min)
          </label>
          <input
            type="number"
            step="0.5"
            min={0.5}
            value={thresholdDraft.minPumpFlowLpm}
            onChange={(e) =>
              setThresholdDraft((p) => ({
                ...p,
                minPumpFlowLpm: Number(e.target.value),
              }))
            }
            className="w-24 min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs text-right"
          />
        </div>
      ),
    },
    {
      key: 'filtrationAlerts',
      title: 'Filtration System Health',
      description: 'Notifies when any filtration stage cartridge health needs backwash or service.',
      Icon: Filter,
      accentClass: 'bg-[#10B981]/12 text-[#059669] dark:text-[#34D399]',
      liveValue: `Lowest Stage: ${Math.min(
        ...quality.filtrationStages.map((s) => s.filterHealthPct)
      )}%`,
      controls: (
        <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-[#1B3A54] flex items-center justify-between gap-3">
          <label className="text-xs text-slate-600 dark:text-[#94B8D0]">
            Minimum Media Health (%)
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
            className="w-24 min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs text-right"
          />
        </div>
      ),
    },
    {
      key: 'rainfallAlerts',
      title: 'Rainfall Catchment Events',
      description: 'Notifies when rainfall exceeds threshold and roof harvesting begins.',
      Icon: CloudRain,
      accentClass: 'bg-[#00B4D8]/12 text-[#073B5C] dark:text-[#48CAE4]',
      liveValue: 'Rain Sensor Active',
      controls: (
        <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-[#1B3A54] flex items-center justify-between gap-3">
          <label className="text-xs text-slate-600 dark:text-[#94B8D0]">
            Minimum Rainfall Intensity (mm/hr)
          </label>
          <input
            type="number"
            step="0.5"
            min={0.5}
            value={thresholdDraft.minRainfallMmHr}
            onChange={(e) =>
              setThresholdDraft((p) => ({
                ...p,
                minRainfallMmHr: Number(e.target.value),
              }))
            }
            className="w-24 min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] font-mono-nums text-xs text-right"
          />
        </div>
      ),
    },
    {
      key: 'distributionAlerts',
      title: 'Distribution Cycle Updates',
      description: 'Confirms when scheduled or updated valve allocations take effect.',
      Icon: Activity,
      accentClass: 'bg-[#10B981]/12 text-[#059669] dark:text-[#34D399]',
      liveValue: 'Valve Schedules',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header with back navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => setActiveScreen('notifications')}
            aria-label="Back to Notifications"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] text-[#073B5C] dark:text-[#48CAE4] hover:border-[#00B4D8] transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#073B5C] dark:text-[#F0F7FC]">
              Notification Settings
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#94B8D0] mt-0.5">
              Toggle alert categories and configure custom push notification threshold triggers.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRestoreDefaults}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] text-xs font-semibold text-slate-600 dark:text-[#C5DCEE] hover:border-[#00B4D8] inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restore Defaults
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#10B981]/12 border border-[#10B981]/30 px-4 py-3 text-xs sm:text-sm font-medium text-[#065F46] dark:text-[#34D399] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Global Push Delivery & Cooldown Card */}
      <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00B4D8]/12 dark:bg-[#48CAE4]/15 text-[#073B5C] dark:text-[#48CAE4] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                  Push Notification Delivery
                </h2>
                <StatusBadge
                  status={alertPreferences.pushEnabled ? 'Active' : 'Standby'}
                  compact
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-[#94B8D0] mt-0.5">
                Dispatches instant in-app banners and device push notifications when thresholds are breached.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            {pushPerm !== 'granted' && pushPerm !== 'unsupported' && (
              <button
                type="button"
                onClick={() => void handleEnableBrowserPush()}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#00B4D8]/15 text-[#073B5C] dark:text-[#48CAE4] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <BellRing className="w-4 h-4" />
                Enable Device Push
              </button>
            )}
            {renderToggle(
              alertPreferences.pushEnabled,
              (val) => updateAlertPreferences({ pushEnabled: val }),
              'Toggle Local Push Notifications'
            )}
          </div>
        </div>

        {/* Cooldown Interval Selector */}
        <div className="pt-4 border-t border-slate-100 dark:border-[#16344D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              Repeat Alert Cooldown
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[#94B8D0]">
              Minimum interval before re-notifying for the same ongoing threshold breach
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54] self-start sm:self-auto">
            {[
              { sec: 15, label: '15s' },
              { sec: 45, label: '45s' },
              { sec: 120, label: '2m' },
              { sec: 300, label: '5m' },
            ].map((opt) => (
              <button
                key={opt.sec}
                type="button"
                onClick={() => updateAlertPreferences({ cooldownSec: opt.sec })}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-mono-nums font-semibold transition-colors ${
                  alertPreferences.cooldownSec === opt.sec
                    ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                    : 'text-slate-600 dark:text-[#94B8D0]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Alert Categories & Custom Threshold Triggers */}
      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {categoryCards.map((card) => {
            const Icon = card.Icon;
            const enabled = alertPreferences[card.key];
            return (
              <section
                key={card.key}
                className={`rounded-2xl p-5 border transition-all ${
                  enabled
                    ? 'bg-white dark:bg-[#0B2235] border-slate-200/80 dark:border-[#1B3A54] shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]'
                    : 'bg-white/60 dark:bg-[#0B2235]/50 border-slate-200/60 dark:border-[#16344D] opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.accentClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm sm:text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                        {card.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-[#94B8D0] mt-0.5 leading-snug">
                        {card.description}
                      </p>
                      <p className="mt-1.5 font-mono-nums text-[11px] font-medium text-[#00B4D8] dark:text-[#48CAE4]">
                        {card.liveValue}
                      </p>
                    </div>
                  </div>
                  {renderToggle(
                    enabled,
                    (val) => updateAlertPreferences({ [card.key]: val }),
                    `Toggle ${card.title}`
                  )}
                </div>

                {enabled && card.controls}
              </section>
            );
          })}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => setActiveScreen('notifications')}
            className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1B3A54] bg-white dark:bg-[#0B2235] text-xs sm:text-sm font-semibold text-slate-700 dark:text-[#C5DCEE] hover:bg-slate-50 dark:hover:bg-[#12304A]"
          >
            Back to Alerts
          </button>
          <button
            type="submit"
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-xs sm:text-sm font-semibold shadow-sm transition-all active:scale-[0.98]"
          >
            Save Alert Triggers
          </button>
        </div>
      </form>
    </div>
  );
};
