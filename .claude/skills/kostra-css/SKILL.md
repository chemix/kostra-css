---
name: kostra-css
description: Minimalist CSS design system over native HTML elements. Use when the user asks to build a UI, prototype a page, or style HTML/Preact/React/Vue/Svelte markup in a project where kostra has been adopted. Triggers include "make a button", "stylize this form", "drop-in design system", "use kostra", or any frontend task on a project where this skill is installed. The skill ships a single drop-in `kostra.css` plus working examples; class name is the whole API.
---

# kostra-css

Kostra is a one-file CSS design system. Drop `kostra.css` into a project, write classes in the markup, and you have shadcn-shaped buttons, inputs, selects, textareas, dropdowns, dialogs, tables, status indicators and badges without a build step, framework, or runtime dependency.

This skill is the **portable** form of kostra — when installed in another project, it brings the canonical `kostra.css` alongside this documentation. The contract is the same as in the kostra source repo: the class name is the entire API.

## When to use

- The user is building UI in a project that has adopted kostra (look for `kostra.css` linked anywhere, or kostra classes like `.btn--default`/`.menu__popup` in markup).
- The user asks for a quick design system or styled HTML without bringing in Tailwind / shadcn / a component library.
- The user explicitly references kostra ("use kostra", "drop-in kostra.css").

If the project already has Tailwind, shadcn, MUI, Chakra or similar **and** the user has not asked for kostra, prefer the existing system. Kostra is for projects that deliberately picked a single-file CSS approach.

## Install in a consumer project

1. Copy `kostra.css` from this skill (`.claude/skills/kostra-css/kostra.css`) into the project's static assets — typical destinations:
   - `public/kostra.css` for Bun, Vite, Next.js, Astro, plain static sites.
   - `static/kostra.css` for SvelteKit.
   - `assets/kostra.css` for Rails / Phoenix-style apps.
2. Link it once from the page `<head>`:
   ```html
   <link rel="stylesheet" href="/kostra.css">
   ```
3. Write classes directly in markup. No imports, no JS, no `clsx`/`cva`.
4. **Colors — usually nothing to do.** The copied file already carries kostra's
   `default` palette, and that is a real answer, not a placeholder. Only if the
   user asked for a specific look ("black and white", "warmer", "our brand is
   green") go to **Palettes** below. Do not offer a palette menu unprompted.

For Preact/React, use `class=` if the project's JSX is configured for Preact (the markup stays portable), otherwise `className=`.

## Class catalog

Every class works the same way: a **base** class plus optional **modifiers** prefixed with `--`. Sizes (`--sm`, `--lg`) and variants (`--default`, `--outline`, `--ghost`, …) compose freely.

### `.btn` — button (shadcn-shaped)

Variants: `--default`, `--secondary`, `--destructive`, `--outline`, `--ghost`, `--link`.
Sizes: `--sm`, `--lg`. Icon-only: `--icon` (combine with a size for square buttons).

```html
<button class="btn btn--default">Connect</button>
<button class="btn btn--outline btn--sm">Refresh</button>
<button class="btn btn--destructive">Delete</button>
<button class="btn btn--ghost btn--icon" aria-label="More"><svg>…</svg></button>
```

A bare `<svg>` inside `.btn` is sized to 1rem automatically.

### `.btn-group` — adjacent buttons share an edge

```html
<div class="btn-group" role="group">
  <button class="btn btn--outline">Day</button>
  <button class="btn btn--outline">Week</button>
  <button class="btn btn--outline">Month</button>
</div>
```

Add `btn-group--vertical` for stacked groups. Use `<span class="btn-group__separator">` between ghost buttons to draw a toolbar divider.

### `.input` — text field

Sizes: `--sm`, `--lg`. Disabled via the native `disabled` attribute.

```html
<input class="input input--lg" placeholder="Token">
<input class="input" disabled>
```

### `.select` — native select

Visual twin of `.input` on a native `<select>` — no JS, the native arrow is replaced by a chevron from the `--select-chevron` token. Sizes `--sm`, `--lg` are a kostra extension (shadcn Select has a single size). `<select multiple>` is out of scope.

```html
<select class="select">
  <option>Production</option>
  <option>Staging</option>
</select>
<select class="select select--sm" disabled>…</select>
```

### `.textarea` — multiline text field

Visual twin of `.input` for `<textarea>`. Vertical resize only; grows with content via `field-sizing: content` where supported (with a max-height cap). No size modifiers — height is driven by `rows`/`min-height`.

```html
<textarea class="textarea" placeholder="Note…"></textarea>
<textarea class="textarea" disabled></textarea>
```

### `.card` — content container

```html
<div class="card">
  <h3>Connect terminal</h3>
  <p>Token lives in <code>.env</code>.</p>
  <input class="input input--lg" type="password">
  <button class="btn btn--default">Connect</button>
</div>
```

The card adds vertical rhythm between its direct children automatically; do not wrap them in extra `<div>`s.

For structured cards there is an optional shadcn-shaped anatomy: `.card__header` (grid with room for `.card__action` on the right — typically a `.btn--ghost.btn--icon` or a badge), `.card__title`, `.card__description`, and `.card__footer` (actions right-aligned above a top hairline, consistent with `.dialog__footer`). There is **no** `.card__content` — content stays a direct child of the card and the rhythm handles spacing:

```html
<div class="card">
  <div class="card__header">
    <h3 class="card__title">Production database</h3>
    <p class="card__description">Primary PostgreSQL cluster, eu-central.</p>
    <button class="btn btn--ghost btn--icon card__action" aria-label="Options">…</button>
  </div>
  <p style="margin: 0">Last backup ran 2 hours ago.</p>
  <div class="card__footer">
    <button class="btn btn--outline btn--sm">Backups</button>
    <button class="btn btn--default btn--sm">Open console</button>
  </div>
</div>
```

A bare `.card` without any `.card__*` element renders exactly as before — the anatomy is opt-in.

### `.table` — data table on native `<table>`

Reading table with shadcn Table semantics: no outer frame, no zebra — bottom hairlines between rows and a subtle row hover only. `<caption>` renders muted below the table. Kostra deliberately ships no scroll behavior: when the table can overflow horizontally, wrap it in your own `overflow-x: auto` container (do not add scrolling to the table itself).

```html
<table class="table">
  <caption>Service overview</caption>
  <thead>
    <tr><th>Service</th><th>Version</th><th>Status</th></tr>
  </thead>
  <tbody>
    <tr><td>kostra</td><td><code>2.3.0</code></td><td>running</td></tr>
  </tbody>
</table>
```

`.table--grid` (kostra extension — shadcn's DataTable is a TanStack component, not a style) densifies the table into an application datagrid: compact cells, mono `td` data with `tabular-nums`, vertical column hairlines and a sticky header. The sticky header works inside *your* scroll container — give the wrapper `max-height` + `overflow: auto`:

```html
<div style="max-height: 14rem; overflow: auto">
  <table class="table table--grid">…</table>
</div>
```

### `.menu` — dropdown over `<details>`

```html
<details class="menu">
  <summary>Options ⋮</summary>
  <div class="menu__popup" role="menu">
    <button class="btn btn--ghost" role="menuitem">Reconnect</button>
    <button class="btn btn--ghost" role="menuitem">Settings</button>
  </div>
</details>
```

No JS. `<details>` handles open/close. `.btn` inside `.menu__popup` is auto-restyled to look like a menu item.

### `.dialog` — modal over native `<dialog>`

Kostra ships only the CSS — open with the native `dialog.showModal()` (one line of script on the trigger), close with `<form method="dialog">`. The `::backdrop` dims the page via the `--overlay` token; `.dialog__footer` right-aligns the action row (maps to shadcn `DialogFooter`). Direct children get the same vertical rhythm as `.card`.

```html
<button class="btn btn--outline"
        onclick="document.getElementById('confirm').showModal()">
  Open dialog
</button>

<dialog class="dialog" id="confirm">
  <h3 style="margin: 0">Restart server?</h3>
  <p style="margin: 0; color: var(--muted-foreground)">Active sessions will be disconnected.</p>
  <form method="dialog" class="dialog__footer">
    <button class="btn btn--outline" value="cancel">Cancel</button>
    <button class="btn btn--default" value="restart">Restart</button>
  </form>
</dialog>
```

Do not add a close-on-backdrop-click script or a focus trap — `showModal()` handles focus and <kbd>Esc</kbd> natively.

### `.status` + `.dot` — connection indicator

```html
<span class="status">
  <span class="dot dot--connected"></span> Connected
</span>
```

Dot modifiers: `--connecting` (pulses), `--connected` / `--ok`, `--idle` / `--disconnected`, `--error` / `--danger`.

### `.badge` — pill chip

Variants: `--default`, `--secondary`, `--outline`, `--destructive` (shadcn vocabulary; bare `.badge` is muted) plus `--success` as a kostra extension.

```html
<span class="badge badge--default">New</span>
<span class="badge badge--success">Stable</span>
<span class="badge badge--destructive">Failed</span>
```

### `.kbd` — keycap

```html
<kbd class="kbd">Ctrl</kbd> + <kbd class="kbd">K</kbd>
```

## Tokens (CSS custom properties)

When you need to extend kostra (a custom component, an inline style), reach for tokens — never hardcode colors or radii.

Color tokens implement the **shadcn theme contract** (same names, same semantics — e.g. `--muted` is a subtle *background*, muted *text* is `--muted-foreground`; `--primary` is the action color, `--secondary` the secondary-action surface (in kostra an alias of `--muted`), `--accent` a subtle hover/soft background):

| Group     | Tokens |
|-----------|--------|
| Surfaces  | `--background`, `--card` (+`--card-foreground`), `--popover` (+`--popover-foreground`), `--muted` |
| Text      | `--foreground`, `--muted-foreground` |
| Action    | `--primary` (+`--primary-foreground`), `--secondary` (+`--secondary-foreground`), `--accent` (+`--accent-foreground`) |
| Semantic  | `--destructive` (+`--destructive-foreground`) |
| Borders   | `--border`, `--input` (border color of inputs), `--ring` (focus ring color) |
| Radii     | `--radius` (8px base), derived `--radius-sm` (6), `--radius-xs` (4), `--radius-lg` (14) |

Kostra extensions beyond the contract (a migrating project brings these itself):

| Group     | Tokens |
|-----------|--------|
| Semantic  | `--success`, `--warning` |
| Borders   | `--border-soft`, `--border-strong` |
| Surfaces  | `--surface-translucent` |
| Focus     | `--ring-destructive` |
| Overlay   | `--overlay` (dialog `::backdrop` scrim) |
| Icons     | `--select-chevron-color` (the chevron stroke; `--select-chevron` is the SVG data-URI *derived* from it — never hand-write one) |
| Radii     | `--radius-pill` |
| Type      | `--font-sans`, `--font-mono` |
| Shadows   | `--shadow-sm`, `--shadow-md`, `--shadow-lg` |
| Motion    | `--transition-base`, `--transition-with-shadow` |

Hover shades have no tokens — components derive them via `color-mix(in oklab, var(--primary) 88%, var(--foreground))` and similar.

Every color-carrying token is declared **once**, as a `light-dark(<light>, <dark>)` pair, in a single `:root` block — the **palette substitution zone** of `kostra.css`, between `/* kostra:palette-begin */` and `/* kostra:palette-end */`. `color-scheme: light dark` on the structural `:root` outside the zone makes those pairs follow the OS, so dark mode is automatic and you never write dark variants yourself: use a token, don't re-declare it under a media query. (The zone keeps one small `@media (prefers-color-scheme: dark)` override, for `--select-chevron` alone — a data URI cannot read a custom property. It is generated; leave it be.)

A **manual** light/dark switch is not core — it is the `theme-toggle` add-on (see Palettes). Swapping the whole token set for a different identity is what a palette does, also below; the exact set a palette must define is `palettes/TOKENS.md`.

## Working examples

`examples/` ships ready-to-paste snippets that mirror what the canonical showcase renders:

- `button.html` — variants, sizes, icons, button-group, toolbar.
- `input.html` — sizes, disabled, full-width field in a card, select, textarea.
- `card.html` — connect-terminal pattern + structured anatomy (`card__header`/`card__footer`).
- `menu.html` — dropdown anchored bottom-right.
- `dialog.html` — modal confirm over native `<dialog>` + `showModal()`.
- `table.html` — reading table with caption + dense datagrid with sticky header in a scroll container.
- `status.html` — connecting / connected / error states.

When the user asks for a styled component, look here before improvising.

## Plugins (beyond-core building blocks)

Core is deliberately tiny and **frozen** (the catalog above). For *situational*
pure-CSS chrome that isn't a near-universal primitive — a footer status bar, a
toolbar, a titlebar — kostra ships a curated set of **plugins**. Reuse an
existing plugin instead of reinventing it.

A plugin is data under `plugins/`, not a separate skill. The catalog is
two-tier so it stays out of the everyday context:

- `plugins/catalog.md` — a **lean generated index**, one row per plugin
  (id · summary · tags · version). Read this first. It's the only plugin data
  that enters context by default.
- `plugins/<id>/` — read **only on a hit**: `plugin.css` (the component,
  `@layer kostra-plugins`), `README.md` (usage + wiring contract + shadcn map),
  `example.html` (paste-ready snippet). Other plugins' CSS never loads.

### Runtime procedure — when a component X is requested

1. **Core primitive?** (X is in the class catalog above) → use `kostra.css`. Done.
2. **Already installed?** Read the header of `kostra-plugins.css` (if it exists).
   If X is listed → just write the markup. Never re-append (idempotent).
3. **In the catalog?** Read `plugins/catalog.md`. If an X plugin exists →
   - ensure `kostra-plugins.css` exists next to `kostra.css` and is `<link>`ed
     once in the `<head>` (after `kostra.css`);
   - append `plugins/X/plugin.css` into it (the file carries its own
     `@layer kostra-plugins { … }` block — paste it whole; `theme-toggle` is
     the one plugin whose rules are unlayered, see Palettes below);
   - register `X @<version>` in the header manifest;
   - write the markup.
4. **No plugin?** Build it ad hoc (today's behavior) and note: "this looks
   reusable — it could become a kostra plugin."

### The companion file — `kostra-plugins.css`

Plugin CSS lands in a **companion file, never in `kostra.css`** (which stays
pristine and curl-updatable). Structure:

```css
/* kostra plugins: status-bar @2 */   ← header manifest: what's installed + version
@layer kostra, kostra-plugins;       ← layer order, repeated (see below)
@layer kostra-plugins { /* …status-bar rules pasted from plugin.css… */ }
```

`kostra-plugins` is a **sibling** of `kostra` (both are declared up front by
`kostra.css`: `@layer kostra, kostra-plugins;`), so plugin rules sort after
core and can override it, while the consumer's unlayered utilities still beat
both. Never write it as the nested `kostra.plugins` — a sub-layer of `kostra`
loses to every rule written directly in `kostra`, whatever its specificity.

**Keep the `@layer kostra, kostra-plugins;` statement at the top of
`kostra-plugins.css`** (each `plugin.css` already carries it, so pasting a
plugin in brings it along — just don't strip it). Layer order is fixed at
*first registration*: if the browser parses `kostra-plugins.css` before
`kostra.css` — a `<link>` in the wrong order, a bundler that reorders, a dev
server that does — the plugin block would register `kostra-plugins` first and
sort it *before* core, and core would then win every conflict. Repeating the
statement makes the order hold whichever file lands first; a repeat is a no-op.

The manifest line is the local record that powers reuse, idempotency, and the
update nudge. A project using **zero** plugins ships only `kostra.css` — the
companion file is created lazily on first install. Never append plugin CSS into
`kostra.css` itself. The consumer's own `app.css` (custom CSS) is a third,
human-owned file kostra never touches.

### Versioning & updates

- **Version = a plain monotonic integer** per plugin (`status-bar @1`).
- **Pin-with-nudge.** If an installed version is older than the bundled one,
  *mention* it ("a newer status-bar is available; want me to update?") but
  **never silently rewrite** the app's committed CSS. Updating is an explicit
  ask — silent visual changes to shipped UI erode trust.
- **No phone-home.** The catalog is as fresh as the last time the developer
  re-vendored the skill. Fully offline and deterministic.

### Wiring contract (dynamic without JS)

Plugins ship **only CSS**, which reacts to state (classes / `data-*` /
attributes). Any dynamic behavior is the consumer's job: the plugin's README
documents the client-side API it expects (e.g. "keys off `.status-bar--busy`;
toggle it however your stack likes"), and `example.html` may show *one*
non-normative vanilla-JS way. Write the wiring for the project's framework;
kostra takes no stance. Anything that needs kostra-shipped JS is out of scope —
that's the honest signal to reach for shadcn.

## Palettes (the project's color identity)

Every color-carrying token lives in one delimited region of `kostra.css` — the
**palette substitution zone**. A palette *is* that region: the complete token
set, both schemes, as `light-dark()` pairs. It is chosen **once, at vendor
time**, and swapped as a whole. There is no runtime skin switching — a project
has exactly one identity, always. Everything else in the file (component rules,
radii, type, motion) is core and never varies with the palette.

```css
/* kostra:palette-begin */
/* kostra palette: monochrome @1 · origin: bundled */
:root {
  --background: light-dark(#f4f4f4, #0d0d0d);
  /* … the complete token set … */
}
/* kostra:palette-end */
```

- **Two markers**, machine-greppable: replace between them without parsing CSS.
- **A one-line manifest**, the *first line inside* the zone (so one replacement
  can never leave a stale identity line behind):
  `/* kostra palette: <id> @<version> · origin: <bundled|generated|local> */`.
  `bundled` = from this skill's library, so an upstream version exists to
  compare against; `generated` = an agent invented it, there is no upstream and
  no newer version to claim; `local` = read from a palette file kept in the
  consumer's own repo.
- **The zone is unlayered**, like the token block it replaces. That is why a
  consumer's own `:root { --primary: … }` override still wins, and why no
  plugin can retint core tokens from inside `@layer kostra-plugins`.

Palette data lives under `palettes/`, two-tier for the same context economy as
plugins:

- `palettes/catalog.md` — a **lean generated index**, one row per palette
  (id · summary · tags · version). Read this first; it's the only palette data
  that enters context by default.
- `palettes/<id>/` — read **only on a hit**: `palette.css` (the *rendered
  zone*, markers and manifest included), `README.md` (intent + contrast table),
  and `toggle-patch.css` where the palette needs one. No other palette's values
  ever load.
- `palettes/TOKENS.md` — the required token set plus the generated-palette
  checklist. Read it before *writing* a palette, not before picking one.

### Installing a palette

1. **Did the user ask for a specific look?** → **No: done.** The vendored file
   already carries `default @1`. Don't ask, don't offer a shopping list.
2. **Yes** → read `palettes/catalog.md`.
3. **A bundled palette fits** → splice it (below).
4. **Nothing fits** → generate one (below), splice it, offer to save it into
   the project.
5. **If `kostra-plugins.css` lists `theme-toggle`** → re-apply that palette's
   `toggle-patch.css` in the same pass (below).

**The splice** — a plain string replacement, the same operation kostra's own
build performs on every run:

- In the project's `kostra.css`, locate `/* kostra:palette-begin */` and
  `/* kostra:palette-end */`.
- Replace everything from the opening marker through the closing marker
  **inclusive** with the contents of `palettes/<id>/palette.css`. That file *is*
  a rendered zone: it opens with the begin marker, carries the manifest as its
  first line inside, and ends with the end marker — so values and identity land
  together, in one edit. The new text ends *at* that closing marker: the
  palette file's own trailing newline is not part of the zone, and pasting it
  in leaves a stray blank line.
- Change nothing else in the file. Never append an override, never merge
  token-by-token, never keep the old block around commented out.
- Re-asking later ("actually, make it warmer") is this same step against the
  same markers — **idempotent by construction**, because the operation replaces
  the zone rather than stacking on it.
- **No markers in the file?** Pre-palette install, or hand-edited. **Stop and
  ask** — see Re-vendoring.

### Generating a palette

When nothing in the catalog fits, write the palette yourself. This is the path
most likely to ship something broken, so it is a checklist, not a vibe: read
`palettes/TOKENS.md` and satisfy it. The load-bearing parts:

- **Complete.** Every token in `TOKENS.md`, nothing missing, nothing extra. A
  missing token does not fall back to a default — the core rule that uses it
  renders with *nothing*. A palette that wants a **new token name** is not a
  palette, it is a core change, argued separately: the shadcn contract is
  frozen.
- **Both modes.** Every value is a `light-dark(<light>, <dark>)` pair unless it
  is genuinely mode-invariant (an alias like `--input: var(--border)` is fine),
  and both halves are deliberate — a dark mode that is the light mode on a dark
  background is not a dark mode.
- **Contract semantics unchanged.** `--muted` is a *surface*,
  `--muted-foreground` is *text*; `--accent` is a subtle hover surface that
  `--accent-foreground` must read on; `--ring` is a focus ring visible against
  `--card` and `--background`; `--secondary` may alias `--muted`. Re-color
  them freely; never repurpose them.
- **Contrast, actually computed, in both modes.** Report the numbers; never
  claim conformance you didn't compute. `--foreground` on `--background` /
  `--card` / `--popover` / `--muted` — target ≥ 7:1, never below 4.5:1.
  `--muted-foreground` on `--background` and `--card` — ≥ 4.5:1 (it carries
  real text). `--primary-foreground` on `--primary`,
  `--destructive-foreground` on `--destructive`, `--accent-foreground` on
  `--accent` — ≥ 4.5:1. `--border` on `--background` and `--card` — ≥ 1.5:1
  (hairlines must be visible; `--border-soft` may go lower, it's a whisper by
  design), and `--ring` must read against the surface it surrounds.
  `--success` / `--warning` / `--destructive` as text on `--background` —
  ≥ 4.5:1 **and separated from each other by lightness, not hue alone**: the
  status dots are the whole signal for a color-blind reader.
- **The alpha tokens are real choices**, not derivations: `--overlay` must
  actually dim the page in *both* modes (a light scrim over a dark page is a
  bug), `--surface-translucent` sits on card-ish surfaces,
  `--ring-destructive` is a focus halo.
- **`--select-chevron-color` is a plain color.** `--select-chevron` is derived
  from it: copy the URI shape from a bundled `palette.css` and substitute the
  hex URL-encoded as `%23rrggbb` — in the `:root` value (light half) and in the
  small `@media (prefers-color-scheme: dark)` block the zone keeps for the dark
  half. Never invent a URI by hand.
- **Manifest:** `origin: generated`. What you write is a whole zone, shaped
  exactly like a bundled `palette.css` — begin marker, manifest line, the
  `:root` block, the chevron `@media` block, end marker — and it goes in by the
  same splice. Then offer to save that zone into the consumer's own repo (e.g.
  `palettes/<id>.palette.css`) so a re-vendor can re-apply it byte-for-byte;
  from then on the manifest reads `origin: local`.
- **Never leave the file half-swapped.** Render the whole zone first, then
  replace the whole zone.

A generated palette the user likes is the natural seed of a PR back into
`src/client/palettes/<id>/` in the kostra repo — the same ordinary-OSS growth
story as plugins.

### Re-vendoring a newer `kostra.css`

kostra never phones home. A newer core arrives only when the developer
re-copies the file, and this catalog is as fresh as that last copy. A project
carrying a non-default palette must not lose it, so the update is a
**transplant + nudge**, never a silent recolor:

1. **Extract the existing file's zone** — everything between the markers; its
   first line is the manifest. **No markers?** → **STOP and ask.** That's a
   pre-palette install or a hand-edited file; never guess which colors a human
   meant to keep.
2. **Manifest says `default @N · origin: bundled`?** → the zone is upstream's
   anyway: take the new `kostra.css` wholesale. Done.
3. **Otherwise** → splice the *preserved* zone into the *new* file's markers
   (same string replacement as above). The project keeps its identity, core
   gets the update.
4. **Diff the token NAME set** — names, not values — of the preserved zone
   against the **new** file's own default zone. Read that zone *before* step 3
   overwrites it, or read it afterwards from `palettes/default/palette.css`,
   which is the same content:
   - names the new core expects but the palette lacks → **report them** and
     offer to add them, seeded from the new default zone's values and flagged
     as unskinned. This is the nudge, and it catches the one way a preserved
     palette breaks silently: core growing a token the palette never defined.
   - names the palette has that core no longer uses → harmless; report.
5. **`origin: bundled` and this skill now ships a newer version of that
   palette?** → *mention* it ("monochrome @2 is available; want the update?").
   Never apply it silently — a surprise recolor of shipped UI is exactly what
   erodes trust in a design system. `origin: generated` has no upstream, so
   there is never a newer version to mention.

The kostra repo's `public/kostra.css` and this skill's bundled `kostra.css`
always carry `default @1`. Substitution happens only in the consumer's copy.

### Manual light/dark — the `theme-toggle` add-on

`prefers-color-scheme` is core behavior: the `light-dark()` pairs follow the OS
out of the box. A **manual** in-app switch is not core — it is the
`theme-toggle` plugin (`plugins/theme-toggle/`), installed like any other
plugin with **one exception**: its `plugin.css` goes into `kostra-plugins.css`
*outside* the `@layer kostra-plugins { … }` block, never inside it. The rules
are unlayered on purpose — core's token block is unlayered too, and unlayered
declarations sort after every named layer, so a layered copy would silently do
nothing. Because it only flips
`color-scheme`, it needs no palette knowledge and works with a palette it has
never seen. The one exception is `--select-chevron`, whose URI is a baked
string: a project running `theme-toggle` also needs the active palette's
`palettes/<id>/toggle-patch.css` added to `kostra-plugins.css` **outside** any
`@layer` block — like core's token block it must stay unlayered, or it could
never win. Re-apply it whenever the project is re-skinned, and record the
source palette in the plugin manifest (`theme-toggle @1 (palette: monochrome
@1)`). A palette whose
chevron color is mode-invariant ships no patch file at all. The plugin's own
README carries the wiring contract.

## Anti-patterns

- **Don't** wrap classes in a React/Preact component "for type safety". Kostra is CSS-first; the class is the API. A `<Button variant="default">` shim leaks the design system into TypeScript and breaks the drop-in promise.
- **Don't** add `cva`, `clsx`, `tailwind-merge` or any class-builder. Strings only.
- **Don't** rename or shadow the tokens (`--brand-color` over `--primary`). The tokens implement the shadcn theme contract — keep that escape hatch intact.
- **Don't** mix kostra with a competing system on the same page. Pick one.
- **Don't** edit `kostra.css` in place **outside the palette markers**. Everything outside `/* kostra:palette-begin */` … `/* kostra:palette-end */` is upstream kostra and must stay byte-comparable with it, or the next re-vendor wipes the edit. Inside the markers is the one sanctioned exception, and only as a whole-zone swap (see Palettes). For a *small* project-specific deviation, override tokens in your own stylesheet — still the right answer:
  ```css
  :root { --primary: oklch(0.6 0.2 250); }
  ```
  For the project's *whole* color identity, apply a palette instead of accumulating overrides in two places.
- **Don't** introduce JS for primitives kostra already covers natively (dropdown via `<details>`, modal via `<dialog>` + `showModal()`, disabled via `disabled` attribute).

## Exit strategy → shadcn

Kostra is built to be outgrown. Tokens implement the shadcn theme contract and class variants copy the shadcn vocabulary, so migrating to Tailwind + shadcn/ui is a stylesheet swap plus a mechanical class-to-component rename (codemod-friendly):

| kostra class | shadcn component |
|---|---|
| `.btn` (+ `--default/--secondary/--destructive/--outline/--ghost/--link`, `--sm/--lg/--icon`) | `Button` (`variant`/`size` props, same names) |
| `.btn-group` (+ `--vertical`) | `ButtonGroup` |
| `.badge` (+ `--default/--secondary/--outline/--destructive`) | `Badge` (same variant names; `--success` is a kostra extension) |
| `.input` (+ `--sm/--lg`) | `Input` |
| `.select` (+ `--sm/--lg` — kostra extension) | `Select` (`SelectTrigger`/`SelectContent`/`SelectItem`) |
| `.textarea` | `Textarea` |
| `.card` (+ `__header/__title/__description/__action/__footer`) | `Card` (`CardHeader`/`CardTitle`/`CardDescription`/`CardAction`/`CardFooter`; `CardContent` = direct child of the card) |
| `.table` (native `thead`/`tbody`/`tr`/`th`/`td`/`caption`) | `Table` (`TableHeader`/`TableBody`/`TableRow`/`TableHead`/`TableCell`/`TableCaption`) |
| `.table--grid` | no shadcn counterpart — kostra extension (shadcn DataTable is a TanStack component); keep or replace with your own DataTable |
| `.menu` / `.menu__popup` | `DropdownMenu` |
| `.dialog` / `.dialog__footer` | `Dialog` (`DialogContent` / `DialogFooter`) |
| `.kbd` | `Kbd` |
| `.dot` / `.status` | no shadcn counterpart — kostra extension, keep or replace ad hoc |

Example: `class="btn btn--outline btn--sm"` → `<Button variant="outline" size="sm">`.

**Rule for mixed projects:** in a project where shadcn is already running, build new UI in shadcn and swap kostra classes out opportunistically (when you touch the code anyway) — do not start new kostra surfaces there. The kostra palette zone — one `:root` block of `light-dark()` pairs — stays as the shadcn theme, so both systems share one visual identity during the transition (it follows the OS as-is; if the shadcn side drives dark mode by class, add `.dark { color-scheme: dark }`).

The full migration cheat-sheet (token table including legacy pre-rename names, class table, `@theme inline` recipe) lives in `MAPPING.md` in the kostra source repo.

## When kostra is the wrong tool

- The project needs **runtime theming** — a live skin picker, per-user themes switched without a redeploy. kostra answers *which colors* with a palette chosen once at vendor time, and *light or dark* with the `theme-toggle` add-on; neither swaps identities at runtime. Live switching means wiring tokens to a state store, or a real component library.
- The project ships **dozens of bespoke components** (data grids, rich editors, charts). Kostra handles primitives; complex widgets need their own thing.
- The team uses **utility-first CSS** (Tailwind). Don't bolt kostra on top — pick one.

## Updating the bundled CSS

If you are working inside the kostra source repo, the source of truth is `src/client/styles.css`. After editing it, run:

```bash
bun run build:css
```

That copies the file to both `public/kostra.css` (distributable) and `.claude/skills/kostra-css/kostra.css` (this skill's bundled copy). The skeleton test guards the sync — if they drift, `bun test` fails.

If you installed this skill in another project, `kostra.css` here is read-only from your perspective: copy it into your project's assets, do not edit it in `.claude/skills/`.
