/**
 * @file App.tsx
 * @description Root application entry for AquaIntellect — IoT-Based Rainwater
 * Harvesting, Filtration, Monitoring, and Smart Water Distribution System for
 * Quezon City University.
 */

import React from 'react';
import { AquaProvider, useAqua } from './context/AquaContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardScreen } from './components/screens/DashboardScreen';
import { DistributionScreen } from './components/screens/DistributionScreen';
import { ForecastScreen } from './components/screens/ForecastScreen';
import { HarvestingScreen } from './components/screens/HarvestingScreen';
import { MonitoringScreen } from './components/screens/MonitoringScreen';
import { NotificationsScreen } from './components/screens/NotificationsScreen';
import { ReportsScreen } from './components/screens/ReportsScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { WaterQualityScreen } from './components/screens/WaterQualityScreen';

const ScreenRouter: React.FC = () => {
  const { activeScreen } = useAqua();

  return (
    <AppShell>
      {activeScreen === 'dashboard' && <DashboardScreen />}
      {activeScreen === 'monitoring' && <MonitoringScreen />}
      {activeScreen === 'distribution' && <DistributionScreen />}
      {activeScreen === 'forecast' && <ForecastScreen />}
      {activeScreen === 'settings' && <SettingsScreen />}
      {activeScreen === 'quality' && <WaterQualityScreen />}
      {activeScreen === 'harvesting' && <HarvestingScreen />}
      {activeScreen === 'notifications' && <NotificationsScreen />}
      {activeScreen === 'reports' && <ReportsScreen />}
    </AppShell>
  );
};

export default function App() {
  return (
    <AquaProvider>
      <ScreenRouter />
    </AquaProvider>
  );
}
