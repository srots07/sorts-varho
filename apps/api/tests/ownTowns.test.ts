import { afterEach, expect, it, vi } from "vitest";

vi.mock("../src/providers/diskCache", () => ({ readCache: async () => null, writeCache: async () => {} }));
import { geocode, nameOf } from "../src/providers/geocode";
import { findTown, townNear } from "../src/providers/ownTowns";

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const offline = () => { vi.spyOn(console, "error").mockImplementation(() => {}); vi.stubGlobal("fetch", async () => { throw new Error("offline"); }); };

it("knows towns by old and new names", () => {
  const names = ["Bombay", "mysore", " Trichy ", "Vizag", "Lonavala", "Coonoor, Tamil Nadu, India"].map((q) => findTown(q)?.point.name);
  expect(names).toEqual(["Mumbai", "Mysuru", "Tiruchirappalli", "Visakhapatnam", "Lonavla", "Coonoor"]);
});
it("uses the state to tell two towns apart", () => {
  expect(findTown("Aurangabad")?.point.state).toBe("Maharashtra");
  expect(findTown("Aurangabad, Bihar")?.point.state).toBe("Bihar");
  expect(findTown("Gandhinagar, Bengaluru")).toBeNull(); // a part of Bengaluru, not the town in Gujarat
  expect(findTown("Mahabalipuram")?.sure).toBe(false);
  expect(findTown("Qzxqwv")).toBeNull();
  expect(findTown("")).toBeNull();
});
it("finds towns and names a position with every name service down", async () => {
  offline();
  expect((await geocode("Lonavala"))?.state).toBe("Maharashtra");
  expect((await geocode("Mahabalipuram"))?.name).toBe("Mahabalipuram");
  await expect(geocode("Qzxqwv")).rejects.toThrow();
  expect((await nameOf([12.98, 77.6])).name).toBe("Bengaluru");
  expect(townNear([8.0, 72.0])).toBeNull(); // open sea
});
