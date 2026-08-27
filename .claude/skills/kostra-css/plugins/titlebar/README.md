---
id: titlebar
summary: Win32-style window title bar — app glyph, caption, and window-control buttons.
version: 1
tags: [chrome, window, header, win32]
demo: /plugins#titlebar
---

# titlebar

The strip at the top of an app **window** or panel — a leading app/document
glyph, the caption, and the window controls (minimize / maximize / close) on
the right. The classic win32 title bar, pure CSS, and the counterpart of
`.status-bar` at the other end of the same frame.

The bar carries the *active window* tint (`--accent`); an unfocused window
drops to plain `--muted` via `.titlebar--inactive`. The controls are flat
until you hover or focus them, so the strip reads as **chrome** rather than as
a row of page-level `.btn`s.

It is a kostra **plugin**, not core: situational app-chrome rather than a
near-universal primitive. It ships in the companion `kostra-plugins.css`
(`@layer kostra.plugins`), never in `kostra.css`.

## Usage

```html
<div class="titlebar">
  <span class="titlebar__icon" aria-hidden="true">▣</span>
  <h2 class="titlebar__title">Untitled document — kostra</h2>

  <div class="titlebar__controls">
    <button class="titlebar__button" type="button" aria-label="Minimize">
      <span aria-hidden="true">–</span>
    </button>
    <button class="titlebar__button" type="button" aria-label="Maximize">
      <span aria-hidden="true">□</span>
    </button>
    <button
      class="titlebar__button titlebar__button--close"
      type="button"
      aria-label="Close"
    >
      <span aria-hidden="true">×</span>
    </button>
  </div>
</div>
```

### Anatomy

| Class | Role |
|---|---|
| `.titlebar` | The strip: a flex row on the `--accent` tint with a bottom hairline. Non-selectable (it is a drag handle, not copy). |
| `.titlebar__icon` | Leading 1rem glyph slot — a text glyph, an emoji or an inline `<svg>` (sized and recolored to `currentColor`). |
| `.titlebar__title` | The caption. Takes the free space and truncates with an ellipsis; safe on a heading element (margin / font-size are reset). |
| `.titlebar__controls` | Right-aligned group of window buttons (pinned to the far end even without a growing title). |
| `.titlebar__button` | A small square control. Flat until hover / focus; sinks while held. |
| `.titlebar__button--close` | The close control — destructive fill on hover / focus. |
| `.titlebar--inactive` | Unfocused-window state (see wiring contract). |

Window controls are **icon-only**, so each button needs an `aria-label`; wrap
the glyph in `aria-hidden="true"` so it is not read twice. Any glyph works —
`–` / `□` / `×` are the safe, everywhere-available text ones. A `<button>`
that does nothing yet should carry `disabled` (or `aria-disabled="true"`),
which renders dimmed and inert.

## Wiring contract

The plugin ships **only CSS**, which reacts to state. Two aspects are dynamic:

- **Active / inactive window** — the CSS keys off the
  **`.titlebar--inactive`** class on the `.titlebar` element. Present → the
  accent tint drops to `--muted` and the caption and controls recede. Absent →
  the focused-window look. Toggle it from whatever your app treats as focus
  (`focusin`/`focusout` on the window container, a `document.hidden` listener,
  a framework binding, a server re-render).
- **Disabled control** — native **`:disabled`** on a `<button>`, or
  **`[aria-disabled="true"]`** on an `<a>` acting as one. Renders at 50%
  opacity with pointer events off.

**The buttons are affordances, not behavior.** Minimizing, maximizing and
closing are entirely the consumer's job — the plugin only draws them. kostra
takes no stance on jQuery / React / Svelte / vanilla, and ships no JS.

`example.html` shows *one* non-normative, vanilla-JS way to drive the
active/inactive switch (marked as such). Do not treat it as the required
wiring.

## Layout notes

- The plugin takes no stance on page layout: it is a plain block element.
  Rounded window corners are the frame's job — give the wrapper a `border`,
  `border-radius: var(--radius)` and `overflow: hidden`, and the bar clips
  into it.
- Focus stays visible on **every** state, including on an inactive bar and
  under the close button's red fill: the ring is composed of a `--card` (or
  `--destructive`) fill plus a colored border, because the pale `--ring` halo
  alone is nearly invisible on the tinted strip.
- The caption never wraps — it truncates. Keep the bar to one line; a second
  row of commands is `.toolbar`'s job.
- Pair it with `.toolbar` and `.status-bar` for a full win32 frame (title bar
  on top, command strip under it, status bar at the bottom). The three plugins
  are independent; none requires the others.

## shadcn map

No shadcn counterpart — win32 app-chrome has none. (Window chrome in a web app
is a look, not a Radix primitive.) Keep it, or replace ad hoc on the way out
to shadcn. Plugins carry no `MAPPING.md` entry; this field is the whole story.

## Provenance

New win32 chrome rather than a distillation: the local-dev dashboard prototype
at `/var/www/default/` (`index.php`) has the `.statusbar` and `.toolbar` ends
of the frame but no title bar. Written directly on core kostra tokens, in the
same `__icon` / `__title` / `__controls` / `__button` / `--inactive`
vocabulary as its two sibling plugins.
