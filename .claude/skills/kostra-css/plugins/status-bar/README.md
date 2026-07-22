---
id: status-bar
summary: Win32-style footer status bar — segmented panels for ambient app state.
version: 1
tags: [chrome, footer, layout, win32]
demo: /plugins#status-bar
---

# status-bar

A horizontal strip of segmented panels for **ambient application state** — a
current path or message on the left, discrete facts (IP, server, version) in
the middle, a trailing action on the right. The classic win32 status bar,
pure CSS.

It is a kostra **plugin**, not core: situational app-chrome rather than a
near-universal primitive. It ships in the companion `kostra-plugins.css`
(`@layer kostra.plugins`), never in `kostra.css`.

## Usage

```html
<footer class="status-bar status-bar--fixed">
  <div class="status-bar__section status-bar__section--grow">
    <span>Local development webserver — myhost.local</span>
  </div>
  <div class="status-bar__section"><strong>IP:</strong> 127.0.0.1</div>
  <div class="status-bar__section"><strong>Server:</strong> nginx</div>
  <div class="status-bar__section"><strong>PHP:</strong> 8.3.0</div>
  <div class="status-bar__section status-bar__section--end">
    <a class="btn btn--default btn--sm" href="/adminer/">Adminer</a>
  </div>
</footer>
```

### Anatomy

| Class | Role |
|---|---|
| `.status-bar` | The bar: a flex row of segments, mono type, top hairline. |
| `.status-bar__section` | One segment. A right divider separates it from the next; the last segment drops its divider automatically. |
| `.status-bar__section--grow` | The flexible main segment — takes the free space and truncates its `> span` with an ellipsis. Use once, on the left. |
| `.status-bar__section--end` | Pushes a trailing segment (tools/actions) to the far end. |
| `.status-bar--fixed` | Pins the bar to the viewport bottom (footer position). |
| `.status-bar--busy` | Dynamic state — an indeterminate activity line (see wiring contract). |

A `<strong>` (or `<b>`) inside a segment renders as a `--foreground` label; the
value beside it stays `--muted-foreground`. Reuse the core `.dot` / `.status`
indicator inside a segment for connection state.

## Wiring contract

The plugin ships **only CSS**, which reacts to state. The one dynamic aspect is
the busy indicator:

- The CSS keys off the **`.status-bar--busy`** class on the `.status-bar`
  element. Present → an indeterminate progress line animates along the top
  edge (and degrades to a static 50%-opacity line under
  `prefers-reduced-motion: reduce`). Absent → nothing.
- **The consumer owns the toggle.** Add/remove `status-bar--busy` however your
  stack likes — `classList.toggle`, a framework `class` binding, a server
  re-render. kostra takes no stance on jQuery / React / Svelte / vanilla.

`example.html` shows *one* non-normative, vanilla-JS way to drive it (marked as
such). Do not treat it as the required wiring.

## Layout notes

- `--fixed` only positions the bar; keeping page content clear of it is the
  consumer's job (e.g. `body { padding-block-end: 3rem }`). The plugin does not
  touch page layout.
- The bar wraps (`flex-wrap: wrap`) on narrow viewports rather than
  overflowing.

## shadcn map

No shadcn counterpart — win32 app-chrome has none. Keep it, or replace ad hoc
on the way out to shadcn. (Plugins carry no `MAPPING.md` entry; this field is
the whole story.)

## Provenance

Distilled from the prototype `.statusbar` in the local-dev dashboard at
`/var/www/default/` (`index.php`), re-expressed on core kostra tokens and given
the `--fixed` / `--busy` / `--grow` / `--end` modifier vocabulary.
