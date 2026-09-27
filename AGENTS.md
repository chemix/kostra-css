# AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun install            # install (single runtime dep: preact)
bun run dev            # Bun.serve with --watch, http://127.0.0.1:3032
bun start              # same server without watch
bun run build:palettes # render src/client/palettes/* → skill subset, catalog.md,
                       #   TOKENS.md, and splice `default` into styles.css
bun run build:css      # sync src/client/styles.css → public/ + skill
bun run build:plugins  # build src/client/plugins/* → skill subset + catalog.md
bun run build          # build:palettes + build:css + build:plugins + static
                       #   build into dist/ (that order — see Palettes)
bun test               # skeleton invariants + the rendered cascade probe
bun run test:cascade   # the cascade probe alone (needs a browser; else skips)
bun test tests/skeleton.test.ts -t "stylesheet"   # single test by name
```

Host/port override via `KOSTRA_HOST` / `KOSTRA_PORT` (see `.env.example`).
The dev server has no build step — it imports HTML/TSX directly via Bun's
native HTML loader.

## Architecture

Kostra is a **single-file CSS design system** (`src/client/styles.css`) plus
four showcase pages that double as documentation (`/html`, `/preact` for
core; `/plugins` for the plugin catalog; `/palettes` for the bundled color
identities). The Bun server exists only to render those pages locally during
development.

**Production is static.** The public showcase is the `dist/` build deployed
to GitHub Pages by CI (`.github/workflows/pages.yml`); there is no runtime
process. `scripts/build.ts` pre-bundles the pages with `Bun.build()` —
`/preact` is prerendered from its Preact components at build time
(`scripts/prerender.tsx`, `preact-render-to-string`) into static HTML that
ships no Preact runtime, only an inline dialog handler — and keeps the same
URL structure (`/`, `/html`, `/preact`, `/plugins`, `/palettes`, plus
`/kostra.css` as downloadable distributable and the unbundled per-palette
previews under `/palettes/<id>/`), using relative asset and nav URLs so the
output works from any base path (GitHub Pages serves it under a
`/kostra-css/` subpath). Run `bun run build` to reproduce the build locally
in `dist/` (gitignored).

The build bundles a **staged copy** of `src/client` (`dist/.stage/`, removed
afterwards), so the sources the dev server imports stay untouched. In the
staged entry HTML the `styles.css` link is dropped (and `/preact` gets its
prerender); after bundling, every page links the shared, unhashed
`/kostra.css` ahead of its page chunk, so the design system is downloaded
once and cached across pages, and the page CSS chunks carry only
`showcase.css` chrome and plugin CSS (the build fails if a chunk still holds
the design system). Bun's empty `chunk-*.js` files and their `<script>` tags
are removed, so `dist/` ships **no `.js` files** — the only scripts are
inline (the `/plugins` demo script, the `/preact` dialog handler).

### What ships vs. what doesn't

- `src/client/styles.css` — **source of truth**. Edit this file. The
  showcase pages all link it directly in dev; the static build links the
  shared `/kostra.css` (`public/kostra.css`) instead. One region of
  it is *generated*: the palette substitution zone between
  `/* kostra:palette-begin */` and `/* kostra:palette-end */` is written by
  `bun run build:palettes` from `src/client/palettes/default/` — edit the
  palette source, not the zone (see Palettes).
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
  the page chrome used by every showcase page (`.ds-*` classes for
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
- `/preact` → `src/client/pages/preact/index.html` → `main.tsx` — Preact
  showcase, mounted live in dev (the static build prerenders it instead)
- `/plugins` → `src/client/pages/plugins/index.html` — plugin catalog + demos
- `/palettes` → `src/client/pages/palettes/index.html` — palette gallery
- `/kostra.css` → `public/kostra.css` — the downloadable distributable
- `/healthz` → `ok\n`

Plus the raw files the demos need unbundled (Bun's CSS pipeline downlevels
`light-dark()` inside bundled chunks into a `--buncss-*` polyfill that
ignores `color-scheme`): the `theme-toggle` example, its
`plugin.css` and `/palettes/default/toggle-patch.css` (generated by
`build:palettes` — the chevron is the one value `light-dark()` cannot carry),
and `/palettes/:id/{preview.html,kostra.css}`, where the stylesheet is
`styles.css` with that palette spliced into the zone.
In the static build the design system itself also reaches every page
unbundled (the shared `/kostra.css`), and Bun leaves inline `<style>` alone,
so all `light-dark()` on the pages is native; the downlevel caveat still
applies to anything in the bundled page chunks (`showcase.css`, plugin CSS).

`/html` and `/preact` render the **same components with the same class
names**. They are the source of truth for how each class should be used,
and they verify the design system is framework-agnostic. When you add or
change a token/class in `styles.css`, update both showcases.

### CSS-first contract

- The class name is the entire API. No `cva`, no `clsx`, no component
  wrappers. Examples live in the showcases.
- Tokens directly implement the **shadcn theme contract**
  (`--background`, `--foreground`, `--primary`, `--muted-foreground`,
  `--ring`, `--radius`, …) — the palette zone's single `:root` block is a
  drop-in shadcn theme. Tokens beyond the contract (`--success`,
  `--warning`, `--border-soft`, …) are kostra extensions and are separated
  by an explicit `/* kostra extensions */` comment in the CSS. The full
  token/class mapping lives in `MAPPING.md`.
- Layer structure: the token block — i.e. the palette zone — is
  **unlayered** (both kostra and a coexisting Tailwind see them); all
  component rules live in `@layer kostra`, so a consumer's unlayered
  utilities (e.g. Tailwind) deterministically override kostra without
  specificity wars.
- Interactive primitives use native HTML wherever possible — e.g. the
  dropdown is `<details>/<summary>` with no JS.
- `color-scheme: light dark` is set on the structural `:root` (outside the
  palette zone); every color-carrying token is declared **once**, in the
  zone, as a `light-dark(<light>, <dark>)` pair — there is no hand-synced
  `@media (prefers-color-scheme: dark)` override to keep aligned. The one
  exception is `--select-chevron`: a data URI cannot read a custom
  property, so the zone carries a minimal generated dark override for that
  token alone. A *manual* light/dark switch is not core — it is the
  `theme-toggle` plugin (see Palettes).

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
  chrome (status bar, toolbar, titlebar, menubar, breadcrumb, groupbox, tree,
  splitter) or an opt-in add-on (`theme-toggle`). **This is the default growth
  path** for new work.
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

One plugin is deliberately **unlayered**: `theme-toggle`, whose whole body is
`color-scheme` under `[data-theme]`. Core's token block is unlayered, and
unlayered declarations sort after *every* named layer — so a token or
`color-scheme` override written inside `@layer kostra-plugins` could never win.
The skeleton test carries a narrow allow-list for it that still asserts the
unlayered shape, the `:root[data-theme]` (0,2,0) selectors and the rationale
comment in the file. Do not generalise the exemption.

### Palettes

A palette is the project's **color identity**: the complete set of
color-carrying tokens, both schemes, chosen **once at vendor time** and living
*in* the vendored `kostra.css` as its defaults. There is no runtime skin
switching — that is the signal to take the shadcn exit. The design rationale is
in [`docs/palette-system.md`](./docs/palette-system.md); the durable rules are
here.

**The substitution zone.** `styles.css` (and therefore every vendored copy)
carries exactly one delimited, replaceable region:

```css
/* kostra:palette-begin */
/* kostra palette: default @1 · origin: bundled */
:root { --background: light-dark(#f4f4f2, #0e1014); /* … the whole set … */ }
@media (prefers-color-scheme: dark) { :root { --select-chevron: url(…); } }
/* kostra:palette-end */
```

- **Two markers, machine-greppable.** Applying a palette is a string
  replacement between them — no CSS parsing, never an appended override, so
  re-skinning is idempotent by construction.
- **The manifest is the first line *inside* the zone**, in the grammar of the
  plugin manifest: `/* kostra palette: <id> @<version> · origin:
  <bundled|generated|local> */`. Identity and record travel together, so one
  replacement can never leave the file claiming a palette it no longer carries.
  The prose *about* the zone stays outside the markers — it belongs to core.
- **The edit rule for `kostra.css` is amended, narrowly:** nobody edits it
  **outside the palette markers**. Everything outside stays byte-comparable
  with upstream; the zone is the one region expected to differ.
- **The zone is unlayered**, like the token block it replaces — see the cascade
  note below.
- `public/kostra.css` and the skill's bundled copy always carry
  `default @1`; substitution happens only in a consumer's copy.

**Palette owns color, core owns structure.** The zone holds the color-carrying
tokens only — including the shadows (geometry travels with them) and
`--select-chevron-color`. `color-scheme`, the radius scale, type and motion
stay in the structural `:root` *above* the zone, core-owned; a palette never
touches them. Token **names are frozen** — they are the shadcn contract and the
migration escape hatch. A palette that needs a name core does not have is not a
palette, it is a core change, argued separately. A palette is also always
**complete**: a missing token does not fall back to a default, it renders as
nothing, so the build validates every palette against the generated
`TOKENS.md`.

**Topology** mirrors the plugin pattern, with one extra step — the build
splices back into core:

- `src/client/palettes/<id>/` — **source of truth**: `palette.css` (one
  `:root`, `light-dark()` pairs, author values only — no markers, no manifest,
  no generated chevron URI) and `README.md` (frontmatter + intent + a
  *computed* contrast table).
- `bun run build:palettes` renders each palette into a zone (manifest, markers,
  token block, and the `--select-chevron` data URIs **generated** from
  `--select-chevron-color`), splices `default` into `src/client/styles.css`,
  and emits the skill subset `.claude/skills/kostra-css/palettes/` —
  `<id>/palette.css` (the *rendered* zone, markers and manifest included, ready
  to splice), `<id>/README.md`, `<id>/toggle-patch.css` (only when the chevron
  color is mode-dependent), plus the generated lean index `catalog.md` and
  `TOKENS.md`. Both indexes are generated, never hand-edited.
- `splicePalette()` is the *same* function the build and the skill use, so the
  consumer-side substitution mechanism is exercised on every build.
- **Build order matters:** `build:palettes` → `build:css` → `build:plugins` →
  static build. Backwards ships a stale `public/kostra.css`; the sync test
  catches it.
- The `/palettes` page is the gallery (previews, not a product-side switcher);
  `/html` and `/preact` stay core-only.

**The cascade note** (load-bearing, not incidental): unlayered declarations
sort after every named layer, so the unlayered zone beats `@layer kostra` *and*
`@layer kostra-plugins`. Two consequences: no plugin can ever retint core
tokens from inside its layer (which is why substitution, not a companion
override file, is the delivery mechanism), and `theme-toggle` has to be
unlayered too. A consumer's own unlayered `:root { --primary: … }` still wins
on source order — the documented small-tweak escape hatch is intact.

**Re-vendoring** is a transplant, not an overwrite: preserve the zone into the
new file, diff the token *names* against the new default zone and report what
core grew, and only *mention* a newer bundled version — never rewrite colors
silently. No markers in the old file → stop and ask. The procedure lives in the
skill's `SKILL.md`; kostra still never phones home.

### Preact specifics

- `tsconfig.json` sets `jsx: react-jsx` with `jsxImportSource: preact`.
- The Preact showcase uses HTML-style `class=` (not `className=`) so JSX
  visually matches the `/html` markup side-by-side. Keep that convention
  when editing `showcase.tsx` (the components; `main.tsx` only mounts them
  in dev, `scripts/prerender.tsx` renders them for the build).
- To migrate a consumer to React, alias `"react": "preact/compat"` — no
  markup changes needed.

### Skeleton invariants

`tests/skeleton.test.ts` enforces:

- `dependencies` is exactly `["preact"]` — do not add runtime deps.
- `styles.css` contains the core tokens (`--background`, `--foreground`,
  `--primary`, `--radius-sm`, `--shadow-md`).
- `server.ts` keeps all five showcase routes wired (`/`, `/html`,
  `/preact`, `/plugins`, `/palettes`).
- `public/kostra.css` and `.claude/skills/kostra-css/kostra.css` match
  `src/client/styles.css` byte-for-byte. Drift → run `bun run build:css`.
- `styles.css` declares `@layer kostra, kostra-plugins;` and no `@layer`
  statement there nests plugins under core (`kostra.plugins`).
- Plugin ids and top-level class names are unique, each `plugin.css` is
  scoped to `@layer kostra-plugins` and repeats `@layer kostra,
  kostra-plugins;` above its block, the skill's plugin subset matches the
  source, and `plugins/catalog.md` matches what regeneration produces.
  Drift → run `bun run build:plugins`. The `theme-toggle` exemption is
  allow-listed by id and must still be unlayered, `:root[data-theme]`-shaped
  and carry its rationale comment.
- Palette invariants: no color literal lives outside the zone; the zone
  markers and the `default @1 · origin: bundled` manifest are present, in
  order, exactly once, and unlayered; every color token is declared inside
  the zone and every structural token outside it; only one
  `prefers-color-scheme` block survives in the whole file, inside the zone,
  declaring `--select-chevron` alone.
- Per palette: it declares **exactly** the token set of `TOKENS.md` (nothing
  missing, nothing extra), its frontmatter is well-formed, its id unique,
  its source carries author values only (no markers/manifest/generated URI),
  every `light-dark()` is a two-argument pair, and each generated chevron URI
  encodes its declared `--select-chevron-color`. The zone in `styles.css`
  equals `renderPalette("default")` byte-for-byte, and the skill's palette
  tree, `catalog.md` and `TOKENS.md` equal a regeneration. Drift → run
  `bun run build:palettes`.
- `tests/cascade.test.ts` checks the same contracts *behaviorally* in a real
  engine (see `CONTRIBUTING.md`): plugin-over-core, consumer-over-both,
  `light-dark()` resolving light by default, and `theme-toggle` flipping
  computed colors in either stylesheet order.

If you intentionally change one of these (e.g. add a dep), update the
test in the same commit.
