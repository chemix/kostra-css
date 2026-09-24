---
id: tree
summary: Win32-style file-explorer tree — nested folders on native details, with guide hairlines and zero JS.
version: 1
tags: [chrome, navigation, hierarchy, win32]
demo: /plugins#tree
---

# tree

The **folder pane** of a file explorer: nested folders you expand and
collapse, file rows indented level by level, and the vertical guide hairlines
that keep a deep hierarchy readable when the rows are far from the left edge.

Expanding and collapsing is **native**. Every folder is a
`<details>`/`<summary>` pair, so the browser does the work, the state survives
without a store, and the plugin ships no JS. The disclosure triangle swings
90° on `[open]` — one transform, keyed off the attribute the browser sets
itself.

The pane is set in **mono**, deliberately: a tree is a column of *names*,
where `index.html` and `index.htm` must not look alike. That is the same "this
is a location" reading as `.breadcrumb` and the path segment of
`.status-bar`, and what separates it at a glance from the sans-serif command
chrome (`.toolbar`, `.menubar`, `.titlebar`) it usually sits beside.

It is a kostra **plugin**, not core: situational app-chrome rather than a
near-universal primitive. It ships in the companion `kostra-plugins.css`
(`@layer kostra-plugins`), never in `kostra.css`.

## Usage

```html
<nav class="tree" aria-label="Files">
  <ul>
    <li>
      <details class="tree__branch" open>
        <summary>src</summary>
        <ul>
          <li>
            <details class="tree__branch" open>
              <summary>client</summary>
              <ul>
                <li><a class="tree__item" href="#">index.html</a></li>
                <li>
                  <a class="tree__item" href="#" aria-current="true">
                    styles.css
                  </a>
                </li>
              </ul>
            </details>
          </li>
          <li><a class="tree__item" href="#">server.ts</a></li>
        </ul>
      </details>
    </li>
    <li>
      <details class="tree__branch">
        <summary>docs</summary>
        <ul>
          <li><a class="tree__item" href="#">plugin-system.md</a></li>
        </ul>
      </details>
    </li>
    <li><a class="tree__item" href="#">README.md</a></li>
  </ul>
</nav>
```

Closed folders keep their subtree in the DOM — the browser just doesn't render
it. Nothing to hydrate, nothing to restore.

### Anatomy

| Class | Role |
|---|---|
| `.tree` | The tree. Mono, transparent, sized in `em`. Goes on a wrapper (`<nav aria-label>` is the good one — it gives the pane a name) or directly on the root `<ul>`; both work. |
| `.tree ul` | Any list inside — reset to plain structure. `<ol>` works identically. Unclassed on purpose: the list *is* the hierarchy. |
| `.tree__branch` | One folder — a `<details>` element. Its children are indented and hung off the guide hairline. |
| `.tree__branch > summary` | The folder row. Unclassed on purpose: `<details>`/`<summary>` come as a pair, so the element selector is the honest one (the same call `.menubar` makes). The native marker is removed; this component draws its own triangle. |
| `.tree__item` | A leaf row. Works on `<a>`, on `<button>`, and on a plain `<li>` (which then gets no pointer and no hover — only a real control is a target). Its left inset equals a folder's triangle, so names line up in one column. |
| `[aria-current]` / `.tree__item--selected` | The selected node — on a leaf **or** on a folder `<summary>`. See the wiring contract. |
| `.tree--wrap` | Let long labels wrap instead of clipping (see *Overflow*). |

An inline `<svg>` at the start of either row is sized to `0.95em` and inherits
`currentColor` — the same contract as `.toolbar__button` and `.menubar__item`.

An `<a class="tree__item">` renders in `--muted-foreground`, not core's link
blue: the plugin's `color` sits in `@layer kostra-plugins`, which sorts after
core, so it wins over the element-level `a { color: var(--primary) }` without
any override on your side. That layer ordering is what makes this link-heavy
component work as a drop-in.

## Wiring contract

The split between "free" and "yours" is unusually clean here.

**What is native — you get it for free.**

- **Expand / collapse.** The browser toggles `open` on `<details>` when the
  summary is clicked or activated with <kbd>Enter</kbd> / <kbd>Space</kbd>.
  The CSS keys off `[open]` and swings the triangle. No script, no state, no
  framework — and each folder's state is independent, which for a tree is
  exactly right (unlike `.menubar`, where independence is the problem).
- **Initial state.** Ship `<details open>` from the server for the folders on
  the current path; the tree renders expanded with no JS at all.
- **Keyboard reachability.** A `<summary>` is focusable by default and each
  `.tree__item` is a real `<a>` / `<button>`, so <kbd>Tab</kbd> walks the tree
  in DOM order with a visible focus ring in every state — closed, open,
  hovered and selected.

**What is *not* native — this is your wiring.**

- **Selection.** Which node is highlighted is application state, and the CSS
  only reads it:

  | hook | what it means |
  |---|---|
  | `aria-current` on the row | **The contract.** Any truthful value matches (`true` for an app selection, `page` for a router-driven docs tree). Clear it by *removing* the attribute — `aria-current="false"` is explicitly excluded, so a framework that emits the falsy form does not light up every row. |
  | `.tree__item--selected` | A pure-visual **alias** for codebases that must key off a class. It announces nothing, so prefer the attribute. Spelled `__item--selected` on a folder `<summary>` too — a folder is an item of the tree, and one name beats two. |

  Both land on the same specificity by construction (a `:is()` in the
  selector), so a hover can never split the pair.

  Often selection is not a runtime toggle at all: a server-rendered file tree
  or a router-driven docs sidebar re-renders with `aria-current` on the right
  row, the way `.breadcrumb` handles its current crumb. If your tree *is*
  interactive, it is four lines — see below.

- **Expand all / collapse all.** A one-liner over
  `querySelectorAll(".tree__branch")`, and a genuinely useful control to put
  in the `.toolbar` above the pane. Not shipped: it is a command, and commands
  are the consumer's.

`example.html` shows *one* non-normative, vanilla-JS way to do both (marked as
such, and mirrored in the `/plugins` demo). Do not treat it as required
wiring — a framework binding or a server-rendered `aria-current` is equally
valid. kostra ships no JS.

```js
// NON-NORMATIVE. Single selection, four lines. Only a real control is a
// target, so a plain `<li class="tree__item">` is not selectable either.
tree.addEventListener("click", (event) => {
  const item = event.target.closest("a.tree__item, button.tree__item");
  if (!item) return;
  for (const row of tree.querySelectorAll("[aria-current]"))
    row.removeAttribute("aria-current");
  item.setAttribute("aria-current", "true");
});
```

## Accessibility notes

- **This is a styled disclosure list, not a `role="tree"` widget** — and that
  is deliberate, the same stance `.menubar` takes about `role="menubar"`. The
  ARIA tree pattern *promises* a keyboard model: roving `tabindex` with a
  single tab stop, <kbd>↑</kbd>/<kbd>↓</kbd> to walk visible nodes,
  <kbd>→</kbd>/<kbd>←</kbd> to expand and collapse, <kbd>Home</kbd>/<kbd>End</kbd>,
  and type-ahead. Announcing that model without implementing it is *worse* for
  a screen-reader user than plain markup, and implementing it means shipping
  JS, which kostra does not do.

  What the honest markup gives instead is already good: a `<summary>` is
  exposed as a button with an expanded/collapsed state, the nested `<ul>`s
  give the hierarchy and per-level item counts, and every row is a real link
  or button. Add `role="tree"` the day you add the keyboard model.
- **Name the pane.** `<nav class="tree" aria-label="Files">` — a page usually
  has more than one `<nav>`, and the label is what tells them apart.
- **Use lists.** One `<ul>` per level is what carries the structure ("list, 4
  items") for free. The plugin styles `<ul>`/`<ol>` directly, so the semantics
  cost you nothing visually.
- **Mark the current node** with `aria-current` rather than only the class
  alias — the class is paint, the attribute is the announcement.
- **Focus stays visible in every state.** Closed, open, hovered and selected:
  the selected rules outrank plain `:focus-visible`, so the combination is
  restated at higher specificity. On the `--accent` fill of a selected row the
  pale `--ring` halo is invisible (the ring token *is* the accent tint in both
  schemes), so the `--primary` border is what carries focus there.
- **The triangle is decoration** — a CSS `::before`, not markup and not text,
  so it is never announced. The expanded/collapsed state comes from the
  `<summary>` itself.

## Layout notes

- **The pane is yours.** `.tree` paints no background and draws no border, the
  same call `.groupbox` makes: a tree stands on a surface you already drew (a
  sidebar, a core `.card`, one half of an explorer split). Painting `--card`
  here would duplicate `.card` and give you card-on-card the moment you nest
  one.
- **The guides** are `border-left: 1px solid var(--border-soft)` on everything
  a folder holds except its label, offset so the line falls under the middle
  of the parent's triangle. The selector is `> :not(summary)` rather than
  `> ul`, so it also catches a `<div>` wrapper or rows placed directly inside
  the `<details>` — and adjacent children draw one continuous line rather than
  three stubs.
- **Density is `font-size`.** Everything inside is sized in `em`, so one
  declaration on `.tree` rescales rows, indentation and the triangle together.
  That is why there is no `--compact` modifier — it would only re-spell a
  declaration you can already write.
- **The triangle is drawn in CSS** (a `clip-path`), not typed as a glyph. `▸`
  (U+25B8) and `▶` (U+25B6) both risk a font fallback or an emoji-presentation
  render — the same font-safety worry that made `.breadcrumb` pick `›`
  (U+203A) over a geometric shape — and a tree shows dozens of these at once,
  so one bad render is very visible. A `clip-path` has no font exposure and
  follows `currentColor`, so the marker turns accent-blue on a selected row
  for free.
- Uses core tokens only and depends on no other plugin; append order is
  irrelevant. Pair it with `.breadcrumb` above and `.status-bar` below for the
  explorer frame — the plugins are independent, none requires the others.

## Overflow

Rows **clip** by default (`text-overflow: ellipsis`). That is the deliberate
inversion of `.breadcrumb`, which wraps: a breadcrumb's payload is its *last*
item, so hiding anything risks hiding the point, while a tree's payload is the
whole column and its constrained axis is **width** — a wrapped name starts
back at the row's own padding and destroys the level rhythm the guides just
established.

The row's own focus ring is unaffected: `overflow` clips a box's descendants,
never the box's own `box-shadow`.

`.tree--wrap` opts back into wrapping, for a docs navigation tree with prose
labels rather than file names. Pair it with a `font-family` override on
`.tree`; prose does not want the mono face either.

Deep nesting is bounded by the indent, not by the rows: each level costs
`1.2em` (about 15px at the default size), so even eight levels fit a narrow
sidebar with the names clipped rather than the tree pushed sideways.

## Relationship to core `.menu`

Core already ships a `<details>`-based component — `.menu` / `.menu__popup`,
the single-trigger dropdown. Same native foundation, opposite shape:

| | core `.menu` | plugin `.tree` |
|---|---|---|
| Shape | **One** trigger with a floating popup | A **nested, in-flow** hierarchy, arbitrarily deep |
| Position | `position: absolute`, `z-index: 40`, overlays the page | Fully in flow; no stacking context, nothing overlays anything |
| Nesting | Not nested — one level | Nesting **is** the component |
| Trigger look | A bordered `--surface-translucent` button | A flat row that fills its level's width |
| State it reads | `[open]` (native) | `[open]` (native) **plus** `aria-current` (yours) |

**The plugin does not depend on core `.menu` in any way** — no shared
selectors, no assumed markup, no cascade coupling. Core's rules are scoped to
`.menu`, this plugin's to `.tree__branch` / `.tree__item`, so the two never
see each other: you can put a `.menu` dropdown *inside* a tree row (a
per-folder "⋮" menu) and neither restyles the other.

Reach for `.menu` when one button should reveal a short list of commands;
reach for `.tree` when the structure itself is the content.

## shadcn map

**No counterpart.** shadcn/ui's registry has no `Tree` component — the closest
things it ships are `Accordion` and `Collapsible` (both Radix disclosure
primitives, single-level, no hierarchy and no guides), and `Sidebar`, which is
navigation chrome rather than a tree. A file tree in that ecosystem is usually
hand-built or pulled from a third-party library (`react-arborist`,
`@headless-tree/*`), which is where you go when you need what this plugin
deliberately leaves out: virtualization for thousands of nodes, drag-and-drop
reordering, multi-select, inline rename, or the full ARIA `role="tree"`
keyboard model. All of those need shipped JS.

If a `Tree` has landed in the registry since this was written, treat the above
as stale and check `ui.shadcn.com/docs/components` — kostra never phones home,
so this file is only as fresh as your last re-vendor. Plugins carry no
`MAPPING.md` entry; this field is the whole story.

## Provenance

New win32 chrome rather than a distillation: the local-dev dashboard prototype
at `/var/www/default/` (`index.php`) has the `.toolbar` and `.statusbar` ends
of an explorer frame but no folder pane. Written directly on core kostra
tokens, on the same native-`<details>` foundation as core's `.menu` and the
`.menubar` plugin, in the same flat-chrome row grammar as `.menubar__item`,
and set in the same mono face as `.breadcrumb` — the address row this pane
belongs next to.
