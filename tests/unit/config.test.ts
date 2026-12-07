import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { appSchema, themeSchema } from "../../src/@walle/config/schema";

const read = (name: string) => JSON.parse(readFileSync(`src/configs/${name}.json`, "utf8"));

describe("site configuration", () => {
  it("app.json is valid", () => {
    expect(appSchema.safeParse(read("app")).error).toBeUndefined();
  });

  it("theme.json is valid", () => {
    expect(themeSchema.safeParse(read("theme")).error).toBeUndefined();
  });
});
