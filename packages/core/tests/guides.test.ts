import { describe, expect, it } from "vitest";
import { guideBySlug, guideFor, GUIDES, guidesNear, monthsText, slugOf } from "@vahro/core/data/explore";

describe("destination guides", () => {
  it("gives every place a clean address of its own", () => {
    expect(new Set(GUIDES.map((g) => slugOf(g.name))).size).toBe(GUIDES.length);
    for (const g of GUIDES) {
      expect(slugOf(g.name)).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(slugOf(g.name)).not.toBe("trending"); // taken by the list page
      expect(guideBySlug(slugOf(g.name))).toBe(g);
    }
    expect(guideBySlug("nowhere")).toBeUndefined();
  });
  it("says months in words, also over the new year", () => {
    expect(monthsText(guideFor("Leh")!, "G")).toBe("May to September");
    expect(monthsText(guideFor("Ooty")!, "G")).toBe("October to May");
    expect(monthsText(guideFor("Ooty")!, "A")).toBe("");
    for (const g of GUIDES) expect(monthsText(g, "G"), g.name).toBeTruthy();
  });
  it("names the nearest other places first", () => {
    const near = guidesNear(guideFor("Ooty")!);
    expect(near[0].guide.name).toBe("Coonoor");
    expect(near.map((n) => n.km)).toEqual([...near.map((n) => n.km)].sort((a, b) => a - b));
  });
});
