// The site icons, cut from the portrait around the face: `just favicon`.
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const PORTRAIT = "src/assets/profile.webp";
const FACE = { left: 195, top: 120, width: 430, height: 430 };
const FOLDER = "public/assets/favicon";

const face = await sharp(PORTRAIT).flatten({ background: "#fff" }).extract(FACE).png().toBuffer();

/** A PNG of the face, in a circle unless the platform cuts its own shape. */
async function icon(size, round = true) {
  let image = sharp(face).resize(size, size);
  if (size <= 48) image = image.sharpen();
  if (round) {
    const circle = `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></svg>`;
    image = image.ensureAlpha().composite([{ input: Buffer.from(circle), blend: "dest-in" }]);
  }
  return image.png({ palette: true, compressionLevel: 9 }).toBuffer();
}

/** An .ico file holding one PNG per size: a header, a directory, then the images. */
function ico(sizes, images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach((image, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(sizes[i], at);
    header.writeUInt8(sizes[i], at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(image.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += image.length;
  });
  return Buffer.concat([header, ...images]);
}

mkdirSync(FOLDER, { recursive: true });
const SMALL = [16, 32, 48];
writeFileSync("public/favicon.ico", ico(SMALL, await Promise.all(SMALL.map((size) => icon(size)))));
writeFileSync(`${FOLDER}/apple-touch-icon.png`, await icon(180, false));
for (const size of [192, 512]) writeFileSync(`${FOLDER}/icon-${size}.png`, await icon(size));
