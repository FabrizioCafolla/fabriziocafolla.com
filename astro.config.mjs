// @ts-check
import { defineWalleConfig } from "./src/@walle/config";

// The tuning page of the particle effect: a route of `astro dev` only, absent from every build.
/** @type {import("astro").AstroIntegration} */
const portraitPlayground = {
  name: "portrait-playground",
  hooks: {
    "astro:config:setup": ({ command, injectRoute }) => {
      if (command === "dev")
        injectRoute({
          pattern: "/playground/portrait",
          entrypoint: "./src/playground/portrait.astro",
        });
    },
  },
};

// https://astro.build/config
export default defineWalleConfig({
  build: { inlineStylesheets: "always" },
  integrations: [portraitPlayground],
  // The build tests point it at a copy of public/ with their own images.
  publicDir: process.env.PUBLIC_DIR || "./public",
});
