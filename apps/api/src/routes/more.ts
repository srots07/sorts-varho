import { morePlaces } from "../providers/morePlaces";

/** Hotels or restaurants near one point in India, from the services whose keys are set. */
export async function findMore(req: Request) {
  const body = await req.json().catch(() => null);
  const lat = body?.lat, lng = body?.lng, kind = body?.kind;
  const inIndia = typeof lat === "number" && typeof lng === "number" && lat > 6 && lat < 38 && lng > 68 && lng < 98;
  if (!inIndia || (kind !== "hotel" && kind !== "food")) return Response.json({ error: "Place missing" }, { status: 400 });
  return Response.json({ groups: await morePlaces([lat, lng], kind) });
}
