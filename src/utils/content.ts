// Pure helpers over content data: no Astro imports, so they run in unit tests.

type Ref = string | { id: string };
const id = (ref: Ref) => (typeof ref === "string" ? ref : ref.id);

export interface Block {
  type: "image" | "pair" | "text" | "side";
  photo?: Ref;
  photos?: Ref[];
  text?: { en: string; it?: string };
}

export interface ProjectData {
  title: { en: string; it?: string };
  intro?: { en: string; it?: string };
  cover: Ref;
  blocks: Block[];
}

export const isPublished = (entry: { data: { draft?: boolean } }) => entry.data.draft !== true;

/** A project has an Italian page only when every one of its texts has an Italian version. */
export const hasItalian = (project: ProjectData) =>
  [project.title, project.intro, ...project.blocks.map((block) => block.text)].every(
    (text) => text === undefined || Boolean(text.it)
  );

export const blockPhotos = (block: Block) =>
  [block.photo, ...(block.photos ?? [])].filter((ref) => ref !== undefined).map(id);

/** Astro only warns on a dangling reference: stop the build instead, naming where it is. */
export function assertReferences(
  projects: { id: string; data: ProjectData }[],
  photos: { id: string; data: { project?: Ref } }[]
) {
  const photoIds = new Set(photos.map((photo) => photo.id));
  const projectIds = new Set(projects.map((project) => project.id));
  for (const project of projects) {
    if (!photoIds.has(id(project.data.cover))) {
      throw new Error(`project "${project.id}": cover "${id(project.data.cover)}" does not exist`);
    }
    project.data.blocks.forEach((block, index) => {
      for (const photo of blockPhotos(block)) {
        if (!photoIds.has(photo)) {
          throw new Error(
            `project "${project.id}", block ${index + 1}: photo "${photo}" does not exist`
          );
        }
      }
    });
  }
  for (const photo of photos) {
    if (photo.data.project && !projectIds.has(id(photo.data.project))) {
      throw new Error(`photo "${photo.id}": project "${id(photo.data.project)}" does not exist`);
    }
  }
}

export interface EntryData {
  title: string;
  column: "tech" | "art";
  kind: "article" | "story" | "poem";
  topics: string[];
  publishDate: Date;
  draft?: boolean;
}

export interface ListItem<T> {
  entry: T;
  slug: string;
  /** Language of the page the item links to: "en" on the Italian site when not translated. */
  lang: "en" | "it";
}

/**
 * The entries of a column as listed in a language, newest first. The Italian list shows the
 * Italian version where there is one and the English one otherwise.
 */
export function listEntries<T extends { id: string; data: EntryData }>(
  entries: T[],
  column: "tech" | "art",
  lang: "en" | "it"
): ListItem<T>[] {
  const published = new Map(entries.filter(isPublished).map((entry) => [entry.id, entry]));
  return [...published.values()]
    .filter((entry) => entry.id.startsWith("en/") && entry.data.column === column)
    .map((english) => {
      const slug = english.id.slice(3);
      const italian = lang === "it" ? published.get(`it/${slug}`) : undefined;
      return italian
        ? { entry: italian, slug, lang: "it" as const }
        : { entry: english, slug, lang: "en" as const };
    })
    .sort((a, b) => b.entry.data.publishDate.getTime() - a.entry.data.publishDate.getTime());
}

export interface Size {
  width: number;
  height: number;
}

/** Mosaic columns: each photograph, in order, goes to the shortest column. */
export function distribute<T extends Size>(items: T[], count: number): T[][] {
  const columns: T[][] = Array.from({ length: count }, () => []);
  const heights: number[] = new Array(count).fill(0);
  for (const item of items) {
    const shortest = heights.indexOf(Math.min(...heights));
    columns[shortest].push(item);
    heights[shortest] += item.height / item.width + 0.04;
  }
  return columns;
}

export const yearsLabel = (years: number[]) => {
  const [first, last] = [Math.min(...years), Math.max(...years)];
  return first === last ? String(first) : `${first}–${last}`;
};

export const projectFacts = (photos: { place: string; year: number }[]) => ({
  count: photos.length,
  years: photos.length ? yearsLabel(photos.map((photo) => photo.year)) : "",
  places: [...new Set(photos.map((photo) => photo.place))],
});

/** Newest year first, then the declared order. */
export const byYearThenOrder = (
  a: { id: string; data: { year: number; order: number } },
  b: { id: string; data: { year: number; order: number } }
) => b.data.year - a.data.year || a.data.order - b.data.order || a.id.localeCompare(b.id);
