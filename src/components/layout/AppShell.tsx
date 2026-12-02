/**
 * @file AppShell.tsx
 * @description Responsive mobile-first shell for AquaIntellect.
 * Provides a sticky 56px top bar with AquaLogo, global Light/Dark theme
 * toggle, Notification Center trigger, and Administrator Avatar; a fixed 5-tab
 * Android/mobile bottom navigation bar; a desktop left rail; pull-to-refresh
 * touch support; and floating real-time push notification toasts.
 */

import React, { useRef, useState } from 'react';
import {
  Activity,
  Bell,
  CloudRain,
  Droplets,
  FileBarChart2,
  GitBranch,
  LayoutDashboard,
  Moon,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAqua } from '../../context/AquaContext';
import { AppScreen, NavTab } from '../../types/aqua';
import { AquaLogo } from '../common/AquaLogo';

const PRIMARY_TABS: { id: NavTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'monitoring', label: 'Monitoring', Icon: Activity },
  { id: 'distribution', label: 'Distribution', Icon: GitBranch },
  { id: 'forecast', label: 'Forecast', Icon: CloudRain },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

const SECONDARY_LINKS: { id: AppScreen; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'quality', label: 'Water Quality & Safety', Icon: ShieldCheck },
  { id: 'harvesting', label: 'Rainwater Harvesting', Icon: Droplets },
  { id: 'reports', label: 'Reports & Analytics', Icon: FileBarChart2 },
  { id: 'notifications', label: 'Notifications & Alerts', Icon: Bell },
];

const SCREEN_TITLES: Record<AppScreen, string> = {
  dashboard: 'System Overview',
  monitoring: 'Real-Time Telemetry',
  distribution: 'Smart Distribution',
  forecast: 'Predictive Engine',
  settings: 'Admin Settings',
  quality: 'Water Quality & Safety',
  harvesting: 'Rainwater Harvesting',
  notifications: 'Notifications & Alerts',
  reports: 'Reports & Analytics',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    theme,
    toggleTheme,
    activeScreen,
    setActiveScreen,
    unreadCount,
    activeToast,
    dismissToast,
    isRefreshing,
    refreshTelemetry,
  } = useAqua();

  const [pullOffset, setPullOffset] = useState(0);
  const touchStartY = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY === 0) {
      touchStartY.current = e.touches[0].clientY;
    } else {
      touchStartY.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const delta = e.touches[0].clientY - touchStartY.current;
    if (delta > 0 && delta < 90) {
      setPullOffset(Math.round(delta * 0.55));
    }
  };

  const handleTouchEnd = () => {
    if (pullOffset >= 36 && !isRefreshing) {
      void refreshTelemetry();
    }
    setPullOffset(0);
    touchStartY.current = null;
  };

  const activeBottomTab: NavTab =
    activeScreen === 'quality' || activeScreen === 'harvesting'
      ? 'monitoring'
      : activeScreen === 'reports'
      ? 'forecast'
      : activeScreen === 'notifications'
      ? 'dashboard'
      : activeScreen;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F9FC] dark:bg-[#061B2B] text-[#102A43] dark:text-[#F0F7FC] transition-colors duration-200">
      {/* Top App Header */}
      <header className="no-print sticky top-0 z-40 h-14 bg-white/85 dark:bg-[#071F32]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-[#1B3A54]">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveScreen('dashboard')}
            className="flex items-center min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B4D8] rounded-xl"
            aria-label="Go to AquaIntellect Dashboard"
          >
            <AquaLogo size={32} showWordmark />
          </button>

          <div className="hidden md:flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-[#94B8D0] truncate">
            <span>Quezon City University</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#073B5C] dark:text-[#48CAE4] font-semibold">
              {SCREEN_TITLES[activeScreen]}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Refresh button */}
            <button
              type="button"
              onClick={() => void refreshTelemetry()}
              aria-label="Refresh telemetry"
              title="Refresh sensor telemetry"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-[#94B8D0] hover:bg-slate-100 dark:hover:bg-[#12304A] hover:text-[#073B5C] dark:hover:text-[#48CAE4] transition-colors"
            >
              <RefreshCw className={`w-[18px] h-[18px] ${isRefreshing ? 'animate-spin text-[#00B4D8]' : ''}`} />
            </button>

            {/* Global Dark/Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Deep Space Dark Mode'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-[#48CAE4] hover:bg-slate-100 dark:hover:bg-[#12304A] transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-[19px] h-[19px]" />
              ) : (
                <Moon className="w-[19px] h-[19px]" />
              )}
            </button>

            {/* Notifications Bell */}
            <button
              type="button"
              onClick={() => setActiveScreen('notifications')}
              aria-label={`Open notifications (${unreadCount} unread)`}
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-[#94B8D0] hover:bg-slate-100 dark:hover:bg-[#12304A] hover:text-[#073B5C] dark:hover:text-[#48CAE4] transition-colors"
            >
              <Bell className="w-[19px] h-[19px]" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold font-mono-nums flex items-center justify-center shadow-sm">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Real-time Push Notification Toast */}
      <AnimatePresence>
        {activeToast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.2 }}
            className="no-print fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md"
          >
            <div
              className={`rounded-2xl p-3.5 shadow-xl border backdrop-blur-md flex items-start gap-3 ${
                activeToast.severity === 'critical'
                  ? 'bg-[#EF4444]/95 text-white border-red-400/50'
                  : activeToast.severity === 'warning'
                  ? 'bg-[#F59E0B] text-slate-950 border-amber-300'
                  : activeToast.severity === 'success'
                  ? 'bg-[#073B5C]/95 dark:bg-[#0E2940]/95 text-white border-[#10B981]/50'
                  : 'bg-[#073B5C]/95 dark:bg-[#0E2940]/95 text-white border-[#00B4D8]/50'
              }`}
            >
              <Bell className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold tracking-tight">{activeToast.title}</p>
                <p className="text-xs opacity-90 mt-0.5 leading-snug">{activeToast.message}</p>
                <button
                  type="button"
                  onClick={() => {
                    dismissToast();
                    setActiveScreen('notifications');
                  }}
                  className="mt-1.5 text-[11px] font-semibold underline underline-offset-2"
                >
                  View in Alert Center
                </button>
              </div>
              <button
                type="button"
                onClick={dismissToast}
                aria-label="Dismiss alert"
                className="p-1 rounded-lg hover:bg-black/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Workspace: Desktop Left Sidebar + Fluid Content Area */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        {/* Desktop Navigation Rail */}
        <aside className="no-print hidden lg:flex flex-col w-64 shrink-0 border-r border-slate-200/80 dark:border-[#1B3A54] bg-white/60 dark:bg-[#071F32]/60 px-4 py-6">
          <div className="space-y-1">
            <p className="px-3 pb-2 text-[11px] font-semibold text-slate-400 dark:text-[#6B93B0]">
              Core Navigation
            </p>
            {PRIMARY_TABS.map((item) => {
              const Icon = item.Icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveScreen(item.id)}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8]/18 dark:text-[#48CAE4] shadow-sm'
                      : 'text-slate-600 dark:text-[#94B8D0] hover:bg-slate-100 dark:hover:bg-[#0E2940] hover:text-[#102A43] dark:hover:text-[#F0F7FC]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-7 space-y-1">
            <p className="px-3 pb-2 text-[11px] font-semibold text-slate-400 dark:text-[#6B93B0]">
              Subsystems & Reports
            </p>
            {SECONDARY_LINKS.map((item) => {
              const Icon = item.Icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveScreen(item.id)}
                  className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[#073B5C] text-white dark:bg-[#00B4D8]/18 dark:text-[#48CAE4] shadow-sm'
                      : 'text-slate-600 dark:text-[#94B8D0] hover:bg-slate-100 dark:hover:bg-[#0E2940] hover:text-[#102A43] dark:hover:text-[#F0F7FC]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span className="font-mono-nums text-[11px] font-semibold text-[#EF4444]">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Campus Badge Card */}
          <div className="mt-auto pt-6">
            <div className="rounded-2xl p-3.5 bg-[#F4F9FC] dark:bg-[#061B2B] border border-slate-200/80 dark:border-[#1B3A54]">
              <p className="text-xs font-semibold text-[#102A43] dark:text-[#F0F7FC]">
                Quezon City University
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94B8D0] mt-1 leading-relaxed">
                Smart Rainwater Harvesting &amp; Distribution System
              </p>
            </div>
          </div>
        </aside>

        {/* Scrollable Content Viewport */}
        <main
          className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-4 pb-24 lg:pb-10"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Pull-to-refresh mobile indicator */}
          {pullOffset > 6 && (
            <div
              className="flex items-center justify-center gap-2 text-xs text-[#00B4D8] dark:text-[#48CAE4] mb-2 transition-transform"
              style={{ transform: `translateY(${Math.min(pullOffset, 30)}px)` }}
            >
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>{pullOffset >= 36 ? 'Release to refresh' : 'Pull down to refresh'}</span>
            </div>
          )}

          {/* Compact Mobile Quick Links */}
          <div className="no-print flex items-center justify-between gap-2 mb-4 lg:hidden">
            <span className="text-xs font-semibold text-[#073B5C] dark:text-[#48CAE4]">
              {SCREEN_TITLES[activeScreen]}
            </span>
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-[#94B8D0]">
              <button
                type="button"
                onClick={() => setActiveScreen('quality')}
                className={`font-medium transition-colors ${
                  activeScreen === 'quality'
                    ? 'text-[#00B4D8] dark:text-[#48CAE4] underline underline-offset-4'
                    : 'hover:text-[#073B5C] dark:hover:text-[#F0F7FC]'
                }`}
              >
                Quality
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen('harvesting')}
                className={`font-medium transition-colors ${
                  activeScreen === 'harvesting'
                    ? 'text-[#00B4D8] dark:text-[#48CAE4] underline underline-offset-4'
                    : 'hover:text-[#073B5C] dark:hover:text-[#F0F7FC]'
                }`}
              >
                Harvesting
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen('reports')}
                className={`font-medium transition-colors ${
                  activeScreen === 'reports'
                    ? 'text-[#00B4D8] dark:text-[#48CAE4] underline underline-offset-4'
                    : 'hover:text-[#073B5C] dark:hover:text-[#F0F7FC]'
                }`}
              >
                Reports
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeScreen}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Fixed Bottom Navigation Bar (Mobile & Tablet < lg) */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/92 dark:bg-[#071F32]/95 backdrop-blur-md border-t border-slate-200/85 dark:border-[#1B3A54] shadow-[0_-4px_20px_rgba(7,59,92,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)]"
      >
        <div className="grid grid-cols-5 h-full max-w-lg mx-auto">
          {PRIMARY_TABS.map((tab) => {
            const Icon = tab.Icon;
            const isActive = activeBottomTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveScreen(tab.id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors active:scale-95 ${
                  isActive
                    ? 'text-[#073B5C] dark:text-[#48CAE4]'
                    : 'text-slate-500 dark:text-[#82A8C4] hover:text-[#073B5C] dark:hover:text-[#F0F7FC]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="bottomNavActiveBar"
                    className="absolute top-0 w-8 h-0.5 rounded-full bg-[#00B4D8] dark:bg-[#48CAE4]"
                  />
                )}
                <Icon className="w-[21px] h-[21px]" />
                <span
                  className={`text-[10px] tracking-tight mt-1 whitespace-nowrap ${
                    isActive ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
