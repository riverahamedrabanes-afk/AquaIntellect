/**
 * @file ReportsScreen.tsx
 * @description Reports & Analytics screen providing interactive charts for
 * daily collection, weekly consumption, monthly water savings, distribution
 * breakdowns, filtration & cost savings audit summaries, CSV export, and
 * formatted administration-ready PDF report generation.
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Download,
  FileDown,
  FileText,
  Filter,
  ShieldCheck,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import {
  computeReportMetrics,
  generateAdministrationPdfReport,
  ReportPeriodKey,
} from '../../services/pdfReportService';
import { AllocationDonutChart } from '../common/Charts';
import {
  InteractiveTelemetryChart,
  RechartsBarWidget,
} from '../common/InteractiveTelemetryChart';
import { StatusBadge } from '../common/StatusBadge';

type HistoryTab = 'distribution' | 'quality' | 'rainfall';

export const ReportsScreen: React.FC = () => {
  const {
    weeklyAnalytics,
    allocation,
    tank,
    quality,
    harvesting,
    forecast,
    addAuditLog,
    setActiveScreen,
  } = useAqua();

  const [dateRange, setDateRange] = useState<ReportPeriodKey>('7d');
  const [historyTab, setHistoryTab] = useState<HistoryTab>('distribution');
  const [preparedBy, setPreparedBy] = useState('Engr. Marco Villanueva');
  const [tariffPhpPerM3, setTariffPhpPerM3] = useState<number>(54.5);
  const [includeFiltrationAudit, setIncludeFiltrationAudit] = useState(true);
  const [includeForecastAppendix, setIncludeForecastAppendix] = useState(true);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const metrics = useMemo(
    () =>
      computeReportMetrics(
        dateRange,
        weeklyAnalytics,
        quality,
        Number.isFinite(tariffPhpPerM3) && tariffPhpPerM3 > 0 ? tariffPhpPerM3 : 54.5
      ),
    [dateRange, quality, tariffPhpPerM3, weeklyAnalytics]
  );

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
      liters: Math.round(metrics.totalConsumedLiters * (allocation.toiletFlushing / 100)),
      color: '#073B5C',
    },
    {
      label: 'Garden Irrigation',
      percentage: allocation.gardenIrrigation,
      liters: Math.round(metrics.totalConsumedLiters * (allocation.gardenIrrigation / 100)),
      color: '#10B981',
    },
    {
      label: 'Cleaning & Dishwashing',
      percentage: allocation.cleaning,
      liters: Math.round(metrics.totalConsumedLiters * (allocation.cleaning / 100)),
      color: '#00B4D8',
    },
    {
      label: 'Protected Reserve',
      percentage: allocation.protectedReserve,
      liters: Math.round(metrics.totalConsumedLiters * (allocation.protectedReserve / 100)),
      color: '#48CAE4',
    },
  ];

  const handleDownloadCSV = () => {
    setExportError(null);
    const rows = [
      ['Day', 'Consumed (L)', 'Harvested (L)', 'Potable (L)', 'Non-Potable (L)', 'Est. Savings (PHP)'],
      ...weeklyAnalytics.map((d) => {
        const offsetL = Math.min(d.consumedLiters, d.harvestedLiters);
        const savings = ((offsetL / 1000) * tariffPhpPerM3).toFixed(2);
        return [
          d.day,
          String(d.consumedLiters),
          String(d.harvestedLiters),
          String(d.potableLiters),
          String(d.nonPotableLiters),
          savings,
        ];
      }),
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

  const handleExportPdf = () => {
    setExportError(null);
    setIsExportingPdf(true);
    try {
      const rate =
        Number.isFinite(tariffPhpPerM3) && tariffPhpPerM3 > 0 ? tariffPhpPerM3 : 54.5;
      const result = generateAdministrationPdfReport({
        dateRange,
        preparedBy: preparedBy.trim() || 'QCU Facility Operations',
        tariffPhpPerCubicMeter: rate,
        includeFiltrationAudit,
        includeForecastAppendix,
        weeklyAnalytics,
        tank,
        quality,
        allocation,
        harvesting,
        forecast,
      });

      addAuditLog(
        'Exported Administration PDF Report',
        `Generated ${result.filename} (${result.pageCount} pages, PHP ${result.metrics.directSavingsPhp.toFixed(
          2
        )} savings).`,
        'Settings'
      );

      setExportMessage(
        `Downloaded ${result.filename} (${result.pageCount} pages) · Compiled ₱${result.metrics.directSavingsPhp.toLocaleString(
          'en-US',
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        )} in documented water cost savings.`
      );
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Unable to generate PDF report.'
      );
    } finally {
      setIsExportingPdf(false);
    }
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
              Compile weekly consumption analytics, filtration status, and utility cost savings for QCU administration.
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
                onClick={() => setDateRange(item.id as ReportPeriodKey)}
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
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] hover:border-[#00B4D8] text-[#073B5C] dark:text-[#48CAE4] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>

          <button
            type="button"
            disabled={isExportingPdf}
            onClick={handleExportPdf}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <FileDown className="w-4 h-4" />
            {isExportingPdf ? 'Compiling PDF...' : 'Export PDF Report'}
          </button>
        </div>
      </div>

      {exportMessage && (
        <div className="no-print rounded-xl bg-[#10B981]/12 border border-[#10B981]/30 px-4 py-2.5 text-xs font-medium text-[#065F46] dark:text-[#34D399] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{exportMessage}</span>
        </div>
      )}

      {exportError && (
        <div
          role="alert"
          className="no-print rounded-xl bg-[#EF4444]/12 border border-[#EF4444]/30 px-4 py-2.5 text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]"
        >
          {exportError}
        </div>
      )}

      {/* Administration PDF Export Builder */}
      <section className="no-print rounded-3xl bg-gradient-to-br from-[#073B5C] via-[#08466D] to-[#062942] dark:from-[#0B253B] dark:via-[#0D2E4A] dark:to-[#071929] text-white p-5 sm:p-6 shadow-[0_14px_38px_rgba(7,59,92,0.2)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.42)] border border-white/10 dark:border-[#1E4466] space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#90E0EF]">
              Quezon City University · Administration Export Package
            </p>
            <h2 className="mt-1 font-display text-lg sm:text-xl font-bold">
              Generate Administration Review PDF
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-white/80">
              Compiles consumption analytics, 4-stage filtration &amp; UV-C audit, utility cost savings, and executive sign-off blocks into an A4 PDF.
            </p>
          </div>
          <button
            type="button"
            disabled={isExportingPdf}
            onClick={handleExportPdf}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#00B4D8] hover:bg-[#48CAE4] text-[#061B2B] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <FileText className="w-4 h-4" />
            {isExportingPdf ? 'Compiling PDF...' : 'Download Administration PDF'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <label className="block space-y-1.5 text-xs">
            <span className="text-white/80 font-medium">Prepared By (Sign-off)</span>
            <input
              type="text"
              value={preparedBy}
              onChange={(e) => setPreparedBy(e.target.value)}
              placeholder="e.g. Engr. Marco Villanueva"
              className="w-full min-h-[42px] px-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/45 text-xs sm:text-sm focus:outline-none focus:border-[#48CAE4]"
            />
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="text-white/80 font-medium">Water Tariff (₱ / m³)</span>
            <input
              type="number"
              min={1}
              step={0.5}
              value={tariffPhpPerM3}
              onChange={(e) => setTariffPhpPerM3(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 rounded-xl bg-white/10 border border-white/20 text-white font-mono-nums text-xs sm:text-sm focus:outline-none focus:border-[#48CAE4]"
            />
          </label>

          <label className="flex items-center gap-2.5 rounded-xl bg-white/8 border border-white/15 px-3.5 py-2.5 cursor-pointer min-h-[44px] self-end">
            <input
              type="checkbox"
              checked={includeFiltrationAudit}
              onChange={(e) => setIncludeFiltrationAudit(e.target.checked)}
              className="w-4 h-4 accent-[#48CAE4]"
            />
            <span className="text-xs font-medium text-white/90">
              Include Filtration &amp; UV-C Audit
            </span>
          </label>

          <label className="flex items-center gap-2.5 rounded-xl bg-white/8 border border-white/15 px-3.5 py-2.5 cursor-pointer min-h-[44px] self-end">
            <input
              type="checkbox"
              checked={includeForecastAppendix}
              onChange={(e) => setIncludeForecastAppendix(e.target.checked)}
              className="w-4 h-4 accent-[#48CAE4]"
            />
            <span className="text-xs font-medium text-white/90">
              Include 7-Day Forecast Appendix
            </span>
          </label>
        </div>
      </section>

      {/* Top Performance & Cost Savings Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Harvested Volume</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#00B4D8] dark:text-[#48CAE4]">
            {metrics.totalHarvestedLiters.toLocaleString()} L
          </p>
          <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF] font-mono-nums">
            {metrics.offsetPct}% municipal demand offset
          </span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Direct Cost Savings</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#059669] dark:text-[#34D399]">
            ₱{metrics.directSavingsPhp.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
          <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF] font-mono-nums">
            ~₱{Math.round(metrics.projectedAnnualSavingsPhp).toLocaleString()}/yr projected
          </span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Avg. Filter Health</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#102A43] dark:text-[#F0F7FC]">
            {metrics.avgFilterHealthPct}%
          </p>
          <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF] font-mono-nums">
            {metrics.avgFilterEfficiencyPct}% turbidity removal
          </span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Disinfection &amp; Compliance</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#073B5C] dark:text-[#48CAE4]">
            {quality.uvcActive ? 'UV-C Active' : 'UV-C Offline'}
          </p>
          <span className="text-[11px] text-slate-500 dark:text-[#7FA4BF]">
            Lab: {quality.labVerificationStatus} · {quality.uvcIntensityMwCm2} mW/cm²
          </span>
        </div>
      </section>

      {/* Primary Interactive Recharts Analytics Explorer */}
      <InteractiveTelemetryChart
        title="Consumption & Water Quality Analytics"
        subtitle="Switch Line/Bar charts · Filter Daily, Weekly, or Monthly history · Pinch or scrub to zoom"
        defaultTimeframe="weekly"
        forcedTimeframe={dateRange === '7d' ? 'weekly' : 'monthly'}
        defaultMetricGroup="consumption"
        defaultChartType="bar"
        allowLiveStream
        height={310}
      />

      {/* Filtration Status & Financial Cost Savings Review (Mirrored in PDF Export) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#00B4D8]" />
              <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                Filtration &amp; Disinfection Audit Status
              </h2>
            </div>
            <StatusBadge status={quality.pnsdwCompliant ? 'Verified' : 'Pending'} compact />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1B3A54] text-slate-500 dark:text-[#94B8D0]">
                  <th className="py-2 pr-3 font-medium">Stage</th>
                  <th className="py-2 pr-3 font-medium text-right">Health</th>
                  <th className="py-2 pr-3 font-medium text-right">Efficiency</th>
                  <th className="py-2 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#16344D]">
                {quality.filtrationStages.map((stage) => (
                  <tr key={stage.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-[#102A43] dark:text-[#F0F7FC]">
                        Stage {stage.stageNumber}: {stage.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#94B8D0]">
                        Flow {stage.flowRateLpm} L/min · Backwash {stage.lastBackwashAt}
                      </p>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono-nums font-semibold">
                      {stage.filterHealthPct}%
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono-nums">
                      {stage.efficiencyPct}%
                    </td>
                    <td className="py-2.5 text-right">
                      <StatusBadge status={stage.status} compact />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)] flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Coins className="w-4 h-4 text-[#10B981]" />
              <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                Utility Cost Savings Summary
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-[#94B8D0]">
              Calculated at ₱{tariffPhpPerM3.toFixed(2)}/m³ municipal institutional water tariff
            </p>

            <div className="mt-4 divide-y divide-slate-100 dark:divide-[#16344D] text-xs sm:text-sm">
              {[
                {
                  label: 'Period Consumption',
                  val: `${(metrics.totalConsumedLiters / 1000).toFixed(2)} m³`,
                },
                {
                  label: 'Municipal Offset Volume',
                  val: `${(metrics.municipalOffsetLiters / 1000).toFixed(2)} m³`,
                },
                {
                  label: `Direct Savings (${dateRange})`,
                  val: `₱${metrics.directSavingsPhp.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`,
                  highlight: true,
                },
                {
                  label: 'Annualized Projection',
                  val: `₱${metrics.projectedAnnualSavingsPhp.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`,
                },
              ].map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-slate-600 dark:text-[#94B8D0]">{row.label}</span>
                  <span
                    className={`font-mono-nums font-bold ${
                      row.highlight
                        ? 'text-[#059669] dark:text-[#34D399]'
                        : 'text-[#102A43] dark:text-[#F0F7FC]'
                    }`}
                  >
                    {row.val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={isExportingPdf}
            onClick={handleExportPdf}
            className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8]/20 dark:hover:bg-[#00B4D8]/30 dark:border dark:border-[#48CAE4]/40 text-white dark:text-[#48CAE4] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            Export Administration PDF
          </button>
        </section>
      </div>

      {/* Secondary Recharts Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-1">
            Daily Water Collection
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94B8D0] mb-3">
            Harvested roof intake per day (Liters)
          </p>
          <RechartsBarWidget
            items={dailyCollectionBars}
            unit="L"
            barColor="#00B4D8"
            allowTypeToggle
            defaultType="bar"
          />
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-1">
            Monthly Water Savings
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94B8D0] mb-3">
            Municipal supply offset across QCU buildings (Liters)
          </p>
          <RechartsBarWidget
            items={monthlySavings}
            unit="L"
            barColor="#10B981"
            allowTypeToggle
            defaultType="line"
          />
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
            totalLiters={metrics.totalConsumedLiters}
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
