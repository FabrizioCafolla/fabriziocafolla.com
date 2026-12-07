# fabriziocafolla.com

Personal site of Fabrizio Cafolla: photographs, photo projects, writing and tech work, in English
and Italian. Static [Astro](https://astro.build) site on the
[Walle](https://github.com/FabrizioCafolla/harness-walle) design system.

Live: [fabriziocafolla.com](https://fabriziocafolla.com/)

## Development

```bash
just walle-setup   # dependencies and git hooks
just dev           # http://localhost:4321
just check         # lint, format, tests and dependency audit
just test-e2e      # build, then the browser tests
just test-analytics # cookie check with the analytics service reachable (network)
```

## Content

Everything on the site is a file under `src/content/`.

| Folder           | What                                                              |
| ---------------- | ----------------------------------------------------------------- |
| `photos/`        | one YAML per photograph; the image is in `src/assets/photos/`     |
| `projects/`      | photo projects, built from `image`, `pair`, `text`, `side` blocks |
| `column/<lang>/` | tech articles, stories and poems                                  |
| `pages/<lang>/`  | standalone pages                                                  |
| `legal/<lang>/`  | legal documents                                                   |
| `talks/`         | talks and podcasts                                                |
| `tech-projects/` | community and open source projects                                |

Create entries with the recipes (`just --list`, group `content`):

```bash
just new-photo ~/dune.jpg "Marocco" 2024 "Dune"   # title and project are optional
just new-project walks                            # a project with one image block
just add-block walks pair teide teide-night       # image | pair | text | side
just new-article my-article                       # also new-story, new-poem; --date YYYY-MM-DD
just new-page now
just translate column/my-article                  # also pages/<slug>, projects/<slug>
just new-component PhotoStrip
just content-check
```

New entries are drafts: set `draft: false` (or remove the line) to publish them. A photograph with
no `project` belongs to "Life".

### Translations

English is served without a prefix, Italian under `/it/` with the same paths. An Italian page
exists only when its translation does: `column/it/<slug>.mdx` for an entry, an `it` value next to
every `en` text for a project. Interface strings are in `src/configs/labels.json`.

## Layout

`src/@walle/` is managed by `just walle-update`: do not edit it. Site code lives in
`src/pages/`, `src/layouts/`, `src/components/`, `src/utils/`, `src/configs/` and
`src/styles/global.css`.
