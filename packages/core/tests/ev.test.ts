import { expect, it } from "vitest";
import type { Poi } from "../src/api";
import { filterChargers, plugOf, speedOf } from "../src/data/ev";

it("reads connector names from both maps", () => {
  expect(["CCS (Type 2)", "type2_combo", "Type 2 (Socket Only)", "type2", "type2_cable", "CHAdeMO", "chademo", "CCS (Type 1)", "Type 1 (J1772)", "bs1363"].map(plugOf))
    .toEqual(["CCS2", "CCS2", "Type 2", "Type 2", "Type 2", "CHAdeMO", "CHAdeMO", null, null, null]);
  expect([3.3, 22, 25, 60, 99, 100, 240].map(speedOf)).toEqual(["Slow", "Slow", "Fast", "Fast", "Fast", "Ultra-fast", "Ultra-fast"]);
});
it("matches connector and speed on the same plug, and counts chargers that say nothing", () => {
  const at = (id: string, plugs?: Poi["plugs"]): Poi => ({ id, kind: "ev", name: id, lat: 0, lng: 0, detail: "", where: "route", plugs });
  const all = [at("a", [{ plug: "CCS2", kw: 60 }, { plug: "Type 2", kw: 7 }]), at("b", [{ plug: "Type 2" }]), at("c", [])];
  const ids = (f: Parameters<typeof filterChargers>[1]) => { const r = filterChargers(all, f); return [r.list.map((p) => p.id).join(""), r.unknown]; };
  expect(ids({ plug: null, speed: null })).toEqual(["abc", 0]);
  expect(ids({ plug: "Type 2", speed: null })).toEqual(["ab", 1]);
  expect(ids({ plug: "Type 2", speed: "Fast" })).toEqual(["", 2]);
  expect(ids({ plug: "CCS2", speed: "Fast" })).toEqual(["a", 2]);
});
