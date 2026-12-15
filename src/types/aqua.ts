/**
 * @file aqua.ts
 * @description Core TypeScript domain models, enums, and configuration types
 * for AquaIntellect — IoT-Based Rainwater Harvesting, Filtration, Monitoring,
 * and Smart Water Distribution System for Quezon City University.
 */

export type ThemeMode = 'light' | 'dark';

export type NavTab =
  | 'dashboard'
  | 'monitoring'
  | 'distribution'
  | 'forecast'
  | 'settings';

export type AppScreen =
  | NavTab
  | 'quality'
  | 'harvesting'
  | 'notifications'
  | 'notificationSettings'
  | 'reports';

export enum SensorStatus {
  NORMAL = 'Normal',
  WARNING = 'Warning',
  CRITICAL = 'Critical',
  OFFLINE = 'Offline',
}

export enum OperatingMode {
  AUTOMATIC = 'Automatic',
  MANUAL = 'Manual',
  MAINTENANCE = 'Maintenance',
}

export type DataSourceMode = 'simulated' | 'live';

export interface SensorReading {
  id: string;
  label: string;
  value: number;
  unit: string;
  secondaryValue?: string;
  status: SensorStatus;
  minNormal: number;
  maxNormal: number;
  history: number[];
  lastUpdated: string;
  description: string;
}

export interface ESP32Health {
  deviceId: string;
  firmwareVersion: string;
  connected: boolean;
  wifiSignalDbm: number;
  uptimeSeconds: number;
  samplingIntervalSec: number;
  lastHeartbeat: string;
  endpointUrl: string;
  activeSensors: number;
  totalSensors: number;
}

export interface FiltrationStage {
  id: string;
  name: string;
  stageNumber: number;
  status: 'Active' | 'Backwashing' | 'Attention';
  efficiencyPct: number;
  flowRateLpm: number;
  filterHealthPct: number;
  litersProcessed: number;
  backwashIntervalLiters: number;
  lastBackwashAt: string;
  notes: string;
}

export interface WaterQualityState {
  rawPh: number;
  rawTds: number;
  rawTurbidity: number;
  filteredPh: number;
  filteredTds: number;
  filteredTurbidity: number;
  uvcActive: boolean;
  uvcIntensityMwCm2: number;
  uvcLampHoursRemaining: number;
  filtrationStages: FiltrationStage[];
  labVerificationStatus: 'Verified' | 'Pending' | 'Expired';
  labVerifiedAt: string;
  labVerifiedBy: string;
  pnsdwCompliant: boolean;
  potableDispenseLocked: boolean;
  lockReason: string | null;
}

export interface DistributionAllocation {
  toiletFlushing: number;
  gardenIrrigation: number;
  cleaning: number;
  protectedReserve: number;
}

export interface ValveStatus {
  id: string;
  zone: string;
  open: boolean;
  flowLpm: number;
  allocatedLiters: number;
  status: 'Active' | 'Standby' | 'Protected' | 'Locked';
}

export interface HarvestingState {
  rainDetected: boolean;
  rainfallIntensityMmHr: number;
  collectionActive: boolean;
  firstFlushStatus: 'Standby' | 'Diverting' | 'Completed';
  firstFlushDivertedLiters: number;
  firstFlushTargetLiters: number;
  pumpRunning: boolean;
  pumpRpm: number;
  intakeFlowLpm: number;
  activeStageIndex: number; // 0..5 across workflow
}

export type WeatherCondition =
  | 'Rainy'
  | 'Showers'
  | 'Thunderstorm'
  | 'Cloudy'
  | 'Partly Cloudy'
  | 'Sunny';

export interface DailyForecastItem {
  day: string;
  dateLabel: string;
  isoDate: string;
  condition: WeatherCondition;
  conditionDetail: string;
  weatherCode: number;
  rainfallMm: number;
  rainProbabilityPct: number;
  expectedCollectionLiters: number;
  predictedDemandLiters: number;
  projectedTankLiters: number;
  tempC: number;
  tempMinC: number;
  tempMaxC: number;
}

export interface HourlyForecastItem {
  isoTime: string;
  timeLabel: string;
  temperatureC: number;
  rainProbabilityPct: number;
  precipitationMm: number;
  weatherCode: number;
  condition: WeatherCondition;
  estimatedCollectionLiters: number;
}

export interface CurrentWeatherInfo {
  temperatureC: number;
  apparentTempC: number;
  humidityPct: number;
  windSpeedKmh: number;
  precipitationMm: number;
  rainProbabilityNowPct: number;
  weatherCode: number;
  condition: WeatherCondition;
  conditionDetail: string;
  isDay: boolean;
  observationTimeIso: string;
}

export type WeatherFetchStatus =
  | 'loading'
  | 'live'
  | 'outdated'
  | 'error'
  | 'unavailable';

export interface WeatherForecastState {
  status: WeatherFetchStatus;
  isFetching: boolean;
  lastSuccessfulSyncIso: string | null;
  lastAttemptIso: string | null;
  errorMessage: string | null;
  isOutdated: boolean;
  locationName: string;
  coordinatesLabel: string;
  current: CurrentWeatherInfo | null;
  hourly: HourlyForecastItem[];
  daily: DailyForecastItem[];
}

export interface ValveSchedule {
  id: string;
  name: string;
  zone: keyof DistributionAllocation;
  startTime: string;
  durationMinutes: number;
  targetPct: number;
  daysLabel: string;
  enabled: boolean;
  lastTriggered?: string;
}

export interface SensorCalibration {
  sensorId: string;
  offset: number;
  standardUsed: string;
  lastCalibratedAt: string;
}

export interface LabRecord {
  id: string;
  date: string;
  batchCode: string;
  ph: number;
  tds: number;
  turbidity: number;
  status: 'Verified' | 'Pending' | 'Expired';
  verifier: string;
}

export interface PredictiveInsight {
  id: string;
  severity: 'info' | 'warning' | 'action';
  title: string;
  detail: string;
  recommendedAction?: string;
}

export interface AiWaterInsightItem {
  id: string;
  title: string;
  detail: string;
  severity: 'info' | 'warning' | 'action';
  impactLabel: string;
  timeframe: string;
}

export interface AiWaterAllocationAnalysis {
  generatedAtIso: string;
  model: string;
  strategyLabel: string;
  executiveSummary: string;
  insights: AiWaterInsightItem[];
  recommendedAllocation: DistributionAllocation;
  reserveRationale: string;
}

export type AlertCategory =
  | 'Critical Alerts'
  | 'Water Quality Alerts'
  | 'Low Water Level'
  | 'Sensor Disconnection'
  | 'Pump Failure'
  | 'Filtration System Alerts'
  | 'Rainfall Notifications'
  | 'Distribution Completed';

export interface AquaNotification {
  id: string;
  category: AlertCategory;
  severity: 'critical' | 'warning' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface WeeklyConsumptionPoint {
  day: string;
  consumedLiters: number;
  harvestedLiters: number;
  potableLiters: number;
  nonPotableLiters: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  category: 'Distribution' | 'Quality' | 'Hardware' | 'Settings' | 'Alert';
}

export interface CampusUser {
  id: string;
  name: string;
  role: 'System Administrator' | 'Lab Technician' | 'Facility Operator';
  department: string;
  active: boolean;
  lastActive: string;
}

export interface TankConfig {
  maxCapacityLiters: number;
  currentVolumeLiters: number;
  lowWaterThresholdPct: number;
  criticalWaterThresholdPct: number;
  minProtectedReservePct: number;
  totalCollectedLiters: number;
  potableReserveLiters: number;
  nonPotableReserveLiters: number;
  dailyConsumptionLiters: number;
}

export type TimeframeView = 'live' | 'daily' | 'weekly' | 'monthly';

export type ChartStyleType = 'line' | 'bar';

export type AnalyticsMetricGroup = 'consumption' | 'quality';

export interface AlertCategoryConfig {
  enabled: boolean;
}

export interface AlertPreferences {
  pushEnabled: boolean;
  cooldownSec: number;
  lowWaterPush: boolean;
  waterQualityAlerts: boolean;
  rainfallAlerts: boolean;
  sensorDisconnectAlerts: boolean;
  pumpFailureAlerts: boolean;
  filtrationAlerts: boolean;
  distributionAlerts: boolean;
  thresholds: {
    lowWaterWarningPct: number;
    lowWaterCriticalPct: number;
    sensorOfflineSec: number;
    minPh: number;
    maxPh: number;
    maxTdsPpm: number;
    maxTurbidityNtu: number;
    minUvcIntensityMwCm2: number;
    minPumpFlowLpm: number;
    minFilterHealthPct: number;
    minRainfallMmHr: number;
  };
}
