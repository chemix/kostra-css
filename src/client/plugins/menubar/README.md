---
id: menubar
summary: Win32-style application menu bar — top-level menus with zero-JS details dropdowns.
version: 1
tags: [chrome, navigation, menu, win32]
demo: /plugins#menubar
---

# menubar

The **File · Edit · View · Help** strip at the top of an application window:
top-level menu labels in a row, each dropping a panel of commands with
right-aligned shortcut hints and hairline separators. The classic win32 menu
bar, pure CSS.

Opening and closing a menu is **native** — every menu is a
`<details>`/`<summary>` pair, so the browser does the work and the plugin
ships no JS. The label stays visibly latched while its panel is open, which is
what tells you *which* menu you are reading.

It is a kostra **plugin**, not core: situational app-chrome rather than a
near-universal primitive. It ships in the companion `kostra-plugins.css`
(`@layer kostra.plugins`), never in `kostra.css`.

## Usage

```html
<nav class="menubar" aria-label="Application menu">
  <details class="menubar__menu">
    <summary>File</summary>
    <div class="menubar__list">
      <button class="menubar__item" type="button">
        New <span class="menubar__shortcut">Ctrl+N</span>
      </button>
      <button class="menubar__item" type="button">
        Open… <span class="menubar__shortcut">Ctrl+O</span>
      </button>
      <hr class="menubar__separator" />
      <button class="menubar__item" type="button" disabled>
        Save <span class="menubar__shortcut">Ctrl+S</span>
      </button>
      <hr class="menubar__separator" />
      <button class="menubar__item" type="button">Exit</button>
    </div>
  </details>

  <details class="menubar__menu">
    <summary>Edit</summary>
    <div class="menubar__list">
      <button class="menubar__item" type="button">
        Undo <span class="menubar__shortcut">Ctrl+Z</span>
      </button>
      <button class="menubar__item" type="button">
        Redo <span class="menubar__shortcut">Ctrl+Y</span>
      </button>
    </div>
  </details>

  <details class="menubar__menu menubar__menu--end">
    <summary>Help</summary>
    <div class="menubar__list">
      <button class="menubar__item" type="button">Documentation</button>
      <button class="menubar__item" type="button">About</button>
    </div>
  </details>
</nav>
```

### Anatomy

| Class | Role |
|---|---|
| `.menubar` | The strip: a flex row on `--card` with a bottom hairline. Wraps onto a second row rather than scrolling (scrolling would clip an open panel). Non-selectable — it is chrome. |
| `.menubar__menu` | One top-level menu — a `<details>` element. Anchors its own panel. |
| `.menubar__menu > summary` | The label. Unclassed on purpose: `<details>`/`<summary>` come as a pair, so the element selector is the honest one. The native disclosure triangle is removed. |
| `.menubar__menu--end` | Drop this menu's panel from the **right** edge instead of the left — for a trailing menu that would otherwise run off the viewport. |
| `.menubar__list` | The dropdown panel: a `--popover` surface flush under the label, `z-index: 40`. Works as a `<div>` or a `<ul>` (list styling is reset). |
| `.menubar__item` | One entry. Full-width row, works on `<button>` and `<a>`; an inline `<svg>` is sized to 1rem and inherits `currentColor`. |
| `.menubar__shortcut` | Right-aligned accelerator hint inside an item (`Ctrl+S`). A class, so it works on `<span>`, `<kbd>` or `<small>`. |
| `.menubar__separator` | Hairline rule between groups of entries. Works on `<hr>`, on an empty `<li role="separator">`, or on a `<span>`. |

An entry that is not available yet takes native `disabled` (on a `<button>`)
or `aria-disabled="true"` (on an `<a>` acting as one) — it renders in
`--muted-foreground` and is inert.

> **Caveat on `<a class="menubar__item">`.** The plugin sets
> `color: inherit` on an item, but core's element-level `a { color:
> var(--primary) }` currently outranks it, so a link entry renders blue while
> its `<button>` siblings do not. This is not a specificity problem and no
> plugin can fix it: `@layer kostra.plugins` is a **nested sub-layer** of
> `@layer kostra`, and per the cascade spec rules written *directly* in a
> layer beat rules in that layer's sub-layers — so every core element rule
> wins over every plugin rule regardless of selector weight. (Core's own
> `.menu__popup` is immune: `<a class="btn">` is beaten by `.btn` on plain
> specificity *inside* the same layer.) Until the layer statement in
> `styles.css` makes the two siblings rather than parent/child, either use
> `<button>` for menu commands — which is what a menu entry usually is — or
> add one unlayered line to your own CSS, which beats both layers by
> definition:
>
> ```css
> a.menubar__item { color: inherit; }
> ```

## Wiring contract

The plugin ships **only CSS**. Here the split between "free" and "yours" is
unusually sharp, so read this before shipping it:

**What is native — you get it for free.**

- **Open / closed.** The browser toggles the `open` attribute on `<details>`
  when the summary is clicked or activated with <kbd>Enter</kbd> /
  <kbd>Space</kbd>. The CSS keys off `[open]` and latches the label. No
  script, no state, no framework.
- **Keyboard reachability.** A `<summary>` is focusable by default, and each
  `.menubar__item` is a real `<button>` / `<a>`, so <kbd>Tab</kbd> walks the
  bar and an open panel in DOM order with a visible focus ring on every state.
- **Disabled.** Native `:disabled` / `[aria-disabled="true"]`.

**What is *not* native — this is the consumer's wiring.** Native `<details>`
elements are independent of one another, so out of the box:

- opening **File** does **not** close **Edit** — two panels can be open at
  once;
- clicking **outside** the bar does **not** close the open menu;
- pressing <kbd>Esc</kbd> does not close it either;
- <kbd>←</kbd> / <kbd>→</kbd> do not walk between menus, and <kbd>↑</kbd> /
  <kbd>↓</kbd> do not walk between entries (the roving-focus model an ARIA
  `role="menubar"` promises).

That is the honest state of native disclosure widgets, and it is deliberate:
implementing that etiquette would mean shipping JS, which kostra does not do —
the same line core's `.menu` draws with its single `<details>` dropdown. The
CSS renders whatever `open` state your app produces.

Wiring it is about ten lines: on `toggle`, close the sibling `<details>`
elements; on a document `pointerdown` outside `.menubar`, close them all.
`example.html` shows *one* non-normative, vanilla-JS way to do exactly that
(marked as such, and mirrored in the `/plugins` demo). Do not treat it as the
required wiring — a framework binding or a server-driven `open` attribute is
equally valid.

### A note on ARIA roles

Do **not** reach for `role="menubar"` / `role="menu"` / `role="menuitem"`
unless you have shipped the keyboard model above. Those roles *promise*
arrow-key roving focus, <kbd>Home</kbd>/<kbd>End</kbd> and type-ahead, and
announcing them without implementing them is worse for a screen-reader user
than the plain native markup. A `<nav aria-label="Application menu">` (or a
plain `<div>`) around real buttons and links is honest, keyboard-operable and
correct out of the box. Add the roles the day you add the wiring.

## Relationship to core `.menu`

Core already ships a dropdown — `.menu` / `.menu__popup`, also built on
`<details>`/`<summary>`. They are complements, not rivals:

| | core `.menu` | plugin `.menubar` |
|---|---|---|
| Shape | **One** trigger button with a popup | A **row** of menus forming a strip of app chrome |
| Trigger look | A bordered, `--surface-translucent` button (page content) | A flat label that latches on open (chrome) |
| Anchoring | Panel is right-aligned, offset below the trigger | Panel is flush under its own label, left-aligned (`--end` flips it) |
| Entries | Core `.btn` restyled inside `.menu__popup` | `.menubar__item`, with shortcut hints and separators |

Reach for `.menu` for a single "⋮ Options" dropdown next to a table or a card;
reach for `.menubar` when you are drawing an application window's chrome
alongside `.titlebar`, `.toolbar` and `.status-bar`.

**The plugin does not depend on core `.menu` in any way** — no shared
selectors, no assumed markup, no cascade coupling. They can be used on the
same page (or nested, though there is rarely a reason) without either
restyling the other. Both use `z-index: 40` for their floating panel, so the
two surfaces agree about stacking.

## Layout notes

- The strip **wraps** rather than scrolls. `.toolbar` gets to scroll
  horizontally because nothing escapes its box; a menu bar's panel is
  absolutely positioned and any `overflow` on the strip would clip it.
- The panel uses `z-index: 40`, matching core `.menu__popup`. `.menubar`
  itself creates **no stacking context** (no `z-index`, no `transform`), so
  that 40 competes at the page level as intended. If your app has a higher
  layer (a sticky header, a modal shell), raise the bar's own container
  yourself — but beware that giving `.menubar` a `z-index` creates a stacking
  context and traps the panel inside it.
- The plugin takes no stance on page layout: it is a plain block element. Dock
  it yourself (e.g. inside a `position: sticky` header) — the same division of
  labor as `.toolbar`.
- Focus stays visible on **every** state, including on an open, latched label.
  On the `--accent` fill the pale `--ring` halo is invisible (the ring token
  *is* the accent tint in both schemes), so the `--primary` border is what
  carries focus there — and inside the panel, focus differs from hover by that
  same border rather than by a halo.
- Pair it with `.titlebar` above, `.toolbar` below and `.status-bar` at the
  bottom for a full win32 frame. The four plugins are independent; none
  requires the others.

## shadcn map

**`Menubar`** — one of the few pieces of win32 chrome that *does* have a
shadcn counterpart. It is a Radix primitive
([`ui.shadcn.com/docs/components/menubar`](https://ui.shadcn.com/docs/components/menubar)),
so it is the JS-backed alternative rather than a drop-in equivalent: it brings
the full ARIA menu model (roving arrow keys, one-open-at-a-time, outside
click, type-ahead, submenus, checkbox/radio items) that this plugin
deliberately leaves to the consumer.

Rough correspondence on the way out: `.menubar` → `Menubar`,
`.menubar__menu` → `MenubarMenu`, `<summary>` → `MenubarTrigger`,
`.menubar__list` → `MenubarContent`, `.menubar__item` → `MenubarItem`,
`.menubar__shortcut` → `MenubarShortcut`, `.menubar__separator` →
`MenubarSeparator` (the vocabulary here was chosen to line up). If you need
the keyboard model or submenus, that migration is the intended exit — this
plugin covers the look and the zero-JS 80%. Plugins carry no `MAPPING.md`
entry; this field is the whole story.

## Provenance

New win32 chrome rather than a distillation: the local-dev dashboard prototype
at `/var/www/default/` (`index.php`) has the `.toolbar` and `.statusbar` ends
of the frame but no menu bar. Written directly on core kostra tokens, in the
same `__item` / `__separator` vocabulary as its sibling plugins, and on the
same native-`<details>` foundation as core's `.menu`.
