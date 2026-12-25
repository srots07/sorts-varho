import { expect, it } from "vitest";
import { EMPTY, readMine, type MyBudget, type Spend } from "../src/engine/myBudget";
import { canRemove, friendName, splitText, splitUp } from "../src/engine/split";

const friends = ["Ravi", "Kiran", "Asha"];
const s = (by: string | undefined, amount: number, whom = friends): Spend => ({ id: `${by}${amount}`, date: "2027-01-05", kind: "food", note: "", amount, ...(by && { by, for: whom }) });
const trip = (spent: Spend[], paid: MyBudget["paid"] = []): MyBudget => ({ ...EMPTY, friends, spent, paid });

it("splits between everyone or only some", () => {
  const r = splitUp(trip([s("Ravi", 3000), s("Kiran", 600, ["Kiran", "Asha"])]));
  expect(r.people).toEqual([{ name: "Ravi", paid: 3000, share: 1000, balance: 2000 }, { name: "Kiran", paid: 600, share: 1300, balance: -700 }, { name: "Asha", paid: 0, share: 1300, balance: -1300 }]);
  expect(r.pay).toEqual([{ from: "Asha", to: "Ravi", amount: 1300 }, { from: "Kiran", to: "Ravi", amount: 700 }]);
});
it("loses no paise and always settles", () => {
  for (let run = 0; run < 200; run++) {
    const list = Array.from({ length: 1 + (run % 7) }, (_, i) => s(friends[(run + i) % 3], ((run * 7919 + i * 104729) % 999999) / 100, friends.slice(0, 1 + ((run + i) % 3))));
    const m = trip(list), r = splitUp(m);
    expect(r.people.reduce((n, p) => n + Math.round(p.balance * 100), 0)).toBe(0);
    expect(r.pay.length).toBeLessThan(friends.length);
    const after = splitUp({ ...m, paid: r.pay.map((p, i) => ({ id: `${i}`, ...p })) });
    expect(after.pay).toEqual([]);
    expect(after.people.every((p) => Math.abs(p.balance) < 2)).toBe(true);
  }
});
it("counts payments already made and leaves out spending without a payer", () => {
  const r = splitUp(trip([s("Ravi", 300), s(undefined, 500)], [{ id: "1", from: "Asha", to: "Ravi", amount: 100 }]));
  expect(r.open).toBe(500);
  expect(r.pay).toEqual([{ from: "Kiran", to: "Ravi", amount: 100 }]);
  expect(splitText("Trip", r)).toBe("Trip: split of ₹300\nRavi paid ₹300, share ₹100\nKiran paid ₹0, share ₹100\nAsha paid ₹0, share ₹100\n\nKiran pays Ravi ₹100");
  expect(splitUp(EMPTY)).toEqual({ people: [], pay: [], open: 0 });
});
it("checks names and keeps people who are part of the spending", () => {
  expect(friendName("  Meena   K ", friends)).toEqual({ name: "Meena K" });
  expect(friendName("ravi", friends)).toHaveProperty("error");
  expect(friendName("  ", friends)).toHaveProperty("error");
  const m = trip([s("Ravi", 100, ["Kiran"])]);
  expect(friends.map((f) => canRemove(m, f))).toEqual([false, false, true]);
});
it("drops unknown people from damaged saved data", () => {
  const m = readMine({ friends: ["Ravi", "Ravi", 5], spent: [s("Ravi", 10, ["Ravi", "Ghost"]), s("Ghost", 20, ["Ravi"])], paid: [{ id: "1", from: "Ravi", to: "Ghost", amount: 5 }] });
  expect(m.friends).toEqual(["Ravi"]);
  expect(m.spent.map((x) => [x.by, x.for])).toEqual([["Ravi", ["Ravi"]], [undefined, undefined]]);
  expect(m.paid).toEqual([]);
  expect(() => splitUp(m)).not.toThrow();
});
