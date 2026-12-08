// `just images`: metadata removed and versions written for every image of public/assets/img.
import { buildImages } from "./images.mjs";

await buildImages("public/assets/img", { force: process.argv.includes("--force") });
