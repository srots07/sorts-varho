/**
 * Hotels and restaurants from Google, Foursquare and Mappls. They are shown as separate lists that
 * name their source, never on our map (Google only allows its own map), and are never stored.
 */
import type { MorePlace, PlaceGroup } from "@vahro/core/api";
import type { LatLng } from "@vahro/core/engine/types";
import { getJson } from "./http";
import { key, spend } from "./keys";

export type MoreKind = "hotel" | "food";
const TIMEOUT = 8_000;
const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" · ");

async function google(at: LatLng, kind: MoreKind): Promise<PlaceGroup | null> {
  const k = key("GOOGLE_MAPS_API_KEY");
  if (!k) return null;
  spend("Google Places");
  const { places = [] } = await getJson<{ places?: { id: string; displayName?: { text: string }; shortFormattedAddress?: string; googleMapsUri?: string; primaryTypeDisplayName?: { text: string } }[] }>("https://places.googleapis.com/v1/places:searchNearby", {
    method: "POST",
    // Only these fields are asked for: more of them cost more.
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": k, "X-Goog-FieldMask": "places.id,places.displayName,places.shortFormattedAddress,places.googleMapsUri,places.primaryTypeDisplayName" },
    body: JSON.stringify({ includedTypes: [kind === "hotel" ? "lodging" : "restaurant"], maxResultCount: 20, languageCode: "en", locationRestriction: { circle: { center: { latitude: at[0], longitude: at[1] }, radius: 6000 } } }),
  }, 0, TIMEOUT);
  return { source: "Google Maps", places: places.flatMap((p): MorePlace[] => p.displayName && p.googleMapsUri ? [{ id: p.id, name: p.displayName.text, detail: join(p.primaryTypeDisplayName?.text, p.shortFormattedAddress), url: p.googleMapsUri }] : []) };
}

async function foursquare(at: LatLng, kind: MoreKind): Promise<PlaceGroup | null> {
  const k = key("FOURSQUARE_API_KEY");
  if (!k) return null;
  spend("Foursquare");
  const q = new URLSearchParams({ query: kind === "hotel" ? "hotel" : "restaurant", ll: at.map((n) => n.toFixed(4)).join(","), radius: "6000", limit: "20", fields: "fsq_place_id,name,categories,location" });
  const { results } = await getJson<{ results: { fsq_place_id: string; name: string; categories?: { name: string }[]; location?: { formatted_address?: string } }[] }>(`https://places-api.foursquare.com/places/search?${q}`, {
    headers: { Authorization: `Bearer ${k}`, "X-Places-Api-Version": "2025-06-17" },
  }, 0, TIMEOUT);
  return { source: "Powered by Foursquare", places: results.map((p) => ({ id: p.fsq_place_id, name: p.name, detail: join(p.categories?.[0]?.name, p.location?.formatted_address), url: `https://foursquare.com/v/${encodeURIComponent(p.fsq_place_id)}` })) };
}

async function mappls(at: LatLng, kind: MoreKind): Promise<PlaceGroup | null> {
  const k = key("MAPPLS_API_KEY");
  if (!k) return null;
  spend("Mappls");
  const q = new URLSearchParams({ keywords: kind === "hotel" ? "hotel" : "restaurant", refLocation: at.map((n) => n.toFixed(5)).join(","), radius: "6000", region: "IND", access_token: k });
  const { suggestedLocations = [] } = await getJson<{ suggestedLocations?: { eLoc: string; placeName: string; placeAddress?: string }[] }>(`https://search.mappls.com/search/places/nearby/json?${q}`, undefined, 0, TIMEOUT);
  return { source: "Mappls", places: suggestedLocations.map((p) => ({ id: p.eLoc, name: p.placeName, detail: p.placeAddress ?? "", url: `https://mappls.com/${encodeURIComponent(p.eLoc)}` })) };
}

/** One slow or broken service does not hide the others. */
export async function morePlaces(at: LatLng, kind: MoreKind): Promise<PlaceGroup[]> {
  const answers = await Promise.allSettled([google(at, kind), foursquare(at, kind), mappls(at, kind)]);
  return answers.flatMap((a) => {
    if (a.status === "rejected") console.error(`More places: ${a.reason}`);
    return a.status === "fulfilled" && a.value?.places.length ? [a.value] : [];
  });
}
