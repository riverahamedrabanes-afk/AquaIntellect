/**
 * @file PWAInstallButton.tsx
 * @description In-app PWA installation control supporting Android/Chromium
 * native install prompt and iOS Safari Add-to-Home-Screen instructions.
 */

import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install AquaIntellect App"
        className={
          compact
            ? 'min-h-[44px] px-3 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8]/20 dark:hover:bg-[#00B4D8]/30 text-white dark:text-[#48CAE4] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap'
            : 'min-h-[44px] px-4 py-2 rounded-xl bg-[#073B5C] hover:bg-[#094C75] dark:bg-[#00B4D8] dark:hover:bg-[#48CAE4] text-white dark:text-[#061B2B] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install AquaIntellect on iOS"
          className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-[#1B3A54] bg-white dark:bg-[#0B2235] text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4] inline-flex items-center gap-1.5 hover:border-[#00B4D8] transition-colors whitespace-nowrap"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{compact ? 'Install' : 'Add to Home Screen'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0B2235] border border-slate-200 dark:border-[#1B3A54] p-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#102A43] dark:text-[#F0F7FC]">
                  Install on iPhone or iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#12304A]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-xs sm:text-sm text-slate-600 dark:text-[#94B8D0] leading-relaxed">
                <li className="flex items-center gap-2">
                  <Share className="w-4 h-4 text-[#00B4D8] shrink-0" />
                  <span>
                    1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                  </span>
                </li>
                <li>
                  2. Scroll down and select <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  3. Tap <strong>Add</strong> to launch AquaIntellect full-screen.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-[44px] rounded-xl bg-[#073B5C] dark:bg-[#00B4D8] text-white dark:text-[#061B2B] text-xs font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
