# kostra

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

A minimalist, single-file CSS design system over native HTML elements.

One file ([`public/kostra.css`](./public/kostra.css)), zero JS dependencies,
drop-in for any project. *Kostra* is Czech for "skeleton".

**Live demo:** https://chemix.github.io/kostra-css/ — the showcase pages
double as the documentation:

- [`/html`](https://chemix.github.io/kostra-css/html) — every component in
  plain HTML
- [`/preact`](https://chemix.github.io/kostra-css/preact) — the exact same
  components and class names rendered from Preact, proving the system is
  framework-agnostic
- [`/plugins`](https://chemix.github.io/kostra-css/plugins) — beyond-core,
  pure-CSS building blocks (a curated catalog of win32-flavored app chrome,
  plus the `theme-toggle` add-on)
- [`/palettes`](https://chemix.github.io/kostra-css/palettes) — the bundled
  color identities, previewed in both schemes

## Quick start

Copy [`public/kostra.css`](./public/kostra.css) into your project (or
download it from the [demo site](https://chemix.github.io/kostra-css/kostra.css))
and link it:

```html
<link rel="stylesheet" href="kostra.css" />

<button class="btn btn--default">Connect</button>
<input class="input input--lg" placeholder="Token" />
<span class="status">
  <span class="dot dot--ok"></span> Connected
</span>
```

No npm install, no build step, no runtime. The class name is the entire API.

## Why kostra

- **CSS-first.** No component wrappers, no `cva`, no `clsx`. Examples live in
  the showcase pages.
- **Swappable by design.** Tokens directly implement the shadcn theme
  contract (`--background`, `--primary`, `--muted-foreground`, `--radius`, …)
  and class variants copy the shadcn vocabulary. Migrating to Tailwind +
  shadcn/ui is a stylesheet swap plus a mechanical class-to-component rename
  (`btn btn--outline btn--sm` → `<Button variant="outline" size="sm">`); the
  palette zone of `kostra.css` — one `:root` block — drops into a shadcn
  project as a ready-made theme. See [MAPPING.md](./MAPPING.md) for the full
  cheat-sheet.
- **Dependency-free.** Each project vendors its own snapshot of the CSS. No
  npm package, no semver treadmill.
- **Native HTML first.** Interactive primitives use the platform — the
  dropdown is `<details>/<summary>`, the dialog is `<dialog>` +
  `showModal()`. `kostra.css` ships zero JavaScript.
- **Light & dark** out of the box: every color token is one
  `light-dark(<light>, <dark>)` pair following `color-scheme`, so there is no
  dark block to keep in sync. A manual switch is the opt-in `theme-toggle`
  plugin.
- **Skinnable, once.** The color tokens sit in a marked **palette zone** inside
  the file; a palette (`default`, `monochrome`, or one written for you) is
  applied at vendor time by swapping that zone — one identity per project, no
  runtime theme switching, and the choice survives re-vendoring a newer kostra.
- **Tailwind-compatible.** All component rules live in `@layer kostra`, so a
  consumer's unlayered utilities override kostra without specificity wars.

## Use it as a Claude Code skill

The [`.claude/skills/kostra-css/`](./.claude/skills/kostra-css/) folder is a
portable [Claude Code](https://claude.com/claude-code) skill: `SKILL.md`
(the full class catalog and usage contract), the bundled `kostra.css`, and
ready-to-paste `examples/`. Copy the folder into another project's
`.claude/skills/` and Claude there knows how to build UIs with kostra
immediately.

## What's in the repo

```text
├── README.md
├── CONTRIBUTING.md       # how to contribute — core, plugins and palettes
├── MAPPING.md            # migration cheat-sheet: kostra → Tailwind + shadcn/ui
├── LICENSE               # MIT
├── package.json          # single runtime dep: preact (showcase only)
├── docs/
│   ├── plugin-system.md  # plugin system design + rationale
│   └── palette-system.md # palette system design + rationale
├── public/
│   └── kostra.css        # the distributable (build artifact, kept in sync)
├── scripts/
│   ├── build.ts          # static showcase build into dist/
│   ├── plugins.ts        # build plugins → skill + generate catalog.md
│   └── palettes.ts       # render palettes → skill + splice into styles.css
├── src/
│   ├── server.ts         # dev server (Bun.serve)
│   └── client/
│       ├── index.html    # /       — intro / docs
│       ├── styles.css    # THE design system source — edit here
│       ├── showcase.css  # page chrome for the showcases (not part of kostra)
│       ├── plugins/      # plugin sources: <id>/{plugin.css,README.md,example.html}
│       ├── palettes/     # palette sources: <id>/{palette.css,README.md}
│       └── pages/
│           ├── html/     # /html     — plain-HTML showcase
│           ├── preact/   # /preact   — Preact showcase
│           ├── plugins/  # /plugins  — plugins showcase (HTML-only)
│           └── palettes/ # /palettes — palette gallery (HTML-only)
├── .claude/skills/kostra-css/   # portable Claude Code skill
│                                #   (+ built plugins/ and palettes/)
└── tests/                # skeleton invariants (CSS copies in sync, …) plus
                          #   a rendered cascade probe in a real browser
```

`src/client/styles.css` is the source of truth for core. `bun run build:css`
copies it to `public/kostra.css` and to the skill's bundled copy; a test
enforces the three stay byte-identical. Plugin sources live in
`src/client/plugins/`; `bun run build:plugins` fans them out to the skill and
regenerates the catalog. Palette sources live in `src/client/palettes/`;
`bun run build:palettes` renders them into the skill and splices the `default`
palette back into the marked zone of `styles.css` — so that one region of the
source file is generated, and the palette folder is where you edit colors.

## Development

Requires [Bun](https://bun.sh).

```bash
bun install
bun run dev        # http://127.0.0.1:3032 — /, /html, /preact, /plugins, /palettes
bun test           # skeleton invariants (+ the cascade probe where a browser exists)
bun run build      # static build into dist/ (what GitHub Pages serves)
```

The showcase deploys automatically to GitHub Pages on every push to `main`
([workflow](./.github/workflows/pages.yml)).

## Contributing

New building blocks are welcome — most belong as **plugins** (beyond-core,
pure-CSS app chrome), the default growth path; a new look belongs as a
**palette**. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the bucket guide
(core vs plugin vs palette vs out-of-scope), the plugin and palette scaffolds,
and the acceptance gates.

## License

[MIT](./LICENSE)
