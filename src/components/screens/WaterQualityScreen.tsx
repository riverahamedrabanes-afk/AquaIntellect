/**
 * @file WaterQualityScreen.tsx
 * @description Dedicated Water Quality & Safety screen comparing Raw vs.
 * Filtered telemetry, 4-stage filtration health, UV-C reactor status,
 * Potable vs. Non-Potable classification, and strict PNSDW 2017 Laboratory
 * Verification + Safety Lock Governance.
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Unlock,
} from 'lucide-react';
import { useAqua } from '../../context/AquaContext';
import { ConfirmModal } from '../common/ConfirmModal';
import { StatusBadge } from '../common/StatusBadge';

export const WaterQualityScreen: React.FC = () => {
  const { quality, tank, toggleLabVerification, toggleUvcLamp, setActiveScreen } = useAqua();
  const [confirmLabModal, setConfirmLabModal] = useState<'verify' | 'revoke' | null>(null);

  const comparisons = [
    {
      metric: 'pH Level',
      raw: `${quality.rawPh} pH`,
      filtered: `${quality.filteredPh} pH`,
      standard: '6.5 – 8.5 pH',
      pass: quality.filteredPh >= 6.5 && quality.filteredPh <= 8.5,
    },
    {
      metric: 'Total Dissolved Solids (TDS)',
      raw: `${quality.rawTds} ppm`,
      filtered: `${quality.filteredTds} ppm`,
      standard: '< 500 ppm',
      pass: quality.filteredTds <= 500,
    },
    {
      metric: 'Turbidity',
      raw: `${quality.rawTurbidity} NTU`,
      filtered: `${quality.filteredTurbidity} NTU`,
      standard: '< 5.0 NTU',
      pass: quality.filteredTurbidity <= 5.0,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#073B5C] dark:text-[#F0F7FC]">
            Water Quality &amp; Safety
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#94B8D0] mt-0.5">
            Multi-stage treatment performance, PNSDW compliance, and potable safety interlocks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveScreen('monitoring')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4] hover:border-[#00B4D8] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          Back to Telemetry
        </button>
      </div>

      {/* Potable Dispensing Safety Lock Banner */}
      <section
        className={`rounded-2xl p-5 border shadow-[0_8px_24px_rgba(7,59,92,0.06)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.35)] ${
          quality.potableDispenseLocked
            ? 'bg-[#EF4444]/8 dark:bg-[#EF4444]/12 border-[#EF4444]/35'
            : 'bg-[#10B981]/10 dark:bg-[#10B981]/15 border-[#10B981]/35'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                quality.potableDispenseLocked
                  ? 'bg-[#EF4444] text-white'
                  : 'bg-[#10B981] text-white'
              }`}
            >
              {quality.potableDispenseLocked ? (
                <Lock className="w-6 h-6" />
              ) : (
                <Unlock className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold text-[#102A43] dark:text-[#F0F7FC]">
                  {quality.potableDispenseLocked
                    ? 'Potable Dispensing Safety Lock Engaged'
                    : 'Potable Water Dispensing Authorized'}
                </h2>
                <StatusBadge
                  status={quality.potableDispenseLocked ? 'Locked' : 'Verified'}
                  compact
                />
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-700 dark:text-[#C5DCEE] leading-relaxed">
                {quality.potableDispenseLocked
                  ? quality.lockReason ??
                    'Potable dispensing is blocked until all sensor and laboratory conditions pass.'
                  : 'All inline physicochemical sensors, UV-C dosage, and QCU Accredited Laboratory microbiological tests satisfy PNSDW 2017 standards.'}
              </p>
              <p className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-[#94B8D0]">
                Safety Policy: Sensor readings alone never authorize drinking water classification without external laboratory microbiological verification.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {quality.labVerificationStatus === 'Verified' ? (
              <button
                type="button"
                onClick={() => setConfirmLabModal('revoke')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#0B2235] border border-slate-300 dark:border-[#1B3A54] text-xs font-semibold text-[#DC2626] dark:text-[#F87171] hover:bg-red-50 dark:hover:bg-[#12304A] transition-colors whitespace-nowrap"
              >
                Reset Lab Verification
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmLabModal('verify')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Log Lab Verification Pass
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Water Classification: Potable vs Non-Potable */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#00B4D8]/12 dark:bg-[#48CAE4]/15 text-[#073B5C] dark:text-[#48CAE4] flex items-center justify-center">
                {quality.potableDispenseLocked ? (
                  <ShieldAlert className="w-5 h-5 text-[#EF4444]" />
                ) : (
                  <ShieldCheck className="w-5 h-5 text-[#10B981]" />
                )}
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                  Potable Water Reserve
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#94B8D0]">
                  Protected Reserve ({tank.potableReserveLiters.toLocaleString()} L)
                </p>
              </div>
            </div>
            <StatusBadge
              status={quality.potableDispenseLocked ? 'Locked' : 'Verified'}
              compact
            />
          </div>
          <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0] leading-relaxed">
            Water routed through 4-stage Ultrafiltration + UV-C Disinfection and cleared by QCU
            Accredited Laboratory testing for drinking/handwashing stations.
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#16344D] space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-[#94B8D0]">Lab Verification Status</span>
              <StatusBadge status={quality.labVerificationStatus} compact />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-[#94B8D0]">PNSDW 2017 Compliance</span>
              <span
                className={`font-semibold ${
                  quality.pnsdwCompliant
                    ? 'text-[#059669] dark:text-[#34D399]'
                    : 'text-[#B45309] dark:text-[#FBBF24]'
                }`}
              >
                {quality.pnsdwCompliant ? 'Compliant (Cleared)' : 'Pending Verification'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-[#94B8D0]">Verified By</span>
              <span className="font-medium text-[#102A43] dark:text-[#F0F7FC] text-right">
                {quality.labVerifiedBy}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#10B981]/12 text-[#059669] dark:text-[#34D399] flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                  Non-Potable Water Supply
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#94B8D0]">
                  Active Distribution Pool ({tank.nonPotableReserveLiters.toLocaleString()} L)
                </p>
              </div>
            </div>
            <StatusBadge status="Active" compact />
          </div>
          <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0] leading-relaxed">
            Filtered rainwater approved for campus toilet flushing, grounds irrigation, corridor
            cleaning, and dishwashing utility pre-rinse operations.
          </p>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#16344D] space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-[#94B8D0]">Approved Campus Uses</span>
              <span className="font-medium text-[#102A43] dark:text-[#F0F7FC]">
                Flushing · Irrigation · Cleaning
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-[#94B8D0]">Turbidity Clearance</span>
              <span className="font-mono-nums font-semibold text-[#059669] dark:text-[#34D399]">
                {quality.filteredTurbidity} NTU (Nominal)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-[#94B8D0]">Distribution Status</span>
              <span className="font-semibold text-[#00B4D8] dark:text-[#48CAE4]">
                Available for Smart Allocation
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Raw Water vs Filtered Water Comparison */}
      <section className="rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
        <div className="flex items-center gap-2.5 mb-4">
          <FlaskConical className="w-5 h-5 text-[#00B4D8] dark:text-[#48CAE4]" />
          <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]">
            Raw Intake vs. Filtered Output Monitoring
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {comparisons.map((row) => (
            <div
              key={row.metric}
              className="rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                  {row.metric}
                </span>
                {row.pass ? (
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0" />
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 font-mono-nums">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-[#94B8D0] block">
                    Raw Intake
                  </span>
                  <span className="text-sm font-semibold text-slate-600 dark:text-[#94B8D0]">
                    {row.raw}
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-[#00B4D8] shrink-0" />
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 dark:text-[#94B8D0] block">
                    Post-Filtration
                  </span>
                  <span className="text-base font-bold text-[#073B5C] dark:text-[#48CAE4]">
                    {row.filtered}
                  </span>
                </div>
              </div>

              <p className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-[#1B3A54] text-[11px] text-slate-500 dark:text-[#7FA4BF] font-mono-nums">
                PNSDW Target: {row.standard}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Multi-Stage Filtration & UV-C Disinfection */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
          <h2 className="font-display text-base sm:text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC] mb-4">
            Multi-Stage Filtration Status
          </h2>
          <div className="space-y-3">
            {quality.filtrationStages.map((stage) => (
              <div
                key={stage.id}
                className="rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/70 dark:border-[#1B3A54] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-[#073B5C] dark:bg-[#00B4D8]/20 text-white dark:text-[#48CAE4] font-mono-nums text-xs font-bold flex items-center justify-center">
                      0{stage.stageNumber}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                        {stage.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#94B8D0]">
                        {stage.notes}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={stage.status} compact />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs font-mono-nums text-slate-600 dark:text-[#94B8D0]">
                  <span>Efficiency: {stage.efficiencyPct}%</span>
                  <span>Flow: {stage.flowRateLpm} L/min</span>
                  <span>Media Health: {stage.filterHealthPct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#12304A] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#00B4D8] to-[#10B981]"
                    style={{ width: `${stage.filterHealthPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* UV-C Disinfection Chamber */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] p-5 shadow-[0_6px_20px_rgba(7,59,92,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    quality.uvcActive
                      ? 'bg-[#00B4D8]/15 text-[#00B4D8] dark:text-[#48CAE4]'
                      : 'bg-[#EF4444]/15 text-[#EF4444]'
                  }`}
                >
                  <Sun className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                    UV-C Disinfection
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[#94B8D0]">
                    254 nm Quartz Reactor
                  </p>
                </div>
              </div>
              <StatusBadge status={quality.uvcActive ? 'Active' : 'Locked'} compact />
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-[#16344D]">
                <span className="text-slate-500 dark:text-[#94B8D0] text-xs">UV-C Dosage</span>
                <span className="font-mono-nums font-bold text-[#102A43] dark:text-[#F0F7FC]">
                  {quality.uvcIntensityMwCm2} mW/cm²
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-[#16344D]">
                <span className="text-slate-500 dark:text-[#94B8D0] text-xs">Minimum Threshold</span>
                <span className="font-mono-nums text-xs text-slate-600 dark:text-[#94B8D0]">
                  ≥ 30.0 mW/cm²
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-[#16344D]">
                <span className="text-slate-500 dark:text-[#94B8D0] text-xs">Lamp Life Remaining</span>
                <span className="font-mono-nums font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                  {quality.uvcLampHoursRemaining.toLocaleString()} hrs
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleUvcLamp}
            className={`mt-5 w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
              quality.uvcActive
                ? 'border border-slate-200 dark:border-[#1B3A54] text-slate-700 dark:text-[#C5DCEE] hover:bg-slate-50 dark:hover:bg-[#12304A]'
                : 'bg-[#073B5C] dark:bg-[#00B4D8] text-white dark:text-[#061B2B]'
            }`}
          >
            {quality.uvcActive ? 'Turn Off UV-C Reactor' : 'Enable UV-C Reactor'}
          </button>
        </section>
      </div>

      {/* Confirmation Modal for Lab Verification */}
      <ConfirmModal
        open={confirmLabModal !== null}
        title={
          confirmLabModal === 'verify'
            ? 'Confirm QCU Lab Verification'
            : 'Reset Laboratory Verification'
        }
        description={
          confirmLabModal === 'verify'
            ? 'Confirm that accredited microbiological tests (Total Coliform & E. coli) passed PNSDW 2017 standards. This will unlock the potable water dispensing valve if all inline sensors and UV-C checks also pass.'
            : 'Resetting laboratory verification will immediately engage the Potable Dispensing Safety Lock and block potable water valve flow.'
        }
        confirmLabel={confirmLabModal === 'verify' ? 'Approve PNSDW Pass' : 'Engage Safety Lock'}
        variant={confirmLabModal === 'verify' ? 'primary' : 'warning'}
        details={[
          { label: 'Filtered pH', value: `${quality.filteredPh} pH` },
          { label: 'Filtered TDS', value: `${quality.filteredTds} ppm` },
          { label: 'Filtered Turbidity', value: `${quality.filteredTurbidity} NTU` },
          { label: 'UV-C Reactor', value: quality.uvcActive ? 'Active (42.5 mW/cm²)' : 'Offline' },
        ]}
        onConfirm={() => {
          toggleLabVerification(confirmLabModal === 'verify');
          setConfirmLabModal(null);
        }}
        onCancel={() => setConfirmLabModal(null)}
      />
    </div>
  );
};
