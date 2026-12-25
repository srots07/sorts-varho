/** "Your location" as a starting place: a name people can read, then the position, such as "Indiranagar, Bengaluru @12.978,77.641". */
const AT = /\s*@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)$/;

/** Three decimals is about 100 m: exact enough for a trip, but not the visitor's door. */
export const placeWithSpot = (name: string, lat: number, lng: number) => `${name.slice(0, 50)} @${lat.toFixed(3)},${lng.toFixed(3)}`;
export const placeName = (text: string) => text.replace(AT, "");
export function spotOf(text: string): { name: string; lat: number; lng: number } | null {
  const m = AT.exec(text);
  return m && { name: placeName(text) || "Your location", lat: Number(m[1]), lng: Number(m[2]) };
}
