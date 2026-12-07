// Content as the pages need it. Drafts are left out here, so no page can show one.
import { type CollectionEntry, getCollection } from "astro:content";
import { assertReferences, byYearThenOrder, isPublished, projectFacts } from "./content";

export type Photo = CollectionEntry<"photos">;
export type Project = CollectionEntry<"projects">;

/** Photographs with no project belong to this one. */
export const GENERAL_PROJECT = "wayfarer";

export const getColumnEntries = async () => (await getCollection("column")).filter(isPublished);

export async function getGallery() {
  const photos = (await getCollection("photos")).filter(isPublished).sort(byYearThenOrder);
  const projects = (await getCollection("projects"))
    .filter(isPublished)
    .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
  assertReferences(projects as never, photos as never);
  const byId = new Map(photos.map((photo) => [photo.id, photo]));
  return {
    photo: (ref: { id: string }) => byId.get(ref.id)!,
    projects: projects.map((project) => {
      const own = photos.filter(
        (photo) => (photo.data.project?.id ?? GENERAL_PROJECT) === project.id
      );
      return { project, photos: own, facts: projectFacts(own.map((photo) => photo.data)) };
    }),
  };
}
