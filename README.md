# kostra

Minimalistický CSS design system nad nativními HTML prvky.

Jeden soubor (`public/kostra.css`), žádné JS závislosti, drop-in do
libovolného projektu. Zdrojový soubor žije v `src/client/styles.css`;
`bun run build:css` z něj vyrobí distribuovaný `public/kostra.css` a
zároveň aktualizuje kopii uvnitř Claude Code skillu
(`.claude/skills/kostra-css/kostra.css`).

## Co je tady

```text
/var/www/kostra/
├── README.md
├── MAPPING.md            # migrační tahák kostra → shadcn/ui
├── package.json          # jediná dep: preact
├── tsconfig.json         # Bun JSX přes preact
├── .env.example
├── public/
│   └── kostra.css        # finální distribuovaný CSS (build artefakt)
├── scripts/
│   └── build.ts          # statický produkční build do dist/
├── src/
│   ├── server.ts         # dev server (Bun.serve, 3 routy + /healthz)
│   └── client/
│       ├── index.html    # /  — intro / dokumentace
│       ├── styles.css    # zdrojový design system (edituj zde)
│       ├── showcase.css  # chrome pro /html a /preact stránky
│       └── pages/
│           ├── html/index.html    # /html showcase v plain HTML
│           └── preact/
│               ├── index.html     # /preact entry
│               └── main.tsx       # /preact showcase v Preactu
├── .claude/
│   └── skills/
│       └── kostra-css/   # přenositelný Claude Code skill
│           ├── SKILL.md
│           ├── kostra.css        # bundlovaná kopie (drží build:css)
│           └── examples/         # ready-to-paste HTML snippets
└── tests/
```

## Vývoj

```bash
cd /var/www/kostra
bun install
bun run dev
```

Server běží na `http://127.0.0.1:3032`. Otevři `/`, `/html`, `/preact`
podle toho, co chceš ladit.

Pozor: dev server ukazuje změny hned, ale na produkci se projeví až po
`bun run build` (viz [Produkce](#produkce)).

Pro smoke test:

```bash
curl -sS http://127.0.0.1:3032/healthz
bun test
```

## Produkce

https://kostra.lithium.klab.cz servíruje nginx staticky z `dist/`
(gitignored) — žádná běžící služba. Po změně obsahu nebo CSS spusť:

```bash
bun run build   # build:css + Bun.build do dist/ (/, /html, /preact, /kostra.css)
```

Bun server (`bun run dev`) slouží jen pro lokální vývoj s hot-reloadem.

## Použití v novém projektu

```html
<link rel="stylesheet" href="kostra.css" />

<button class="btn btn--default">Connect</button>
<input class="input input--lg" placeholder="Token" />
<span class="status">
  <span class="dot dot--ok"></span> Connected
</span>
```

Stačí zkopírovat `public/kostra.css` do projektu. Žádný npm install,
žádný runtime krok.

### Jako Claude Code skill

Složku `.claude/skills/kostra-css/` lze zkopírovat do libovolného
projektu (nebo distribuovat jako plugin). Skill obsahuje `SKILL.md`,
bundlovanou `kostra.css` a hotové `examples/` snippety, takže Claude
ve cílovém projektu ví, jak kostru použít, hned po instalaci.

## Filozofie

- **CSS-first.** Třída je celé API. Žádné komponentní wrappery.
- **Vyměnitelné.** Tokeny přímo implementují shadcn theme kontrakt
  (`--background`, `--primary`, `--muted-foreground`, `--radius`, …) a
  varianty tříd kopírují shadcn slovník. Migrace na Tailwind + shadcn/ui
  je pak záměna stylesheetu + mechanický rename tříd na komponenty
  (`btn btn--outline btn--sm` → `<Button variant="outline" size="sm">`);
  `:root`/dark blok z `kostra.css` lze vložit do shadcn projektu jako
  hotové théma. Detailní tahák: [MAPPING.md](./MAPPING.md).
- **Bez závislostí.** Každý projekt má vlastní zkopírovaný snapshot
  `styles.css`. Žádný npm balík, žádný semver.
- **Showcase je dokumentace.** `/html` a `/preact` stránky jsou zdroj
  pravdy o tom, jak má co vypadat.
