# TODO: Plugin systém pro kostru

*Stav k 2026-07-22. Rozpracováno z návrhu
[`docs/plugin-system.md`](./docs/plugin-system.md) do konkrétních,
samostatně commitovatelných úkolů. Každý úkol odkazuje zpět na příslušnou
sekci návrhu pro širší kontext.*

**Cíl celku:** beyond-core, čistě CSS stavební bloky (footer/status bar,
toolbar, titlebar…) **jednou vytvořené, kurátorované a dohledatelné**, aby je
skill `kostra-css` znovu použil místo znovuvymýšlení. Core zůstává malý a
zamrzlý; pluginy jsou defaultní růstová cesta. Kostra dál neposílá žádný JS
a nikdy „nevolá domů".

## Obsah

1. [x] [Vrstva `@layer kostra.plugins` a pořadí vrstev](#task-1)
2. [x] [Zdrojové rozvržení pluginů `src/client/plugins/<id>/`](#task-2)
3. [x] [První plugin: footer status bar (`.status-bar`)](#task-3)
4. [x] [Build pipeline: emit do skillu + generovaný `catalog.md`](#task-4)
5. [x] [Two-tier katalog a runtime procedura ve `SKILL.md`](#task-5)
6. [x] [Skeleton test pro pluginy](#task-6)
7. [x] [Showcase stránka `/plugins` (HTML-only)](#task-7)
8. [x] [Stránka „How to contribute"](#task-8)
9. [x] [Graduace pravidel do `AGENTS.md` a `MAPPING.md`](#task-9)
10. [x] [Růst katalogu: další pluginy (toolbar, titlebar, …)](#task-10)

**Přehled:** 10 z 10 hotovo — plugin systém je kompletní: 8 pluginů live
end-to-end (zdroj → build → skill → test), `/plugins` showcase, přispěvatelský
návod i trvalá pravidla v referenční dokumentaci. Navíc opraven kaskádový bug
architektury vrstev (sibling `kostra-plugins` místo vnořené `kostra.plugins`,
load-order nezávislost).

---

## Společné zásady (platí pro všechny úkoly)

Přebráno z [`docs/plugin-system.md`](./docs/plugin-system.md), sekce
[§1 Motivation](./docs/plugin-system.md#1-motivation),
[§6 Boundaries](./docs/plugin-system.md#6-boundaries--core-vs-plugin-vs-out-of-scope)
a [§9 Implementation notes](./docs/plugin-system.md#9-implementation-notes--assumptions).

- **Plugin = data pro jeden skill**, ne samostatně instalovatelný subskill.
  Zdroj pravdy je `src/client/plugins/<id>/`; do skillu se buildí jen nutná
  podmnožina.
- **Čistě CSS, žádný JS.** Dynamika je věc konzumenta — plugin dokumentuje
  *wiring contract* (na jaké třídy/atributy CSS reaguje), `example.html` smí
  ukázat *jednu* **nenormativní** vanilla-JS cestu.
- **Jen core tokeny.** Plugin nesmí záviset na jiném pluginu (append-order je
  pak jedno, každá instalace je atomická). Žádné hardcoded barvy/radiusy.
- **Pojmenování:** holé, BEM-ish, **bez prefixu** — stejná gramatika jako core,
  aby konzument necítil šev core/plugin (`.status-bar`, `.status-bar__section`,
  `.status-bar--busy`). Žádné kolize s Tailwind názvy. Unikátnost hlídá kurátor
  + skeleton test.
- **Core je zamrzlý; default je plugin.** Rozšíření core je *možné*, ale musí
  být **explicitně argumentované** — nikdy propašované. Cokoliv vyžaduje
  kostra-JS je mimo rozsah → shadcn.
- **Freshness:** kostra nevolá domů. Nové pluginy přijdou tím, že si vývojář
  znovu vendorne skill. Katalog je čerstvý ke dni poslední instalace.

---

<a id="task-1"></a>
## 1. [x] Vrstva `@layer kostra.plugins` a pořadí vrstev

**Odkaz na návrh:** [§9 Implementation notes](./docs/plugin-system.md#9-implementation-notes--assumptions).

**Kde:** `src/client/styles.css`, hned za úvodním hlavičkovým komentářem, před
`:root {`.

**Co:** Deklarovat pořadí vrstev předem, nezávisle na pořadí načtení souborů:
`@layer kostra, kostra.plugins;`. Tím `@layer kostra.plugins` (companion
soubor) řadí vždy až za `@layer kostra` (core), zatímco nezalayerované utility
konzumenta (např. Tailwind) pořád vyhrávají nad oběma.

**Hotovo, když:** deklarace je v `styles.css`; `bun run build:css` (sync
copies); skeleton test ověřuje přítomnost `@layer kostra, kostra.plugins;`.

> **Hotovo v této dávce.** Přidán řádek `@layer kostra, kostra.plugins;`
> s komentářem. Sync provedena, test `styles.css declares the plugin layer
> order` prochází.

---

<a id="task-2"></a>
## 2. [x] Zdrojové rozvržení pluginů `src/client/plugins/<id>/`

**Odkaz na návrh:** [§2 What a plugin is](./docs/plugin-system.md#2-what-a-plugin-is),
[§3 Build & distribution topology](./docs/plugin-system.md#3-build--distribution-topology).

**Kde:** nový strom `src/client/plugins/<id>/`.

**Co:** Ustanovit konvenci souborů jednoho pluginu a zdroj pravdy:

| Soubor | Role | Do skillu? |
|---|---|---|
| `plugin.css` | Komponenta, čisté CSS, `@layer kostra.plugins` | ano |
| `README.md` | Frontmatter (`id`, `summary`, integer `version`, `tags`, `demo`) + usage + wiring contract + shadcn-map | ano |
| `example.html` | Paste-ready snippet; smí nést nenormativní vanilla-JS | ano (paste bits) |
| testy, dev metadata | Author-time validace | **ne** — zůstává v `src` |

Pojmenování dle společných zásad (holé, BEM-ish, bez prefixu).

**Hotovo, když:** existuje aspoň jeden plugin dle této konvence a build (úkol 4)
z něj čte frontmatter i shipped soubory.

> **Hotovo v této dávce.** Konvence zavedena a naplněna pluginem `status-bar`
> (úkol 3): `plugin.css`, `README.md` s frontmatterem, `example.html`.

---

<a id="task-3"></a>
## 3. [x] První plugin: footer status bar (`.status-bar`)

**Odkaz na návrh:** [§2 What a plugin is](./docs/plugin-system.md#2-what-a-plugin-is)
(příklad `.status-bar` / `.status-bar--busy`). Prototyp:
`/var/www/default/index.php` (třída `.statusbar`).

**Kde:** `src/client/plugins/status-bar/`.

**Co:** Win32-flavored footer status bar — vodorovný pruh segmentovaných
panelů pro ambientní stav aplikace (cesta, počty, verze, akce vpravo).
Destilováno z prototypu `.statusbar` a přepsáno na core kostra tokeny.
Slovník tříd:

- `.status-bar` — pruh (flex row, mono, horní hairline `--border`, podklad `--card`).
- `.status-bar__section` — segment; pravá dělicí linka `--border-soft`, poslední ji shazuje.
- `.status-bar__section--grow` — hlavní pružný segment (bere volné místo, `> span` se ořízne ellipsis).
- `.status-bar__section--end` — odsune trailing segment (tools/akce) doprava.
- `.status-bar--fixed` — přišpendlí pruh ke spodku viewportu (footer pozice).
- `.status-bar--busy` — **dynamický stav** (wiring contract): indeterminate activity line na horní hraně; respektuje `prefers-reduced-motion`.

`<strong>`/`<b>` v segmentu = `--foreground` label, hodnota vedle zůstává
`--muted-foreground`. Wiring contract: CSS reaguje na `.status-bar--busy`,
přepínání je věc konzumenta; `example.html` ukazuje jednu nenormativní JS cestu.
Bez shadcn protějšku (win32 chrome).

**Hotovo, když:** plugin je kompletní jako data (plugin.css + README + example),
projde buildem do skillu a katalogem, skeleton test ho pokrývá.

> **Hotovo v této dávce.** Vytvořen `src/client/plugins/status-bar/{plugin.css,
> README.md,example.html}`. Zabudováno do skillu (`status-bar@1`), řádek
> v `catalog.md`, testy prochází.

---

<a id="task-4"></a>
## 4. [x] Build pipeline: emit do skillu + generovaný `catalog.md`

**Odkaz na návrh:** [§3 Build & distribution topology](./docs/plugin-system.md#3-build--distribution-topology).

**Kde:** `scripts/plugins.ts` (nový), `package.json` (skript `build:plugins`,
zapojení do `build`).

**Co:** Zrcadlit existující sync `styles.css → skill`, s jedním rozdílem —
skill kopie je **buildnutá podmnožina**, ne byte-mirror:

- Zdroj pravdy `src/client/plugins/<id>/` (plný obsah).
- Build emituje do `.claude/skills/kostra-css/plugins/` **jen nutnou
  podmnožinu** (CSS + description + paste bits; testy/dev cruft zůstávají).
- **Generuje** lean index `plugins/catalog.md` z frontmatteru každého pluginu
  (jeden řádek: id · summary · tags · verze). Index se nikdy needituje ručně.

**Hotovo, když:** `bun run build:plugins` naplní skill strom + `catalog.md`;
`build` krok ho volá; regenerace je deterministická.

> **Hotovo v této dávce.** `scripts/plugins.ts` exportuje `collectPlugins()`,
> `renderCatalog()`, `emitPlugins()` a `SHIPPED_FILES`. `package.json` má
> `build:plugins` a volá ho v `build`. Ověřeno: `status-bar@1` v katalogu.

---

<a id="task-5"></a>
## 5. [x] Two-tier katalog a runtime procedura ve `SKILL.md`

**Odkaz na návrh:** [§3](./docs/plugin-system.md#3-build--distribution-topology),
[§4 Consumer delivery](./docs/plugin-system.md#4-consumer-delivery--three-tier-file-ownership),
[§5 Skill runtime procedure](./docs/plugin-system.md#5-skill-runtime-procedure),
[§7 Freshness & updates](./docs/plugin-system.md#7-freshness--updates).

**Kde:** `.claude/skills/kostra-css/SKILL.md`.

**Co:** Zabudovat do skillu:

- **Two-tier katalog** — vždy číst `plugins/catalog.md` (kilobajty); na zásah
  číst **jen** složku toho pluginu. Ostatní pluginy do kontextu nevstoupí.
- **Runtime procedura** (4 kroky): core primitive? → already installed
  (hlavička `kostra-plugins.css`)? → v katalogu (append + register)? → jinak
  ad hoc + textový nudge „mohl by to být plugin".
- **Companion soubor** `kostra-plugins.css` (`@layer kostra.plugins`) —
  **nikdy** ne do `kostra.css`. Hlavičkový manifest `/* kostra plugins:
  status-bar @1 */`. Projekt s nula pluginy má dál jen `kostra.css`.
- **Verze = monotónní integer; pin-with-nudge** (nikdy tiché přepsání shipnuté
  UI). **No phone-home** (freshness = poslední re-vendor).

**Hotovo, když:** SKILL.md má sekci „Plugins" s procedurou, companion souborem
a update politikou; odkazuje na `plugins/catalog.md`.

> **Hotovo v této dávce.** Přidána sekce „Plugins (beyond-core building
> blocks)" do SKILL.md se všemi výše uvedenými body.

---

<a id="task-6"></a>
## 6. [x] Skeleton test pro pluginy

**Odkaz na návrh:** [§3](./docs/plugin-system.md#3-build--distribution-topology),
[§9 Implementation notes](./docs/plugin-system.md#9-implementation-notes--assumptions).

**Kde:** `tests/skeleton.test.ts`.

**Co:** Rozšířit skeleton test tak, aby hlídal:

- skill plugin output == build output (shipped soubory se shodují se zdrojem);
- `catalog.md` == to, co vyprodukuje regenerace `renderCatalog(collectPlugins())`;
- unikátnost id a top-level class-name; každý `plugin.css` je v `@layer
  kostra.plugins` a obsahuje `.<id>`;
- `styles.css` deklaruje `@layer kostra, kostra.plugins;` (překryv s úkolem 1).

**Hotovo, když:** `bun test` pokrývá výše uvedené a prochází.

> **Hotovo v této dávce.** Přidány 4 testy (layer order, id/class uniqueness,
> skill==source, catalog==regen). Celkem 9 pass / 0 fail.

---

<a id="task-7"></a>
## 7. [x] Showcase stránka `/plugins` (HTML-only)

**Odkaz na návrh:** [§3 Build & distribution topology](./docs/plugin-system.md#3-build--distribution-topology).

**Kde:** nová stránka (route `/plugins`) v dev serveru (`src/server.ts`),
`src/client/pages/plugins/`, a zapojení do statického buildu
(`scripts/build.ts`, po vzoru `/html`, `/preact`).

**Co:** Dedikovaná stránka: jak pluginy fungují + katalog + per-plugin demo +
u pluginů s wiringem i **JS:api popis a nenormativní pure-JS demo** (např.
toggle `.status-bar--busy`). Důležité: `/html` a `/preact` zůstávají
**core-only** — pluginy nedluží oběma showcase framework-agnostický důkaz,
který nese core. `/plugins` je HTML-only.

**Hotovo, když:** route `/plugins` běží v dev i ve statickém `dist/`; ukazuje
status-bar demo vč. busy toggle; `/html` a `/preact` zůstávají beze změny.

> **Hotovo v této dávce.** Nová `src/client/pages/plugins/index.html` (chrome
> `.ds-*`, sekce How plugins work / Catalog / status-bar) s inline demem,
> živým JS:api toggle `.status-bar--busy` a dogfood `--fixed` footerem.
> Route `/plugins` v `src/server.ts`, entrypoint v `scripts/build.ts`
> (rename `pages/plugins` → `plugins` + fix chunk cest). `/html` a `/preact`
> beze změny. Ověřeno přes dev server (screenshot idle + busy).

---

<a id="task-8"></a>
## 8. [x] Stránka „How to contribute"

**Odkaz na návrh:** [§8 Growth](./docs/plugin-system.md#8-growth--how-a-plugin-is-born).

**Kde:** nová stránka / dokument (rozhodne implementace — route nebo
`CONTRIBUTING.md` + odkaz ze showcase).

**Co:** Popsat, jak katalog roste běžnou OSS cestou (PR proti repu), pro **core
i pluginy**. Acceptance gates pro plugin: projde testy; **čisté CSS, žádný JS**;
komponenta (`plugin.css`); **vanilla-JS demo**; **JS:api popis**, pokud
komponenta potřebuje wiring. Maintainer merguje → kurátorovaný katalog
(garantuje unikátnost názvů a kvalitu).

**Hotovo, když:** stránka/dokument popisuje oba přispěvatelské toky a acceptance
gates; odkazuje z showcase.

> **Hotovo v této dávce.** Zvolen `CONTRIBUTING.md` v kořeni (GitHub ho nabídne
> při zakládání PR): bucket guide (core / plugin / out-of-scope → shadcn),
> dev setup, krok-za-krokem plugin scaffold (folder, `@layer kostra.plugins`,
> jen core tokeny, frontmatter, wiring contract, `build:plugins`), sekce pro
> core přispění, acceptance gates jako checklist, commit konvence. Odkazy
> z `README.md` (nová sekce Contributing + `/plugins` v demo listu + osvěžený
> strom) a ze `/plugins` stránky (blok „Add a plugin" → GitHub CONTRIBUTING).

---

<a id="task-9"></a>
## 9. [x] Graduace pravidel do `AGENTS.md` a `MAPPING.md`

**Odkaz na návrh:** [§6 Boundaries](./docs/plugin-system.md#6-boundaries--core-vs-plugin-vs-out-of-scope),
[§9](./docs/plugin-system.md#9-implementation-notes--assumptions),
[§10 Decision log](./docs/plugin-system.md#10-decision-log).

**Kde:** `AGENTS.md`, `MAPPING.md`.

**Co:** Jakmile je systém usazený, přesunout trvalá pravidla z designového
artefaktu do referenční dokumentace (návrh sám to v úvodu předpokládá):

- `AGENTS.md` — tři buckety (core / plugin / out-of-scope → shadcn),
  frozen-core + default-to-plugin, plugin topologie (`src/client/plugins/`,
  companion `kostra-plugins.css`, `@layer kostra.plugins`).
- `MAPPING.md` — poznámka, že **pluginy nemají řádky v MAPPING.md** (shadcn-map
  pokrývá per-plugin README; většina win32 chrome shadcn protějšek nemá).

**Hotovo, když:** `AGENTS.md` popisuje plugin boundary a topologii; `MAPPING.md`
má poznámku o absenci plugin řádků. `docs/plugin-system.md` lze označit jako
„implemented".

> **Hotovo v této dávce.** `AGENTS.md`: nová sekce „Plugins" (tři buckety
> core / plugin / out-of-scope → shadcn, frozen-core + default-to-plugin
> s nutností explicitní argumentace, topologie `src/client/plugins/<id>/` →
> buildnutá podmnožina ve skillu + generovaný `catalog.md`, companion
> `kostra-plugins.css` v `@layer kostra.plugins` nikdy nemergovaný do
> `kostra.css`, pořadí vrstev ve `styles.css`, `/plugins` showcase vs.
> core-only `/html` + `/preact`, autorská pravidla: čisté CSS, wiring
> contract, jen core tokeny, bez závislostí mezi pluginy, bare BEM-ish
> názvy). Doplněn `build:plugins` v Commands, route `/plugins` a plugin
> invarianty do sekce Skeleton invariants; opravena zmínka o „two showcase
> pages". `MAPPING.md`: sekce „Plugins have no rows here". Návrh
> `docs/plugin-system.md` označen jako **Implemented** (obsah zachován jako
> historický artefakt).

---

<a id="task-10"></a>
## 10. [x] Růst katalogu: další pluginy (toolbar, titlebar, …)

**Odkaz na návrh:** [§6 Boundaries](./docs/plugin-system.md#6-boundaries--core-vs-plugin-vs-out-of-scope),
[§8 Growth](./docs/plugin-system.md#8-growth--how-a-plugin-is-born).

**Kde:** `src/client/plugins/<id>/` (další složky).

**Co:** Naplnit katalog dalším win32-flavored app-chrome — kandidáti z návrhu:
`toolbar`, `titlebar`, `menubar`, `breadcrumb`, `groupbox`, `tree` (přes vnořené
`<details>`), statický `splitter` (přes CSS `resize`). Každý dle konvence
z úkolu 2 a acceptance gates z úkolu 8. Vždy self-contained, jen core tokeny.

**Hotovo, když:** každý nový plugin je samostatný commit/PR se zdrojem, buildem
do skillu, řádkem v katalogu a (kde dává smysl) demo na `/plugins`.

> **Hotovo v této dávce.** Všech 7 kandidátů z návrhu dodáno, každý jako
> samostatný commit se zdrojem, buildem do skillu, řádkem v `catalog.md`
> a sekcí na `/plugins`: `toolbar` (flat button strip, `aria-pressed`
> wiring), `titlebar` (okenní lišta s `--inactive` stavem), `menubar`
> (nativní `<details>` dropdowny, zero-JS), `breadcrumb` (CSS separátor
> s alt-textem, statický), `groupbox` (nativní `<fieldset>`/`<legend>`
> s disabled propagací), `tree` (vnořené `<details>`, clip-path
> disclosure, `aria-current` selection wiring) a `splitter` (nativní CSS
> `resize`, custom-property API, bez JS). Mezi tím opraven objevený
> kaskádový bug: `@layer kostra, kostra.plugins;` dělal z pluginů vnořený
> sub-layer, který core vždy přebil — vrstvy jsou nyní sourozenci
> (`kostra-plugins`), order statement se opakuje v každém `plugin.css`
> kvůli load-order nezávislosti a původní čtveřice pluginů bumpla na v2.
> Katalog: 8 pluginů, testy 9 pass / 82 assertions.
