/** Every endpoint of the backend is listed here. */
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { limit } from "./rateLimit";
import { directions, whereAmI } from "./routes/directions";
import { findMore } from "./routes/more";
import { findPlaces } from "./routes/places";
import { planTrip } from "./routes/plan";
import { findRoutes } from "./routes/routes";
import { submitPlaceReport, submitPlanFeedback } from "./routes/feedback";
import { addCollab, addVote, deleteTrip, getSharedTrip, listCollab, listTrips, listVotes, saveTrip, toggleCollab, toggleShare } from "./routes/trips";

export const app = new Hono();

// Only the website's address may call from a browser. Phone apps are not affected by CORS.
// With no WEB_ORIGIN set (development), the website may also be opened from this computer's address on the home network.
const allowed = process.env.WEB_ORIGIN?.split(",").map((s) => s.trim()).filter(Boolean);
if (process.env.NODE_ENV === "production" && !allowed?.length) {
  throw new Error("WEB_ORIGIN must be set in production.");
}
const NEARBY = /^http:\/\/(localhost|127\.0\.0\.1|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}):3000$/;
app.use("*", cors({
  origin: allowed?.length ? allowed : (origin) => (process.env.NODE_ENV !== "production" && NEARBY.test(origin) ? origin : "http://localhost:3000"),
}));
app.use("*", bodyLimit({ maxSize: 200 * 1024, onError: (c) => c.json({ error: "That request is too large." }, 413) }));

// The website and the app always expect JSON, also when something breaks.
app.onError((e, c) => {
  console.error(e);
  return c.json({ error: "Something went wrong on the server. Please try again." }, 500);
});
app.notFound((c) => c.json({ error: "Not found." }, 404));

app.get("/health", (c) => c.json({ ok: true }));
app.post("/api/plan", limit(15), (c) => planTrip(c.req.raw));
app.post("/api/routes", limit(15), (c) => findRoutes(c.req.raw));
app.post("/api/places", limit(30), (c) => findPlaces(c.req.raw));
app.post("/api/directions", limit(30), (c) => directions(c.req.raw));
app.post("/api/where", limit(10), (c) => whereAmI(c.req.raw));
app.post("/api/more-places", limit(20), (c) => findMore(c.req.raw));
app.use("/api/trips/*", limit(60));
app.get("/api/trips", (c) => listTrips(c.req.raw));
app.post("/api/trips", (c) => saveTrip(c.req.raw));
app.patch("/api/trips/:id/share", (c) => toggleShare(c.req.raw, c.req.param("id")));
app.get("/api/trips/shared/:token", (c) => getSharedTrip(c.req.param("token")));
app.get("/api/trips/shared/:token/collab", limit(30), (c) => listCollab(c.req.param("token")));
app.post("/api/trips/shared/:token/collab", limit(30), (c) => addCollab(c.req.raw, c.req.param("token")));
app.patch("/api/trips/shared/:token/collab", limit(30), (c) => toggleCollab(c.req.raw, c.req.param("token")));
app.get("/api/trips/shared/:token/votes", limit(30), (c) => listVotes(c.req.param("token")));
app.post("/api/trips/shared/:token/votes", limit(30), (c) => addVote(c.req.raw, c.req.param("token")));
app.post("/api/feedback/plan", limit(20), (c) => submitPlanFeedback(c.req.raw));
app.post("/api/feedback/place", limit(20), (c) => submitPlaceReport(c.req.raw));
app.delete("/api/trips/:id", (c) => deleteTrip(c.req.raw, c.req.param("id")));
