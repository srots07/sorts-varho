import { afterEach, expect, it, vi } from "vitest";
import { app } from "../src/app";

afterEach(() => vi.unstubAllEnvs());
const allowed = async (origin: string) => (await app.request("/health", { headers: { Origin: origin } })).headers.get("access-control-allow-origin") === origin;

it("lets the website in from this computer and the home network, and nothing else", async () => {
  for (const o of ["http://localhost:3000", "http://127.0.0.1:3000", "http://192.168.1.20:3000", "http://10.0.0.5:3000"]) expect(await allowed(o), o).toBe(true);
  for (const o of ["https://example.com", "http://192.168.1.20.example.com:3000", "http://8.8.8.8:3000", "http://172.40.0.1:3000"]) expect(await allowed(o), o).toBe(false);
  vi.stubEnv("NODE_ENV", "production");
  expect(await allowed("http://192.168.1.20:3000")).toBe(false);
});
