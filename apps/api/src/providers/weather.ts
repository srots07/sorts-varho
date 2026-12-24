import type { Point } from "@vahro/core/engine/types";
import { getJson, HOUR } from "./http";

export interface Weather { date: string; max: number; min: number; rain: number }

/** Open-Meteo forecasts about 16 days ahead; returns [] for dates further out. */
export async function forecast(at: Point, start: string, end: string): Promise<Weather[]> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${at.lat}&longitude=${at.lng}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=16`;
  try {
    const { daily } = await getJson<{ daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: number[] } }>(url, undefined, HOUR, 7_000);
    return daily.time
      .map((date, i) => ({ date, max: daily.temperature_2m_max[i], min: daily.temperature_2m_min[i], rain: daily.precipitation_probability_max[i] }))
      .filter((w) => w.date >= start && w.date <= end);
  } catch {
    return [];
  }
}
