# MAPPING.md — migration cheat sheet kostra → Tailwind + shadcn/ui

Kostra is built to be outgrown: tokens directly implement the shadcn theme
contract and class variants copy the shadcn vocabulary. Migration is therefore
a stylesheet swap plus a mechanical rename of classes to components (it can
even be written as a codemod).

## 1. Tokens

Every color-carrying token is declared **once**, in the palette substitution
zone of `kostra.css` (between `/* kostra:palette-begin */` and
`/* kostra:palette-end */`), as a `light-dark(<light>, <dark>)` pair — both
schemes side by side, no separate dark block. This file is
**palette-independent**: swapping the zone for another palette re-colors the
project but never adds, renames or repurposes a token, because the names *are*
the shadcn contract. So the tables below hold whichever identity the project
carries.

### Tokens of the shadcn contract — identity

These tokens **are** the shadcn theme contract, name and semantics 1:1. No
mapping is needed — a shadcn project consumes them unchanged:

`--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`,
`--popover-foreground`, `--primary`, `--primary-foreground`, `--secondary`,
`--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`,
`--accent-foreground`, `--destructive`, `--destructive-foreground`,
`--border`, `--input`, `--ring`, `--radius`.

Note on semantics (identical to shadcn): `--muted` is a muted **background**
(muted text is `--muted-foreground`); `--secondary` is the background of
secondary actions — in kostra an alias of `var(--muted)`
(`--secondary-foreground` = `--foreground`), a shadcn project can tune both
independently; `--accent` is a subtle hover/subtle **background** (the primary
action color is `--primary`); `--input` is the **border color** of input
elements; `--ring` is the **color** of the focus ring (the ring itself is
composed in the component).

The derived radii `--radius-sm/-xs/-lg` are computed by kostra with `calc()`
from `--radius`, same as shadcn — a single number tunes the whole scale.

### Kostra extensions — outside the contract

The shadcn contract does not have these tokens; a migrating project brings
them along itself (common shadcn themes add them anyway):

| kostra token | note for a shadcn project |
|---|---|
| `--success`, `--warning` | add as custom tokens (common practice in shadcn themes) |
| `--border-soft`, `--border-strong` | border shades; alternatively replace with `--border` + opacity utilities |
| `--surface-translucent` | translucent surface for ghost/trigger states |
| `--ring-destructive` | ring of destructive actions; shadcn handles it in the component (`focus-visible:ring-destructive/20`) |
| `--overlay` | backdrop of a modal dialog's `::backdrop`; shadcn handles it in the component (`DialogOverlay`, `bg-black/50`) |
| `--select-chevron-color` | stroke color of the `.select` chevron; the palette declares this one |
| `--select-chevron` | SVG data-URI chevron for `.select`, **generated** from `--select-chevron-color` (never hand-written); shadcn handles it with an icon in the component (`ChevronDownIcon`) |
| `--radius-pill` | equivalent of `rounded-full` |
| `--font-sans`, `--font-mono` | map to `--font-sans`/`--font-mono` in `@theme` |
| `--shadow-sm/-md/-lg` | map to the Tailwind shadow scale, or keep |
| `--transition-base`, `--transition-with-shadow` | in Tailwind handled by `transition-*` utilities |

Hover shades have no tokens — components compose them via
`color-mix(in oklab, var(--primary) 88%, var(--foreground))`
(shadcn equivalent: `bg-primary/90`).

### Historical mapping — old kostra → today's tokens

For consumers migrating from the old kostra (before the rename, e.g.
warpwrap). The same rename that took place in kostra; beware the semantic
traps — `--muted` and `--accent` exist today with a new meaning, and
`--ring-*` changes its content (a finished box-shadow → color only):

| old name | new name | note |
|---|---|---|
| `--bg` | `--background` | |
| `--text` | `--foreground` | |
| `--panel` | `--card` | |
| `--panel-soft` | `--card` | merged into `--card` |
| `--panel-2` | `--muted` | muted background |
| `--muted` | `--muted-foreground` | ⚠️ the old `--muted` was text; today's `--muted` is a background |
| `--line` | `--border` | |
| `--line-soft` | `--border-soft` | extension |
| `--line-strong` | `--border-strong` | extension |
| `--accent` | `--primary` | ⚠️ the old `--accent` was the action color; today's `--accent` is a subtle bg |
| `--accent-soft` | `--accent` | |
| `--accent-strong` | removed | hover via `color-mix(in oklab, var(--primary) 88%, var(--foreground))` |
| `--on-accent` | `--primary-foreground` | |
| `--danger` | `--destructive` | |
| `--danger-strong` | removed | hover via `color-mix` with `--destructive` |
| `--on-danger` | `--destructive-foreground` | |
| `--ring-accent` | `--ring` | ⚠️ manual step, the sed does not do it — the old token was a finished box-shadow, the new one is just a color; the ring is composed in the component (`box-shadow: 0 0 0 3px var(--ring)`) |
| `--ring-danger` | `--ring-destructive` | ⚠️ manual step, same semantic change (box-shadow → color); extension |
| `--radius-md` | `--radius` | base of the scale (8px); `--radius-sm/-xs/-lg` are derived with `calc()` |

The rename is done by this sed (version fixed after a live run on warpwrap —
added `--on-danger`, `--radius-md` and `\b` on `--danger`). Order matters:
the longer/more specific pattern must come before the shorter one contained
in it (`--accent-*` before `--accent`, `--on-danger` and `--danger-strong`
before `--danger`; a possible future line for `--radius` would have to come
after `--radius-md`). Additionally, `--accent` and `--muted` get "recycled",
hence the placeholders:

```bash
f=src/client/styles.css
sed -i \
  -e 's/--accent-soft/--__ACCENT__/g' \
  -e 's/--accent-strong/--__PRIMARY_HOVER__/g' \
  -e 's/--on-accent/--primary-foreground/g' \
  -e 's/--accent\b/--primary/g' \
  -e 's/--__ACCENT__/--accent/g' \
  -e 's/--muted\b/--muted-foreground/g' \
  -e 's/--panel-2/--muted/g' \
  -e 's/--panel-soft/--card/g' \
  -e 's/--panel\b/--card/g' \
  -e 's/--line-soft/--border-soft/g' \
  -e 's/--line-strong/--border-strong/g' \
  -e 's/--line\b/--border/g' \
  -e 's/--bg\b/--background/g' \
  -e 's/--text\b/--foreground/g' \
  -e 's/--danger-strong/--__DESTR_HOVER__/g' \
  -e 's/--on-danger/--destructive-foreground/g' \
  -e 's/--danger\b/--destructive/g' \
  -e 's/--radius-md\b/--radius/g' \
  "$f"
```

⚠️ **Run the script on CSS files only.** Sed knows no context — in TSX/TS/HTML
it rewrites ordinary strings too. A real case from warpwrap: the CLI flag
`--dangerously-skip-permissions` in a TSX literal ended up as the nonexistent
`--destructiveously-skip-permissions` (today's `\b` on `--danger` blocks
exactly this, but e.g. a literal `--text` or `--bg` in a non-CSS string still
slips through). Review hits outside CSS manually via `git diff`. Post-check
for mangled names — a new name glued directly to another letter:

```bash
grep -rnE -- '--(background|foreground|card|muted|accent|primary|border|destructive|ring|radius)[a-z]' src/
```

Empty output = no rename bled into a longer word (an artifact like
`--destructiveously`).

Then manually:

- replace occurrences of `--__PRIMARY_HOVER__`/`--__DESTR_HOVER__` with the
  color-mix (see above) and merge duplicate `--card` definitions (they arise
  from `--panel` and `--panel-soft`);
- the script **deliberately does not rename** `--ring-accent` and
  `--ring-danger`, because it is not a plain rename — the semantics change.
  The old token was a finished box-shadow (`box-shadow: var(--ring-accent)`),
  the new `--ring` / `--ring-destructive` are just **colors**. Procedure: in
  the token definition keep only the ring color and rename (`--ring-accent`
  → `--ring`, `--ring-danger` → `--ring-destructive`); at every usage site
  compose the ring in the component:
  `box-shadow: 0 0 0 3px var(--ring)` (or `var(--ring-destructive)`).
  A blind sed would leave a color where a whole box-shadow is expected, and
  the focus ring would silently disappear.

## 2. Classes → shadcn components

| kostra class | shadcn | variants |
|---|---|---|
| `.btn` | `Button` | `btn--default` → `variant="default"` · `btn--secondary` → `variant="secondary"` · `btn--destructive` → `variant="destructive"` · `btn--outline` → `variant="outline"` · `btn--ghost` → `variant="ghost"` · `btn--link` → `variant="link"` · `btn--sm` → `size="sm"` · `btn--lg` → `size="lg"` · `btn--icon` → `size="icon"` |
| `.btn-group` | `ButtonGroup` | `btn-group--vertical` → `orientation="vertical"` · `btn-group__separator` → `ButtonGroupSeparator` |
| `.badge` | `Badge` | `badge--default` → `variant="default"` · `badge--secondary` → `variant="secondary"` · `badge--outline` → `variant="outline"` · `badge--destructive` → `variant="destructive"` · `badge--success` → no counterpart (kostra extension, bring your own variant) |
| `.input` | `Input` | `input--sm`/`input--lg` → custom size prop/class (shadcn Input has a single size) |
| `.select` | `Select` | native `<select>` → `SelectTrigger`/`SelectContent`/`SelectItem`; `select--sm`/`select--lg` → kostra extension (shadcn Select has a single size) |
| `.textarea` | `Textarea` | |
| `.card` | `Card` | `card__header` → `CardHeader` · `card__title` → `CardTitle` · `card__description` → `CardDescription` · `card__action` → `CardAction` · `card__footer` → `CardFooter`; `CardContent` has no kostra class — its role is played by a direct child of the card (vertical rhythm), when migrating wrap content children in `CardContent` |
| `.table` | `Table` | native sub-elements → components: `<thead>` → `TableHeader` · `<tbody>` → `TableBody` · `<tr>` → `TableRow` · `<th>` → `TableHead` · `<td>` → `TableCell` · `<caption>` → `TableCaption` |
| `.table--grid` | — | no counterpart, kostra extension (shadcn DataTable is a TanStack component, not a style); keep, or replace with your own DataTable |
| `.menu` + `.menu__popup` | `DropdownMenu` | `<summary>` → `DropdownMenuTrigger`, `.menu__popup` → `DropdownMenuContent`, items → `DropdownMenuItem` |
| `.dialog` | `Dialog` | `<dialog class="dialog">` → `DialogContent`, the opening button → `DialogTrigger`, title/text → `DialogTitle`/`DialogDescription`, `.dialog__footer` → `DialogFooter`; `::backdrop` → `DialogOverlay` |
| `.kbd` | `Kbd` | |
| `.dot`, `.status` | — | no counterpart, kostra extension; keep or replace ad hoc |

Rename example:

```html
<!-- kostra -->
<button class="btn btn--outline btn--sm">Refresh</button>
```

```tsx
// shadcn
<Button variant="outline" size="sm">Refresh</Button>
```

Rule for mixed projects: where shadcn already runs, new UI is built in shadcn
and kostra classes are swapped out opportunistically (whenever the code is
touched anyway).

### Plugins have no rows here

Kostra **plugins** (source in `src/client/plugins/`, delivered as the companion
`kostra-plugins.css`) are deliberately **not** listed in this file. Each
plugin's shadcn-map lives in its own `README.md`, next to the component it
describes — and most of the win32 app chrome that plugins cover (status bar,
toolbar, titlebar) has no shadcn counterpart at all, so on migration it is
either kept as-is or replaced ad hoc.

**Palettes** add no rows either, for the opposite reason: a palette only
re-colors the tokens listed above, never renames one (§1).

## 3. The kostra palette zone as a shadcn theme

The **palette zone** of `kostra.css` — everything between
`/* kostra:palette-begin */` and `/* kostra:palette-end */`, i.e. one `:root`
block of `light-dark()` pairs plus the small generated chevron override — **is**
a finished shadcn theme. Whatever palette the project carries (the manifest on
the zone's first line names it), that identity survives the migration
unchanged, in one copy-paste. In the target Tailwind v4 + shadcn project:

```css
/* globals.css of the target shadcn project */
@import "tailwindcss";

/* the palette zone from kostra.css goes here unchanged */

/* …plus this one line, or shadcn's `.dark` class does nothing: */
.dark { color-scheme: dark; }

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  /* … the standard shadcn @theme inline mapping of the remaining tokens … */
}
```

**The one caveat:** a `light-dark()` block themes correctly but follows the
**OS**. shadcn drives dark mode with a `.dark` **class**, which changes nothing
by itself here — hence the `.dark { color-scheme: dark }` line above, which
makes every pair re-resolve under the class. (It is the same trick kostra's own
`theme-toggle` plugin uses with `[data-theme]`.) Token *names* — the actual
frozen contract — are untouched either way.

During the transition, `kostra.css` and Tailwind can run side by side: kostra's
component rules live in `@layer kostra`, so the consumer's unlayered Tailwind
utilities deterministically override them. The palette zone is **unlayered** —
both sides see it, and a token override in your own stylesheet still wins on
source order.
