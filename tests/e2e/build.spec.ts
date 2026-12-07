import { expect, test } from "@playwright/test";
import { checkBuild } from "../helpers/build";

test.skip(!process.env.E2E_PREVIEW, "reads the build: run `just test-e2e`");

test("every built page: language, translations, sitemap, social image", () => {
  const { pages, problems } = checkBuild("dist");
  expect(problems).toEqual([]);
  // Every page that is not an entry or a project exists in both languages.
  for (const path of pages.keys()) {
    if (path === "/404" || path.startsWith("/it") || /^\/(column\/\w+|art)\/./.test(path)) continue;
    expect([...pages.keys()]).toContain(path === "/" ? "/it" : `/it${path}`);
  }
  expect([...pages.keys()].filter((path) => path.includes("guide"))).toEqual([]);
});
