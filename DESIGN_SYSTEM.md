# Design system

Values live in `src/configs/theme.json` and `src/styles/global.css` (layer `site`).

## Type

- Michelangelus for everything: regular, italic, bold; fallback Georgia, serif. Files in
  `public/assets/fonts/`.
- IBM Plex Mono for code only.
- Body 18px/1.55. Article text `clamp(17px, 1.5vw, 19px)`/1.65, at most 68ch.
- Headings weight 400. Section headings italic, `clamp(28px, 3.2vw, 42px)`.
- Labels and action links: 13px uppercase, letter spacing 0.07em.

## Colour

One theme, white. `tests/unit/theme.test.ts` rejects any other colour.

| Variable        | Value     | Role                               | Contrast on white |
| --------------- | --------- | ---------------------------------- | ----------------- |
| `--ground`      | `#ffffff` | background                         |                   |
| `--ink`         | `#09100f` | text, headings                     | 19.2:1            |
| `--service`     | `#4a4a4a` | secondary text                     | 8.9:1             |
| `--accent-text` | `#287062` | accent text: hover, current, marks | 5.9:1             |
| `--mute`        | `#6b6b6b` | dates, captions                    | 5.3:1             |
| `--soft`        | `#767676` | unselected choices                 | 4.5:1             |
| `--accent`      | `#2e8b7a` | rules, borders, focus; never text  | 4.1:1             |
| `--underline`   | `#cfcfcf` | link underlines                    | decorative        |
| `--line`        | `#e8e8e8` | separators                         | decorative        |
| `--code-ground` | `#f3f3f3` | code background                    |                   |

Code is monochrome. No corner radius, no shadow.

## Icon

The portrait. Files: `public/favicon.ico` (16, 32 and 48 px) and, in `public/assets/favicon/`,
PNG icons of 16, 32, 48 and 96 px and the 180 px iOS icon.

## Grid and spacing

- Page sides `clamp(18px, 5vw, 72px)` (`--page-x`); column gap `clamp(18px, 4vw, 56px)` (`--gap`).
- `.row`: one third for the heading, two thirds for the content; a line between rows, none above
  the first.
- Every page but the home has its title, the only `h1`, in the middle of the header; the home's
  is for screen readers.
- The sentence under the title of Art and Life & Tech is a quotation: italic `clamp(21px, 1.9vw, 27px)`,
  `36ch` at most, centred, lines balanced, quote marks in the accent colour, no line below it.
- Home: portrait and menu on the axis of the page. The portrait is round (cut in the image file itself, so the particles
  and the image without JavaScript are the same), 520px wide at most and smaller on short windows, so that the rights notice stays on the first screen.
- One column up to 700px.
- Photographs keep their shape; the mosaic has two, three or four columns by available width.

## Links and marks

| Class                | Use                        | Look                                                                                   |
| -------------------- | -------------------------- | -------------------------------------------------------------------------------------- |
| `a`                  | any link                   | text colour; accent on hover                                                           |
| `.prose a`           | link in text               | underline `--underline`, accent on hover                                               |
| `.lk`                | action links               | uppercase, underlined; hover and focus: accent, italic                                 |
| `.language-switcher` | language                   | grey uppercase; current: accent italic, underline                                      |
| `.choice`            | change of view, filters    | boxed uppercase like a mark, 44px; hover italic; chosen: filled `--accent-text`, white |
| `.tag`               | kind of writing, "English" | uppercase in an accent border                                                          |

Focus: 1px `--accent` outline, 4px offset.

## Motion

- First visit of the session on the home: the name, 2.7s, then the page.
- The home portrait is drawn in ink particles: a slight motion at rest, pushed by the pointer,
  springing back. No glow, no other colour, nothing but teal and white. The photograph is not
  shown first. With reduced motion the particles are still.
- Blocks marked `data-reveal` fade and rise 14px, 0.8s, the first time a page is seen; in the text of
  an article or page (`data-reveal-each`) each paragraph does on its own. An image fades in, 0.3s,
  once it is decoded, and never moves.
- Every block of a page carries `data-reveal`, from the header to the footer; not applied in print.
- The items of the header menu slide in, 70ms apart.
- Mosaic: caption fades in and the photograph grows to 1.025 on hover. Captions always show on
  touch screens.
- Every target outside running text has a 44px touch area, larger than its visible mark and without
  changing it; links inside a text keep their line. In the table of contents only on touch screens,
  where its entries are spaced for it.
- Page changes cross-fade where the browser supports view transitions.
- With reduced motion there is no animation. Without JavaScript everything is visible.

## Components

| Component        | What                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `ParticleEffect` | an image drawn as moving ink particles, on request                                                                      |
| `SiteHeader`     | language, page title, menu                                                                                              |
| `IndexMenu`      | "Menu": Art, Life & Tech, Contact, opening leftwards on hover, focus or tap; the title or languages it would cover fade |
| `SiteFooter`     | Home and legal links                                                                                                    |
| `SectionRow`     | heading, if any, and content on the `.row` grid                                                                         |
| `Photograph`     | a photograph with caption; opens full screen                                                                            |
| `PhotoMosaic`    | staggered columns of photographs                                                                                        |
| `ProjectBlocks`  | the blocks of a project: image, pair, text, side                                                                        |
| `Caption`        | title, place, year                                                                                                      |
| `ColumnList`     | dated list of writings                                                                                                  |
| `ColumnFilters`  | filter by kind or topic                                                                                                 |
| `KindMark`       | the `.tag` mark                                                                                                         |
| `BodyImage`      | an image of an article or page                                                                                          |
