import { describe, expect, it } from "vitest";
import { assessDepartureWindow } from "../src/engine/departureWindow";

describe("assessDepartureWindow", () => {
  it("flags red/orange IMD warning on startDate and suggests next clear day", () => {
    const res = assessDepartureWindow({
      startDate: "2026-07-10",
      weather: [
        { date: "2026-07-10", minC: 18, maxC: 24, rainMm: 45, text: "Heavy rain" },
        { date: "2026-07-11", minC: 19, maxC: 26, rainMm: 30, text: "Rain" },
        { date: "2026-07-12", minC: 20, maxC: 28, rainMm: 2, text: "Partly cloudy" },
      ],
      warnings: {
        district: "Shimla",
        days: [
          { date: "2026-07-10", colour: "orange", text: "Heavy rain" },
          { date: "2026-07-11", colour: "red", text: "Very heavy rain" },
        ],
      },
      alerts: [],
    });

    expect(res.status).toBe("caution");
    expect(res.severity).toBe("orange");
    expect(res.suggestedDate).toBe("2026-07-12");
  });

  it("leaves suggestedDate undefined when no clear day exists in forecast", () => {
    const res = assessDepartureWindow({
      startDate: "2026-07-10",
      weather: [{ date: "2026-07-10", minC: 18, maxC: 24, rainMm: 45, text: "Heavy rain" }],
      warnings: {
        district: "Shimla",
        days: [{ date: "2026-07-10", colour: "red", text: "Extremely heavy rain" }],
      },
      alerts: null,
    });

    expect(res.status).toBe("caution");
    expect(res.severity).toBe("red");
    expect(res.suggestedDate).toBeUndefined();
  });

  it("degrades gracefully when warnings and alerts are missing", () => {
    const res = assessDepartureWindow({
      startDate: "2026-07-10",
      weather: [],
      warnings: null,
      alerts: null,
    });

    expect(res).toEqual({ status: "clear" });
  });
});
