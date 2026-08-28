# Design: kostra plugin system

**Status:** Implemented (2026-08-27) — the durable rules have graduated to
[`AGENTS.md`](../AGENTS.md) and [`MAPPING.md`](../MAPPING.md); this document is
kept as the historical design artifact.
**Date:** 2026-07-22

This document captures the agreed design for kostra's plugin system. It is a
design artifact, not reference documentation — once implemented, the durable
rules graduate into `AGENTS.md`, `MAPPING.md`, and the skill's `SKILL.md`.

---

## 1. Motivation

kostra core is deliberately tiny — a frozen set of shadcn-shaped primitives
(button, input, select, textarea, card, table, badge, dialog, menu,
status/dot, kbd). Real applications keep needing the same *beyond-core*
building blocks — a footer/status bar, a toolbar, a titlebar — that don't
belong in the minimal core but are wasteful to reinvent on every project.

The plugin system exists so those components are **authored once, curated, and
discoverable**, so that Claude (via the `kostra-css` skill) *reuses* an
existing "status bar" instead of reinventing it. The guiding image is a set of
win32-flavored native-app building blocks: stylistically unified, useful, and
**deliberately less ambitious than shadcn** — kostra stays a pure-CSS
framework and cedes the interactive/JS world to shadcn.

### Goals

- Discovery + reuse of beyond-core components ("don't reinvent the wheel").
- Keep core minimal and the everyday context lean ("nezaplevelí kontext").
- Preserve kostra's identity: pure CSS, no build step for consumers, offline,
  drop-in, the class name is the whole API.
- A single curated catalog (kostra's own), grown by ordinary open-source PRs.

### Non-goals

- No open third-party runtime ecosystem, no plugin registry service.
- No JavaScript shipped by kostra, ever (see §6).
- No automatic updates / phone-home (see §7).
- No à la carte tree-shaking of core (the file is tiny; not worth it).

---

## 2. What a plugin is

A plugin is **data** consumed by the single `kostra-css` skill — not a
separately installable subskill. Its source of truth lives in the main repo at
`src/client/plugins/<id>/`:

| File | Role | Ships to skill? |
|---|---|---|
| `plugin.css` | The component, pure CSS, `@layer kostra.plugins` | yes |
| `README.md` | Frontmatter (id, one-liner, integer version, tags) + usage + description + **wiring contract** + optional shadcn-map + demo URL | yes (as description) |
| `example.html` | Paste-ready snippet; may embed a **non-normative** vanilla-JS reference impl "for inspiration" | yes (paste bits) |
| tests, dev metadata | Author-time validation | **no** — stay in `src` |

### The wiring contract (how "dynamic" works without JS)

kostra ships only the CSS, which *reacts to state* (classes / attributes /
`data-*`). Any dynamic behavior is the consumer's responsibility. So a plugin
that has dynamic aspects documents, in its README, the **client-side API it
expects** — e.g. "this CSS keys off `.status-bar--busy`, `aria-expanded`,
`data-state`; toggle them however your stack likes." The `example.html` may
show *one* pure-JS way to drive it, explicitly marked non-normative. The
developer/agent writes their own wiring for their framework. kostra takes no
stance on jQuery / React / Svelte / vanilla / anything.

### Naming

Bare, BEM-ish, **unprefixed** — identical grammar to core so the consumer never
feels the core/plugin seam: `.status-bar`, `.status-bar__section`,
`.status-bar--busy`. No Tailwind-colliding names. Uniqueness across the
catalog is guaranteed by curation + the skeleton test (not by a namespace
prefix).

---

## 3. Build & distribution topology

kostra already has one answer to "source vs distributed copy": `src/client/
styles.css` is the source; `bun run build:css` fans it out to
`public/kostra.css` and `.claude/skills/kostra-css/kostra.css`; the skeleton
test guards the copies. Plugins ride the same rails, with one twist — the skill
copy is a **built subset**, not a byte-mirror.

- **Source of truth:** `src/client/plugins/<id>/` (full: CSS, README, example,
  tests, dev metadata).
- **Build:** `bun run build` also builds the plugin folder — emits into
  `.claude/skills/kostra-css/plugins/` **only the skill-necessary subset**
  (CSS + description + paste bits; tests/dev cruft left behind), and
  **generates** the lean index `plugins/catalog.md` from each plugin's
  frontmatter. The index is generated, never hand-edited, so it can't drift or
  lie.
- **Guard (skeleton test):** skill plugin output == build output;
  `catalog.md` == what regeneration produces; plugin ids and class-names are
  unique.
- **Showcase:** a dedicated **`/plugins` page** (HTML-only) — how plugins work
  + the catalog + per-plugin demo + JS:api & pure-JS demo where a plugin needs
  client wiring. `/html` and `/preact` stay **core-only** (plugins do not owe
  the both-showcases framework-agnostic proof that core carries).
- **Contributing:** a new **"how to contribute" page** covering both core and
  plugin contributions.

### Two-tier catalog (progressive disclosure)

To keep the everyday context lean, the catalog is two-tier:

```
.claude/skills/kostra-css/
  SKILL.md            # core catalog, unchanged + a short "Plugins" pointer
  kostra.css          # core, unchanged
  examples/           # core examples, unchanged
  plugins/
    catalog.md        # LEAN INDEX — one row per plugin: id · one-liner · tags.
                      #   The ONLY plugin data that enters context by default.
    status-bar/
      plugin.css      # the component's @layer kostra.plugins CSS
      README.md       # usage, description, wiring contract, shadcn-map, demo URL, version
      example.html    # ready-to-paste snippet
    toolbar/ …
```

Claude always reads `catalog.md` (kilobytes); on a hit it reads **only** that
one plugin's folder. The other plugins' CSS never touches context.

---

## 4. Consumer delivery — three-tier file ownership

A chosen plugin's CSS lands in a **companion file**, never in `kostra.css`.
Three files, one owner each:

| File | Owner | Edited by | Notes |
|---|---|---|---|
| `kostra.css` | upstream kostra | nobody (curl to update) | pristine, byte-stable, always updatable |
| `kostra-plugins.css` | the skill (automation) | Claude, on demand | `@layer kostra.plugins`; **header manifest** at top lists installed plugins + integer versions |
| `app.css` (or whatever) | the app / human | humans | custom CSS goes here; kostra never touches it; bundling is the app's problem |

A project using **zero** plugins still ships exactly one file (`kostra.css`) —
the single-file promise holds where it matters. The companion file only comes
into existence when a plugin is actually pulled. Appending plugins into
`kostra.css` itself is rejected: it breaks the pristine/updatable core, the
sync invariant, and the clean exit-to-shadcn story.

The header manifest (e.g. `/* kostra plugins: status-bar @3, toolbar @1 */`) is
the local record of what's installed and at what version — it powers reuse,
idempotency, and the update nudge.

---

## 5. Skill runtime procedure

Baked into `SKILL.md`:

```
Component X requested:
1. Is X a core primitive (in SKILL.md's catalog)?
   → use core kostra.css. Done.
2. Read kostra-plugins.css header. Is X already installed?
   → yes: write the markup only. Never re-append. (idempotent)
3. Read plugins/catalog.md (lean index). Does an X plugin exist?
   → yes: ensure kostra-plugins.css exists + is <link>ed,
          append plugins/X/plugin.css, register "X @version" in the header,
          then write the markup.
   → no:  build ad hoc (today's behavior), and note "X could become a plugin."
```

- **Version scheme:** a plain **monotonic integer** per plugin (`status-bar @3`).
  Semver is more ceremony than a ~40-line CSS component earns.
- **Update policy: pin-with-nudge.** When installed version < bundled version,
  the skill *mentions* it ("a newer status-bar is available; want me to
  update?") but **never silently rewrites** the app's committed CSS. Updating
  is an explicit ask. Silent visual changes to shipped UI are the exact
  surprise that erodes trust in a design system.

---

## 6. Boundaries — core vs plugin vs out-of-scope

Three buckets:

- **Core** — pure-CSS **and** near-universal primitive. **Frozen by default:**
  the current core set is treated as done. Additions remain *possible* but must
  be **explicitly argued and called out** — never slipped in silently. This is
  the discipline that keeps the base small without dead-ending it.
- **Plugin** — pure-CSS but situational / win32 app-chrome (status bar,
  toolbar, titlebar, menubar, breadcrumb, groupbox, tree via nested
  `<details>`, static splitter via CSS `resize`). **This is the default growth
  path** for new work.
- **Out of scope → shadcn** — anything needing shipped JS (real tab switching,
  tooltip, combobox, drag-to-resize, click-to-sort columns, charts, rich
  editors). Not core, not a plugin — the honest signal that you've outgrown
  kostra. Native interactive HTML (`<details>`, `<dialog>`, native form
  controls) is still fair game; **kostra-shipped JS is not**.

---

## 7. Freshness & updates

**kostra never phones home.** There is no automatic update, no polling, no
canonical-URL check. New plugins arrive exactly the way core `kostra.css`
updates do: the **developer re-vendors the skill** (plugins included) when they
choose to. The catalog is as fresh as the last install; managing that staleness
is the developer's responsibility. Fully deterministic and offline.

Consequence accepted: a long-stale install may reinvent a component that exists
upstream but isn't in its bundled catalog yet — the fix is to update the skill.

---

## 8. Growth — how a plugin is born

The "no plugin found" branch produces **pure information for the developer**:
Claude notes "this looks reusable — it could be a kostra plugin." No
auto-capture, no auto-contribution.

The catalog then grows the ordinary open-source way — anyone (maintainer or a
stranger) opens a **PR** against the kostra repo. Acceptance gates:

- passes tests,
- **pure CSS, no JS**,
- the component (`plugin.css`),
- a **vanilla-JS demo**,
- a **JS:api description** if the component needs client wiring.

The maintainer merges, so the catalog stays curated (which is what guarantees
name-uniqueness and quality). A dedicated **"how to contribute" page**
documents this for both core and plugin contributions.

---

## 9. Implementation notes & assumptions

- `kostra.css` declares layer order up front — `@layer kostra, kostra.plugins;`
  — so `@layer kostra.plugins` sorts after `@layer kostra` regardless of file
  load order. A consumer's unlayered utilities (e.g. Tailwind) still win over
  both.

  > **Erratum (2026-08-27).** The dot notation above is wrong and was fixed in
  > the implementation. `kostra.plugins` is a *nested sub-layer* of `kostra`,
  > and core's rules — authored directly inside `@layer kostra { … }` — land in
  > an anonymous sub-layer that sorts after it, so every core rule outranked
  > every plugin rule regardless of specificity. The shipped contract is
  > **sibling layers**: `@layer kostra, kostra-plugins;`, with plugin CSS in
  > `@layer kostra-plugins { … }`. The intent recorded here (plugins sort after
  > core; unlayered consumer CSS beats both) is unchanged — only the spelling.
  > Read `kostra-plugins` wherever this document says `kostra.plugins`.
- **Plugins are self-contained:** they may use core tokens freely but must
  **not** depend on other plugins. This keeps append-order irrelevant and every
  install atomic.
- **No `MAPPING.md` entries for plugins** — the per-plugin README's shadcn-map
  field covers it; most win32 chrome has no shadcn counterpart anyway.
- The skeleton test grows to cover the plugin build output, the generated
  `catalog.md`, and id/class-name uniqueness.

---

## 10. Decision log

| # | Decision | Choice | Why |
|---|---|---|---|
| 1 | Purpose | Curated catalog of beyond-core components for discovery + reuse (A+E) | The wheel-reinvention problem; keep core minimal |
| 2 | Plugin unit | Data in one skill, not installable subskills | Discovery needs a central catalog; don't pre-install 30 unused subskills |
| 3 | Bundling | Full contents bundled in the skill folder, offline | Matches kostra's self-contained, no-network identity |
| 4 | Catalog shape | Two-tier: lean generated `catalog.md` + on-demand per-plugin folders | Keeps everyday context lean |
| 5 | Delivery | Companion `kostra-plugins.css`, `@layer kostra.plugins`, header manifest *(superseded 2026-08-27 — see erratum in §9; the shipped contract is the sibling layer `kostra-plugins`)* | Core stays pristine/updatable; single-file holds for zero-plugin apps |
| 6 | Lifecycle | check-installed → check-catalog → append+register; integer version; pin-with-nudge | Idempotent reuse; no silent rewrites of shipped UI |
| 7 | JS boundary | Pure-CSS only; README documents wiring contract; example may carry non-normative vanilla-JS | Keeps the clean exit-to-shadcn boundary; kostra owns appearance, consumer owns state |
| 8 | Naming | Bare, unprefixed, BEM-ish; uniqueness via curated catalog | Consumer never feels the core/plugin seam |
| 9 | Topology | Source in `src/client/plugins/`; build emits skill-necessary subset; `/plugins` HTML-only page; contributing page | Mirrors existing `styles.css` sync pattern |
| 10 | Boundary | Frozen-core, default-to-plugin; core additions allowed but must be explicit | Prevents slow core bloat without a dead-end |
| 11 | Freshness | No auto-update; developer re-vendors | kostra never phones home; deterministic + offline |
| 12 | Growth | Textual nudge only; catalog grows via curated PRs; contributing page | Preserves curation; ordinary OSS flow |
