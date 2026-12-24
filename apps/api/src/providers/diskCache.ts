/** Small file cache, so place data survives restarts and busy hours of the free map servers. */
import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../../.cache/", import.meta.url));
const file = (key: string) => dir + createHash("sha256").update(key).digest("hex").slice(0, 32) + ".json";

export async function readCache<T>(key: string, maxAge: number): Promise<T | null> {
  try {
    const path = file(key);
    if (Date.now() - (await stat(path)).mtimeMs > maxAge) return null;
    return JSON.parse(await readFile(path, "utf8")) as T;
  } catch {
    return null; // not saved yet, or unreadable
  }
}

export async function writeCache(key: string, value: unknown) {
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(file(key), JSON.stringify(value));
  } catch (e) {
    console.error("Could not save map data:", e);
  }
}
