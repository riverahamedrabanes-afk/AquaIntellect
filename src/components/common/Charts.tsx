/**
 * @file Charts.tsx
 * @description Interactive, theme-aware SVG data visualizations for
 * AquaIntellect. Supports Light Mode and Deep Space-Blue Dark Mode with
 * accessible contrast, tabular figures, and touch/hover inspection tooltips.
 */

import React, { useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DailyForecastItem,
  HourlyForecastItem,
  WeeklyConsumptionPoint,
} from '../../types/aqua';

interface SparklineProps {
  data: number[];
  unit?: string;
  strokeColor?: string;
  height?: number;
}

export const SparklineChart: React.FC<SparklineProps> = ({
  data,
  unit = '',
  strokeColor = '#00B4D8',
  height = 54,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = 220;
  const padX = 6;
  const padY = 8;

  if (!data || data.length < 2) {
    return (
      <div
        className="flex items-center justify-center text-xs text-slate-400 dark:text-slate-500"
        style={{ height }}
      >
        Awaiting telemetry points...
      </div>
    );
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((val, i) => {
    const x = padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (val - min) / range) * (height - padY * 2);
    return { x, y, val };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath = `M ${points[0].x},${height - 2} L ${points
    .map((p) => `${p.x},${p.y}`)
    .join(' L ')} L ${points[points.length - 1].x},${height - 2} Z`;

  const gradId = `spark-${strokeColor.replace('#', '')}-${data.length}`;
  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="relative select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        style={{ height }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradId})`} />
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
        {points.map((p, idx) => (
          <g key={idx}>
            <circle
              cx={p.x}
              cy={p.y}
              r={10}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(idx)}
              onClick={() => setHoverIdx(idx)}
            />
            {(hoverIdx === idx || (hoverIdx === null && idx === points.length - 1)) && (
              <circle
                cx={p.x}
                cy={p.y}
                r="3.5"
                fill={strokeColor}
                stroke="white"
                strokeWidth="1.5"
              />
            )}
          </g>
        ))}
      </svg>
      {hoverIdx !== null && activePoint && (
        <div className="absolute right-0 -top-5 px-2 py-0.5 rounded-md text-[11px] font-mono-nums font-medium bg-[#073B5C] text-white dark:bg-[#48CAE4] dark:text-[#061B2B] shadow-sm pointer-events-none">
          {activePoint.val} {unit}
        </div>
      )}
    </div>
  );
};

interface WeeklyAnalyticsChartProps {
  data: WeeklyConsumptionPoint[];
}

export const WeeklyAnalyticsChart: React.FC<WeeklyAnalyticsChartProps> = ({ data }) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(2); // Wednesday default
  const maxVal = Math.max(...data.flatMap((d) => [d.consumedLiters, d.harvestedLiters]), 1800);
  const active = data[selectedIdx] ?? data[0];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-[#94B8D0]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#073B5C] dark:bg-[#48CAE4]" />
            Consumed (L)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
            Harvested (L)
          </span>
        </div>
        {active && (
          <div className="text-xs font-mono-nums text-[#102A43] dark:text-[#F0F7FC]">
            <span className="font-semibold">{active.day}:</span>{' '}
            <span className="text-[#073B5C] dark:text-[#48CAE4]">
              {active.consumedLiters.toLocaleString()} L used
            </span>{' '}
            ·{' '}
            <span className="text-[#059669] dark:text-[#34D399]">
              {active.harvestedLiters.toLocaleString()} L collected
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4 pb-1 border-b border-slate-200/80 dark:border-[#1B3A54]">
        {data.map((d, idx) => {
          const consumedPct = Math.round((d.consumedLiters / maxVal) * 100);
          const harvestedPct = Math.round((d.harvestedLiters / maxVal) * 100);
          const isSelected = idx === selectedIdx;
          return (
            <button
              key={d.day}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              onMouseEnter={() => setSelectedIdx(idx)}
              className={`group flex flex-col items-center justify-end h-full rounded-xl px-1 pt-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B4D8] ${
                isSelected
                  ? 'bg-[#00B4D8]/10 dark:bg-[#48CAE4]/10'
                  : 'hover:bg-slate-100/70 dark:hover:bg-[#12304A]/60'
              }`}
              aria-label={`${d.day}: ${d.consumedLiters} liters consumed, ${d.harvestedLiters} liters harvested`}
            >
              <div className="flex items-end justify-center gap-1 w-full h-32">
                <div
                  className="w-2.5 sm:w-3.5 rounded-t-md bg-[#073B5C] dark:bg-[#48CAE4] transition-all duration-300"
                  style={{ height: `${Math.max(8, consumedPct)}%` }}
                />
                <div
                  className="w-2.5 sm:w-3.5 rounded-t-md bg-[#10B981] transition-all duration-300"
                  style={{ height: `${Math.max(8, harvestedPct)}%` }}
                />
              </div>
              <span
                className={`mt-2 text-[11px] font-medium ${
                  isSelected
                    ? 'text-[#073B5C] dark:text-[#48CAE4] font-semibold'
                    : 'text-slate-500 dark:text-[#94B8D0]'
                }`}
              >
                {d.day}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface DonutSlice {
  label: string;
  percentage: number;
  liters: number;
  color: string;
}

export const AllocationDonutChart: React.FC<{ slices: DonutSlice[]; totalLiters: number }> = ({
  slices,
  totalLiters,
}) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const size = 200;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativePct = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-44 h-44 shrink-0">
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-[#12304A]"
          />
          {slices.map((slice, idx) => {
            const dashLength = (slice.percentage / 100) * circumference;
            const dashOffset = -(cumulativePct / 100) * circumference;
            cumulativePct += slice.percentage;
            return (
              <circle
                key={slice.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={hovered === idx ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                className="transition-all duration-300 cursor-pointer"
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
          <span className="text-[11px] font-medium text-slate-500 dark:text-[#94B8D0]">
            {hovered !== null ? slices[hovered].label : 'Available Pool'}
          </span>
          <span className="font-mono-nums text-xl font-bold text-[#102A43] dark:text-[#F0F7FC] mt-0.5">
            {hovered !== null
              ? `${slices[hovered].liters.toLocaleString()} L`
              : `${totalLiters.toLocaleString()} L`}
          </span>
          <span className="font-mono-nums text-xs text-[#00B4D8] dark:text-[#48CAE4]">
            {hovered !== null ? `${slices[hovered].percentage}% Share` : '100% Allocated'}
          </span>
        </div>
      </div>

      <div className="w-full grid grid-cols-1 gap-2.5">
        {slices.map((slice, idx) => (
          <div
            key={slice.label}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
            className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-colors ${
              hovered === idx
                ? 'border-[#00B4D8]/60 bg-[#00B4D8]/5 dark:bg-[#48CAE4]/10'
                : 'border-slate-200/70 dark:border-[#1B3A54] bg-[#F4F9FC]/60 dark:bg-[#061B2B]/60'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-3 h-3 rounded-sm shrink-0"
                style={{ backgroundColor: slice.color }}
              />
              <span className="text-xs sm:text-sm font-medium text-[#102A43] dark:text-[#F0F7FC] truncate">
                {slice.label}
              </span>
            </div>
            <div className="text-right font-mono-nums shrink-0 ml-2">
              <span className="text-xs sm:text-sm font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                {slice.percentage}%
              </span>
              <span className="text-xs text-slate-500 dark:text-[#94B8D0] ml-1.5">
                ({slice.liters.toLocaleString()} L)
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface ForecastChartProps {
  data: DailyForecastItem[];
  maxCapacityLiters: number;
  lowThresholdLiters: number;
}

export const ForecastAvailabilityChart: React.FC<ForecastChartProps> = ({
  data,
  maxCapacityLiters,
  lowThresholdLiters,
}) => {
  const [activeIdx, setActiveIdx] = useState<number>(0);

  if (data.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-500 dark:text-[#94B8D0]">
        Projected water availability chart will appear once Open-Meteo forecast data is retrieved.
      </div>
    );
  }

  const width = 560;
  const height = 210;
  const padX = 28;
  const padY = 22;

  const points = data.map((d, i) => {
    const x =
      data.length > 1
        ? padX + (i / (data.length - 1)) * (width - padX * 2)
        : width / 2;
    const y =
      padY +
      (1 - Math.min(1, d.projectedTankLiters / maxCapacityLiters)) *
        (height - padY * 2);
    return { x, y, item: d };
  });

  const thresholdY =
    padY +
    (1 - Math.min(1, lowThresholdLiters / maxCapacityLiters)) *
      (height - padY * 2);

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x},${height - padY} L ${
    points[0].x
  },${height - padY} Z`;

  const selected = data[activeIdx] ?? data[0];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
        <div className="flex items-center gap-4 text-slate-600 dark:text-[#94B8D0]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#00B4D8] dark:bg-[#48CAE4]" />
            Est. Tank Storage (L)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t border-dashed border-[#F59E0B]" />
            Low Reserve Threshold ({lowThresholdLiters.toLocaleString()} L)
          </span>
        </div>
        <div className="font-mono-nums text-[#102A43] dark:text-[#F0F7FC] font-medium">
          {selected.day} ({selected.dateLabel}): ~{selected.projectedTankLiters.toLocaleString()} L
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-52 overflow-visible select-none"
      >
        <defs>
          <linearGradient id="forecastArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00B4D8" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#00B4D8" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[0.25, 0.5, 0.75, 1].map((frac) => {
          const y = padY + (1 - frac) * (height - padY * 2);
          return (
            <line
              key={frac}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.08"
              className="text-slate-600 dark:text-slate-300"
            />
          );
        })}

        {/* Low threshold dashed line */}
        <line
          x1={padX}
          x2={width - padX}
          y1={thresholdY}
          y2={thresholdY}
          stroke="#F59E0B"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />

        <path d={areaPath} fill="url(#forecastArea)" />
        <path
          d={linePath}
          fill="none"
          stroke="#00B4D8"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, idx) => (
          <g
            key={p.item.day}
            className="cursor-pointer"
            onClick={() => setActiveIdx(idx)}
            onMouseEnter={() => setActiveIdx(idx)}
          >
            <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r={idx === activeIdx ? 6 : 4}
              fill={
                p.item.projectedTankLiters <= lowThresholdLiters
                  ? '#F59E0B'
                  : '#00B4D8'
              }
              stroke="white"
              strokeWidth="2"
            />
            <text
              x={p.x}
              y={height - 4}
              textAnchor="middle"
              className="fill-slate-500 dark:fill-[#94B8D0] text-[11px] font-medium"
            >
              {p.item.day}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

interface SimpleBarChartProps {
  items: { label: string; value: number; color?: string }[];
  unit: string;
}

export const SimpleBarChart: React.FC<SimpleBarChartProps> = ({ items, unit }) => {
  const [active, setActive] = useState(0);
  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-3">
        <span className="text-slate-500 dark:text-[#94B8D0]">Tap bar to inspect value</span>
        <span className="font-mono-nums font-semibold text-[#102A43] dark:text-[#F0F7FC]">
          {items[active]?.label}: {items[active]?.value.toLocaleString()} {unit}
        </span>
      </div>
      <div className="flex items-end gap-2 h-36 pt-3 border-b border-slate-200/80 dark:border-[#1B3A54]">
        {items.map((item, idx) => {
          const pct = Math.max(8, Math.round((item.value / max) * 100));
          const isSelected = idx === active;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setActive(idx)}
              onMouseEnter={() => setActive(idx)}
              className="flex-1 flex flex-col items-center justify-end h-full group focus:outline-none"
            >
              <div
                className={`w-full max-w-[30px] rounded-t-lg transition-all duration-300 ${
                  isSelected ? 'opacity-100 ring-2 ring-[#48CAE4]/50' : 'opacity-80 group-hover:opacity-100'
                }`}
                style={{
                  height: `${pct}%`,
                  backgroundColor: item.color ?? '#00B4D8',
                }}
              />
              <span className="mt-1.5 text-[11px] text-slate-500 dark:text-[#94B8D0] truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface HourlyWeatherChartProps {
  data: HourlyForecastItem[];
}

export const HourlyWeatherChart: React.FC<HourlyWeatherChartProps> = ({ data }) => {
  if (!data || data.length === 0) return null;

  const chartData = data.slice(0, 18).map((item) => ({
    time: item.timeLabel,
    rainProb: item.rainProbabilityPct,
    precipMm: item.precipitationMm,
    tempC: item.temperatureC,
    estLiters: item.estimatedCollectionLiters,
    condition: item.condition,
  }));

  return (
    <div className="w-full h-52 sm:h-56">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 184, 208, 0.2)" vertical={false} />
          <XAxis
            dataKey="time"
            tick={{ fontSize: 10, fill: '#64748B' }}
            tickLine={false}
            axisLine={false}
            interval={2}
          />
          <YAxis
            yAxisId="prob"
            domain={[0, 100]}
            tick={{ fontSize: 10, fill: '#00B4D8' }}
            tickLine={false}
            axisLine={false}
            unit="%"
          />
          <YAxis
            yAxisId="temp"
            orientation="right"
            domain={['dataMin - 2', 'dataMax + 2']}
            tick={{ fontSize: 10, fill: '#F59E0B' }}
            tickLine={false}
            axisLine={false}
            unit="°"
          />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid rgba(72, 202, 228, 0.35)',
              backgroundColor: 'rgba(7, 31, 50, 0.95)',
              color: '#F0F7FC',
              fontSize: '12px',
            }}
            formatter={(value: unknown, name: unknown) => {
              const label = String(name);
              if (label === 'rainProb') return [`${value}%`, 'Rain Probability'];
              if (label === 'tempC') return [`${value}°C`, 'Temperature'];
              if (label === 'precipMm') return [`${value} mm`, 'Expected Rain'];
              return [String(value), label];
            }}
          />
          <Bar
            yAxisId="prob"
            dataKey="rainProb"
            fill="#00B4D8"
            fillOpacity={0.62}
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
          />
          <Line
            yAxisId="temp"
            type="monotone"
            dataKey="tempC"
            stroke="#F59E0B"
            strokeWidth={2.2}
            dot={{ r: 2.5, fill: '#F59E0B' }}
            activeDot={{ r: 4.5 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};
