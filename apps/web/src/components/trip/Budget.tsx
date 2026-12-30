"use client";
import type { TripData } from "@vahro/core/api";
import { rupees, shortDay } from "@vahro/core/data/tripView";
import { amountOf, editKey, KINDS, spending, waysToSave, type Edits, type Way } from "@vahro/core/engine/myBudget";
import { splitBudget } from "@vahro/core/engine/splitBudget";
import type { CostId, CostLine, Mode, Plan, Tier } from "@vahro/core/engine/types";
import { useState } from "react";
import type { BudgetStore } from "@/lib/useBudget";
import Split, { newId } from "./Split";
import styles from "./budget.module.css";

const today = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};

/** A rupee box that keeps what is being typed and passes on only usable amounts. Empty means "use the estimate". */
function Money({ label, value, onChange }: { label: string; value: number; onChange: (n: number | undefined) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const wrong = !!draft && amountOf(draft) === null;
  return (
    <span className={styles.money}>
      ₹<input inputMode="decimal" aria-label={label} aria-invalid={wrong} value={draft ?? String(value)}
        onFocus={(e) => e.target.select()} onBlur={() => setDraft(null)}
        onChange={(e) => {
          setDraft(e.target.value);
          const n = amountOf(e.target.value);
          if (!e.target.value.trim()) onChange(undefined);
          else if (n !== null) onChange(n);
        }} />
    </span>
  );
}

export default function Budget({ data, plan, limit, budget, onTier, onMode }: {
  data: TripData; plan: Plan; limit: number; budget: BudgetStore; onTier: (t: Tier) => void; onMode: (m: Mode) => void;
}) {
  const { mine, change, blocked } = budget;
  const { input } = data;
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState("");
  const [kind, setKind] = useState<CostId>("food");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const { friends } = mine, sharing = friends.length > 1;
  const [payer, setPayer] = useState("");
  const [out, setOut] = useState<string[]>([]); // friends this spending is not for
  const by = friends.includes(payer) ? payer : friends[0], whom = friends.filter((f) => !out.includes(f));

  const key = editKey(input, plan.tier);
  const edits = mine.edits[key] ?? {};
  const edited = Object.keys(edits).length > 0;
  const setEdits = (more: Edits) => change((now) => {
    const next = Object.fromEntries(Object.entries({ ...now.edits[key], ...more }).filter(([, n]) => n !== undefined));
    return { ...now, edits: { ...now.edits, [key]: next } };
  });
  const setLimit = (n?: number) => change((now) => ({ ...now, limit: n === undefined ? undefined : { was: input.budget, now: n } }));

  const ways = plan.overBudgetBy ? waysToSave(plan, data.plans, input, edits, data.route.distanceKm) : [];
  const use = ({ does }: Way) => ("edit" in does ? setEdits(does.edit) : "tier" in does ? onTier(does.tier) : onMode(does.mode));

  const money = spending(plan, limit, mine.spent, today());
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const n = amountOf(amount);
    if (!n) return setError("Type the amount in rupees, for example 450.");
    if (sharing && !whom.length) return setError("Choose at least one person it was for.");
    const item = { id: newId(), date: today(), kind, note: note.trim(), amount: n, ...(sharing && { by, for: whom }) };
    change((now) => ({ ...now, spent: [item, ...now.spent] }));
    setAmount(""); setNote(""); setError(""); setOut([]);
  };

  const lines: CostLine[] = editing && !plan.costs.some((c) => c.id === "other")
    ? [...plan.costs.slice(0, -1), { id: "other", label: "Shopping and other", amount: 0 }, ...plan.costs.slice(-1)] : plan.costs;

  return (
    <>
      <div className={styles.head}>
        <b>Planned costs</b>
        {edited && <button type="button" onClick={() => change((now) => ({ ...now, edits: { ...now.edits, [key]: {} } }))}>Use our estimates</button>}
        <button type="button" aria-pressed={editing} onClick={() => setEditing(!editing)}>{editing ? "Done" : "Change costs"}</button>
      </div>
      {editing && <p className="muted">Type the prices you know. Empty a box to go back to our estimate. Changes are for this plan only.</p>}
      <table><tbody>
        {lines.map((c) => (
          <tr key={c.id}>
            <td>{c.label}
              {editing && c.rate
                ? <div className={styles.each}><Money label={`${c.label} price`} value={c.rate.each} onChange={(n) => setEdits({ [c.id]: n })} /> {c.rate.unit}</div>
                : c.note && <div className="muted">{c.note}</div>}
            </td>
            <td className="num">{editing && !c.rate ? <Money label={`${c.label} amount`} value={c.amount} onChange={(n) => setEdits({ [c.id]: n })} /> : rupees(c.amount)}</td>
          </tr>
        ))}
        <tr><td><b>Total</b></td><td className="num">{rupees(plan.total)}</td></tr>
        <tr><td>Per person</td><td className="num">{rupees(splitBudget({
          transport: plan.costs.find((c) => c.id === "travel")?.amount ?? 0,
          stay: plan.costs.find((c) => c.id === "stay")?.amount ?? 0,
          food: plan.costs.find((c) => c.id === "food")?.amount ?? 0,
          total: plan.total,
          travelers: data.input.men + data.input.women + data.input.children + data.input.seniors,
        }).total)}</td></tr>
        <tr><td>Per day</td><td className="num">{rupees(plan.total / plan.days)}</td></tr>
        <tr><td><b>My budget</b></td><td className="num"><Money label="My budget" value={limit} onChange={setLimit} /></td></tr>
      </tbody></table>

      {limit > 0 && (
        <div className={`note ${plan.overBudgetBy ? "bad" : "ok"}`} role="status">
          {plan.overBudgetBy ? `${rupees(plan.overBudgetBy)} over your ${rupees(limit)} budget.` : `${rupees(limit - plan.total)} left from your ${rupees(limit)} budget.`}
          {plan.overBudgetBy > 0 && !ways.length && " This is already our cheapest estimate. Try fewer days or a bigger budget."}
        </div>
      )}
      {ways.length > 0 && (
        <section className={styles.ways} aria-label="Ways to save">
          <b>Ways to save</b>
          <ul>
            {ways.map((w) => (
              <li key={w.text}>
                <div>{w.text}<small>{w.note}</small></div>
                <span>Save about {rupees(w.save)}<button type="button" aria-label={`Use: ${w.text}`} onClick={() => use(w)}>Use</button></span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="muted">These are estimates from typical rates, not quotes. Hotel, toll and ticket prices change with date and season.</p>

      <section className={styles.spent} aria-label="My spending">
        <b>My spending</b>
        <dl>
          <div><dt>{limit > 0 ? "Budget" : "Planned"}</dt><dd>{rupees(limit > 0 ? limit : plan.total)}</dd></div>
          <div><dt>Spent</dt><dd>{rupees(money.spent)}</dd></div>
          <div className={money.left < 0 ? styles.over : ""}><dt>{money.left < 0 ? "Overspent" : "Left"}</dt><dd>{rupees(Math.abs(money.left))}</dd></div>
        </dl>
        <div className={`${styles.bar} ${money.left < 0 ? styles.over : ""}`} role="progressbar" aria-label="Part of the money spent" aria-valuemin={0} aria-valuemax={100} aria-valuenow={money.percent}><i style={{ width: `${money.percent}%` }} /></div>
        {money.perDay !== undefined && <p className="muted">You can spend about {rupees(money.perDay)} a day for the rest of the trip.</p>}
        <form onSubmit={add} noValidate>
          <input inputMode="decimal" aria-label="Amount spent" placeholder="₹ Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <select aria-label="Spent on" value={kind} onChange={(e) => setKind(e.target.value as CostId)}>
            {KINDS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <input aria-label="Note" placeholder="Note, for example lunch" maxLength={60} value={note} onChange={(e) => setNote(e.target.value)} />
          {sharing && (
            <>
              <label className={styles.whole}>Paid by<select value={by} onChange={(e) => setPayer(e.target.value)}>{friends.map((f) => <option key={f}>{f}</option>)}</select></label>
              <fieldset className={styles.whom}>
                <legend>For</legend>
                {friends.map((f) => <label key={f}><input type="checkbox" checked={!out.includes(f)} onChange={() => setOut(out.includes(f) ? out.filter((x) => x !== f) : [...out, f])} />{f}</label>)}
              </fieldset>
            </>
          )}
          <button type="submit">Add</button>
        </form>
        {error && <p className={styles.error} role="alert">{error}</p>}
        {money.kinds.length > 0 && (
          <table><thead><tr><th>Spent on</th><th>Planned</th><th>Spent</th></tr></thead><tbody>
            {money.kinds.map((k) => <tr key={k.id}><td>{k.label}</td><td className="num">{rupees(k.planned)}</td><td className={`num ${k.spent > k.planned ? styles.over : ""}`}>{rupees(k.spent)}</td></tr>)}
          </tbody></table>
        )}
        {mine.spent.length > 0 && (
          <ul>
            {mine.spent.map((s) => {
              const name = s.note || KINDS.find(([id]) => id === s.kind)?.[1];
              return (
                <li key={s.id}><time>{shortDay(s.date)}</time><span>{name}{sharing && (s.by
                  ? <small>{s.by} paid, for {s.for!.length === friends.length ? "everyone" : s.for!.join(", ")}</small>
                  : <select aria-label={`Who paid ${name} ${rupees(s.amount)}?`} value="" onChange={(e) => { const who = e.target.value; change((now) => ({ ...now, spent: now.spent.map((x) => (x.id === s.id ? { ...x, by: who, for: now.friends } : x)) })); }}>
                      <option value="" disabled>Who paid?</option>{friends.map((f) => <option key={f}>{f}</option>)}
                    </select>)}</span><b>{rupees(s.amount)}</b>
                  <button type="button" aria-label={`Remove ${name} ${rupees(s.amount)}`} onClick={() => change((now) => ({ ...now, spent: now.spent.filter((x) => x.id !== s.id) }))}>×</button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <Split budget={budget} trip={`${data.from.name} to ${data.to.name}`} />
      <p className="muted">{blocked ? "This browser does not allow saving, so your changes are lost when you close the page." : "Your prices, spending and friends' names are kept in this browser only. They are not part of a shared link."}</p>
    </>
  );
}
