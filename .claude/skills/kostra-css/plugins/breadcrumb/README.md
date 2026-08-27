---
id: breadcrumb
summary: Win32-style path bar — a file-explorer trail of linked locations with a CSS separator.
version: 1
tags: [chrome, navigation, path, win32]
demo: /plugins#breadcrumb
---

# breadcrumb

The **address row** of a file explorer: `Root › Documents › Projects ›
kostra`. Ancestor locations are links that light up as flat chrome targets on
hover; the current location is plain, emphasized text you cannot click,
because you are already there. Pure CSS, and — unusually for this catalog —
completely static.

The bar is set in **mono**, deliberately. A breadcrumb is a *location*, the
same reading as the path segment in `.status-bar`, and the monospace face is
what separates it at a glance from the sans-serif command chrome
(`.toolbar`, `.menubar`, `.titlebar`) it sits under.

It is a kostra **plugin**, not core: situational app-chrome rather than a
near-universal primitive. It ships in the companion `kostra-plugins.css`
(`@layer kostra-plugins`), never in `kostra.css`.

## Usage

```html
<nav class="breadcrumb" aria-label="Breadcrumb">
  <ol>
    <li><a class="breadcrumb__item" href="/">Root</a></li>
    <li><a class="breadcrumb__item" href="/documents">Documents</a></li>
    <li><a class="breadcrumb__item" href="/documents/projects">Projects</a></li>
    <li><span class="breadcrumb__item" aria-current="page">kostra</span></li>
  </ol>
</nav>
```

A deep path, with the middle collapsed by the consumer:

```html
<nav class="breadcrumb breadcrumb--scroll" aria-label="Breadcrumb">
  <ol>
    <li><a class="breadcrumb__item" href="/">Root</a></li>
    <li><span class="breadcrumb__ellipsis" aria-hidden="true">…</span></li>
    <li><a class="breadcrumb__item" href="/…/src">src</a></li>
    <li><span class="breadcrumb__item" aria-current="page">client</span></li>
  </ol>
</nav>
```

### Anatomy

| Class | Role |
|---|---|
| `.breadcrumb` | The bar: a mono strip on `--card` with a bottom hairline. Wraps onto a second row rather than scrolling (see `--scroll`). |
| `.breadcrumb > ol` | The trail itself — the flex row. Unclassed on purpose: `<ol>` is the honest element for an ordered path, so the element selector is the honest selector. A `<ul>` works identically; list styling is reset either way. |
| `.breadcrumb__item` | One crumb. Flat until hover / focus. Works on `<a>` (an ancestor), on `<span>` (the current location), and on `<button>`. An inline `<svg>` is sized to 0.9rem and inherits `currentColor`. |
| `.breadcrumb__item[aria-current="page"]` | The current location: `--foreground`, semibold, no hover chip, no pointer. |
| `.breadcrumb__ellipsis` | The `…` standing in for crumbs the consumer dropped from a deep path. A static marker, not a control. |
| `.breadcrumb--scroll` | Keep the trail on one line and scroll it sideways instead of wrapping. |

An `<a class="breadcrumb__item">` renders in `--muted-foreground`, not core's
link blue: the plugin's `color` sits in `@layer kostra-plugins`, which sorts
after core, so it wins over the element-level `a { color: var(--primary) }`
without any override on your side. That layer ordering is what makes this
link-heavy component work as a drop-in.

## Wiring contract

**There is none — the component is static.** No dynamic states, no `JS:api`,
and `example.html` carries no `<script>`.

The one piece of state the CSS reads is **`aria-current="page"`**, and that is
part of the rendered document rather than a runtime toggle: when the location
changes, a breadcrumb is *re-rendered* (by the router, the template, the
server) rather than flipped in place. Set it on the last crumb and you are
done.

The `…` collapse is markup too: **you** decide which crumbs to drop and emit a
`.breadcrumb__ellipsis` in their place. Expanding it back into a dropdown
would need shipped JS, which kostra does not do — that is the exit to shadcn
(see below).

## Accessibility notes

- **Label the landmark.** `<nav aria-label="Breadcrumb">` — a page usually has
  more than one `<nav>`, and the label is what tells them apart. If several
  breadcrumbs coexist on one page, make each label distinct.
- **Use a list.** `<ol>` gives the trail its order and count ("list, 4
  items") for free. The plugin styles `<ol>`/`<ul>` directly, so the semantics
  cost you nothing visually.
- **Mark the end.** `aria-current="page"` on the last crumb is what announces
  "you are here". It works on a `<span>` (recommended — a link to the page you
  are on is a dead end) and on a self-linking `<a>`.
- **The separator is CSS, on purpose.** It is drawn by
  `.breadcrumb li:not(:last-child)::after` with `content: "\203A" / ""` — the
  second half of that value is the **alternative text**, deliberately empty, so
  the glyph is *not* announced. Chrome, Safari and Firefox all honor the
  alt-text syntax; an older engine falls back to reading a harmless `›`.

  It *trails* its crumb rather than leading the next one, so a wrapped row
  breaks after a dangling `kostra ›` (a continuation mark) instead of orphaning
  a naked `› src` at the start of the next line.

  The alternative — a `<span aria-hidden="true">›</span>` per crumb, which is
  what shadcn's `BreadcrumbSeparator` does — is bulletproof but puts decoration
  in the DOM and doubles the length of every paste snippet. Since the `<li>`
  boundaries already carry the structure a screen reader needs, the separator
  is *purely* decorative here, and CSS is where decoration belongs. `›`
  (U+203A) is used rather than `▸` (U+25B8) because it exists in every system
  font; the geometric shape risks a font fallback or an emoji render.
- **Focus stays visible on every crumb**, including a self-linking current
  one — the `[aria-current="page"]` rule would otherwise tie with
  `:focus-visible` on specificity and win on source order, so the combination
  is restated at higher specificity.

## Overflow

The trail **wraps** by default. That is the deliberate choice: nothing is ever
hidden, and the current location — the payload, and the *last* item — stays on
screen. A scroll container would park exactly that end out of view, because
scroll position starts at the beginning.

Two escapes for a deep path:

- `.breadcrumb--scroll` — keep the strict one-line strip (so surrounding
  chrome does not change height) and scroll sideways. Pair it with the
  ellipsis, or the tail is what scrolls away.
- `.breadcrumb__ellipsis` — the explorer answer: drop the middle, keep both
  meaningful ends. Which crumbs to drop is a content decision, so the plugin
  leaves it to you.

A single overlong crumb is never broken mid-name (`white-space: nowrap`); cap
it yourself with a `max-width` + `text-overflow: ellipsis` if your names can
run away.

## Layout notes

- Like its sibling plugins the bar is a **strip**: `--card` fill, bottom
  hairline, full width of whatever contains it. Drop it under a `.toolbar` (or
  under a `.titlebar` + `.menubar` stack) and the four read as one frame.
- The plugin takes no stance on page layout — it is a plain block element.
  Dock it yourself (e.g. inside a `position: sticky` header), the same
  division of labor as `.toolbar` and `.menubar`.
- The bar's text stays **selectable**, unlike `.menubar` and `.titlebar`: a
  path is something people copy.
- Uses core tokens only and depends on no other plugin; append order is
  irrelevant.

## shadcn map

**`Breadcrumb`** — one of the few pieces of win32 chrome that *does* have a
shadcn counterpart
([`ui.shadcn.com/docs/components/breadcrumb`](https://ui.shadcn.com/docs/components/breadcrumb)).
It is a plain composition of markup wrappers rather than a Radix primitive, so
the migration is close to a rename:

| this plugin | shadcn |
|---|---|
| `.breadcrumb` (the `<nav>`) | `Breadcrumb` |
| `.breadcrumb > ol` | `BreadcrumbList` |
| `<li>` | `BreadcrumbItem` |
| `.breadcrumb__item` on `<a>` | `BreadcrumbLink` |
| `.breadcrumb__item[aria-current="page"]` | `BreadcrumbPage` |
| `li:not(:last-child)::after` (CSS) | `BreadcrumbSeparator` (markup) |
| `.breadcrumb__ellipsis` | `BreadcrumbEllipsis` |

The vocabulary was chosen to line up. The one genuine difference is the
separator, which shadcn puts in the DOM and this plugin draws in CSS — see the
a11y notes. Go to shadcn when you need the collapsed middle to *expand* into a
dropdown, which needs JS. Plugins carry no `MAPPING.md` entry; this field is
the whole story.

## Provenance

New win32 chrome rather than a distillation: the local-dev dashboard prototype
at `/var/www/default/` (`index.php`) has the `.toolbar` and `.statusbar` ends
of the frame but no address bar. Written directly on core kostra tokens, in
the same flat-chrome grammar as `.toolbar__button`, and set in the same mono
face as the path segment of `.status-bar`.
