---
id: splitter
summary: Win32-style two-pane split — a hairline divider and a first pane the user drags, on native CSS resize.
version: 1
tags: [chrome, layout, panes, win32]
demo: /plugins#splitter
---

# splitter

The **paned window**: a file tree beside the file, an editor beside its
preview, a console under the grid. Two panes, a hairline divider, and a first
pane whose size the user can drag.

The drag is **native CSS `resize`**. The browser paints the grip, tracks the
pointer and writes the new size itself — so this is a *static* component with
no wiring contract, no dynamic class, and no script anywhere. That also fixes
its shape: `resize` gives **one grip, in the sized pane's bottom
inline-end corner**, and **no keyboard path**. If you need a full-height
draggable bar, double-click-to-collapse or arrow-key sizing, that is shipped
JavaScript and therefore out of kostra — see
[When to reach for JS instead](#when-to-reach-for-js-instead).

It is a kostra **plugin**, not core: situational app chrome rather than a
near-universal primitive. It ships in the companion `kostra-plugins.css`
(`@layer kostra-plugins`), never in `kostra.css`.

## Usage

```html
<div class="splitter" style="height: 22rem">
  <aside class="splitter__pane splitter__pane--resizable">
    <!-- the pane the user drags -->
  </aside>
  <section class="splitter__pane">
    <!-- the remainder — takes whatever is left -->
  </section>
</div>
```

Stacked, with its own sizes:

```html
<div
  class="splitter splitter--vertical"
  style="height: 22rem; --splitter-size: 9rem; --splitter-min: 3rem"
>
  <div class="splitter__pane splitter__pane--resizable">…</div>
  <div class="splitter__pane">…</div>
</div>
```

**The height is yours.** The plugin ships none — a default would be wrong in
every second layout. Give `.splitter` an explicit `height`, a `flex: 1` inside
an app shell, or a grid row. A splitter with no height collapses to its
content, which is the one bug here that is immediately visible.

### Anatomy

| Class | Role |
|---|---|
| `.splitter` | The split region: a flex row, `align-items: stretch`, `min-width/min-height: 0` so it can itself be a shrinking flex item. **Transparent, no padding, no border** — it divides a surface you already drew. Height is the consumer's. |
| `.splitter__pane` | The remainder pane: `flex: 1 1 0` (zero basis, so two of them split the space evenly), `min-width: 0`, `overflow: auto`. Content **scrolls inside the pane** instead of pushing the divider off-screen. |
| `.splitter__pane--resizable` | The pane the user drags: `resize: horizontal`, `overflow: auto`, a starting `width` and a min/max clamp, plus the divider hairline on its inline-end edge. Add it **to the first pane** — see the limitation below. |
| `.splitter--vertical` | Stack instead of side-by-side: `flex-direction: column`, and the sized pane switches to `resize: vertical` with `height`/`min-height`/`max-height`. |
| `::-webkit-resizer` | The grip, restyled to kostra hairlines where the engine allows it (Blink/WebKit). Progressive enhancement — elsewhere the platform grip shows through unchanged. |

`--resizable`, not `--fixed`: it is the pane with a *definite* size rather
than a *fixed* one, and calling the draggable pane "fixed" reads backwards in
the markup. The remainder pane needs no modifier — a plain `.splitter__pane`
is the thing that flexes.

## Custom-property API

Three properties, set on the `.splitter` (they inherit) or on the sized pane.
They are CSS variables, so they can vary per breakpoint in a media query, per
theme, or per instance inline — none of which is JavaScript.

| Property | Horizontal default | Stacked default | Meaning |
|---|---|---|---|
| `--splitter-size` | `16rem` | `12rem` | **Starting** size of the sized pane. |
| `--splitter-min` | `8rem` | `4rem` | Floor. The user cannot drag below it, and the pane will not shrink past it. |
| `--splitter-max` | `32rem` | `24rem` | Ceiling. The user cannot drag above it. |

```css
.explorer {
  --splitter-size: 20rem;
  --splitter-min: 12rem;
  --splitter-max: 40rem;
}

/* One breakpoint, no JS: a narrow phone gets a stacked split instead. */
@media (max-width: 40rem) {
  .explorer {
    --splitter-size: 8rem;
    --splitter-min: 4rem;
    --splitter-max: 16rem;
  }
}
```

`--splitter-size` is a *starting* size. The moment the user drags, the browser
writes an inline `width` (or `height`) on the element, and an inline style
outranks the stylesheet — so from then on the variable is inert while
`min`/`max` keep clamping. Two consequences worth knowing:

- **The dragged size does not survive a reload.** It lives in an inline style
  the browser wrote, nowhere else. Persisting it (localStorage, a user
  preference) is the consumer's call — and doing so means writing
  `el.style.width`, i.e. JS *you* own, not JS kostra ships.
- **Switching a live splitter between horizontal and stacked leaves the stale
  inline size behind** (an inline `width` still applies in the column layout).
  If you toggle the variant at runtime, clear the inline size with it.

## Wiring contract

**There is none — the component is static.** No dynamic classes to toggle, no
`JS:api`, no `<script>` in `example.html`.

Resizing is entirely the browser's: `resize` is a CSS property, the grip is a
UA widget, and the size it writes is an inline style the plugin never reads.
That puts this plugin in the same bucket as `breadcrumb` and `groupbox` —
whatever state exists is either native or already in your markup.

## Limitations (read these before choosing it)

Native `resize` is a small, sharp tool. Where it does not reach, it does not
reach, and the plugin does not paper over it:

- **The grip is the native corner widget**, drawn by the browser in the sized
  pane's bottom inline-end corner — *not* a full-height bar you can grab
  anywhere along the divider. It looks slightly different on every
  platform/engine, and `::-webkit-resizer` (the only hook that exists) is
  Blink/WebKit-only; Firefox draws its own and offers no equivalent. The
  plugin restyles it where it can and lets the platform show through where it
  cannot.
- **It only appears when `overflow` is not `visible`.** Both pane rules set
  `overflow: auto`; if you override that to `visible`, the grip disappears and
  the pane silently stops resizing.
- **No keyboard access.** There is no browser-provided keyboard path for a
  CSS resizer, and no ARIA to attach: this is not a `role="separator"` widget,
  it is a box with a draggable corner. Nor is it a pointer-coarse-friendly
  target — a 15px corner is a poor touch handle. **If sizing the panes is
  essential to using your app, this plugin is the wrong choice**; make the
  layout work at its default sizes and treat dragging as a convenience, or go
  to JS.
- **Only the leading pane can be sized.** `resize` grows a box from its
  start edge toward the corner, so a trailing inspector panel that should size
  from its *left* edge cannot be done this way. (`flex-direction: row-reverse`
  technically places the sized pane on the right, but it puts the grip on the
  region's outer edge, far from the divider it moves — a worse affordance than
  simply putting the sized pane first.)
- **The divider is a hairline, not a gutter.** There is no draggable strip
  between the panes, so no `col-resize` cursor along it. Widen the seam by
  giving your own pane content padding; the plugin adds none.
- **Two panes.** Three-way splits are markup, not a modifier: nest a second
  `.splitter` inside a pane (that works, and the `min-width: 0` on both the
  region and the pane is what makes it work). Each nested level is one more
  corner grip, which gets confusing fast — past two levels, this is JS
  territory.

## When to reach for JS instead

Kostra's boundary is deliberate: anything that needs kostra-shipped JavaScript
is not a kostra component. For splitting, the line falls here:

| You want | Answer |
|---|---|
| A sidebar the user can widen a bit; layout is fine either way | **this plugin** |
| A stacked console/preview pane, same | **this plugin** |
| A grab-anywhere divider bar, with a `col-resize` cursor | JS |
| Keyboard-resizable panes (`role="separator"`, arrow keys) | JS |
| Double-click to collapse / snap points / a collapse button that animates | JS |
| Sizes persisted across reloads, or synced between users | JS (or your own 3 lines writing `el.style.width`) |
| Three or more panes with linked constraints | JS |

The JS answer is **[shadcn's `Resizable`](https://ui.shadcn.com/docs/components/resizable)**
(a wrapper over `react-resizable-panels`), which is exactly the exit this
plugin is designed not to block: it is the same markup shape, so swapping in
`ResizablePanelGroup` / `ResizablePanel` / `ResizableHandle` is a rename plus a
dependency.

## Composition notes

- **Pairs with, but never depends on, the other plugins.** The archetypal use
  is a `tree` in the sized pane, a `toolbar` above the split and a
  `status-bar` under it. That is markup composition; `plugin.css` here
  contains **no selector naming another plugin** (and none of theirs names
  this one), so append order stays irrelevant and each install is atomic. The
  `example.html` in this folder therefore uses neutral content — it links only
  `kostra.css` and this file, and must render correctly with nothing else
  installed.
- **The panes are layout, not surface.** Transparent, no padding, no border of
  their own. Put the split inside a core `.card` or your own bordered frame
  and give each pane's *content* whatever padding it wants — that is what lets
  a flush-to-the-edge list or table live in one pane and a padded form in the
  other.
- **`min-width: 0` is load-bearing** on both the region and the panes. A flex
  item's automatic minimum size is its content's min-content width, so a
  single long path, URL or wide `<table>` would otherwise push a pane past its
  share and shove the divider off-screen. Zeroing it is what makes
  `overflow: auto` engage and the content scroll inside the pane.
- **The sized pane shrinks but never grows** (`flex: 0 1 auto`). In a region
  too narrow for its width it gives ground down to `--splitter-min`, instead
  of squeezing the remainder pane to zero and overflowing the whole region.
  While it is being shrunk this way, dragging outward feels unresponsive until
  the inline width falls back under the available space — the cost of
  degrading gracefully, and only ever visible in a region that is already too
  narrow.
- **RTL works out.** The divider uses `border-inline-end` and the native grip
  moves to the bottom-left in `direction: rtl`, so the seam and the handle stay
  together.
- **Reduced motion:** nothing animates here, so there is nothing to disable.
- Uses core tokens only (`--border`, `--border-strong`); depends on no other
  plugin.

## shadcn map

`Resizable` — [ui.shadcn.com/docs/components/resizable](https://ui.shadcn.com/docs/components/resizable),
a wrapper over `react-resizable-panels`. It is a genuine counterpart in *role*
and a deliberately smaller one in *capability*:

| this plugin | shadcn |
|---|---|
| `.splitter` | `ResizablePanelGroup` |
| `.splitter--vertical` | `direction="vertical"` |
| `.splitter__pane` | `ResizablePanel` |
| `.splitter__pane--resizable` + `--splitter-size` | `ResizablePanel defaultSize` |
| `--splitter-min` / `--splitter-max` | `minSize` / `maxSize` |
| the native corner grip | `ResizableHandle` — a real bar, keyboard-operable, `withHandle` for a visible grip |
| — | collapsible panels, persisted layout, imperative panel API |

Everything in the last two rows is what JavaScript buys, and it is the reason
the boundary sits where it does rather than an oversight. Plugins carry no
`MAPPING.md` entry; this field is the whole story.

## Provenance

New win32 chrome rather than a distillation: the local-dev dashboard prototype
at `/var/www/default/` (`index.php`) has the `.toolbar` and `.statusbar` ends
of a window frame but no paned layout to lift. The mechanism is the old
CSS-only trick (`resize` + `overflow` + a min/max clamp on a flex item),
written directly on core kostra tokens — the divider is the same hairline
`--border` seam the other chrome plugins use, so a split dropped between a
`.toolbar` and a `.status-bar` continues their lines.
