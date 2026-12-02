/**
 * @file AquaLogo.tsx
 * @description Custom vector crest for AquaIntellect combining a precision
 * water droplet silhouette with an integrated IoT circuit trace.
 */

import React from 'react';

interface AquaLogoProps {
  size?: number;
  showWordmark?: boolean;
}

export const AquaLogo: React.FC<AquaLogoProps> = ({
  size = 32,
  showWordmark = true,
}) => {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="aquaLogoGrad" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#073B5C" />
            <stop offset="55%" stopColor="#00B4D8" />
            <stop offset="100%" stopColor="#48CAE4" />
          </linearGradient>
        </defs>
        <rect
          width="36"
          height="36"
          rx="10"
          fill="url(#aquaLogoGrad)"
        />
        <path
          d="M18 6.5C18 6.5 10.5 15.2 10.5 20.6C10.5 24.7421 13.8579 28.1 18 28.1C22.1421 28.1 25.5 24.7421 25.5 20.6C25.5 15.2 18 6.5 18 6.5Z"
          fill="white"
          fillOpacity="0.18"
          stroke="white"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M18 14.5V20.5M18 20.5L21 23M18 20.5L15 22.8"
          stroke="#48CAE4"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="13.5" r="1.4" fill="white" />
        <circle cx="21.4" cy="23.3" r="1.2" fill="white" />
        <circle cx="14.6" cy="23.1" r="1.2" fill="white" />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-[#073B5C] dark:text-[#F0F7FC] whitespace-nowrap shrink-0">
          Aqua<span className="text-[#00B4D8] dark:text-[#48CAE4]">Intellect</span>
        </span>
      )}
    </div>
  );
};
