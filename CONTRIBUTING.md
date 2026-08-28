# Contributing to kostra

kostra is a **single-file, pure-CSS design system** where the class name is
the entire API. Two kinds of contribution keep it growing without bloating:

- **Plugins** — the default growth path. Beyond-core, situational, pure-CSS
  building blocks (a status bar, a toolbar, a titlebar). New work almost always
  belongs here.
- **Core** — the small, frozen set of primitives in `kostra.css`. Additions are
  possible but must be **explicitly argued**, never slipped in.

Read [AGENTS.md](./AGENTS.md) for the architecture and
[docs/plugin-system.md](./docs/plugin-system.md) for the plugin system's design
and rationale.

## Which bucket is my idea?

Decide this **before** writing code — it determines where the work goes:

| Bucket | Test | Where it lives |
|---|---|---|
| **Core** | Pure CSS **and** a near-universal primitive (button, input, table…). | `src/client/styles.css`. Frozen by default — see below. |
| **Plugin** | Pure CSS but *situational* — win32-flavored app chrome (status bar, toolbar, titlebar, menubar, breadcrumb, groupbox, tree via nested `<details>`, static splitter via CSS `resize`). | `src/client/plugins/<id>/`. |
| **Out of scope → shadcn** | Needs shipped JavaScript (tab switching, tooltip, combobox, drag-to-resize, sortable columns, charts, rich editors). | Not kostra. Reach for [shadcn/ui](https://ui.shadcn.com). |

Native interactive HTML (`<details>`, `<dialog>`, native form controls) is fair
game. **kostra-shipped JS is not** — that boundary is what keeps the clean
exit-to-shadcn story honest.

## Development setup

Requires [Bun](https://bun.sh).

```bash
bun install
bun run dev            # http://127.0.0.1:3032 — /, /html, /preact, /plugins
bun test               # skeleton invariants (must pass)
bun run build          # build:css + build:plugins + static build into dist/
```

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
Run it alone with `bun run test:cascade`.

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
