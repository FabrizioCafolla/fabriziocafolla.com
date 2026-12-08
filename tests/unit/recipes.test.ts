import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { parse } from "yaml";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hasGps } from "../../scripts/content/images.mjs";
import { talkSchema, techProjectSchema } from "../../src/utils/content-schemas";

let root: string;
let image: string;

const run = (...args: string[]) =>
  execFileSync("node", ["scripts/content/new.mjs", ...args], {
    env: { ...process.env, CONTENT_ROOT: root },
    encoding: "utf8",
    stdio: "pipe",
  });
const read = (path: string) => readFileSync(join(root, path), "utf8");
const tree = () => readdirSync(root, { recursive: true }).sort();

/** A picture of the given size that says where it was taken. */
const picture = (path: string, width = 60, height = 40) =>
  sharp({ create: { width, height, channels: 3, background: "#888" } })
    .withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 28/1 0/1" } })
    .jpeg()
    .toFile(path);

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "content-"));
  image = join(root, "Città Alta.jpg");
  await picture(image);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe.each([
  ["article", "content/column/en/a-slug.mdx", "kind: article"],
  ["story", "content/column/en/a-slug.mdx", "kind: story"],
  ["poem", "content/column/en/a-slug.mdx", "kind: poem"],
  ["page", "content/pages/en/a-slug.mdx", 'title: "A slug"'],
])("%s", (command, path, expected) => {
  it("creates a draft, the same for the same arguments, once", () => {
    run(command, "a-slug", "--date", "2026-01-02");
    const first = read(path);
    expect(first).toContain(expected);
    expect(first).toContain("draft: true");
    expect(() => run(command, "a-slug")).toThrow("already exists");
    expect(read(path)).toBe(first);
    rmSync(join(root, path));
    run(command, "a-slug", "--date", "2026-01-02");
    expect(read(path)).toBe(first);
  });

  it("writes nothing on an invalid slug", () => {
    const before = tree();
    expect(() => run(command, "Not A Slug")).toThrow("invalid slug");
    expect(tree()).toEqual(before);
  });
});

describe.each([
  ["talk", "content/talks/2026-01-02-a-slug.yaml", talkSchema],
  ["tech-project", "content/tech-projects/a-slug.yaml", techProjectSchema],
])("%s", (command, path, schema) => {
  it("creates a draft that matches its schema, once", () => {
    run(command, "a-slug", "--date", "2026-01-02");
    expect(schema.parse(parse(read(path))).draft).toBe(true);
    expect(() => run(command, "a-slug", "--date", "2026-01-02")).toThrow("already exists");
    expect(() => run(command, "Not A Slug")).toThrow("invalid slug");
  });
});

describe("photo, project, block, translate, component", () => {
  const photo = () => run("photo", image, "Bergamo", "2026", "Città");

  it("saves the image resized and without its metadata, and writes the entry", async () => {
    await picture(image, 4000, 2000);
    expect(await hasGps(image)).toBe(true);
    photo();
    const saved = join(root, "public/assets/img/photos/wayfarer/citta-alta.jpg");
    expect(await sharp(saved).metadata()).toMatchObject({ width: 3000, height: 1500 });
    expect(await hasGps(saved)).toBe(false);
    expect(existsSync(saved.replace(".jpg", ".2400w.avif"))).toBe(true);
    expect(read("content/photos/citta-alta.yaml")).toBe(
      "image: /assets/img/photos/wayfarer/citta-alta.jpg\ntitle: Città\nplace: Bergamo\nyear: 2026\ndraft: true\n"
    );
    expect(photo).toThrow("already exists");
  });

  it("saves a photograph of a project in its folder", () => {
    photo();
    run("project", "walks");
    const other = join(root, "ridge.jpg");
    copyFileSync(image, other);
    run("photo", other, "Bergamo", "2026", "", "walks");
    expect(existsSync(join(root, "public/assets/img/photos/walks/ridge.jpg"))).toBe(true);
    expect(read("content/photos/ridge.yaml")).toContain(
      "image: /assets/img/photos/walks/ridge.jpg"
    );
  });

  it("writes nothing for a bad year or an unknown project", () => {
    const before = tree();
    expect(() => run("photo", image, "Bergamo", "26")).toThrow("invalid year");
    expect(() => run("photo", image, "Bergamo", "2026", "", "nope")).toThrow("does not exist");
    expect(tree()).toEqual(before);
  });

  it("adds an image to an article, only to one that exists", async () => {
    expect(() => run("image", "a-slug", image)).toThrow("no article or page");
    expect(() => run("cover", "a-slug", image)).toThrow("no article or page");
    run("article", "a-slug");
    expect(run("image", "a-slug", image)).toContain("(/assets/img/posts/a-slug/citta-alta.jpg)");
    expect(await hasGps(join(root, "public/assets/img/posts/a-slug/citta-alta.jpg"))).toBe(false);
    expect(() => run("image", "a-slug", image)).toThrow("already exists");
  });

  it("creates a project and appends blocks to it", () => {
    photo();
    run("project", "walks");
    run("block", "walks", "pair", "citta-alta", "citta-alta");
    run("block", "walks", "text");
    const project = read("content/projects/walks.yaml");
    expect(project).toContain("cover: citta-alta");
    expect(project).toContain("type: pair");
    expect(project).toContain("Text to write");
    expect(() => run("project", "walks")).toThrow("already exists");
    expect(() => run("block", "walks", "image", "nope")).toThrow("does not exist");
    expect(() => run("block", "walks", "pair", "citta-alta")).toThrow("takes 2");
    expect(read("content/projects/walks.yaml")).toBe(project);
  });

  it("translates an entry without touching the English one", () => {
    run("article", "a-slug", "--date", "2026-01-02");
    const english = read("content/column/en/a-slug.mdx");
    run("translate", "column/a-slug");
    expect(read("content/column/it/a-slug.mdx")).toBe(english);
    expect(read("content/column/en/a-slug.mdx")).toBe(english);
    expect(() => run("translate", "column/a-slug")).toThrow("already exists");
    expect(() => run("translate", "column/missing")).toThrow("does not exist");
  });

  it("adds commented Italian lines to a project, once", () => {
    photo();
    run("project", "walks");
    run("translate", "projects/walks");
    expect(read("content/projects/walks.yaml")).toContain('  # it: "Walks"');
    expect(() => run("translate", "projects/walks")).toThrow("nothing left");
  });

  it("creates a component with its test and refuses an existing name", () => {
    run("component", "PhotoStrip");
    expect(read("components/PhotoStrip.astro")).toContain('"photo-strip"');
    expect(existsSync(join(root, "components/PhotoStrip.test.ts"))).toBe(true);
    expect(() => run("component", "PhotoStrip")).toThrow("already exists");
    expect(() => run("component", "photo")).toThrow("invalid name");
  });
});
