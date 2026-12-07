import { glob } from "astro/loaders";
import { defineCollection, reference } from "astro:content";
import {
  columnSchema,
  legalSchema,
  pageSchema,
  photoSchema,
  projectSchema,
  talkSchema,
  techProjectSchema,
} from "./utils/content-schemas";

// CONTENT_DIR points the build at another content folder; the recipe tests use it.
const root = process.env.CONTENT_DIR ?? "./src/content";
const folder = (name: string, pattern: string) => glob({ base: `${root}/${name}`, pattern });
const YAML = "**/*.{yaml,yml}";
const MARKDOWN = "**/*.{md,mdx}";

// The travel guides in src/content/guides/ are kept but not loaded.
export const collections = {
  photos: defineCollection({
    loader: folder("photos", YAML),
    schema: ({ image }) => photoSchema(image, reference as never),
  }),
  projects: defineCollection({
    loader: folder("projects", YAML),
    schema: projectSchema(reference as never),
  }),
  column: defineCollection({
    loader: folder("column", MARKDOWN),
    schema: ({ image }) => columnSchema(image),
  }),
  pages: defineCollection({ loader: folder("pages", MARKDOWN), schema: pageSchema }),
  legal: defineCollection({ loader: folder("legal", MARKDOWN), schema: legalSchema }),
  talks: defineCollection({ loader: folder("talks", YAML), schema: talkSchema }),
  techProjects: defineCollection({
    loader: folder("tech-projects", YAML),
    schema: techProjectSchema,
  }),
};
