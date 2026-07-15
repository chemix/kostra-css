# AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun install          # install (single runtime dep: preact)
bun run dev          # Bun.serve with --watch, http://127.0.0.1:3032
bun start            # same server without watch
bun run build:css    # sync src/client/styles.css → public/ + skill
bun run build        # build:css + static production build into dist/
bun test             # run tests/skeleton.test.ts
bun test tests/skeleton.test.ts -t "stylesheet"   # single test by name
```

Host/port override via `KOSTRA_HOST` / `KOSTRA_PORT` (see `.env.example`).
The dev server has no build step — it imports HTML/TSX directly via Bun's
native HTML loader.

## Architecture

Kostra is a **single-file CSS design system** (`src/client/styles.css`) plus
two showcase pages that double as documentation. The Bun server exists only
to render those pages locally during development.

**Production is static.** The public showcase is the `dist/` build deployed
to GitHub Pages by CI (`.github/workflows/pages.yml`); there is no runtime
process. `scripts/build.ts` pre-bundles the pages (including the Preact TSX)
with `Bun.build()` and keeps the same URL structure (`/`, `/html`, `/preact`,
plus `/kostra.css` as downloadable distributable), using relative asset and
nav URLs so the output works from any base path (GitHub Pages serves it
under a `/kostra-css/` subpath). Run `bun run build` to reproduce the build
locally in `dist/` (gitignored).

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

If you intentionally change one of these (e.g. add a dep), update the
test in the same commit.
