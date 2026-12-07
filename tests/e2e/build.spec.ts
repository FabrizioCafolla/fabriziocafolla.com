import { expect, test } from "@playwright/test";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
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

// 500 KB is about a second of download on a mid mobile connection, and above what a 1600 px
// photograph needs at the quality the build uses: a heavier file was not optimised.
const MAX_IMAGE = 500 * 1024;

test("every image is responsive, sized and light", () => {
  const files = readdirSync("dist", { recursive: true, encoding: "utf8" });
  const heavy = files.filter(
    (file) =>
      /\.(avif|webp|jpe?g|png|gif)$/i.test(file) && statSync(`dist/${file}`).size > MAX_IMAGE
  );
  expect(heavy).toEqual([]);

  const { pages } = checkBuild("dist");
  let images = 0;
  const bad: string[] = [];
  for (const [path, html] of pages) {
    for (const [tag] of html.matchAll(/<img\b[^>]*\ssrc="[^"]+"[^>]*>/g)) {
      images += 1;
      const missing = ["srcset", "width", "height"].filter((name) => !tag.includes(` ${name}="`));
      if (missing.length) bad.push(`${path}: no ${missing.join(", ")} in ${tag}`);
    }
  }
  expect(images).toBeGreaterThan(0);
  expect(bad).toEqual([]);
});

test("every linked icon is a file of the build", () => {
  const { pages } = checkBuild("dist");
  const icons = [
    ...(pages.get("/") ?? "").matchAll(/<link rel="(?:apple-touch-)?icon"[^>]*>/g),
  ].map(([tag]) => /href="([^"]+)"/.exec(tag)?.[1]);
  const manifest = JSON.parse(readFileSync("dist/manifest.webmanifest", "utf8"));
  for (const href of [...icons, ...manifest.icons.map((icon: { src: string }) => icon.src)])
    expect(href && existsSync(`dist${href}`), href).toBe(true);
});

test("rights are stated: footer, structured data, mining reservation, training crawlers", () => {
  const { pages } = checkBuild("dist");
  for (const [path, html] of pages) {
    const notice = path === "/it" || path.startsWith("/it/") ? "Tutti i diritti" : "All rights";
    expect(html, path).toMatch(new RegExp(`© \\d{4} Fabrizio Cafolla\\. ${notice}`));
    expect(html, path).toContain('<meta name="tdm-reservation" content="1">');
    expect(html, path).toContain('"copyrightHolder"');
  }
  expect(pages.get("/art/wayfarer")).toContain('"ImageObject"');
  expect(JSON.parse(readFileSync("dist/.well-known/tdmrep.json", "utf8"))).toEqual([
    { location: "/", "tdm-reservation": 1 },
  ]);
  const robots = readFileSync("dist/robots.txt", "utf8");
  expect(robots).toContain("User-agent: GPTBot");
  expect(robots).toContain("User-agent: *\nAllow: /");
});
