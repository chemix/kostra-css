---
id: default
summary: kostra's original scheme — cool paper greys, a single navy accent, win32 hairlines.
version: 1
tags: [neutral, win32, blue, default]
---

# default

The look kostra has shipped since day one, and the palette every project gets
unless somebody asks for something else. Warm-neutral paper (`#f4f4f2`) with
cards floating a shade lighter, a restrained navy (`#2458a6`) as the one accent,
and hairline borders doing the structural work instead of shadows — the win32
lineage the component set comes from. Dark mode is a cool near-black
(`#0e1014`) with the navy lifted to a legible periwinkle.

`default` is **not a special case**: it is the first palette, rendered by the
same renderer, validated by the same rules and spliced by the same function as
every other one. It is simply the one the build splices back into
`src/client/styles.css`, and therefore into `public/kostra.css` and the skill's
bundled copy — those always carry `default @1` (`docs/palette-system.md` §7).

## This file is the source of truth for core's colors

Editing kostra's colors means editing `palette.css` **here**, then running
`bun run build:palettes`. The zone between the `/* kostra:palette-begin */` and
`/* kostra:palette-end */` markers in `styles.css` is generated content; a hand
edit inside the markers is a test failure whose fix is to re-run the build.

### What the renderer adds

`palette.css` is the *source* form: one `:root` rule, `light-dark()` pairs, no
markers. Rendering it into a zone adds exactly three things, and nothing else:

1. the two markers and the manifest line
   (`/* kostra palette: default @1 · origin: bundled */`) as the zone's first
   line inside the markers;
2. `--select-chevron` — the data URI derived from `--select-chevron-color`,
   inserted directly after it (a data URI cannot read a custom property, so the
   stroke hex is baked in; never hand-write one);
3. the minimal `@media (prefers-color-scheme: dark)` block carrying the dark
   half of that same URI — the one scheme override left in the file.

Everything before the opening `:root {` in this file is source-only prose and
is dropped on render.

## Contrast

Computed (WCAG 2.x relative luminance), not asserted. The targets are the
generated-palette checklist in `docs/palette-system.md` §5.4.

| Pair | Target | Light | Dark |
|---|---|---|---|
| `--foreground` on `--background` | ≥ 7 | 15.84 | 15.51 |
| `--foreground` on `--card` / `--popover` | ≥ 7 | 16.85 | 14.49 |
| `--foreground` on `--muted` | ≥ 7 | 15.28 | 13.32 |
| `--muted-foreground` on `--background` | ≥ 4.5 | 5.26 | 6.13 |
| `--muted-foreground` on `--card` | ≥ 4.5 | 5.59 | 5.73 |
| `--primary-foreground` on `--primary` | ≥ 4.5 | 6.95 | 7.52 |
| `--destructive-foreground` on `--destructive` | ≥ 4.5 | 6.57 | 5.46 |
| `--accent-foreground` on `--accent` | ≥ 4.5 | 5.96 | 5.55 |
| `--border` on `--background` | ≥ 1.5 | 1.53 | **1.41** |
| `--border` on `--card` | ≥ 1.5 | 1.62 | **1.32** |
| `--success` as text on `--background` | ≥ 4.5 | 4.55 | 10.93 |
| `--warning` as text on `--background` | ≥ 4.5 | 4.71 | 11.41 |
| `--destructive` as text on `--background` | ≥ 4.5 | 5.97 | 5.46 |

`--border-soft` (1.23 light / 1.29 dark) is deliberately below the hairline
target — it is the whisper divider, by design.

Two honest caveats, recorded rather than rounded away:

- **Dark hairlines sit just under the 1.5 target** (1.41 on `--background`,
  1.32 on `--card`). This is the shipped look, and this palette carries today's
  values exactly, so the shortfall is documented rather than silently retuned.
  Raising `#2a2f37` is a visual change to already-shipped UI and belongs in a
  `default @2` with its own argument.
- **The state trio is separated by hue, not lightness** (L\* 39.5 / 46.9 / 45.9
  light, 57.2 / 79.2 / 80.7 dark — success and warning are within ~1 L\* of each
  other in both modes). A viewer who sees no hue cannot tell the `.dot--ok` from
  the `.dot--connecting`. `monochrome` shows the constraint being met; it is
  listed here so a palette author does not read `default` as the reference
  implementation of checklist item 4.
