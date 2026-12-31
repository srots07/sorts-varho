export interface EvRangeInput {
  distanceKm: number;
  rangeKm?: number;
  startBatteryPct?: number;
}

export interface EvRangeResult {
  stopsNeeded: number;
  arrivalBatteryPct: number;
  advice: string;
}

export function estimateEvRange(input: EvRangeInput): EvRangeResult {
  const distanceKm = Math.max(0, input.distanceKm);
  const rangeKm = Math.max(100, input.rangeKm ?? 320);
  const startPct = Math.min(100, Math.max(10, input.startBatteryPct ?? 90));

  const usableKm = (rangeKm * startPct) / 100;
  const reserveKm = rangeKm * 0.15; // keep 15% buffer

  if (distanceKm <= usableKm - reserveKm) {
    const usedPct = (distanceKm / rangeKm) * 100;
    const arrivalBatteryPct = Math.max(15, Math.round(startPct - usedPct));
    return {
      stopsNeeded: 0,
      arrivalBatteryPct,
      advice: `No charging stop needed. Arrive with ~${arrivalBatteryPct}% battery.`,
    };
  }

  const legKm = Math.max(80, rangeKm * 0.7);
  const stopsNeeded = Math.max(1, Math.ceil((distanceKm - (usableKm - reserveKm)) / legKm));
  const arrivalBatteryPct = 25;

  return {
    stopsNeeded,
    arrivalBatteryPct,
    advice: `Plan ${stopsNeeded} DC fast-charging ${stopsNeeded === 1 ? "stop" : "stops"} (CCS2). Keep a 15% highway buffer.`,
  };
}
