import { describe, expect, it } from "vitest";
import { BUDGETS, CIRCUITS, explore, GROUPS, GUIDES, guideFor, SEASONS, STATE_CARDS } from "@vahro/core/data/explore";
import { DESTINATIONS } from "@vahro/core/data/destinations";
import { onMap, MAP_SIZE, STATE_PATHS } from "@vahro/core/data/indiaMap";
import { photoFile } from "@vahro/core/data/photoCredits";
import { STATES } from "@vahro/core/data/states";

const now = { month: 12 };
const names = (f: Parameters<typeof explore>[0]) => explore(f, now).map((g) => g.name);

describe("explore India", () => {
  it("describes every destination once, with a photo", () => {
    expect(GUIDES.map((g) => g.name).sort()).toEqual(DESTINATIONS.map((d) => d.name).sort());
    for (const g of GUIDES) expect(photoFile(g.name), g.name).toBeTruthy();
  });
  it("has a card, a place and a map outline for all 36 states and union territories", () => {
    expect(STATE_CARDS).toHaveLength(36);
    for (const s of STATE_CARDS) expect(s.places.length, s.name).toBeGreaterThan(0);
    expect(Object.keys(STATE_PATHS).sort()).toEqual(STATES.map((s) => s.name).sort());
  });
  it("puts every destination inside the map picture", () => {
    for (const g of GUIDES) {
      const [x, y] = onMap(g.lat, g.lng);
      expect(x > 0 && x < MAP_SIZE.width && y > 0 && y < MAP_SIZE.height, g.name).toBe(true);
    }
  });
  it("finds something for every theme, season, budget and circuit", () => {
    for (const theme of Object.keys(GROUPS)) expect(names({ theme }).length, theme).toBeGreaterThan(0);
    for (const s of SEASONS) expect(names({ season: s.id }).length, s.id).toBeGreaterThan(2);
    for (const budget of Object.keys(BUDGETS)) expect(names({ budget }).length, budget).toBeGreaterThan(2);
    for (const c of CIRCUITS) expect(names({ circuit: c.id }).sort()).toEqual([...c.stops].sort());
  });
  it("combines filters, searches and sorts", () => {
    expect(names({ state: "Kerala" })).toEqual(["Munnar", "Wayanad"]);
    expect(names({ q: "kerala", theme: "adventure" })).toEqual(["Wayanad"]);
    expect(names({ q: "udhagamandalam" })).toEqual(["Ooty"]);
    expect(names({ q: "scuba diving" })).toContain("Goa");
    expect(names({ month: "1" })).not.toContain("Leh");
    const cost = names({ sort: "cost" }).map((n) => guideFor(n)!.cost);
    expect(cost).toEqual([...cost].sort((a, b) => a - b));
    expect(names({ theme: "nonsense" })).toHaveLength(48);
  });
});
