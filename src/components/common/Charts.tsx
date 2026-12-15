/**
 * @file Charts.tsx
 * @description 100% Recharts-powered, theme-aware interactive data visualizations
 * for AquaIntellect. Replaces static SVG/CSS charts with responsive Recharts
 * Bar, Line, Area, Composed, and Pie/Donut charts featuring rich tooltips and
 * Light/Dark theme support.
 */

import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import {
  ChartStyleType,
  DailyForecastItem,
  HourlyForecastItem,
  WeeklyConsumptionPoint,
} from '../../types/aqua';

interface WeeklyAnalyticsChartProps {
  data: WeeklyConsumptionPoint[];
}

export const WeeklyAnalyticsChart: React.FC<WeeklyAnalyticsChartProps> = ({ data }) => {
  const { theme } = useAqua();
  const [chartType, setChartType] = useState<ChartStyleType>('bar');

  const axisTickColor = theme === 'dark' ? '#94B8D0' : '#64748B';
  const gridStroke = theme === 'dark' ? 'rgba(148, 184, 208, 0.14)' : 'rgba(15, 23, 42, 0.08)';
  const consumedColor = theme === 'dark' ? '#48CAE4' : '#073B5C';

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-[#94B8D0]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-sm"
              style={{ backgroundColor: consumedColor }}
            />
            Consumed (L)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
            Harvested (L)
          </span>
        </div>

        <div className="flex items-center p-0.5 rounded-lg bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/80 dark:border-[#1B3A54]">
          <button
            type="button"
            onClick={() => setChartType('bar')}
            aria-label="Bar chart view"
            className={`min-h-[28px] px-2 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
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
            aria-label="Line chart view"
            className={`min-h-[28px] px-2 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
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

      <div className="w-full h-48">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'bar' ? (
            <BarChart data={data} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="day"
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
                cursor={{ fill: theme === 'dark' ? 'rgba(72,202,228,0.08)' : 'rgba(7,59,92,0.05)' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  return (
                    <div
                      className={`rounded-xl px-3 py-2 text-xs font-mono-nums shadow-lg border ${
                        theme === 'dark'
                          ? 'bg-[#071D30] text-[#F0F7FC] border-[#1E4466]'
                          : 'bg-white text-[#102A43] border-slate-200'
                      }`}
                    >
                      <p className="font-sans font-semibold text-[#00B4D8] mb-1">{label}</p>
                      {payload.map((p) => (
                        <div key={String(p.dataKey)} className="flex items-center justify-between gap-4">
                          <span className="font-sans text-slate-500 dark:text-[#94B8D0]">
                            {p.name}
                          </span>
                          <span className="font-bold">
                            {Number(p.value).toLocaleString()} L
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="consumedLiters"
                name="Consumed"
                fill={consumedColor}
                radius={[5, 5, 0, 0]}
                maxBarSize={20}
              />
              <Bar
                dataKey="harvestedLiters"
                name="Harvested"
                fill="#10B981"
                radius={[5, 5, 0, 0]}
                maxBarSize={20}
              />
            </BarChart>
          ) : (
            <ComposedChart data={data} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="day"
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
                  if (!active || !payload || payload.length === 0) return null;
                  return (
                    <div
                      className={`rounded-xl px-3 py-2 text-xs font-mono-nums shadow-lg border ${
                        theme === 'dark'
                          ? 'bg-[#071D30] text-[#F0F7FC] border-[#1E4466]'
                          : 'bg-white text-[#102A43] border-slate-200'
                      }`}
                    >
                      <p className="font-sans font-semibold text-[#00B4D8] mb-1">{label}</p>
                      {payload.map((p) => (
                        <div key={String(p.dataKey)} className="flex items-center justify-between gap-4">
                          <span className="font-sans text-slate-500 dark:text-[#94B8D0]">
                            {p.name}
                          </span>
                          <span className="font-bold">
                            {Number(p.value).toLocaleString()} L
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                }}
              />
              <Line
                type="monotone"
                dataKey="consumedLiters"
                name="Consumed"
                stroke={consumedColor}
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                activeDot={{ r: 5.5 }}
              />
              <Line
                type="monotone"
                dataKey="harvestedLiters"
                name="Harvested"
                stroke="#10B981"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                activeDot={{ r: 5.5 }}
              />
            </ComposedChart>
          )}
        </ResponsiveContainer>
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
  const { theme } = useAqua();
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-48 h-48 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="percentage"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={80}
              paddingAngle={3}
              stroke="none"
              onMouseEnter={(_, idx) => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
            >
              {slices.map((slice, idx) => (
                <Cell
                  key={slice.label}
                  fill={slice.color}
                  opacity={hovered === null || hovered === idx ? 1 : 0.45}
                />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload[0]) return null;
                const d = payload[0].payload as DonutSlice;
                return (
                  <div
                    className={`rounded-xl px-3 py-2 text-xs font-mono-nums shadow-lg border ${
                      theme === 'dark'
                        ? 'bg-[#071D30] text-[#F0F7FC] border-[#1E4466]'
                        : 'bg-white text-[#102A43] border-slate-200'
                    }`}
                  >
                    <p className="font-sans font-semibold text-[#00B4D8]">{d.label}</p>
                    <p className="font-bold mt-0.5">
                      {d.percentage}% ({d.liters.toLocaleString()} L)
                    </p>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-[11px] font-medium text-slate-500 dark:text-[#94B8D0] truncate max-w-full">
            {hovered !== null && slices[hovered] ? slices[hovered].label : 'Available Pool'}
          </span>
          <span className="font-mono-nums text-lg font-bold text-[#102A43] dark:text-[#F0F7FC] mt-0.5">
            {hovered !== null && slices[hovered]
              ? `${slices[hovered].liters.toLocaleString()} L`
              : `${totalLiters.toLocaleString()} L`}
          </span>
          <span className="font-mono-nums text-[11px] text-[#00B4D8] dark:text-[#48CAE4]">
            {hovered !== null && slices[hovered]
              ? `${slices[hovered].percentage}% Share`
              : '100% Allocated'}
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
  const { theme } = useAqua();

  if (data.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-500 dark:text-[#94B8D0]">
        Projected water availability chart will appear once Open-Meteo forecast data is retrieved.
      </div>
    );
  }

  const axisTickColor = theme === 'dark' ? '#94B8D0' : '#64748B';
  const gridStroke = theme === 'dark' ? 'rgba(148, 184, 208, 0.14)' : 'rgba(15, 23, 42, 0.08)';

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
            Low Reserve ({lowThresholdLiters.toLocaleString()} L)
          </span>
        </div>
      </div>

      <div className="w-full h-52">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="rechartsForecastFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00B4D8" stopOpacity={0.34} />
                <stop offset="95%" stopColor="#00B4D8" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis
              dataKey="day"
              tick={{ fill: axisTickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[0, maxCapacityLiters]}
              tick={{ fill: axisTickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <ReferenceLine
              y={lowThresholdLiters}
              stroke="#F59E0B"
              strokeDasharray="5 4"
              strokeWidth={1.5}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload[0]) return null;
                const d = payload[0].payload as DailyForecastItem;
                return (
                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-xs font-mono-nums shadow-lg border ${
                      theme === 'dark'
                        ? 'bg-[#071D30] text-[#F0F7FC] border-[#1E4466]'
                        : 'bg-white text-[#102A43] border-slate-200'
                    }`}
                  >
                    <p className="font-sans font-semibold text-[#00B4D8]">
                      {d.day} ({d.dateLabel}) · {d.conditionDetail}
                    </p>
                    <p className="font-bold mt-1">
                      Est. Storage: ~{d.projectedTankLiters.toLocaleString()} L
                    </p>
                    <p className="text-[#10B981] mt-0.5">
                      Est. Intake: +{d.expectedCollectionLiters.toLocaleString()} L ({d.rainfallMm} mm)
                    </p>
                    <p className="text-slate-500 dark:text-[#94B8D0] mt-0.5">
                      Est. Demand: -{d.predictedDemandLiters.toLocaleString()} L
                    </p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="projectedTankLiters"
              stroke="#00B4D8"
              strokeWidth={2.5}
              fill="url(#rechartsForecastFill)"
              dot={{ r: 3.5, fill: '#00B4D8', strokeWidth: 0 }}
              activeDot={{ r: 5.5, fill: '#48CAE4' }}
            />
          </AreaChart>
        </ResponsiveContainer>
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

interface SevenDayRainfallChartProps {
  data: DailyForecastItem[];
  selectedIndex?: number;
  onSelectDay?: (index: number) => void;
}

export const SevenDayRainfallChart: React.FC<SevenDayRainfallChartProps> = ({
  data,
  selectedIndex = 0,
  onSelectDay,
}) => {
  const { theme } = useAqua();
  const [viewMode, setViewMode] = useState<'rainfall' | 'balance'>('rainfall');

  if (!data || data.length === 0) {
    return (
      <div className="py-12 text-center text-xs text-slate-500 dark:text-[#94B8D0]">
        7-day rainfall forecast chart will appear once Open-Meteo data loads.
      </div>
    );
  }

  const axisTickColor = theme === 'dark' ? '#94B8D0' : '#64748B';
  const gridStroke = theme === 'dark' ? 'rgba(148, 184, 208, 0.14)' : 'rgba(15, 23, 42, 0.08)';
  const selectedBarColor = theme === 'dark' ? '#48CAE4' : '#00B4D8';
  const defaultBarColor = theme === 'dark' ? '#1E5F8A' : '#073B5C';
  const demandBarColor = theme === 'dark' ? '#38BDF8' : '#073B5C';

  const chartData = data.map((item, idx) => ({
    ...item,
    idx,
    label: `${item.day}`,
  }));

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-[#94B8D0]">
          {viewMode === 'rainfall' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#00B4D8] dark:bg-[#48CAE4]" />
                Expected Rain (mm)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#F59E0B]" />
                Rain Probability (%)
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
                Est. Collection (L)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm"
                  style={{ backgroundColor: demandBarColor }}
                />
                Predicted Demand (L)
              </span>
            </>
          )}
        </div>

        <div className="flex items-center p-0.5 rounded-lg bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/80 dark:border-[#1B3A54]">
          <button
            type="button"
            onClick={() => setViewMode('rainfall')}
            className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
              viewMode === 'rainfall'
                ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                : 'text-slate-500 dark:text-[#94B8D0] hover:text-[#102A43] dark:hover:text-[#F0F7FC]'
            }`}
          >
            Rainfall &amp; Prob
          </button>
          <button
            type="button"
            onClick={() => setViewMode('balance')}
            className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
              viewMode === 'balance'
                ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                : 'text-slate-500 dark:text-[#94B8D0] hover:text-[#102A43] dark:hover:text-[#F0F7FC]'
            }`}
          >
            Yield vs. Demand
          </button>
        </div>
      </div>

      <div className="w-full h-56 sm:h-60">
        <ResponsiveContainer width="100%" height="100%">
          {viewMode === 'rainfall' ? (
            <ComposedChart
              data={chartData}
              margin={{ top: 10, right: 6, left: -16, bottom: 0 }}
              onClick={(state) => {
                if (
                  onSelectDay &&
                  state &&
                  typeof state.activeTooltipIndex === 'number' &&
                  state.activeTooltipIndex >= 0
                ) {
                  onSelectDay(state.activeTooltipIndex);
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisTickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="mm"
                tick={{ fill: axisTickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                unit="mm"
              />
              <YAxis
                yAxisId="prob"
                orientation="right"
                domain={[0, 100]}
                tick={{ fill: '#F59E0B', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                unit="%"
              />
              <Tooltip
                cursor={{
                  fill: theme === 'dark' ? 'rgba(72,202,228,0.08)' : 'rgba(7,59,92,0.05)',
                }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload[0]) return null;
                  const d = payload[0].payload as DailyForecastItem;
                  return (
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-xs font-mono-nums shadow-lg border ${
                        theme === 'dark'
                          ? 'bg-[#071D30] text-[#F0F7FC] border-[#1E4466]'
                          : 'bg-white text-[#102A43] border-slate-200'
                      }`}
                    >
                      <p className="font-sans font-semibold text-[#00B4D8]">
                        {d.day}, {d.dateLabel} · {d.conditionDetail}
                      </p>
                      <p className="mt-1 font-bold">
                        Expected Rain: {d.rainfallMm} mm ({d.rainProbabilityPct}% prob.)
                      </p>
                      <p className="mt-0.5 text-[#10B981]">
                        Est. Roof Collection: +{d.expectedCollectionLiters.toLocaleString()} L
                      </p>
                      <p className="mt-0.5 text-slate-500 dark:text-[#94B8D0]">
                        Predicted Demand: -{d.predictedDemandLiters.toLocaleString()} L
                      </p>
                    </div>
                  );
                }}
              />
              <Bar
                yAxisId="mm"
                dataKey="rainfallMm"
                name="Expected Rain (mm)"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                className="cursor-pointer"
              >
                {chartData.map((entry) => (
                  <Cell
                    key={entry.isoDate}
                    fill={entry.idx === selectedIndex ? selectedBarColor : defaultBarColor}
                    fillOpacity={entry.idx === selectedIndex ? 1 : 0.72}
                  />
                ))}
              </Bar>
              <Line
                yAxisId="prob"
                type="monotone"
                dataKey="rainProbabilityPct"
                name="Rain Probability (%)"
                stroke="#F59E0B"
                strokeWidth={2.4}
                dot={{ r: 3.5, fill: '#F59E0B', strokeWidth: 0 }}
                activeDot={{ r: 5.5, fill: '#FBBF24' }}
              />
            </ComposedChart>
          ) : (
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 6, left: -12, bottom: 0 }}
              onClick={(state) => {
                if (
                  onSelectDay &&
                  state &&
                  typeof state.activeTooltipIndex === 'number' &&
                  state.activeTooltipIndex >= 0
                ) {
                  onSelectDay(state.activeTooltipIndex);
                }
              }}
            >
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
                content={({ active, payload }) => {
                  if (!active || !payload || !payload[0]) return null;
                  const d = payload[0].payload as DailyForecastItem;
                  const net = d.expectedCollectionLiters - d.predictedDemandLiters;
                  return (
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-xs font-mono-nums shadow-lg border ${
                        theme === 'dark'
                          ? 'bg-[#071D30] text-[#F0F7FC] border-[#1E4466]'
                          : 'bg-white text-[#102A43] border-slate-200'
                      }`}
                    >
                      <p className="font-sans font-semibold text-[#00B4D8]">
                        {d.day}, {d.dateLabel} · {d.rainfallMm} mm
                      </p>
                      <p className="mt-1 text-[#10B981] font-bold">
                        Est. Collection: +{d.expectedCollectionLiters.toLocaleString()} L
                      </p>
                      <p className="mt-0.5 text-slate-600 dark:text-[#C5DCEE]">
                        Predicted Demand: -{d.predictedDemandLiters.toLocaleString()} L
                      </p>
                      <p
                        className={`mt-1 pt-1 border-t border-slate-200/60 dark:border-[#1B3A54] font-bold ${
                          net >= 0 ? 'text-[#10B981]' : 'text-[#F59E0B]'
                        }`}
                      >
                        Net Daily Balance: {net >= 0 ? `+${net.toLocaleString()}` : net.toLocaleString()} L
                      </p>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="expectedCollectionLiters"
                name="Est. Collection"
                fill="#10B981"
                radius={[5, 5, 0, 0]}
                maxBarSize={20}
                className="cursor-pointer"
              />
              <Bar
                dataKey="predictedDemandLiters"
                name="Predicted Demand"
                fill={demandBarColor}
                radius={[5, 5, 0, 0]}
                maxBarSize={20}
                className="cursor-pointer"
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};
