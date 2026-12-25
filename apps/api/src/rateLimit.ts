/** Limits how often one visitor can call the backend, so nobody can use up the map services for everyone. Public site only. */
import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context, MiddlewareHandler } from "hono";

const MINUTE = 60_000;
const seen = new Map<string, { from: number; n: number }>();

/** Behind a hosting company every visitor seems to come from its proxy; CLIENT_IP_HEADER names the header with the real address. */
function visitor(c: Context) {
  const header = process.env.CLIENT_IP_HEADER;
  const real = (header && c.req.header(header)) || (header && c.req.header("x-forwarded-for")?.split(",").at(-1)?.trim());
  if (real) return real;
  try { return getConnInfo(c).remote.address ?? "unknown"; } catch { return "unknown"; }
}

export const limit = (perMinute: number): MiddlewareHandler => async (c, next) => {
  if (process.env.NODE_ENV !== "production") return next();
  const now = Date.now(), id = `${c.req.path} ${visitor(c)}`;
  if (seen.size > 5000) for (const [k, v] of seen) if (now - v.from > MINUTE) seen.delete(k);
  let entry = seen.get(id);
  if (!entry || now - entry.from > MINUTE) seen.set(id, entry = { from: now, n: 0 });
  if (++entry.n > perMinute) {
    c.header("Retry-After", String(Math.ceil((entry.from + MINUTE - now) / 1000)));
    return c.json({ error: "Too many requests. Please wait a minute and try again." }, 429);
  }
  return next();
};
