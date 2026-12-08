import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkBuild } from "../helpers/build";

// Published test entries, built into a folder of their own and removed at the end.
const ROOT = ".test-content/pages";
const DIST = `${ROOT}/dist`;
const env = {
  ...process.env,
  CONTENT_ROOT: ROOT,
  CONTENT_DIR: `${ROOT}/content`,
  PUBLIC_DIR: `${ROOT}/public`,
};
const run = (command: string, args: string[]) =>
  execFileSync(command, args, { env, encoding: "utf8", stdio: "pipe" });
const create = (...args: string[]) => run("node", ["scripts/content/new.mjs", ...args]);
const edit = (path: string, change: (_text: string) => string) =>
  writeFileSync(`${ROOT}/content/${path}`, change(readFileSync(`${ROOT}/content/${path}`, "utf8")));
const publish = (path: string, body?: string) =>
  edit(path, (text) => {
    const out = text.replace("draft: true", "draft: false");
    return body ? out.replace("Text to write.", body) : out;
  });

const POEM = `The first line of the first stanza,
and the second one
and a third.

A second stanza begins here,
and ends here.`;

let pages: Map<string, string>;
let problems: string[];
const html = (path: string) => pages.get(path) ?? "";
// The page without the full screen viewer, which has a caption and an image of its own.
const content = (path: string) => html(path).replace(/<dialog\b[\s\S]*?<\/dialog>/g, "");

beforeAll(() => {
  rmSync(ROOT, { recursive: true, force: true });
  mkdirSync(ROOT, { recursive: true });
  cpSync("public", `${ROOT}/public`, {
    recursive: true,
    filter: (file) => !file.endsWith(".DS_Store"),
  });
  const photo = (name: string) => {
    copyFileSync("public/assets/img/photos/wayfarer/sand.jpg", `${ROOT}/${name}.jpg`);
    return `${ROOT}/${name}.jpg`;
  };
  create("photo", photo("first"), "Marocco", "2024");
  create("project", "walks", "first");
  create("photo", photo("second"), "Utrecht", "2026", "", "walks");
  edit("photos/first.yaml", (text) => text.replace("draft:", "project: walks\ndraft:"));
  create("block", "walks", "pair", "first", "second");
  create("block", "walks", "text");
  create("block", "walks", "side", "second");
  ["photos/first.yaml", "photos/second.yaml", "projects/walks.yaml"].forEach((path) =>
    publish(path)
  );

  create("poem", "a-poem");
  publish("column/en/a-poem.mdx", POEM);
  create("story", "a-story");
  publish("column/en/a-story.mdx", "## A part\n\nText.");
  create("article", "translated");
  create("translate", "column/translated");
  publish("column/en/translated.mdx");
  publish("column/it/translated.mdx");
  create("article", "english-only");
  publish("column/en/english-only.mdx");
  // An article with a cover in its frontmatter and a second image in its body.
  create("article", "illustrated");
  create("image", "illustrated", photo("cover"));
  create("image", "illustrated", photo("detail"));
  const asset = "/assets/img/posts/illustrated";
  publish("column/en/illustrated.mdx", `![A detail](${asset}/detail.jpg)`);
  edit("column/en/illustrated.mdx", (text) =>
    text.replace("draft: false", `image: ${asset}/cover.jpg\ndraft: false`)
  );
  create("article", "unfinished");
  create("project", "unfinished-project", "first");

  run("yarn", ["astro", "build", "--force", "--outDir", DIST]);
  ({ pages, problems } = checkBuild(DIST));
}, 180_000);

afterAll(() => rmSync(".test-content", { recursive: true, force: true }));

describe("a build with published writings and a new project", () => {
  it("has language, translations, sitemap and social image right on every page", () => {
    expect(problems).toEqual([]);
    expect(pages.has("/it/column/life-and-tech/translated")).toBe(true);
    expect(pages.has("/it/column/life-and-tech/english-only")).toBe(false);
    expect(html("/column/life-and-tech/translated")).toContain('hreflang="it-IT"');
  });

  it("leaves drafts out of pages, lists and sitemap", () => {
    expect([...pages.keys()].filter((path) => path.includes("unfinished"))).toEqual([]);
    const everything = [...pages.values(), readFileSync(`${DIST}/sitemap-0.xml`, "utf8")];
    expect(everything.filter((text) => text.includes("unfinished"))).toEqual([]);
  });

  it("opens the art column with the first writing", () => {
    expect(pages.has("/column/art")).toBe(true);
    expect(html("/art")).toContain('href="/column/art"');
  });

  it("marks what is English only in the Italian lists", () => {
    expect(pages.has("/it/art/walks")).toBe(false);
    expect(html("/it/art")).toContain('href="/art/walks"');
    expect(html("/it/art")).not.toContain('href="/it/art/walks"');
    expect(html("/it/column/life-and-tech")).toContain('href="/column/life-and-tech/english-only"');
    expect(html("/it/column/life-and-tech")).toContain(
      'href="/it/column/life-and-tech/translated"'
    );
  });

  it("builds the page of a new project, with its facts and a caption per photograph", () => {
    const page = html("/art/walks");
    expect(page).toContain("2 photographs, 2024–2026");
    expect(page).toContain("Utrecht, Marocco");
    for (const block of ["b-image", "b-pair", "b-text", "b-side"]) expect(page).toContain(block);
    expect(content("/art/walks").match(/<figcaption/g)).toHaveLength(4);
  });

  it("optimises the cover and the body images of an article", () => {
    const images = content("/column/life-and-tech/illustrated").match(/<img\b[^>]*>/g) ?? [];
    expect(images).toHaveLength(2);
    expect(images[0]).toContain('loading="eager"');
    expect(images[1]).toContain('loading="lazy"');
    for (const image of images) expect(image).toMatch(/ width="\d+" height="\d+"/);
    expect(html("/column/life-and-tech/illustrated")).toContain('type="image/avif"');
  });

  it("gives a story the article layout without contents or reading time", () => {
    const story = html("/column/art/a-story");
    expect(story).toContain("entry-head");
    expect(story).not.toContain('class="contents"');
    expect(story).not.toContain("min read");
  });

  it("shows lines and stanzas of a poem as written, and filters poems", async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.route("**/*", (route) => {
        const path = join(DIST, new URL(route.request().url()).pathname);
        const file = [path, join(path, "index.html")].find(
          (candidate) => existsSync(candidate) && statSync(candidate).isFile()
        );
        return file ? route.fulfill({ path: resolve(file) }) : route.abort();
      });
      await page.goto("http://site.test/column/art/a-poem");
      expect(await page.locator(".verses").innerText()).toBe(POEM);
      await page.goto("http://site.test/column/art");
      await page.getByRole("button", { name: "Poems" }).click();
      const shown = page.locator("[data-kind]").filter({ visible: true });
      expect(await shown.count()).toBe(1);
      expect(await shown.getAttribute("data-kind")).toBe("poem");
    } finally {
      await browser.close();
    }
  }, 60_000);
});
