import { describe, expect, it } from "vitest";
import { calculateRouteScore } from "../src/engine/routeScore";

describe("calculateRouteScore", () => {
  it("returns 100 Good to Go when conditions are clear or data is missing", () => {
    expect(calculateRouteScore({})).toEqual({
      score: 100,
      label: "Good to Go",
      factors: [],
    });
  });

  it("reduces score for IMD warnings, SACHET alerts, heavy rain, and poor AQI", () => {
    const res = calculateRouteScore({
      weather: [{ date: "2026-07-10", max: 24, min: 18, rain: 45 }],
      warnings: { district: "Shimla", days: [{ date: "2026-07-10", colour: "red", text: "Heavy rain" }] },
      alerts: [{ where: "route", colour: "orange", type: "Landslide", text: "Watch", area: "NH5", by: "NDMA", from: "", to: "" }],
      air: { aqi: 250, label: "Poor", station: "Test", pm25: 120, km: 5 },
    });

    expect(res.score).toBe(5);
    expect(res.label).toBe("Consider Waiting");
    expect(res.factors.length).toBeGreaterThanOrEqual(3);
  });
});
