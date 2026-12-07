import { expect, test } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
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

// Every address the site had before the redesign still leads somewhere.
test("old addresses: each is a page or redirects to one; the slides are served", () => {
  const { pages, redirects } = checkBuild("dist");
  const old = readFileSync("tests/fixtures/old-urls.txt", "utf8").trim().split("\n");
  const lost = old.filter((path) => {
    const page = path === "/404.html" ? "/404" : path;
    return !pages.has(redirects.get(page) ?? page);
  });
  expect(lost).toEqual([]);
  expect(existsSync("dist/assets/slides/European-OpenSource_open-code-shared-future.pdf")).toBe(
    true
  );
});
