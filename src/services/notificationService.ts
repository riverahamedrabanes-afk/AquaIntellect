/**
 * @file notificationService.ts
 * @description Notification Management Service for AquaIntellect.
 * Implements a threshold-based event listener that monitors real-time tank,
 * sensor, water quality, pump, filtration, and rainfall telemetry against
 * user-configurable alert categories and custom threshold values, dispatching
 * local push notifications (Web Notification API + in-app toast & alert feed).
 */

import {
  AlertCategory,
  AlertPreferences,
  AquaNotification,
  ESP32Health,
  FiltrationStage,
  HarvestingState,
  SensorReading,
  TankConfig,
} from '../types/aqua';

export interface TelemetrySnapshot {
  tank: TankConfig;
  sensors: Record<string, SensorReading>;
  esp32: ESP32Health;
  harvesting: HarvestingState;
  filtrationStages: FiltrationStage[];
  uvcActive: boolean;
  uvcIntensityMwCm2: number;
}

export interface DispatchedAlertPayload {
  category: AlertCategory;
  severity: AquaNotification['severity'];
  title: string;
  message: string;
  ruleKey: string;
}

type AlertListener = (alert: DispatchedAlertPayload) => void;

/**
 * Stateful threshold listener that prevents duplicate spam via per-rule
 * cooldown & active-breach tracking, while firing immediately when a
 * threshold is newly breached or escalated (e.g., warning -> critical 15%).
 */
class NotificationManagementService {
  private listeners = new Set<AlertListener>();
  private activeBreaches = new Map<string, number>(); // ruleKey -> lastTriggeredTimestampMs
  private readonly defaultCooldownMs = 45_000;

  /**
   * Registers a subscriber to receive threshold-triggered alert events.
   */
  public subscribe(listener: AlertListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Requests browser local push notification permission when supported.
   */
  public async requestPushPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    if (window.Notification.permission === 'granted') {
      return 'granted';
    }
    try {
      return await window.Notification.requestPermission();
    } catch {
      return window.Notification.permission;
    }
  }

  /**
   * Dispatches a native browser local push notification if permitted and enabled.
   */
  public dispatchBrowserPush(title: string, body: string, enabled: boolean): void {
    if (!enabled || typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }
    if (window.Notification.permission === 'granted') {
      try {
        new window.Notification(`AquaIntellect · ${title}`, {
          body,
          tag: title,
        });
      } catch {
        // Ignore sandboxed iframe Notification errors
      }
    }
  }

  /**
   * Resets breach memory for a specific rule key (e.g., when tank recovers).
   */
  public clearBreach(ruleKey: string): void {
    this.activeBreaches.delete(ruleKey);
  }

  public resetAllBreaches(): void {
    this.activeBreaches.clear();
  }

  /**
   * Evaluates a live telemetry snapshot against all enabled alert categories
   * and custom threshold settings, emitting alerts to registered listeners.
   */
  public evaluateSnapshot(
    snapshot: TelemetrySnapshot,
    preferences: AlertPreferences
  ): DispatchedAlertPayload[] {
    const emitted: DispatchedAlertPayload[] = [];
    const now = Date.now();
    const configuredCooldownMs = Math.max(5, preferences.cooldownSec || 45) * 1000;

    const triggerIfReady = (
      payload: DispatchedAlertPayload,
      cooldownMs = configuredCooldownMs
    ) => {
      const lastFired = this.activeBreaches.get(payload.ruleKey);
      if (lastFired !== undefined && now - lastFired < cooldownMs) {
        return;
      }
      this.activeBreaches.set(payload.ruleKey, now);
      emitted.push(payload);
      this.listeners.forEach((cb) => cb(payload));
    };

    const { tank, sensors, esp32, harvesting, filtrationStages, uvcActive, uvcIntensityMwCm2 } =
      snapshot;
    const t = preferences.thresholds;
    const tankPct = Math.round((tank.currentVolumeLiters / Math.max(1, tank.maxCapacityLiters)) * 100);

    // 1. Low Water Level Listener (Critical <= 15% default, Warning <= 25% default)
    if (preferences.lowWaterPush) {
      if (tankPct <= t.lowWaterCriticalPct) {
        triggerIfReady({
          ruleKey: 'tank-critical',
          category: 'Low Water Level',
          severity: 'critical',
          title: `Critical Low Water Level (${tankPct}%)`,
          message: `Main storage dropped to ${tank.currentVolumeLiters.toLocaleString()} L (below ${t.lowWaterCriticalPct}% critical limit). Non-essential distribution paused.`,
        });
      } else {
        this.clearBreach('tank-critical');
        if (tankPct <= t.lowWaterWarningPct) {
          triggerIfReady({
            ruleKey: 'tank-warning',
            category: 'Low Water Level',
            severity: 'warning',
            title: `Low Water Reserve Warning (${tankPct}%)`,
            message: `Storage tank reached ${tank.currentVolumeLiters.toLocaleString()} L (threshold: ${t.lowWaterWarningPct}%). Consider conserving irrigation.`,
          });
        } else {
          this.clearBreach('tank-warning');
        }
      }
    }

    // 2. Sensor / Controller Disconnection Listener
    if (preferences.sensorDisconnectAlerts) {
      const offlineCount = Object.values(sensors).filter(
        (s) => s.status === 'Offline'
      ).length;
      if (!esp32.connected || offlineCount > 0) {
        triggerIfReady({
          ruleKey: 'sensor-disconnect',
          category: 'Sensor Disconnection',
          severity: 'critical',
          title: !esp32.connected
            ? 'ESP32 Controller Disconnected'
            : `${offlineCount} Sensor Channel Offline`,
          message: !esp32.connected
            ? `Heartbeat timeout exceeded ${t.sensorOfflineSec}s on ${esp32.deviceId}. Telemetry paused until link recovers.`
            : `${offlineCount} sensor channel(s) stopped reporting within ${t.sensorOfflineSec}s window.`,
        });
      } else {
        this.clearBreach('sensor-disconnect');
      }
    }

    // 3. Water Quality Threshold Listener (pH, TDS, Turbidity)
    if (preferences.waterQualityAlerts && esp32.connected) {
      const ph = sensors.ph?.value;
      const tds = sensors.tds?.value;
      const turb = sensors.turbidity?.value;

      if (ph !== undefined && (ph < t.minPh || ph > t.maxPh)) {
        triggerIfReady({
          ruleKey: 'quality-ph',
          category: 'Water Quality Alerts',
          severity: 'warning',
          title: `pH Out of Range (${ph} pH)`,
          message: `Filtered pH reading (${ph}) breached configured ${t.minPh}–${t.maxPh} pH band.`,
        });
      } else {
        this.clearBreach('quality-ph');
      }

      if (tds !== undefined && tds > t.maxTdsPpm) {
        triggerIfReady({
          ruleKey: 'quality-tds',
          category: 'Water Quality Alerts',
          severity: 'warning',
          title: `Elevated TDS (${tds} ppm)`,
          message: `Total Dissolved Solids reached ${tds} ppm (threshold: ${t.maxTdsPpm} ppm).`,
        });
      } else {
        this.clearBreach('quality-tds');
      }

      if (turb !== undefined && turb > t.maxTurbidityNtu) {
        triggerIfReady({
          ruleKey: 'quality-turbidity',
          category: 'Water Quality Alerts',
          severity: 'critical',
          title: `High Turbidity Alert (${turb} NTU)`,
          message: `Water turbidity (${turb} NTU) exceeded ${t.maxTurbidityNtu} NTU limit. Potable valve locked.`,
        });
      } else {
        this.clearBreach('quality-turbidity');
      }

      if (!uvcActive || uvcIntensityMwCm2 < t.minUvcIntensityMwCm2) {
        triggerIfReady({
          ruleKey: 'quality-uvc',
          category: 'Water Quality Alerts',
          severity: 'critical',
          title: !uvcActive
            ? 'UV-C Disinfection Offline'
            : `UV-C Dose Drop (${uvcIntensityMwCm2} mW/cm²)`,
          message: !uvcActive
            ? 'UV-C reactor is inactive. Potable water dispensing is blocked for safety.'
            : `UV-C intensity (${uvcIntensityMwCm2} mW/cm²) dropped below ${t.minUvcIntensityMwCm2} mW/cm² minimum.`,
        });
      } else {
        this.clearBreach('quality-uvc');
      }
    }

    // 4. Pump Failure / Low Flow Listener
    if (preferences.pumpFailureAlerts && esp32.connected) {
      const flow = sensors.flowRate?.value ?? 0;
      if (harvesting.pumpRunning && flow < t.minPumpFlowLpm) {
        triggerIfReady({
          ruleKey: 'pump-low-flow',
          category: 'Pump Failure',
          severity: 'critical',
          title: `Pump Low-Flow Anomaly (${flow} L/min)`,
          message: `Booster pump is active but line flow (${flow} L/min) is below ${t.minPumpFlowLpm} L/min minimum.`,
        });
      } else {
        this.clearBreach('pump-low-flow');
      }
    }

    // 5. Filtration System Health Listener
    if (preferences.filtrationAlerts) {
      const degradedStage = filtrationStages.find(
        (stage) => stage.filterHealthPct < t.minFilterHealthPct
      );
      if (degradedStage) {
        triggerIfReady({
          ruleKey: `filter-health-${degradedStage.id}`,
          category: 'Filtration System Alerts',
          severity: 'warning',
          title: `Filter Maintenance Needed (Stage 0${degradedStage.stageNumber})`,
          message: `${degradedStage.name} health dropped to ${degradedStage.filterHealthPct}% (threshold: ${t.minFilterHealthPct}%).`,
        });
      }
    }

    // 6. Rainfall Intensity Listener
    if (preferences.rainfallAlerts) {
      if (harvesting.rainDetected && harvesting.rainfallIntensityMmHr >= t.minRainfallMmHr) {
        triggerIfReady(
          {
            ruleKey: 'rainfall-detected',
            category: 'Rainfall Notifications',
            severity: 'info',
            title: `Rainfall Detected (${harvesting.rainfallIntensityMmHr} mm/hr)`,
            message: `Catchment rainfall exceeded ${t.minRainfallMmHr} mm/hr. Automated harvesting pipeline active.`,
          },
          180_000 // 3 min cooldown for steady rain
        );
      } else {
        this.clearBreach('rainfall-detected');
      }
    }

    return emitted;
  }
}

export const notificationService = new NotificationManagementService();
