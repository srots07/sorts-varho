import "./certificates";
import { serve } from "@hono/node-server";
import { app } from "./app";
import { loadStations } from "./providers/airQuality";
import { loadAlerts } from "./providers/sachet";

const port = Number(process.env.PORT ?? 4000);
serve({ fetch: app.fetch, port }, () => console.log(`SORTS VAHRO API on http://localhost:${port}`));
// Ready before the first visitor asks.
loadStations().catch((e) => console.error(`Air stations: ${e}`));
const readAlerts = () => loadAlerts().catch((e) => console.error(`SACHET: ${e}`));
readAlerts();
setInterval(readAlerts, 10 * 60_000); // alerts change all day, also when nobody is visiting
