import { afterEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app";

const input = {
  from: "Bengaluru", to: "Ooty", startDate: "2027-01-15", startTime: "05:00", days: 3,
  men: 1, women: 1, children: 0, seniors: 0, mode: "car", fuel: "petrol", mileage: 15, tank: 40, fuelPrice: 103, budget: 20000,
};
const save = (headers: Record<string, string> = {}) => app.request("/api/trips", { method: "POST", headers, body: JSON.stringify(input) });

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const configure = () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
};

describe("saved trips", () => {
  it("says so when accounts are not set up", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect((await save()).status).toBe(503);
  });

  it("refuses a request without a login", async () => {
    configure();
    expect((await save()).status).toBe(401);
  });

  it("stores the trip under the signed-in user", async () => {
    configure();
    const calls: { url: string; body?: string }[] = [];
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      calls.push({ url, body: init?.body as string });
      return url.endsWith("/auth/v1/user") ? Response.json({ id: "user-1" }) : new Response(null, { status: 201 });
    });
    expect((await save({ authorization: "Bearer token" })).status).toBe(201);
    expect(JSON.parse(calls[1].body!).user_id).toBe("user-1");
    expect(calls[1].url).toContain("on_conflict=user_id,from_place,to_place,travel_date");
  });

  it("keeps the area but not the position, and lists only the last six months", async () => {
    configure();
    const calls: { url: string; body?: string }[] = [];
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => { calls.push({ url, body: init?.body as string }); return url.endsWith("/user") ? Response.json({ id: "user-1" }) : Response.json([], { status: init?.method ? 201 : 200 }); });
    const headers = { authorization: "Bearer token" };
    await app.request("/api/trips", { method: "POST", headers, body: JSON.stringify({ ...input, from: "Indiranagar, Bengaluru @12.978,77.641" }) });
    expect(calls[1].body).not.toContain("12.978");
    expect(JSON.parse(calls[1].body!).input.from).toBe("Indiranagar, Bengaluru");
    expect((await app.request("/api/trips", { headers })).status).toBe(200);
    const since = new Date(/created_at=gte\.([^&]+)/.exec(calls[3].url)![1]), days = (Date.now() - since.getTime()) / 86_400_000;
    expect(days).toBeGreaterThan(178);
    expect(days).toBeLessThan(186);
  });
});
