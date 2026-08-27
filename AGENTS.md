# AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun install            # install (single runtime dep: preact)
bun run dev            # Bun.serve with --watch, http://127.0.0.1:3032
bun start              # same server without watch
bun run build:css      # sync src/client/styles.css → public/ + skill
bun run build:plugins  # build src/client/plugins/* → skill subset + catalog.md
bun run build          # build:css + build:plugins + static build into dist/
bun test               # run tests/skeleton.test.ts
bun test tests/skeleton.test.ts -t "stylesheet"   # single test by name
```

Host/port override via `KOSTRA_HOST` / `KOSTRA_PORT` (see `.env.example`).
The dev server has no build step — it imports HTML/TSX directly via Bun's
native HTML loader.

## Architecture

Kostra is a **single-file CSS design system** (`src/client/styles.css`) plus
three showcase pages that double as documentation (`/html`, `/preact` for
core; `/plugins` for the plugin catalog). The Bun server exists only to
render those pages locally during development.

**Production is static.** The public showcase is the `dist/` build deployed
to GitHub Pages by CI (`.github/workflows/pages.yml`); there is no runtime
process. `scripts/build.ts` pre-bundles the pages (including the Preact TSX)
with `Bun.build()` and keeps the same URL structure (`/`, `/html`, `/preact`,
`/plugins`, plus `/kostra.css` as downloadable distributable), using relative
asset and nav URLs so the output works from any base path (GitHub Pages
serves it under a `/kostra-css/` subpath). Run `bun run build` to reproduce
the build locally in `dist/` (gitignored).

### What ships vs. what doesn't

- `src/client/styles.css` — **source of truth**. Edit this file. The
  showcase routes (`/html`, `/preact`, `/`) link it directly.
- `public/kostra.css` — distributable copy. Consumers grab this file
  (curl, manual copy, vendor it into their repo). Kept in sync by
  `bun run build:css`.
- `.claude/skills/kostra-css/kostra.css` — bundled copy inside the
  portable Claude Code skill. Same content, same sync mechanism. The
  skill folder (`SKILL.md` + `kostra.css` + `examples/`) is the
  drop-in plugin form — copy it into another project's
  `.claude/skills/` and Claude there knows how to use kostra.
- `MAPPING.md` — migration cheat-sheet (kostra tokens/classes →
  Tailwind + shadcn/ui equivalents). Update it whenever you add or
  rename a token or component class.
- `src/client/showcase.css` — **not** part of the design system. It is
  the page chrome used by `/html` and `/preact` (`.ds-*` classes for
  the swatches, table-of-contents, section layout). Do not put
  design-system classes in here, and do not import it from consumer
  projects.

The sync invariant (`src/client/styles.css == public/kostra.css ==
.claude/skills/kostra-css/kostra.css`) is enforced by the skeleton
test. After editing the source, run `bun run build:css` before
committing.

### Routes (`src/server.ts`)

Bun's route map with directly-imported HTML modules:

- `/` → `src/client/index.html` — intro / docs
- `/html` → `src/client/pages/html/index.html` — plain-HTML showcase
- `/preact` → `src/client/pages/preact/index.html` → `main.tsx` — Preact showcase
- `/plugins` → `src/client/pages/plugins/index.html` — plugin catalog + demos
- `/healthz` → `ok\n`

`/html` and `/preact` render the **same components with the same class
names**. They are the source of truth for how each class should be used,
and they verify the design system is framework-agnostic. When you add or
change a token/class in `styles.css`, update both showcases.

### CSS-first contract

- The class name is the entire API. No `cva`, no `clsx`, no component
  wrappers. Examples live in the showcases.
- Tokens directly implement the **shadcn theme contract**
  (`--background`, `--foreground`, `--primary`, `--muted-foreground`,
  `--ring`, `--radius`, …) — the `:root`/dark block is a drop-in shadcn
  theme. Tokens beyond the contract (`--success`, `--warning`,
  `--border-soft`, …) are kostra extensions and are separated by an
  explicit `/* kostra extensions */` comment in the CSS. The full
  token/class mapping lives in `MAPPING.md`.
- Layer structure: token `:root`/dark blocks are **unlayered** (both
  kostra and a coexisting Tailwind see them); all component rules live
  in `@layer kostra`, so a consumer's unlayered utilities (e.g.
  Tailwind) deterministically override kostra without specificity wars.
- Interactive primitives use native HTML wherever possible — e.g. the
  dropdown is `<details>/<summary>` with no JS.
- `color-scheme: light dark` is set on `:root`; light values and dark
  overrides (`prefers-color-scheme: dark`) live in the same file.

#### Component and naming rules

- **Variants follow shadcn:** every new kostra component takes its name
  and variant names from the corresponding shadcn component
  (`ui.shadcn.com/docs/components`) — e.g. `.btn--outline`,
  `.badge--destructive`. When no shadcn counterpart exists (dot/status,
  `badge--success`), it is a kostra extension and must be marked as
  such in the CSS.
- **No Tailwind-colliding utilities:** never introduce utility classes
  that collide with Tailwind names (`.flex`, `.text-sm`, `.gap-2`, …).
  Kostra coexists with Tailwind via `@layer`; colliding class names
  would break that coexistence.
- **No components requiring their own JS:** anything that needs
  kostra-shipped JS (tabs, tooltip and similar) does not belong in
  kostra — that is Base UI/shadcn territory. This keeps kostra minimal
  and the migration boundary clean. Native interactive HTML is fine:
  the `<details>/<summary>` dropdown and `<dialog>` + `showModal()`
  (a line of inline script in the consumer/showcase is OK; `kostra.css`
  itself ships zero JS).

### Plugins

Beyond-core building blocks (win32-flavored app chrome) live in a curated
plugin catalog. The design rationale is in
[`docs/plugin-system.md`](./docs/plugin-system.md); the durable rules are here.

**Three buckets** decide where a new component goes:

- **Core** (`src/client/styles.css`) — pure CSS **and** a near-universal
  primitive. The current core set is treated as **frozen**.
- **Plugin** (`src/client/plugins/<id>/`) — pure CSS but situational app
  chrome (status bar, toolbar, titlebar, menubar, breadcrumb, groupbox).
  **This is the default growth path** for new work.
- **Out of scope → shadcn** — anything that needs kostra-shipped JS (tab
  switching, tooltip, combobox, drag-to-resize, sortable columns). Native
  interactive HTML (`<details>`, `<dialog>`) is still fair game.

Core extensions remain *possible*, but must be **explicitly argued and called
out** in the change that introduces them — never smuggled in alongside other
work. When in doubt, write a plugin.

**Topology** mirrors the `styles.css` sync pattern, except the skill copy is a
built *subset*, not a byte-mirror:

- `src/client/plugins/<id>/` — **source of truth**: `plugin.css`, `README.md`
  (frontmatter + usage + wiring contract + optional shadcn-map),
  `example.html`. Tests and dev metadata stay here.
- `.claude/skills/kostra-css/plugins/` — `bun run build:plugins` emits the
  skill-necessary subset plus the generated lean index `catalog.md` (one row
  per plugin). The index is generated, never hand-edited.
- Plugin CSS lives in `@layer kostra-plugins` and reaches a consumer as the
  **companion file `kostra-plugins.css`** — never merged into `kostra.css`,
  which stays pristine and curl-updatable. A zero-plugin app still ships
  exactly one file.
- `styles.css` declares `@layer kostra, kostra-plugins;` up front, and **every
  `plugin.css` repeats that statement** above its own block — so the order
  holds whichever file the browser parses first, while the consumer's
  unlayered utilities (e.g. Tailwind) still win over both. Two traps, both
  already paid for:
  - The layers are **siblings on purpose**. A nested `kostra.plugins` would
    put plugins in a sub-layer of `kostra`, and rules written *directly* in a
    layer beat that layer's sub-layers — every core rule would outrank every
    plugin rule regardless of specificity. Never reintroduce the dot notation.
  - Layer order is fixed at **first registration**, so the statement in
    `styles.css` alone is not enough: load the companion first (the dev server
    does exactly this) and the plugin block registers `kostra-plugins` before
    `kostra` exists, sorting it *before* core. Hence the repeat. Never drop it.
- The `/plugins` page is the plugin showcase; `/html` and `/preact` stay
  **core-only**.

Plugin authoring rules: pure CSS, no JS — dynamics are the consumer's job, so
the README documents the *wiring contract* (which classes/attributes the CSS
keys off) and `example.html` may show one **non-normative** vanilla-JS way to
drive it. Core tokens only, and never a dependency on another plugin, so
append order is irrelevant and every install is atomic. Names are bare,
unprefixed and BEM-ish, in the same grammar as core (`.status-bar`,
`.status-bar__section`, `.status-bar--busy`) — the consumer should not feel
the core/plugin seam.

### Preact specifics

- `tsconfig.json` sets `jsx: react-jsx` with `jsxImportSource: preact`.
- The Preact showcase uses HTML-style `class=` (not `className=`) so JSX
  visually matches the `/html` markup side-by-side. Keep that convention
  when editing `main.tsx`.
- To migrate a consumer to React, alias `"react": "preact/compat"` — no
  markup changes needed.

### Skeleton invariants

`tests/skeleton.test.ts` enforces:

- `dependencies` is exactly `["preact"]` — do not add runtime deps.
- `styles.css` contains the core tokens (`--background`, `--foreground`,
  `--primary`, `--radius-sm`, `--shadow-md`).
- `server.ts` keeps the three showcase routes wired.
- `public/kostra.css` and `.claude/skills/kostra-css/kostra.css` match
  `src/client/styles.css` byte-for-byte. Drift → run `bun run build:css`.
- `styles.css` declares `@layer kostra, kostra-plugins;` and no `@layer`
  statement there nests plugins under core (`kostra.plugins`).
- Plugin ids and top-level class names are unique, each `plugin.css` is
  scoped to `@layer kostra-plugins` and repeats `@layer kostra,
  kostra-plugins;` above its block, the skill's plugin subset matches the
  source, and `plugins/catalog.md` matches what regeneration produces.
  Drift → run `bun run build:plugins`.

If you intentionally change one of these (e.g. add a dep), update the
test in the same commit.
