import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The colours of the design system: nothing else may appear in the theme or in the site styles.
const PALETTE = new Set([
  "#ffffff",
  "#09100f",
  "#2e8b7a",
  "#287062",
  "#4a4a4a",
  "#6b6b6b",
  "#767676",
  "#cfcfcf",
  "#e8e8e8",
  "#f3f3f3",
]);
const files = ["components", "layouts", "pages", "styles", "configs"].flatMap((folder) =>
  readdirSync(join("src", folder), { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(astro|css|json)$/.test(file))
    .map((file) => join("src", folder, file))
);
const theme = JSON.parse(readFileSync("src/configs/theme.json", "utf8"));

describe("theme", () => {
  it("uses only the colours of the design system", () => {
    const found = files.flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g)]
        .map(([color]) => color.toLowerCase())
        .filter((color) => !PALETTE.has(color))
        .map((color) => `${file}: ${color}`)
    );
    expect(found).toEqual([]);
  });

  it("has no radius, no shadow, Michelangelus and one monospace family", () => {
    expect(Object.values(theme.radii)).toEqual(["0", "0", "0"]);
    expect(Object.values(theme.shadow)).toEqual(["none", "none", "none"]);
    expect(theme.typography.fontFamilyBase).toMatch(/^Michelangelus/);
    expect(theme.typography.fontFamilyHeading).toMatch(/^Michelangelus/);
    expect(theme.typography.fonts.map((font: { name: string }) => font.name)).toEqual([
      "IBM Plex Mono",
    ]);
    expect(theme.typography.fonts[0].preload).toBe(false);
  });
});
