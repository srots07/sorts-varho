/** What the trip map and the live map share. */
import type * as MapLibre from "maplibre-gl";

export const STREETS = "https://tiles.openfreemap.org/styles/liberty";

/** The bundler moves files, so the map has to be told where its worker is. Without it no streets or route are drawn. */
export async function loadMap() {
  const ml = await import("maplibre-gl");
  ml.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
  return ml;
}

/**
 * OpenStreetMap does not draw India's borders as Indian law requires, so no border lines or
 * country and state names are shown. A licensed Indian map can bring them back.
 */
export const noBorders: MapLibre.TransformStyleFunction = (_, next) => ({
  ...next,
  layers: next.layers.filter((l) => !("source-layer" in l && (l["source-layer"] === "boundary" || /country|state/.test(l.id)))),
});

export function toBounds(ml: typeof MapLibre, coords: [number, number][]) {
  const b = new ml.LngLatBounds();
  for (const [lat, lng] of coords) b.extend([lng, lat]);
  return b;
}

export function addRoute(map: MapLibre.Map, coords: [number, number][]) {
  if (map.getSource("route")) return;
  map.addSource("route", {
    type: "geojson",
    data: {
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: coords.map(([lat, lng]) => [lng, lat]) },
    },
  });
  map.addLayer({
    id: "route-outline",
    type: "line",
    source: "route",
    layout: { "line-join": "round", "line-cap": "round" },
    paint: { "line-color": "#ffffff", "line-width": 9, "line-opacity": 0.9 },
  });
  map.addLayer({
    id: "route-line",
    type: "line",
    source: "route",
    layout: { "line-join": "round", "line-cap": "round" },
    paint: { "line-color": "#1a63f0", "line-width": 5 },
  });
}
