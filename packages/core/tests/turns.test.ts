import { expect, it } from "vitest";
import { placeName, placeWithSpot, spotOf } from "../src/data/myPlace";
import { type Step, turnsOf } from "../src/engine/turns";

const step = (type: string, modifier: string, distance: number, name = "", more: object = {}): Step => ({ distance, name, maneuver: { type, modifier, location: [77, 12], ...more } });
it("says each turn in plain words with its distance, and skips what needs no action", () => {
  const turns = turnsOf([
    step("depart", "left", 500, "MG Road"), step("new name", "straight", 1500, "NR Road"), step("turn", "left", 300, "Kasturba Road"),
    step("fork", "slight right", 700, "BGS Flyover"), step("roundabout", "left", 30, "", { exit: 2 }), step("exit roundabout", "left", 970, "Ooty Road"),
    step("continue", "uturn", 1000), { ...step("off ramp", "slight left", 200), destinations: "NH 275: Mysuru, Hassan" }, step("arrive", "", 0),
  ]);
  expect(turns.map((t) => [t.km, t.text])).toEqual([
    [0, "Start on MG Road"], [2, "Turn left onto Kasturba Road"], [2.3, "Keep right at the fork onto BGS Flyover"],
    [3, "At the roundabout, take exit 2 onto Ooty Road"], [4, "Make a U-turn"], [5, "Take the exit on the left towards Mysuru"], [5.2, "You have arrived"],
  ]);
  expect(turns[1].angle).toBe(-90);
});
it("keeps a position inside a readable place name", () => {
  const text = placeWithSpot("Indiranagar, Bengaluru", 12.97841, 77.64083);
  expect(text).toBe("Indiranagar, Bengaluru @12.978,77.641");
  expect(spotOf(text)).toEqual({ name: "Indiranagar, Bengaluru", lat: 12.978, lng: 77.641 });
  expect(placeName(text)).toBe("Indiranagar, Bengaluru");
  expect(spotOf("Ooty")).toBeNull();
});
