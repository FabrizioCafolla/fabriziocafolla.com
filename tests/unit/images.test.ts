import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { expect, it } from "vitest";
import {
  hasGps,
  listImages,
  MAX_SIDE,
  metadataOf,
  socialOf,
  stripMetadata,
  variantsOf,
} from "../../scripts/content/images.mjs";

const files = (folder: string) =>
  readdirSync(folder, { recursive: true, encoding: "utf8" }).map((file) => join(folder, file));

it("no published image carries metadata", async () => {
  const images = files("public").filter((file) => /\.(jpe?g|png|webp|avif)$/i.test(file));
  expect(images.length).toBeGreaterThan(0);
  const bad = [];
  for (const file of images) {
    const found = await metadataOf(file);
    if (found.length || (await hasGps(file))) bad.push(`${file}: ${found.join(", ")}`);
  }
  expect(bad).toEqual([]);
}, 60_000);

it("every content image is within the limit and has its versions, and no others", async () => {
  const { originals, variants } = listImages("public/assets/img");
  expect(originals.length).toBeGreaterThan(0);
  const wanted: string[] = [];
  for (const file of originals) {
    const { width, height } = await sharp(file).metadata();
    expect(Math.max(width, height), file).toBeLessThanOrEqual(MAX_SIDE);
    wanted.push(...variantsOf(file, width).map((variant: { file: string }) => variant.file));
    if (/\/cover\.\w+$/.test(file)) wanted.push(socialOf(file));
  }
  // A difference means `just images` was not run.
  expect([...variants].sort()).toEqual(wanted.sort());
});

it("the portrait is round: nothing is drawn outside the circle", async () => {
  const { data, info } = await sharp("public/assets/img/profile.webp")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const radius = info.width / 2;
  let outside = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (Math.hypot(x - radius, y - radius) > radius + 2 && data[(y * info.width + x) * 4 + 3] > 8)
        outside += 1;
  expect(outside).toBe(0);
});

it("every image named by the content exists", () => {
  const missing = files("src/content")
    .filter((file) => /\.(ya?ml|mdx?)$/.test(file))
    .flatMap((file) => readFileSync(file, "utf8").match(/\/assets\/img\/[^\s)"']+/g) ?? [])
    .filter((address) => !existsSync(join("public", address)));
  expect(missing).toEqual([]);
});

it("removes metadata without encoding the image again", async () => {
  const folder = mkdtempSync(join(tmpdir(), "strip-"));
  try {
    for (const format of ["jpeg", "png", "webp"] as const) {
      const file = join(folder, `a.${format}`);
      await sharp({ create: { width: 40, height: 30, channels: 3, background: "#383" } })
        .withExif({ IFD0: { Artist: "x" } })
        .toFormat(format)
        .toFile(file);
      const copy = `${file}.before`;
      copyFileSync(file, copy);
      expect(await stripMetadata(file), format).toBe(true);
      expect(await metadataOf(file), format).toEqual([]);
      const pixels = (path: string) => sharp(path).raw().toBuffer();
      expect((await pixels(file)).equals(await pixels(copy)), format).toBe(true);
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
