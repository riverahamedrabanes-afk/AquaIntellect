/**
 * @file pdfReportService.ts
 * @description Generates a formatted A4 PDF report for Quezon City University
 * administration review, compiling weekly water consumption analytics,
 * multi-stage filtration & UV-C disinfection status, municipal offset cost
 * savings, and smart distribution allocations.
 */

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  DailyForecastItem,
  DistributionAllocation,
  HarvestingState,
  TankConfig,
  WaterQualityState,
  WeeklyConsumptionPoint,
} from '../types/aqua';

export type ReportPeriodKey = '7d' | '30d' | 'semester';

export interface PdfReportParams {
  dateRange: ReportPeriodKey;
  preparedBy: string;
  tariffPhpPerCubicMeter: number;
  includeFiltrationAudit: boolean;
  includeForecastAppendix: boolean;
  weeklyAnalytics: WeeklyConsumptionPoint[];
  tank: TankConfig;
  quality: WaterQualityState;
  allocation: DistributionAllocation;
  harvesting: HarvestingState;
  forecast: DailyForecastItem[];
}

export interface PdfReportMetrics {
  periodLabel: string;
  rangeMultiplier: number;
  totalConsumedLiters: number;
  totalHarvestedLiters: number;
  municipalOffsetLiters: number;
  offsetPct: number;
  directSavingsPhp: number;
  projectedAnnualSavingsPhp: number;
  avgFilterHealthPct: number;
  avgFilterEfficiencyPct: number;
}

export interface GeneratedPdfResult {
  filename: string;
  pageCount: number;
  metrics: PdfReportMetrics;
}

export function computeReportMetrics(
  dateRange: ReportPeriodKey,
  weeklyAnalytics: WeeklyConsumptionPoint[],
  quality: WaterQualityState,
  tariffPhpPerCubicMeter: number
): PdfReportMetrics {
  const rangeMultiplier = dateRange === '7d' ? 1 : dateRange === '30d' ? 4.2 : 16.5;
  const periodLabel =
    dateRange === '7d'
      ? 'Weekly Operational Review (7 Days)'
      : dateRange === '30d'
      ? 'Monthly Operational Review (30 Days)'
      : 'Semester Executive Review';

  const baseConsumed = weeklyAnalytics.reduce((s, d) => s + d.consumedLiters, 0);
  const baseHarvested = weeklyAnalytics.reduce((s, d) => s + d.harvestedLiters, 0);

  const totalConsumedLiters = Math.round(baseConsumed * rangeMultiplier);
  const totalHarvestedLiters = Math.round(baseHarvested * rangeMultiplier);
  // Municipal supply offset is bounded by usable harvested volume consumed across campus zones
  const municipalOffsetLiters = Math.min(totalConsumedLiters, totalHarvestedLiters);
  const offsetPct =
    totalConsumedLiters > 0
      ? Math.round((municipalOffsetLiters / totalConsumedLiters) * 1000) / 10
      : 0;

  const directSavingsPhp = (municipalOffsetLiters / 1000) * tariffPhpPerCubicMeter;
  const weeklySavingsPhp = (Math.min(baseConsumed, baseHarvested) / 1000) * tariffPhpPerCubicMeter;
  const projectedAnnualSavingsPhp = weeklySavingsPhp * 52;

  const stages = quality.filtrationStages;
  const avgFilterHealthPct =
    stages.length > 0
      ? Math.round((stages.reduce((s, st) => s + st.filterHealthPct, 0) / stages.length) * 10) / 10
      : 0;
  const avgFilterEfficiencyPct =
    stages.length > 0
      ? Math.round((stages.reduce((s, st) => s + st.efficiencyPct, 0) / stages.length) * 10) / 10
      : 0;

  return {
    periodLabel,
    rangeMultiplier,
    totalConsumedLiters,
    totalHarvestedLiters,
    municipalOffsetLiters,
    offsetPct,
    directSavingsPhp,
    projectedAnnualSavingsPhp,
    avgFilterHealthPct,
    avgFilterEfficiencyPct,
  };
}

function formatPhp(amount: number): string {
  return `PHP ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getLastTableFinalY(doc: jsPDF, fallbackY: number): number {
  const withTable = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  return typeof withTable.lastAutoTable?.finalY === 'number'
    ? withTable.lastAutoTable.finalY
    : fallbackY;
}

export function generateAdministrationPdfReport(params: PdfReportParams): GeneratedPdfResult {
  const {
    dateRange,
    preparedBy,
    tariffPhpPerCubicMeter,
    includeFiltrationAudit,
    includeForecastAppendix,
    weeklyAnalytics,
    tank,
    quality,
    allocation,
    harvesting,
    forecast,
  } = params;

  const metrics = computeReportMetrics(
    dateRange,
    weeklyAnalytics,
    quality,
    tariffPhpPerCubicMeter
  );

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const now = new Date();
  const generatedLabel = now.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const docRef = `QCU-AQ-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  // --- MASTHEAD HEADER BAND ---
  doc.setFillColor(7, 59, 92); // #073B5C Deep Ocean Blue
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(0, 180, 216); // #00B4D8 Aqua Accent Bar
  doc.rect(0, 34, pageWidth, 1.8, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('AQUAINTELLECT — SMART WATER REPORT', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(190, 233, 247);
  doc.text(
    'Quezon City University · Rainwater Harvesting, Filtration & Distribution System',
    margin,
    21
  );
  doc.text(`${metrics.periodLabel}  |  Ref: ${docRef}`, margin, 27.5);

  doc.setFontSize(8.5);
  doc.setTextColor(224, 247, 255);
  doc.text(`Generated: ${generatedLabel}`, pageWidth - margin, 14, { align: 'right' });
  doc.text(`Prepared by: ${preparedBy || 'QCU Facilities'}`, pageWidth - margin, 21, {
    align: 'right',
  });
  doc.text(`Tariff Basis: ${formatPhp(tariffPhpPerCubicMeter)} / m3`, pageWidth - margin, 27.5, {
    align: 'right',
  });

  let y = 43;

  // --- SECTION 1: EXECUTIVE SUMMARY & COST SAVINGS KPI CARDS ---
  doc.setTextColor(7, 59, 92);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('1. Executive Summary & Financial Cost Savings', margin, y);
  y += 4;

  const kpis = [
    {
      label: 'Campus Consumed',
      value: `${metrics.totalConsumedLiters.toLocaleString()} L`,
      sub: `${(metrics.totalConsumedLiters / 1000).toFixed(2)} m3 total demand`,
    },
    {
      label: 'Rainwater Harvested',
      value: `${metrics.totalHarvestedLiters.toLocaleString()} L`,
      sub: `${metrics.offsetPct}% municipal offset`,
    },
    {
      label: 'Direct Cost Savings',
      value: formatPhp(metrics.directSavingsPhp),
      sub: `Est. Annual: ${formatPhp(metrics.projectedAnnualSavingsPhp)}`,
    },
    {
      label: 'Filtration & Tank',
      value: `${metrics.avgFilterHealthPct}% Health`,
      sub: `Tank: ${tank.currentVolumeLiters.toLocaleString()} / ${tank.maxCapacityLiters.toLocaleString()} L`,
    },
  ];

  const cardGap = 3;
  const cardW = (contentWidth - cardGap * 3) / 4;
  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardW + cardGap);
    doc.setFillColor(244, 249, 252);
    doc.setDrawColor(203, 223, 236);
    doc.roundedRect(x, y, cardW, 21, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(90, 114, 134);
    doc.text(kpi.label, x + 3, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(7, 59, 92);
    doc.text(kpi.value, x + 3, y + 12.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(0, 128, 160);
    doc.text(kpi.sub, x + 3, y + 18);
  });

  y += 28;

  // --- SECTION 2: WEEKLY CONSUMPTION ANALYTICS CHART + TABLE ---
  doc.setTextColor(7, 59, 92);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('2. Weekly Water Consumption & Rainwater Offset Analytics', margin, y);
  y += 4;

  // Compact vector bar comparison chart inside PDF
  const chartBoxH = 38;
  doc.setFillColor(251, 253, 255);
  doc.setDrawColor(216, 230, 240);
  doc.roundedRect(margin, y, contentWidth, chartBoxH, 2, 2, 'FD');

  // Legend
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setFillColor(7, 59, 92);
  doc.rect(margin + 4, y + 3.5, 3, 3, 'F');
  doc.setTextColor(40, 62, 82);
  doc.text('Consumed (L)', margin + 8.5, y + 6);

  doc.setFillColor(0, 180, 216);
  doc.rect(margin + 34, y + 3.5, 3, 3, 'F');
  doc.text('Harvested (L)', margin + 38.5, y + 6);

  doc.setTextColor(90, 114, 134);
  doc.text('Baseline 7-Day Rolling Profile', pageWidth - margin - 4, y + 6, { align: 'right' });

  const maxBarVal = Math.max(
    100,
    ...weeklyAnalytics.map((d) => Math.max(d.consumedLiters, d.harvestedLiters))
  );
  const plotLeft = margin + 10;
  const plotRight = pageWidth - margin - 6;
  const plotBottom = y + chartBoxH - 7;
  const plotMaxH = chartBoxH - 17;
  const groupW = (plotRight - plotLeft) / Math.max(1, weeklyAnalytics.length);

  doc.setDrawColor(225, 236, 244);
  doc.line(plotLeft, plotBottom, plotRight, plotBottom);

  weeklyAnalytics.forEach((pt, idx) => {
    const gx = plotLeft + idx * groupW + groupW * 0.2;
    const barW = Math.min(7, groupW * 0.26);
    const consumedH = (pt.consumedLiters / maxBarVal) * plotMaxH;
    const harvestedH = (pt.harvestedLiters / maxBarVal) * plotMaxH;

    doc.setFillColor(7, 59, 92);
    doc.rect(gx, plotBottom - consumedH, barW, consumedH, 'F');

    doc.setFillColor(0, 180, 216);
    doc.rect(gx + barW + 1.2, plotBottom - harvestedH, barW, harvestedH, 'F');

    doc.setFontSize(7.5);
    doc.setTextColor(70, 92, 112);
    doc.text(pt.day, gx + barW + 0.6, plotBottom + 4.2, { align: 'center' });
  });

  y += chartBoxH + 4;

  // Weekly Analytics Table
  const weeklyRows = weeklyAnalytics.map((d) => {
    const offsetL = Math.min(d.consumedLiters, d.harvestedLiters);
    const daySavings = (offsetL / 1000) * tariffPhpPerCubicMeter;
    return [
      d.day,
      `${d.consumedLiters.toLocaleString()} L`,
      `${d.harvestedLiters.toLocaleString()} L`,
      `${d.nonPotableLiters.toLocaleString()} L`,
      `${d.potableLiters.toLocaleString()} L`,
      formatPhp(daySavings),
    ];
  });

  const baseConsumedSum = weeklyAnalytics.reduce((s, d) => s + d.consumedLiters, 0);
  const baseHarvestedSum = weeklyAnalytics.reduce((s, d) => s + d.harvestedLiters, 0);
  const baseNonPotableSum = weeklyAnalytics.reduce((s, d) => s + d.nonPotableLiters, 0);
  const basePotableSum = weeklyAnalytics.reduce((s, d) => s + d.potableLiters, 0);
  const baseSavingsSum = weeklyAnalytics.reduce(
    (s, d) => s + (Math.min(d.consumedLiters, d.harvestedLiters) / 1000) * tariffPhpPerCubicMeter,
    0
  );

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Day', 'Consumed', 'Harvested', 'Non-Potable', 'Potable', 'Cost Savings']],
    body: weeklyRows,
    foot: [
      [
        '7-Day Total',
        `${baseConsumedSum.toLocaleString()} L`,
        `${baseHarvestedSum.toLocaleString()} L`,
        `${baseNonPotableSum.toLocaleString()} L`,
        `${basePotableSum.toLocaleString()} L`,
        formatPhp(baseSavingsSum),
      ],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [7, 59, 92],
      textColor: 255,
      fontSize: 8,
      fontStyle: 'bold',
    },
    footStyles: {
      fillColor: [232, 245, 251],
      textColor: [7, 59, 92],
      fontSize: 8,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.3,
      textColor: [28, 51, 74],
    },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
  });

  y = getLastTableFinalY(doc, y + 40) + 8;

  // --- SECTION 3: FILTRATION & DISINFECTION STATUS ---
  if (includeFiltrationAudit) {
    if (y > pageHeight - 75) {
      doc.addPage();
      y = 18;
    }

    doc.setTextColor(7, 59, 92);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text('3. Multi-Stage Filtration, UV-C Disinfection & PNSDW Status', margin, y);
    y += 4;

    // Quality & Disinfection summary box
    doc.setFillColor(244, 249, 252);
    doc.setDrawColor(203, 223, 236);
    doc.roundedRect(margin, y, contentWidth, 16, 2, 2, 'FD');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(7, 59, 92);
    doc.text(
      `Filtered Output: pH ${quality.filteredPh}  |  TDS ${quality.filteredTds} ppm  |  Turbidity ${quality.filteredTurbidity} NTU`,
      margin + 3.5,
      y + 6
    );
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(40, 62, 82);
    doc.text(
      `UV-C Reactor: ${quality.uvcActive ? 'Active' : 'Offline'} (${
        quality.uvcIntensityMwCm2
      } mW/cm2, ${quality.uvcLampHoursRemaining} hrs left)  |  Lab Sign-Off: ${
        quality.labVerificationStatus
      } (${quality.pnsdwCompliant ? 'PNSDW Compliant' : 'Potable Valve Locked'})`,
      margin + 3.5,
      y + 12
    );

    y += 19;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Stage', 'Filtration Unit', 'Status', 'Efficiency', 'Health', 'Flow Rate', 'Last Backwash']],
      body: quality.filtrationStages.map((st) => [
        `Stage ${st.stageNumber}`,
        st.name,
        st.status,
        `${st.efficiencyPct}%`,
        `${st.filterHealthPct}%`,
        `${st.flowRateLpm} L/min`,
        st.lastBackwashAt,
      ]),
      theme: 'grid',
      headStyles: {
        fillColor: [7, 59, 92],
        textColor: 255,
        fontSize: 8,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 7.8,
        cellPadding: 2.3,
        textColor: [28, 51, 74],
      },
      columnStyles: {
        0: { cellWidth: 16 },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
      },
    });

    y = getLastTableFinalY(doc, y + 36) + 8;
  }

  // --- SECTION 4: SMART DISTRIBUTION & ZONE SAVINGS ---
  if (y > pageHeight - 68) {
    doc.addPage();
    y = 18;
  }

  doc.setTextColor(7, 59, 92);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text(
    `${includeFiltrationAudit ? '4' : '3'}. Campus Water Distribution & Savings Breakdown`,
    margin,
    y
  );
  y += 4;

  const zoneRows = [
    { label: 'Toilet Flushing (Academic Bldgs)', pct: allocation.toiletFlushing },
    { label: 'Garden Irrigation & Grounds', pct: allocation.gardenIrrigation },
    { label: 'Maintenance Cleaning & Utility', pct: allocation.cleaning },
    { label: 'Protected Potable Reserve', pct: allocation.protectedReserve },
  ].map((z) => {
    const volL = Math.round(metrics.totalConsumedLiters * (z.pct / 100));
    const offsetForZoneL = Math.round(metrics.municipalOffsetLiters * (z.pct / 100));
    const zoneSavingPhp = (offsetForZoneL / 1000) * tariffPhpPerCubicMeter;
    return [
      z.label,
      `${z.pct}%`,
      `${volL.toLocaleString()} L`,
      `${Math.round((tank.currentVolumeLiters * z.pct) / 100).toLocaleString()} L`,
      formatPhp(zoneSavingPhp),
    ];
  });

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Campus Zone', 'Share', 'Period Volume', 'Current Tank Pool', 'Est. Savings']],
    body: zoneRows,
    theme: 'grid',
    headStyles: {
      fillColor: [0, 128, 168],
      textColor: 255,
      fontSize: 8,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.3,
      textColor: [28, 51, 74],
    },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
    },
  });

  y = getLastTableFinalY(doc, y + 32) + 8;

  // --- OPTIONAL APPENDIX: 7-DAY OPEN-METEO FORECAST ---
  if (includeForecastAppendix && forecast.length > 0) {
    if (y > pageHeight - 68) {
      doc.addPage();
      y = 18;
    }

    doc.setTextColor(7, 59, 92);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(
      `${includeFiltrationAudit ? '5' : '4'}. Appendix: 7-Day Rainfall & Supply Forecast (Open-Meteo Estimate)`,
      margin,
      y
    );
    y += 4;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Date', 'Outlook', 'Rain (mm)', 'Prob.', 'Est. Intake', 'Est. End Tank']],
      body: forecast.map((f) => [
        `${f.day}, ${f.dateLabel}`,
        f.conditionDetail,
        `${f.rainfallMm} mm`,
        `${f.rainProbabilityPct}%`,
        `+${f.expectedCollectionLiters.toLocaleString()} L`,
        `~${f.projectedTankLiters.toLocaleString()} L`,
      ]),
      theme: 'grid',
      headStyles: {
        fillColor: [7, 59, 92],
        textColor: 255,
        fontSize: 8,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 7.8,
        cellPadding: 2.1,
        textColor: [28, 51, 74],
      },
      columnStyles: {
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
      },
    });

    y = getLastTableFinalY(doc, y + 35) + 8;
  }

  // --- UNIVERSITY ADMINISTRATION SIGN-OFF BLOCK ---
  if (y > pageHeight - 40) {
    doc.addPage();
    y = 22;
  }

  doc.setDrawColor(190, 212, 226);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(7, 59, 92);
  doc.text('Administration Review & Sign-Off', margin, y);
  y += 3.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(90, 114, 134);
  doc.text(
    `Hardware Snapshot: Rain Sensor ${
      harvesting.rainDetected ? `${harvesting.rainfallIntensityMmHr} mm/hr Active` : 'Standby'
    }  |  Pump ${harvesting.pumpRunning ? `${harvesting.pumpRpm} RPM` : 'Standby'}  |  First-Flush: ${
      harvesting.firstFlushStatus
    }`,
    margin,
    y
  );
  y += 12;

  const sigW = (contentWidth - 12) / 3;
  const signers = [
    { title: preparedBy || 'Facility Operations', role: 'Prepared By · Physical Plant' },
    { title: quality.labVerifiedBy.split('(')[0].trim() || 'QCU Water Lab', role: 'Verified By · Water Quality Lab' },
    { title: 'VP for Administration', role: 'Reviewed By · University Admin' },
  ];

  signers.forEach((sig, i) => {
    const sx = margin + i * (sigW + 6);
    doc.setDrawColor(130, 155, 175);
    doc.line(sx, y, sx + sigW, y);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(16, 42, 67);
    doc.text(sig.title, sx, y + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(90, 114, 134);
    doc.text(sig.role, sx, y + 8.5);
  });

  // --- PAGE FOOTER NUMBERING ---
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(110, 135, 155);
    doc.text(
      `AquaIntellect · Quezon City University Administration Report · ${docRef}`,
      margin,
      pageHeight - 8
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 8, {
      align: 'right',
    });
  }

  const isoStamp = now.toISOString().slice(0, 10);
  const filename = `AquaIntellect-QCU-Admin-Report-${dateRange}-${isoStamp}.pdf`;
  doc.save(filename);

  return {
    filename,
    pageCount: totalPages,
    metrics,
  };
}
