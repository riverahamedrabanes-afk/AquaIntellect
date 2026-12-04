/**
 * @file NotificationsScreen.tsx
 * @description Categorized Notification & Alert Center supporting real-time
 * push alerts for low water levels, water quality locks, sensor disconnections,
 * pump failures, filtration maintenance, rainfall detection, and distribution events.
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  CloudRain,
  SlidersHorizontal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import { AlertCategory, AquaNotification } from '../../types/aqua';

const CATEGORY_FILTERS: ('All' | AlertCategory)[] = [
  'All',
  'Critical Alerts',
  'Water Quality Alerts',
  'Low Water Level',
  'Sensor Disconnection',
  'Pump Failure',
  'Filtration System Alerts',
  'Rainfall Notifications',
  'Distribution Completed',
];

function SeverityIcon({ severity }: { severity: AquaNotification['severity'] }) {
  switch (severity) {
    case 'critical':
      return <XCircle className="w-5 h-5 text-[#EF4444]" />;
    case 'warning':
      return <AlertTriangle className="w-5 h-5 text-[#F59E0B]" />;
    case 'success':
      return <CheckCircle2 className="w-5 h-5 text-[#10B981]" />;
    case 'info':
    default:
      return <CloudRain className="w-5 h-5 text-[#00B4D8] dark:text-[#48CAE4]" />;
  }
}

export const NotificationsScreen: React.FC = () => {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    alertPreferences,
    setActiveScreen,
  } = useAqua();

  const [filter, setFilter] = useState<'All' | AlertCategory>('All');
  const [pushStatus, setPushStatus] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission;
  });

  const handleEnableBrowserPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await window.Notification.requestPermission();
    setPushStatus(perm);
  };

  const filtered = notifications.filter((n) => {
    if (filter === 'All') return true;
    if (filter === 'Critical Alerts') return n.severity === 'critical';
    return n.category === filter;
  });

  return (
    <div className="space-y-6">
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
              Notifications &amp; Alerts
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#94B8D0] mt-0.5">
              {unreadCount} unread system notifications · Real-time push alerts enabled
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pushStatus === 'default' && (
            <button
              type="button"
              onClick={() => void handleEnableBrowserPush()}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#00B4D8]/15 text-[#073B5C] dark:text-[#48CAE4] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <BellRing className="w-4 h-4" />
              Enable Browser Push
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveScreen('notificationSettings')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Alert Settings
          </button>
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] text-xs font-medium text-slate-700 dark:text-[#C5DCEE] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </button>
          <button
            type="button"
            onClick={clearNotifications}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] text-xs font-medium text-[#DC2626] dark:text-[#F87171] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            Clear
          </button>
        </div>
      </div>

      {/* Active Threshold Rules Summary */}
      <button
        type="button"
        onClick={() => setActiveScreen('notificationSettings')}
        className="w-full text-left rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] hover:border-[#00B4D8]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors"
      >
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4]">
            Active Push Threshold Triggers
          </p>
          <p className="font-mono-nums text-xs text-slate-600 dark:text-[#C5DCEE]">
            Low Tank ≤ {alertPreferences.thresholds.lowWaterCriticalPct}% Critical /{' '}
            {alertPreferences.thresholds.lowWaterWarningPct}% Warning · Offline &gt;{' '}
            {alertPreferences.thresholds.sensorOfflineSec}s · Turbidity &gt;{' '}
            {alertPreferences.thresholds.maxTurbidityNtu} NTU
          </p>
        </div>
        <span className="text-xs font-semibold text-[#00B4D8] dark:text-[#48CAE4] whitespace-nowrap">
          Customize Triggers →
        </span>
      </button>

      {/* Category Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORY_FILTERS.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
              filter === cat
                ? 'bg-[#073B5C] text-white border-[#073B5C] dark:bg-[#00B4D8] dark:text-[#061B2B] dark:border-[#00B4D8]'
                : 'bg-white dark:bg-[#0B2235] text-slate-600 dark:text-[#94B8D0] border-slate-200/80 dark:border-[#1B3A54] hover:border-[#00B4D8]/50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Alert History List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-10 text-center">
          <Bell className="w-8 h-8 text-slate-400 dark:text-[#6B93B0] mx-auto" />
          <p className="mt-3 font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
            No alerts in this category
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#94B8D0]">
            System notifications matching &ldquo;{filter}&rdquo; will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') markNotificationRead(n.id);
              }}
              className={`rounded-2xl p-4 border transition-colors cursor-pointer ${
                n.read
                  ? 'bg-white/75 dark:bg-[#0B2235]/70 border-slate-200/70 dark:border-[#1B3A54]'
                  : 'bg-white dark:bg-[#0E2940] border-[#00B4D8]/45 dark:border-[#48CAE4]/45 shadow-sm'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 shrink-0">
                  <SeverityIcon severity={n.severity} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                      {n.title}
                    </h3>
                    <span className="font-mono-nums text-[11px] text-slate-500 dark:text-[#94B8D0]">
                      {n.timestamp}
                    </span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-[#C5DCEE] leading-relaxed">
                    {n.message}
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500 dark:text-[#7FA4BF]">
                    <span>{n.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{n.read ? 'Read' : 'Unread'}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
