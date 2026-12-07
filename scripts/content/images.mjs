// How an image enters the repository: at most MAX_SIDE pixels a side, without its metadata
// (camera, GPS position), turned the way the camera said. The colour profile is kept.
import sharp from "sharp";

export const MAX_SIDE = 3000;
export const EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

export const prepareImage = (file) =>
  sharp(file)
    .rotate()
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .keepIccProfile()
    .jpeg({ quality: 90, force: false })
    .webp({ quality: 90, force: false });

/** True when the image says where it was taken (EXIF GPS block, or GPS in XMP). */
export async function hasGps(file) {
  const { exif, xmp } = await sharp(file).metadata();
  if (xmp?.includes("GPSL")) return true;
  if (!exif) return false;
  const tiff = exif.subarray(exif.toString("latin1", 0, 4) === "Exif" ? 6 : 0);
  const little = tiff.toString("latin1", 0, 2) === "II";
  const u16 = (at) => (little ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at));
  const first = little ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4);
  // 0x8825 is the tag of the pointer to the GPS block.
  return Array.from({ length: u16(first) }, (_, i) => u16(first + 2 + i * 12)).includes(0x8825);
}
