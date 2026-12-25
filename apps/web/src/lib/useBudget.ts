"use client";
import { EMPTY, readMine, tripKey, type MyBudget } from "@vahro/core/engine/myBudget";
import type { TripInput } from "@vahro/core/engine/types";
import { useCallback, useEffect, useState } from "react";

const KEY = "vahro.budgets";

function readAll(): Record<string, unknown> {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return all && typeof all === "object" && !Array.isArray(all) ? all : {};
  } catch { return {}; }
}

/** The traveller's own prices and spending for one trip, kept in this browser only. */
export function useBudget(input?: TripInput) {
  const key = input ? tripKey(input) : "";
  const [mine, setMine] = useState<MyBudget>(EMPTY);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const load = () => setMine(key ? readMine(readAll()[key]) : EMPTY);
    const changed = (e: StorageEvent) => { if (e.key === KEY || e.key === null) load(); };
    load();
    window.addEventListener("storage", changed); // the same trip changed in another tab
    return () => window.removeEventListener("storage", changed);
  }, [key]);

  const change = useCallback((next: (now: MyBudget) => MyBudget) => {
    if (!key) return;
    setMine((shown) => next(shown));
    try {
      const all = readAll();
      all[key] = next(readMine(all[key]));
      localStorage.setItem(KEY, JSON.stringify(all));
      setBlocked(false);
    } catch { setBlocked(true); }
  }, [key]);

  return { mine, change, blocked };
}
export type BudgetStore = ReturnType<typeof useBudget>;
