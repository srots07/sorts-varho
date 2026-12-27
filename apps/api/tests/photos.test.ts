import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { GUIDES } from "@vahro/core/data/explore";
import { bigPhotoFile, photoFile } from "@vahro/core/data/photoCredits";

it("has a small and a large picture for every destination", () => {
  for (const g of GUIDES) for (const f of [photoFile(g.name), bigPhotoFile(g.name), ...[".webp", "-phone.webp"].map((end) => bigPhotoFile(g.name)?.replace(".jpg", end))]) expect(existsSync(new URL(`../../web/public/${f}`, import.meta.url)), `${f}`).toBe(true);
});
