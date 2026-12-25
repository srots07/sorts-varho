"use client";
import type { SavedTrip } from "@vahro/core/api";
import type { TripInput } from "@vahro/core/engine/types";
import { useCallback, useEffect, useState } from "react";
import { deleteTrip, listTrips, saveTrip } from "./api";
import { useLogin } from "./useUser";

const SAVED = "vahro.trips";

/** Saved trips: in the account when signed in, otherwise in this browser. */
export function useTrips() {
  const { user, ready } = useLogin();
  const [local, setLocal] = useState<TripInput[]>([]);
  const [account, setAccount] = useState<SavedTrip[]>([]);
  const [notice, setNotice] = useState("");

  const load = useCallback(() => { listTrips().then(setAccount).catch((e) => setNotice(e.message)); }, []);
  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem(SAVED) ?? "[]");
      if (Array.isArray(list)) setLocal(list);
    } catch { /* ignore bad data */ }
  }, []);
  useEffect(() => { if (user) load(); else setAccount([]); }, [user?.id, load]); // eslint-disable-line react-hooks/exhaustive-deps -- the same person again is no reason to load

  const persist = (list: TripInput[]) => { setLocal(list); try { localStorage.setItem(SAVED, JSON.stringify(list)); } catch { /* storage is blocked */ } };
  const save = async (trip: TripInput) => {
    if (!user) {
      persist([trip, ...local.filter((s) => JSON.stringify(s) !== JSON.stringify(trip))].slice(0, 10));
      return setNotice("Saved in this browser.");
    }
    try { await saveTrip(trip); load(); setNotice("Saved to your account for 6 months."); } catch (e) { setNotice((e as Error).message); }
  };
  const remove = async (key: string) => {
    if (!user) return persist(local.filter((_, k) => String(k) !== key));
    try { await deleteTrip(key); load(); } catch (e) { setNotice((e as Error).message); }
  };
  const trips = user ? account.map((t) => ({ key: t.id, input: t.input })) : local.map((t, i) => ({ key: String(i), input: t }));
  return { user, ready, trips, save, remove, notice };
}
