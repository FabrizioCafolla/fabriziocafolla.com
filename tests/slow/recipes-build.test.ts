import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, rmSync } from "node:fs";
import { afterAll, expect, it } from "vitest";

// Inside the project, with a copy of public/ of its own; removed at the end.
const ROOT = ".test-content";
const env = {
  ...process.env,
  CONTENT_ROOT: ROOT,
  CONTENT_DIR: `${ROOT}/content`,
  PUBLIC_DIR: `${ROOT}/public`,
};
const run = (command: string, args: string[]) =>
  execFileSync(command, args, { env, encoding: "utf8", stdio: "pipe" });

afterAll(() => rmSync(ROOT, { recursive: true, force: true }));

it("one entry of every type passes content-check and the build", () => {
  rmSync(ROOT, { recursive: true, force: true });
  mkdirSync(ROOT);
  cpSync("public", `${ROOT}/public`, {
    recursive: true,
    filter: (file) => !file.endsWith(".DS_Store"),
  });
  const image = `${ROOT}/sample.jpg`;
  copyFileSync("public/assets/img/photos/wayfarer/sand.jpg", image);
  for (const args of [
    ["photo", image, "Marocco", "2024"],
    ["project", "walks"],
    ["block", "walks", "pair", "sample", "sample"],
    ["block", "walks", "text"],
    ["block", "walks", "side", "sample"],
    ["article", "an-article"],
    ["story", "a-story"],
    ["poem", "a-poem"],
    ["page", "a-page"],
    ["translate", "column/a-poem"],
    ["translate", "pages/a-page"],
    ["translate", "projects/walks"],
  ]) {
    run("node", ["scripts/content/new.mjs", ...args]);
  }
  run("just", ["content-check"]);
  const out = run("yarn", ["astro", "build", "--force", "--outDir", `${ROOT}/dist`]);
  expect(out).toContain("Complete!");
}, 180_000);
