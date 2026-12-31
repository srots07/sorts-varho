export interface GroupExpense {
  id: string;
  title: string;
  amount: number;
  paidBy: string;
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
}

export interface SettleUpResult {
  total: number;
  perPerson: number;
  balances: Record<string, number>;
  settlements: Settlement[];
}

export function calculateSettleUp(expenses: GroupExpense[], travelers: string[]): SettleUpResult {
  const people = travelers.map((t) => t.trim()).filter(Boolean);
  if (!people.length) {
    return { total: 0, perPerson: 0, balances: {}, settlements: [] };
  }

  const paid: Record<string, number> = Object.fromEntries(people.map((p) => [p, 0]));
  let total = 0;

  for (const e of expenses) {
    const amt = Math.max(0, Number(e.amount) || 0);
    total += amt;
    if (e.paidBy in paid) {
      paid[e.paidBy] += amt;
    }
  }

  const perPerson = Math.round(total / people.length);
  const exactShare = total / people.length;

  const balances: Record<string, number> = {};
  const debtors: Array<{ name: string; owe: number }> = [];
  const creditors: Array<{ name: string; owed: number }> = [];

  for (const p of people) {
    const net = Math.round(paid[p] - exactShare);
    balances[p] = net;
    if (net < -1) debtors.push({ name: p, owe: -net });
    else if (net > 1) creditors.push({ name: p, owed: net });
  }

  const settlements: Settlement[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amt = Math.min(debtors[i].owe, creditors[j].owed);
    if (amt > 0) {
      settlements.push({ from: debtors[i].name, to: creditors[j].name, amount: Math.round(amt) });
    }
    debtors[i].owe -= amt;
    creditors[j].owed -= amt;
    if (debtors[i].owe <= 1) i++;
    if (creditors[j].owed <= 1) j++;
  }

  return { total: Math.round(total), perPerson, balances, settlements };
}
