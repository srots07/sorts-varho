import { describe, expect, it } from "vitest";
import { app } from "../src/app";

describe("Feedback routes validation", () => {
  it("rejects invalid rating on POST /api/feedback/plan", async () => {
    const res = await app.request("/api/feedback/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating: 6 }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects note > 500 chars on POST /api/feedback/plan", async () => {
    const res = await app.request("/api/feedback/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating: 4, note: "a".repeat(501) }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects missing place_name or reason on POST /api/feedback/place", async () => {
    const res = await app.request("/api/feedback/place", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ place_name: "", reason: "Closed" }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects note > 500 chars on POST /api/feedback/place", async () => {
    const res = await app.request("/api/feedback/place", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ place_name: "Mall Road", reason: "Closed", note: "b".repeat(501) }),
    });
    expect(res.status).toBe(400);
  });
});
