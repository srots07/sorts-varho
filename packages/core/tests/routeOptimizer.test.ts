import { describe, expect, it } from "vitest";
import { optimizeStopOrder } from "../src/engine/routeOptimizer";

describe("optimizeStopOrder", () => {
  it("reorders zig-zag stops into a shorter path", () => {
    const stops = [
      { lat: 17.385, lng: 78.4867 }, // Hyderabad
      { lat: 17.9, lng: 79.5 },     // Far
      { lat: 17.45, lng: 78.55 },   // Near
      { lat: 17.95, lng: 79.55 },   // Farther
    ];
    const res = optimizeStopOrder(stops);
    expect(res.order[0]).toBe(0);
    expect(res.order[1]).toBe(2);
    expect(res.savedKm).toBeGreaterThan(0);
  });

  it("returns original order for <= 2 stops", () => {
    expect(optimizeStopOrder([{ lat: 17.38, lng: 78.48 }])).toEqual({ order: [0], savedKm: 0 });
  });
});
