/**
 * @file InteractiveTelemetryChart.tsx
 * @description Recharts-powered interactive telemetry and analytics chart
 * supporting Real-Time Data Streaming (with Pause/Resume) alongside Daily,
 * Weekly, and Monthly historical filtering across Water Consumption/Flow and
 * Water Quality metrics, interactive Line & Bar chart switching, Recharts Brush
 * scrubbing, rich theme-aware tooltips, and mobile pinch/drag touch gestures.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Pause,
  Play,
  Radio,
  RotateCcw,
  TrendingUp,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import {
  AnalyticsMetricGroup,
  ChartStyleType,
  TimeframeView,
  WeeklyConsumptionPoint,
} from '../../types/aqua';

export interface TelemetryDataPoint {
  label: string;
  consumedLiters: number;
  harvestedLiters: number;
  ph: number;
  tdsPpm: number;
  turbidityNtu: number;
  flowRateLpm: number;
}

interface InteractiveTelemetryChartProps {
  title?: string;
  subtitle?: string;
  defaultTimeframe?: TimeframeView;
  forcedTimeframe?: TimeframeView;
  defaultMetricGroup?: AnalyticsMetricGroup;
  defaultChartType?: ChartStyleType;
  allowLiveStream?: boolean;
  height?: number;
}

function formatStreamTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function seedLiveStreamBuffer(
  currentPh: number,
  currentTds: number,
  currentTurbidity: number,
  currentFlow: number,
  tankVolumeLiters: number
): TelemetryDataPoint[] {
  const now = Date.now();
  const baseConsumed = Math.max(12, Math.round(currentFlow * 2.1));
  const baseHarvested = Math.max(8, Math.round((tankVolumeLiters / 6000) * 32));
  return Array.from({ length: 14 }, (_, idx) => {
    const offsetSec = (13 - idx) * 4;
    const t = new Date(now - offsetSec * 1000);
    return {
      label: formatStreamTime(t),
      consumedLiters: Math.max(4, Math.round(baseConsumed + Math.sin(idx * 0.7) * 5)),
      harvestedLiters: Math.max(0, Math.round(baseHarvested + Math.cos(idx * 0.6) * 6)),
      ph: Number((currentPh + Math.sin(idx * 0.5) * 0.08).toFixed(2)),
      tdsPpm: Math.round(currentTds + Math.cos(idx * 0.45) * 6),
      turbidityNtu: Number(Math.max(0.4, currentTurbidity + Math.sin(idx * 0.65) * 0.14).toFixed(2)),
      flowRateLpm: Number(Math.max(0, currentFlow + Math.sin(idx * 0.8) * 1.6).toFixed(1)),
    };
  });
}

function buildHistoricalDataset(
  timeframe: Exclude<TimeframeView, 'live'>,
  currentPh: number,
  currentTds: number,
  currentTurbidity: number,
  currentFlow: number,
  weeklyAnalytics: WeeklyConsumptionPoint[]
): TelemetryDataPoint[] {
  if (timeframe === 'daily') {
    return Array.from({ length: 24 }, (_, hr) => {
      const hh = String(hr).padStart(2, '0');
      const campusPeak = hr >= 7 && hr <= 18 ? 1.45 : 0.45;
      const rainWave = hr >= 13 && hr <= 19 ? Math.sin(((hr - 12) / 7) * Math.PI) * 140 : 12;
      return {
        label: `${hh}:00`,
        consumedLiters: Math.round(35 * campusPeak + ((hr * 17) % 19)),
        harvestedLiters: Math.round(Math.max(0, rainWave + ((hr * 11) % 24))),
        ph: Number((currentPh + Math.sin(hr * 0.4) * 0.14).toFixed(2)),
        tdsPpm: Math.round(currentTds + Math.cos(hr * 0.35) * 16),
        turbidityNtu: Number(
          Math.max(0.5, currentTurbidity + Math.sin(hr * 0.5) * 0.32).toFixed(2)
        ),
        flowRateLpm: Number(Math.max(1.5, currentFlow * campusPeak * 0.72).toFixed(1)),
      };
    });
  }

  if (timeframe === 'weekly') {
    return weeklyAnalytics.map((entry, idx) => ({
      label: entry.day,
      consumedLiters: entry.consumedLiters,
      harvestedLiters: entry.harvestedLiters,
      ph: Number((currentPh + (idx - 3) * 0.04).toFixed(2)),
      tdsPpm: Math.round(currentTds + (idx - 3) * 5),
      turbidityNtu: Number(
        Math.max(0.6, currentTurbidity + ((idx % 3) - 1) * 0.18).toFixed(2)
      ),
      flowRateLpm: Number(Math.max(4, currentFlow + (idx - 3) * 1.1).toFixed(1)),
    }));
  }

  // Monthly: 30-day historical resolution
  return Array.from({ length: 30 }, (_, idx) => {
    const dayNum = idx + 1;
    const isWeekend = dayNum % 7 === 6 || dayNum % 7 === 0;
    const monsoonPulse = Math.max(0, Math.sin(dayNum * 0.42) * 1150 + 480);
    return {
      label: `Dec ${dayNum}`,
      consumedLiters: Math.round(
        isWeekend ? 640 + ((dayNum * 13) % 140) : 1190 + ((dayNum * 29) % 210)
      ),
      harvestedLiters: Math.round(monsoonPulse + ((dayNum * 37) % 220)),
      ph: Number((currentPh + Math.sin(dayNum * 0.28) * 0.18).toFixed(2)),
      tdsPpm: Math.round(currentTds + Math.sin(dayNum * 0.22) * 22),
      turbidityNtu: Number(
        Math.max(0.6, currentTurbidity + Math.cos(dayNum * 0.31) * 0.45).toFixed(2)
      ),
      flowRateLpm: Number(Math.max(3, currentFlow + Math.sin(dayNum * 0.3) * 3.4).toFixed(1)),
    };
  });
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
    dataKey?: string;
  }>;
  label?: string;
  metricGroup: AnalyticsMetricGroup;
  isLive: boolean;
}

const ChartTooltipContent: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  label,
  metricGroup,
  isLive,
}) => {
  if (!active || !payload || payload.length === 0) return null;

  const getUnit = (dataKey?: string) => {
    if (dataKey === 'flowRateLpm') return 'L/min';
    if (metricGroup === 'consumption') return isLive ? 'L/min' : 'L';
    if (dataKey === 'ph') return 'pH';
    if (dataKey === 'tdsPpm') return 'ppm';
    if (dataKey === 'turbidityNtu') return 'NTU';
    return '';
  };

  return (
    <div className="rounded-xl bg-white/95 dark:bg-[#071D30]/95 backdrop-blur-md border border-slate-200 dark:border-[#1E4466] px-3.5 py-2.5 shadow-xl text-xs">
      <p className="font-display font-semibold text-[#073B5C] dark:text-[#48CAE4] mb-1.5">
        {label}
      </p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={String(entry.dataKey ?? entry.name)}
            className="flex items-center justify-between gap-4 font-mono-nums"
          >
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-[#C5DCEE]">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-bold text-[#102A43] dark:text-[#F0F7FC]">
              {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}{' '}
              {getUnit(entry.dataKey)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const InteractiveTelemetryChart: React.FC<InteractiveTelemetryChartProps> = ({
  title = 'Interactive Telemetry & Analytics',
  subtitle = 'Switch between live streaming and historical filters · Line & Bar charts',
  defaultTimeframe = 'weekly',
  forcedTimeframe,
  defaultMetricGroup = 'consumption',
  defaultChartType = 'line',
  allowLiveStream = true,
  height = 290,
}) => {
  const { theme, sensors, tank, harvesting, weeklyAnalytics } = useAqua();
  const [timeframe, setTimeframe] = useState<TimeframeView>(defaultTimeframe);
  const [metricGroup, setMetricGroup] = useState<AnalyticsMetricGroup>(defaultMetricGroup);
  const [chartType, setChartType] = useState<ChartStyleType>(defaultChartType);
  const [qualityMetric, setQualityMetric] = useState<'all' | 'ph' | 'tdsPpm' | 'turbidityNtu'>(
    'all'
  );
  const [streamPaused, setStreamPaused] = useState(false);

  useEffect(() => {
    if (forcedTimeframe) {
      setTimeframe(forcedTimeframe);
    }
  }, [forcedTimeframe]);

  const currentPh = sensors.ph?.value ?? 7.2;
  const currentTds = sensors.tds?.value ?? 142;
  const currentTurbidity = sensors.turbidity?.value ?? 1.4;
  const currentFlow = sensors.flowRate?.value ?? 18.6;

  const [liveBuffer, setLiveBuffer] = useState<TelemetryDataPoint[]>(() =>
    seedLiveStreamBuffer(
      currentPh,
      currentTds,
      currentTurbidity,
      currentFlow,
      tank.currentVolumeLiters
    )
  );

  // Append incoming real-time sensor snapshots when streaming is active
  useEffect(() => {
    if (streamPaused) return;
    const nextPoint: TelemetryDataPoint = {
      label: formatStreamTime(new Date()),
      consumedLiters: Math.max(4, Math.round(currentFlow * 2.1)),
      harvestedLiters: harvesting.rainDetected
        ? Math.max(6, Math.round(harvesting.intakeFlowLpm * 2.0))
        : Math.max(0, Math.round(currentFlow * 0.6)),
      ph: currentPh,
      tdsPpm: currentTds,
      turbidityNtu: currentTurbidity,
      flowRateLpm: currentFlow,
    };

    setLiveBuffer((prev) => {
      if (prev.length > 0 && prev[prev.length - 1].label === nextPoint.label) {
        return [...prev.slice(0, -1), nextPoint];
      }
      return [...prev.slice(-23), nextPoint];
    });
  }, [
    currentPh,
    currentTds,
    currentTurbidity,
    currentFlow,
    harvesting.rainDetected,
    harvesting.intakeFlowLpm,
    streamPaused,
  ]);

  const fullData = useMemo(() => {
    if (timeframe === 'live') {
      return liveBuffer;
    }
    return buildHistoricalDataset(
      timeframe,
      currentPh,
      currentTds,
      currentTurbidity,
      currentFlow,
      weeklyAnalytics
    );
  }, [
    timeframe,
    liveBuffer,
    currentPh,
    currentTds,
    currentTurbidity,
    currentFlow,
    weeklyAnalytics,
  ]);

  const [zoomRange, setZoomRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: Math.max(1, fullData.length - 1),
  });

  useEffect(() => {
    setZoomRange({ start: 0, end: Math.max(1, fullData.length - 1) });
  }, [timeframe, fullData.length]);

  const visibleData = useMemo(() => {
    if (fullData.length <= 2) return fullData;
    const start = Math.max(0, Math.min(zoomRange.start, fullData.length - 2));
    const end = Math.min(fullData.length - 1, Math.max(start + 1, zoomRange.end));
    return fullData.slice(start, end + 1);
  }, [fullData, zoomRange]);

  const isZoomed = zoomRange.start > 0 || zoomRange.end < fullData.length - 1;

  const adjustZoom = useCallback(
    (direction: 'in' | 'out') => {
      setZoomRange((prev) => {
        const span = prev.end - prev.start;
        const minSpan = Math.min(3, fullData.length - 1);
        if (direction === 'in') {
          if (span <= minSpan) return prev;
          const step = Math.max(1, Math.floor(span * 0.2));
          const nextStart = Math.min(prev.start + step, prev.end - minSpan);
          const nextEnd = Math.max(prev.end - step, nextStart + minSpan);
          return { start: nextStart, end: nextEnd };
        }
        const step = Math.max(1, Math.ceil((fullData.length - span) * 0.35));
        return {
          start: Math.max(0, prev.start - step),
          end: Math.min(fullData.length - 1, prev.end + step),
        };
      });
    },
    [fullData.length]
  );

  const resetZoom = useCallback(() => {
    setZoomRange({ start: 0, end: Math.max(1, fullData.length - 1) });
  }, [fullData.length]);

  // Touch gestures: 2-finger pinch-to-zoom & 1-finger pan when zoomed
  const touchStateRef = useRef<{
    pinchStartDist: number | null;
    panStartX: number | null;
    initialRange: { start: number; end: number };
  }>({
    pinchStartDist: null,
    panStartX: null,
    initialRange: { start: 0, end: Math.max(1, fullData.length - 1) },
  });

  const getTouchDistance = (t1: React.Touch, t2: React.Touch) =>
    Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      touchStateRef.current = {
        pinchStartDist: getTouchDistance(e.touches[0], e.touches[1]),
        panStartX: null,
        initialRange: { ...zoomRange },
      };
    } else if (e.touches.length === 1 && isZoomed) {
      touchStateRef.current = {
        pinchStartDist: null,
        panStartX: e.touches[0].clientX,
        initialRange: { ...zoomRange },
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const state = touchStateRef.current;
    if (e.touches.length === 2 && state.pinchStartDist) {
      const currentDist = getTouchDistance(e.touches[0], e.touches[1]);
      const scale = currentDist / Math.max(1, state.pinchStartDist);
      const initSpan = state.initialRange.end - state.initialRange.start;
      const minSpan = Math.min(3, fullData.length - 1);
      const targetSpan = Math.max(
        minSpan,
        Math.min(fullData.length - 1, Math.round(initSpan / scale))
      );
      const mid = (state.initialRange.start + state.initialRange.end) / 2;
      let nextStart = Math.round(mid - targetSpan / 2);
      let nextEnd = nextStart + targetSpan;
      if (nextStart < 0) {
        nextEnd = Math.min(fullData.length - 1, nextEnd - nextStart);
        nextStart = 0;
      }
      if (nextEnd >= fullData.length) {
        nextStart = Math.max(0, nextStart - (nextEnd - (fullData.length - 1)));
        nextEnd = fullData.length - 1;
      }
      setZoomRange({ start: nextStart, end: nextEnd });
    } else if (e.touches.length === 1 && state.panStartX !== null) {
      const deltaX = e.touches[0].clientX - state.panStartX;
      const span = state.initialRange.end - state.initialRange.start;
      const pointsPerPx = span / 260;
      const shift = Math.round(-deltaX * pointsPerPx);
      let nextStart = state.initialRange.start + shift;
      let nextEnd = state.initialRange.end + shift;
      if (nextStart < 0) {
        nextEnd -= nextStart;
        nextStart = 0;
      }
      if (nextEnd >= fullData.length) {
        nextStart -= nextEnd - (fullData.length - 1);
        nextEnd = fullData.length - 1;
      }
      setZoomRange({
        start: Math.max(0, nextStart),
        end: Math.min(fullData.length - 1, nextEnd),
      });
    }
  };

  const handleTouchEnd = () => {
    touchStateRef.current.pinchStartDist = null;
    touchStateRef.current.panStartX = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 4) return;
    if (e.ctrlKey || Math.abs(e.deltaY) > 15) {
      adjustZoom(e.deltaY < 0 ? 'in' : 'out');
    }
  };

  const axisTickColor = theme === 'dark' ? '#94B8D0' : '#64748B';
  const gridStroke = theme === 'dark' ? 'rgba(148, 184, 208, 0.12)' : 'rgba(15, 23, 42, 0.08)';
  const brushFill = theme === 'dark' ? '#061B2B' : '#F4F9FC';
  const brushStroke = theme === 'dark' ? '#48CAE4' : '#073B5C';
  const primaryBarColor = theme === 'dark' ? '#48CAE4' : '#073B5C';

  const timeframeOptions: { id: TimeframeView; label: string }[] = [
    ...(allowLiveStream ? [{ id: 'live' as const, label: 'Live Stream' }] : []),
    { id: 'daily', label: 'Daily' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'monthly', label: 'Monthly' },
  ];

  // In bar mode for Water Quality, selecting 'all' focuses cleanly on TDS or pH+Turbidity; let's render single/compatible metrics cleanly
  const activeQualityBarKey = qualityMetric === 'all' ? 'tdsPpm' : qualityMetric;

  return (
    <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4 sm:p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
      {/* Top Header + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              {title}
            </h2>
            {timeframe === 'live' && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                  streamPaused
                    ? 'text-[#B45309] dark:text-[#FBBF24]'
                    : 'text-[#059669] dark:text-[#34D399]'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                {streamPaused ? 'Stream Paused' : 'Streaming Live'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-[#94B8D0] mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Line vs Bar Chart Type Switcher */}
          <div className="flex items-center p-1 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/80 dark:border-[#1B3A54]">
            <button
              type="button"
              onClick={() => setChartType('line')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                chartType === 'line'
                  ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                  : 'text-slate-600 dark:text-[#94B8D0]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Line
            </button>
            <button
              type="button"
              onClick={() => setChartType('bar')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                chartType === 'bar'
                  ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                  : 'text-slate-600 dark:text-[#94B8D0]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Bar
            </button>
          </div>

          {/* Metric Group Switcher */}
          <div className="flex items-center p-1 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/80 dark:border-[#1B3A54]">
            <button
              type="button"
              onClick={() => setMetricGroup('consumption')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                metricGroup === 'consumption'
                  ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                  : 'text-slate-600 dark:text-[#94B8D0]'
              }`}
            >
              {timeframe === 'live' ? 'Flow & Supply' : 'Consumption'}
            </button>
            <button
              type="button"
              onClick={() => setMetricGroup('quality')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                metricGroup === 'quality'
                  ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                  : 'text-slate-600 dark:text-[#94B8D0]'
              }`}
            >
              Water Quality
            </button>
          </div>

          {/* Live / Daily / Weekly / Monthly Dynamic Filter */}
          <div className="flex items-center p-1 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/80 dark:border-[#1B3A54]">
            {timeframeOptions.map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  timeframe === tf.id
                    ? 'bg-[#00B4D8] text-[#061B2B] dark:bg-[#48CAE4]'
                    : 'text-slate-600 dark:text-[#94B8D0]'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sub-bar: Metric Legend/Selector + Stream & Zoom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {metricGroup === 'consumption' ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-[#94B8D0]">
                <span
                  className="w-2.5 h-2.5 rounded-sm"
                  style={{ backgroundColor: primaryBarColor }}
                />
                {timeframe === 'live' ? 'Outflow Rate (L/min)' : 'Consumed (L)'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-[#94B8D0]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
                {timeframe === 'live' ? 'Intake Stream (L/min)' : 'Harvested (L)'}
              </span>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ...(chartType === 'line' ? [{ id: 'all' as const, label: 'All Quality' }] : []),
                  { id: 'ph' as const, label: 'pH' },
                  { id: 'tdsPpm' as const, label: 'TDS (ppm)' },
                  { id: 'turbidityNtu' as const, label: 'Turbidity (NTU)' },
                ] as const
              ).map((q) => {
                const isSelected =
                  chartType === 'bar' && qualityMetric === 'all'
                    ? q.id === 'tdsPpm'
                    : qualityMetric === q.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setQualityMetric(q.id)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      isSelected
                        ? 'bg-[#073B5C] text-white border-[#073B5C] dark:bg-[#00B4D8]/20 dark:text-[#48CAE4] dark:border-[#48CAE4]'
                        : 'border-slate-200 dark:border-[#1B3A54] text-slate-600 dark:text-[#94B8D0]'
                    }`}
                  >
                    {q.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Stream Pause/Resume + Interactive Zoom Controls */}
        <div className="flex items-center gap-1.5">
          {timeframe === 'live' && (
            <button
              type="button"
              onClick={() => setStreamPaused((p) => !p)}
              className="min-h-[36px] px-2.5 flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1B3A54] text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4] hover:bg-slate-100 dark:hover:bg-[#12304A]"
            >
              {streamPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              {streamPaused ? 'Resume' : 'Pause'}
            </button>
          )}
          <span className="hidden sm:inline font-mono-nums text-[11px] text-slate-500 dark:text-[#94B8D0] mr-1">
            {visibleData[0]?.label} – {visibleData[visibleData.length - 1]?.label}
          </span>
          <button
            type="button"
            onClick={() => adjustZoom('in')}
            aria-label="Zoom in time period"
            title="Zoom in"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#1B3A54] text-slate-600 dark:text-[#C5DCEE] hover:bg-slate-100 dark:hover:bg-[#12304A]"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom('out')}
            aria-label="Zoom out time period"
            title="Zoom out"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#1B3A54] text-slate-600 dark:text-[#C5DCEE] hover:bg-slate-100 dark:hover:bg-[#12304A]"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          {isZoomed && (
            <button
              type="button"
              onClick={resetZoom}
              aria-label="Reset zoom"
              title="Reset time window"
              className="min-h-[36px] px-2.5 flex items-center gap-1 rounded-lg border border-[#00B4D8]/40 text-[#073B5C] dark:text-[#48CAE4] text-[11px] font-semibold hover:bg-[#00B4D8]/10"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Touch-Gesture Enabled Recharts Container */}
      <div
        className="w-full touch-pan-y select-none"
        style={{ height }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
      >
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'bar' ? (
            metricGroup === 'consumption' ? (
              <BarChart data={visibleData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{
                    fill: theme === 'dark' ? 'rgba(72,202,228,0.08)' : 'rgba(7,59,92,0.05)',
                  }}
                  content={
                    <ChartTooltipContent
                      metricGroup="consumption"
                      isLive={timeframe === 'live'}
                    />
                  }
                />
                <Bar
                  dataKey={timeframe === 'live' ? 'flowRateLpm' : 'consumedLiters'}
                  name={timeframe === 'live' ? 'Outflow Rate' : 'Consumed'}
                  fill={primaryBarColor}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={24}
                  isAnimationActive={timeframe !== 'live'}
                />
                <Bar
                  dataKey="harvestedLiters"
                  name={timeframe === 'live' ? 'Intake Stream' : 'Harvested'}
                  fill="#10B981"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={24}
                  isAnimationActive={timeframe !== 'live'}
                />
                <Brush
                  dataKey="label"
                  height={22}
                  stroke={brushStroke}
                  fill={brushFill}
                  travellerWidth={10}
                />
              </BarChart>
            ) : (
              <BarChart data={visibleData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  domain={activeQualityBarKey === 'ph' ? [5.5, 9] : [0, 'auto']}
                />
                <Tooltip
                  cursor={{
                    fill: theme === 'dark' ? 'rgba(72,202,228,0.08)' : 'rgba(7,59,92,0.05)',
                  }}
                  content={
                    <ChartTooltipContent
                      metricGroup="quality"
                      isLive={timeframe === 'live'}
                    />
                  }
                />
                {activeQualityBarKey === 'turbidityNtu' && (
                  <ReferenceLine
                    y={5}
                    stroke="#F59E0B"
                    strokeDasharray="4 4"
                    label={{ value: 'PNSDW 5 NTU', fill: '#F59E0B', fontSize: 10 }}
                  />
                )}
                <Bar
                  dataKey={activeQualityBarKey}
                  name={
                    activeQualityBarKey === 'ph'
                      ? 'pH Level'
                      : activeQualityBarKey === 'turbidityNtu'
                      ? 'Turbidity'
                      : 'TDS'
                  }
                  fill={
                    activeQualityBarKey === 'ph'
                      ? '#00B4D8'
                      : activeQualityBarKey === 'turbidityNtu'
                      ? '#F59E0B'
                      : '#10B981'
                  }
                  radius={[5, 5, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={timeframe !== 'live'}
                />
                <Brush
                  dataKey="label"
                  height={22}
                  stroke={brushStroke}
                  fill={brushFill}
                  travellerWidth={10}
                />
              </BarChart>
            )
          ) : metricGroup === 'consumption' ? (
            <ComposedChart
              data={visibleData}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="rechartsHarvestedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="rechartsConsumedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={primaryBarColor} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={primaryBarColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisTickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: axisTickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={
                  <ChartTooltipContent
                    metricGroup="consumption"
                    isLive={timeframe === 'live'}
                  />
                }
                cursor={{ stroke: '#00B4D8', strokeWidth: 1, strokeDasharray: '4 4' }}
              />
              <Area
                type="monotone"
                dataKey="harvestedLiters"
                name={timeframe === 'live' ? 'Intake Stream' : 'Harvested'}
                stroke="#10B981"
                strokeWidth={2.4}
                fill="url(#rechartsHarvestedFill)"
                activeDot={{ r: 5 }}
                isAnimationActive={timeframe !== 'live'}
              />
              <Area
                type="monotone"
                dataKey={timeframe === 'live' ? 'flowRateLpm' : 'consumedLiters'}
                name={timeframe === 'live' ? 'Outflow Rate' : 'Consumed'}
                stroke={primaryBarColor}
                strokeWidth={2.4}
                fill="url(#rechartsConsumedFill)"
                activeDot={{ r: 5 }}
                isAnimationActive={timeframe !== 'live'}
              />
              <Brush
                dataKey="label"
                height={22}
                stroke={brushStroke}
                fill={brushFill}
                travellerWidth={10}
              />
            </ComposedChart>
          ) : (
            <ComposedChart
              data={visibleData}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisTickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fill: axisTickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                domain={qualityMetric === 'ph' ? [5.5, 9] : [0, 'auto']}
              />
              {(qualityMetric === 'all' || qualityMetric === 'tdsPpm') && (
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
              )}
              <Tooltip
                content={
                  <ChartTooltipContent
                    metricGroup="quality"
                    isLive={timeframe === 'live'}
                  />
                }
                cursor={{ stroke: '#00B4D8', strokeWidth: 1, strokeDasharray: '4 4' }}
              />
              {qualityMetric === 'turbidityNtu' && (
                <ReferenceLine
                  yAxisId="left"
                  y={5}
                  stroke="#F59E0B"
                  strokeDasharray="4 4"
                  label={{ value: 'PNSDW 5 NTU', fill: '#F59E0B', fontSize: 10 }}
                />
              )}
              {(qualityMetric === 'all' || qualityMetric === 'ph') && (
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="ph"
                  name="pH Level"
                  stroke="#00B4D8"
                  strokeWidth={2.5}
                  dot={{ r: 2.5 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={timeframe !== 'live'}
                />
              )}
              {(qualityMetric === 'all' || qualityMetric === 'turbidityNtu') && (
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="turbidityNtu"
                  name="Turbidity"
                  stroke="#F59E0B"
                  strokeWidth={2.3}
                  dot={{ r: 2.5 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={timeframe !== 'live'}
                />
              )}
              {(qualityMetric === 'all' || qualityMetric === 'tdsPpm') && (
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="tdsPpm"
                  name="TDS"
                  stroke="#10B981"
                  strokeWidth={2.3}
                  dot={{ r: 2.5 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={timeframe !== 'live'}
                />
              )}
              <Brush
                dataKey="label"
                height={22}
                stroke={brushStroke}
                fill={brushFill}
                travellerWidth={10}
              />
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};

interface RechartsSparklineProps {
  data: number[];
  unit: string;
  strokeColor: string;
  height?: number;
}

export const RechartsSparkline: React.FC<RechartsSparklineProps> = ({
  data,
  unit,
  strokeColor,
  height = 60,
}) => {
  const { theme } = useAqua();
  const chartData = useMemo(
    () =>
      data.map((val, idx) => ({
        step: idx === data.length - 1 ? 'Now' : `-${(data.length - 1 - idx) * 4}s`,
        value: val,
      })),
    [data]
  );

  const gradId = `spark-grad-${strokeColor.replace('#', '')}`;

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={strokeColor} stopOpacity={0.32} />
              <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload || !payload[0]) return null;
              const point = payload[0].payload as { step: string; value: number };
              return (
                <div
                  className={`rounded-lg px-2 py-1 text-[11px] font-mono-nums font-semibold shadow-md border ${
                    theme === 'dark'
                      ? 'bg-[#071D30] text-[#F0F7FC] border-[#1E4466]'
                      : 'bg-white text-[#102A43] border-slate-200'
                  }`}
                >
                  {point.step}: {point.value} {unit}
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={strokeColor}
            strokeWidth={2}
            fill={`url(#${gradId})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

interface RechartsBarProps {
  items: { label: string; value: number; color?: string }[];
  unit: string;
  barColor?: string;
  allowTypeToggle?: boolean;
  defaultType?: ChartStyleType;
}

export const RechartsBarWidget: React.FC<RechartsBarProps> = ({
  items,
  unit,
  barColor = '#00B4D8',
  allowTypeToggle = false,
  defaultType = 'bar',
}) => {
  const { theme } = useAqua();
  const [chartType, setChartType] = useState<ChartStyleType>(defaultType);
  const axisTickColor = theme === 'dark' ? '#94B8D0' : '#64748B';
  const gridStroke = theme === 'dark' ? 'rgba(148, 184, 208, 0.12)' : 'rgba(15, 23, 42, 0.08)';

  return (
    <div className="w-full">
      {allowTypeToggle && (
        <div className="flex justify-end mb-2">
          <div className="flex items-center p-0.5 rounded-lg bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/80 dark:border-[#1B3A54]">
            <button
              type="button"
              onClick={() => setChartType('bar')}
              className={`min-h-[26px] px-2 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                chartType === 'bar'
                  ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                  : 'text-slate-500 dark:text-[#94B8D0]'
              }`}
            >
              <BarChart3 className="w-3 h-3" />
              Bar
            </button>
            <button
              type="button"
              onClick={() => setChartType('line')}
              className={`min-h-[26px] px-2 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                chartType === 'line'
                  ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                  : 'text-slate-500 dark:text-[#94B8D0]'
              }`}
            >
              <TrendingUp className="w-3 h-3" />
              Line
            </button>
          </div>
        </div>
      )}

      <div className="w-full h-44">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'bar' ? (
            <BarChart data={items} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisTickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: axisTickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload || !payload[0]) return null;
                  return (
                    <div
                      className={`rounded-xl px-3 py-2 text-xs font-mono-nums shadow-lg border ${
                        theme === 'dark'
                          ? 'bg-[#071D30] text-[#F0F7FC] border-[#1E4466]'
                          : 'bg-white text-[#102A43] border-slate-200'
                      }`}
                    >
                      <p className="font-sans font-semibold text-[#00B4D8]">{label}</p>
                      <p className="font-bold mt-0.5">
                        {Number(payload[0].value).toLocaleString()} {unit}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="value" fill={barColor} radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          ) : (
            <AreaChart data={items} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id={`widget-fill-${barColor.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={barColor} stopOpacity={0.32} />
                  <stop offset="95%" stopColor={barColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisTickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: axisTickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload || !payload[0]) return null;
                  return (
                    <div
                      className={`rounded-xl px-3 py-2 text-xs font-mono-nums shadow-lg border ${
                        theme === 'dark'
                          ? 'bg-[#071D30] text-[#F0F7FC] border-[#1E4466]'
                          : 'bg-white text-[#102A43] border-slate-200'
                      }`}
                    >
                      <p className="font-sans font-semibold text-[#00B4D8]">{label}</p>
                      <p className="font-bold mt-0.5">
                        {Number(payload[0].value).toLocaleString()} {unit}
                      </p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={barColor}
                strokeWidth={2.5}
                fill={`url(#widget-fill-${barColor.replace('#', '')})`}
                dot={{ r: 3.5, fill: barColor }}
                activeDot={{ r: 5.5 }}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};
