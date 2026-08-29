---
id: theme-toggle
summary: Manual light/dark switch — a data-theme attribute flips color-scheme and the whole palette re-resolves.
version: 1
tags: [theming, dark-mode, color-scheme, add-on]
demo: /plugins#theme-toggle
---

# theme-toggle

An **in-app light/dark switch**. Core kostra follows the operating system
(`color-scheme: light dark` + `light-dark()` token pairs) and that stays core
behavior; overriding it by hand is situational, so it lives here as an add-on.

The entire plugin is four `color-scheme` declarations. Because every
color-carrying token is declared once as `light-dark(<light>, <dark>)`, and
`light-dark()` resolves against the element's **used color-scheme** (which
inherits), flipping the scheme on `<html>` re-resolves the whole palette in one
step. Nothing is duplicated, so nothing can drift — and the plugin works with a
palette it has never seen, including one you generate tomorrow.

It is a kostra **plugin**, not core. Unlike every other plugin it is *not*
wrapped in `@layer kostra-plugins` — see below, that is load-bearing.

## Install

Two files, both **outside** any `@layer` block in `kostra-plugins.css`:

```css
/* kostra plugins: toolbar @2, theme-toggle @1 (palette: default @1) */
@layer kostra, kostra-plugins;
@layer kostra-plugins {
  /* …toolbar rules… */
}

/* theme-toggle @1 — unlayered on purpose (see below) */
:root[data-theme="dark"]  { color-scheme: dark; }
:root[data-theme="light"] { color-scheme: light; }
[data-theme="dark"]  { color-scheme: dark; }
[data-theme="light"] { color-scheme: light; }

/* theme-toggle patch for palette: default @1 — generated, unlayered */
:root[data-theme="light"] { --select-chevron: url("data:image/svg+xml,…"); }
:root[data-theme="dark"]  { --select-chevron: url("data:image/svg+xml,…"); }
```

1. Append `plugin.css` to `kostra-plugins.css` **after** the
   `@layer kostra-plugins { … }` block, not inside it.
2. Append the **active palette's** `palettes/<id>/toggle-patch.css`, also
   unlayered. It is generated from the palette source; never hand-write one. A
   palette whose chevron color is mode-invariant ships no patch file — then
   there is nothing to append.
3. Record both in the header manifest, with the palette the patch came from:
   `theme-toggle @1 (palette: monochrome @1)`. A mismatch between that name and
   the palette in `kostra.css` is then detectable offline.
4. **Re-skinning re-runs steps 2–3.** A new palette means a new patch; the old
   one keeps the old chevron color under `[data-theme]` while every other token
   moves. This is the one part of the plugin that is palette-specific.

### Why unlayered

The tempting reading — "plugins sort after core, so a plugin can retint core" —
is wrong, and worth stating because it looks right. Core's token block is
**unlayered**, and in CSS Cascade 5 normal declarations outside every layer
form a final anonymous layer that sorts *after* every named layer. So an
unlayered `:root { color-scheme: light dark }` beats anything inside
`@layer kostra-plugins`, whatever its specificity. Pasted into the layer block,
this plugin would silently do nothing at all.

The `:root[data-theme]` form (0,2,0) beats core's `:root` (0,1,0) whichever
stylesheet the browser parses first, so a companion linked *before* `kostra.css`
still toggles. `tests/cascade.test.ts` in the kostra repo asserts exactly that,
in both load orders, against this file.

## Wiring contract

The plugin ships **only CSS**. It reads one attribute — `data-theme` — with
**three** states:

| `data-theme` | Result |
|---|---|
| `"light"` | Forced light, whatever the OS says. |
| `"dark"` | Forced dark, whatever the OS says. |
| *absent* | **Follow the OS** (`prefers-color-scheme`) — core's default. |

The third state is not optional garnish: a toggle with no way back to *system*
is a downgrade from the default behavior. Cycle through all three, or offer
three explicit choices.

**The consumer owns the attribute.** Set it on `<html>`
(`document.documentElement.dataset.theme = "dark"`), or bind it in your
framework, or render it server-side from a cookie — kostra takes no stance and
ships no JS. `example.html` shows *one* non-normative vanilla-JS way: a
`.btn--ghost.btn--icon` button, `localStorage` persistence, and the small inline
`<head>` script that applies the stored value **before first paint** so the page
does not flash the wrong scheme. Copy it, or ignore it entirely.

Persistence and the anti-flash script are consumer wiring by definition: a
stylesheet cannot read `localStorage`, and anything that runs after first paint
is too late.

### Subtree islands

`data-theme` also works on any element, not just `<html>` — a card previewed in
the other scheme, a dark editor pane on a light page. Islands nest: put
`data-theme="light"` inside a `data-theme="dark"` subtree and it resolves back.

**One documented gap:** the generated `toggle-patch.css` is `:root`-scoped
only, so a `<select>` inside an island keeps the *document's* chevron color.
Every other token follows the island correctly; only that one baked data URI
does not. The patch could double every selector to cover bare `[data-theme]`,
but the payoff is one glyph's stroke color in a niche case, so the `:root` form
is the shipped one. If your app really needs it, add the bare-selector copy of
the patch by hand — the two rules are mechanical.

## The one leak — `--select-chevron`

`<select>` has no usable pseudo-element, so the dropdown chevron is a
`background-image` data URI, and a data URI **cannot interpolate a custom
property**: the stroke color is baked into the string. It is the single palette
value `light-dark()` cannot carry, which is why the manual toggle needs the
per-palette patch above, while everything else — backgrounds, text, borders,
shadows, focus rings — is handled by `color-scheme` alone.

## Bundlers that downlevel `light-dark()`

This plugin is exactly as capable as the `light-dark()` in your shipped CSS. If
a build step **downlevels** those pairs to a `prefers-color-scheme` polyfill —
two switch variables plus a media query, e.g. Lightning CSS with an older
browser target, which is what Bun's bundler/minifier does today — the resulting
CSS no longer reads `color-scheme` at all, and the toggle flips the attribute
while the colors stay put. Nothing in the plugin can fix that: the information
is gone from the stylesheet before the browser sees it.

**Detect it** by searching the built CSS for `light-dark(`. If it is gone and
`prefers-color-scheme` appeared instead, you are downleveled.

**Avoid it** by one of:

- serving `kostra.css` as a plain `<link>`, unprocessed by the bundler (it is a
  finished, hand-minifiable file; passing it through a CSS pipeline buys
  nothing);
- raising the bundler's browser target so `light-dark()` is kept natively
  (`light-dark()` is evergreen since mid-2024 — the same support floor kostra
  already assumes for `:has()` and `color-mix()`);
- if neither is possible, keeping the toggle to a document that loads the
  unprocessed file (the kostra showcase demos it in an `<iframe>` for this exact
  reason).

## shadcn map

The closest counterpart is `next-themes` — the `ThemeProvider` half of a shadcn
dark-mode setup, minus the JS. shadcn's own convention is a `.dark` **class**
that re-declares every token; kostra's is a `data-theme` **attribute** that
flips `color-scheme` once. On the way out to shadcn, keep your existing toggle
UI and swap what it writes (`data-theme` → `class="dark"`), or add
`.dark { color-scheme: dark }` to a pasted kostra palette block and keep both
working.

## Provenance

Distilled from `docs/palette-system.md` §8 in the kostra repo — the design note
that established (a) manual light/dark is an add-on rather than core, (b) the
`light-dark()` restructure that makes a palette-agnostic toggle possible at all,
and (c) the cascade reasoning behind shipping this one plugin unlayered.
