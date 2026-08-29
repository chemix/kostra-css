# Design: kostra palette/skin system

**Status:** Implemented (2026-08-29) — the durable rules have graduated to
[`AGENTS.md`](../AGENTS.md), [`MAPPING.md`](../MAPPING.md) and
[`CONTRIBUTING.md`](../CONTRIBUTING.md); this document is kept as the historical
design artifact.
**Date:** 2026-08-29

This document captures the agreed design for kostra's palette (skin) system. It
is a design artifact, not reference documentation — once implemented, the
durable rules graduate into `AGENTS.md`, `MAPPING.md`, `CONTRIBUTING.md` and the
skill's `SKILL.md`, exactly as [`plugin-system.md`](./plugin-system.md) did.

---

## 1. Motivation

kostra ships one look. It is a good look, and it is the *only* look — the
colors live as literals in one `:root` block plus a
`@media (prefers-color-scheme: dark)` override. A consumer who wants a
different identity ("we want the black-and-white version", "make it warm", "our
brand is green") has exactly two options today, and both are bad:

- **Override tokens in their own stylesheet.** Works, but now the colors live
  in two places, half the tokens keep upstream values, and the dark block has
  to be re-declared by hand. Two sources of truth for one identity.
- **Edit `kostra.css` in place.** Explicitly an anti-pattern in `SKILL.md`,
  because the next `curl` wipes it.

The palette system makes "which colors" a **first-class, named, versioned
choice made once, at vendor time** — the moment the `kostra-css` skill first
copies `kostra.css` into a consumer project. The chosen palette's values land
*directly in the vendored file's token block, as its defaults*. The consumer
still has one file, still pristine outside one clearly delimited zone, still
curl-updatable — and it is theirs.

### Goals

- One named identity per project, applied **at vendor time**, living **in** the
  vendored `kostra.css` as its defaults.
- A **library of pre-prepared palettes** the agent can pick from, and a
  **disciplined path for generating one** when nothing fits.
- A custom palette **survives re-vendoring** a newer kostra (the pin-with-nudge
  philosophy of the plugin system, applied to colors).
- **Full tokenization**: after this work, no color literal exists outside the
  palette zone, so "swap the zone" really does swap the whole look.
- The **shadcn theme contract stays frozen** — same token names, same
  semantics, in every palette. The migration escape hatch is not negotiable.

### Non-goals

- **No runtime skin switching.** A palette is not state. One project, one
  identity, decided once. (Manual *light/dark* override is a different thing —
  see §8; it is an add-on, not core.)
- No per-component theming (`--btn-primary-bg` and friends). The token set is
  the API.
- No theme-builder UI, no palette registry service, no phone-home. Freshness
  works exactly as it does for plugins: the developer re-vendors.
- No new token *names* per palette. A palette that needs a token core does not
  have is not a palette — it is a core change, argued separately.

---

## 2. What a palette is

A palette is **data** consumed by the single `kostra-css` skill — the same
shape as a plugin, one directory per palette, source of truth in the main repo:

```
src/client/palettes/<id>/
  palette.css   # the complete color token set, light + dark, as one :root block
  README.md     # frontmatter (id, summary, integer version, tags) + notes + contrast table
```

### `palette.css` — the format

A palette is **CSS, not JSON**. Two reasons, both load-bearing:

1. Some token values are not colors but *expressions* — `--overlay` is a
   `color-mix()` today, and the light and dark variants mix *different* base
   tokens. A JSON schema of hex strings cannot express that without inventing a
   mini-language; CSS already is one.
2. The emitted artifact is CSS. Keeping the source in the target language means
   the "build" is a render + splice, not a translation — nothing to get subtly
   wrong.

The block is a **single `:root` rule**; light and dark live side by side in
`light-dark()` pairs:

```css
/* palette: default — kostra's original scheme */
:root {
  /* === shadcn theme contract ====================================== */
  --background: light-dark(#f4f4f2, #0e1014);
  --foreground: light-dark(#171a1f, #e6e8eb);
  --card: light-dark(#fbfbfa, #15181d);
  --card-foreground: var(--foreground);
  /* … */
  --primary: light-dark(#2458a6, #6aa3ff);
  /* === kostra extensions ========================================== */
  --overlay: light-dark(
    color-mix(in oklab, #171a1f 45%, transparent),
    color-mix(in oklab, #0e1014 80%, transparent)
  );
  --select-chevron-color: light-dark(#626760, #8a93a0);
  --shadow-sm: 0 1px 2px light-dark(rgba(16, 24, 40, 0.05), rgba(0, 0, 0, 0.25));
  /* … */
}
```

`light-dark()` resolves against the element's used `color-scheme`, which
`kostra.css` sets to `light dark` on `:root` outside the zone. For a consumer
who never touches it, this is byte-for-byte the same rendering as today's
two-block structure — and it collapses the single worst drift source in the
file (a dark block that has to be kept in sync by hand, and today already
isn't: `.badge--success` has a light-mode literal that dark never overrides).
It also makes the manual light/dark add-on nearly free (§8).

**Support floor.** `light-dark()` is in every evergreen engine since mid-2024
(Chrome 123, Safari 17.5, Firefox 120). kostra already requires `:has()`,
`color-mix()`, `@starting-style` and uses `field-sizing` progressively, so this
is inside the existing envelope. There is no fallback and none is offered: a
browser without `light-dark()` gets an invalid value, not a degraded one. That
is a deliberate, documented floor.

### The required token set

A palette must define **every** token in the set — no partial palettes, ever.
A missing token is not "inherits the default", it is "the core rule that uses
it renders with nothing". The set is exactly the color-carrying tokens:

| Group | Tokens |
|---|---|
| shadcn contract (19) | `--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--destructive`, `--destructive-foreground`, `--border`, `--input`, `--ring` |
| kostra extensions | `--success`, `--warning`, `--border-soft`, `--border-strong`, `--surface-translucent`, `--ring-destructive`, `--overlay`, `--select-chevron-color`, `--shadow-sm`, `--shadow-md`, `--shadow-lg` |

Aliases count as definitions (`--card-foreground: var(--foreground)` is fine —
it is the palette's decision that those are the same color).

**Out of the zone, owned by core:** `color-scheme`, the radius family
(`--radius`, `--radius-sm/-xs/-lg/-pill`), `--font-sans`, `--font-mono`,
`--transition-base`, `--transition-with-shadow`. These are mode-invariant
structure, not identity; components' geometry is pinned by the showcases and
the tests. A palette may not touch them. (§6 revisits whether a future "shape
pack" extends the zone — the marker contract makes that additive.)

The list is not maintained by hand: `bun run build:palettes` generates
`palettes/TOKENS.md` into the skill from the `default` palette, and it is the
contract every other palette (bundled or generated) is validated against.

### Metadata — `README.md` frontmatter

Mirrors the plugin frontmatter, same vocabulary:

```yaml
---
id: monochrome
summary: Ink on paper — pure greyscale, one restrained blue kept for focus rings.
version: 1
tags: [monochrome, high-contrast, neutral]
---
```

`version` is a **plain monotonic integer**, exactly as for plugins — a retune
of a palette is `@2`. The README body carries the intent (what mood, what it is
for), the contrast table (§5), and any note a consumer of that palette should
know.

---

## 3. Build & distribution topology

Palettes ride the plugin rails, with one addition: the **`default` palette is
spliced back into `styles.css`**.

```
src/client/palettes/<id>/          ← source of truth (palette.css + README.md)
        │
        │  bun run build:palettes
        ├─→ src/client/styles.css              (default only — spliced into the zone)
        └─→ .claude/skills/kostra-css/palettes/
              catalog.md                       ← GENERATED lean index (one row per palette)
              TOKENS.md                        ← GENERATED required-token contract + checklist
              <id>/palette.css                 ← RENDERED zone: markers wrapping manifest + tokens
              <id>/toggle-patch.css            ← generated only when needed (§8)
              <id>/README.md                   ← copied

then bun run build:css                         ← styles.css → public/ + skill copy
```

Order matters: `build:palettes` runs **before** `build:css`, because it edits
`styles.css`, which `build:css` then fans out.

### `default` is the first palette — and `palettes/default/` is the source

The one genuinely contested question: after this change, where do kostra's own
colors live?

The answer is **`src/client/palettes/default/palette.css`**, and the build
splices its rendered form into `styles.css` between the markers. `styles.css`
stays the source of truth for *everything else* in the file; the palette zone
inside it becomes generated content, guarded like every other sync invariant in
this repo (`skeleton.test.ts` asserts the zone equals `render(default)`; a hand
edit inside the markers fails `bun test` and the fix is `bun run
build:palettes`).

The alternative — keep the values inline in `styles.css` and *derive*
`palettes/default/` from it — was rejected for two reasons:

- It requires the build to **parse and reverse** hand-written CSS, including
  un-deriving the chevron color out of a URL-encoded data URI. Fragile in the
  one place that must never be fragile.
- It makes `default` a special case, permanently. Under the chosen direction
  `default` is *just the first palette*: it goes through the same renderer, the
  same validator and the same splice function as every other one.

That last point is the real prize: **the build performs, on every run, the
exact operation the skill performs in a consumer project.** The substitution
zone is dogfooded by kostra's own build, so it cannot rot untested.

### Two-tier catalog

Identical to plugins, for the same reason (context economy):

- `palettes/catalog.md` — a lean generated index: `id · summary · tags · v`.
  The only palette data that enters context by default.
- `palettes/<id>/` — read **only on a hit**. Other palettes' values never load.

---

## 4. Consumer delivery — the substitution zone

The vendored `kostra.css` gains exactly one delimited, replaceable region:

```css
/* … header comment, layer order … */
:root {
  color-scheme: light dark;
  --radius: 0.5rem;                 /* structure — core-owned, outside the zone */
  --font-sans: …;
  --transition-base: …;
  font-family: var(--font-sans);
}

/* The palette substitution zone. Generated block — replace it as a whole; the
 * kostra-css skill does this at vendor time. Everything outside the markers is
 * upstream kostra: keep it pristine so a newer kostra.css can be dropped in. */
/* kostra:palette-begin */
/* kostra palette: monochrome @1 · origin: bundled */
:root {
  --background: light-dark(#ffffff, #0b0b0b);
  /* … the complete token set … */
}
/* kostra:palette-end */

@layer kostra { /* … all component rules, unchanged … */ }
```

Three properties, each deliberate:

1. **Two markers, machine-greppable.** `/* kostra:palette-begin */` …
   `/* kostra:palette-end */`. An agent (or a five-line script) replaces
   everything between them without parsing CSS. Nothing else in the file needs
   to be understood.
2. **A one-line manifest**, in the grammar of the plugin manifest
   (`/* kostra plugins: status-bar @2 */`):
   `/* kostra palette: <id> @<version> · origin: <bundled|generated|local> */`.
   It is the local record of *what identity this file carries* — the thing that
   powers reuse, idempotency and the re-vendor nudge. **The manifest is the
   first line *inside* the markers, not above them**: identity and record must
   travel together, so one string replacement between the markers can never
   leave the file claiming a palette it no longer carries. `renderPalette()`
   emits it as part of the zone and `splicePalette()` replaces it along with
   the tokens (§3); the durable prose about the zone stays outside, where it
   belongs to core.
   - `bundled` — came from the skill's palette library, so an upstream version
     exists to compare against.
   - `generated` — the agent invented it. There is no upstream; the freshness
     check must never claim a newer version exists.
   - `local` — read from a palette file kept in the consumer's own repo (see
     §5), the durable form of a generated palette.
3. **The zone is unlayered**, like the token block it replaces. This is not
   cosmetic — see the cascade note in §8. It also keeps the consumer's own
   `:root { --primary: … }` override working exactly as documented.

### Ownership, extended

The plugin system's three-file table gains one row's worth of nuance:

| File | Owner | Edited by | Notes |
|---|---|---|---|
| `kostra.css` — outside the markers | upstream kostra | nobody | pristine, byte-comparable against upstream, always updatable |
| `kostra.css` — inside the markers | **the skill (automation)** | Claude, on an explicit ask | the project's identity; survives re-vendoring (§7) |
| `kostra-plugins.css` | the skill | Claude, on demand | unchanged |
| `app.css` | the app / human | humans | unchanged |

This is a deliberate, narrow amendment to "nobody edits `kostra.css`". The rule
becomes: **nobody edits `kostra.css` outside the palette markers.** Everything
that made the old rule valuable still holds — the core rules stay byte-stable,
the file stays a single drop-in, and a diff against upstream is still
meaningful (compare outside the markers; the zone is expected to differ).

### Why not a companion `kostra-palette.css`?

It is the obvious symmetric move (`kostra-plugins.css` works), and it is wrong
here:

- **Cascade.** A companion file can only *override*. Any token the palette
  forgets keeps the upstream value, so a half-applied palette renders as a
  chimera instead of failing loudly. Substitution makes incompleteness
  impossible by construction.
- **Two sources of truth for one identity.** Exactly the problem the system
  exists to remove.
- **The shadcn escape hatch.** The promise is "the `:root` block *is* a
  finished shadcn theme, paste it". One block, one paste. Two files means the
  migrating developer has to merge them by hand at the worst possible moment.
- A palette is not an add-on. Plugins are *additive* (a project has zero or
  many); a palette is *the* identity (a project has exactly one, always).

---

## 5. Skill runtime procedure

The palette question is asked **once, at install**, and answered again only on
an explicit ask. Baked into `SKILL.md`:

```
Installing kostra into a project:
1. Copy kostra.css into the project's assets, link it. (today's step 1–3)
2. Did the user ask for a specific look ("black and white", "warm", "our
   brand is green")?
   → no:  done. The file already carries `default @1`. Do not ask, do not
          offer a palette shopping list — the default is a real answer.
   → yes: read palettes/catalog.md (lean index).
3. Bundled palette matches?
   → yes: splice palettes/<id>/palette.css between the markers of the
          project's kostra.css. Done — the manifest line comes with it,
          as the zone's first line.
   → no:  generate one (below), splice it, and offer to save it as
          <project>/palettes/<id>.palette.css so it can be re-applied later.
4. If kostra-plugins.css lists `theme-toggle`, refresh its palette patch (§8).
```

Re-asking later ("actually, make it warmer") is the same step 3 against the
existing markers — **idempotent by construction**, because the operation is
"replace the zone", not "append an override".

### The generated-palette path

When nothing in the catalog fits, the agent writes the palette itself. This is
the path most likely to produce something broken, so the skill carries an
explicit checklist — all of it mechanically checkable by reading
`palettes/TOKENS.md` and the values just written:

1. **Complete.** Every token in `TOKENS.md`, no exceptions, no extras. A new
   token name is not a palette — it is a core change.
2. **Both modes.** Every color is a `light-dark(<light>, <dark>)` pair unless
   it is genuinely mode-invariant, and both halves are chosen deliberately —
   a dark mode that is the light mode with a dark background is not a dark
   mode.
3. **Contract-shaped semantics.** `--muted` is a *surface*, `--muted-foreground`
   is *text*; `--accent` is a subtle hover surface that `--accent-foreground`
   must read on; `--ring` is a focus ring visible against `--card` and
   `--background`; `--secondary` may alias `--muted` (kostra's default does).
   Renaming or repurposing a contract token breaks the shadcn escape hatch.
4. **Contrast sanity**, checked in **both** modes:
   - `--foreground` on `--background`, on `--card`, on `--popover`, on
     `--muted` — target ≥ 7:1, never below 4.5:1.
   - `--muted-foreground` on `--background` and on `--card` — ≥ 4.5:1. It
     carries real text (table headers, card descriptions, `.status`).
   - `--primary-foreground` on `--primary`, `--destructive-foreground` on
     `--destructive`, `--accent-foreground` on `--accent` — ≥ 4.5:1.
   - `--border` on `--background` and `--card` — ≥ 1.5:1 (hairlines must be
     visible); `--border-soft` may go lower, it is a whisper by design;
     `--ring` must be visibly distinct from the surface it surrounds.
   - `--success`, `--warning`, `--destructive` as *text* on `--background` —
     ≥ 4.5:1, and separated from each other by **lightness**, not hue alone
     (the status dots are the whole signal for a color-blind reader).
   Report the computed numbers to the user. Never claim WCAG conformance that
   was not actually computed.
5. **The translucent/alpha tokens are real choices.** `--surface-translucent`
   sits on `--card`-ish surfaces, `--ring-destructive` is a focus halo,
   `--overlay` must actually dim the page in both modes (a light overlay over a
   dark page is a bug, not a style).
6. **`--select-chevron-color`** is a plain color (the stroke of the select
   arrow). The data URI is generated from it — never hand-write a URI.
7. **Write the manifest** as `origin: generated` with the date, and offer to
   save the palette into the consumer's repo so re-vendoring can re-apply it
   verbatim (`origin: local` from then on).
8. **Never leave the file half-swapped.** Render the whole zone, then replace
   the whole zone.

A generated palette that the user likes is the natural seed of a PR back into
`src/client/palettes/` — same ordinary-OSS growth story as plugins (§9 of the
plugin doc), same acceptance gates plus the checklist above.

---

## 6. Boundaries — what a palette owns

- **Palette** — the color-carrying token set (§2), light and dark. This is the
  whole surface. Applied once, at vendor time.
- **Core** — everything else in `kostra.css`: component rules, the radius
  scale, type, motion, `color-scheme`. Frozen as before; a palette can never
  change how a component is *built*, only what color it is.
- **Plugin** — beyond-core components. A plugin uses core tokens, so it is
  automatically skinned by whatever palette the project carries. A plugin's own
  knobs (`--splitter-size` and friends) are consumer inputs with fallbacks, not
  palette tokens, and stay out of the zone.
- **Out of scope, explicitly:**
  - **runtime skin switching** — swapping palettes live, a palette picker,
    per-user themes. kostra's answer is "you outgrew a CSS file; wire tokens to
    a state store or take the shadcn exit".
  - **per-component theming** — no `--btn-*`/`--card-*` token families. The
    global set is the API; a component that needs its own color is a core
    change or a plugin.
  - **theme-builder UI** — no generator page, no color-picker playground.
  - **palette registries / phone-home** — no fetching palettes at runtime or
    install time, from anywhere. Offline and deterministic, like plugins.
  - **shape/type packs** — radii and fonts stay core-owned in V1. The marker
    contract makes a second zone additive if that ever changes; nothing here
    forecloses it.

---

## 7. Freshness & re-vendoring

**kostra still never phones home.** A newer kostra arrives when the developer
re-vendors, exactly as before. The new question is what happens to a project
whose `kostra.css` carries a non-default palette when a newer `kostra.css`
lands on top of it. The plugin system's answer to the analogous question was
*pin-with-nudge*; palettes get the same philosophy, spelled as a **transplant**:

```
Re-vendoring kostra.css over an existing install:
1. Extract the existing file's zone (everything between the markers); its
   first line is the manifest.
   No markers found? → STOP and ask. (Pre-palette install, or a hand-edited
   file.) Never guess which colors were intentional.
2. Manifest says `default @N · origin: bundled`?
   → the zone is upstream's; take the new file wholesale. Done.
3. Otherwise: splice the *preserved* zone into the *new* file's markers.
   The project keeps its identity; core gets the update.
4. Diff the token NAME SET of the preserved zone against the new file's
   default zone:
   - tokens the new core expects but the palette lacks → report them, offer
     to add them (seeded from the default palette's values, flagged as
     unskinned). This is the nudge.
   - tokens the palette has that core no longer uses → harmless; report.
5. If `origin: bundled` and the bundled palette's version is newer than the
   installed one → *mention* it ("monochrome @2 is available; want the
   update?"). Never apply it silently.
```

Step 4 is the whole point: a token-name diff is a purely local, offline,
mechanical check that catches the only way a preserved palette can silently
break — core growing a token the palette does not define. Step 5 is
pin-with-nudge verbatim: **silent visual changes to shipped UI are the exact
surprise that erodes trust in a design system.**

`public/kostra.css` (the curl distributable) and the skill's bundled copy always
carry `default @1`. Substitution happens only in the consumer's copy.

---

## 8. Manual light/dark — the `theme-toggle` add-on

`prefers-color-scheme` is core behavior and stays core behavior. A **manual**
override — an in-app light/dark switch — is *not* core: it is an add-on,
delivered as the plugin `theme-toggle` plus an example.

### The cascade reality check (read this before writing a line of it)

The tempting design is "the plugin redefines the tokens under
`[data-theme="dark"]`; plugins sort after core, so the plugin wins." **That
reasoning is wrong**, and it is worth writing down because it looks right:

- Core's token block is **unlayered**. In CSS Cascade 5, normal declarations
  that are not in any layer behave as a final anonymous layer that sorts
  **after every named layer**.
- Therefore an unlayered `:root { --background: … }` beats *any* declaration in
  `@layer kostra-plugins`, whatever its specificity.
- "Plugin layer beats core" is true only for the **component rules**, which is
  where kostra's layer contract has always lived (and what `tests/cascade.test.ts`
  actually asserts: `.menubar__item` over `a`). It has never been true of the
  tokens.

Consequence: **no plugin can retint core tokens from inside its layer.** Which
retro-justifies the whole substitution-zone approach — and means the toggle
plugin's declarations must be **unlayered too**, in the same anonymous layer as
core's tokens, where ordinary specificity and source order decide.

### What the plugin actually is

Because the palette uses `light-dark()`, the entire toggle is `color-scheme` —
no token is duplicated, so there is nothing to drift:

```css
/* theme-toggle — unlayered on purpose (see above). */
:root[data-theme="dark"]  { color-scheme: dark; }
:root[data-theme="light"] { color-scheme: light; }
/* subtree islands: a card previewed in the other scheme */
[data-theme="dark"]  { color-scheme: dark; }
[data-theme="light"] { color-scheme: light; }
```

The `:root[data-theme]` form (0,2,0) is there so the toggle beats core's
`:root { color-scheme: light dark }` (0,1,0) **regardless of file order** — a
consumer who links the companion first must not silently lose their toggle. The
bare form covers subtree islands, where nothing competes.

Every `light-dark()` token re-resolves against the used `color-scheme`, which
inherits — so a palette the plugin has never seen is toggled correctly. This is
drift-proofing by construction rather than by discipline, and it is the single
strongest argument for the `light-dark()` restructure in §2.

### The one leak: `--select-chevron`

`<select>` has no usable pseudo-element, so the chevron is a `background-image`
data URI, and **a data URI cannot interpolate a custom property** — the stroke
color is baked into the string. It is the one palette value `light-dark()`
cannot carry, so the current file has to keep a two-value form for it.

Settled as follows:

- The palette declares `--select-chevron-color: light-dark(#626760, #8a93a0)`.
  The **build generates** the two data URIs from it — `--select-chevron` in
  `:root` (light) plus a minimal `@media (prefers-color-scheme: dark)` override
  inside the zone. A palette author never writes a URI, and a test asserts the
  URL-encoded hex in each generated URI equals the declared color, so they
  cannot disagree.
- For the manual toggle, `build:palettes` emits, per palette,
  `palettes/<id>/toggle-patch.css`: the same two generated URIs under
  `:root[data-theme="dark"]` / `:root[data-theme="light"]`. **Generated from
  the same source as the zone**, so it cannot drift from it. Installing
  `theme-toggle` appends `plugin.css` *and* the active palette's patch;
  re-skinning re-runs that step (step 4 of §5), and the plugin manifest records
  which palette the patch came from — `theme-toggle @1 (palette: monochrome @1)` —
  so a mismatch is detectable offline.
- A palette whose chevron color is mode-invariant gets **no patch file** at all;
  the build simply omits it.

The considered alternative was to kill the leak at the source: draw the chevron
with two `linear-gradient()`s (which *can* take `var()` colors), making the
whole thing token-derived and the patch unnecessary. Rejected for V1 — it
changes the rendered glyph (sharp corners instead of round line caps), and the
brief is explicit that the default palette stays visually identical. It remains
the obvious future simplification, and the patch file is the price of not
taking it now.

### What stays consumer wiring

The plugin ships **CSS only**, as every plugin does. Its README documents the
wiring contract — *"the CSS keys off `data-theme="dark"` / `"light"` on `<html>`
(or any subtree root); set it however your stack likes"* — and `example.html`
shows **one non-normative** vanilla-JS way: a `.btn--ghost.btn--icon` toggle,
`localStorage` persistence, and the small inline head script that applies the
stored value before first paint so the page does not flash the wrong scheme.
Three states are worth documenting (`light`, `dark`, and *absent* = follow the
OS); the example cycles through all three, because a toggle with no way back to
"system" is a downgrade from the default behavior.

---

## 9. Implementation notes & assumptions

- **The tokenization sweep comes first, and it is not cosmetic.** Today's file
  has three color literals that a palette swap would miss:
  - `.badge--success { background: rgba(22, 128, 60, 0.12) }` — a light-mode
    literal with **no dark override at all** (a live bug: the dark badge tints
    with the light palette's green). Fix by deriving:
    `color-mix(in oklab, var(--success) 12%, transparent)`. Light rendering is
    unchanged; dark rendering changes, on purpose. Call it out explicitly in
    the commit — the frozen-core discipline demands it.
  - `--select-chevron` — two baked-in hexes, replaced by the generated pair
    described in §8.
  - `--shadow-*` — the shadow colors are palette-owned, so the composite tokens
    move into the zone whole (geometry included). The accepted cost is that a
    palette restates `0 1px 2px`; the palette template ships the default
    geometry, so in practice an author only edits the colors. Splitting geometry
    from color would add token names to a frozen, documented set for no
    rendering benefit.
- `--overlay`, `--surface-translucent` and `--ring-destructive` stay
  **explicit palette tokens** rather than derived: their alphas differ per mode
  (0.45/0.80, 0.34/0.04, 0.20/0.25). Where a derivation is *exactly* equivalent
  it is preferred (fewer knobs); where it is a judgment, it is a palette
  decision.
- **The zone must stay unlayered.** Moving it inside `@layer kostra` would let
  a consumer's plugin-layer CSS win over tokens and would break the documented
  "override tokens in your own stylesheet" escape hatch. §8 explains why this is
  load-bearing rather than incidental.
- **The shadcn paste recipe changes shape, not substance.** A `light-dark()`
  block pasted into a shadcn project themes correctly but follows the OS;
  shadcn's own `.dark` class does nothing until the developer adds
  `.dark { color-scheme: dark }`. That is a one-line note in `MAPPING.md`.
  Since the palette source is one file and both forms are generated, the build
  can additionally emit a classic two-block "shadcn paste" rendering of any
  palette without a second source of truth. Token *names* — the actual frozen
  contract — are untouched either way.
- **Tests are the enforcement, as usual.** `tests/skeleton.test.ts` grows to
  guard: the zone in `styles.css` equals `render(palettes/default)`; every
  palette defines the complete token set and nothing extra; generated chevron
  URIs match their declared colors; `catalog.md` and `TOKENS.md` equal what
  regeneration produces; ids are unique. `tests/cascade.test.ts` grows a
  behavioral probe: `light-dark()` tokens resolve to the light values by
  default, `[data-theme="dark"]` flips computed colors with the toggle plugin
  installed, and the toggle still wins in the adversarial stylesheet order.
- **Order of operations in the build**: `build:palettes` (splices `styles.css`)
  → `build:css` (fans it out) → `build:plugins` → static build. Getting this
  backwards ships a stale `public/kostra.css`; the sync test catches it.

---

## 10. Decision log

| # | Decision | Choice | Why |
|---|---|---|---|
| 1 | When is a skin applied | **Vendor time**, into the vendored `kostra.css` token block | One file, one identity, no second source of truth; not runtime state |
| 2 | Delivery mechanism | **Substitution zone** in `kostra.css`, not a companion override file | Override files can only be partial → chimera renders; substitution makes incompleteness impossible; keeps the one-block shadcn paste |
| 3 | Zone contract | Two marker comments wrapping a one-line manifest `id @version · origin` (**inside** the zone) + the tokens | Mechanical swap without parsing CSS; manifest rhymes with the plugin manifest and powers reuse/idempotency/nudge; keeping it inside means one replacement can never leave a stale identity line |
| 4 | Edit rule for `kostra.css` | Amended: nobody edits it **outside the markers** | Core stays byte-comparable with upstream; the zone is expected to differ |
| 5 | Palette format | **CSS**, one `:root` block, `light-dark()` pairs | Values include expressions (`color-mix`), not just hexes; source language = target language, so the build is render+splice |
| 6 | Light/dark structure | Collapse the two blocks into `light-dark()` | Kills the hand-synced dark block (already drifted once); makes the manual toggle palette-agnostic and drift-proof |
| 7 | Support floor | Require `light-dark()` (evergreen since mid-2024), no fallback | Inside kostra's existing `:has()`/`color-mix()`/`@starting-style` envelope; documented, not accidental |
| 8 | Completeness | A palette defines the **whole** token set, validated against generated `TOKENS.md` | A missing token renders as nothing, not as a default |
| 9 | Zone scope | Color-carrying tokens only (incl. shadows + chevron color); radii/type/motion stay core-owned | Identity vs structure; a shape pack stays additive if it is ever wanted |
| 10 | Default palette source of truth | `src/client/palettes/default/`; the build **splices into** `styles.css` | No reverse-parsing of hand-written CSS; `default` is genuinely the first palette; the build dogfoods the exact splice the skill performs |
| 11 | Naming/metadata | Directory per id, frontmatter `id/summary/version/tags`, **integer** version | Verbatim plugin conventions; semver is more ceremony than a color block earns |
| 12 | Catalog | Two-tier: generated lean `catalog.md` + on-demand `palettes/<id>/` | Context economy, same as plugins |
| 13 | Generated palettes | Allowed, behind an explicit skill checklist (complete set, both modes, contrast targets in both, contract semantics, `origin: generated`) | The likeliest source of a broken skin; make the constraints mechanical |
| 14 | Freshness | **Transplant + nudge**: preserve the zone into the new file, diff token *names*, mention newer bundled versions, never rewrite silently | Pin-with-nudge for colors; fully offline, no phone-home |
| 15 | Missing markers on re-vendor | Stop and ask | Never guess which colors a human meant to keep |
| 16 | Manual light/dark | **Not core.** Plugin `theme-toggle` + example; core keeps `prefers-color-scheme` only | Keeps pure kostra.css to one behavior; the toggle is an opt-in add-on |
| 17 | Toggle mechanism | `color-scheme` under `[data-theme]`, **unlayered**, `:root[data-theme]` for order-independence | Unlayered core tokens beat *every* layer — a layered token override could never work; `color-scheme` re-resolves all `light-dark()` tokens, so the toggle needs zero palette knowledge |
| 18 | Chevron leak | Palette declares a color; build generates the URIs **and** a per-palette `toggle-patch.css` | A data URI cannot read a custom property; generating both from one source makes drift impossible |
| 19 | Chevron alternative | Gradient-drawn chevron (fully token-derived) **deferred** | Would change the rendered glyph; the brief keeps the default palette visually identical |
| 20 | Out of scope | Runtime switching, per-component theming, theme-builder UI, palette registries, shape/type packs | kostra stays a CSS file with one identity; the honest exit is shadcn |
