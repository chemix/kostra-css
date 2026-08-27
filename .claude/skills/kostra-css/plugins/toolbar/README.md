---
id: toolbar
summary: Win32-style application toolbar — a strip of flat icon/text buttons with separators.
version: 1
tags: [chrome, actions, layout, win32]
demo: /plugins#toolbar
---

# toolbar

A horizontal strip of **flat icon/text buttons** — the command row that sits
under a titlebar or menubar and above the content: actions on the left, view
toggles grouped behind hairline separators, a search box or trailing action
pushed to the far end. The classic win32 toolbar, pure CSS.

The buttons are deliberately *flat*: no fill, no frame until you hover, focus
or latch them. That is what makes the strip read as **chrome** rather than as
a row of page-level `.btn`s competing for attention.

It is a kostra **plugin**, not core: situational app-chrome rather than a
near-universal primitive. It ships in the companion `kostra-plugins.css`
(`@layer kostra.plugins`), never in `kostra.css`.

## Usage

```html
<div class="toolbar" role="toolbar" aria-label="Document actions">
  <button class="toolbar__button" type="button">New</button>
  <button class="toolbar__button" type="button">Open</button>
  <button class="toolbar__button" type="button" disabled>Save</button>

  <span class="toolbar__separator" role="separator"></span>

  <div class="toolbar__group" role="group" aria-label="View">
    <button class="toolbar__button" type="button" aria-pressed="true">Rows</button>
    <button class="toolbar__button" type="button" aria-pressed="false">Cards</button>
  </div>

  <span class="toolbar__spacer"></span>

  <input class="input input--sm" type="search" placeholder="Filter…" />
</div>
```

### Anatomy

| Class | Role |
|---|---|
| `.toolbar` | The strip: a flex row on `--card` with a bottom hairline. Scrolls sideways rather than reflowing (see `--wrap`). |
| `.toolbar__button` | A flat command button. Transparent until hover / focus / pressed. Works on `<button>` and `<a>`. |
| `.toolbar__button--icon` | Square variant for a bare icon (no label). |
| `.toolbar__button--active` | Latched (toggled-on) look — the class alias for `aria-pressed="true"`. |
| `.toolbar__separator` | Vertical hairline between groups. |
| `.toolbar__group` | Optional cluster of related items that stays together when the strip wraps. |
| `.toolbar__spacer` | Flexible gap — everything after it is pushed to the far end. |
| `.toolbar--wrap` | Let the strip reflow onto more rows instead of scrolling sideways. |

An inline `<svg>` inside a button is sized to 1rem and inherits
`currentColor` — the same contract as core `.btn`. Core controls
(`.input--sm`, `.select--sm`, `.badge`) drop straight into the strip; they are
vertically centered by the flex row.

## Wiring contract

The plugin ships **only CSS**, which reacts to state. Two states are dynamic:

- **Toggled / latched** — the CSS keys off **`aria-pressed="true"`** on
  `.toolbar__button` (preferred: it is also what assistive tech announces), or
  the equivalent **`.toolbar__button--active`** class for markup that cannot
  carry the attribute. Present → the button renders latched (accent fill,
  sunken inset). Absent → flat.
- **Disabled** — native **`:disabled`** on a `<button>`, or
  **`[aria-disabled="true"]`** on an `<a>` acting as a button. Renders at 50%
  opacity with pointer events off.

**The consumer owns the toggle.** Flip `aria-pressed` (or the `--active`
class) however your stack likes — `el.setAttribute`, a framework binding, a
server re-render. kostra takes no stance on jQuery / React / Svelte / vanilla,
and ships no JS.

`example.html` shows *one* non-normative, vanilla-JS way to drive it (marked
as such). Do not treat it as the required wiring.

## Layout notes

- The strip does **not** wrap by default — it scrolls horizontally, so the
  chrome keeps its one-line identity on narrow viewports. Add
  `.toolbar--wrap` if reflowing suits your app better.
- A core `.input` / `.select` dropped into the strip is full-width by nature
  and will eat the free space. Give it an explicit width if you want
  `.toolbar__spacer` to be what does the pushing.
- The plugin takes no stance on page layout: it is a plain block element. To
  dock it, position it yourself (e.g. inside a `position: sticky` header) —
  same division of labor as `.status-bar`, which only offers `--fixed`
  because a footer bar has exactly one sensible position.
- Pair it with `.status-bar` for a full win32 frame (toolbar on top, status
  bar at the bottom). The two plugins are independent; neither requires the
  other.

## shadcn map

No shadcn counterpart — win32 app-chrome has none. (shadcn's `Toolbar` is a
Radix primitive that needs JS for roving focus; the CSS half of that look is
what this plugin covers.) Keep it, or replace ad hoc on the way out to
shadcn. Plugins carry no `MAPPING.md` entry; this field is the whole story.

## Provenance

Distilled from the `.toolbar` filter/view-toggle row in the local-dev
dashboard prototype at `/var/www/default/` (`index.php`), whose active view
button is likewise marked with `aria-pressed="true"`. Re-expressed on core
kostra tokens and given the `__button` / `__separator` / `__group` /
`__spacer` / `--wrap` vocabulary.
