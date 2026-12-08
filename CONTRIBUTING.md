# Contributing

## Before you start

`just walle-setup` installs dependencies and git hooks. Read [ARCHITECTURE.md](ARCHITECTURE.md);
use a `just` recipe when there is one.

## Branches and commits

- Branch from `main`; `main` is what is live.
- [Conventional commits](https://www.conventionalcommits.org/).
- Do not skip the hooks.

## Checks

Before a pull request run `just check` and `just test-e2e`.

## Rules

- Do not edit `src/@walle/` or the blocks marked `[walle:...]`.
- Page texts are written by the owner: do not invent copy.
- Texts on screen come from `src/content/` or `src/configs/`, not from components.
- Images go through `just new-photo` or `just new-image`; `just images` after replacing a file.
- A published address that changes needs a redirect in `astro.redirects` (`src/configs/app.json`).

## Documentation

Update the documents with the change, and add a line to [CHANGELOG.md](CHANGELOG.md).
