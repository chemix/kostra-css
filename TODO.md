# TODO: kostra — plugin systém & palety

*Rozpracováno z návrhů [`docs/plugin-system.md`](./docs/plugin-system.md)
(část A, stav k 2026-07-22) a [`docs/palette-system.md`](./docs/palette-system.md)
(část B, stav k 2026-08-29) do konkrétních, samostatně commitovatelných úkolů.
Každý úkol odkazuje zpět na příslušnou sekci návrhu pro širší kontext.*

**Cíl části A (pluginy):** beyond-core, čistě CSS stavební bloky (footer/status
bar, toolbar, titlebar…) **jednou vytvořené, kurátorované a dohledatelné**, aby
je skill `kostra-css` znovu použil místo znovuvymýšlení. Core zůstává malý
a zamrzlý; pluginy jsou defaultní růstová cesta. Kostra dál neposílá žádný JS
a nikdy „nevolá domů".

**Cíl části B (palety):** „která barevná identita" se stává **pojmenovanou,
verzovanou volbou udělanou jednou — při vendorování**. Hodnoty palety přistanou
přímo v token bloku vendorované `kostra.css` jako její defaulty. Žádné
přepínání za běhu. Core je plně tokenizovaný, shadcn kontrakt (názvy tokenů)
zůstává zamrzlý, vlastní paleta **přežije re-vendor** novější kostry.

## Obsah

### Část A — plugin systém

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

### Část B — palette/skin systém

11. [x] [Tokenizační sweep: žádná barva mimo token blok](#task-11)
12. [x] [Jeden blok přes `light-dark()` + substituční zóna ve `styles.css`](#task-12)
13. [x] [Knihovna palet `src/client/palettes/<id>/` + `default` jako první paleta](#task-13)
14. [x] [Build `build:palettes`: render, splice, emit do skillu, `catalog.md` + `TOKENS.md`](#task-14)
15. [x] [Validace: skeleton invarianty + kaskádová sonda](#task-15)
16. [x] [Runtime procedura ve `SKILL.md` (vendor-time aplikace, generovaná paleta, re-vendor)](#task-16)
17. [x] [Plugin `theme-toggle` (+ per-paletový `toggle-patch.css`)](#task-17)
18. [x] [Showcase `/palettes` a aktualizace token dokumentace](#task-18)
19. [x] [Graduace pravidel do `AGENTS.md`, `MAPPING.md`, `CONTRIBUTING.md`](#task-19)

**Přehled:** **10 z 10 hotovo v části A** — plugin systém je kompletní:
8 pluginů live end-to-end (zdroj → build → skill → test), `/plugins` showcase,
přispěvatelský návod i trvalá pravidla v referenční dokumentaci. Navíc opraven
kaskádový bug architektury vrstev (sibling `kostra-plugins` místo vnořené
`kostra.plugins`, load-order nezávislost).
**Část B: 9 z 9 hotovo** — palette systém je kompletní: plně tokenizovaný
core s `light-dark()` substituční zónou, knihovna palet (`default`,
`monochrome`) s buildem, validací a kaskádovou sondou, runtime procedura
ve skillu, theme-toggle add-on jako devátý plugin, `/palettes` showcase
a trvalá pravidla v referenční dokumentaci
([`docs/palette-system.md`](./docs/palette-system.md) je Implemented).

---

## Společné zásady části A (pluginy)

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

---

# Část B — palette/skin systém

*Rozpracováno z návrhu [`docs/palette-system.md`](./docs/palette-system.md).*

## Společné zásady části B (palety)

Přebráno z [§1 Motivation](./docs/palette-system.md#1-motivation),
[§6 Boundaries](./docs/palette-system.md#6-boundaries--what-a-palette-owns)
a [§9 Implementation notes](./docs/palette-system.md#9-implementation-notes--assumptions).

- **Paleta se aplikuje při vendorování, ne za běhu.** Hodnoty přistanou přímo
  v token bloku vendorované `kostra.css` jako její defaulty. Žádný runtime
  přepínač skinů — to už je signál pro shadcn exit.
- **Substituce, ne override.** Zóna v `kostra.css` mezi markery se vyměňuje
  *celá*. Companion soubor typu `kostra-palette.css` je zamítnutý (částečná
  paleta = chiméra ze dvou zdrojů pravdy, rozbitý one-block shadcn paste).
- **Pravidlo pro `kostra.css` se upravuje na:** nikdo needituje `kostra.css`
  **mimo markery palety**. Vše mimo zónu zůstává byte-srovnatelné s upstreamem.
- **Kompletní sada tokenů, vždy.** Chybějící token nerenderuje default, ale
  nic. Kontrakt generuje build do `palettes/TOKENS.md`.
- **Názvy tokenů jsou zamrzlé** (shadcn kontrakt = migrační únikový východ).
  Paleta, která potřebuje nový název tokenu, není paleta, ale změna core —
  argumentuje se zvlášť.
- **Zóna zůstává nezalayerovaná.** Nezalayerované deklarace přebíjejí *každou*
  vrstvu — proto žádný plugin nemůže přebarvit core tokeny zevnitř
  `@layer kostra-plugins` a proto musí být i `theme-toggle` nezalayerovaný.
- **Paleta vlastní jen barvy** (včetně stínů a barvy chevronu). Radiusy, typo
  a motion zůstávají core; `--splitter-size` a spol. jsou vstupy konzumenta,
  ne tokeny palety.
- **Freshness:** kostra nevolá domů. Re-vendor = *transplantace* zóny + nudge
  (diff názvů tokenů, zmínka o novější verzi), nikdy tiché přepsání barev.

---

<a id="task-11"></a>
## 11. [x] Tokenizační sweep: žádná barva mimo token blok

**Odkaz na návrh:** [§9 Implementation notes](./docs/palette-system.md#9-implementation-notes--assumptions),
[§2 Required token set](./docs/palette-system.md#2-what-a-palette-is).

**Kde:** `src/client/styles.css` (blok `:root` + dark blok + pravidlo
`.badge--success`), následně `bun run build:css`.

**Co:** Odstranit poslední barevné literály mimo token bloky, aby výměna zóny
opravdu vyměnila *celý* vzhled. Struktura bloků se v tomto úkolu ještě nemění
(dva bloky zůstávají) — jde čistě o tokenizaci:

- `.badge--success` má `background: rgba(22, 128, 60, 0.12)` **bez dark
  override** (živý bug: v dark módu se badge tónuje zelenou ze světlé palety).
  Nahradit odvozením `color-mix(in oklab, var(--success) 12%, transparent)`.
  Světlý render beze změny, tmavý se **záměrně mění** — v commitu to explicitně
  pojmenovat (disciplína zamrzlého core).
- `--select-chevron`: zavést `--select-chevron-color` (`#626760` / `#8a93a0`)
  jako deklarovaný zdroj a data-URI z něj odvodit; ruční psaní URI se od teď
  zakazuje (generování řeší úkol 14, tady stačí token + komentář, že URI je
  z něj odvozené).
- Projít zbytek souboru na hex/`rgba()`/`hsl()` mimo token bloky — po opravě
  `.badge--success` nesmí zůstat žádný výskyt.
- `--overlay`, `--surface-translucent`, `--ring-destructive` zůstávají
  **explicitními tokeny** (alfy se mezi módy liší: 0.45/0.80, 0.34/0.04,
  0.20/0.25) — neodvozovat.

**Hotovo, když:** `grep -nE '#[0-9a-f]{3,8}|rgba?\(' src/client/styles.css`
vrací jen řádky uvnitř `:root` / dark bloku; sync kopie jsou přegenerované;
`bun test` prochází; změna dark vzhledu `.badge--success` je popsaná v commitu.

> **Hotovo v této dávce.** `.badge--success` odvozen přes `color-mix` (light
> pixel-identický, dark záměrně opraven — požehnáno maintainerem);
> `--select-chevron-color` zaveden v obou blocích jako deklarovaný zdroj URI.
> Pluginy prověřeny — nula literálů, beze změn. Skeleton test rozšířen o dva
> invarianty: žádný barevný literál mimo token bloky (values-only scan,
> case-insensitive, anti-vacuity guard, ověřeno sabotážními injekcemi)
> a shoda chevron URI s deklarovaným tokenem. Testy 20 pass / 1789 asercí,
> vizuální regrese: jediná změna computed stylu je dark `.badge--success`.

---

<a id="task-12"></a>
## 12. [x] Jeden blok přes `light-dark()` + substituční zóna ve `styles.css`

**Odkaz na návrh:** [§2 palette.css — the format](./docs/palette-system.md#2-what-a-palette-is),
[§4 Consumer delivery](./docs/palette-system.md#4-consumer-delivery--the-substitution-zone).

**Kde:** `src/client/styles.css`, hlavičkový komentář + oba token bloky.

**Co:** Sloučit `:root` a `@media (prefers-color-scheme: dark)` do jednoho
bloku barevných tokenů s páry `light-dark(<světlá>, <tmavá>)` a oddělit
strukturu od identity:

- **Mimo zónu** zůstává `:root { color-scheme: light dark; --radius*; --font-*;
  --transition-*; font-family }`.
- **Uvnitř zóny** je druhý `:root` blok s kompletní sadou barevných tokenů
  (19 shadcn + 11 kostra rozšíření dle §2 návrhu), plus minimální
  `@media (prefers-color-scheme: dark)` **jen pro `--select-chevron`** (data-URI
  neumí číst custom property — jediný token, který `light-dark()` neunese).
- Zónu ohraničit markery `/* kostra:palette-begin */` …
  `/* kostra:palette-end */`; manifest
  `/* kostra palette: default @1 · origin: bundled */` je **první řádek
  uvnitř** zóny (identita a záznam cestují spolu — jedna výměna obsahu mezi
  markery pak nikdy nenechá v souboru zastaralý manifest). Trvalá próza
  o zóně zůstává nad začátečním markerem, patří core.
- Zóna **zůstává nezalayerovaná** a řadí se *za* strukturní `:root`.
- Aktualizovat hlavičkový komentář souboru (co je zóna, že mimo ni se needituje)
  a poznámku o podpoře `light-dark()` (evergreen od poloviny 2024, bez fallbacku
  — stejná úroveň jako `:has()`/`color-mix()`/`@starting-style`).

**Hotovo, když:** `styles.css` má jeden barevný blok + markery; render `/html`,
`/preact` a `/plugins` je ve světlém i tmavém módu vizuálně shodný s předchozím
stavem (ověřit v prohlížeči, ne jen testem); `bun run build:css`; `bun test`
prochází.

> **Hotovo v této dávce.** Zóna postavena přesně dle §4 (manifest jako první
> řádek uvnitř — návrh k tomu srovnán, viz decision log ř. 3), všech 30 tokenů
> jako `light-dark()` páry s aliasy zachovanými, chevron přes jediný zbývající
> dark media blok. Skeleton testy: +2 zónové invarianty, boundary logika
> přepsána (kryje i strukturní `:root`), 15 sabotážních injekcí kouše. Vizuální
> regrese nulová v obou schématech (computed-style diff 4736 řádků, liší se jen
> fáze animace `.dot--connecting`). Poznámka pro úkol 17: minifikace showcase
> chunků downleveluje `light-dark()` na `prefers-color-scheme` polyfill —
> demo theme-toggle musí linkovat nebundlovanou `kostra.css`, nebo zvednout
> build target.

---

<a id="task-13"></a>
## 13. [x] Knihovna palet `src/client/palettes/<id>/` + `default` jako první paleta

**Odkaz na návrh:** [§2 What a palette is](./docs/palette-system.md#2-what-a-palette-is),
[§3 Build & distribution topology](./docs/palette-system.md#3-build--distribution-topology).

**Kde:** nový strom `src/client/palettes/<id>/`.

**Co:** Ustanovit konvenci jedné palety a zdroj pravdy:

| Soubor | Role | Do skillu? |
|---|---|---|
| `palette.css` | Kompletní sada barevných tokenů, jeden `:root`, páry `light-dark()` | ano (jako *vyrenderovaná* zóna) |
| `README.md` | Frontmatter (`id`, `summary`, integer `version`, `tags`) + záměr palety + kontrastní tabulka | ano |

- **`default` je zdrojem pravdy pro core barvy** — hodnoty se z `styles.css`
  přestěhují do `src/client/palettes/default/palette.css` a build je zpátky
  *splicuje* do zóny (úkol 14). `default` není speciální případ: prochází
  stejným rendererem, validací i splicem jako každá jiná paleta.
- Přidat aspoň jednu druhou paletu, aby knihovna nebyla teoretická a katalog
  měl dva řádky — kandidát `monochrome` (čistá šeď, jeden modrý focus ring),
  přesně dle checklistu z [§5](./docs/palette-system.md#5-skill-runtime-procedure)
  včetně vypočtených kontrastů v README.

**Hotovo, když:** existují ≥ 2 palety dle konvence, `default` obsahuje přesně
dnešní hodnoty a build (úkol 14) z nich čte frontmatter i tokeny.

> **Hotovo v této dávce.** `default` extrahován verbatim ze zóny (30/30 tokenů
> byte-shodných, prototyp rendereru reprodukuje zónu byte-identicky — kontrakt
> pro úkol 14 zapsán v `default/README.md` § „What the renderer adds").
> `monochrome` navržen s kompletní sadou a kontrasty nad cíli §5.4 (fg/bg
> 16.3/15.9, min L* gap stavové trojice 6.9); stavové barvy si dle §5.3
> ponechávají vymytý odstín (oxblood/moss/ochre), argumentováno v README.
> Zdokumentovány dvě poctivé odchylky `default` palety (dark --border 1.41
> pod cílem ≥1.5; success/warning odděleny jen odstínem) — kandidáti na
> `default @2`, rozhodnutí maintainera.

---

<a id="task-14"></a>
## 14. [x] Build `build:palettes`: render, splice, emit do skillu, `catalog.md` + `TOKENS.md`

**Odkaz na návrh:** [§3 Build & distribution topology](./docs/palette-system.md#3-build--distribution-topology),
[§8 The one leak](./docs/palette-system.md#8-manual-lightdark--the-theme-toggle-add-on).

**Kde:** `scripts/palettes.ts` (nový), `package.json` (skript `build:palettes`,
zařazení do `build` **před** `build:css`).

**Co:** Po vzoru `scripts/plugins.ts`:

- `collectPalettes()` — načte zdroje + frontmatter.
- `renderPalette(id)` — vyrobí **zónu k vložení**: manifest, markery, token
  blok, a **vygenerované** `--select-chevron` data-URI z
  `--select-chevron-color` (světlé v `:root`, tmavé v minimálním media bloku).
  Ruční URI se nikde nepíše.
- `splicePalette(css, zone)` — nahradí obsah mezi markery. **Tuhle funkci
  používá build i skill** (v konzumentském projektu je to tentýž úkon), takže
  se substituční mechanismus otestuje při každém buildu.
- Emit do `.claude/skills/kostra-css/palettes/`: `<id>/palette.css` (rendered),
  `<id>/README.md`, `<id>/toggle-patch.css` (jen když je barva chevronu
  mode-závislá — viz úkol 17), generovaný lean index `catalog.md`
  (id · summary · tags · v) a generovaný `TOKENS.md` (povinná sada tokenů +
  checklist pro generované palety).
- Splice `default` do `src/client/styles.css`.

**Hotovo, když:** `bun run build:palettes` naplní skill strom, `catalog.md`,
`TOKENS.md` a přepíše zónu ve `styles.css`; `build` ho volá před `build:css`;
regenerace je deterministická (dvojí spuštění = žádný diff).

> **Hotovo v této dávce.** `scripts/palettes.ts` exportuje `collectPalettes()`,
> čistý synchronní `renderPalette()`, `splicePalette()` (string transform,
> throw na chybějící/přeházené markery), `renderTogglePatch()`,
> `renderCatalog()`/`renderTokens()` a `emitPalettes()`. Prokázáno:
> `render(default)` == zóna byte-identicky, round-trip
> monochrome→default vrací původní bajty, dvojí běh = nulový drift.
> `collectPalettes()` shodí build na neúplné sadě tokenů; `TOKENS.md`
> se generuje ze stejného pole. Toggle-patch ověřen v prohlížeči v obou
> pořadích linků (`:root[data-theme]` 0,2,0 přebíjí zónu oběma směry).
> Známé subtree-island omezení patche zapsáno v jeho hlavičce → úkol 17.

---

<a id="task-15"></a>
## 15. [x] Validace: skeleton invarianty + kaskádová sonda

**Odkaz na návrh:** [§9 Implementation notes](./docs/palette-system.md#9-implementation-notes--assumptions),
[§8 The cascade reality check](./docs/palette-system.md#8-manual-lightdark--the-theme-toggle-add-on).

**Kde:** `tests/skeleton.test.ts`, `tests/cascade.test.ts`.

**Co:** Skeleton test (text a struktura):

- zóna ve `styles.css` == `renderPalette("default")`; ruční editace uvnitř
  markerů shodí test (fix = `bun run build:palettes`);
- každá paleta definuje **přesně** sadu z `TOKENS.md` — nic nechybí, nic navíc;
- vygenerované `--select-chevron` URI obsahuje URL-enkódovaný hex shodný
  s deklarovaným `--select-chevron-color` (světlá i tmavá varianta);
- `catalog.md` a `TOKENS.md` == to, co vyprodukuje regenerace; id palet unikátní;
- ve `styles.css` existují oba markery a manifest řádek v definovaném tvaru;
- **zóna je nezalayerovaná** (nevnořená do `@layer kostra`).

Kaskádový test (chování, headless):

- tokeny s `light-dark()` se defaultně rozpouštějí na světlé hodnoty;
- s nainstalovaným `theme-toggle` (úkol 17) `[data-theme="dark"]` na `<html>`
  přepne skutečné computed barvy, a to i v **adversariálním pořadí** stylů
  (companion načtený první);
- nezalayerovaná deklarace tokenu konzumenta pořád vyhrává nad zónou.

**Hotovo, když:** `bun test` pokrývá výše uvedené a prochází; `bun run
test:cascade` prochází na stroji s prohlížečem (a v CI s `CASCADE_REQUIRED=1`).

> **Hotovo v této dávce.** Skeleton 13 → 29 testů: exact token set per paleta,
> frontmatter validita, sources author-values-only, `light-dark()` tvar zóny
> == `renderPalette(default)` byte-exact, skill strom / catalog / TOKENS ==
> regenerace, chevron URI pro každou paletu. Parser v `scripts/palettes.ts`
> zpevněn (maskComments, top-level `:root`, chevronDecl) — tři dřívější tiché
> mis-parsy prokázány na HEAD logice a nyní hlasitě throwují (fixture testy).
> Kaskádová sonda 9 → 24: monochrome splice v reálném enginu, 2 pořadí linků
> × 2 témata, data-theme ostrovy, kontrolní skupina vs default. Sabotážní
> matice 11 případů kouše. Celkem 53 pass / 2321 asercí. Engine nález pro
> úkol 17: runtime flip `color-scheme` nepřerenderuje `light-dark()` na
> existujících uzlech (headless Chromium) — ověřit v reálném prohlížeči.

---

<a id="task-16"></a>
## 16. [x] Runtime procedura ve `SKILL.md`

**Odkaz na návrh:** [§5 Skill runtime procedure](./docs/palette-system.md#5-skill-runtime-procedure),
[§4](./docs/palette-system.md#4-consumer-delivery--the-substitution-zone),
[§7 Freshness & re-vendoring](./docs/palette-system.md#7-freshness--re-vendoring).

**Kde:** `.claude/skills/kostra-css/SKILL.md` (sekce „Install", nová sekce
„Palettes", token tabulka v sekci „Tokens", úprava anti-patternu „Don't edit
kostra.css in place" a odrážky „dynamic theming per user" v „When kostra is the
wrong tool").

**Co:** Zabudovat do skillu:

- **Two-tier katalog** — číst `palettes/catalog.md`; na zásah **jen** složku
  té palety.
- **Instalační procedura:** uživatel o vzhled neřekl nic → hotovo, soubor nese
  `default @1` (nenabízet menu palet, default je plnohodnotná odpověď); řekl →
  katalog → zásah = splice zóny; bez zásahu = **generovaná paleta** dle
  checklistu (kompletní sada, oba módy, kontrastní cíle v obou, sémantika
  kontraktu, `origin: generated`, nabídnout uložení do repa konzumenta jako
  `origin: local`).
- **Manifest a markery** — tvar, tři originy, idempotence (výměna zóny, ne
  append).
- **Re-vendor = transplantace + nudge:** chybí markery → **stop a zeptat se**;
  `default`/`bundled` → vzít nový soubor celý; jinak splicovat zachovanou zónu
  do nového souboru, udělat diff **názvů** tokenů a chybějící nahlásit;
  novější bundled verzi jen *zmínit*, nikdy tiše nepřepsat.
- **Upravit anti-pattern**: editace `kostra.css` je zakázaná **mimo markery**;
  přepis tokenů ve vlastním stylesheetu zůstává legitimní cesta pro drobnou
  odchylku, paleta je pro celou identitu.
- **Přepsat zastaralou větu o dark módu** na konci sekce „Tokens" (dnes:
  „Dark mode is automatic via `@media (prefers-color-scheme: dark)` — every
  token re-resolves, you do not write dark variants yourself."). Po úkolu 12
  už dark hodnoty nejsou v media bloku, ale ve druhém argumentu `light-dark()`;
  věta musí popsat nový tvar (a zmínit, že ruční přepínač je add-on
  `theme-toggle`, ne core).

**Hotovo, když:** `SKILL.md` má sekci „Palettes" s procedurou, checklistem pro
generovanou paletu a re-vendor postupem; odkazuje na `palettes/catalog.md`
a `palettes/TOKENS.md`; token tabulka ve skillu odpovídá nové struktuře
(`light-dark()`, `--select-chevron-color`) a v souboru nezůstala žádná zmínka
o dvou blocích.

> **Hotovo v této dávce.** Sekce „Palettes (the project's color identity)" ve
> SKILL.md: zóna + manifest, two-tier katalog, instalace (splice popsaný jako
> mechanická string operace vč. trailing-newline sémantiky), checklist pro
> generované palety (§5.3/§5.4 s čísly kontrastů), re-vendor transplantace
> s token-name diffem a fail-closed stopkou, toggle-patch unlayered. Pět
> chirurgických úprav jinde v souboru (zastaralá dark-mode věta, zúžený
> anti-pattern, wrong-tool bullet, chevron řádek v token tabulce, exit
> strategie). Procedura self-testována i QA cold-execution: doslovné
> následování prózy == splicePalette() byte-po-bytu; tři prozaické
> nejednoznačnosti nalezeny a opraveny před dodáním. Odkazy na theme-toggle
> podmíněné — katalogový záznam dodá úkol 17.

---

<a id="task-17"></a>
## 17. [x] Plugin `theme-toggle` (+ per-paletový `toggle-patch.css`)

**Odkaz na návrh:** [§8 Manual light/dark](./docs/palette-system.md#8-manual-lightdark--the-theme-toggle-add-on),
[§10 rozhodnutí 16–19](./docs/palette-system.md#10-decision-log).

**Kde:** `src/client/plugins/theme-toggle/`, `scripts/palettes.ts`
(emit patche), `SKILL.md` (krok instalace).

**Co:** Ruční přepínač světla/tmy jako **add-on**, ne core:

- `plugin.css`: `:root[data-theme="dark"] { color-scheme: dark }` a světlý
  protějšek + holé `[data-theme="…"]` varianty pro podstromové ostrůvky.
  **Deklarace musí být nezalayerované** — nezalayerovaný core token blok
  přebíjí každou vrstvu, takže tokenový override zevnitř `@layer
  kostra-plugins` by nikdy nefungoval. Tvar `:root[data-theme]` (0,2,0) drží
  i při obráceném pořadí `<link>`ů.
- Díky `light-dark()` plugin **nezná žádnou hodnotu palety** — funguje i pro
  paletu, kterou nikdy neviděl. Jediná výjimka je `--select-chevron`: build
  emituje per paletu `palettes/<id>/toggle-patch.css` se stejnými
  vygenerovanými URI pod `[data-theme]`; instalace pluginu připojí patch aktivní
  palety, přeskinování ho **znovu vygeneruje** a manifest nese, ze které palety
  patch pochází (`theme-toggle @1 (palette: monochrome @1)`).
- `README.md`: wiring contract (`data-theme` na `<html>` nebo podstromu),
  tři stavy — `light`, `dark`, **nepřítomný = podle OS**.
- `example.html`: jedna **nenormativní** vanilla-JS cesta — tlačítko
  `.btn--ghost.btn--icon`, `localStorage`, malý inline head skript proti
  bliknutí (FOUC), cyklus přes všechny tři stavy.

**Hotovo, když:** plugin je kompletní jako data, projde buildem, katalogem
i skeleton testem; kaskádová sonda z úkolu 15 potvrdí, že přepínač skutečně
mění computed barvy v obou pořadích načtení; `example.html` neobsahuje žádnou
hardcoded barvu palety.

> **Hotovo v této dávce.** Plugin `theme-toggle@1` dle §8: nezalayerované
> `:root[data-theme]` + bare `[data-theme]` island pravidla (skeleton test má
> úzkou allow-list výjimku, sabotážně ověřenou oběma směry). Tři zděděné
> nálezy uzavřeny: (A) Bun downleveluje `light-dark()` v bundlovaných chuncích
> a nemá CSS-target přepínač → demo běží v iframe nad nebundlovanou
> `kostra.css`, raw soubory kopírovány do `dist/` a servírovány v dev;
> caveat pro konzumenty v README. (B) Island gap patche ponechán `:root`-only,
> zdokumentován a přibit testem. (C) „runtime flip nefunguje" byl artefakt
> měření (interpolace `transition: color 150ms` v okamžiku čtení) — žádný
> engine bug, žádný repaint nudge; kaskádový test nyní runtime cestu přímo
> asserted přes `document.getAnimations()`. Adversariálně ověřeno nad
> monochrome paletou. Testy 59 pass / 2379 asercí.

---

<a id="task-18"></a>
## 18. [x] Showcase `/palettes` a aktualizace token dokumentace

**Odkaz na návrh:** [§3](./docs/palette-system.md#3-build--distribution-topology),
[§6 Boundaries](./docs/palette-system.md#6-boundaries--what-a-palette-owns).

**Kde:** nová stránka `src/client/pages/palettes/` + route v `src/server.ts`
a entrypoint v `scripts/build.ts` (po vzoru `/plugins`); dále `/html`
a `/preact` (token sekce) a `README.md`.

**Co:** Statická galerie palet generovaná ze zdrojů: per paletu swatch řada
(oba módy vedle sebe), frontmatter a kontrastní poznámky, plus vysvětlení, že
volba je **vendor-time** a stránka je náhled, ne přepínač skinů v produktu.
Demo `theme-toggle` patří na `/plugins` (jako ostatní pluginy). V `/html`
a `/preact` aktualizovat popis tokenů (jeden blok, `light-dark()`,
`--select-chevron-color`) — obě showcase musí zůstat v souladu.

**Hotovo, když:** route `/palettes` běží v dev i ve statickém `dist/`; ukazuje
všechny palety z katalogu; `/html` i `/preact` popisují token strukturu shodně
a beze změny vzhledu komponent.

> **Hotovo v této dávce.** Stránka `/palettes` (chrome `.ds-*`, How palettes
> work, katalog zrcadlící `palettes/catalog.md` doslovně, per-paletové sekce
> s kontrastními tabulkami vč. poctivých odchylek). Preview mechanismus: jeden
> paleta-agnostický nebundlovaný `preview.html` v iframe per paleta, linkuje
> `./kostra.css` splicovanou serverem/buildem; dva panely s přišpendleným
> `color-scheme` ukazují oba módy současně bez JS (obchází Bun downlevel).
> Routes v dev (`/palettes/:id/{preview.html,kostra.css}` + 404) i statický
> build (`dist/palettes/<id>/`), splice fidelity byte-ověřena. Token
> dokumentace na `/html` a `/preact` sjednoceně popisuje `light-dark()` blok.
> Do úkolu 19 se přenáší: stale strom + dev komentář v `README.md`, stale
> název testu „three showcase routes" ve skeleton testu.

---

<a id="task-19"></a>
## 19. [x] Graduace pravidel do `AGENTS.md`, `MAPPING.md`, `CONTRIBUTING.md`

**Odkaz na návrh:** [§4](./docs/palette-system.md#4-consumer-delivery--the-substitution-zone),
[§6](./docs/palette-system.md#6-boundaries--what-a-palette-owns),
[§9](./docs/palette-system.md#9-implementation-notes--assumptions),
[§10 Decision log](./docs/palette-system.md#10-decision-log).

**Kde:** `AGENTS.md`, `MAPPING.md`, `CONTRIBUTING.md`, `README.md`.

**Co:** Přesunout trvalá pravidla z designového artefaktu do referenční
dokumentace:

- `AGENTS.md` — **nejdřív opravit zastaralou odrážku v „CSS-first contract"**
  (dnes: „`color-scheme: light dark` is set on `:root`; light values and dark
  overrides (`prefers-color-scheme: dark`) live in the same file.") — po úkolu 12
  jsou světlé i tmavé hodnoty v jednom bloku jako páry `light-dark()`; ve stejné
  sekci sedí i formulace o nezalayerovaných „`:root`/dark blocích". Pak nová
  sekce „Palettes": vendor-time substituce, markery + manifest,
  upravené pravidlo „needituj `kostra.css` **mimo markery**", topologie
  (`src/client/palettes/<id>/` → splice do `styles.css` + buildnutá podmnožina
  ve skillu), pořadí buildu (`build:palettes` před `build:css`), rozdělení
  „paleta vlastní barvy / core vlastní strukturu", **kaskádová poznámka**
  (nezalayerované tokeny přebíjejí každou vrstvu → žádný plugin nepřebarví core
  tokeny, `theme-toggle` je nezalayerovaný) a nové skeleton invarianty.
- `MAPPING.md` — token tabulka po `light-dark()` restrukturalizaci, nový
  `--select-chevron-color`, a **jednořádková poznámka k shadcn pastu**
  (`light-dark()` blok jde vložit rovnou, ale shadcn `.dark` třída nic neudělá,
  dokud se nepřidá `.dark { color-scheme: dark }`); názvy tokenů se nemění.
- `CONTRIBUTING.md` — čtvrtý „bucket" / postup, jak přispět paletou: složka,
  kompletní sada dle `TOKENS.md`, frontmatter, kontrastní tabulka v README,
  `bun run build:palettes`, acceptance gates.
- `README.md` — zmínka o paletách a routě `/palettes`.

**Hotovo, když:** referenční dokumentace popisuje paletový kontrakt bez nutnosti
číst návrh; `docs/palette-system.md` lze označit jako „Implemented"
(obsah zůstává jako historický artefakt).

> **Hotovo v této dávce.** AGENTS.md: sekce „Palettes" v hustotě sekce
> Plugins (zóna, topologie, sdílený splicePalette, build pořadí, re-vendor),
> opravené CSS-first-contract věty na light-dark() realitu, commands blok,
> theme-toggle výjimka, invarianty obou test suit. MAPPING.md: zóna jako
> shadcn theme s `.dark { color-scheme: dark }` caveatem, chevron řádky,
> palety bez řádků. CONTRIBUTING.md: paletový bucket se scaffoldem,
> kontrastními cíli a acceptance gates; opravený build řádek. README:
> strom, dev komentář, výčty. docs/palette-system.md označen Implemented
> (2026-08-29), bez errata — nic nebylo překonáno. Routes test rozšířen na
> všech pět stránek a přejmenován (sabotážně ověřen). Testy 59 pass / 2381
> asercí. Zbývá mimo rozsah: navigační mezera na `/` (nelinkuje /plugins
> ani /palettes) — samostatný drobný commit.

