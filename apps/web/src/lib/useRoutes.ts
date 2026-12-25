"use client";
import type { RouteChoice, TripData } from "@vahro/core/api";
import { isSelfDrive } from "@vahro/core/engine/drive";
import { useCallback, useEffect, useState } from "react";
import { post } from "./api";

export interface RouteList { loading: boolean; failed: boolean; list: RouteChoice[] }
const NONE: RouteList = { loading: false, failed: false, list: [] };
/** Lists already loaded on this visit, so choosing a road does not ask for them again. */
const known = new Map<string, RouteChoice[]>();

/** The different roads for the planned trip. They come after the plan, so nobody waits for them. */
export function useRoutes(trip: TripData | null) {
  const [state, setState] = useState<RouteList>(NONE);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!trip || !isSelfDrive(trip.input.mode)) return setState(NONE);
    const { from, to, mode, fuel, mileage, fuelPrice, startDate, men, women, children, seniors, via } = trip.input;
    const key = JSON.stringify([from, to, mode, fuel, mileage, fuelPrice, startDate, men, women, children, seniors]);
    const ready = known.get(key);
    if (ready && (!via || ready.some((r) => r.via === via))) return setState({ loading: false, failed: false, list: ready });
    let old = false;
    setState({ loading: true, failed: false, list: [] });
    (async () => {
      try {
        const res = await post("/api/routes", trip.input);
        if (!res.ok) throw new Error();
        const list: RouteChoice[] = (await res.json()).routes;
        known.set(key, list);
        if (!old) setState({ loading: false, failed: false, list });
      } catch { if (!old) setState({ loading: false, failed: true, list: [] }); }
    })();
    return () => { old = true; };
  }, [trip, attempt]);
  return { ...state, retry: useCallback(() => setAttempt((n) => n + 1), []) };
}
