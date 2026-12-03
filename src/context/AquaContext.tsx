/**
 * @file AquaContext.tsx
 * @description Central state management provider for AquaIntellect.
 * Handles global Light/Dark theme persistence, real-time ESP32/simulated
 * telemetry updates, low-water push notifications, PNSDW safety locks,
 * distribution allocation enforcement, predictive analytics, and audit logs.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AlertCategory,
  AlertPreferences,
  AppScreen,
  AquaNotification,
  AuditLogEntry,
  CampusUser,
  DailyForecastItem,
  DataSourceMode,
  DistributionAllocation,
  ESP32Health,
  HarvestingState,
  OperatingMode,
  PredictiveInsight,
  SensorReading,
  SensorStatus,
  TankConfig,
  ThemeMode,
  ValveStatus,
  WaterQualityState,
  WeeklyConsumptionPoint,
} from '../types/aqua';
import {
  createInitialESP32Health,
  createInitialSensors,
  fetchESP32Telemetry,
  sendAllocationCommand,
} from '../services/iotService';
import { notificationService } from '../services/notificationService';

interface ToastBanner {
  id: string;
  title: string;
  message: string;
  severity: 'critical' | 'warning' | 'info' | 'success';
}

interface AquaContextValue {
  // Theme & Navigation
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  activeScreen: AppScreen;
  setActiveScreen: (screen: AppScreen) => void;
  isAuthenticated: boolean;
  logout: () => void;
  loginAsAdmin: () => void;

  // Data Source & Hardware Connection
  dataSourceMode: DataSourceMode;
  setDataSourceMode: (mode: DataSourceMode) => void;
  operatingMode: OperatingMode;
  setOperatingMode: (mode: OperatingMode) => void;
  esp32: ESP32Health;
  updateEsp32Endpoint: (url: string) => void;
  toggleEsp32ConnectionSim: () => void;
  telemetryError: string | null;
  isRefreshing: boolean;
  refreshTelemetry: () => Promise<void>;

  // Tank & Sensors
  tank: TankConfig;
  updateTankSettings: (partial: Partial<TankConfig>) => void;
  sensors: Record<string, SensorReading>;
  updateSensorThresholds: (id: string, minNormal: number, maxNormal: number) => void;

  // Water Quality & Safety
  quality: WaterQualityState;
  toggleLabVerification: (verified: boolean, verifierName?: string) => void;
  toggleUvcLamp: () => void;

  // Distribution
  allocation: DistributionAllocation;
  valves: ValveStatus[];
  applyAllocation: (next: DistributionAllocation) => Promise<void>;
  prefilledAllocation: DistributionAllocation | null;
  setPrefilledAllocation: (next: DistributionAllocation | null) => void;

  // Harvesting
  harvesting: HarvestingState;
  toggleRainSimulation: () => void;
  togglePumpManual: () => void;
  triggerFirstFlush: () => void;
  setActiveHarvestStage: (index: number) => void;

  // Predictive Engine & Analytics
  forecast: DailyForecastItem[];
  insights: PredictiveInsight[];
  weeklyAnalytics: WeeklyConsumptionPoint[];
  recommendedAllocation: DistributionAllocation;

  // Notifications & Push Alerts
  notifications: AquaNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  pushAlert: (
    category: AlertCategory,
    severity: AquaNotification['severity'],
    title: string,
    message: string
  ) => void;
  simulateLowWaterEvent: () => void;
  restoreTankNormalLevel: () => void;
  activeToast: ToastBanner | null;
  dismissToast: () => void;
  alertPreferences: AlertPreferences;
  updateAlertPreferences: (partial: Partial<AlertPreferences>) => void;
  updateAlertThresholds: (partial: Partial<AlertPreferences['thresholds']>) => void;
  requestPushPermission: () => Promise<NotificationPermission | 'unsupported'>;

  // Admin & Audit
  users: CampusUser[];
  addCampusUser: (name: string, role: CampusUser['role'], department: string) => void;
  toggleCampusUserActive: (id: string) => void;
  auditLogs: AuditLogEntry[];
  addAuditLog: (
    action: string,
    details: string,
    category: AuditLogEntry['category']
  ) => void;
}

const AquaContext = createContext<AquaContextValue | null>(null);

const INITIAL_TANK: TankConfig = {
  maxCapacityLiters: 6000,
  currentVolumeLiters: 4500,
  lowWaterThresholdPct: 25,
  criticalWaterThresholdPct: 15,
  minProtectedReservePct: 20,
  totalCollectedLiters: 28450,
  potableReserveLiters: 900,
  nonPotableReserveLiters: 3600,
  dailyConsumptionLiters: 1180,
};

const INITIAL_QUALITY: WaterQualityState = {
  rawPh: 6.4,
  rawTds: 285,
  rawTurbidity: 14.8,
  filteredPh: 7.2,
  filteredTds: 142,
  filteredTurbidity: 1.4,
  uvcActive: true,
  uvcIntensityMwCm2: 42.5,
  uvcLampHoursRemaining: 6840,
  filtrationStages: [
    {
      id: 'stage-1',
      name: 'Pre-Filtration Leaf & Mesh Screen',
      stageNumber: 1,
      status: 'Active',
      efficiencyPct: 98,
      flowRateLpm: 24.5,
      filterHealthPct: 92,
      notes: 'Removes coarse roof debris and particulates > 100 µm',
    },
    {
      id: 'stage-2',
      name: 'Dual-Media Sediment & Sand Bed',
      stageNumber: 2,
      status: 'Active',
      efficiencyPct: 95,
      flowRateLpm: 23.1,
      filterHealthPct: 86,
      notes: 'Reduces suspended solids down to 5 µm',
    },
    {
      id: 'stage-3',
      name: 'Granular Activated Carbon (GAC)',
      stageNumber: 3,
      status: 'Active',
      efficiencyPct: 97,
      flowRateLpm: 21.8,
      filterHealthPct: 81,
      notes: 'Adsorbs VOCs, chlorine compounds, odor, and color',
    },
    {
      id: 'stage-4',
      name: '0.02 µm Hollow-Fiber Ultrafiltration',
      stageNumber: 4,
      status: 'Active',
      efficiencyPct: 99.4,
      flowRateLpm: 19.6,
      filterHealthPct: 89,
      notes: 'Physical barrier against bacteria and fine colloids',
    },
  ],
  labVerificationStatus: 'Pending',
  labVerifiedAt: 'Nov 28, 2026 · 02:15 PM',
  labVerifiedBy: 'QCU Water Testing Lab (Pending Dec Batch)',
  pnsdwCompliant: false,
  potableDispenseLocked: true,
  lockReason: 'Awaiting QCU Accredited Laboratory Microbiological (E. coli / Coliform) Verification',
};

const INITIAL_ALLOCATION: DistributionAllocation = {
  toiletFlushing: 40,
  gardenIrrigation: 25,
  cleaning: 15,
  protectedReserve: 20,
};

const INITIAL_FORECAST: DailyForecastItem[] = [
  {
    day: 'Today',
    dateLabel: 'Dec 2',
    condition: 'Showers',
    rainfallMm: 14.2,
    rainProbabilityPct: 82,
    expectedCollectionLiters: 980,
    predictedDemandLiters: 1180,
    projectedTankLiters: 4300,
    tempC: 28,
  },
  {
    day: 'Thu',
    dateLabel: 'Dec 3',
    condition: 'Rainy',
    rainfallMm: 22.8,
    rainProbabilityPct: 88,
    expectedCollectionLiters: 1560,
    predictedDemandLiters: 1210,
    projectedTankLiters: 4650,
    tempC: 27,
  },
  {
    day: 'Fri',
    dateLabel: 'Dec 4',
    condition: 'Partly Cloudy',
    rainfallMm: 3.1,
    rainProbabilityPct: 35,
    expectedCollectionLiters: 210,
    predictedDemandLiters: 1240,
    projectedTankLiters: 3620,
    tempC: 30,
  },
  {
    day: 'Sat',
    dateLabel: 'Dec 5',
    condition: 'Sunny',
    rainfallMm: 0,
    rainProbabilityPct: 12,
    expectedCollectionLiters: 0,
    predictedDemandLiters: 740,
    projectedTankLiters: 2880,
    tempC: 32,
  },
  {
    day: 'Sun',
    dateLabel: 'Dec 6',
    condition: 'Sunny',
    rainfallMm: 0,
    rainProbabilityPct: 10,
    expectedCollectionLiters: 0,
    predictedDemandLiters: 610,
    projectedTankLiters: 2270,
    tempC: 32,
  },
  {
    day: 'Mon',
    dateLabel: 'Dec 7',
    condition: 'Partly Cloudy',
    rainfallMm: 1.5,
    rainProbabilityPct: 24,
    expectedCollectionLiters: 90,
    predictedDemandLiters: 1290,
    projectedTankLiters: 1070,
    tempC: 31,
  },
  {
    day: 'Tue',
    dateLabel: 'Dec 8',
    condition: 'Thunderstorm',
    rainfallMm: 28.4,
    rainProbabilityPct: 90,
    expectedCollectionLiters: 1920,
    predictedDemandLiters: 1250,
    projectedTankLiters: 1740,
    tempC: 26,
  },
];

const INITIAL_WEEKLY_ANALYTICS: WeeklyConsumptionPoint[] = [
  { day: 'Mon', consumedLiters: 1240, harvestedLiters: 890, potableLiters: 260, nonPotableLiters: 980 },
  { day: 'Tue', consumedLiters: 1310, harvestedLiters: 1420, potableLiters: 280, nonPotableLiters: 1030 },
  { day: 'Wed', consumedLiters: 1180, harvestedLiters: 980, potableLiters: 240, nonPotableLiters: 940 },
  { day: 'Thu', consumedLiters: 1290, harvestedLiters: 1650, potableLiters: 270, nonPotableLiters: 1020 },
  { day: 'Fri', consumedLiters: 1360, harvestedLiters: 740, potableLiters: 295, nonPotableLiters: 1065 },
  { day: 'Sat', consumedLiters: 720, harvestedLiters: 410, potableLiters: 160, nonPotableLiters: 560 },
  { day: 'Sun', consumedLiters: 590, harvestedLiters: 1120, potableLiters: 130, nonPotableLiters: 460 },
];

const INITIAL_NOTIFICATIONS: AquaNotification[] = [
  {
    id: 'notif-1',
    category: 'Water Quality Alerts',
    severity: 'warning',
    title: 'Potable Dispensing Safety Lock Active',
    message:
      'Potable water valve remains locked until the December microbiological laboratory test is verified against PNSDW 2017 standards.',
    timestamp: '10 mins ago',
    read: false,
  },
  {
    id: 'notif-2',
    category: 'Rainfall Notifications',
    severity: 'info',
    title: 'Incoming Rain Event — Quezon City',
    message:
      'Light to moderate showers detected (14.2 mm/hr). First-flush diverter completed 150 L roof purge; clean collection active.',
    timestamp: '38 mins ago',
    read: false,
  },
  {
    id: 'notif-3',
    category: 'Distribution Completed',
    severity: 'success',
    title: 'Morning Allocation Cycle Complete',
    message:
      'Delivered 472 L to Academic Bldg Toilet Flushing and 295 L to Campus Garden Irrigation.',
    timestamp: '2 hours ago',
    read: true,
  },
  {
    id: 'notif-4',
    category: 'Filtration System Alerts',
    severity: 'info',
    title: 'Stage 3 GAC Cartridge Efficiency 81%',
    message:
      'Activated carbon filter remains nominal. Next scheduled backwash inspection in 12 days.',
    timestamp: 'Yesterday · 04:45 PM',
    read: true,
  },
];

const INITIAL_USERS: CampusUser[] = [
  {
    id: 'u-1',
    name: 'Engr. Marco Villanueva',
    role: 'System Administrator',
    department: 'QCU Physical Plant & Facilities',
    active: true,
    lastActive: 'Online now',
  },
  {
    id: 'u-2',
    name: 'Dr. Clarissa Mendoza',
    role: 'Lab Technician',
    department: 'QCU Environmental Quality Lab',
    active: true,
    lastActive: '1 hr ago',
  },
  {
    id: 'u-3',
    name: 'Jayson Bautista',
    role: 'Facility Operator',
    department: 'Campus Grounds & Maintenance',
    active: true,
    lastActive: '3 hrs ago',
  },
];

const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-1',
    timestamp: 'Dec 02 · 07:15 AM',
    actor: 'System Automation',
    action: 'First-Flush Diversion Completed',
    details: 'Diverted initial 150 L roof runoff before routing intake to Sediment Stage 2.',
    category: 'Hardware',
  },
  {
    id: 'log-2',
    timestamp: 'Dec 02 · 06:30 AM',
    actor: 'Engr. Marco Villanueva',
    action: 'Updated Distribution Schedule',
    details: '40% Toilet Flushing · 25% Irrigation · 15% Cleaning · 20% Protected Reserve.',
    category: 'Distribution',
  },
  {
    id: 'log-3',
    timestamp: 'Dec 01 · 05:10 PM',
    actor: 'Safety Interlock',
    action: 'Potable Valve Locked',
    details: 'Automatic interlock engaged awaiting December QCU Lab microbiological clearance.',
    category: 'Quality',
  },
];

export const AquaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Global Theme Configuration (Default: Light, smoothly switchable to Deep Space-Blue/Charcoal Dark Mode)
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('aquaintellect-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage failure
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('aquaintellect-theme', theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
  }, []);

  const [activeScreen, setActiveScreen] = useState<AppScreen>('dashboard');
  const [isAuthenticated, setIsAuthenticated] = useState(true);

  const [dataSourceMode, setDataSourceMode] = useState<DataSourceMode>('simulated');
  const [operatingMode, setOperatingModeState] = useState<OperatingMode>(OperatingMode.AUTOMATIC);
  const [tank, setTank] = useState<TankConfig>(INITIAL_TANK);
  const [sensors, setSensors] = useState<Record<string, SensorReading>>(() =>
    createInitialSensors(INITIAL_TANK)
  );
  const [esp32, setEsp32] = useState<ESP32Health>(() => createInitialESP32Health());
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [quality, setQuality] = useState<WaterQualityState>(INITIAL_QUALITY);
  const [allocation, setAllocation] = useState<DistributionAllocation>(INITIAL_ALLOCATION);
  const [prefilledAllocation, setPrefilledAllocation] = useState<DistributionAllocation | null>(null);

  const [harvesting, setHarvesting] = useState<HarvestingState>({
    rainDetected: true,
    rainfallIntensityMmHr: 14.2,
    collectionActive: true,
    firstFlushStatus: 'Completed',
    firstFlushDivertedLiters: 150,
    firstFlushTargetLiters: 150,
    pumpRunning: true,
    pumpRpm: 2480,
    intakeFlowLpm: 24.5,
    activeStageIndex: 3,
  });

  const [notifications, setNotifications] = useState<AquaNotification[]>(INITIAL_NOTIFICATIONS);
  const [activeToast, setActiveToast] = useState<ToastBanner | null>(null);
  const [alertPreferences, setAlertPreferences] = useState<AlertPreferences>(() => {
    const defaults: AlertPreferences = {
      pushEnabled: true,
      lowWaterPush: true,
      waterQualityAlerts: true,
      rainfallAlerts: true,
      sensorDisconnectAlerts: true,
      pumpFailureAlerts: true,
      filtrationAlerts: true,
      distributionAlerts: true,
      thresholds: {
        lowWaterWarningPct: 25,
        lowWaterCriticalPct: 15,
        sensorOfflineSec: 12,
        minPh: 6.5,
        maxPh: 8.5,
        maxTdsPpm: 500,
        maxTurbidityNtu: 5.0,
        minPumpFlowLpm: 3.0,
        minFilterHealthPct: 75,
        minRainfallMmHr: 2.0,
      },
    };
    try {
      const saved = localStorage.getItem('aquaintellect-alert-prefs');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...defaults,
          ...parsed,
          thresholds: { ...defaults.thresholds, ...(parsed.thresholds ?? {}) },
        };
      }
    } catch {
      // ignore storage errors
    }
    return defaults;
  });

  useEffect(() => {
    try {
      localStorage.setItem('aquaintellect-alert-prefs', JSON.stringify(alertPreferences));
    } catch {
      // ignore storage errors
    }
  }, [alertPreferences]);

  const [users, setUsers] = useState<CampusUser[]>(INITIAL_USERS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);

  const addAuditLog = useCallback(
    (action: string, details: string, category: AuditLogEntry['category']) => {
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setAuditLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          timestamp: `Today · ${now}`,
          actor: 'Engr. Marco Villanueva',
          action,
          details,
          category,
        },
        ...prev,
      ]);
    },
    []
  );

  const pushAlert = useCallback(
    (
      category: AlertCategory,
      severity: AquaNotification['severity'],
      title: string,
      message: string
    ) => {
      const now = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const entry: AquaNotification = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category,
        severity,
        title,
        message,
        timestamp: `Just now (${now})`,
        read: false,
      };
      setNotifications((prev) => [entry, ...prev]);

      if (alertPreferences.pushEnabled) {
        setActiveToast({
          id: entry.id,
          title,
          message,
          severity,
        });
        notificationService.dispatchBrowserPush(title, message, true);
      }
    },
    [alertPreferences.pushEnabled]
  );

  // Subscribe to NotificationManagementService threshold events
  useEffect(() => {
    const unsubscribe = notificationService.subscribe((payload) => {
      pushAlert(payload.category, payload.severity, payload.title, payload.message);
    });
    return unsubscribe;
  }, [pushAlert]);

  // Evaluate live telemetry & thresholds continuously when state updates
  useEffect(() => {
    notificationService.evaluateSnapshot(
      {
        tank,
        sensors,
        esp32,
        harvesting,
        filtrationStages: quality.filtrationStages,
      },
      alertPreferences
    );
  }, [tank, sensors, esp32, harvesting, quality.filtrationStages, alertPreferences]);

  // Auto-dismiss toast after 6 seconds
  useEffect(() => {
    if (!activeToast) return;
    const timer = setTimeout(() => setActiveToast(null), 6000);
    return () => clearTimeout(timer);
  }, [activeToast]);

  // Evaluate potable safety lock dynamically whenever quality sensors or lab status changes
  const computeQualityLock = useCallback(
    (q: WaterQualityState, s: Record<string, SensorReading>): WaterQualityState => {
      const phOk = s.ph ? s.ph.value >= 6.5 && s.ph.value <= 8.5 : true;
      const tdsOk = s.tds ? s.tds.value <= 500 : true;
      const turbOk = s.turbidity ? s.turbidity.value <= 5.0 : true;
      const uvcOk = q.uvcActive && q.uvcIntensityMwCm2 >= 30;
      const labOk = q.labVerificationStatus === 'Verified';

      const pnsdwCompliant = phOk && tdsOk && turbOk && uvcOk && labOk;
      let lockReason: string | null = null;
      if (!labOk) {
        lockReason =
          q.labVerificationStatus === 'Expired'
            ? 'QCU Lab microbiological verification expired. Re-testing required for potable release.'
            : 'Awaiting QCU Accredited Laboratory Microbiological (E. coli / Coliform) Verification.';
      } else if (!uvcOk) {
        lockReason = 'UV-C disinfection lamp inactive or below 30 mW/cm² minimum dose.';
      } else if (!phOk || !tdsOk || !turbOk) {
        lockReason = 'Filtered water telemetry outside PNSDW 2017 physicochemical limits.';
      }

      return {
        ...q,
        filteredPh: s.ph ? s.ph.value : q.filteredPh,
        filteredTds: s.tds ? s.tds.value : q.filteredTds,
        filteredTurbidity: s.turbidity ? s.turbidity.value : q.filteredTurbidity,
        pnsdwCompliant,
        potableDispenseLocked: !pnsdwCompliant,
        lockReason,
      };
    },
    []
  );

  // Periodic telemetry update
  const runTelemetryCycle = useCallback(
    async (showSkeleton = false) => {
      if (showSkeleton) setIsRefreshing(true);
      try {
        const res = await fetchESP32Telemetry({
          mode: dataSourceMode,
          endpointUrl: esp32.endpointUrl,
          currentSensors: sensors,
          tank,
          esp32,
          rainDetected: harvesting.rainDetected,
          pumpRunning: harvesting.pumpRunning,
        });

        setTelemetryError(null);
        setSensors(res.sensors);
        setEsp32(res.esp32);

        setTank((prev) => {
          const protectedVol = Math.round(
            res.tankVolumeLiters * (allocation.protectedReserve / 100)
          );
          const nonPotableVol = Math.max(0, res.tankVolumeLiters - protectedVol);

          return {
            ...prev,
            currentVolumeLiters: res.tankVolumeLiters,
            potableReserveLiters: protectedVol,
            nonPotableReserveLiters: nonPotableVol,
            totalCollectedLiters: harvesting.rainDetected
              ? prev.totalCollectedLiters + Math.max(0, res.tankVolumeLiters - prev.currentVolumeLiters)
              : prev.totalCollectedLiters,
          };
        });

        setHarvesting((prev) => ({
          ...prev,
          rainfallIntensityMmHr: res.rainfallIntensityMmHr,
          intakeFlowLpm: res.intakeFlowLpm,
          collectionActive: res.rainDetected && res.esp32.connected,
          activeStageIndex: res.rainDetected
            ? (prev.activeStageIndex + 1) % 6
            : prev.pumpRunning
            ? 5
            : 4,
        }));

        setQuality((prev) => computeQualityLock(prev, res.sensors));
      } catch (err) {
        setTelemetryError(
          err instanceof Error ? err.message : 'Telemetry polling failed.'
        );
        setEsp32((prev) => ({ ...prev, connected: false, activeSensors: 0 }));
      } finally {
        if (showSkeleton) {
          setTimeout(() => setIsRefreshing(false), 380);
        }
      }
    },
    [
      allocation.protectedReserve,
      computeQualityLock,
      dataSourceMode,
      esp32,
      harvesting.pumpRunning,
      harvesting.rainDetected,
      sensors,
      tank,
    ]
  );

  useEffect(() => {
    const intervalMs = Math.max(2000, esp32.samplingIntervalSec * 1000);
    const id = setInterval(() => {
      void runTelemetryCycle(false);
    }, intervalMs);
    return () => clearInterval(id);
  }, [esp32.samplingIntervalSec, runTelemetryCycle]);

  const refreshTelemetry = useCallback(async () => {
    await runTelemetryCycle(true);
  }, [runTelemetryCycle]);

  const updateEsp32Endpoint = useCallback(
    (url: string) => {
      setEsp32((prev) => ({ ...prev, endpointUrl: url }));
      addAuditLog('Updated ESP32 Endpoint', `Target controller URI set to ${url}`, 'Hardware');
    },
    [addAuditLog]
  );

  const toggleEsp32ConnectionSim = useCallback(() => {
    setEsp32((prev) => {
      const nextConnected = !prev.connected;
      if (!nextConnected && alertPreferences.sensorDisconnectAlerts) {
        pushAlert(
          'Sensor Disconnection',
          'critical',
          'ESP32 Controller Disconnected',
          `Lost heartbeat with ${prev.deviceId}. Sensor telemetry paused until link recovers.`
        );
      } else if (nextConnected) {
        pushAlert(
          'Rainfall Notifications',
          'success',
          'ESP32 Controller Reconnected',
          `Heartbeat restored with ${prev.deviceId}. All 6 sensor channels online.`
        );
      }
      return {
        ...prev,
        connected: nextConnected,
        activeSensors: nextConnected ? 6 : 0,
      };
    });
  }, [alertPreferences.sensorDisconnectAlerts, pushAlert]);

  const updateTankSettings = useCallback(
    (partial: Partial<TankConfig>) => {
      setTank((prev) => {
        const next = { ...prev, ...partial };
        if (next.currentVolumeLiters > next.maxCapacityLiters) {
          next.currentVolumeLiters = next.maxCapacityLiters;
        }
        return next;
      });
      addAuditLog(
        'Modified Tank Parameters',
        'Updated tank capacity or reserve alert thresholds.',
        'Settings'
      );
    },
    [addAuditLog]
  );

  const updateSensorThresholds = useCallback(
    (id: string, minNormal: number, maxNormal: number) => {
      setSensors((prev) => {
        const target = prev[id];
        if (!target) return prev;
        return {
          ...prev,
          [id]: { ...target, minNormal, maxNormal },
        };
      });
      addAuditLog(
        'Calibrated Sensor Thresholds',
        `Updated ${id} acceptable range to ${minNormal}–${maxNormal}.`,
        'Hardware'
      );
    },
    [addAuditLog]
  );

  const toggleLabVerification = useCallback(
    (verified: boolean, verifierName = 'Dr. Clarissa Mendoza (QCU Water Lab)') => {
      const nowLabel = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      setQuality((prev) => {
        const updated: WaterQualityState = {
          ...prev,
          labVerificationStatus: verified ? 'Verified' : 'Pending',
          labVerifiedBy: verified ? verifierName : 'QCU Water Testing Lab (Pending Batch)',
          labVerifiedAt: verified ? `${nowLabel} · Verified` : 'Awaiting Lab Sign-Off',
        };
        return computeQualityLock(updated, sensors);
      });
      addAuditLog(
        verified ? 'Approved Lab Verification' : 'Revoked Lab Verification',
        verified
          ? `PNSDW 2017 compliance signed off by ${verifierName}.`
          : 'Potable dispensing safety lock engaged pending re-test.',
        'Quality'
      );
      pushAlert(
        'Water Quality Alerts',
        verified ? 'success' : 'warning',
        verified ? 'Potable Reserve Unlocked' : 'Potable Safety Lock Engaged',
        verified
          ? 'QCU Lab microbiological verification passed. Potable dispensing enabled.'
          : 'Laboratory verification reset. Potable dispensing blocked for campus safety.'
      );
    },
    [addAuditLog, computeQualityLock, pushAlert, sensors]
  );

  const toggleUvcLamp = useCallback(() => {
    setQuality((prev) => {
      const nextUvc = !prev.uvcActive;
      const updated = {
        ...prev,
        uvcActive: nextUvc,
        uvcIntensityMwCm2: nextUvc ? 42.5 : 0,
      };
      if (!nextUvc) {
        pushAlert(
          'Water Quality Alerts',
          'critical',
          'UV-C Disinfection Offline',
          'UV-C reactor powered down. Potable safety interlock engaged automatically.'
        );
      }
      addAuditLog(
        nextUvc ? 'Enabled UV-C Reactor' : 'Disabled UV-C Reactor',
        `UV-C intensity ${nextUvc ? '42.5 mW/cm²' : '0 mW/cm²'}.`,
        'Quality'
      );
      return computeQualityLock(updated, sensors);
    });
  }, [addAuditLog, computeQualityLock, pushAlert, sensors]);

  const applyAllocation = useCallback(
    async (next: DistributionAllocation) => {
      await sendAllocationCommand(dataSourceMode, esp32.endpointUrl, next);
      setAllocation(next);
      setPrefilledAllocation(null);

      const protectedVol = Math.round(tank.currentVolumeLiters * (next.protectedReserve / 100));
      setTank((prev) => ({
        ...prev,
        potableReserveLiters: protectedVol,
        nonPotableReserveLiters: Math.max(0, prev.currentVolumeLiters - protectedVol),
      }));

      addAuditLog(
        'Executed Smart Water Distribution',
        `Toilet ${next.toiletFlushing}% · Irrigation ${next.gardenIrrigation}% · Cleaning ${next.cleaning}% · Reserve ${next.protectedReserve}%`,
        'Distribution'
      );

      if (alertPreferences.distributionAlerts) {
        pushAlert(
          'Distribution Completed',
          'success',
          'Distribution Allocation Applied',
          `Updated valve zones: ${next.toiletFlushing}% Flushing, ${next.gardenIrrigation}% Irrigation, ${next.cleaning}% Cleaning, ${next.protectedReserve}% Reserve.`
        );
      }
    },
    [
      addAuditLog,
      alertPreferences.distributionAlerts,
      dataSourceMode,
      esp32.endpointUrl,
      pushAlert,
      tank.currentVolumeLiters,
    ]
  );

  const valves: ValveStatus[] = useMemo(() => {
    const vol = tank.currentVolumeLiters;
    const isLow = (vol / tank.maxCapacityLiters) * 100 <= tank.lowWaterThresholdPct;
    return [
      {
        id: 'valve-toilet',
        zone: 'Toilet Flushing',
        open: harvesting.pumpRunning && allocation.toiletFlushing > 0,
        flowLpm: harvesting.pumpRunning
          ? Number(((sensors.flowRate?.value ?? 18) * (allocation.toiletFlushing / 100)).toFixed(1))
          : 0,
        allocatedLiters: Math.round((vol * allocation.toiletFlushing) / 100),
        status: allocation.toiletFlushing > 0 ? 'Active' : 'Standby',
      },
      {
        id: 'valve-garden',
        zone: 'Garden Irrigation',
        open: !isLow && harvesting.pumpRunning && allocation.gardenIrrigation > 0,
        flowLpm:
          !isLow && harvesting.pumpRunning
            ? Number(((sensors.flowRate?.value ?? 18) * (allocation.gardenIrrigation / 100)).toFixed(1))
            : 0,
        allocatedLiters: Math.round((vol * allocation.gardenIrrigation) / 100),
        status: isLow ? 'Locked' : allocation.gardenIrrigation > 0 ? 'Active' : 'Standby',
      },
      {
        id: 'valve-cleaning',
        zone: 'Cleaning & Dishwashing',
        open: harvesting.pumpRunning && allocation.cleaning > 0,
        flowLpm: harvesting.pumpRunning
          ? Number(((sensors.flowRate?.value ?? 18) * (allocation.cleaning / 100)).toFixed(1))
          : 0,
        allocatedLiters: Math.round((vol * allocation.cleaning) / 100),
        status: allocation.cleaning > 0 ? 'Active' : 'Standby',
      },
      {
        id: 'valve-reserve',
        zone: 'Protected Potable Reserve',
        open: !quality.potableDispenseLocked,
        flowLpm: 0,
        allocatedLiters: Math.round((vol * allocation.protectedReserve) / 100),
        status: quality.potableDispenseLocked ? 'Locked' : 'Protected',
      },
    ];
  }, [
    allocation,
    harvesting.pumpRunning,
    quality.potableDispenseLocked,
    sensors.flowRate?.value,
    tank.currentVolumeLiters,
    tank.lowWaterThresholdPct,
    tank.maxCapacityLiters,
  ]);

  const toggleRainSimulation = useCallback(() => {
    setHarvesting((prev) => {
      const nextRain = !prev.rainDetected;
      if (nextRain && alertPreferences.rainfallAlerts) {
        pushAlert(
          'Rainfall Notifications',
          'info',
          'Rain Sensor Triggered',
          'Optical rain gauge detected precipitation. Automated harvesting & first-flush diversion engaged.'
        );
      }
      return {
        ...prev,
        rainDetected: nextRain,
        rainfallIntensityMmHr: nextRain ? 16.4 : 0,
        collectionActive: nextRain,
        intakeFlowLpm: nextRain ? 25.2 : 0,
        firstFlushStatus: nextRain ? 'Completed' : 'Standby',
      };
    });
  }, [alertPreferences.rainfallAlerts, pushAlert]);

  const togglePumpManual = useCallback(() => {
    setHarvesting((prev) => {
      const nextPump = !prev.pumpRunning;
      addAuditLog(
        nextPump ? 'Started Distribution Pump' : 'Stopped Distribution Pump',
        `Operator ${nextPump ? 'engaged' : 'halted'} main booster pump (${operatingMode} mode).`,
        'Hardware'
      );
      return {
        ...prev,
        pumpRunning: nextPump,
        pumpRpm: nextPump ? 2480 : 0,
      };
    });
  }, [addAuditLog, operatingMode]);

  const triggerFirstFlush = useCallback(() => {
    setHarvesting((prev) => ({
      ...prev,
      firstFlushStatus: 'Diverting',
      firstFlushDivertedLiters: 45,
      activeStageIndex: 1,
    }));
    addAuditLog(
      'Manual First-Flush Triggered',
      'Diverting initial 150 L roof sediment flush to storm drain.',
      'Hardware'
    );
    setTimeout(() => {
      setHarvesting((prev) => ({
        ...prev,
        firstFlushStatus: 'Completed',
        firstFlushDivertedLiters: 150,
        activeStageIndex: 3,
      }));
    }, 2400);
  }, [addAuditLog]);

  const setActiveHarvestStage = useCallback((index: number) => {
    setHarvesting((prev) => ({ ...prev, activeStageIndex: index }));
  }, []);

  const setOperatingMode = useCallback(
    (mode: OperatingMode) => {
      setOperatingModeState(mode);
      addAuditLog('Changed Operating Mode', `System switched to ${mode} mode.`, 'Settings');
    },
    [addAuditLog]
  );

  // Predictive Engine calculations driven by current tank volume & 7-day forecast
  const forecast = useMemo<DailyForecastItem[]>(() => {
    let runningVol = tank.currentVolumeLiters;
    return INITIAL_FORECAST.map((item) => {
      runningVol = Math.min(
        tank.maxCapacityLiters,
        Math.max(0, runningVol + item.expectedCollectionLiters - item.predictedDemandLiters)
      );
      return {
        ...item,
        projectedTankLiters: runningVol,
      };
    });
  }, [tank.currentVolumeLiters, tank.maxCapacityLiters]);

  const recommendedAllocation = useMemo<DistributionAllocation>(() => {
    const pct = (tank.currentVolumeLiters / tank.maxCapacityLiters) * 100;
    const minProjected = Math.min(...forecast.map((f) => f.projectedTankLiters));
    const lowProjectedPct = (minProjected / tank.maxCapacityLiters) * 100;

    if (pct <= 30 || lowProjectedPct <= 25) {
      return {
        toiletFlushing: 45,
        gardenIrrigation: 10,
        cleaning: 15,
        protectedReserve: 30,
      };
    }
    return {
      toiletFlushing: 40,
      gardenIrrigation: 20,
      cleaning: 15,
      protectedReserve: 25,
    };
  }, [forecast, tank.currentVolumeLiters, tank.maxCapacityLiters]);

  const insights = useMemo<PredictiveInsight[]>(() => {
    const headroom = tank.maxCapacityLiters - tank.currentVolumeLiters;
    const next24Collection = forecast[0].expectedCollectionLiters + forecast[1].expectedCollectionLiters;
    const minProjected = Math.min(...forecast.map((f) => f.projectedTankLiters));
    const minDay = forecast.find((f) => f.projectedTankLiters === minProjected)?.day ?? 'Mon';

    return [
      {
        id: 'ins-1',
        severity: 'info',
        title: '24–48h Collection Headroom Available',
        detail: `Rainfall is expected within the next 24–48 hours (~${next24Collection.toLocaleString()} L estimated intake). Current storage headroom of ${headroom.toLocaleString()} L can accommodate incoming collection without overflow.`,
      },
      {
        id: 'ins-2',
        severity: minProjected < tank.maxCapacityLiters * 0.3 ? 'warning' : 'info',
        title: 'Mid-Week Dry Period Projection',
        detail: `Available water supply is estimated to decrease to ~${minProjected.toLocaleString()} L by ${minDay} during the upcoming 3-day dry window before Tuesday thunderstorms.`,
      },
      {
        id: 'ins-3',
        severity: 'action',
        title: 'Suggested Reserve Adjustment',
        detail: `Consider raising Protected Potable Reserve from ${allocation.protectedReserve}% to ${recommendedAllocation.protectedReserve}% and moderating Garden Irrigation to ${recommendedAllocation.gardenIrrigation}% to safeguard essential campus operations.`,
        recommendedAction: `Apply ${recommendedAllocation.protectedReserve}% Reserve Plan`,
      },
    ];
  }, [
    allocation.protectedReserve,
    forecast,
    recommendedAllocation.gardenIrrigation,
    recommendedAllocation.protectedReserve,
    tank.currentVolumeLiters,
    tank.maxCapacityLiters,
  ]);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const simulateLowWaterEvent = useCallback(() => {
    const lowLiters = Math.round(tank.maxCapacityLiters * 0.14); // 14% triggers <15% critical push
    notificationService.clearBreach('tank-critical');
    notificationService.clearBreach('tank-warning');
    setTank((prev) => ({
      ...prev,
      currentVolumeLiters: lowLiters,
      potableReserveLiters: Math.round(lowLiters * (allocation.protectedReserve / 100)),
      nonPotableReserveLiters: Math.round(lowLiters * (1 - allocation.protectedReserve / 100)),
    }));
    setSensors((prev) => ({
      ...prev,
      waterLevel: {
        ...prev.waterLevel,
        value: lowLiters,
        secondaryValue: '14% Capacity',
        status: SensorStatus.CRITICAL,
        history: [...prev.waterLevel.history.slice(-11), lowLiters],
      },
    }));
    addAuditLog(
      'Low Water Level Threshold Crossed',
      `Tank volume fell to ${lowLiters} L (14%). Automated conservation active.`,
      'Alert'
    );
  }, [addAuditLog, allocation.protectedReserve, tank.maxCapacityLiters]);

  const restoreTankNormalLevel = useCallback(() => {
    const normalLiters = Math.round(tank.maxCapacityLiters * 0.75);
    notificationService.clearBreach('tank-critical');
    notificationService.clearBreach('tank-warning');
    setTank((prev) => ({
      ...prev,
      currentVolumeLiters: normalLiters,
      potableReserveLiters: Math.round(normalLiters * (allocation.protectedReserve / 100)),
      nonPotableReserveLiters: Math.round(normalLiters * (1 - allocation.protectedReserve / 100)),
    }));
    setSensors((prev) => ({
      ...prev,
      waterLevel: {
        ...prev.waterLevel,
        value: normalLiters,
        secondaryValue: '75% Capacity',
        status: SensorStatus.NORMAL,
        history: [...prev.waterLevel.history.slice(-11), normalLiters],
      },
    }));
    pushAlert(
      'Rainfall Notifications',
      'success',
      'Tank Level Restored to Normal (75%)',
      `Main tank replenished to ${normalLiters.toLocaleString()} L. Normal distribution schedules resumed.`
    );
  }, [allocation.protectedReserve, pushAlert, tank.maxCapacityLiters]);

  const updateAlertPreferences = useCallback((partial: Partial<AlertPreferences>) => {
    setAlertPreferences((prev) => ({ ...prev, ...partial }));
  }, []);

  const updateAlertThresholds = useCallback(
    (partial: Partial<AlertPreferences['thresholds']>) => {
      setAlertPreferences((prev) => ({
        ...prev,
        thresholds: { ...prev.thresholds, ...partial },
      }));
      if (
        partial.lowWaterWarningPct !== undefined ||
        partial.lowWaterCriticalPct !== undefined
      ) {
        setTank((prev) => ({
          ...prev,
          lowWaterThresholdPct: partial.lowWaterWarningPct ?? prev.lowWaterThresholdPct,
          criticalWaterThresholdPct:
            partial.lowWaterCriticalPct ?? prev.criticalWaterThresholdPct,
        }));
      }
      // Reset active breach memory so new threshold takes effect immediately
      notificationService.clearBreach('tank-critical');
      notificationService.clearBreach('tank-warning');
      notificationService.clearBreach('quality-ph');
      notificationService.clearBreach('quality-tds');
      notificationService.clearBreach('quality-turbidity');
      notificationService.clearBreach('pump-low-flow');
    },
    []
  );

  const requestPushPermission = useCallback(() => {
    return notificationService.requestPushPermission();
  }, []);

  const addCampusUser = useCallback(
    (name: string, role: CampusUser['role'], department: string) => {
      setUsers((prev) => [
        ...prev,
        {
          id: `u-${Date.now()}`,
          name,
          role,
          department,
          active: true,
          lastActive: 'Just added',
        },
      ]);
      addAuditLog('Added Campus User', `${name} assigned role ${role} (${department}).`, 'Settings');
    },
    [addAuditLog]
  );

  const toggleCampusUserActive = useCallback(
    (id: string) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, active: !u.active } : u))
      );
      addAuditLog('Updated User Access', `Toggled access status for user ${id}.`, 'Settings');
    },
    [addAuditLog]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value: AquaContextValue = {
    theme,
    toggleTheme,
    setTheme,
    activeScreen,
    setActiveScreen,
    isAuthenticated,
    logout: () => setIsAuthenticated(false),
    loginAsAdmin: () => setIsAuthenticated(true),
    dataSourceMode,
    setDataSourceMode,
    operatingMode,
    setOperatingMode,
    esp32,
    updateEsp32Endpoint,
    toggleEsp32ConnectionSim,
    telemetryError,
    isRefreshing,
    refreshTelemetry,
    tank,
    updateTankSettings,
    sensors,
    updateSensorThresholds,
    quality,
    toggleLabVerification,
    toggleUvcLamp,
    allocation,
    valves,
    applyAllocation,
    prefilledAllocation,
    setPrefilledAllocation,
    harvesting,
    toggleRainSimulation,
    togglePumpManual,
    triggerFirstFlush,
    setActiveHarvestStage,
    forecast,
    insights,
    weeklyAnalytics: INITIAL_WEEKLY_ANALYTICS,
    recommendedAllocation,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    pushAlert,
    simulateLowWaterEvent,
    restoreTankNormalLevel,
    activeToast,
    dismissToast: () => setActiveToast(null),
    alertPreferences,
    updateAlertPreferences,
    updateAlertThresholds,
    requestPushPermission,
    users,
    addCampusUser,
    toggleCampusUserActive,
    auditLogs,
    addAuditLog,
  };

  return <AquaContext.Provider value={value}>{children}</AquaContext.Provider>;
};

export function useAqua() {
  const ctx = useContext(AquaContext);
  if (!ctx) {
    throw new Error('useAqua must be used within AquaProvider');
  }
  return ctx;
}
