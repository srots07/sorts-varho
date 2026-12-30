import { describe, expect, it } from "vitest";
import { app } from "../src/app";

describe("Shareable trip routes", () => {
  it("rejects unauthenticated PATCH /api/trips/:id/share", async () => {
    const res = await app.request("/api/trips/00000000-0000-0000-0000-000000000001/share", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_public: true }),
    });
    expect([401, 503]).toContain(res.status);
  });

  it("rejects invalid UUID on GET /api/trips/shared/:token", async () => {
    const res = await app.request("/api/trips/shared/not-a-uuid");
    expect(res.status).toBe(400);
  });

  it("returns 404 or 503 for missing/revoked share token", async () => {
    const res = await app.request("/api/trips/shared/00000000-0000-0000-0000-000000000000");
    expect([404, 503]).toContain(res.status);
  });
});
