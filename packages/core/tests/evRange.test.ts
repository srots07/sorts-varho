import { describe, expect, it } from "vitest";
import { estimateEvRange } from "../src/engine/evRange";

describe("estimateEvRange", () => {
  it("returns 0 stops for short trips within range", () => {
    const res = estimateEvRange({ distanceKm: 120, rangeKm: 320, startBatteryPct: 90 });
    expect(res.stopsNeeded).toBe(0);
    expect(res.arrivalBatteryPct).toBeGreaterThanOrEqual(50);
  });

  it("calculates charging stops for long highway drives", () => {
    const res = estimateEvRange({ distanceKm: 650, rangeKm: 320, startBatteryPct: 90 });
    expect(res.stopsNeeded).toBeGreaterThanOrEqual(2);
    expect(res.advice).toContain("CCS2");
  });
});
