import { readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { expect, it } from "vitest";
import { EXTENSIONS, hasGps, MAX_SIDE } from "../../scripts/content/images.mjs";

it("no source image says where it was taken or is larger than the limit", async () => {
  const files = readdirSync("src/assets", { recursive: true, encoding: "utf8" }).filter((file) =>
    EXTENSIONS.some((extension) => file.toLowerCase().endsWith(extension))
  );
  expect(files.length).toBeGreaterThan(0);
  const bad = [];
  for (const file of files) {
    const path = join("src/assets", file);
    const { width, height } = await sharp(path).metadata();
    if ((await hasGps(path)) || Math.max(width, height) > MAX_SIDE) bad.push(file);
  }
  expect(bad).toEqual([]);
});
