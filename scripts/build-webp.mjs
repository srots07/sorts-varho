/** "node scripts/build-webp.mjs": makes the light WebP copies the website shows. Run it again after changing a guide-*.jpg, a *-bg.jpg or the logo. */
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const dir = new URL("../apps/web/public/", import.meta.url);
const file = (name) => fileURLToPath(new URL(name, dir));
const make = (from, to, width, quality = 66) =>
  sharp(file(from)).resize({ width, withoutEnlargement: true }).webp({ quality })
    .toFile(file(to));

for (const f of readdirSync(dir)) {
  if (/^guide-.*\.jpg$/.test(f)) {
    await make(f, f.replace(".jpg", ".webp"), 1600);
    await make(f, f.replace(".jpg", "-phone.webp"), 1080);
  }
  if (/-bg\.jpg$/.test(f)) await make(f, f.replace(".jpg", ".webp"), 1920);
}
await make("logo.png", "logo.webp", 256, 88);
await make("wordmark.png", "wordmark.webp", 857, 88);
