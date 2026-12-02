/**
 * @file SkeletonCard.tsx
 * @description Smooth loading skeleton placeholders used during manual
 * refresh or pull-to-refresh telemetry polling.
 */

import React from 'react';

export const SkeletonCard: React.FC<{ heightClass?: string }> = ({
  heightClass = 'h-32',
}) => {
  return (
    <div
      className={`w-full rounded-2xl bg-white/80 dark:bg-[#0B2235]/80 border border-slate-200/70 dark:border-[#1B3A54] p-4 animate-pulse ${heightClass}`}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between">
        <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-[#163650]" />
        <div className="h-5 w-16 rounded-md bg-slate-200 dark:bg-[#163650]" />
      </div>
      <div className="mt-5 h-7 w-24 rounded bg-slate-200 dark:bg-[#163650]" />
      <div className="mt-3 h-2.5 w-40 rounded bg-slate-200/70 dark:bg-[#163650]/70" />
    </div>
  );
};
