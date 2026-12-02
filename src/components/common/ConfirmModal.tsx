/**
 * @file ConfirmModal.tsx
 * @description Mobile bottom-sheet / desktop modal confirmation dialog for
 * high-impact system actions such as valve distribution or safety lock overrides.
 */

import React from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger' | 'warning';
  details?: { label: string; value: string }[];
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm Action',
  cancelLabel = 'Cancel',
  variant = 'primary',
  details,
  isLoading = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  const confirmStyles =
    variant === 'danger'
      ? 'bg-[#EF4444] hover:bg-[#DC2626] text-white'
      : variant === 'warning'
      ? 'bg-[#F59E0B] hover:bg-[#D97706] text-slate-950'
      : 'bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] dark:text-[#061B2B] text-white';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#061B2B]/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200/80 dark:border-[#1B3A54] shadow-2xl p-6 transition-transform">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-600 rounded-full mx-auto mb-4" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                variant === 'danger'
                  ? 'bg-[#EF4444]/15 text-[#EF4444]'
                  : variant === 'warning'
                  ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                  : 'bg-[#00B4D8]/15 text-[#00B4D8] dark:text-[#48CAE4]'
              }`}
            >
              {variant === 'primary' ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <h3
              id="confirm-modal-title"
              className="font-display text-lg font-semibold text-[#102A43] dark:text-[#F0F7FC]"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#12304A] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-[#94B8D0]">
          {description}
        </p>

        {details && details.length > 0 && (
          <div className="mt-4 rounded-xl bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/80 dark:border-[#1B3A54] divide-y divide-slate-200/70 dark:divide-[#1B3A54]">
            {details.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between px-3.5 py-2.5 text-sm"
              >
                <span className="text-slate-600 dark:text-[#94B8D0]">{row.label}</span>
                <span className="font-mono-nums font-medium text-[#102A43] dark:text-[#F0F7FC]">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-200 dark:border-[#1B3A54] text-slate-700 dark:text-[#C5DCEE] hover:bg-slate-50 dark:hover:bg-[#12304A] transition-colors whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] whitespace-nowrap disabled:opacity-60 ${confirmStyles}`}
          >
            {isLoading ? 'Applying...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
