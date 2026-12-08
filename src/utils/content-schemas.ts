import { z } from "astro/zod";

// `reference` is an Astro schema helper, passed in so the schemas load without Astro.
type Helper<R extends z.ZodType> = (_name: "photos" | "projects") => R;

/** A text in each language; Italian is optional. */
export const localized = z.object({ en: z.string().min(1), it: z.string().min(1).optional() });

/** The address of a content image: a file of public/assets/img. */
const image = z.string().regex(/^\/assets\/img\/\S+\.(jpg|jpeg|png|webp)$/);

export const photoSchema = <R extends z.ZodType>(reference: Helper<R>) =>
  z
    .object({
      image,
      title: z.string().min(1).optional(),
      place: z.string().min(1),
      year: z.number().int(),
      order: z.number().int().default(0),
      project: reference("projects").optional(),
      draft: z.boolean().default(false),
    })
    .strict();

export const projectSchema = <R extends z.ZodType>(reference: Helper<R>) => {
  const photo = () => reference("photos");
  const block = z.discriminatedUnion("type", [
    z
      .object({
        type: z.literal("image"),
        photo: photo(),
        size: z.enum(["s", "m", "l", "full"]).default("l"),
        align: z.enum(["left", "center", "right"]).default("center"),
      })
      .strict(),
    z.object({ type: z.literal("pair"), photos: z.tuple([photo(), photo()]) }).strict(),
    z.object({ type: z.literal("text"), text: localized }).strict(),
    z
      .object({
        type: z.literal("side"),
        photo: photo(),
        text: localized.optional(),
        side: z.enum(["left", "right"]).default("left"),
      })
      .strict(),
  ]);
  return z
    .object({
      order: z.number().int().default(0),
      draft: z.boolean().default(false),
      title: localized,
      intro: localized.optional(),
      cover: photo(),
      blocks: z.array(block),
    })
    .strict();
};

export const columnSchema = z
  .object({
    title: z.string().min(1),
    description: z.string().min(1),
    column: z.enum(["tech", "art"]),
    kind: z.enum(["article", "story", "poem"]),
    topics: z.array(z.string()).default([]),
    publishDate: z.coerce.date(),
    author: z.string().optional(),
    image: image.optional(),
    draft: z.boolean().default(false),
  })
  .strict()
  .refine((entry) => (entry.column === "tech") === (entry.kind === "article"), {
    message: "the tech column takes articles; the art column takes stories and poems",
    path: ["kind"],
  });

export const pageSchema = z
  .object({
    title: z.string().min(1),
    description: z.string().min(1),
    draft: z.boolean().default(false),
  })
  .strict();

export const legalSchema = z
  .object({
    title: z.string().min(1),
    date: z.coerce.date(),
    sourceDate: z.coerce.date().optional(),
  })
  .strict();

export const talkSchema = z
  .object({
    title: z.string().min(1),
    type: z.enum(["talk", "podcast"]),
    date: z.coerce.date(),
    venue: z.string().min(1),
    links: z
      .object({ event: z.url().optional(), demo: z.url().optional(), listen: z.url().optional() })
      .strict(),
    slides: z.string().startsWith("/assets/slides/").optional(),
    draft: z.boolean().default(false),
  })
  .strict();

export const techProjectSchema = z
  .object({
    name: z.string().min(1),
    group: z.enum(["community", "open-source"]),
    order: z.number().int(),
    role: z.enum(["founder", "community-manager"]).optional(),
    language: z.string().optional(),
    description: localized,
    links: z
      .object({
        website: z.url().optional(),
        github: z.url().optional(),
        linkedin: z.url().optional(),
      })
      .strict(),
    draft: z.boolean().default(false),
  })
  .strict();
