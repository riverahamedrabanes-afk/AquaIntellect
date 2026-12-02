/**
 * @file DistributionScreen.tsx
 * @description Smart Water Distribution Screen allowing interactive percentage
 * allocation across Toilet Flushing, Garden Irrigation, Cleaning, and Protected
 * Potable Reserve with live liter calculations, protected reserve floor
 * enforcement, interactive donut chart, valve status, and confirmation dialog.
 */

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Gauge,
  Lock,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import { DistributionAllocation } from '../../types/aqua';
import { AllocationDonutChart } from '../common/Charts';
import { ConfirmModal } from '../common/ConfirmModal';
import { StatusBadge } from '../common/StatusBadge';

type AllocationKey = keyof DistributionAllocation;

const ZONE_META: {
  key: AllocationKey;
  label: string;
  color: string;
  description: string;
}[] = [
  {
    key: 'toiletFlushing',
    label: 'Toilet Flushing',
    color: '#073B5C',
    description: 'Academic Bldg A & B restrooms',
  },
  {
    key: 'gardenIrrigation',
    label: 'Garden Irrigation',
    color: '#10B981',
    description: 'Campus green zones & nursery drip lines',
  },
  {
    key: 'cleaning',
    label: 'Cleaning & Dishwashing',
    color: '#00B4D8',
    description: 'Maintenance wash bays & canteen utility rinse',
  },
  {
    key: 'protectedReserve',
    label: 'Protected Potable Reserve',
    color: '#48CAE4',
    description: 'Locked emergency & verified potable reserve',
  },
];

export const DistributionScreen: React.FC = () => {
  const {
    tank,
    allocation,
    valves,
    applyAllocation,
    prefilledAllocation,
    setPrefilledAllocation,
    harvesting,
  } = useAqua();

  const [draft, setDraft] = useState<DistributionAllocation>(allocation);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (prefilledAllocation) {
      setDraft(prefilledAllocation);
      setFeedback('Loaded recommended allocation from Predictive Engine. Review and confirm below.');
      setPrefilledAllocation(null);
    }
  }, [prefilledAllocation, setPrefilledAllocation]);

  const totalPct =
    draft.toiletFlushing +
    draft.gardenIrrigation +
    draft.cleaning +
    draft.protectedReserve;

  const isReserveViolated = draft.protectedReserve < tank.minProtectedReservePct;
  const isTotalInvalid = totalPct !== 100;
  const canExecute = !isReserveViolated && !isTotalInvalid;

  const availableLiters = tank.currentVolumeLiters;
  const allocatedLitersTotal = Math.round((availableLiters * Math.min(100, totalPct)) / 100);
  const remainingUnallocatedLiters = Math.max(0, availableLiters - allocatedLitersTotal);

  const handleSliderChange = (key: AllocationKey, rawValue: number) => {
    setFeedback(null);
    const clampedMin =
      key === 'protectedReserve' ? Math.max(tank.minProtectedReservePct, rawValue) : Math.max(0, rawValue);
    const otherSum = (Object.keys(draft) as AllocationKey[])
      .filter((k) => k !== key)
      .reduce((acc, k) => acc + draft[k], 0);
    const maxAllowed = Math.max(0, 100 - otherSum);
    const nextVal = Math.min(clampedMin, maxAllowed);
    setDraft((prev) => ({ ...prev, [key]: nextVal }));
  };

  const handleAutoBalance = () => {
    const diff = 100 - totalPct;
    if (diff === 0) return;
    setDraft((prev) => ({
      ...prev,
      toiletFlushing: Math.max(0, prev.toiletFlushing + diff),
    }));
  };

  const handleReset = () => {
    setDraft(allocation);
    setFeedback(null);
  };

  const handleExecute = async () => {
    setIsSubmitting(true);
    try {
      await applyAllocation(draft);
      setConfirmOpen(false);
      setFeedback('Distribution valve schedule updated and logged.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const chartSlices = ZONE_META.map((z) => ({
    label: z.label,
    percentage: draft[z.key],
    liters: Math.round((availableLiters * draft[z.key]) / 100),
    color: z.color,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#073B5C] dark:text-[#F0F7FC]">
            Smart Water Distribution
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#94B8D0] mt-0.5">
            Allocate available rainwater across campus zones while enforcing protected reserve limits.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={harvesting.pumpRunning ? 'Active' : 'Standby'} />
        </div>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Available Supply</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#073B5C] dark:text-[#48CAE4]">
            {availableLiters.toLocaleString()} L
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Allocated Total</span>
          <p
            className={`mt-1 font-mono-nums text-xl font-bold ${
              totalPct === 100
                ? 'text-[#059669] dark:text-[#34D399]'
                : 'text-[#B45309] dark:text-[#FBBF24]'
            }`}
          >
            {totalPct}% · {allocatedLitersTotal.toLocaleString()} L
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Unallocated Buffer</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#102A43] dark:text-[#F0F7FC]">
            {remainingUnallocatedLiters.toLocaleString()} L
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-4">
          <span className="text-xs text-slate-500 dark:text-[#94B8D0]">Min. Protected Floor</span>
          <p className="mt-1 font-mono-nums text-xl font-bold text-[#073B5C] dark:text-[#48CAE4]">
            {tank.minProtectedReservePct}% ({Math.round((availableLiters * tank.minProtectedReservePct) / 100).toLocaleString()} L)
          </p>
        </div>
      </section>

      {feedback && (
        <div className="rounded-xl bg-[#00B4D8]/12 dark:bg-[#48CAE4]/15 border border-[#00B4D8]/35 px-4 py-3 text-xs sm:text-sm text-[#073B5C] dark:text-[#F0F7FC] flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#00B4D8] shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Interactive Sliders + Donut Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)]">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#00B4D8] dark:text-[#48CAE4]" />
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                Allocation Controls
              </h2>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-[#94B8D0] hover:bg-slate-100 dark:hover:bg-[#12304A] inline-flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div className="space-y-5">
            {ZONE_META.map((zone) => {
              const pct = draft[zone.key];
              const liters = Math.round((availableLiters * pct) / 100);
              const isProtected = zone.key === 'protectedReserve';
              return (
                <div key={zone.key} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: zone.color }}
                        />
                        <label
                          htmlFor={`slider-${zone.key}`}
                          className="text-sm font-semibold text-[#102A43] dark:text-[#F0F7FC]"
                        >
                          {zone.label}
                        </label>
                        {isProtected && (
                          <Lock
                            className="w-3.5 h-3.5 text-[#00B4D8] dark:text-[#48CAE4]"
                            aria-label="Minimum floor enforced"
                          />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-[#94B8D0]">
                        {zone.description}
                      </p>
                    </div>
                    <div className="text-right font-mono-nums">
                      <span className="text-base font-bold text-[#073B5C] dark:text-[#48CAE4]">
                        {pct}%
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-[#94B8D0]">
                        {liters.toLocaleString()} L
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleSliderChange(zone.key, pct - 5)}
                      aria-label={`Decrease ${zone.label}`}
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 dark:border-[#1B3A54] text-sm font-bold text-slate-600 dark:text-[#C5DCEE] hover:bg-slate-100 dark:hover:bg-[#12304A]"
                    >
                      -
                    </button>
                    <input
                      id={`slider-${zone.key}`}
                      type="range"
                      min={isProtected ? tank.minProtectedReservePct : 0}
                      max={100}
                      step={1}
                      value={pct}
                      onChange={(e) => handleSliderChange(zone.key, Number(e.target.value))}
                      className="w-full accent-[#00B4D8] cursor-pointer h-2 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleSliderChange(zone.key, pct + 5)}
                      aria-label={`Increase ${zone.label}`}
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 dark:border-[#1B3A54] text-sm font-bold text-slate-600 dark:text-[#C5DCEE] hover:bg-slate-100 dark:hover:bg-[#12304A]"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Guardrail Validation Warning */}
          {(isTotalInvalid || isReserveViolated) && (
            <div className="mt-5 rounded-xl bg-[#F59E0B]/12 border border-[#F59E0B]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#92400E] dark:text-[#FDE68A]">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {isReserveViolated
                    ? `Protected Reserve cannot drop below ${tank.minProtectedReservePct}%.`
                    : `Total allocation is ${totalPct}%. Adjust zones to equal 100% (${100 - totalPct}% remaining).`}
                </span>
              </div>
              {isTotalInvalid && (
                <button
                  type="button"
                  onClick={handleAutoBalance}
                  className="font-semibold underline underline-offset-2 whitespace-nowrap"
                >
                  Auto-Balance to 100%
                </button>
              )}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-[#16344D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-[#94B8D0]">
              Requires administrator confirmation before energizing solenoid valves.
            </span>
            <button
              type="button"
              disabled={!canExecute}
              onClick={() => setConfirmOpen(true)}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              Execute Distribution
            </button>
          </div>
        </section>

        {/* Live Visual Allocation Chart */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_22px_rgba(7,59,92,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)] flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-1">
              Allocation Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#94B8D0] mb-5">
              Live volume preview across campus distribution pipelines
            </p>
            <AllocationDonutChart slices={chartSlices} totalLiters={availableLiters} />
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#16344D] flex items-center justify-between text-xs text-slate-500 dark:text-[#94B8D0]">
            <span className="inline-flex items-center gap-1.5">
              <Gauge className="w-4 h-4 text-[#00B4D8]" />
              Main Booster: {harvesting.pumpRunning ? `${harvesting.pumpRpm} RPM` : 'Standby'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono-nums">
              <Droplets className="w-4 h-4 text-[#10B981]" />
              {valves.filter((v) => v.open).length} Valves Open
            </span>
          </div>
        </section>
      </div>

      {/* Live Solenoid Valve & Pump Status */}
      <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
        <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-4">
          Pump &amp; Solenoid Valve Telemetry
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {valves.map((v) => (
            <div
              key={v.id}
              className="rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#102A43] dark:text-[#F0F7FC] truncate">
                  {v.zone}
                </p>
                <StatusBadge status={v.status} compact />
              </div>
              <p className="mt-3 font-mono-nums text-lg font-bold text-[#073B5C] dark:text-[#48CAE4]">
                {v.allocatedLiters.toLocaleString()} L
              </p>
              <p className="mt-0.5 font-mono-nums text-xs text-slate-500 dark:text-[#94B8D0]">
                Flow: {v.flowLpm} L/min · Valve {v.open ? 'Open' : 'Closed'}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Confirmation Dialog */}
      <ConfirmModal
        open={confirmOpen}
        title="Confirm Smart Water Distribution"
        description="Review the solenoid valve allocation below before dispatching commands to the QCU campus distribution manifold."
        confirmLabel="Confirm & Apply Allocation"
        isLoading={isSubmitting}
        details={ZONE_META.map((z) => ({
          label: z.label,
          value: `${draft[z.key]}% (${Math.round((availableLiters * draft[z.key]) / 100).toLocaleString()} L)`,
        }))}
        onConfirm={() => void handleExecute()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
