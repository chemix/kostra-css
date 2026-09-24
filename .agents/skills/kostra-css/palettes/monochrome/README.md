---
id: monochrome
summary: Ink on paper — greyscale chrome, one restrained blue for focus rings, hue only where it carries meaning.
version: 1
tags: [monochrome, neutral, high-contrast, greyscale]
---

# monochrome

Ink on paper. Every surface, every border, every piece of type is a neutral
grey; the drop shadows lose the faint blue cast the default palette carries.
What survives in color is only what would lose information without it: the
**focus ring** (one restrained blue) and the **three state signals**. The win32
character is intact — the page sits a shade darker than the cards, hairlines
still do the structural work, `--border-soft` is still a whisper.

Good for documentation, dashboards and internal tools where the app's own
content supplies the color and the chrome should get out of the way; good for
print-like layouts; good as a starting point for a brand palette, since the
only decisions left to make are the accents.

## Why the state colors keep their hue

The design brief for this palette says "pure greyscale, one blue focus ring".
It is followed everywhere except `--success` / `--warning` / `--destructive`,
and the exception is deliberate:

- kostra paints `.btn--destructive` with `background: var(--destructive)` and
  `.btn--default` with `background: var(--primary)`. In a greyscale palette
  `--primary` is ink — so a greyscale `--destructive` is either the same ink
  (Delete looks exactly like Save) or a lighter grey (Delete looks *less*
  urgent than Save, and like a disabled control). Both **repurpose a contract
  token**, which `docs/palette-system.md` §5.3 forbids more strongly than the
  brief asks for greyscale.
- The same section's item 4 requires the trio to be told apart **by lightness,
  not hue alone** — which presumes hue is there in the first place, and exists
  so the `.dot--ok` / `.dot--connecting` / `.dot--error` indicators still read
  for a color-blind viewer.

So the hues are washed most of the way back to ink (a `#6f1d16` oxblood, a
`#2f6042` moss, a `#8a6209` ochre in light mode) **and** given a real lightness
ladder, which the default palette does not have: L\* 24.7 / 36.7 / 44.5 in
light mode and 61.7 / 68.5 / 79.4 in dark, i.e. every pair at least 6.9 L\*
apart. Desaturate the file to greyscale and the three dots are still three
different greys, in a stable order (danger darkest in light mode, danger
darkest again in dark mode).

`--ring-destructive` follows `--destructive` rather than the blue, so the danger
focus halo stays distinguishable from the neutral one — the same relationship
the default palette has.

## The blue

`--ring` is the single non-neutral surface color: `#b4cdf0` in light mode,
`#24406b` in dark. It is the 3px halo drawn by `:focus-visible` (the ring's
*border* turns `--primary`, i.e. ink, so focus is never signalled by hue alone
— the halo is reinforcement, not the whole message). It is pitched deliberately
higher than the default palette's ring: 1.58:1 against `--card` versus 1.13:1,
because in an otherwise grey interface the halo is the only thing pointing at
the focused control.

Note that `--accent` (the subtle hover surface) is grey here, where the default
palette tints it blue, and `--accent-foreground` keeps aliasing `--primary` —
so hovering a menu item tints, it does not colorize.

## Contrast

Computed (WCAG 2.x relative luminance) for both modes, against the targets in
`docs/palette-system.md` §5.4. Every target is met.

| Pair | Target | Light | Dark |
|---|---|---|---|
| `--foreground` on `--background` | ≥ 7 | 16.30 | 15.86 |
| `--foreground` on `--card` / `--popover` | ≥ 7 | 17.47 | 14.77 |
| `--foreground` on `--muted` | ≥ 7 | 15.04 | 13.76 |
| `--muted-foreground` on `--background` | ≥ 4.5 | 6.08 | 6.91 |
| `--muted-foreground` on `--card` | ≥ 4.5 | 6.52 | 6.43 |
| `--primary-foreground` on `--primary` | ≥ 4.5 | 16.48 | 16.60 |
| `--destructive-foreground` on `--destructive` | ≥ 4.5 | 11.27 | 6.49 |
| `--accent-foreground` on `--accent` | ≥ 4.5 | 12.84 | 12.76 |
| `--border` on `--background` | ≥ 1.5 | 1.62 | 1.66 |
| `--border` on `--card` | ≥ 1.5 | 1.74 | 1.54 |
| `--ring` on `--card` | visible | 1.58 | 1.74 |
| `--success` as text on `--background` | ≥ 4.5 | 6.65 | 8.09 |
| `--warning` as text on `--background` | ≥ 4.5 | 4.98 | 11.23 |
| `--destructive` as text on `--background` | ≥ 4.5 | 10.25 | 6.49 |

`--border-soft` is 1.25:1 in both modes — under the hairline target on purpose,
as in every kostra palette: it is the whisper divider, not a border.

State-color lightness ladder (the color-blind check):

| | `--destructive` | `--success` | `--warning` | min gap |
|---|---|---|---|---|
| light | L\* 24.7 | L\* 36.7 | L\* 44.5 | 7.8 |
| dark | L\* 61.7 | L\* 68.5 | L\* 79.4 | 6.9 |

## Notes for a consumer

- **The alpha tokens are real choices, not copies.** `--surface-translucent` is
  a white wash in both modes (0.34 light / 0.05 dark), `--ring-destructive`
  keeps the default's 0.20/0.25 alphas over this palette's oxblood, and
  `--overlay` dims through `--foreground` in light mode and `--background` in
  dark — so the modal backdrop actually darkens the page in both.
- **Shadows are neutral black** (`rgba(0, 0, 0, …)`), unlike the default
  palette's blue-tinted ink. The geometry is untouched: same `0 1px 2px` /
  `0 4px 14px` scale, so nothing moves when you swap palettes.
- `--select-chevron-color` tracks `--muted-foreground` (`#5c5c5c` / `#9a9a9a`).
  It is mode-dependent, so this palette needs a `toggle-patch.css` when the
  `theme-toggle` plugin is installed (`docs/palette-system.md` §8).
- Nothing outside the token set changed: radii, type and motion are core-owned
  and this palette does not touch them.
