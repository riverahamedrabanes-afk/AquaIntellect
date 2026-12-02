/**
 * @file StatusBadge.tsx
 * @description Accessible status indicator pairing semantic color with an
 * explicit icon and text label (never conveys state by color alone).
 */

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { SensorStatus } from '../../types/aqua';

interface StatusBadgeProps {
  status:
    | SensorStatus
    | 'Active'
    | 'Standby'
    | 'Protected'
    | 'Locked'
    | 'Verified'
    | 'Pending'
    | 'Expired'
    | 'Backwashing'
    | 'Attention';
  compact?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, compact = false }) => {
  const config = (() => {
    switch (status) {
      case SensorStatus.NORMAL:
      case 'Active':
      case 'Verified':
        return {
          text: status,
          classes:
            'text-[#059669] dark:text-[#34D399] bg-[#10B981]/10 dark:bg-[#10B981]/15 border-[#10B981]/25',
          Icon: CheckCircle2,
        };
      case SensorStatus.WARNING:
      case 'Pending':
      case 'Standby':
      case 'Backwashing':
      case 'Attention':
        return {
          text: status,
          classes:
            'text-[#B45309] dark:text-[#FBBF24] bg-[#F59E0B]/12 dark:bg-[#F59E0B]/15 border-[#F59E0B]/30',
          Icon: AlertTriangle,
        };
      case SensorStatus.CRITICAL:
      case 'Expired':
        return {
          text: status,
          classes:
            'text-[#DC2626] dark:text-[#F87171] bg-[#EF4444]/12 dark:bg-[#EF4444]/15 border-[#EF4444]/30',
          Icon: XCircle,
        };
      case 'Locked':
        return {
          text: 'Locked',
          classes:
            'text-[#DC2626] dark:text-[#F87171] bg-[#EF4444]/12 dark:bg-[#EF4444]/15 border-[#EF4444]/30',
          Icon: Lock,
        };
      case 'Protected':
        return {
          text: 'Protected',
          classes:
            'text-[#073B5C] dark:text-[#48CAE4] bg-[#00B4D8]/12 dark:bg-[#48CAE4]/15 border-[#00B4D8]/30',
          Icon: Lock,
        };
      case SensorStatus.OFFLINE:
      default:
        return {
          text: 'Offline',
          classes:
            'text-slate-600 dark:text-slate-300 bg-slate-500/10 dark:bg-slate-400/15 border-slate-400/30',
          Icon: WifiOff,
        };
    }
  })();

  const Icon = config.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border font-medium whitespace-nowrap shrink-0 ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${config.classes}`}
    >
      <Icon className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} aria-hidden="true" />
      <span>{config.text}</span>
    </span>
  );
};
