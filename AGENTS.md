# AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun install          # install (single runtime dep: preact)
bun run dev          # Bun.serve with --watch, http://127.0.0.1:3032
bun start            # same server without watch
bun test             # run tests/skeleton.test.ts
bun test tests/skeleton.test.ts -t "stylesheet"   # single test by name
```

Host/port override via `KOSTRA_HOST` / `KOSTRA_PORT` (see `.env.example`).
There is no build step — the server imports HTML/TSX directly via Bun's native HTML loader.

## Architecture

Kostra is a **single-file CSS design system** (`src/client/styles.css`) plus
two showcase pages that double as documentation. The Bun server exists only
to render those pages locally during development.

### What ships vs. what doesn't

- `src/client/styles.css` — the distributable artifact. The entire design
  system is in this one file. Consumers copy it into their project; there
  is no npm package, no semver.
- `src/client/showcase.css` — **not** part of the design system. It is the
  page chrome used by `/html` and `/preact` (`.ds-*` classes for the
  swatches, table-of-contents, section layout). Do not put design-system
  classes in here, and do not import it from consumer projects.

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
- Token names follow shadcn/Tailwind convention (`--bg`, `--accent`,
  `--radius-md`, `--shadow-lg`, …) so the stylesheet is swappable for a
  full UI library without rewriting markup.
- Interactive primitives use native HTML wherever possible — e.g. the
  dropdown is `<details>/<summary>` with no JS.
- `color-scheme: light dark` is set on `:root`; tokens hold light values
  today, dark overrides go in the same file when added.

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
- `styles.css` contains the core tokens (`--bg`, `--text`, `--accent`,
  `--radius-sm`, `--shadow-md`).
- `server.ts` keeps the three showcase routes wired.

If you intentionally change one of these (e.g. add a dep), update the
test in the same commit.
