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

const shape = (lines: [number, number][][]) => ({
  type: "FeatureCollection" as const,
  features: lines.map((l) => ({ type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: l.map(([lat, lng]) => [lng, lat]) } })),
});
/** The flight, as a dashed line between the two airports. */
export function addAir(map: MapLibre.Map, line: [number, number][]) {
  if (map.getSource("air")) return;
  map.addSource("air", { type: "geojson", data: shape([line]) });
  map.addLayer({ id: "air-line", type: "line", source: "air", paint: { "line-color": "#0277bd", "line-width": 3.5, "line-dasharray": [2, 1.6] } });
}
/** Boats, as a dashed line over the water. */
export function addBoats(map: MapLibre.Map, lines: [number, number][][]) {
  if (map.getSource("boats")) return;
  map.addSource("boats", { type: "geojson", data: shape(lines) });
  map.addLayer({ id: "boats-line", type: "line", source: "boats", paint: { "line-color": "#00796b", "line-width": 4, "line-dasharray": [1.6, 1.2] } });
}
export function setLines(map: MapLibre.Map, id: "route" | "others" | "boats", lines: [number, number][][]) {
  (map.getSource(id) as MapLibre.GeoJSONSource | undefined)?.setData(shape(lines));
}

/** Roads the traveller could take instead, under the blue one. */
export function addOthers(map: MapLibre.Map, lines: [number, number][][]) {
  if (map.getSource("others")) return;
  map.addSource("others", { type: "geojson", data: shape(lines) });
  const layout = { "line-join": "round", "line-cap": "round" } as const;
  map.addLayer({ id: "others-outline", type: "line", source: "others", layout, paint: { "line-color": "#ffffff", "line-width": 8, "line-opacity": 0.9 } });
  map.addLayer({ id: "others-line", type: "line", source: "others", layout, paint: { "line-color": "#7d8da3", "line-width": 4.5 } });
}

export function addRoute(map: MapLibre.Map, lines: [number, number][][]) {
  if (map.getSource("route")) return;
  map.addSource("route", {
    type: "geojson",
    data: shape(lines),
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
