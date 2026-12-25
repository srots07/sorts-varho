import "./certificates";
import { serve } from "@hono/node-server";
import { app } from "./app";
import { loadStations } from "./providers/airQuality";

const port = Number(process.env.PORT ?? 4000);
serve({ fetch: app.fetch, port }, () => console.log(`SORTS VAHRO API on http://localhost:${port}`));
// Ready before the first visitor asks.
loadStations().catch((e) => console.error(`Air stations: ${e}`));
