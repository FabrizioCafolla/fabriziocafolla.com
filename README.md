# fabriziocafolla.com

Personal site of Fabrizio Cafolla: photographs, photo projects, writing and tech work, in English
and Italian. Static [Astro](https://astro.build) site on the
[Walle](https://github.com/FabrizioCafolla/harness-walle) design system.

Live: [fabriziocafolla.com](https://fabriziocafolla.com/)

## Run it

Node 24 and `just`.

```bash
just walle-setup   # dependencies and git hooks
just dev           # http://localhost:4321
```

## Add content

Everything on the site is a file under `src/content/`. The recipes create the files; fill in the
text, then publish.

New entries are drafts (`draft: true`). Drafts are built nowhere, `just dev` included: set
`draft: false` to see and publish an entry. Merging into `main` deploys the site.

Slugs are lowercase words separated by `-`. Check the files with `just content-check`.

### Tech article

```bash
just new-article my-article              # --date YYYY-MM-DD; default today
```

Creates `src/content/column/en/my-article.mdx`.

| Field            | Value                                       |
| ---------------- | ------------------------------------------- |
| `title`          | title                                       |
| `description`    | one or two sentences, shown under the title |
| `column`, `kind` | `tech`, `article`: leave as created         |
| `publishDate`    | `YYYY-MM-DD`; lists are newest first        |
| `topics`         | optional list, e.g. `[AWS, Terraform]`      |
| `author`         | optional; default Fabrizio Cafolla          |
| `image`          | optional cover, see [Images](#images)       |

Shown at `/column/life-and-tech/my-article`, listed in `/column/life-and-tech` and on
`/life-and-tech`.

### Story or poem

```bash
just new-story my-story
just new-poem my-poem
```

Creates `src/content/column/en/<slug>.mdx` with `column: art` and `kind: story` or `poem`. Same
fields as an article. A slug is unique across both columns. A poem keeps its line breaks and
stanzas as written.

Shown at `/column/art/<slug>`, listed in `/column/art` and on `/art`. The art column and its links
exist only when at least one story or poem is published.

### Body

Articles, stories, poems and pages are MDX:

- Markdown: headings, lists, links, `>` quotes, tables, fenced code with a language.
- HTML and MDX: for example `<details>`.
- Images: see below.

In an article, `##` and `###` headings make the contents list.

### Images

```bash
just new-image my-article ~/Pictures/diagram.png   # an existing article or page
```

Saves a copy in `public/assets/img/posts/my-article/`, at most 3000 px a side and without metadata, and
prints the line to paste:

```md
![describe it](/assets/img/posts/my-article/diagram.png)
```

The cover is the same path in the frontmatter: `image: /assets/img/posts/my-article/cover.jpg`.
It shows above the text of an article, unless the body already contains it.

JPEG, PNG and WebP. Content images are in `public/assets/img/` and published as they are, so
anything put there is public: never copy a file there by hand without running `just images`.

```bash
just images           # removes metadata, writes the missing AVIF versions, drops orphan ones
just images --force   # writes every version again
```

The recipes above run the same step on the file they save. The versions are `<name>.<width>w.avif`
beside the image (480, 800, 1200, 1600 px and the full width, 2400 at most; never wider than the
image) and are committed. A `cover.*` also gets `cover.social.jpg`, 1200×630 with the whole cover
on white: the image shown when the page is shared. The build generates nothing and stops if one is missing. Do not link
images from another site.

### Cover

```bash
just cover my-article ~/Pictures/source.jpg   # needs uv
```

Draws the image in two colours, teal and white, with the `generate-image` skill
(`.harness-ai/skills/local/generate-image/`) and saves
`public/assets/img/posts/my-article/cover.png`. Remove an existing `cover.png` first. Look at the result
against `evals/VISUAL_RUBRIC.md` of the skill. A third argument replaces the rendering parameters
(JSON, explained in its `SKILL.md`). Agents get
the skill with `harnessai sync`.

### Particle effect

Any image can be drawn as moving ink particles, in teal and white. Off unless asked for.

```astro
<Photograph photo={photo} sizes={sizes} effect="flat" />
<BodyImage src={cover} effect="particles" effectOptions={{ radius: 60 }} />

<ParticleEffect effect="portrait" size="520px">
  <Picture src="/assets/img/profile.webp" alt="..." sizes="520px" />
</ParticleEffect>
```

`effect` is `particles` (the defaults) or the name of a preset. Parameters, ranges and presets are
in `src/configs/particles.ts`; the home portrait uses `portrait`. Markdown images
(`![alt](path)`) take no effect.

To try values, run `just dev` and open `/playground/portrait`: move the controls, press "copy" and
paste the block inside `presets`. The page does not exist in the build.

With scripting the image itself is never shown: its room is kept and the particles are the first
thing drawn there, still ones with reduced motion. The image shows as it is without JavaScript or
canvas, in print, if it cannot be loaded or read, and if nothing is drawn within 5 seconds. The
first drawing appears at once; `fadeIn` fades it in from the empty area.

The effect suits images with a clear light and dark: colours are lost, and a large picture gets a
coarse grain. `depth` raises a head-shaped relief in the middle: use the `flat` preset for other
subjects. The image must fill its box (no `object-fit` crop, no rounded corners).

### Photo project

```bash
just new-photo ~/Pictures/ridge.jpg "Tenerife" 2024
just new-project walks ridge             # the photograph is its cover and first block
just add-block walks pair ridge dune     # image, pair (2 photos), text (none), side (1)
```

Creates `src/content/projects/walks.yaml`.

| Field    | Value                                         |
| -------- | --------------------------------------------- |
| `title`  | `en`, optional `it`                           |
| `intro`  | optional, `en` and `it`                       |
| `cover`  | a photograph: its file name without extension |
| `blocks` | the page, in order                            |
| `order`  | optional number; lower comes first            |

Block options: `image` takes `size` (`s`, `m`, `l`, `full`) and `align` (`left`, `center`,
`right`); `side` takes `text` and `side` (`left`, `right`); `text` blocks have a `text` with `en`
and `it`.

Shown at `/art/walks` and on `/art`. A published project can only use published photographs,
otherwise the build stops.

### Photographs, in a project or in Wayfarer

```bash
just new-photo ~/Pictures/dune.jpg "Marocco" 2024 "Dune" walks   # in the project "walks"
just new-photo ~/Pictures/street.jpg "Milano" 2025               # no title, in Wayfarer
just add-block wayfarer image street                              # show it on the Wayfarer page
```

Arguments: file, place, year, then optionally title and project. Creates
`src/content/photos/<file name>.yaml` and the image in `public/assets/img/photos/<project>/`
(`wayfarer/` without a project), at most 3000 px a side and without metadata (camera, GPS position). Fields: `image`, `title`, `place`, `year`, `project`,
`order`.

To move a photograph to another project, change `project`, move its image and versions into that
project's folder and update `image`; `just content-check` reports one left behind.

A photograph without `project` belongs to Wayfarer. It appears with its project on `/art`; it appears
on the project page only where a block uses it.

### Italian

```bash
just translate column/my-article   # also pages/<slug>
just translate projects/walks
```

For an entry or a page this creates the `it/` file, a copy of the English one, as a draft:
translate it and set `draft: false`. For a project it adds commented `# it:` lines: translate and
uncomment them all.

English is served without a prefix, Italian under `/it` with the same paths. An Italian page exists
only when its translation is complete. Italian lists show untranslated entries in English, marked.

### Talk or tech project

```bash
just new-talk my-talk              # src/content/talks/<date>-my-talk.yaml; --date YYYY-MM-DD
just new-tech-project my-tool      # src/content/tech-projects/my-tool.yaml
```

Both are drafts: fill the fields and set `draft: false`. A talk has `type` (`talk`, `podcast`),
`venue`, `links` (`event`, `demo`, `listen`) and `slides`; a project `group` (`community`,
`open-source`), `order`, `role` or `language`, and `links` (`website`, `github`, `linkedin`).

### Other

```bash
just new-page now              # src/content/pages/en/now.mdx, served at /now, linked from nowhere
just new-component PhotoStrip  # component and its test in src/components/
```

Without a recipe: legal documents (`src/content/legal/<lang>/`). Copy an existing
file; the schemas are in `src/utils/content-schemas.ts`. Interface strings are in
`src/configs/labels.json`.

## Checks

```bash
just check-offline   # lint, format, unit tests (also the pre-push hook)
just check           # check-offline, type check, slow tests (they build the site), dependency audit
just test-e2e        # build, then browser and build tests
just typecheck       # astro check
just test-analytics  # no cookie with the analytics service reachable (network)
```

`just --list` shows every recipe.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md): structure, content model, build, delivery, tests
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md): type, colour, grid, motion, components
- [CONTRIBUTING.md](CONTRIBUTING.md): branches, commits, checks
- [SECURITY.md](SECURITY.md): secrets and reporting
- [CHANGELOG.md](CHANGELOG.md): changes

## License

The [MIT license](LICENSE) covers the source code only. Photographs, texts and images are all rights
reserved: no reuse without written permission.
