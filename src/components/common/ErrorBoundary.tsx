/**
 * @file ErrorBoundary.tsx
 * @description Root recovery boundary that prevents blank screens on mobile
 * browsers or standalone PWAs if a runtime error or stale cached chunk occurs.
 */

import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error occurred.',
    };
  }

  private handleReload = async () => {
    try {
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // Proceed with reload even if cache cleanup is restricted
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#020B15] text-[#F0F7FC] p-6">
        <div className="w-full max-w-sm rounded-2xl border border-[#1B3A54] bg-[#071F32] p-6 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="font-display text-lg font-bold tracking-tight">
            Unable to Open AquaIntellect
          </h1>
          <p className="mt-2 text-xs text-[#94B8D0] leading-relaxed">
            A cached file or mobile browser update interrupted loading. Tap below to refresh the app cleanly.
          </p>
          {this.state.message && (
            <p className="mt-2 text-[11px] font-mono text-[#6B93B0] break-words">
              {this.state.message}
            </p>
          )}
          <button
            type="button"
            onClick={() => void this.handleReload()}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#00B4D8] px-4 py-2.5 text-sm font-semibold text-[#020B15] active:scale-95 transition-transform"
          >
            <RefreshCw className="h-4 w-4" />
            Reload App
          </button>
        </div>
      </div>
    );
  }
}
