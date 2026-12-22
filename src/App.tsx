/**
 * @file App.tsx
 * @description Root application entry for AquaIntellect — IoT-Based Rainwater
 * Harvesting, Filtration, Monitoring, and Smart Water Distribution System for
 * Quezon City University.
 */

import React, { useState } from 'react';
import { AquaProvider, useAqua } from './context/AquaContext';
import { CinematicLaunch } from './components/launch/CinematicLaunch';
import { AppShell } from './components/layout/AppShell';
import { DashboardScreen } from './components/screens/DashboardScreen';
import { DistributionScreen } from './components/screens/DistributionScreen';
import { ForecastScreen } from './components/screens/ForecastScreen';
import { HarvestingScreen } from './components/screens/HarvestingScreen';
import { MonitoringScreen } from './components/screens/MonitoringScreen';
import { NotificationSettingsScreen } from './components/screens/NotificationSettingsScreen';
import { NotificationsScreen } from './components/screens/NotificationsScreen';
import { ReportsScreen } from './components/screens/ReportsScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { WaterQualityScreen } from './components/screens/WaterQualityScreen';

const ScreenRouter: React.FC = () => {
  const { activeScreen, launchComplete, completeLaunch } = useAqua();
  const [dashboardMounted, setDashboardMounted] = useState(false);
  const [showLaunchOverlay, setShowLaunchOverlay] = useState(true);

  const handlePrepareDashboard = () => {
    setDashboardMounted(true);
  };

  const handleRevealDashboard = () => {
    setDashboardMounted(true);
    completeLaunch();
  };

  return (
    <>
      {(dashboardMounted || launchComplete) && (
        <AppShell>
          {activeScreen === 'dashboard' && <DashboardScreen />}
          {activeScreen === 'monitoring' && <MonitoringScreen />}
          {activeScreen === 'distribution' && <DistributionScreen />}
          {activeScreen === 'forecast' && <ForecastScreen />}
          {activeScreen === 'settings' && <SettingsScreen />}
          {activeScreen === 'quality' && <WaterQualityScreen />}
          {activeScreen === 'harvesting' && <HarvestingScreen />}
          {activeScreen === 'notifications' && <NotificationsScreen />}
          {activeScreen === 'notificationSettings' && <NotificationSettingsScreen />}
          {activeScreen === 'reports' && <ReportsScreen />}
        </AppShell>
      )}
      {showLaunchOverlay && (
        <CinematicLaunch
          onPrepareDashboard={handlePrepareDashboard}
          onRevealDashboard={handleRevealDashboard}
          onFinished={() => setShowLaunchOverlay(false)}
        />
      )}
    </>
  );
};

export default function App() {
  return (
    <AquaProvider>
      <ScreenRouter />
    </AquaProvider>
  );
}
