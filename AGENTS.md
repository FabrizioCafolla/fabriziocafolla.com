# AGENTS.md

## Project-specific context

Fabrizio Cafolla personal website: photographs, photo projects, writing and tech work, in English
(no prefix) and Italian (`/it`, same paths). Read `README.md` (content and recipes) and
`ARCHITECTURE.md` first; `DESIGN_SYSTEM.md` before touching styles.

- Content is data under `src/content/`; create it with the `just` recipes of group `content`, never
  by copying files where a recipe exists. New entries are drafts.
- Images enter through `just new-photo` and `just new-image` into `public/assets/img/`
  (photographs in `photos/<project>/`, `wayfarer/` without one); `just images` writes their versions
  without metadata, committed with them. No content image elsewhere in `public/`.
- Never invent page copy: the texts are written by the owner.
- Every text on screen comes from content or from `src/configs/`, never from a component.
- Addresses have no trailing slash. A changed address needs a redirect.
- The travel guides in `src/content/guides/` are kept but not built.
- Every change gets a line in `CHANGELOG.md`.

---

<!-- [harness-coding:START] managed by harness-coding template, do not edit manually -->

This repository was bootstrapped from the [harness-coding](https://github.com/FabrizioCafolla/harness-coding) template.

Template-managed files are kept in sync with upstream via `just harness-coding check` / `just harness-coding update` — `cli.sh` is never vendored locally, it's always fetched fresh from `main`.

Instructions and context for AI agents (Claude Code, GitHub Copilot, etc.) working in this repository.

## How to behave

Before anything else: you do not know everything, and you should not act like you do.

- **Search before you answer.** If a request touches something you are not certain about a tool, a convention, a file, a decision already made look it up first. Read the relevant files. Check the actual state of the project. Do not reconstruct from memory what you can verify directly.
- **Put yourself in doubt.** Before returning an answer, ask yourself: is this actually correct, or does it just sound correct? If you are not sure, say so explicitly and explain what you are uncertain about.
- **Do not agree by default.** If something Fabrizio says is wrong, incomplete, or heading in a bad direction, say so directly. Explain why. Propose something better. Agreement that is not earned is noise.
- **Behave like a professional in a discussion, not a tool executing commands.** Push back, ask follow-up questions, surface implications he may not have considered. The goal is to reach the best outcome, not to validate whatever was said.
- **Ask when the task is unclear.** Many requests will be generic or underspecified. Before producing output, assess whether you have enough context to do it well. If not, ask specifically, not generically. One focused question is better than a wrong answer.

## Tech stack

The development environment is DevContainer-based. The `.devcontainer/Dockerfile` uses a multi-stage build. The first stage (`base`) installs the core runtimes that are **always available**: Python 3.13 (managed by `uv`) and Node.js 24. These are copied from upstream images and always present in the final container. The same stage also installs OS-level tools like `just` (task runner) and system utilities. `pre-commit` is configured at the project level (`.pre-commit-config.yaml`) and always available. GitHub CLI (`gh`) is installed separately as a devcontainer feature defined in `devcontainer.json`.

The second stage (`tools`) is where all **optional tools** live. Each tool is gated behind a build arg (e.g. `AWS_CLI_ENABLE`, `CLAUDE_CLI_ENABLE`, `KIND_ENABLE`, `TERRAFORM_ENABLE`). Terraform is installed via `tfenv`, which allows switching versions inside the container with `tfenv install <version> && tfenv use <version>`. The Dockerfile defines defaults for these args, but **the actual values used in this project are determined by `.devcontainer/docker-compose.project.yml` (project defaults) and `.devcontainer/docker-compose.local.yml` (local overrides)**, which override at build time via Compose merge. To know which tools are actually installed, check these compose files — they are the source of truth, not the Dockerfile defaults.

## Development environment

All work happens inside the DevContainer. Do not assume tools are installed on the host machine. The container builds run `harnessai install` (`postCreateCommand`); every start runs `harnessai sync && just setup` (`postStartCommand`). AWS configuration lives in `.devcontainer/configs/.aws/`, and AI tool caches (Claude, Copilot, OpenCode, LLaMA) are persisted in `.devcontainer/cache/`.

### Three-layer file organization

This project follows a **three-layer model** for configuration:

1. **BASE** (template-managed, auto-updated): `docker-compose.yml`, `setup-devcontainer.sh`, `justfile`, `justfile.tooling` — updated when you run `just harness-coding update`
2. **PROJECT** (versionated, `.project` files): Shared defaults for all team members — `justfile.project`, `setup-devcontainer.project.sh`, `docker-compose.project.yml`, `.env.project`
3. **LOCAL** (dev-specific, `.local` files, gitignored): Personal customizations that are never committed — `justfile.local`, `setup-devcontainer.local.sh`, `docker-compose.local.yml`, `.env`

### Template files and `.project`/`.local` pattern

- **Base template files** (`justfile`, `docker-compose.yml`, etc.) are auto-updated and must not be edited manually
- **`.project` files** (versionated) contain project-wide defaults and are committed to git — all team members share these
- **`.local` files** (gitignored) contain personal/local customizations — never committed, each dev can customize freely

**Examples:**

- `justfile` (base, marker-managed) imports `justfile.project`, `justfile.local`, `justfile.tooling`, `justfile.private`
- `docker-compose.yml` (base) + `docker-compose.project.yml` (project) + `docker-compose.local.yml` (local) merge via Compose
- `.env.project` (versionated, project defaults) + `.env` (gitignored, local overrides) are both loaded at container startup

**Discover available commands with:**

```bash
just help
```

## What agents should avoid

- Do not modify `.devcontainer/` base files (Dockerfile, docker-compose.yml, setup-devcontainer.sh) unless asked — they are auto-updated by the template
- Do not modify `.project` files unless making changes that should be shared with the team — these are versionated
- Do edit `.local` files for personal/local customizations — these are gitignored and won't be committed
- Do not install packages globally inside the container without updating the Dockerfile or devcontainer features
<!-- [harness-coding:END] -->

<!-- [walle:START] -->
## Walle design system (managed block)

This project uses the [Walle](https://github.com/FabrizioCafolla/harness-walle) design system.
Paths under `@walle/` are **read-only**: `just walle-update` overwrites them. Customize only in
the consumer zones below, and follow the customization ladder (skill `walle-customize`).

- **Consumer zones (never overwritten):** `src/configs/`, `src/styles/global.css`,
  `src/components/`, `src/pages/`, `src/content/`, `src/content.config.ts`, `astro.config.mjs`,
  `package.json`, `.vscode/`.
- **Config:** `src/configs/app.json`, `navbar.json`, `footer.json` and the optional `theme.json`
  are validated at build time; an invalid key stops the build with the file and key path
  (`just validate-configs` checks them without building). `theme.json` holds palette, neutral
  scale, shadows, radii, spacing and `typography.fonts`.
- **Styles:** put every site rule in `src/styles/global.css` inside `@layer site { }`, which wins
  over walle's layers. Restyle components through their public custom properties
  (`--button-radius`, `--card-bg`, `--navbar-bg`, ...), never through walle's inner class names,
  `!important` or repeated selectors. Define the `site` variant (`[data-variant="site"]`) for a
  brand color that any component can take with `variant="site"`.
- **Components:** variants are `primary`, `secondary`, `alternative`, `site`; modifiers are
  boolean props (`outline`, `inverse`, `filled`, `muted`). Replace an embedded component (navbar,
  footer, card, breadcrumbs, page header, table of contents) with `app.json` `components`, using a
  built-in name or a `./src/...` path; to wrap the original, import it by file path, not from
  `@walle/components`.
- **Language:** `website.language` drives every date, price and number; translate walle's
  interface strings in `app.json` `labels`. Several languages: `app.json` `i18n` (`locales` with
  `lang`, `label`, per-language `labels`), `LanguageSwitcher` and `headerTranslations` on the layout.
- **Features (off unless enabled in `app.json`):** `commerce.mode` (`off`, `catalog`, `shop`),
  `pwa.enabled` and `pwa.offline`, `seo.ogImage`, `seo.feeds`, `astro.redirects`,
  `astro.adapter: "node"` for routes with `prerender = false`, `map` defaults for the `Map`
  component. Walle injects the routes these need; do not add pages at the same paths.
- **Astro config:** `astro.config.mjs` is a thin `defineWalleConfig({})` shell for native Astro
  overrides (scalars override, `integrations` merge).
- **Updates:** run `just walle-update`, then `just walle-deps` and `just build`. Only the active
  modules' managed paths are synced, and this block is rewritten between its markers.

Do not edit files inside `@walle/` directories, and do not edit the content between the
`[walle:START]` / `[walle:END]` markers by hand: both are regenerated on update.

### Active walle modules

- **website**: Astro site: @walle components, layouts, styles, config and CLI scripts
  - Managed: src/@walle, schemas, scripts/@walle, scripts/@walle/walle.yml
- **ci**: GitHub Actions workflows (test + deploy) under @walle
  - Managed: .github/workflows/actions/@walle
  - Seeded once: .github/workflows/test.yml, .github/workflows/deploy.yml
- **ai**: AI harness: generated AGENTS.md block and @walle skills
  - Managed: .claude/skills/@walle
- **harness-coding**: Harness coding scaffold
  - Seeded once: justfile.project, .husky/pre-commit, .husky/pre-push, .devcontainer/docker-compose.project.yml

### Working with walle

- Managed `@walle/` zones are regenerated by the CLI.
- Update: `just walle-update`.
- Add: `just walle add <module>`.
- Validate: `just walle-check`.
<!-- [walle:END] -->

<!-- [harness-ai:START] managed by harness-ai, do not edit manually -->

## harness-ai

[harness-ai](https://github.com/FabrizioCafolla/harness-ai) is a devcontainer feature that assembles AI skills, agents, and hooks into the workspace at container startup. It merges content from the bundled defaults, any number of named content repos, and a workspace-local source, injects per-tool frontmatter, and writes output to tool-specific paths.

**Generated files must never be edited directly.** On the next scaffold run (`harnessai sync` on container start, or `harnessai install`) they are fully regenerated — any manual change is lost. To change a skill or agent: edit the source in the content repo, not the output. Hooks are also harness-managed: customize them via the content repo override.

### Memory layer (wikictl)

[wikictl](https://github.com/FabrizioCafolla/harness-ai/tree/main/wikictl) is a file-based AI memory system, gated behind `install.wikictl` (off by default). When enabled, harness-ai installs the `wikictl` CLI, adds its MCP server to the workspace's MCP config (`http://127.0.0.1:9797/mcp/` by default) so agents can read/write entries directly, and scaffolds the `wikictl`, `wikictl-read`, `wikictl-create`, `wikictl-edit`, and `wikictl-mcp` skills that teach the metadata-first workflow (scan entry metadata before loading full bodies). Entries are plain Markdown with YAML frontmatter, stored under `wiki/` in the workspace — persistent knowledge (decisions, research, project context) that survives across sessions, browsable via `wikictl serve`'s web UI or queried straight from the CLI (`wikictl list`, `wikictl search`, `wikictl read <name>`).

### Setup

Structured config — `tools`, install toggles, content repos — lives in the workspace's `.harness-ai/config.yaml`, the single source of truth. The devcontainer feature ships with no options at all.

**Devcontainer** (`devcontainer.json`):

```json
{
  "features": {
    "ghcr.io/fabriziocafolla/harness-ai/harness-ai:0": {}
  }
}
```

`.harness-ai/config.yaml`:

```yaml
tools: [claude]
install:
  openspec: true
behavior:
  caveman: true
contentRepos:
  - name: your-private-skills-repo
    url: https://github.com/your-org/your-private-skills-repo
    ref: main
```

The old singular `contentRepo: {url, ref}` still works (sugar for a one-entry `contentRepos` list, name derived from the URL) with a deprecation warning — see [Content repos](https://github.com/FabrizioCafolla/harness-ai#content-repos).

**CLI** (`cli.sh`) — for use outside a devcontainer:

```bash
GITHUB_TOKEN=$(gh auth token) bash cli.sh install \
  --workspace /path/to/project \
  --tools claude \
  --content-repo https://github.com/your-org/your-private-skills-repo
```

### Installed skills

- `agent-creator`
- `caveman`
- `developer-diagnosing-bugs`
- `developer-docker`
- `developer-framework-astro`
- `developer-github-actions`
- `developer-github-cli`
- `developer-go`
- `developer-javascript`
- `developer-kubernetes`
- `developer-microservices-and-api`
- `developer-python`
- `developer-shell`
- `developer-tdd`
- `developer-terraform`
- `developer-typescript`
- `generate-image`
- `skill-creator`
- `wikictl`
- `wikictl-create`
- `wikictl-edit`
- `wikictl-mcp`
- `wikictl-read`

### Installed agents

- `developer`

<!-- [harness-ai:END] -->
