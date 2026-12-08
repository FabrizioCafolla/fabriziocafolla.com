import { describe, expect, it } from "vitest";
import app from "../../src/configs/app.json";
import labels from "../../src/configs/labels.json";

const leaves = (value: object, prefix = ""): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === "string" ? [prefix + key] : leaves(child, `${prefix}${key}.`)
  );

describe("interface labels", () => {
  it("every English site label has its Italian one", () => {
    expect(Object.keys(labels.it).sort()).toEqual(Object.keys(labels.en).sort());
    expect(Object.values(labels.it).every(Boolean)).toBe(true);
  });

  it("walle strings are set for Italian", () => {
    expect(leaves(app.i18n.locales.it.labels)).toContain("language.nav");
  });
});
