/** The different roads for a trip, with time, cost and rules, so the traveller can choose the final one. */
import type { RouteChoice } from "@vahro/core/api";
import { spotOf } from "@vahro/core/data/myPlace";
import { rulesFor } from "@vahro/core/data/rules";
import { estimateCost } from "@vahro/core/engine/budget";
import { isSelfDrive, travelMinutes } from "@vahro/core/engine/drive";
import { viaOf, viaText } from "@vahro/core/engine/routes";
import type { TripInput } from "@vahro/core/engine/types";
import { parseInput } from "@vahro/core/validate";
import { wayTo } from "../providers/boats";
import { roadRoute } from "../providers/route";
import { routeOptions, type Option } from "../providers/routeOptions";
import { locate } from "./plan";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function findRoutes(req: Request) {
  let input: TripInput;
  try { input = parseInput(await req.json().catch(() => null)); } catch (e) { return fail(e instanceof Error ? e.message : "Bad request"); }
  if (!isSelfDrive(input.mode)) return Response.json({ routes: [] });
  try {
    const from = await locate(input.from), to = await locate(input.to);
    if (!from || !to) return fail("Place not found.");
    const keep = !spotOf(input.from) && !spotOf(input.to);
    // Where only a boat goes there are no other roads to compare.
    if ((await wayTo(from, to, keep))?.boats?.some((b) => b.own)) return Response.json({ routes: [] });
    const options = [...await routeOptions(from, to, keep)];
    const chosen = viaOf(input.via);
    // A shared or older link can hold a road that is not in today's list.
    if (chosen && !options.some((o) => o.via && viaText(o.via) === input.via)) {
      const route = await roadRoute(from, to, keep, chosen);
      if (route) options.push({ via: chosen, name: "", middle: chosen, route } satisfies Option);
    }
    const month = Number(input.startDate.slice(5, 7));
    const minutes = options.map((o) => travelMinutes(o.route, input.mode)), kms = options.map((o) => o.route.distanceKm);
    const routes = options.map(({ via, name, middle, route }, i): RouteChoice => ({
      via: via ? viaText(via) : "", name, middle, coords: route.coords, parts: route.parts, boats: route.boats, roads: route.roads ?? [],
      distanceKm: route.distanceKm, minutes: minutes[i],
      cost: estimateCost({ input, tier: "balanced", days: 1, nights: 0, oneWayKm: route.distanceKm, sightFees: 0, localKm: 0, boats: route.boats })
        .filter((c) => ["travel", "toll", "ferry"].includes(c.id)).reduce((s, c) => s + c.amount, 0),
      fastest: options.length > 1 && minutes[i] === Math.min(...minutes), shortest: options.length > 1 && kms[i] === Math.min(...kms),
      rules: rulesFor(route.coords, undefined, month).map((r) => r.title),
    }));
    return Response.json({ routes });
  } catch (e) {
    console.error(e);
    return fail("The other routes did not load.", 502);
  }
}
