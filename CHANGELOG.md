# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Every change gets a line.

## Unreleased

### Added

- A description of their own for Art, Wayfarer, Life & Tech, its column, Contact and the legal
  pages, in `src/configs/texts.json`; the 404 page has an empty one.
- Cookie policy: what the site keeps in the browser's session storage (8 December 2026).
- `just new-talk` and `just new-tech-project`; talks and tech projects can be drafts.
- Photographs of the Art and project pages and the images of an article open full screen, with zoom.
- Particle effect for any image (`effect` on `Photograph` and `BodyImage`, `ParticleEffect`), with
  parameters and presets in `src/configs/particles.ts` and a playground in `just dev`.
- "All rights reserved" in the footer and in the page metadata; text and data mining reserved;
  AI training crawlers disallowed in `robots.txt`.
- `just cover` and the `generate-image` skill, for article covers.
- Italian version of the site under `/it`, with the same paths as English. Articles are in English
  until translated.
- Art: photographs and photo projects (`/art`, `/art/wayfarer`).
- Writing columns: `/column/life-and-tech`, and `/column/art` for stories and poems once published.
- `/life-and-tech`: projects, talks and slides. `/contact`.
- Cookie policy; privacy policy and terms in both languages.
- Terms: all rights reserved on texts, photographs and images, no reuse without written
  permission.
- `LICENSE`: MIT covers the source code only.

### Fixed

- The structured data of an article has its cover.
- Links and buttons outside running text have 44px touch areas (the table of contents on touch
  screens).
- The images of the first screen have no fade of their own, which delayed the largest paint.
- The structured data of an article has its headline and publication date.

### Changed

- Person data and contact addresses are in `src/configs/business.ts`.
- Walle v0.13.0.
- The particle portrait lowers its particles and pixels sooner and further on a slow machine.
- `just typecheck` runs `astro check`, part of `just check` and of CI; the types of the content references and of the map
  library are declared.
- An article is shared with its cover.
- Content images are static files in `public/assets/img/`, with versions written once by
  `just images`; the build generates none.
- New English sentences on the Art and Life & Tech pages.
- Empty modules, an unused path alias and stale ignore entries removed.
- Photographs are in one folder per project, `public/assets/img/photos/<project>/`; their image
  addresses change.
- Life & Tech is at `/life-and-tech`; `/tech` redirects to it.
- Quotations in the articles open with a quotation mark above the text.
- Contact page and the facts of a photo project are centred on the page.
- The tech column is at `/column/life-and-tech`; every `/column/tech` address redirects to it.
- New visual identity.
- The home portrait is round, larger and drawn in moving ink particles.
- The site icon is the portrait, as `favicon.ico`, PNG icons and the iOS icon.
- The change of view on the Art page and the column filters are shown as boxes, the chosen one
  filled.
- No line above the first title of a page.
- The sentence under the title of Art and Life & Tech is a small italic quotation.
- The header shows the title of the page, its only `h1`, and a "Menu" button that opens the
  sections leftwards.
- No line below the sentence of the Art and Life & Tech pages, now centred.
- Home is the first link of the footer instead of an entry of the menu.
- The rights notice of the footer is on the first screen of short pages, the home included.
- Legal documents open with the date of the last update, in full.
- The page of `/tech` is called "Life & Tech" and opens with the articles.
- The photo project "Life" is now "Wayfarer", "Viandante" in Italian: `/art/life` redirects to
  `/art/wayfarer`.
- New text of the privacy policy, cookie policy and terms, in both languages.
- Every block of a page fades in the first time it is seen; an image when it is ready.
- New article covers, in two colours; shown once, above the text.
- No emoji in the articles; `just content-check` rejects them.
- Articles moved from `/blog/<slug>` to `/column/life-and-tech/<slug>`.
- Addresses have no trailing slash.
- Images are served as AVIF in several sizes. Their addresses changed.

### Removed

- `/blog`, `/blog/tech`, `/blog/on-the-road` and the travel guides: they redirect to
  `/column/life-and-tech`.
- `/photography`: redirects to `/art`.
