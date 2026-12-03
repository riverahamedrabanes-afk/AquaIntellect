/**
 * @file MonitoringScreen.tsx
 * @description Real-Time IoT Monitoring Dashboard displaying ESP32 microcontroller
 * health, clear Simulated vs. Live Hardware separation, and individual sensor
 * cards with interactive real-time sparkline charts and timestamps.
 */

import React from 'react';
import {
  Activity,
  Cpu,
  Droplets,
  Gauge,
  RefreshCw,
  ShieldCheck,
  Thermometer,
  Waves,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import { SensorStatus } from '../../types/aqua';
import {
  InteractiveTelemetryChart,
  RechartsSparkline,
} from '../common/InteractiveTelemetryChart';
import { SkeletonCard } from '../common/SkeletonCard';
import { StatusBadge } from '../common/StatusBadge';

const SENSOR_ICONS: Record<string, React.FC<{ className?: string }>> = {
  waterLevel: Waves,
  ph: Droplets,
  tds: Activity,
  turbidity: Gauge,
  flowRate: RefreshCw,
  temperature: Thermometer,
};

function formatUptime(sec: number): string {
  const days = Math.floor(sec / 86400);
  const hrs = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  return `${days}d ${hrs}h ${mins}m`;
}

export const MonitoringScreen: React.FC = () => {
  const {
    sensors,
    esp32,
    dataSourceMode,
    setDataSourceMode,
    telemetryError,
    isRefreshing,
    refreshTelemetry,
    setActiveScreen,
  } = useAqua();

  const sensorOrder = ['waterLevel', 'ph', 'tds', 'turbidity', 'flowRate', 'temperature'];

  return (
    <div className="space-y-6">
      {/* Screen Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#073B5C] dark:text-[#F0F7FC]">
            Real-Time IoT Monitoring
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#94B8D0] mt-0.5">
            Live sensor telemetry stream and ESP32 microcontroller bus diagnostics.
          </p>
        </div>

        {/* Sub-view shortcuts */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveScreen('quality')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4] inline-flex items-center gap-1.5 hover:border-[#00B4D8] transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            Water Quality
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('harvesting')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4] inline-flex items-center gap-1.5 hover:border-[#00B4D8] transition-colors whitespace-nowrap"
          >
            <Droplets className="w-4 h-4" />
            Harvesting
          </button>
        </div>
      </div>

      {/* ESP32 Microcontroller & Data Source Health Panel */}
      <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                esp32.connected
                  ? 'bg-[#10B981]/12 text-[#059669] dark:text-[#34D399]'
                  : 'bg-[#EF4444]/12 text-[#EF4444]'
              }`}
            >
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                  ESP32 Controller Health
                </h2>
                <StatusBadge
                  status={esp32.connected ? SensorStatus.NORMAL : SensorStatus.OFFLINE}
                  compact
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-[#94B8D0] mt-1 font-mono-nums">
                {esp32.deviceId} · Firmware {esp32.firmwareVersion} ·{' '}
                {dataSourceMode === 'simulated' ? 'Demo Telemetry' : 'Live Hardware'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/80 dark:border-[#1B3A54]">
              <button
                type="button"
                onClick={() => setDataSourceMode('simulated')}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  dataSourceMode === 'simulated'
                    ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                    : 'text-slate-600 dark:text-[#94B8D0]'
                }`}
              >
                Demo Mode
              </button>
              <button
                type="button"
                onClick={() => setDataSourceMode('live')}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  dataSourceMode === 'live'
                    ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                    : 'text-slate-600 dark:text-[#94B8D0]'
                }`}
              >
                Live ESP32
              </button>
            </div>
          </div>
        </div>

        {/* Error state if live ESP32 endpoint unreachable */}
        {telemetryError && (
          <div className="mt-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
            <span>{telemetryError}</span>
            <button
              type="button"
              onClick={() => setDataSourceMode('simulated')}
              className="font-semibold underline underline-offset-2 whitespace-nowrap self-start sm:self-auto"
            >
              Return to Demo Simulation
            </button>
          </div>
        )}

        {/* Bus metrics row */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-[#16344D] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-slate-500 dark:text-[#94B8D0]">Wi-Fi Signal</span>
            <p className="mt-1 font-mono-nums font-semibold text-[#102A43] dark:text-[#F0F7FC] inline-flex items-center gap-1.5">
              {esp32.connected ? (
                <Wifi className="w-3.5 h-3.5 text-[#10B981]" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-[#EF4444]" />
              )}
              {esp32.connected ? `${esp32.wifiSignalDbm} dBm (Strong)` : 'Disconnected'}
            </p>
          </div>
          <div>
            <span className="text-slate-500 dark:text-[#94B8D0]">MCU Uptime</span>
            <p className="mt-1 font-mono-nums font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              {formatUptime(esp32.uptimeSeconds)}
            </p>
          </div>
          <div>
            <span className="text-slate-500 dark:text-[#94B8D0]">Connected Channels</span>
            <p className="mt-1 font-mono-nums font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              {esp32.activeSensors} / {esp32.totalSensors} Active
            </p>
          </div>
          <div>
            <span className="text-slate-500 dark:text-[#94B8D0]">Last Heartbeat</span>
            <p className="mt-1 font-mono-nums font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              {esp32.lastHeartbeat}
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Recharts Multi-Timeframe Explorer */}
      <InteractiveTelemetryChart
        title="Sensor & Consumption Trend Explorer"
        subtitle="Switch Daily, Weekly, or Monthly views · Pinch or drag brush to zoom"
        defaultTimeframe="daily"
        defaultMetricGroup="quality"
        height={280}
      />

      {/* Individual Sensor Cards Grid */}
      {isRefreshing ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sensorOrder.map((id) => (
            <SkeletonCard key={id} heightClass="h-48" />
          ))}
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sensorOrder.map((id) => {
            const sensor = sensors[id];
            if (!sensor) return null;
            const Icon = SENSOR_ICONS[id] ?? Activity;
            const strokeColor =
              sensor.status === SensorStatus.CRITICAL || sensor.status === SensorStatus.OFFLINE
                ? '#EF4444'
                : sensor.status === SensorStatus.WARNING
                ? '#F59E0B'
                : '#00B4D8';

            return (
              <article
                key={sensor.id}
                className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#00B4D8]/12 dark:bg-[#48CAE4]/15 text-[#073B5C] dark:text-[#48CAE4] flex items-center justify-center shrink-0">
                        <Icon className="w-[18px] h-[18px]" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-semibold text-[#102A43] dark:text-[#F0F7FC] truncate">
                          {sensor.label}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-[#7FA4BF] truncate">
                          {sensor.description}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={sensor.status} compact />
                  </div>

                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono-nums text-3xl font-bold text-[#102A43] dark:text-[#F0F7FC]">
                        {sensor.status === SensorStatus.OFFLINE ? '--' : sensor.value}
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-[#94B8D0]">
                        {sensor.unit}
                      </span>
                    </div>
                    {sensor.secondaryValue && (
                      <span className="font-mono-nums text-xs font-semibold text-[#00B4D8] dark:text-[#48CAE4]">
                        {sensor.secondaryValue}
                      </span>
                    )}
                  </div>
                </div>

                {/* Real-time Recharts Sparkline */}
                <div className="mt-4">
                  <RechartsSparkline
                    data={sensor.history}
                    unit={sensor.unit}
                    strokeColor={strokeColor}
                    height={60}
                  />
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-[#16344D] flex items-center justify-between text-[11px] text-slate-500 dark:text-[#94B8D0]">
                  <span>
                    {dataSourceMode === 'simulated' ? 'Simulated Demo' : 'Live Telemetry'}
                  </span>
                  <span className="font-mono-nums">Updated {sensor.lastUpdated}</span>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={() => void refreshTelemetry()}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-all active:scale-[0.98]"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          Poll Sensor Bus Now
        </button>
      </div>
    </div>
  );
};
