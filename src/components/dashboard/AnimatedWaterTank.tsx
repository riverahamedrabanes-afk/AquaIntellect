/**
 * @file AnimatedWaterTank.tsx
 * @description Modular animated smart water tank visualization with deep ocean
 * blue and aqua gradients, dual wave crests, rain-harvesting bubbles,
 * graduation scale ticks, live level marker, and percentage/liter telemetry.
 */

import React, { useId } from 'react';
import { SensorStatus } from '../../types/aqua';

interface AnimatedWaterTankProps {
  capacityPct: number;
  animatedCapacityPct: number;
  currentLiters: number;
  animatedLiters: number;
  maxCapacityLiters: number;
  status: SensorStatus;
  isHarvesting: boolean;
  justLaunched?: boolean;
}

export const AnimatedWaterTank: React.FC<AnimatedWaterTankProps> = ({
  capacityPct,
  animatedCapacityPct,
  currentLiters,
  animatedLiters,
  maxCapacityLiters,
  status,
  isHarvesting,
  justLaunched = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const shellGradId = `tankShell-${uid}`;
  const fillGradId = `waterFill-${uid}`;
  const chamberClipId = `tankChamberClip-${uid}`;

  // Inner chamber spans y = 26 to y = 186 (160px vertical travel)
  const clampedPct = Math.min(100, Math.max(0, animatedCapacityPct));
  const fillHeight = (clampedPct / 100) * 160;
  const waterSurfaceY = 186 - fillHeight;
  const isCritical = status === SensorStatus.CRITICAL;
  const isWarning = status === SensorStatus.WARNING;

  return (
    <div className="relative w-52 sm:w-60 mx-auto flex flex-col items-center">
      <svg
        viewBox="0 0 228 228"
        className="w-full h-auto drop-shadow-[0_14px_26px_rgba(0,0,0,0.34)]"
        role="img"
        aria-label={`Main campus water tank at ${capacityPct}% capacity (${currentLiters.toLocaleString()} of ${maxCapacityLiters.toLocaleString()} liters)`}
      >
        <defs>
          <linearGradient id={shellGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.2" />
            <stop offset="25%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="85%" stopColor="#00B4D8" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.24" />
          </linearGradient>
          <linearGradient id={fillGradId} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={isCritical ? '#F87171' : isWarning ? '#FBBF24' : '#48CAE4'}
            />
            <stop
              offset="52%"
              stopColor={isCritical ? '#EF4444' : isWarning ? '#F59E0B' : '#00B4D8'}
            />
            <stop
              offset="100%"
              stopColor={isCritical ? '#991B1B' : isWarning ? '#B45309' : '#055B87'}
            />
          </linearGradient>
          <clipPath id={chamberClipId}>
            <rect x="44" y="26" width="132" height="160" rx="18" />
          </clipPath>
        </defs>

        {/* Roof intake pipe */}
        <path
          d="M110 4 V26"
          stroke={isHarvesting ? '#48CAE4' : '#90E0EF'}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <rect x="92" y="18" width="36" height="9" rx="4" fill="#90E0EF" fillOpacity="0.88" />

        {/* Tank outer shell */}
        <rect
          x="40"
          y="22"
          width="140"
          height="168"
          rx="22"
          fill={`url(#${shellGradId})`}
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="2"
        />

        {/* Animated water volume inside clipped chamber */}
        <g clipPath={`url(#${chamberClipId})`}>
          <rect
            x="44"
            y={waterSurfaceY}
            width="132"
            height={fillHeight + 12}
            fill={`url(#${fillGradId})`}
            className={justLaunched ? undefined : 'transition-all duration-700'}
          />

          {/* Dual animated wave crests */}
          {clampedPct > 2 && (
            <g transform={`translate(0, ${waterSurfaceY - 8})`}>
              <g className="animate-wave-slow">
                <path
                  d="M0 8 Q 22 0 44 8 T 88 8 T 132 8 T 176 8 T 220 8 T 264 8 T 308 8 V 28 H 0 Z"
                  fill="#90E0EF"
                  fillOpacity="0.45"
                />
              </g>
              <g className="animate-wave-fast">
                <path
                  d="M0 10 Q 22 17 44 10 T 88 10 T 132 10 T 176 10 T 220 10 T 264 10 T 308 10 V 28 H 0 Z"
                  fill={isCritical ? '#FCA5A5' : isWarning ? '#FDE68A' : '#48CAE4'}
                  fillOpacity="0.68"
                />
              </g>
            </g>
          )}

          {/* Active surface indicator hairline */}
          {clampedPct > 4 && clampedPct < 98 && (
            <line
              x1="46"
              x2="174"
              y1={waterSurfaceY}
              y2={waterSurfaceY}
              stroke="#E0F7FF"
              strokeOpacity="0.55"
              strokeWidth="1"
            />
          )}

          {/* Rising bubbles during rainwater harvesting */}
          {isHarvesting && capacityPct > 15 && (
            <g fill="white" fillOpacity="0.58">
              <circle cx="80" cy="172" r="2.5" className="animate-bubble-1" />
              <circle cx="115" cy="176" r="2" className="animate-bubble-2" />
              <circle cx="142" cy="170" r="3" className="animate-bubble-3" />
            </g>
          )}

          {/* Glass specular reflection */}
          <rect
            x="52"
            y="34"
            width="12"
            height="140"
            rx="6"
            fill="white"
            fillOpacity="0.14"
          />
        </g>

        {/* Integrated Percentage + Liter Readout inside tank */}
        <g pointerEvents="none">
          <rect
            x="63"
            y="84"
            width="94"
            height="48"
            rx="12"
            fill="#061B2B"
            fillOpacity="0.62"
            stroke="rgba(144,224,239,0.35)"
            strokeWidth="1"
          />
          <text
            x="110"
            y="107"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="19"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {animatedCapacityPct}%
          </text>
          <text
            x="110"
            y="123"
            textAnchor="middle"
            fill="#90E0EF"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            {animatedLiters.toLocaleString()} L
          </text>
        </g>

        {/* Graduation Scale Ticks */}
        {[
          { pct: '100%', y: 34 },
          { pct: '75%', y: 74 },
          { pct: '50%', y: 114 },
          { pct: '25%', y: 154 },
        ].map((tick) => (
          <g key={tick.pct}>
            <line
              x1="170"
              x2="182"
              y1={tick.y}
              y2={tick.y}
              stroke="rgba(255,255,255,0.48)"
              strokeWidth="1.5"
            />
            <text
              x="187"
              y={tick.y + 3.5}
              fill="rgba(255,255,255,0.76)"
              fontSize="9.5"
              fontFamily="JetBrains Mono, monospace"
            >
              {tick.pct}
            </text>
          </g>
        ))}

        {/* Base stand & outlet line */}
        <rect x="60" y="190" width="100" height="8" rx="4" fill="rgba(255,255,255,0.22)" />
        <path
          d="M110 198 V214 H148"
          stroke="#10B981"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </div>
  );
};
