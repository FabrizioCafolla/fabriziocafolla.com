// Creates content and components from the templates in ./templates. The same arguments give the
// same files; every check runs before anything is written. CONTENT_ROOT replaces src/, and
// PUBLIC_DIR public/ (by default CONTENT_ROOT/public when CONTENT_ROOT is set).
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { parseDocument, stringify } from "yaml";
import { EXTENSIONS, makeVariants, photoFolder, prepareImage, stripMetadata } from "./images.mjs";

const ROOT = process.env.CONTENT_ROOT || "src";
const PUBLIC =
  process.env.PUBLIC_DIR || (process.env.CONTENT_ROOT ? join(ROOT, "public") : "public");
const IMAGES = join(PUBLIC, "assets", "img");
const TEMPLATES = join(dirname(fileURLToPath(import.meta.url)), "templates");
const CONTENT = join(ROOT, "content");
// Grain and shadows that match the covers already published.
const COVER_PARAMS = JSON.stringify({ grain_scale: 1, black: 0.1 });
// The skill that draws the covers: its script and its pinned Python packages.
const COVER_SKILL = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../.harness-ai/skills/local/generate-image"
);
const BLOCK_PHOTOS = { image: 1, pair: 2, text: 0, side: 1 };

const fail = (message) => {
  throw new Error(message);
};
const checkSlug = (slug) =>
  /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? "") ||
  fail(`invalid slug "${slug ?? ""}": use lowercase words separated by "-"`);
const titleOf = (slug) => slug.charAt(0).toUpperCase() + slug.slice(1).replaceAll("-", " ");
const render = (template, values) =>
  readFileSync(join(TEMPLATES, template), "utf8").replace(
    /\{\{(\w+)\}\}/g,
    (_, key) => values[key]
  );

const files = (folder) => (existsSync(folder) ? readdirSync(folder, { recursive: true }) : []);
const idsOf = (collection) =>
  files(join(CONTENT, collection))
    .filter((file) => /\.(ya?ml|mdx?)$/.test(file))
    .map((file) => file.replace(/\.[^.]+$/, ""));
const existing = (path) => existsSync(path) && fail(`${path} already exists`);
const requireId = (collection, id) =>
  idsOf(collection).includes(id) || fail(`${collection}: "${id}" does not exist`);

function requireEntry(slug) {
  checkSlug(slug);
  [...idsOf("column"), ...idsOf("pages")].includes(`en/${slug}`) ||
    fail(`no article or page "${slug}"`);
}

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  console.log(`created ${path}`);
}

/** The name and extension an image file gets in the repository. */
function imageName(file) {
  if (!file || !existsSync(file)) fail(`image "${file ?? ""}" not found`);
  const extension = extname(file).toLowerCase().replace(".jpeg", ".jpg");
  if (!EXTENSIONS.includes(extension)) fail(`unsupported image ${file}`);
  const name = basename(file, extname(file))
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  checkSlug(name);
  return { name, extension };
}

/** Reads the image before anything is written, so a broken file leaves no trace. */
async function saveImage(file, target) {
  const data = await prepareImage(file).toBuffer();
  write(target, data);
  await makeVariants(target);
}

function column(column, kind, slug, date) {
  checkSlug(slug);
  // A slug is unique in the whole column: both columns share the language folders.
  idsOf("column").some((id) => id.split("/")[1] === slug) &&
    fail(`column: "${slug}" already exists`);
  write(
    join(CONTENT, "column", "en", `${slug}.mdx`),
    render("column.mdx.tpl", { title: titleOf(slug), column, kind, date })
  );
}

const commands = {
  article: ([slug], date) => column("tech", "article", slug, date),
  story: ([slug], date) => column("art", "story", slug, date),
  poem: ([slug], date) => column("art", "poem", slug, date),

  talk([slug], date) {
    checkSlug(slug);
    const path = join(CONTENT, "talks", `${date}-${slug}.yaml`);
    existing(path);
    write(path, render("talk.yaml.tpl", { title: titleOf(slug), date }));
  },

  "tech-project"([slug]) {
    checkSlug(slug);
    const path = join(CONTENT, "tech-projects", `${slug}.yaml`);
    existing(path);
    write(path, render("tech-project.yaml.tpl", { title: titleOf(slug) }));
  },

  page([slug]) {
    checkSlug(slug);
    const path = join(CONTENT, "pages", "en", `${slug}.mdx`);
    existing(path);
    write(path, render("page.mdx.tpl", { title: titleOf(slug) }));
  },

  async cover([slug, file, params]) {
    requireEntry(slug);
    imageName(file);
    const target = join(IMAGES, "posts", slug, "cover.png");
    existing(target);
    const temporary = mkdtempSync(join(tmpdir(), "cover-"));
    try {
      // Resized before the two colours are applied: resizing after would blend them. A long side
      // of 1600 to 2048 px keeps the grain the same size on every cover.
      const source = join(temporary, "source.png");
      const upright = await prepareImage(file).png().toBuffer();
      const { width, height } = await sharp(upright).metadata();
      const side = Math.min(Math.max(width, height, 1600), 2048);
      await sharp(upright).resize({ width: side, height: side, fit: "inside" }).toFile(source);
      mkdirSync(dirname(target), { recursive: true });
      execFileSync(
        "uv",
        [
          ...["run", "--no-project", "--with-requirements", join(COVER_SKILL, "requirements.txt")],
          ...["python", join(COVER_SKILL, "scripts", "duotone.py"), "render", source, target],
          ...["--params", params || COVER_PARAMS],
        ],
        { stdio: "inherit" }
      );
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
    await stripMetadata(target);
    console.log(`created ${target}`);
    await makeVariants(target);
    console.log(`in the frontmatter: image: /assets/img/posts/${slug}/cover.png`);
  },

  async image([slug, file]) {
    requireEntry(slug);
    const { name, extension } = imageName(file);
    const target = join(IMAGES, "posts", slug, `${name}${extension}`);
    existing(target);
    await saveImage(file, target);
    console.log(`in the body: ![describe it](/assets/img/posts/${slug}/${name}${extension})`);
  },

  async photo([file, place, year, title, project]) {
    const { name: slug, extension } = imageName(file);
    if (!place) fail("the place is required");
    if (!/^\d{4}$/.test(year ?? "")) fail(`invalid year "${year ?? ""}"`);
    if (project) requireId("projects", project);
    const address = `${photoFolder(project)}/${slug}${extension}`;
    const asset = join(PUBLIC, address);
    const entry = join(CONTENT, "photos", `${slug}.yaml`);
    existing(asset);
    existing(entry);
    await saveImage(file, asset);
    write(
      entry,
      stringify({
        image: address,
        ...(title && { title }),
        place,
        year: Number(year),
        ...(project && { project }),
        draft: true,
      })
    );
  },

  project([slug, photo]) {
    checkSlug(slug);
    const path = join(CONTENT, "projects", `${slug}.yaml`);
    existing(path);
    const first = photo || idsOf("photos").sort()[0] || fail("add a photograph first");
    requireId("photos", first);
    write(path, render("project.yaml.tpl", { title: titleOf(slug), photo: first }));
  },

  block([project, type, ...photos]) {
    requireId("projects", project);
    if (!(type in BLOCK_PHOTOS))
      fail(`unknown block "${type ?? ""}": ${Object.keys(BLOCK_PHOTOS)}`);
    if (photos.length !== BLOCK_PHOTOS[type])
      fail(`a "${type}" block takes ${BLOCK_PHOTOS[type]} photograph(s)`);
    photos.forEach((photo) => requireId("photos", photo));
    const block = { type };
    if (type === "pair") block.photos = photos;
    if (type === "image" || type === "side") block.photo = photos[0];
    if (type === "text") block.text = { en: "Text to write" };
    const path = join(CONTENT, "projects", `${project}.yaml`);
    const document = parseDocument(readFileSync(path, "utf8"));
    document.addIn(["blocks"], document.createNode(block));
    writeFileSync(path, document.toString({ lineWidth: 0 }));
    console.log(`added a "${type}" block to ${path}`);
  },

  translate([target]) {
    const [collection, slug] = (target ?? "").split("/");
    checkSlug(slug);
    if (collection === "projects") {
      requireId("projects", slug);
      const path = join(CONTENT, "projects", `${slug}.yaml`);
      const text = readFileSync(path, "utf8");
      // Commented lines: the project gets its Italian page only once they are filled and uncommented.
      const out = text.replace(/^(\s*)en: (.*)\n(?!\s*(# )?it:)/gm, "$1en: $2\n$1# it: $2\n");
      if (out === text) fail(`${path} has nothing left to translate`);
      writeFileSync(path, out);
      console.log(`added the Italian lines to ${path}: translate and uncomment them`);
      return;
    }
    if (collection !== "column" && collection !== "pages")
      fail('use "column/<slug>", "pages/<slug>" or "projects/<slug>"');
    requireId(collection, `en/${slug}`);
    const source = files(join(CONTENT, collection, "en")).find((file) =>
      new RegExp(`^${slug}\\.mdx?$`).test(file)
    );
    const path = join(CONTENT, collection, "it", source);
    existing(path);
    const english = readFileSync(join(CONTENT, collection, "en", source), "utf8");
    const [, head, ...body] = english.split(/^---$/m);
    const draft = `${head.replace(/^draft:.*\n/m, "")}draft: true\n`;
    write(path, ["", draft, ...body].join("---"));
  },

  component([name]) {
    if (!/^[A-Z][A-Za-z0-9]*$/.test(name ?? ""))
      fail(`invalid name "${name ?? ""}": use PascalCase`);
    const folder = join(ROOT, "components");
    const path = join(folder, `${name}.astro`);
    const test = join(folder, `${name}.test.ts`);
    existing(path);
    existing(test);
    const values = { name, kebab: name.replace(/(?<!^)([A-Z])/g, "-$1").toLowerCase() };
    write(path, render("component.astro.tpl", values));
    write(test, render("component.test.ts.tpl", values));
  },
};

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { date: { type: "string" } },
  });
  const [command, ...args] = positionals;
  const date = values.date ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`invalid date "${date}"`);
  if (!Object.hasOwn(commands, command)) fail(`unknown command "${command ?? ""}"`);
  await commands[command](args, date);
} catch (error) {
  console.error(`error: ${error.message}`);
  process.exit(1);
}
