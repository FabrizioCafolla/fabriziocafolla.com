# Architecture

A static Astro site: files in the repository become HTML at build time. No server, no database, no
cookies. Walle provides the base layout, head and SEO tags, sitemap, language routing and the
generated social images.

## Folders

| Path                    | Contents                                                      |
| ----------------------- | ------------------------------------------------------------- |
| `src/@walle/`           | Walle design system; managed by `just walle-update`, no edits |
| `src/pages/`            | routes                                                        |
| `src/layouts/`          | `SiteLayout.astro`                                            |
| `src/components/`       | site components                                               |
| `src/content/`          | content, one file per entry                                   |
| `src/content.config.ts` | collections                                                   |
| `src/utils/`            | schemas, lists, URLs, labels, social image template           |
| `src/configs/`          | site, theme, navigation, interface strings, particle effect   |
| `src/playground/`       | pages of `astro dev` only (`astro.config.mjs`)                |
| `src/styles/global.css` | site styles                                                   |
| `src/assets/`           | fonts for social images                                       |
| `public/assets/img/`    | content images and their versions                             |
| `public/`               | served as is: icons, manifest, fonts, slides                  |
| `scripts/content/`      | the content recipes and their templates                       |
| `.harness-ai/skills/`   | agent skills; `local/generate-image` also draws the covers    |
| `tests/`                | `unit/`, `slow/`, `e2e/`                                      |

`customer.generated.json` holds the site identity; it is generated, do not edit it.

## Content model

| Collection     | Files                  | Page                       |
| -------------- | ---------------------- | -------------------------- |
| `photos`       | `photos/*.yaml`        | shown in projects          |
| `projects`     | `projects/*.yaml`      | `/art/<id>`                |
| `column`       | `column/<lang>/*.mdx`  | `/column/<segment>/<id>`   |
| `pages`        | `pages/<lang>/*.mdx`   | `/<id>`                    |
| `legal`        | `legal/<lang>/*.md`    | `/<id>`                    |
| `talks`        | `talks/*.yaml`         | listed on `/life-and-tech` |
| `techProjects` | `tech-projects/*.yaml` | listed on `/life-and-tech` |

- Schemas: `src/utils/content-schemas.ts`. Unknown fields fail the build.
- Drafts are dropped in `src/utils/collections.ts`, so no page, list or sitemap shows them.
- A reference to a missing or draft photograph or project stops the build.
- Photographs without a project belong to the project `wayfarer`.
- The image of a photograph is in `public/assets/img/photos/<project>/`; `just content-check`
  reports one elsewhere.
- `src/content/guides/` is kept but not loaded.
- `CONTENT_DIR` and `CONTENT_ROOT` point the build and the recipes at another folder (tests).

## Languages and addresses

- English has no prefix; Italian is under `/it`, with the same paths.
- An Italian page, its `hreflang` and the language selector exist only when the translation does.
- One address per page, without a trailing slash (`trailingSlash: "never"`), `/it` included. The
  home is `/`.
- The segment of the `tech` column is `life-and-tech`, of the `art` column `art` (`columnPath` in
  `src/utils/urls.ts`).
- Old addresses are static redirect pages, declared in `astro.redirects` of
  `src/configs/app.json` and kept out of the sitemap. `tests/fixtures/old-urls.txt` lists the
  addresses that must keep working.

## Build and images

`just build` writes `dist/`. Pages are `<path>/index.html`; the 404 is one bilingual `404.html`.
A page of an entry with a cover is shared with it (`cover.social.jpg`, written by `just images`);
the others with PNG files generated under `/og/`.

Images:

- Content images are in `public/assets/img/` (`photos/<project>/`, `posts/<slug>/`, the portrait), at most
  3000 px a side and without metadata, with AVIF versions beside them written by `just images`
  (`scripts/content/images.mjs`) and committed. Other folders there are left alone.
- The build generates no image: `src/utils/images.ts` reads sizes and versions from the files.
- `Picture.astro` emits the versions with the original as fallback; `Photograph.astro`,
  `BodyImage.astro` and the pages use it.
- Full screen with zoom: walle's `ImageViewer` on `/art`, project pages and column entries. The
  links get their large versions from `src/utils/viewer.ts` and point to the largest, which is what
  opens without JavaScript.
- Quality: AVIF 60, covers 50 (below it their grain washes out).
- Images load lazily, except the main one of a page: the portrait, an article cover, the first
  photograph of a project.
- A body image that is not a file of `public/assets/img/` stops the build.
- No version up to 800 px wide is larger than 300 KB, none larger than 900 KB (build test).

## Particle effect

| File                                  | Contents                                           |
| ------------------------------------- | -------------------------------------------------- |
| `src/configs/particles.ts`            | parameters, ranges, presets                        |
| `src/components/ParticleEffect.astro` | wraps an image and adds the canvas                 |
| `src/components/particles/config.ts`  | validation, effect names                           |
| `src/components/particles/physics.ts` | seeded sampling, motion, projection (typed arrays) |
| `src/components/particles/element.ts` | `<particle-effect>`: canvas, events, frame loop    |

- Canvas 2D, no dependency. The script is loaded only by pages that render the effect; a page that
  imports `Photograph` or `BodyImage` carries a few lines of its styles.
- The image is the content; the canvas is hidden from assistive technology.
- CSS (`@media (scripting: enabled)`) hides the image before any script runs. `data-fallback` on
  the element shows it when the effect cannot start; a CSS delay shows it if the script never
  arrives.
- Sampling starts when the image is in view; the animation stops out of view and in a hidden tab,
  and with reduced motion one still frame is drawn.
- The browser does not count a canvas or a transparent image as the largest contentful paint: the
  LCP of such a page is that of its text.
- At most 48,000 sampled cells (20,000 on touch screens), half of them particles; device pixel
  ratio capped at 2. While the mean frame is longer than 18.5 ms the effect goes down a level:
  fewer cells and a smaller canvas ratio. Numbers and levels: `quality` in
  `src/configs/particles.ts`.
- The relief is a formula for the home portrait, not a reconstruction of a face.

## Rights

All rights reserved. The footer says it; every page carries author and copyright in its JSON-LD,
and photographs are described as `ImageObject` on `/art` and project pages (`src/utils/rights.ts`).
Text and data mining is reserved with the
[TDM Reservation Protocol](https://www.w3.org/community/reports/tdmrep/CG-FINAL-tdmrep-20240510/)
(a W3C community group report, not a standard): `public/.well-known/tdmrep.json` and the
`tdm-reservation` meta tag. `public/robots.txt` disallows documented AI training crawlers, with a
source for each; check the list when you touch it. Both are requests that a crawler can ignore.

## Delivery

`.github/workflows/deploy.yml` builds on every push to `main` and syncs `dist/` to a private S3
bucket, with GitHub OIDC credentials. CloudFront serves it, behind Cloudflare.

| Path        | `Cache-Control`             |
| ----------- | --------------------------- |
| `/_astro/*` | one year, immutable         |
| `/assets/*` | 12 hours                    |
| the rest    | revalidate on every request |

A CloudFront function serves `<path>/index.html` for `<path>`, answers `<path>/` with a 301 to
`<path>`, and rejects other host names. Missing files get `404.html`. The infrastructure is not in
this repository.

## Tests

| Where        | Run by           | Covers                                                                                                              |
| ------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------- |
| `tests/unit` | `yarn test:unit` | schemas, lists, labels, theme, legal, recipes, content images                                                       |
| `tests/slow` | `yarn test:slow` | builds with test entries made by the recipes                                                                        |
| `tests/e2e`  | `just test-e2e`  | the build (addresses, languages, sitemap, images) and pages in a browser: accessibility, layout, motion, no cookies |

Component tests sit next to their component. The pre-commit hook runs lint, format and unit tests;
the pre-push hook runs `just check-offline`. CI runs lint and the type check.
