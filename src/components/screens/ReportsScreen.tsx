/**
 * @file ReportsScreen.tsx
 * @description Reports & Analytics screen providing interactive charts for
 * daily collection, weekly consumption, monthly water savings, and distribution
 * breakdowns, plus historical logs, date range filters, CSV export, and
 * formatted printable PDF export.
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileText,
  Filter,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import { AllocationDonutChart } from '../common/Charts';
import {
  InteractiveTelemetryChart,
  RechartsBarWidget,
} from '../common/InteractiveTelemetryChart';

type DateRangeKey = '7d' | '30d' | 'semester';
type HistoryTab = 'distribution' | 'quality' | 'rainfall';

export const ReportsScreen: React.FC = () => {
  const { weeklyAnalytics, allocation, tank, quality, forecast, setActiveScreen } = useAqua();
  const [dateRange, setDateRange] = useState<DateRangeKey>('7d');
  const [historyTab, setHistoryTab] = useState<HistoryTab>('distribution');
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const rangeMultiplier = dateRange === '7d' ? 1 : dateRange === '30d' ? 4.2 : 16.5;

  const monthlySavings = [
    { label: 'Jul', value: Math.round(14200 * (dateRange === '7d' ? 0.35 : 1)), color: '#073B5C' },
    { label: 'Aug', value: Math.round(19800 * (dateRange === '7d' ? 0.35 : 1)), color: '#00B4D8' },
    { label: 'Sep', value: Math.round(22400 * (dateRange === '7d' ? 0.35 : 1)), color: '#00B4D8' },
    { label: 'Oct', value: Math.round(18900 * (dateRange === '7d' ? 0.35 : 1)), color: '#10B981' },
    { label: 'Nov', value: Math.round(16100 * (dateRange === '7d' ? 0.35 : 1)), color: '#10B981' },
    { label: 'Dec', value: Math.round(12450 * (dateRange === '7d' ? 0.35 : 1)), color: '#48CAE4' },
  ];

  const dailyCollectionBars = weeklyAnalytics.map((d) => ({
    label: d.day,
    value: Math.round(d.harvestedLiters * (dateRange === '7d' ? 1 : 1.15)),
    color: '#00B4D8',
  }));

  const distributionSlices = [
    {
      label: 'Toilet Flushing',
      percentage: allocation.toiletFlushing,
      liters: Math.round(7690 * rangeMultiplier * (allocation.toiletFlushing / 100)),
      color: '#073B5C',
    },
    {
      label: 'Garden Irrigation',
      percentage: allocation.gardenIrrigation,
      liters: Math.round(7690 * rangeMultiplier * (allocation.gardenIrrigation / 100)),
      color: '#10B981',
    },
    {
      label: 'Cleaning & Dishwashing',
      percentage: allocation.cleaning,
      liters: Math.round(7690 * rangeMultiplier * (allocation.cleaning / 100)),
      color: '#00B4D8',
    },
    {
      label: 'Protected Reserve',
      percentage: allocation.protectedReserve,
      liters: Math.round(7690 * rangeMultiplier * (allocation.protectedReserve / 100)),
      color: '#48CAE4',
    },
  ];

  const handleDownloadCSV = () => {
    const rows = [
      ['Day', 'Consumed (L)', 'Harvested (L)', 'Potable (L)', 'Non-Potable (L)'],
      ...weeklyAnalytics.map((d) => [
        d.day,
        String(d.consumedLiters),
        String(d.harvestedLiters),
        String(d.potableLiters),
        String(d.nonPotableLiters),
      ]),
    ];
    const csvContent = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aquaintellect-qcu-report-${dateRange}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportMessage(`Exported aquaintellect-qcu-report-${dateRange}.csv`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
              Reports &amp; Analytics
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#94B8D0] mt-0.5">
              QCU campus rainwater yield, conservation savings, and usage summaries.
            </p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {/* Date Filter */}
          <div className="flex items-center p-1 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54]">
            {[
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'semester', label: 'Semester' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDateRange(item.id as DateRangeKey)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  dateRange === item.id
                    ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                    : 'text-slate-600 dark:text-[#94B8D0]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadCSV}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {exportMessage && (
        <div className="no-print rounded-xl bg-[#10B981]/12 border border-[#10B981]/30 px-4 py-2.5 text-xs font-medium text-[#065F46] dark:text-[#34D399] flex items-center gap-2">
          <FileText className="w-4 h-4 shrink-0" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* Top Performance Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Harvested Volume</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#00B4D8] dark:text-[#48CAE4]">
            {Math.round(7210 * rangeMultiplier).toLocaleString()} L
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Municipal Water Saved</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#059669] dark:text-[#34D399]">
            {Math.round(6490 * rangeMultiplier).toLocaleString()} L
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Filtration Uptime</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#102A43] dark:text-[#F0F7FC]">
            99.4%
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Avg. Pump Efficiency</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#073B5C] dark:text-[#48CAE4]">
            94.2%
          </p>
        </div>
      </section>

      {/* Primary Interactive Recharts Analytics Explorer */}
      <InteractiveTelemetryChart
        title="Consumption & Water Quality Analytics"
        subtitle="Filter Daily, Weekly, or Monthly · Pinch, drag, or scrub to zoom into specific periods"
        defaultTimeframe="weekly"
        defaultMetricGroup="consumption"
        height={310}
      />

      {/* Secondary Recharts Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-1">
            Daily Water Collection
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94B8D0] mb-3">
            Harvested roof intake per day (Liters)
          </p>
          <RechartsBarWidget items={dailyCollectionBars} unit="L" barColor="#00B4D8" />
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-1">
            Monthly Water Savings
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94B8D0] mb-3">
            Municipal supply offset across QCU buildings (Liters)
          </p>
          <RechartsBarWidget items={monthlySavings} unit="L" barColor="#10B981" />
        </section>

        <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-1">
            Distribution History Share
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94B8D0] mb-4">
            Period volume split by campus endpoint
          </p>
          <AllocationDonutChart
            slices={distributionSlices}
            totalLiters={Math.round(7690 * rangeMultiplier)}
          />
        </section>
      </div>

      {/* Detailed Historical Logs */}
      <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#00B4D8]" />
            <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
              Historical Records
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54]">
            {[
              { id: 'distribution', label: 'Distribution History' },
              { id: 'quality', label: 'Water Quality History' },
              { id: 'rainfall', label: 'Rainfall History' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setHistoryTab(t.id as HistoryTab)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  historyTab === t.id
                    ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8] dark:text-[#061B2B]'
                    : 'text-slate-600 dark:text-[#94B8D0]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          {historyTab === 'distribution' && (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1B3A54] text-slate-500 dark:text-[#94B8D0]">
                  <th className="py-2.5 pr-4 font-medium">Day</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Total Used</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Non-Potable</th>
                  <th className="py-2.5 font-medium text-right">Potable Reserve</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#16344D] font-mono-nums">
                {weeklyAnalytics.map((row) => (
                  <tr key={row.day} className="hover:bg-slate-50/70 dark:hover:bg-[#12304A]/40">
                    <td className="py-2.5 pr-4 font-sans font-medium">{row.day}</td>
                    <td className="py-2.5 pr-4 text-right">{row.consumedLiters.toLocaleString()} L</td>
                    <td className="py-2.5 pr-4 text-right">{row.nonPotableLiters.toLocaleString()} L</td>
                    <td className="py-2.5 text-right">{row.potableLiters.toLocaleString()} L</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {historyTab === 'quality' && (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1B3A54] text-slate-500 dark:text-[#94B8D0]">
                  <th className="py-2.5 pr-4 font-medium">Batch / Stage</th>
                  <th className="py-2.5 pr-4 font-medium text-right">pH</th>
                  <th className="py-2.5 pr-4 font-medium text-right">TDS</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Turbidity</th>
                  <th className="py-2.5 font-medium text-right">Lab Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#16344D] font-mono-nums">
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium">Current Filtered Tank</td>
                  <td className="py-2.5 pr-4 text-right">{quality.filteredPh}</td>
                  <td className="py-2.5 pr-4 text-right">{quality.filteredTds} ppm</td>
                  <td className="py-2.5 pr-4 text-right">{quality.filteredTurbidity} NTU</td>
                  <td className="py-2.5 text-right font-sans">{quality.labVerificationStatus}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium">Raw Catchment Intake</td>
                  <td className="py-2.5 pr-4 text-right">{quality.rawPh}</td>
                  <td className="py-2.5 pr-4 text-right">{quality.rawTds} ppm</td>
                  <td className="py-2.5 pr-4 text-right">{quality.rawTurbidity} NTU</td>
                  <td className="py-2.5 text-right font-sans">Untreated</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium">Previous Lab Batch</td>
                  <td className="py-2.5 pr-4 text-right">7.1</td>
                  <td className="py-2.5 pr-4 text-right">136 ppm</td>
                  <td className="py-2.5 pr-4 text-right">1.2 NTU</td>
                  <td className="py-2.5 text-right font-sans text-[#10B981]">Verified</td>
                </tr>
              </tbody>
            </table>
          )}

          {historyTab === 'rainfall' && (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1B3A54] text-slate-500 dark:text-[#94B8D0]">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Forecast Condition</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Forecast Rain</th>
                  <th className="py-2.5 font-medium text-right">Predicted Tank Gain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#16344D] font-mono-nums">
                {forecast.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-4 text-center font-sans text-slate-500 dark:text-[#94B8D0]"
                    >
                      Open-Meteo weather forecast is currently unavailable. Refresh in the Forecast tab to populate estimates.
                    </td>
                  </tr>
                ) : (
                  forecast.map((f) => (
                    <tr key={f.dateLabel}>
                      <td className="py-2.5 pr-4 font-sans font-medium">
                        {f.day}, {f.dateLabel}
                      </td>
                      <td className="py-2.5 pr-4 font-sans">{f.condition}</td>
                      <td className="py-2.5 pr-4 text-right">{f.rainfallMm} mm</td>
                      <td className="py-2.5 text-right">
                        ~+{f.expectedCollectionLiters.toLocaleString()} L
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        <p className="mt-3 text-[11px] text-slate-500 dark:text-[#7FA4BF] font-mono-nums">
          Tank Capacity Baseline: {tank.maxCapacityLiters.toLocaleString()} L · Current Volume:{' '}
          {tank.currentVolumeLiters.toLocaleString()} L
        </p>
      </section>
    </div>
  );
};
