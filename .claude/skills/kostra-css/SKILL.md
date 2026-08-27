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
| Icons     | `--select-chevron` (SVG data-URI, recolored in the dark block) |
| Radii     | `--radius-pill` |
| Type      | `--font-sans`, `--font-mono` |
| Shadows   | `--shadow-sm`, `--shadow-md`, `--shadow-lg` |
| Motion    | `--transition-base`, `--transition-with-shadow` |

Hover shades have no tokens — components derive them via `color-mix(in oklab, var(--primary) 88%, var(--foreground))` and similar.

Dark mode is automatic via `@media (prefers-color-scheme: dark)` — every token re-resolves, you do not write dark variants yourself.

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
   - append `plugins/X/plugin.css` into it;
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

## Anti-patterns

- **Don't** wrap classes in a React/Preact component "for type safety". Kostra is CSS-first; the class is the API. A `<Button variant="default">` shim leaks the design system into TypeScript and breaks the drop-in promise.
- **Don't** add `cva`, `clsx`, `tailwind-merge` or any class-builder. Strings only.
- **Don't** rename or shadow the tokens (`--brand-color` over `--primary`). The tokens implement the shadcn theme contract — keep that escape hatch intact.
- **Don't** mix kostra with a competing system on the same page. Pick one.
- **Don't** edit `kostra.css` in place for project-specific tweaks. Override tokens in your own stylesheet:
  ```css
  :root { --primary: oklch(0.6 0.2 250); }
  ```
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

**Rule for mixed projects:** in a project where shadcn is already running, build new UI in shadcn and swap kostra classes out opportunistically (when you touch the code anyway) — do not start new kostra surfaces there. The kostra `:root`/dark token block stays as the shadcn theme, so both systems share one visual identity during the transition.

The full migration cheat-sheet (token table including legacy pre-rename names, class table, `@theme inline` recipe) lives in `MAPPING.md` in the kostra source repo.

## When kostra is the wrong tool

- The project needs **dynamic theming per user**, not just light/dark. Reach for CSS variables wired to a state store, or a real component library.
- The project ships **dozens of bespoke components** (data grids, rich editors, charts). Kostra handles primitives; complex widgets need their own thing.
- The team uses **utility-first CSS** (Tailwind). Don't bolt kostra on top — pick one.

## Updating the bundled CSS

If you are working inside the kostra source repo, the source of truth is `src/client/styles.css`. After editing it, run:

```bash
bun run build:css
```

That copies the file to both `public/kostra.css` (distributable) and `.claude/skills/kostra-css/kostra.css` (this skill's bundled copy). The skeleton test guards the sync — if they drift, `bun test` fails.

If you installed this skill in another project, `kostra.css` here is read-only from your perspective: copy it into your project's assets, do not edit it in `.claude/skills/`.
