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
  `:root`/dark block from `kostra.css` drops into a shadcn project as a
  ready-made theme. See [MAPPING.md](./MAPPING.md) for the full cheat-sheet.
- **Dependency-free.** Each project vendors its own snapshot of the CSS. No
  npm package, no semver treadmill.
- **Native HTML first.** Interactive primitives use the platform — the
  dropdown is `<details>/<summary>`, the dialog is `<dialog>` +
  `showModal()`. `kostra.css` ships zero JavaScript.
- **Light & dark** out of the box via `color-scheme` and
  `prefers-color-scheme`.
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
├── MAPPING.md            # migration cheat-sheet: kostra → Tailwind + shadcn/ui
├── LICENSE               # MIT
├── package.json          # single runtime dep: preact (showcase only)
├── public/
│   └── kostra.css        # the distributable (build artifact, kept in sync)
├── scripts/
│   └── build.ts          # static showcase build into dist/
├── src/
│   ├── server.ts         # dev server (Bun.serve)
│   └── client/
│       ├── index.html    # /       — intro / docs
│       ├── styles.css    # THE design system source — edit here
│       ├── showcase.css  # page chrome for the showcases (not part of kostra)
│       └── pages/
│           ├── html/     # /html   — plain-HTML showcase
│           └── preact/   # /preact — Preact showcase
├── .claude/skills/kostra-css/   # portable Claude Code skill
└── tests/                # skeleton invariants (CSS copies in sync, …)
```

`src/client/styles.css` is the source of truth. `bun run build:css` copies it
to `public/kostra.css` and to the skill's bundled copy; a test enforces the
three stay byte-identical.

## Development

Requires [Bun](https://bun.sh).

```bash
bun install
bun run dev        # http://127.0.0.1:3032 — /, /html, /preact
bun test           # skeleton invariants
bun run build      # static build into dist/ (what GitHub Pages serves)
```

The showcase deploys automatically to GitHub Pages on every push to `main`
([workflow](./.github/workflows/pages.yml)).

## License

[MIT](./LICENSE)
