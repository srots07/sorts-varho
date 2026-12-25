"use client";
import { rupees } from "@vahro/core/data/tripView";
import { canRemove, friendName, splitText, splitUp } from "@vahro/core/engine/split";
import { useState } from "react";
import type { BudgetStore } from "@/lib/useBudget";
import styles from "./budget.module.css";

export const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** Friends on the trip, what each one paid and who pays whom. */
export default function Split({ budget: { mine, change }, trip }: { budget: BudgetStore; trip: string }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const { friends, paid } = mine;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const r = friendName(name, friends);
    if ("error" in r) return setError(r.error);
    change((now) => (now.friends.includes(r.name) ? now : { ...now, friends: [...now.friends, r.name] }));
    setName(""); setError("");
  };
  const remove = (f: string) => {
    if (!canRemove(mine, f)) return setError(`${f} is part of your spending. Remove those entries first.`);
    change((now) => (canRemove(now, f) ? { ...now, friends: now.friends.filter((x) => x !== f) } : now));
    setError("");
  };
  const split = splitUp(mine);
  const share = async () => {
    const text = splitText(trip, split);
    if (navigator.share) return navigator.share({ text }).catch(() => { /* closed by the visitor */ });
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  return (
    <section className={styles.spent} aria-label="Split with friends">
      <b>Split with friends</b>
      <p className="muted">{friends.length < 2 ? "Add everyone who shares the costs, yourself too." : "Add spending above and choose who paid and who it was for."}</p>
      <form className={styles.friend} onSubmit={add} noValidate>
        <input aria-label="Friend's name" placeholder="Name" maxLength={30} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit">Add person</button>
      </form>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {friends.length > 0 && (
        <div className={styles.people}>
          {friends.map((f) => <span key={f}>{f}<button type="button" aria-label={`Remove ${f}`} onClick={() => remove(f)}>×</button></span>)}
        </div>
      )}
      {friends.length > 1 && (
        <>
          <table><thead><tr><th>Name</th><th>Paid</th><th>Share</th><th>Balance</th></tr></thead><tbody>
            {split.people.map((p) => (
              <tr key={p.name}><td>{p.name}</td><td className="num">{rupees(p.paid)}</td><td className="num">{rupees(p.share)}</td>
                <td className={`num ${p.balance <= -1 ? styles.over : ""}`}>{Math.abs(p.balance) < 1 ? "₹0" : p.balance > 0 ? `gets ${rupees(p.balance)}` : `owes ${rupees(-p.balance)}`}</td></tr>
            ))}
          </tbody></table>
          {split.open > 0 && <div className="note">{rupees(split.open)} is not split yet. Choose who paid in the list above.</div>}
          {split.pay.length > 0 ? (
            <ul aria-label="Who pays whom">
              {split.pay.map((p) => (
                <li key={`${p.from}>${p.to}`}><span><b>{p.from}</b> pays <b>{p.to}</b> {rupees(p.amount)}</span>
                  <button type="button" className={styles.settle} aria-label={`${p.from} has paid ${p.to} ${rupees(p.amount)}`} onClick={() => change((now) => ({ ...now, paid: [...now.paid, { id: newId(), ...p }] }))}>Paid</button></li>
              ))}
            </ul>
          ) : split.people.some((p) => p.paid > 0) && <div className="note ok">Everyone is settled up.</div>}
          {paid.length > 0 && (
            <ul aria-label="Payments made">
              {paid.map((p) => (
                <li key={p.id}><span>✓ {p.from} paid {p.to} {rupees(p.amount)}</span>
                  <button type="button" aria-label={`Undo: ${p.from} paid ${p.to} ${rupees(p.amount)}`} onClick={() => change((now) => ({ ...now, paid: now.paid.filter((x) => x.id !== p.id) }))}>×</button></li>
              ))}
            </ul>
          )}
          {split.people.some((p) => p.paid > 0) && <button type="button" className={styles.send} onClick={share}>Send the split to friends</button>}
        </>
      )}
    </section>
  );
}
