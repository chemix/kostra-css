---
id: groupbox
summary: Win32-style group box — a hairline frame whose caption sits on the border line, on native fieldset/legend.
version: 1
tags: [chrome, form, grouping, win32]
demo: /plugins#groupbox
---

# groupbox

The classic **group box** from a win32 dialog: a thin frame around a set of
related controls, with the group's caption interrupting the top border line.
It is what turns a flat column of checkboxes into "Startup", "Proxy" and
"Privacy".

The skeleton is native **`<fieldset>` + `<legend>`**, and that is the whole
point. The browser draws the notch in the border for the legend, exposes the
group to assistive tech, and — the win32 feature nothing else gives you —
propagates `disabled` from the fieldset to every control inside. The plugin
only supplies tokens and a reset.

It is a kostra **plugin**, not core: situational chrome rather than a
near-universal primitive. It ships in the companion `kostra-plugins.css`
(`@layer kostra-plugins`), never in `kostra.css`.

## Usage

```html
<fieldset class="groupbox">
  <legend>Startup</legend>

  <label><input type="checkbox" checked /> Open the last project</label>
  <label><input type="checkbox" /> Check for updates</label>
  <label><input type="checkbox" /> Restore open editors</label>
</fieldset>
```

A whole group switched off — one attribute, no per-control bookkeeping:

```html
<fieldset class="groupbox" disabled>
  <legend>Proxy</legend>

  <label for="host">Host</label>
  <input class="input" id="host" type="text" value="127.0.0.1" />
  <button class="btn btn--outline" type="button">Test connection</button>
</fieldset>
```

### Anatomy

| Class | Role |
|---|---|
| `.groupbox` | The frame, on a `<fieldset>`: hairline `--border`, `--radius-sm`, **transparent** fill, snug padding. UA defaults (the 3D groove border, `margin-inline: 2px`, `min-inline-size: min-content`) are reset. |
| `.groupbox > legend` | The caption, sitting on the border line. **Unclassed on purpose** — `<legend>` is the only element HTML allows here, and the notch is drawn by the browser for it alone. |
| `.groupbox__legend` | Optional alias for the same rule, for codebases that require an explicit class hook. It adds nothing. |
| `.groupbox > :not(legend) + *` | `margin-top: 0.6rem` between direct children — the same rhythm (and the same number) as core's `.card > * + *`. The child right after the caption is skipped, or it would double the frame's top padding. |
| `.groupbox > label` | A direct-child `<label>` becomes its own `fit-content` row, so a stack of checkbox / radio labels pastes in and works. See the note below. |
| `.groupbox:disabled` | Softer frame, plus inherited text (caption and labels) dropped to `--muted-foreground`, to match the controls the browser has already greyed. |

No modifiers. Stacking, widths and page layout stay yours — the groupbox is a
plain block element with no margin of its own.

**Only two things reach a child**, and both are layout, never appearance: the
`margin-top` rhythm, and `display: block; width: fit-content` on a direct-child
`<label>`. The label rule is what makes a plain snippet work at all — a stack
of checkbox labels is the archetypal group-box content, and an inline `<label>`
would run the rows together *and* silently ignore a `margin-top`. `fit-content`
keeps the hit area on the words instead of stretching it out to the frame. Core
ships no `label` rule, so nothing is overridden; a label you lay out yourself
(a grid or flex label+input pair) only has to say so.

## Why `<fieldset>` only

A `<section>` host was considered and rejected. The caption-on-the-border is
**native legend rendering**, not something CSS reproduces honestly:

- Faking the notch means painting the caption's own background over the border
  — which requires knowing the color *behind* the box. A groupbox is
  transparent precisely so it can sit on `--background`, on `--card`, or
  inside another groupbox; there is no single color to paint.
- The alternative fake (splitting the top border into two pseudo-element
  segments either side of a flex caption) is a second, parallel layout
  mechanism for the same picture — a lot of CSS for a component whose entire
  reason to exist is that the browser already does this.
- And the grouping semantics and `disabled` propagation below are *only*
  available on `<fieldset>`. A `<section class="groupbox">` would look like a
  group box while giving up everything that makes it one.

So the rule is: **grouping controls → `.groupbox`. A captioned box of anything
else → core `.card`.** The frame will technically render on a `<div>`, but you
gain nothing there that `.card` does not already give you.

## Wiring contract

**There is none — the component is static.** No dynamic classes to toggle, no
`JS:api`, no `<script>` in `example.html`.

The one state the CSS reads is the native **`disabled` attribute** on the
`<fieldset>`, and that is rendered markup rather than a class this plugin
invented — the same category as `aria-current` in `breadcrumb` or `open` in
`menubar`. Setting or removing it (server-rendered, or `el.disabled = true`)
is ordinary form handling, not plugin wiring.

### What `disabled` gets you for free

`<fieldset disabled>` makes every control inside **actually disabled** —
non-focusable, not submitted, and matching `:disabled` in CSS. So:

- core's `.input:disabled`, `.select:disabled`, `.textarea:disabled` and
  `.btn:disabled` fire on their own;
- native checkboxes and radios grey themselves via `color-scheme`;
- the plugin softens the frame to `--border-soft` and drops the group's
  **inherited** text color to `--muted-foreground` — the caption, and the label
  beside each greyed checkbox. Every core control paints its own color, so none
  of them is touched; without this the group would sit there with crisp black
  labels next to dimmed inputs.

The frame deliberately carries **no `opacity`** of its own: core already dims
each control to 50%, and a second layer would compound into unreadable text.

One native exception worth knowing: controls inside the **first `<legend>`** of
a disabled fieldset are *not* disabled. That is specified behavior (it is how a
"enable this section" checkbox in the caption is meant to work), not a bug —
just do not park a control you want disabled in the caption.

## Accessibility notes

- **The grouping is the feature.** A `<fieldset>` with a `<legend>` makes a
  screen reader announce the caption with each control inside it ("Startup,
  Open the last project, checkbox, checked"). That context is exactly what a
  bare bordered `<div>` throws away — it is the reason to use this plugin
  rather than draw a box.
- **This is the right home for a radio group.** A set of radios is a single
  question with several answers; the fieldset is the question, the legend is
  its text. Give every radio in the group the same `name`.
- **`<legend>` must be the first child** of the `<fieldset>`. Anywhere else it
  is neither announced as the group label nor drawn on the border.
- **Keep the caption a caption.** It is styled at `0.8rem`/`600`, not as a
  heading; if the group needs a real document heading, that is a `<h3>` outside
  the box (or a `.card` around it).
- **Nothing here is uppercased.** `text-transform` appears nowhere in kostra,
  and a transformed caption also reads back as the untransformed DOM text to
  assistive tech — a mismatch this plugin avoids by not doing it.
- The caption stays **selectable** and takes ordinary `--foreground` text: it
  is content, not chrome furniture like `.titlebar__title`.

## Relationship to core `.card`

Core already ships a bordered box. They are complements, not rivals — the
distinction is *raised object* vs *line drawn across one*:

| | core `.card` | plugin `.groupbox` |
|---|---|---|
| Role | A standalone surface — an object on the page | A **division** of a surface you are already on |
| Fill | `--card`, lifts off `--background` | **Transparent**, so it works on `--background`, on `--card`, and nested in itself |
| Radius | `--radius` (8px) | `--radius-sm` (6px) — a frame, not a panel |
| Caption | `.card__title`, inside the box | `<legend>`, on the border line |
| Semantics | none (a `<div>`) | native `<fieldset>` grouping + `disabled` propagation |
| Anatomy | `__header` / `__title` / `__description` / `__action` / `__footer` | just the frame and its caption |

The transparent fill is what keeps the two from colliding. A settings dialog
is one `.card` containing several `.groupbox`es; if the groupbox painted
`--card` too, that nesting would be an invisible card-on-card, and stacked
groupboxes would read as a pile of cards — stealing `.card`'s job while doing
it worse.

**The plugin does not depend on core `.card` in any way** — no shared
selectors, no assumed markup, no cascade coupling. Core ships **no**
`fieldset` or `legend` rule at all (the element selectors here overwrite
nothing), and the plugin ships no rule that reaches into a control: a `.input`,
`.select`, `.btn` or native checkbox inside a groupbox renders exactly as it
does anywhere else. The only thing applied to children is the `margin-top`
rhythm above.

## Layout notes

- **Nesting works.** A groupbox inside a groupbox needs nothing: the fill is
  transparent, so the inner frame simply reads as a subdivision. Win32 dialogs
  do this one level deep; more than that and you want a different layout.
- **Stacking is yours.** The box carries no outer margin. Put consecutive
  groupboxes in a `display: grid; gap: 1rem` column, which is also what keeps
  the paste snippet free of layout opinions.
- **`min-inline-size: 0` is load-bearing.** The UA sheet gives every
  `<fieldset>` `min-inline-size: min-content`, so an unreset one refuses to
  shrink below its widest child and blows out of a grid or flex column as soon
  as it holds a full-width `.input` or a table. The plugin zeroes it, and the
  box then behaves like any other block.
- The children rhythm stays **block layout** on purpose. `display: flex` +
  `gap` on the fieldset would work too (the rendered legend is excluded from
  the fieldset's anonymous content box), but flex gaps do not collapse with the
  default margins of a `<p>` or `<h3>`, so mixed content would space unevenly.
- Do not set `display`, `float` or `position` on the `<legend>`. Any of those
  demotes it out of "rendered legend" status: it stops interrupting the border
  and drops inside the box. The plugin sets none of them, and padding is what
  widens the notch past the text.
- Uses core tokens only and depends on no other plugin; append order is
  irrelevant.

## shadcn map

Two candidates, and the obvious one is the wrong one.

**Not `Card`.** It matches on "bordered box" and on nothing else — different
role (object vs division), different fill, caption inside rather than on the
border, and no form semantics whatsoever. Mapping a groupbox onto a `Card`
loses the grouping and the `disabled` propagation silently.

**`FieldSet` / `FieldLegend`, from shadcn's `Field` family** — the honest
counterpart, and a close one, since it is built on the same native elements:

| this plugin | shadcn |
|---|---|
| `.groupbox` (the `<fieldset>`) | `FieldSet` |
| `.groupbox > legend` | `FieldLegend` |
| `.groupbox > :not(legend) + *` (the rhythm) | `FieldGroup` (an explicit wrapper) |
| `disabled` on the fieldset | `disabled` on the fieldset — same native mechanism |

The differences are shape, not substance: shadcn wraps the controls in an
explicit `FieldGroup` element where this plugin uses a sibling-margin rule, and
its surrounding `Field` / `FieldLabel` / `FieldDescription` pieces are
per-control furniture that kostra leaves to a plain `<label>` and core's
`.input`. The `Field` family is a recent addition to shadcn — check
[`ui.shadcn.com/docs/components`](https://ui.shadcn.com/docs/components) for
the current API before porting. Plugins carry no `MAPPING.md` entry; this field
is the whole story.

## Provenance

New win32 chrome rather than a distillation: the local-dev dashboard prototype
at `/var/www/default/` (`index.php`) has the `.toolbar` and `.statusbar` ends
of the frame but no grouped settings pane. Written directly on core kostra
tokens; the caption borrows the size/weight of core's `.card__title` scale and
the children rhythm is core's `.card` number, so a groupbox dropped into a card
keeps the same vertical beat.
