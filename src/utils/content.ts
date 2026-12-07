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
