import { afterEach, expect, it, vi } from "vitest";
import { app } from "../src/app";

afterEach(() => vi.unstubAllEnvs());
it("limits one visitor on the public site without blocking another", async () => {
  vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("CLIENT_IP_HEADER", "cf-connecting-ip");
  const ask = async (ip: string) => (await app.request("/api/plan", { method: "POST", body: "{}", headers: { "cf-connecting-ip": ip } })).status;
  for (let i = 0; i < 15; i++) expect(await ask("1.1.1.1")).toBe(400);
  expect(await ask("1.1.1.1")).toBe(429);
  expect(await ask("2.2.2.2")).toBe(400);
});
