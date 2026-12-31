"use client";
import { useEffect, useState } from "react";
import { calculateSettleUp, type GroupExpense } from "@vahro/core/engine/settleUp";

export default function ExpenseTracker({ storageKey }: { storageKey: string }) {
  const [peopleText, setPeopleText] = useState("Rahul, Priya, Arun");
  const [expenses, setExpenses] = useState<GroupExpense[]>([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("Rahul");

  const people = peopleText.split(",").map((s) => s.trim()).filter(Boolean);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { peopleText?: string; expenses?: GroupExpense[] };
        if (parsed.peopleText) setPeopleText(parsed.peopleText);
        if (Array.isArray(parsed.expenses)) setExpenses(parsed.expenses);
      }
    } catch { /* ignore */ }
  }, [storageKey]);

  const persist = (nextPeople: string, nextExpenses: GroupExpense[]) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ peopleText: nextPeople, expenses: nextExpenses }));
    } catch { /* ignore */ }
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!title.trim() || !amt || amt <= 0) return;
    const payer = people.includes(paidBy) ? paidBy : (people[0] ?? "Rahul");
    const next = [...expenses, { id: String(Date.now()), title: title.trim(), amount: amt, paidBy: payer }];
    setExpenses(next);
    setTitle("");
    setAmount("");
    persist(peopleText, next);
  };

  const remove = (id: string) => {
    const next = expenses.filter((x) => x.id !== id);
    setExpenses(next);
    persist(peopleText, next);
  };

  const result = calculateSettleUp(expenses, people);

  return (
    <details style={{ marginTop: "0.75rem", padding: "0.65rem", border: "1px solid var(--line)", borderRadius: 12 }}>
      <summary style={{ cursor: "pointer", fontWeight: 600 }}>
        Group Expense &amp; Settle-Up (₹{result.total.toLocaleString("en-IN")})
      </summary>
      <label style={{ display: "grid", gap: "0.25rem", margin: "0.5rem 0" }}>
        Travelers (comma-separated)
        <input
          type="text"
          value={peopleText}
          onChange={(e) => {
            setPeopleText(e.target.value);
            persist(e.target.value, expenses);
          }}
        />
      </label>
      <form onSubmit={add} style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.5rem" }}>
        <input type="text" placeholder="Expense (e.g. Fuel)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input type="number" placeholder="₹ Amount" value={amount} onChange={(e) => setAmount(e.target.value)} style={{ width: 110 }} />
        <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
          {people.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <button type="submit">Add</button>
      </form>
      {expenses.length > 0 && (
        <ul style={{ listStyle: "none", padding: 0, margin: "0.4rem 0", display: "grid", gap: "0.25rem" }}>
          {expenses.map((x) => (
            <li key={x.id} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
              <span>{x.title} — ₹{x.amount} (paid by {x.paidBy})</span>
              <button type="button" onClick={() => remove(x.id)} style={{ padding: "0 0.4rem" }}>×</button>
            </li>
          ))}
        </ul>
      )}
      {result.settlements.length > 0 && (
        <div className="note ok" style={{ marginTop: "0.4rem" }}>
          <b>Who owes whom:</b>{" "}
          {result.settlements.map((s, i) => `${s.from} → ${s.to}: ₹${s.amount}${i < result.settlements.length - 1 ? "; " : ""}`)}
        </div>
      )}
    </details>
  );
}
