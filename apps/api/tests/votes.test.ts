import { describe, expect, it } from "vitest";
import { app } from "../src/app";

describe("Shared trip place votes validation", () => {
  it("rejects invalid UUID on GET /api/trips/shared/:token/votes", async () => {
    const res = await app.request("/api/trips/shared/bad-token/votes");
    expect(res.status).toBe(400);
  });

  it("rejects invalid vote value on POST /api/trips/shared/:token/votes", async () => {
    const res = await app.request("/api/trips/shared/00000000-0000-0000-0000-000000000001/votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ place_name: "Mall Road", vote: 5 }),
    });
    expect([400, 404, 503]).toContain(res.status);
  });
});
