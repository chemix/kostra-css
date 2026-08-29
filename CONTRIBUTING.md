# Contributing to kostra

kostra is a **single-file, pure-CSS design system** where the class name is
the entire API. Three kinds of contribution keep it growing without bloating:

- **Plugins** — the default growth path. Beyond-core, situational, pure-CSS
  building blocks (a status bar, a toolbar, a titlebar). New work almost always
  belongs here.
- **Palettes** — a named color identity: the complete token set, both schemes,
  applied at vendor time. New *colors* go here; new token *names* do not exist.
- **Core** — the small, frozen set of primitives in `kostra.css`. Additions are
  possible but must be **explicitly argued**, never slipped in.

Read [AGENTS.md](./AGENTS.md) for the architecture,
[docs/plugin-system.md](./docs/plugin-system.md) for the plugin system's design
and rationale, and [docs/palette-system.md](./docs/palette-system.md) for the
palette system's.

## Which bucket is my idea?

Decide this **before** writing code — it determines where the work goes:

| Bucket | Test | Where it lives |
|---|---|---|
| **Core** | Pure CSS **and** a near-universal primitive (button, input, table…). | `src/client/styles.css`. Frozen by default — see below. |
| **Plugin** | Pure CSS but *situational* — win32-flavored app chrome (status bar, toolbar, titlebar, menubar, breadcrumb, groupbox, tree via nested `<details>`, static splitter via CSS `resize`), or an opt-in add-on like `theme-toggle`. | `src/client/plugins/<id>/`. |
| **Palette** | A different **look**, not a different component: new values for the existing color tokens, in both schemes. | `src/client/palettes/<id>/`. |
| **Out of scope → shadcn** | Needs shipped JavaScript (tab switching, tooltip, combobox, drag-to-resize, sortable columns, charts, rich editors), or runtime skin switching / per-user themes. | Not kostra. Reach for [shadcn/ui](https://ui.shadcn.com). |

Native interactive HTML (`<details>`, `<dialog>`, native form controls) is fair
game. **kostra-shipped JS is not** — that boundary is what keeps the clean
exit-to-shadcn story honest.

## Development setup

Requires [Bun](https://bun.sh).

```bash
bun install
bun run dev            # http://127.0.0.1:3032 — /, /html, /preact, /plugins,
                       #   /palettes
bun test               # skeleton invariants (must pass)
bun run build          # build:palettes + build:css + build:plugins + static
                       #   build into dist/
```

- `bun run build:palettes` — renders `src/client/palettes/*` into the skill,
  regenerates `palettes/catalog.md` + `palettes/TOKENS.md`, and splices the
  `default` palette into the zone of `src/client/styles.css`. **It runs first**,
  because `build:css` fans that file out.
- `bun run build:css` — syncs `src/client/styles.css` → `public/kostra.css` +
  the skill copy (they must stay byte-identical; a test guards it).
- `bun run build:plugins` — builds `src/client/plugins/*` into the skill and
  regenerates `plugins/catalog.md`.

### The rendered cascade test

`tests/skeleton.test.ts` checks the *text* of the layer contract; `tests/cascade.test.ts`
checks that it actually **behaves**. It loads `public/kostra.css` and a real
`plugin.css` into a headless browser and reads back computed colors, asserting
that a plugin rule beats the core rule it targets, that a consumer's unlayered
CSS beats both layers, and that neither depends on which stylesheet loads first
(it runs both orders, including plugin-before-core). Expected colors are
resolved from the live custom properties, so retuning a token cannot break it.
It does the same for palettes: `light-dark()` tokens resolve to the light half
by default, a `monochrome`-spliced stylesheet really renders monochrome, and
`theme-toggle` flips the computed colors under `[data-theme]` — in both
stylesheet orders, on `<html>` and on a subtree island. Run it alone with
`bun run test:cascade`.

It needs `Bun.WebView` — Bun ≥ 1.4, plus an installed Chrome/Chromium/Edge/Brave
on Linux and Windows (macOS uses system WebKit). Where that is missing the whole
suite **skips** with a one-line reason instead of failing, so `bun test` stays
green on older Bun and on browserless CI. A skip is not a pass: if you touch
layer statements, make sure you see it actually run. CI runs the suite with
`CASCADE_REQUIRED=1`, which turns a missing backend into a hard failure rather
than a skip — `ubuntu-latest` ships Chromium, so on the runner it always runs
for real.

---

## Contributing a plugin (the common path)

A plugin is **data** consumed by the `kostra-css` skill. Its source of truth is
one folder: `src/client/plugins/<id>/`.

### 1. Scaffold the folder

```
src/client/plugins/<id>/
  plugin.css      # the component — pure CSS, @layer kostra-plugins
                  #   (prefixed by `@layer kostra, kostra-plugins;`)
  README.md       # frontmatter + usage + wiring contract + shadcn-map
  example.html    # paste-ready snippet (+ non-normative JS if it needs wiring)
```

Look at [`status-bar`](./src/client/plugins/status-bar/) as the reference.

### 2. `plugin.css` — the rules

- Wrap **all** rules in `@layer kostra-plugins { … }` (a *sibling* of `kostra`,
  declared after it in `kostra.css`, so it sorts after `@layer kostra` while a
  consumer's unlayered utilities still win). Not `kostra.plugins` — a nested
  sub-layer loses to every rule written directly in `kostra`, whatever its
  specificity.
- **Repeat the order statement above your block**, so the file is safe to load
  before `kostra.css` (layer order is fixed at first registration; a repeated
  statement is a no-op). A test enforces it:

  ```css
  @layer kostra, kostra-plugins;

  @layer kostra-plugins {
    /* …rules… */
  }
  ```
- Use **core kostra tokens only** (`var(--card)`, `var(--border-soft)`,
  `var(--muted-foreground)`, …). No hardcoded colors or radii; dark mode then
  works automatically. Derive hover shades with `color-mix(in oklab, …)` like
  core does.
- **Never depend on another plugin** — plugins are self-contained so append
  order is irrelevant and every install is atomic.
- Respect `prefers-reduced-motion` for any animation.

### 3. Naming — bare, unprefixed, BEM-ish

Identical grammar to core so the consumer never feels the core/plugin seam:
`.status-bar`, `.status-bar__section`, `.status-bar--busy`. The **top-level base
class must equal the plugin `id`**. No Tailwind-colliding names (`.flex`,
`.gap-2`, …). Uniqueness across the catalog is guaranteed by curation + the
skeleton test.

### 4. `README.md` — frontmatter + docs

Frontmatter drives the generated catalog, so keep the keys exact:

```markdown
---
id: status-bar
summary: One-line description shown in the catalog.
version: 1
tags: [chrome, footer, layout, win32]
demo: /plugins#status-bar
---
```

| Key | Meaning |
|---|---|
| `id` | Plugin id = folder name = base class. |
| `summary` | One line for the catalog row. |
| `version` | **Monotonic integer**, starts at `1`. Bump on any change. |
| `tags` | Comma list inside `[...]`. |
| `demo` | Optional link to the `/plugins` demo anchor. |

The body documents **usage**, an anatomy table, the **wiring contract**, layout
notes, and a **shadcn map** (most win32 chrome has none — say so; plugins carry
no `MAPPING.md` entry).

### 5. The wiring contract (dynamic without JS)

A plugin ships only CSS, which reacts to state (classes / `data-*` /
attributes). If your component has any dynamic aspect, document the **client-side
API it expects** — e.g. "this CSS keys off `.status-bar--busy`; toggle it
however your stack likes." Do **not** ship JS. `example.html` may show *one*
vanilla-JS way to drive it, explicitly marked **non-normative**.

### 6. `example.html` — paste-ready

A self-contained, openable snippet. Link core + the plugin CSS, show the real
markup, and (if the plugin needs wiring) include one non-normative `<script>`.

### 7. Add a demo to `/plugins` (encouraged)

Add a section to [`src/client/pages/plugins/index.html`](./src/client/pages/plugins/index.html)
using the `.ds-*` showcase chrome: an inline live demo, a JS:api block if it
needs wiring, and the paste markup. `/html` and `/preact` stay **core-only** —
do not add plugins there.

### 8. Build & verify

```bash
bun run build:plugins   # emits the skill subset + regenerates catalog.md
bun test                # id/class uniqueness, skill==source, catalog==regen
```

**Never hand-edit `plugins/catalog.md`** — it's generated. If it changes, it's
because your frontmatter did.

---

## Contributing a palette

A palette is the project's **color identity**: the complete color token set,
both schemes, applied **once at vendor time** by replacing the substitution zone
of the consumer's `kostra.css`. It is data, like a plugin — source of truth is
one folder, `src/client/palettes/<id>/`, and the build renders it.

Colors only. Radii, type and motion are core-owned structure and live *outside*
the zone. And the token **names are frozen** — they are the shadcn contract. If
your look needs a name core does not have, that is a core change, argued
separately; it is not a palette.

### 1. Scaffold the folder

```
src/client/palettes/<id>/
  palette.css     # the complete token set — one :root, light-dark() pairs
  README.md       # frontmatter + the palette's intent + a computed contrast table
```

Read [`default`](./src/client/palettes/default/) for the reference shape (its
README has a "What the renderer adds" section) and
[`monochrome`](./src/client/palettes/monochrome/) for a palette that argues its
own deviations.

### 2. `palette.css` — author values only

- **One top-level `:root` rule.** Prose above it is source-only and dropped on
  render.
- **Every token in [`palettes/TOKENS.md`](./.claude/skills/kostra-css/palettes/TOKENS.md),
  and nothing else.** No partial palettes: a missing token does not fall back to
  a default, the rule using it renders with *nothing*. Aliases count as
  definitions (`--card-foreground: var(--foreground)` says "same color").
- **Both modes, deliberately.** Every value is a `light-dark(<light>, <dark>)`
  pair unless it is genuinely mode-invariant — and a dark mode that is the light
  mode on a dark background is not a dark mode. Both halves get chosen.
- **Contract semantics survive.** `--muted` is a *surface* and
  `--muted-foreground` is *text*; `--accent` is a subtle hover surface that
  `--accent-foreground` must read on; `--ring` must be visible against `--card`
  and `--background`.
- **Declare `--select-chevron-color`, never a data URI.** The build generates
  `--select-chevron` (and the per-palette `toggle-patch.css`) from it; a test
  asserts the URL-encoded hex matches.
- **No zone machinery in the source** — no markers, no manifest line, no
  generated chevron URI, no `@media (prefers-color-scheme: dark)` block. The
  renderer adds exactly those; a test rejects them in the source.
- `--overlay`, `--surface-translucent` and `--ring-destructive` are real
  choices, not leftovers: their alphas differ per mode, and an overlay must
  actually dim the page in **both**.

### 3. `README.md` — frontmatter + a *computed* contrast table

```markdown
---
id: monochrome
summary: One-line description shown in the catalog.
version: 1
tags: [monochrome, neutral, high-contrast, greyscale]
---
```

Same keys and rules as a plugin (`version` is a **monotonic integer**, bumped on
any change). The body says what the palette is *for*, argues any deliberate
deviation, and carries the contrast table — **computed, not asserted**. Never
claim conformance you did not calculate. Targets, checked in **both** modes:

| Pair | Target |
|---|---|
| `--foreground` on `--background` / `--card` / `--popover` / `--muted` | ≥ 7:1, never below 4.5:1 |
| `--muted-foreground` on `--background` and `--card` | ≥ 4.5:1 (it carries real text) |
| `--primary-foreground` on `--primary`, `--destructive-foreground` on `--destructive`, `--accent-foreground` on `--accent` | ≥ 4.5:1 |
| `--border` on `--background` and `--card` | ≥ 1.5:1 (hairlines must be visible); `--border-soft` may go lower, it is a whisper by design |
| `--success` / `--warning` / `--destructive` as text on `--background` | ≥ 4.5:1, and separated from each other by **lightness**, not hue alone |

A number that misses its target is not automatically a rejection — but it must
be *named* in the README as a known deviation, the way `default` names its two.

### 4. Add it to the `/palettes` gallery

The dev server and the static build generate the two-scheme preview for every
palette they find (`/palettes/<id>/preview.html`, one palette-agnostic document
over a `kostra.css` spliced with *your* zone) — but the page itself is
hand-written. Add your palette's section to
[`src/client/pages/palettes/index.html`](./src/client/pages/palettes/index.html):
a catalog row mirroring `catalog.md`, the preview `<iframe>`, and the contrast
table from your README.

### 5. Build & verify

```bash
bun run build:palettes  # renders the skill subset, catalog.md, TOKENS.md
bun run build:css       # only if the zone in styles.css changed (default only)
bun test                # exact token set, frontmatter, chevron URIs, regen match
```

**Never hand-edit `palettes/catalog.md`, `palettes/TOKENS.md`, the rendered
`palettes/<id>/palette.css`, `toggle-patch.css`, or the zone inside
`src/client/styles.css`** — all five are generated. If they change, it is
because your source did.

---

## Contributing to core

Core is **frozen by default** — the current primitive set is treated as done. A
core addition must clear a higher bar and be argued in the PR:

- Pure CSS **and** near-universal (not situational — that's a plugin).
- **shadcn vocabulary:** take the name and variant names from the corresponding
  shadcn component (`.btn--outline`, `.badge--destructive`). No shadcn
  counterpart → mark it a **kostra extension** in a CSS comment.
- **No Tailwind-colliding utilities.** kostra coexists with Tailwind via
  `@layer`; colliding names break that.
- **No component that needs its own JS.**

When accepted, a core change touches several files together:

- `src/client/styles.css` — the rule, in `@layer kostra`, with a section comment.
- **Both** showcases: `src/client/pages/html/index.html` and, mirrored,
  `src/client/pages/preact/main.tsx` (same class names — that's the
  framework-agnostic proof).
- `MAPPING.md` — the token/class → shadcn row.
- The skill catalog `.claude/skills/kostra-css/SKILL.md` (+ `examples/` where it
  helps).
- `bun run build:css`, then `bun test`.

A core change that adds a **color** token is the expensive kind: the token set
is frozen precisely because *every* palette then has to define it (and
`TOKENS.md`, being generated from the required set, changes under all of them).
Use an existing token, or argue the addition on its own.

---

## Acceptance gates

A plugin PR is merge-ready when it:

- [ ] **passes `bun test`**;
- [ ] is **pure CSS, no shipped JS**;
- [ ] ships the component (`plugin.css` in `@layer kostra-plugins`, core tokens
      only);
- [ ] ships a **vanilla-JS-free paste snippet** (`example.html`) — with a
      **non-normative vanilla-JS demo** if the component needs client wiring;
- [ ] documents a **JS:api / wiring contract** in `README.md` when it has
      dynamic state;
- [ ] has a unique `id` / base class and a regenerated `catalog.md`.

A palette PR is merge-ready when it:

- [ ] **passes `bun test`**;
- [ ] defines **exactly** the token set of `TOKENS.md` — nothing missing,
      nothing extra;
- [ ] chooses **both modes** deliberately — every value a `light-dark()` pair
      unless it is genuinely mode-invariant;
- [ ] keeps the **contract semantics** (surface vs text, no renamed or
      repurposed token);
- [ ] declares `--select-chevron-color` and **no hand-written data URI**;
- [ ] carries **no zone machinery** in the source (no markers, no manifest, no
      generated chevron block);
- [ ] documents **computed** contrast numbers in `README.md` for both modes,
      with any miss named as a known deviation;
- [ ] has a unique `id`, well-formed frontmatter and a regenerated
      `catalog.md` / `TOKENS.md` / skill subset.

The maintainer merges, which is what keeps the catalog curated (and name
uniqueness real). A stale install may reinvent a component that exists upstream
but isn't in its bundled catalog yet — the fix is to re-vendor the skill;
kostra never phones home.

## Commit messages

Git history is this project's activity log. Use a **terse imperative subject**
(≤ ~60 chars, no period) and a body that leads with **why**:

```
Add the toolbar plugin

Why
  <the human-level motivation — the problem or request>
What
  <concrete changes, new files marked (new)>
How it works now
  <how the system behaves after this commit>
```

Don't restate the diff, and keep one concern per commit.

## Reporting "this could be a plugin"

When Claude (via the skill) builds a component ad hoc and notes "this looks
reusable — it could be a kostra plugin," that's an invitation, not an
auto-contribution. Open a PR the ordinary way; a maintainer curates it in.
