/**
 * @file OfflineIndicator.tsx
 * @description Non-intrusive offline indicator surfaced when network
 * connectivity drops so operators know cached telemetry and weather data are active.
 */

import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-20 lg:bottom-5 left-4 z-40 flex items-center gap-2 rounded-xl bg-[#F59E0B] text-slate-950 px-3.5 py-2 text-xs font-semibold shadow-lg border border-amber-300"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Using cached system data</span>
    </div>
  );
};
