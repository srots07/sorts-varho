/** Shared fetch with a cache and timeout. Every outside call goes through here. */
const UA = { "User-Agent": "sorts-vahro-dev/0.1" };
const cache = new Map<string, { at: number; value: unknown }>();
/** The server answered, but with an error. `retryAfter` is in milliseconds, when it gave one. */
export class HttpError extends Error {
  constructor(message: string, readonly status: number, readonly retryAfter: number) { super(message); }
}
export const HOUR = 3_600_000;

export async function getJson<T>(url: string, init?: RequestInit, ttl = HOUR, timeout = 30_000): Promise<T> {
  const key = `${init?.method ?? "GET"}:${url}:${init?.body ?? ""}`;
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.at < ttl) return hit.value as T;
  const res = await fetch(url, { ...init, headers: { ...UA, ...init?.headers }, signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new HttpError(`${new URL(url).host} returned ${res.status}`, res.status, (Number(res.headers.get("retry-after")) || 0) * 1000);
  const value = (await res.json()) as T;
  if (!ttl) return value; // kept by the caller, or not wanted again
  if (cache.size > 300) {
    for (const [k, v] of cache) if (now - v.at >= ttl) cache.delete(k);
    if (cache.size > 300) cache.delete(cache.keys().next().value!);
  }
  cache.set(key, { at: now, value });
  return value;
}

