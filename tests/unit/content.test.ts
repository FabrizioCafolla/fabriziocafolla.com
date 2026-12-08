import { readdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { z } from "astro/zod";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { photoFolder } from "../../scripts/content/images.mjs";
import {
  assertReferences,
  hasItalian,
  isPublished,
  type ProjectData,
} from "../../src/utils/content";
import * as schemas from "../../src/utils/content-schemas";

const reference = () => z.string();
const photo = schemas.photoSchema(reference);
const project = schemas.projectSchema(reference);

// CONTENT_DIR lets the recipe tests validate content written in a temporary folder.
const root = process.env.CONTENT_DIR ?? "src/content";

function load(collection: string, schema: z.ZodType) {
  let files: string[];
  try {
    files = readdirSync(`${root}/${collection}`, { recursive: true, encoding: "utf8" });
  } catch {
    return [];
  }
  return files
    .filter((file) => /\.(ya?ml|mdx?)$/.test(file))
    .map((file) => {
      const text = readFileSync(`${root}/${collection}/${file}`, "utf8");
      const data = parse(/\.mdx?$/.test(file) ? text.split(/^---$/m)[1] : text);
      const result = schema.safeParse(data);
      expect(result.error?.message, `${collection}/${file}`).toBeUndefined();
      return { id: file.replace(/\.[^.]+$/, ""), data: result.data as never };
    });
}

/** A photograph is in the folder of its project. */
const misplaced = (photos: { id: string; data: { image: string; project?: string } }[]) =>
  photos
    .filter(({ data }) => dirname(data.image) !== photoFolder(data.project))
    .map(({ id, data }) => `photos/${id}: ${data.image} belongs in ${photoFolder(data.project)}/`);

describe("content", () => {
  it("every entry matches its schema and every reference exists", () => {
    const photos = load("photos", photo);
    const projects = load("projects", project);
    load("column", schemas.columnSchema);
    load("pages", schemas.pageSchema);
    load("legal", schemas.legalSchema);
    load("talks", schemas.talkSchema);
    load("tech-projects", schemas.techProjectSchema);
    expect(() => assertReferences(projects, photos)).not.toThrow();
    expect(misplaced(photos)).toEqual([]);
  });
});

// Emoji only: signs like © or an arrow are text unless written in their emoji form.
const EMOJI = /[\p{Emoji_Presentation}\u20E3]|\p{Extended_Pictographic}\uFE0F/u;

describe("columns", () => {
  it("have no emoji", () => {
    const found = readdirSync(`${root}/column`, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.mdx?$/.test(file))
      .flatMap((file) =>
        readFileSync(`${root}/column/${file}`, "utf8")
          .split("\n")
          .flatMap((line, i) => (EMOJI.test(line) ? [`column/${file}:${i + 1}: ${line}`] : []))
      );
    expect(found).toEqual([]);
  });
});

describe("content rules", () => {
  const entry = { image: "/assets/img/photos/wayfarer/a.jpg", place: "Tenerife", year: 2025 };
  const column = { title: "t", description: "d", publishDate: "2026-01-01" };

  it("rejects a photo without place or year", () => {
    expect(photo.safeParse(entry).success).toBe(true);
    expect(photo.safeParse({ ...entry, place: undefined }).success).toBe(false);
    expect(photo.safeParse({ ...entry, year: undefined }).success).toBe(false);
  });

  it("reports a photograph left in another folder when its project changes", () => {
    const data = { ...entry, project: "walks" };
    expect(misplaced([{ id: "a", data: entry }])).toEqual([]);
    expect(misplaced([{ id: "a", data }])).toEqual([
      "photos/a: /assets/img/photos/wayfarer/a.jpg belongs in /assets/img/photos/walks/",
    ]);
  });

  it("rejects a block with a photo that does not exist, naming project and block", () => {
    const data: ProjectData = {
      title: { en: "Wayfarer" },
      cover: "a",
      blocks: [{ type: "image", photo: "missing" }],
    };
    expect(() => assertReferences([{ id: "wayfarer", data }], [{ id: "a", data: {} }])).toThrow(
      'project "wayfarer", block 1: photo "missing" does not exist'
    );
  });

  it("rejects a poem in the tech column", () => {
    const poem = { ...column, column: "tech", kind: "poem" };
    expect(schemas.columnSchema.safeParse(poem).success).toBe(false);
    expect(schemas.columnSchema.safeParse({ ...poem, column: "art" }).success).toBe(true);
  });

  it("leaves drafts out", () => {
    expect([{ data: { draft: true } }, { data: {} }].filter(isPublished)).toHaveLength(1);
  });

  it("gives no Italian page to a project with a text missing in Italian", () => {
    const data: ProjectData = {
      title: { en: "Wayfarer", it: "Viandante" },
      cover: "a",
      blocks: [{ type: "text", text: { en: "text" } }],
    };
    expect(hasItalian(data)).toBe(false);
    expect(hasItalian({ ...data, blocks: [] })).toBe(true);
  });
});
