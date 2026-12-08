// How an image enters the repository: at most MAX_SIDE pixels a side, without its metadata
// (camera, GPS position), turned the way the camera said. The colour profile is kept. Content
// images are in public/assets/img and served as they are, with the AVIF versions made here.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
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

/** Photographs with no project belong to this one. */
export const GENERAL_PROJECT = "wayfarer";
/** The address of the folder with the photographs of a project. */
export const photoFolder = (project) => `/assets/img/photos/${project || GENERAL_PROJECT}`;

/** The folders and files of public/assets/img whose images get versions. */
const SOURCES = ["photos", "posts", "profile.webp"];
const WIDTHS = [480, 800, 1200, 1600];
const MAX_VARIANT = 2400;
const VARIANT = /\.(\d+w\.avif|social\.jpg)$/;
const COVER = /(^|\/)cover\.\w+$/;
// A cover is drawn in two colours with a fine grain: below this quality the grain washes out.
const QUALITY = { cover: 50, other: 60 };

/** The images of `folder` (public/assets/img) and their versions. */
export function listImages(folder) {
  const files = SOURCES.flatMap((source) => {
    const path = join(folder, source);
    if (!existsSync(path)) return [];
    if (!source.includes(".")) {
      return readdirSync(path, { recursive: true, encoding: "utf8" }).map((f) => join(path, f));
    }
    const stem = source.replace(/\.\w+$/, "");
    return readdirSync(folder)
      .filter((file) => file === source || (file.startsWith(`${stem}.`) && VARIANT.test(file)))
      .map((file) => join(folder, file));
  });
  return {
    originals: files.filter(
      (file) => !VARIANT.test(file) && EXTENSIONS.some((e) => file.toLowerCase().endsWith(e))
    ),
    variants: files.filter((file) => VARIANT.test(file)),
  };
}

/** The versions of an image of the given width: never wider than the image. */
export function variantsOf(file, width) {
  const largest = Math.min(width, MAX_VARIANT);
  return [...WIDTHS.filter((step) => step < largest), largest].map((step) => ({
    width: step,
    file: file.replace(/\.\w+$/, `.${step}w.avif`),
  }));
}

/** The size of the image shown when a page is shared. */
export const SOCIAL = { width: 1200, height: 630 };
export const socialOf = (file) => file.replace(/\.\w+$/, ".social.jpg");

/** The whole cover on a white ground, neither cut nor enlarged. */
async function makeSocial(file) {
  const input = await sharp(file)
    .resize({ ...SOCIAL, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .toBuffer();
  await sharp({ create: { ...SOCIAL, channels: 3, background: "#ffffff" } })
    .composite([{ input }])
    .jpeg({ quality: 82 })
    .toFile(socialOf(file));
  console.log(`created ${socialOf(file)}`);
}

/** Writes the versions of an image that are missing (all of them with `force`). */
export async function makeVariants(file, { force = false } = {}) {
  const { width } = await sharp(file).metadata();
  const quality = COVER.test(file) ? QUALITY.cover : QUALITY.other;
  const variants = variantsOf(file, width);
  for (const variant of variants) {
    if (!force && existsSync(variant.file)) continue;
    await sharp(file)
      .resize({ width: variant.width })
      .keepIccProfile()
      .avif({ quality })
      .toFile(variant.file);
    console.log(`created ${variant.file}`);
  }
  const files = variants.map((variant) => variant.file);
  if (!COVER.test(file)) return files;
  if (force || !existsSync(socialOf(file))) await makeSocial(file);
  return [...files, socialOf(file)];
}

/** What an image says besides its pixels and colour profile. */
export async function metadataOf(file) {
  const { exif, xmp, iptc, comments } = await sharp(file).metadata();
  return Object.entries({ exif, xmp, iptc, comments })
    .filter(([, value]) => value?.length)
    .map(([name]) => name);
}

/** The same JPEG without its application and comment segments, or anything after its end. */
function stripJpeg(data) {
  const parts = [data.subarray(0, 2)];
  let at = 2;
  while (data[at + 1] !== 0xda) {
    const marker = data[at + 1];
    const end = at + 2 + data.readUInt16BE(at + 2);
    const icc = marker === 0xe2 && data.toString("latin1", at + 4, at + 15) === "ICC_PROFILE";
    // JFIF and Adobe segments say how to read the colours.
    const kept = marker === 0xe0 || marker === 0xee || icc;
    if (kept || !((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe))
      parts.push(data.subarray(at, end));
    at = end;
  }
  parts.push(data.subarray(at, data.indexOf(Buffer.from([0xff, 0xd9]), at) + 2));
  return Buffer.concat(parts);
}

/** The same PNG without its text, EXIF and time chunks. */
function stripPng(data) {
  const parts = [data.subarray(0, 8)];
  for (let at = 8; at < data.length;) {
    const end = at + 12 + data.readUInt32BE(at);
    if (!["tEXt", "zTXt", "iTXt", "eXIf", "tIME"].includes(data.toString("latin1", at + 4, at + 8)))
      parts.push(data.subarray(at, end));
    at = end;
  }
  return Buffer.concat(parts);
}

/** The same WebP without its EXIF and XMP chunks. */
function stripWebp(data) {
  const parts = [];
  for (let at = 12; at + 8 <= data.length;) {
    const size = data.readUInt32LE(at + 4);
    const end = at + 8 + size + (size & 1);
    const type = data.toString("latin1", at, at + 4);
    if (type !== "EXIF" && type !== "XMP ") {
      const chunk = Buffer.from(data.subarray(at, end));
      // The header flags that announce the two chunks.
      if (type === "VP8X") chunk[8] &= ~0x0c;
      parts.push(chunk);
    }
    at = end;
  }
  const body = Buffer.concat(parts);
  const head = Buffer.from(data.subarray(0, 12));
  head.writeUInt32LE(body.length + 4, 4);
  return Buffer.concat([head, body]);
}

/** Removes the metadata of an image in place, without encoding it again where possible. */
export async function stripMetadata(file) {
  const data = readFileSync(file);
  const { format, orientation = 1 } = await sharp(data).metadata();
  const strip = { jpeg: stripJpeg, png: stripPng, webp: stripWebp }[format];
  // A turned image needs its pixels turned: only then it is encoded again.
  const clean = orientation === 1 ? strip(data) : await prepareImage(data).toBuffer();
  if (clean.equals(data)) return false;
  writeFileSync(file, clean);
  return true;
}

/** Brings `folder` up to date: no metadata, every version present, no version without its image. */
export async function buildImages(folder, options) {
  const { originals, variants } = listImages(folder);
  const wanted = new Set();
  for (const file of originals) {
    if (await stripMetadata(file)) console.log(`removed the metadata of ${file}`);
    for (const variant of await makeVariants(file, options)) wanted.add(variant);
  }
  for (const file of variants.filter((variant) => !wanted.has(variant))) {
    rmSync(file);
    console.log(`removed ${file}`);
  }
}
