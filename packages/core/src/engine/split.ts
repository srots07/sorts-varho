/** Splitting the spending between friends. All sums are in paise, so nothing is lost by rounding. */
import { rupees } from "../data/tripView";
import type { MyBudget, Spend } from "./myBudget";

export const MOST_FRIENDS = 30;
/** Money one friend gave another to settle up. */
export interface Payment { id: string; from: string; to: string; amount: number }

/** A usable new name, or what is wrong with it. */
export function friendName(text: string, friends: string[]): { name: string } | { error: string } {
  const name = text.trim().replace(/\s+/g, " ").slice(0, 30).trim();
  if (!name) return { error: "Type a name." };
  if (friends.some((f) => f.toLowerCase() === name.toLowerCase())) return { error: `${name} is already in the list.` };
  if (friends.length >= MOST_FRIENDS) return { error: `You can add up to ${MOST_FRIENDS} people.` };
  return { name };
}

/** False while something in the list still names this friend. */
export const canRemove = (mine: MyBudget, name: string) =>
  !mine.spent.some((s) => s.by === name || s.for?.includes(name)) && !mine.paid.some((p) => p.from === name || p.to === name);

/** Spending can be split only when it says who paid and for whom. */
export const isShared = (s: Spend) => !!s.by && !!s.for?.length;

export interface Person { name: string; paid: number; share: number; /** above zero: gets money back; below: has to pay */ balance: number }
export interface Split { people: Person[]; pay: Omit<Payment, "id">[]; /** spending that does not say who paid */ open: number }

export function splitUp({ friends, spent, paid }: MyBudget): Split {
  const row = new Map(friends.map((name) => [name, { paid: 0, share: 0, moved: 0 }]));
  let open = 0;
  for (const s of spent) {
    if (!isShared(s)) { open += s.amount; continue; }
    const all = Math.round(s.amount * 100), each = Math.floor(all / s.for!.length), extra = all % s.for!.length;
    row.get(s.by!)!.paid += all;
    s.for!.forEach((name, i) => { row.get(name)!.share += each + (i < extra ? 1 : 0); });
  }
  for (const p of paid) {
    row.get(p.from)!.moved += Math.round(p.amount * 100);
    row.get(p.to)!.moved -= Math.round(p.amount * 100);
  }
  const people = [...row].map(([name, r]) => ({ name, paid: r.paid / 100, share: r.share / 100, balance: (r.paid - r.share + r.moved) / 100 }));

  // The one who owes most pays the one who is owed most, until less than a rupee is left.
  const left = people.map((p) => ({ name: p.name, n: Math.round(p.balance * 100) }));
  const pay: Split["pay"] = [];
  for (;;) {
    left.sort((a, b) => a.n - b.n);
    const from = left[0], to = left[left.length - 1];
    const n = from && to ? Math.min(-from.n, to.n) : 0;
    if (n < 100) break;
    pay.push({ from: from.name, to: to.name, amount: n / 100 });
    from.n += n;
    to.n -= n;
  }
  return { people, pay, open };
}

/** The result as a message for the friends. */
export function splitText(trip: string, { people, pay }: Split): string {
  return [`${trip}: split of ${rupees(people.reduce((s, p) => s + p.paid, 0))}`,
    ...people.map((p) => `${p.name} paid ${rupees(p.paid)}, share ${rupees(p.share)}`), "",
    ...(pay.length ? pay.map((p) => `${p.from} pays ${p.to} ${rupees(p.amount)}`) : ["Everyone is settled up."])].join("\n");
}
