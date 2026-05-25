# kostra

Minimalistický CSS design system nad nativními HTML prvky.

Jeden soubor (`src/client/styles.css`), žádné JS závislosti, drop-in do
libovolného projektu.

## Co je tady

```text
/var/www/kostra/
├── README.md
├── package.json          # jediná dep: preact
├── tsconfig.json         # Bun JSX přes preact
├── .env.example
├── public/
├── src/
│   ├── server.ts         # Bun.serve, 3 routy + /healthz
│   └── client/
│       ├── index.html    # /  — intro / dokumentace
│       ├── styles.css    # design system (jediný distribuovaný soubor)
│       ├── showcase.css  # chrome pro /html a /preact stránky
│       └── pages/
│           ├── html/index.html    # /html showcase v plain HTML
│           └── preact/
│               ├── index.html     # /preact entry
│               └── main.tsx       # /preact showcase v Preactu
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

Pro smoke test:

```bash
curl -sS http://127.0.0.1:3032/healthz
bun test
```

## Použití v novém projektu

```html
<link rel="stylesheet" href="styles.css" />

<button class="btn btn--default">Connect</button>
<input class="input input--lg" placeholder="Token" />
<span class="status">
  <span class="dot dot--ok"></span> Connected
</span>
```

Žádný build krok, žádný npm install. Stačí <code>styles.css</code>.

## Filozofie

- **CSS-first.** Třída je celé API. Žádné komponentní wrappery.
- **Vyměnitelné.** Tokeny pojmenované podle shadcn/Tailwind konvence —
  migrace na velkou knihovnu je záměna stylesheet.
- **Bez závislostí.** Každý projekt má vlastní zkopírovaný snapshot
  `styles.css`. Žádný npm balík, žádný semver.
- **Showcase je dokumentace.** `/html` a `/preact` stránky jsou zdroj
  pravdy o tom, jak má co vypadat.
