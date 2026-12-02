/**
 * @file iotService.ts
 * @description ESP32 Microcontroller API integration layer & realistic
 * simulation engine for AquaIntellect.
 *
 * Architecture Note for Capstone Defense:
 * - When `dataSource === 'live'` and a valid ESP32 REST/WebSocket endpoint is
 *   reachable (configured via VITE_ESP32_API_URL or Admin Settings), this
 *   service fetches real JSON telemetry from the microcontroller.
 * - When hardware is offline or in Demo Mode (`dataSource === 'simulated'`),
 *   realistic bounded sensor fluctuations are generated locally and explicitly
 *   flagged with `source: 'simulated'` so demo data is never misrepresented as
 *   physical sensor telemetry.
 */

import {
  DataSourceMode,
  DistributionAllocation,
  ESP32Health,
  SensorReading,
  SensorStatus,
  TankConfig,
} from '../types/aqua';

export interface TelemetryResponse {
  source: DataSourceMode;
  timestamp: string;
  tankVolumeLiters: number;
  sensors: Record<string, SensorReading>;
  esp32: ESP32Health;
  rainDetected: boolean;
  rainfallIntensityMmHr: number;
  intakeFlowLpm: number;
}

const DEFAULT_ESP32_URL =
  (import.meta.env.VITE_ESP32_API_URL as string | undefined) ||
  'http://192.168.4.1/api/v1/telemetry';

/**
 * Evaluates a sensor reading against its configured normal operating range.
 */
export function evaluateSensorStatus(
  value: number,
  minNormal: number,
  maxNormal: number,
  criticalMargin = 0.15
): SensorStatus {
  if (value >= minNormal && value <= maxNormal) {
    return SensorStatus.NORMAL;
  }
  const span = Math.max(maxNormal - minNormal, 1);
  const lowCrit = minNormal - span * criticalMargin;
  const highCrit = maxNormal + span * criticalMargin;
  if (value < lowCrit || value > highCrit) {
    return SensorStatus.CRITICAL;
  }
  return SensorStatus.WARNING;
}

/**
 * Generates initial realistic baseline sensor readings for QCU Rainwater System.
 */
export function createInitialSensors(tank: TankConfig): Record<string, SensorReading> {
  const now = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const pct = Math.round((tank.currentVolumeLiters / tank.maxCapacityLiters) * 100);

  return {
    waterLevel: {
      id: 'waterLevel',
      label: 'Water Level',
      value: tank.currentVolumeLiters,
      unit: 'L',
      secondaryValue: `${pct}% Capacity`,
      status:
        pct <= tank.criticalWaterThresholdPct
          ? SensorStatus.CRITICAL
          : pct <= tank.lowWaterThresholdPct
          ? SensorStatus.WARNING
          : SensorStatus.NORMAL,
      minNormal: tank.maxCapacityLiters * (tank.lowWaterThresholdPct / 100),
      maxNormal: tank.maxCapacityLiters,
      history: [4180, 4240, 4310, 4360, 4420, 4465, 4480, tank.currentVolumeLiters],
      lastUpdated: now,
      description: 'Ultrasonic JSN-SR04T tank depth sensor',
    },
    ph: {
      id: 'ph',
      label: 'pH Level',
      value: 7.2,
      unit: 'pH',
      status: SensorStatus.NORMAL,
      minNormal: 6.5,
      maxNormal: 8.5,
      history: [7.1, 7.15, 7.18, 7.22, 7.19, 7.21, 7.18, 7.2],
      lastUpdated: now,
      description: 'Post-filtration analog pH probe (PNSDW 6.5–8.5)',
    },
    tds: {
      id: 'tds',
      label: 'Total Dissolved Solids',
      value: 142,
      unit: 'ppm',
      status: SensorStatus.NORMAL,
      minNormal: 20,
      maxNormal: 300,
      history: [148, 146, 145, 144, 143, 141, 143, 142],
      lastUpdated: now,
      description: 'Gravity TDS conductivity probe (< 500 ppm target)',
    },
    turbidity: {
      id: 'turbidity',
      label: 'Turbidity',
      value: 1.4,
      unit: 'NTU',
      status: SensorStatus.NORMAL,
      minNormal: 0,
      maxNormal: 5.0,
      history: [1.8, 1.7, 1.6, 1.5, 1.5, 1.45, 1.42, 1.4],
      lastUpdated: now,
      description: 'Optical nephelometric turbidity sensor (< 5 NTU)',
    },
    flowRate: {
      id: 'flowRate',
      label: 'Water Flow Rate',
      value: 18.6,
      unit: 'L/min',
      status: SensorStatus.NORMAL,
      minNormal: 5,
      maxNormal: 45,
      history: [17.2, 18.0, 17.8, 18.4, 19.1, 18.9, 18.5, 18.6],
      lastUpdated: now,
      description: 'YF-S201 Hall-effect main distribution flow meter',
    },
    temperature: {
      id: 'temperature',
      label: 'Water Temperature',
      value: 26.8,
      unit: '°C',
      status: SensorStatus.NORMAL,
      minNormal: 18,
      maxNormal: 32,
      history: [26.4, 26.5, 26.6, 26.7, 26.7, 26.8, 26.8, 26.8],
      lastUpdated: now,
      description: 'DS18B20 waterproof digital thermal probe',
    },
  };
}

export function createInitialESP32Health(): ESP32Health {
  return {
    deviceId: 'QCU-ESP32-MAIN-01',
    firmwareVersion: 'v2.4.1-rtos',
    connected: true,
    wifiSignalDbm: -56,
    uptimeSeconds: 418920,
    samplingIntervalSec: 4,
    lastHeartbeat: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    endpointUrl: DEFAULT_ESP32_URL,
    activeSensors: 6,
    totalSensors: 6,
  };
}

/**
 * Fetches telemetry from an ESP32 hardware endpoint when in `live` mode,
 * or computes deterministic-bounded simulated telemetry when in `simulated` mode.
 */
export async function fetchESP32Telemetry(params: {
  mode: DataSourceMode;
  endpointUrl: string;
  currentSensors: Record<string, SensorReading>;
  tank: TankConfig;
  esp32: ESP32Health;
  rainDetected: boolean;
  pumpRunning: boolean;
}): Promise<TelemetryResponse> {
  const { mode, endpointUrl, currentSensors, tank, esp32, rainDetected, pumpRunning } = params;
  const nowStr = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  if (mode === 'live') {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(endpointUrl, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeout);
      if (!response.ok) {
        throw new Error(`ESP32 HTTP ${response.status}`);
      }
      const payload = await response.json();
      return {
        source: 'live',
        timestamp: nowStr,
        tankVolumeLiters: payload.tankVolumeLiters ?? tank.currentVolumeLiters,
        sensors: payload.sensors ?? currentSensors,
        esp32: {
          ...esp32,
          connected: true,
          lastHeartbeat: nowStr,
        },
        rainDetected: Boolean(payload.rainDetected),
        rainfallIntensityMmHr: Number(payload.rainfallIntensityMmHr ?? 0),
        intakeFlowLpm: Number(payload.intakeFlowLpm ?? 0),
      };
    } catch {
      clearTimeout(timeout);
      throw new Error(
        `Unable to reach ESP32 controller at ${endpointUrl}. Verify local Wi-Fi bridge or switch to Simulated Demo Mode.`
      );
    }
  }

  // Simulated Hardware Mode: subtle realistic sensor jitter
  const jitter = (val: number, step: number, min: number, max: number, decimals = 1) => {
    const delta = (Math.random() - 0.5) * 2 * step;
    const next = Math.min(max, Math.max(min, val + delta));
    return Number(next.toFixed(decimals));
  };

  const netTankDelta = rainDetected ? 12 : pumpRunning ? -3 : 0;
  const nextVolume = Math.round(
    Math.min(tank.maxCapacityLiters, Math.max(0, tank.currentVolumeLiters + netTankDelta))
  );
  const nextPct = Math.round((nextVolume / tank.maxCapacityLiters) * 100);

  const nextPh = jitter(currentSensors.ph.value, 0.04, 6.4, 8.6, 2);
  const nextTds = jitter(currentSensors.tds.value, 3, 95, 320, 0);
  const nextTurbidity = jitter(currentSensors.turbidity.value, 0.08, 0.6, 5.4, 2);
  const nextFlow = pumpRunning
    ? jitter(currentSensors.flowRate.value, 0.6, 12.0, 26.0, 1)
    : 0.0;
  const nextTemp = jitter(currentSensors.temperature.value, 0.1, 24.5, 30.5, 1);

  const appendHistory = (arr: number[], v: number) => [...arr.slice(-11), v];

  const updatedSensors: Record<string, SensorReading> = {
    waterLevel: {
      ...currentSensors.waterLevel,
      value: nextVolume,
      secondaryValue: `${nextPct}% Capacity`,
      status: !esp32.connected
        ? SensorStatus.OFFLINE
        : nextPct <= tank.criticalWaterThresholdPct
        ? SensorStatus.CRITICAL
        : nextPct <= tank.lowWaterThresholdPct
        ? SensorStatus.WARNING
        : SensorStatus.NORMAL,
      history: appendHistory(currentSensors.waterLevel.history, nextVolume),
      lastUpdated: nowStr,
    },
    ph: {
      ...currentSensors.ph,
      value: nextPh,
      status: !esp32.connected
        ? SensorStatus.OFFLINE
        : evaluateSensorStatus(nextPh, 6.5, 8.5, 0.2),
      history: appendHistory(currentSensors.ph.history, nextPh),
      lastUpdated: nowStr,
    },
    tds: {
      ...currentSensors.tds,
      value: nextTds,
      status: !esp32.connected
        ? SensorStatus.OFFLINE
        : evaluateSensorStatus(nextTds, 20, 300, 0.35),
      history: appendHistory(currentSensors.tds.history, nextTds),
      lastUpdated: nowStr,
    },
    turbidity: {
      ...currentSensors.turbidity,
      value: nextTurbidity,
      status: !esp32.connected
        ? SensorStatus.OFFLINE
        : evaluateSensorStatus(nextTurbidity, 0, 5.0, 0.25),
      history: appendHistory(currentSensors.turbidity.history, nextTurbidity),
      lastUpdated: nowStr,
    },
    flowRate: {
      ...currentSensors.flowRate,
      value: nextFlow,
      status: !esp32.connected
        ? SensorStatus.OFFLINE
        : pumpRunning
        ? evaluateSensorStatus(nextFlow, 5, 45, 0.2)
        : SensorStatus.NORMAL,
      history: appendHistory(currentSensors.flowRate.history, nextFlow),
      lastUpdated: nowStr,
    },
    temperature: {
      ...currentSensors.temperature,
      value: nextTemp,
      status: !esp32.connected
        ? SensorStatus.OFFLINE
        : evaluateSensorStatus(nextTemp, 18, 32, 0.2),
      history: appendHistory(currentSensors.temperature.history, nextTemp),
      lastUpdated: nowStr,
    },
  };

  return {
    source: 'simulated',
    timestamp: nowStr,
    tankVolumeLiters: nextVolume,
    sensors: updatedSensors,
    esp32: {
      ...esp32,
      uptimeSeconds: esp32.connected
        ? esp32.uptimeSeconds + esp32.samplingIntervalSec
        : esp32.uptimeSeconds,
      wifiSignalDbm: esp32.connected
        ? Math.round(jitter(esp32.wifiSignalDbm, 2, -72, -45, 0))
        : 0,
      activeSensors: esp32.connected ? 6 : 0,
      lastHeartbeat: esp32.connected ? nowStr : esp32.lastHeartbeat,
    },
    rainDetected,
    rainfallIntensityMmHr: rainDetected ? jitter(14.2, 1.4, 4.0, 36.0, 1) : 0,
    intakeFlowLpm: rainDetected ? jitter(24.5, 1.5, 8.0, 40.0, 1) : 0,
  };
}

/**
 * Dispatches solenoid valve allocation percentages to the ESP32 controller
 * (or simulates acknowledgment in Demo Mode).
 */
export async function sendAllocationCommand(
  mode: DataSourceMode,
  endpointUrl: string,
  allocation: DistributionAllocation
): Promise<{ ok: boolean; message: string }> {
  if (mode === 'live') {
    const base = endpointUrl.replace(/\/telemetry$/, '');
    const res = await fetch(`${base}/distribution`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(allocation),
    });
    if (!res.ok) {
      throw new Error('Failed to apply valve allocation on ESP32 hardware.');
    }
    return { ok: true, message: 'Solenoid valve duty cycles updated on ESP32.' };
  }

  await new Promise((r) => setTimeout(r, 320));
  return {
    ok: true,
    message: 'Valve allocation schedule committed in Simulated Hardware Mode.',
  };
}
