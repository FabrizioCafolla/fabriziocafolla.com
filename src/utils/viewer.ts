import { imageInfo } from "./images";

/**
 * The versions of a content image for the full screen viewer. The attributes go on the link that
 * opens it.
 */
export async function viewerImage(src: string) {
  const image = await imageInfo(src);
  return {
    href: image.large,
    "data-viewer-src": image.large,
    "data-viewer-srcset": image.srcset,
  };
}
