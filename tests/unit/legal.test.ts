import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const read = (lang: string, file: string) => {
  const [, head, body] = readFileSync(`src/content/legal/${lang}/${file}`, "utf8").split(/^---$/m);
  return { data: parse(head), sections: body.match(/^## \d+\./gm) };
};

describe("legal documents", () => {
  const italian = readdirSync("src/content/legal/it").sort();

  it("has the three documents in both languages", () => {
    const documents = ["cookie-policy.md", "privacy-policy.md", "terms-and-conditions.md"];
    expect(italian).toEqual(documents);
    expect(readdirSync("src/content/legal/en").sort()).toEqual(documents);
  });

  it.each(italian)("%s: the English text derives from the current Italian one", (file) => {
    const source = read("it", file);
    const translation = read("en", file);
    expect(translation.data.sourceDate, `en/${file} is out of date`).toBe(source.data.date);
    expect(translation.data.date).toBe(source.data.date);
    expect(translation.sections).toEqual(source.sections);
  });
});
