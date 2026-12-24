import { expect, it, vi } from "vitest";
import { todayWeather } from "@vahro/core/data/home";

it("asks once for each place within the hour, and asks again after a refusal", async () => {
  const day = { daily: { temperature_2m_max: [20.4], temperature_2m_min: [10.2], precipitation_probability_max: [5] } };
  const asked: number[] = [];
  let busy = true;
  vi.stubGlobal("fetch", async (url: string) => {
    const n = new URL(url).searchParams.get("latitude")!.split(",").length;
    asked.push(n);
    return busy ? new Response("", { status: 429 }) : Response.json(n === 1 ? day : Array(n).fill(day));
  });
  expect(await todayWeather(["Ooty"])).toEqual({});
  busy = false;
  const [a, b] = await Promise.all([todayWeather(["Ooty", "Goa"]), todayWeather(["Ooty", "Goa", "Leh"])]);
  expect(a.Ooty).toMatchObject({ min: 10, max: 20, rain: 5 });
  expect(Object.keys(b)).toEqual(["Ooty", "Goa", "Leh"]);
  expect(asked).toEqual([1, 2, 1]);
  vi.unstubAllGlobals();
});
