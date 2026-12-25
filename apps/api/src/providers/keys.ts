/** Keys of outside services, from .env.local. A service without its key is simply left out. */
export type KeyName = "OPENCHARGEMAP_API_KEY" | "GOOGLE_MAPS_API_KEY" | "FOURSQUARE_API_KEY" | "MAPPLS_API_KEY" | "DATA_GOV_IN_API_KEY" | "IMD_API_KEY";
export const key = (name: KeyName) => process.env[name]?.trim()
  // Some guides write this one with more underscores.
  || (name === "OPENCHARGEMAP_API_KEY" && process.env.OPEN_CHARGE_MAP_API_KEY?.trim()) || null;

/** Google, Foursquare and Mappls can cost money, so each gets a daily limit (PAID_CALLS_PER_DAY). */
let day = "";
const used = new Map<string, number>();
export function spend(service: string) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; used.clear(); }
  const n = (used.get(service) ?? 0) + 1;
  if (n > Number(process.env.PAID_CALLS_PER_DAY || 200)) throw new Error(`${service}: today's limit of calls is used up`);
  used.set(service, n);
}
