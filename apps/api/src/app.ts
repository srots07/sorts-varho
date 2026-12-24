/** Every endpoint of the backend is listed here. */
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { findPlaces } from "./routes/places";
import { planTrip } from "./routes/plan";
import { deleteTrip, listTrips, saveTrip } from "./routes/trips";

export const app = new Hono();

// Only the website's address may call from a browser. Phone apps are not affected by CORS.
// With no WEB_ORIGIN set (development), the website may also be opened from this computer's address on the home network.
const allowed = process.env.WEB_ORIGIN?.split(",").map((s) => s.trim()).filter(Boolean);
const NEARBY = /^http:\/\/(localhost|127\.0\.0\.1|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}):3000$/;
app.use("*", cors({
  origin: allowed?.length ? allowed : (origin) => (process.env.NODE_ENV !== "production" && NEARBY.test(origin) ? origin : "http://localhost:3000"),
}));
app.use("*", bodyLimit({ maxSize: 200 * 1024 }));

app.get("/health", (c) => c.json({ ok: true }));
app.post("/api/plan", (c) => planTrip(c.req.raw));
app.post("/api/places", (c) => findPlaces(c.req.raw));
app.get("/api/trips", (c) => listTrips(c.req.raw));
app.post("/api/trips", (c) => saveTrip(c.req.raw));
app.delete("/api/trips/:id", (c) => deleteTrip(c.req.raw, c.req.param("id")));
