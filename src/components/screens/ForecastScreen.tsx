/**
 * @file ForecastScreen.tsx
 * @description Predictive Water Allocation Engine for AquaIntellect.
 * Combines Quezon City 7-day meteorological rainfall projections with campus
 * historical consumption to forecast future storage availability, detect
 * shortage windows, suggest reserve adjustments, and surface "AI-Powered
 * Water Insights" explicitly labeled as estimates.
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CloudLightning,
  CloudRain,
  CloudSun,
  Compass,
  FileBarChart2,
  Info,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import { DailyForecastItem } from '../../types/aqua';
import { ForecastAvailabilityChart, WeeklyAnalyticsChart } from '../common/Charts';

function WeatherIcon({ condition }: { condition: DailyForecastItem['condition'] }) {
  switch (condition) {
    case 'Thunderstorm':
      return <CloudLightning className="w-5 h-5 text-[#00B4D8] dark:text-[#48CAE4]" />;
    case 'Rainy':
    case 'Showers':
      return <CloudRain className="w-5 h-5 text-[#00B4D8] dark:text-[#48CAE4]" />;
    case 'Partly Cloudy':
      return <CloudSun className="w-5 h-5 text-[#F59E0B]" />;
    case 'Sunny':
    default:
      return <Sun className="w-5 h-5 text-[#F59E0B]" />;
  }
}

export const ForecastScreen: React.FC = () => {
  const {
    tank,
    forecast,
    insights,
    weeklyAnalytics,
    recommendedAllocation,
    allocation,
    setPrefilledAllocation,
    setActiveScreen,
  } = useAqua();

  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const selectedDay = forecast[selectedDayIdx] ?? forecast[0];

  const total7DayExpectedCollection = forecast.reduce(
    (sum, d) => sum + d.expectedCollectionLiters,
    0
  );
  const total7DayPredictedDemand = forecast.reduce(
    (sum, d) => sum + d.predictedDemandLiters,
    0
  );
  const minProjectedLiters = Math.min(...forecast.map((d) => d.projectedTankLiters));
  const lowThresholdLiters = Math.round(
    (tank.maxCapacityLiters * tank.lowWaterThresholdPct) / 100
  );
  const hasShortageRisk = minProjectedLiters <= lowThresholdLiters + 300;

  const handleApplyRecommendation = () => {
    setPrefilledAllocation(recommendedAllocation);
    setActiveScreen('distribution');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#073B5C] dark:text-[#F0F7FC]">
            Predictive Water Allocation Engine
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#94B8D0] mt-0.5">
            Quezon City rainfall modeling paired with QCU historical water demand estimates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveScreen('reports')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4] inline-flex items-center gap-2 hover:border-[#00B4D8] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <FileBarChart2 className="w-4 h-4" />
          Reports &amp; Exports
        </button>
      </div>

      {/* Explicit Forecast Disclaimer Banner */}
      <div className="rounded-xl bg-[#00B4D8]/10 dark:bg-[#48CAE4]/12 border border-[#00B4D8]/30 px-4 py-3 flex items-start gap-2.5 text-xs text-[#073B5C] dark:text-[#C5DCEE]">
        <Info className="w-4 h-4 text-[#00B4D8] dark:text-[#48CAE4] shrink-0 mt-0.5" />
        <span>
          <strong>Forecast Notice:</strong> All projected collection yields, campus demand figures,
          and allocation recommendations below are statistical estimates based on weather forecasts
          and historical averages—not guaranteed operational outcomes.
        </span>
      </div>

      {/* Water Shortage Warning Banner when dry window dips supply */}
      {hasShortageRisk && (
        <section className="rounded-2xl bg-[#F59E0B]/12 dark:bg-[#F59E0B]/15 border border-[#F59E0B]/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F59E0B] text-slate-950 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#92400E] dark:text-[#FDE68A]">
                Estimated Mid-Week Water Shortage Warning
              </h2>
              <p className="text-xs sm:text-sm text-[#78350F] dark:text-[#FEF3C7] mt-0.5 leading-relaxed">
                Projected storage may dip to ~{minProjectedLiters.toLocaleString()} L during the
                upcoming dry window. Adjusting Protected Reserve to{' '}
                {recommendedAllocation.protectedReserve}% is advised.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleApplyRecommendation}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#F59E0B] dark:text-slate-950 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Adjust Reserve Plan
          </button>
        </section>
      )}

      {/* Predictive Summary Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">
            Est. 7-Day Collection
          </span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#059669] dark:text-[#34D399]">
            +{total7DayExpectedCollection.toLocaleString()} L
          </p>
          <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF]">
            From 70.0 mm forecast rain
          </span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">
            Est. 7-Day Demand
          </span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#073B5C] dark:text-[#48CAE4]">
            -{total7DayPredictedDemand.toLocaleString()} L
          </p>
          <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF]">
            Academic schedule baseline
          </span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Current Capacity</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#102A43] dark:text-[#F0F7FC]">
            {tank.currentVolumeLiters.toLocaleString()} L
          </p>
          <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF]">
            Max {tank.maxCapacityLiters.toLocaleString()} L
          </span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">
            Lowest Est. Reserve
          </span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#B45309] dark:text-[#FBBF24]">
            ~{minProjectedLiters.toLocaleString()} L
          </p>
          <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF]">
            Est. minimum over next 7 days
          </span>
        </div>
      </section>

      {/* 7-Day Rainfall Forecast Scroller */}
      <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              7-Day Rainfall &amp; Collection Forecast
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#94B8D0]">
              Tap any day to inspect expected rainwater yield and campus demand
            </p>
          </div>
          <span className="text-xs font-mono-nums font-medium text-[#00B4D8] dark:text-[#48CAE4]">
            Quezon City · 14.65° N, 121.03° E
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 overflow-x-auto pb-1">
          {forecast.map((item, idx) => {
            const active = idx === selectedDayIdx;
            return (
              <button
                key={item.day}
                type="button"
                onClick={() => setSelectedDayIdx(idx)}
                className={`min-w-[68px] rounded-xl p-2.5 flex flex-col items-center gap-1.5 border transition-all ${
                  active
                    ? 'bg-[#073B5C] text-white border-[#073B5C] dark:bg-[#00B4D8]/20 dark:border-[#48CAE4] dark:text-[#F0F7FC]'
                    : 'bg-[#F4F9FC] dark:bg-[#061B2B] border-slate-200/70 dark:border-[#1B3A54] text-[#102A43] dark:text-[#C5DCEE] hover:border-[#00B4D8]/50'
                }`}
              >
                <span className="text-[11px] font-semibold">{item.day}</span>
                <WeatherIcon condition={item.condition} />
                <span className="font-mono-nums text-xs font-bold">{item.rainfallMm} mm</span>
                <span
                  className={`text-[10px] font-mono-nums ${
                    active ? 'text-[#90E0EF]' : 'text-slate-500 dark:text-[#7FA4BF]'
                  }`}
                >
                  {item.rainProbabilityPct}% rain
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected day inspection row */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-[#16344D] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-slate-500 dark:text-[#94B8D0]">Selected Day</span>
            <p className="mt-0.5 font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              {selectedDay.day}, {selectedDay.dateLabel} · {selectedDay.condition}
            </p>
          </div>
          <div>
            <span className="text-slate-500 dark:text-[#94B8D0]">Est. Roof Collection</span>
            <p className="mt-0.5 font-mono-nums font-bold text-[#059669] dark:text-[#34D399]">
              +{selectedDay.expectedCollectionLiters.toLocaleString()} L
            </p>
          </div>
          <div>
            <span className="text-slate-500 dark:text-[#94B8D0]">Predicted Demand</span>
            <p className="mt-0.5 font-mono-nums font-bold text-[#073B5C] dark:text-[#48CAE4]">
              -{selectedDay.predictedDemandLiters.toLocaleString()} L
            </p>
          </div>
          <div>
            <span className="text-slate-500 dark:text-[#94B8D0]">Est. End-of-Day Storage</span>
            <p className="mt-0.5 font-mono-nums font-bold text-[#102A43] dark:text-[#F0F7FC]">
              ~{selectedDay.projectedTankLiters.toLocaleString()} L
            </p>
          </div>
        </div>
      </section>

      {/* Water Availability Prediction Chart & Historical Demand */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-[#00B4D8] dark:text-[#48CAE4]" />
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              Water Availability Prediction
            </h2>
          </div>
          <ForecastAvailabilityChart
            data={forecast}
            maxCapacityLiters={tank.maxCapacityLiters}
            lowThresholdLiters={lowThresholdLiters}
          />
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
          <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-1">
            Historical Consumption Baseline
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94B8D0] mb-3">
            Past 7 days used to calibrate predictive demand
          </p>
          <WeeklyAnalyticsChart data={weeklyAnalytics} />
        </section>
      </div>

      {/* Recommended Allocation vs Current + AI-Powered Water Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* AI-Powered Water Insights */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#00B4D8] dark:text-[#48CAE4]" />
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                AI-Powered Water Insights
              </h2>
            </div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-[#94B8D0]">
              Estimated Guidance
            </span>
          </div>

          <div className="space-y-3">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className="rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                    {ins.title}
                  </h3>
                  <span
                    className={`text-[11px] font-semibold ${
                      ins.severity === 'warning'
                        ? 'text-[#B45309] dark:text-[#FBBF24]'
                        : ins.severity === 'action'
                        ? 'text-[#059669] dark:text-[#34D399]'
                        : 'text-[#00B4D8] dark:text-[#48CAE4]'
                    }`}
                  >
                    {ins.severity === 'warning'
                      ? 'Supply Caution'
                      : ins.severity === 'action'
                      ? 'Optimization'
                      : 'Forecast Note'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0] leading-relaxed">
                  {ins.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Recommended Allocation Comparison */}
        <section className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#073B5C] to-[#052940] dark:from-[#0C2942] dark:to-[#071A2B] text-white p-5 shadow-[0_14px_34px_rgba(7,59,92,0.2)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.4)] flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold">
              Recommended Allocation
            </h2>
            <p className="text-xs text-[#90E0EF] mt-0.5">
              Suggested distribution shift for upcoming 7-day weather window (Estimate)
            </p>

            <div className="mt-4 space-y-3 text-sm">
              {[
                {
                  label: 'Toilet Flushing',
                  cur: allocation.toiletFlushing,
                  rec: recommendedAllocation.toiletFlushing,
                },
                {
                  label: 'Garden Irrigation',
                  cur: allocation.gardenIrrigation,
                  rec: recommendedAllocation.gardenIrrigation,
                },
                {
                  label: 'Cleaning & Dishwashing',
                  cur: allocation.cleaning,
                  rec: recommendedAllocation.cleaning,
                },
                {
                  label: 'Protected Potable Reserve',
                  cur: allocation.protectedReserve,
                  rec: recommendedAllocation.protectedReserve,
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between py-2 border-b border-white/12"
                >
                  <span className="text-xs sm:text-sm text-white/90">{row.label}</span>
                  <div className="font-mono-nums text-xs sm:text-sm flex items-center gap-2">
                    <span className="text-white/55">{row.cur}%</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#48CAE4]" />
                    <span className="font-bold text-[#48CAE4]">{row.rec}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleApplyRecommendation}
            className="mt-5 w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#00B4D8] hover:bg-[#48CAE4] text-[#061B2B] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            Review in Smart Distribution
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </div>
    </div>
  );
};
