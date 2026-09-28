# NEXT: Follow-upy po frontend-perf a rozhodnutí o paletě default

Soběstačný implementační rozpis otevřené práce v kostře k 2026-09-28. Je ve
formátu `TODO.md` a lze ho beze změny přejmenovat a pokračovat v něm.
Předchozí dva rozpisy jsou celé hotové a ověřené: plugin & palette systém
(9 pluginů, palety `default` a `monochrome`, substituční zóna, `build:palettes`,
skeleton invarianty + kaskádová sonda; CI zelené od 2026-08-31) a
frontend-perf plán `UPDATE_FRONT.md` (sedm úkolů, poslední podoba rozpisu je
v gitu v commitu `58a9028`, výsledek shrnuje `AGENTS.md`, sekce „Production is
static“). Identifikátory zde začínají od 001, protože jde o nový rozpis.

## Summary

**Současný stav (ověřeno k 2026-09-28 nad `main` = `368cca5`, Bun 1.4.0):**

- `dist/` je bez JS, všech pět stránek linkuje jeden nehashovaný
  `kostra.css` (28 162 B raw / 8 110 B gzip, byte-shodný s `public/kostra.css`)
  a `light-dark()` je na stránkách nativní. Navigace `/` → `/html` → `/preact`
  → `/plugins` → `/palettes` stáhne 54,6 KB gzip / 8 requestů (před sdílením
  `kostra.css` 60,3 KB / 13). Jediný neúspěšný request při průchodu showcase
  je `/favicon.ico` (404); žádná stránka nemá `<link rel="icon">` a `public/`
  obsahuje jen `kostra.css`.
- Sdílený `kostra.css` je neminifikovaný distributable s komentáři, takže
  první návštěva `/` stojí 10,3 KB gzip (HTML 2,2 KB + CSS 8,1 KB) místo
  dřívějších 5,5 KB, kdy se design systém bundloval minifikovaně do page
  chunku (≈ 3,2–3,7 KB gzip v každém chunku). Cache mezi stránkami proto v
  součtu CSS za navigaci ušetří málo (12,3 KB vs. 12,9 KB gzip).
- Demo `theme-toggle` na `/plugins` běží v `<iframe>` nad nebundlovanými
  soubory (`scripts/build.ts` krok 6, routes v `src/server.ts`); komentář
  v `scripts/build.ts` ř. 194–196 sám říká, že potřebnost iframe je otevřený
  follow-up („whether the iframe is still needed is a NEXT.md follow-up“).
- Paleta `default @1` má dvě zdokumentované kontrastní odchylky
  (`src/client/palettes/default/README.md`, odstavec „Two honest caveats“,
  ř. 71–84). Žádná oprava není implementovaná, rozhodnutí maintainera
  nepadlo. `tests/skeleton.test.ts` ř. 140–144 natvrdo očekává manifest
  `default @1 · origin: bundled`.
- V repu není žádný skript na výpočet kontrastu ani L\*; čísla v README palet
  byla spočtená mimo repo (`scripts/palettes.ts` počítá jen chevron URI).
- `.agents/skills/kostra-css/` je gitem trackovaný Codex mirror skillu
  (commit `036324c`, 2026-09-24), který build nesynchronizuje a už se od
  `.claude/skills/kostra-css/` rozchází (chybí mu `prefers-reduced-motion`
  blok z commitu `7585c96`).

**Plánovaný výsledek:** showcase bez jediného neúspěšného requestu, vědomé
rozhodnutí o velikosti design-system souboru na stránkách (při volbě
minifikace první návštěva `/` zpět kolem 6 KB gzip), uzavřená otázka iframe
workaroundu, uzavřená otázka `default @2` (buď vydaná verze 2, nebo zapsané
rozhodnutí odchylky ponechat) a rozhodnutý osud Codex mirroru skillu.

**Pořadí podle priority:**
[TASK-001: Favicon bez dalšího requestu na všech stránkách](#task-001-favicon-bez-dalsiho-requestu-na-vsech-strankach)
je triviální a bez blokátorů.
[TASK-002: Minifikovaná kopie design systému pro buildnuté stránky](#task-002-minifikovana-kopie-design-systemu-pro-buildnute-stranky)
má změřený a největší okamžitý přínos pro návštěvníka.
[TASK-003: Rozhodnutí o iframe workaroundu theme-toggle na /plugins](#task-003-rozhodnuti-o-iframe-workaroundu-theme-toggle-na-plugins)
je vyšetřovací a jeho výsledek ovlivní, kolik z minifikace se projeví na
`/plugins`.
[TASK-004: Návrh hodnot a podklady pro rozhodnutí o paletě default @2](#task-004-navrh-hodnot-a-podklady-pro-rozhodnuti-o-palete-default-2)
připraví podklady pro jediné velké rozhodnutí;
[TASK-005: Vydání palety default @2 nebo zapsání rozhodnutí odchylky ponechat](#task-005-vydani-palety-default-2-nebo-zapsani-rozhodnuti-odchylky-ponechat)
je na tom rozhodnutí závislý a bez něj se nedá začít.
[TASK-006: Synchronizace nebo odstranění Codex mirroru skillu v .agents/](#task-006-synchronizace-nebo-odstraneni-codex-mirroru-skillu-v-agents)
je nezávislý, ale měl by být rozhodnutý dřív, než se vydá `default @2`, jinak
mirror ponese zastaralou paletu.

**Předpoklady, omezení a blokující prvky:**

- **Stejné entry HTML používá dev server** (`src/server.ts` importuje
  `src/client/index.html` a `src/client/pages/*/index.html` přímo přes Bun
  HTML loader). Úpravy entry HTML se projeví v dev i v buildu; build-only
  přepisy patří jen do `transformEntry()` v `scripts/build.ts`.
- **Bun downleveluje `light-dark()`** v bundlovaných chuncích na polyfill
  `--buncss-*`, který ignoruje `color-scheme`. Proto se `kostra.css` na
  stránky kopíruje raw (`scripts/build.ts` krok 5) a proto minifikace přes
  `Bun.build` nepřipadá v úvahu. Dev server `styles.css` stále bundluje,
  takže v `bun run dev` je `light-dark()` pořád polyfill; inline `<style>`
  Bun nepřepisuje.
- **Sync invariant** `src/client/styles.css == public/kostra.css ==
  .claude/skills/kostra-css/kostra.css` hlídá `tests/skeleton.test.ts`;
  zóna palety mezi `/* kostra:palette-begin */` a `/* kostra:palette-end */`
  je generovaná (`bun run build:palettes`), ruční editace zóny shodí test.
  Pořadí buildu: `build:palettes` → `build:css` → `build:plugins` → static.
- **Kaskádová sonda** (`tests/cascade.test.ts`, konstanta `CORE_CSS`) čte
  `public/kostra.css`, ne `dist/`. Sonda potřebuje Bun ≥ 1.4 (`Bun.WebView`);
  v CI (`.github/workflows/pages.yml`) běží `bun test` s `CASCADE_REQUIRED=1`
  **před** `bun run build`, takže testy nad `dist/` by vyžadovaly změnu
  pořadí kroků v CI.
- **Paleta se aplikuje při vendorování, ne za běhu.** Názvy tokenů jsou
  zamrzlé (shadcn kontrakt), mění se jen hodnoty. Verze palety je monotónní
  integer ve frontmatteru `README.md`. Konzumenti s `origin: bundled`
  dostanou při re-vendoru jen *zmínku* o novější verzi, nikdy tiché
  přepsání barev (`docs/palette-system.md` §7 a rozhodnutí 11 a 14 v §10).
- **`collectPalettes()`** v `scripts/palettes.ts` čte každý adresář pod
  `src/client/palettes/`; dev server (`src/server.ts`, `paletteZones`) i
  `build:palettes` i skeleton testy tedy uvidí jakoukoli dočasnou paletu
  přidanou pro náhled kandidáta.

**Otevřená rozhodnutí:**

- Velikost sdíleného CSS na stránkách: ponechat čitelný soubor, nebo
  linkovat minifikovanou kopii (viz
  [TASK-002: Minifikovaná kopie design systému pro buildnuté stránky](#task-002-minifikovana-kopie-design-systemu-pro-buildnute-stranky)).
- Iframe demo theme-togglu: odstranit, nebo ponechat a zapsat důvod (viz
  [TASK-003: Rozhodnutí o iframe workaroundu theme-toggle na /plugins](#task-003-rozhodnuti-o-iframe-workaroundu-theme-toggle-na-plugins)).
- Paleta `default`: varianta (a) `@2` s opravou obou odchylek, (b) jen
  hairliny, nebo (c) odchylky trvale ponechat (viz
  [TASK-004: Návrh hodnot a podklady pro rozhodnutí o paletě default @2](#task-004-navrh-hodnot-a-podklady-pro-rozhodnuti-o-palete-default-2)
  a [TASK-005: Vydání palety default @2 nebo zapsání rozhodnutí odchylky ponechat](#task-005-vydani-palety-default-2-nebo-zapsani-rozhodnuti-odchylky-ponechat)).
- Vizuál favicon ikony (viz
  [TASK-001: Favicon bez dalšího requestu na všech stránkách](#task-001-favicon-bez-dalsiho-requestu-na-vsech-strankach)).
- Codex mirror skillu: zahrnout do build syncu, nebo z repa odstranit (viz
  [TASK-006: Synchronizace nebo odstranění Codex mirroru skillu v .agents/](#task-006-synchronizace-nebo-odstraneni-codex-mirroru-skillu-v-agents)).

## Obsah

- [ ] [TASK-001: Favicon bez dalšího requestu na všech stránkách](#task-001-favicon-bez-dalsiho-requestu-na-vsech-strankach)
- [ ] [TASK-002: Minifikovaná kopie design systému pro buildnuté stránky](#task-002-minifikovana-kopie-design-systemu-pro-buildnute-stranky)
- [ ] [TASK-003: Rozhodnutí o iframe workaroundu theme-toggle na /plugins](#task-003-rozhodnuti-o-iframe-workaroundu-theme-toggle-na-plugins)
- [ ] [TASK-004: Návrh hodnot a podklady pro rozhodnutí o paletě default @2](#task-004-navrh-hodnot-a-podklady-pro-rozhodnuti-o-palete-default-2)
- [ ] [TASK-005: Vydání palety default @2 nebo zapsání rozhodnutí odchylky ponechat](#task-005-vydani-palety-default-2-nebo-zapsani-rozhodnuti-odchylky-ponechat)
- [ ] [TASK-006: Synchronizace nebo odstranění Codex mirroru skillu v .agents/](#task-006-synchronizace-nebo-odstraneni-codex-mirroru-skillu-v-agents)

---

<a id="task-001-favicon-bez-dalsiho-requestu-na-vsech-strankach"></a>

## [ ] TASK-001: Favicon bez dalšího requestu na všech stránkách

Odstraní jediný neúspěšný request showcase. Nejmenší úkol ze seznamu a
jediný bez jakékoli vazby na build pipeline nebo palety, proto jde první.

**Kontext z plánu:**

Každá stránka v `dist/` (i v dev) vrací na `/favicon.ico` 404. Je to
předexistující stav zjištěný při závěrečném měření frontend-perf plánu
(2026-09-28), jediný neúspěšný request při průchodu showcase. Prohlížeč
zkouší `/favicon.ico` od kořene domény, na GitHub Pages tedy mimo podcestu
`/kostra-css/`. Zadání: přidat malou SVG ikonu jako inline data URI
`<link rel="icon">` do entry HTML všech stránek (bez dalšího souboru a
requestu), nebo soubor v `public/` kopírovaný do `dist/` s relativním
odkazem.

**Současný stav:**

- Žádný z pěti entry HTML (`src/client/index.html`,
  `src/client/pages/{html,preact,plugins,palettes}/index.html`) nemá
  `<link rel="icon">`; `public/` obsahuje jen `kostra.css`
  (ověřeno grepem `rel="icon"|favicon` přes `src/`, `scripts/`, `public/`).
- Předrender `/preact` a odstranění `styles.css` linku dělá `transformEntry()`
  v `scripts/build.ts`; `<head>` jinak prochází Bun HTML loaderem beze změny.
- Nebundlované dokumenty (`src/client/plugins/theme-toggle/example.html`,
  `src/client/pages/palettes/preview.html`) favicon také nemají; závěrečné
  měření předchozího rozpisu je do průchodu showcase zahrnulo.

**Implementace:**

- [ ] Navrhnout malou SVG ikonu (tokeny palety nejsou v data URI dostupné,
      takže jednoduchý monochromatický glyf, který funguje na světlém i
      tmavém pozadí karty prohlížeče).
- [ ] Vložit `<link rel="icon" href="data:image/svg+xml,…">` do `<head>`
      všech pěti entry HTML a obou nebundlovaných dokumentů
      (`src/client/plugins/theme-toggle/example.html`,
      `src/client/pages/palettes/preview.html`). Data URI znamená nula
      dalších requestů a stejné chování v dev i v `dist/`.
- [ ] Ověřit, že Bun HTML loader nechá data URI v `<link rel="icon">` beze
      změny (nezkusí ho bundlovat jako asset). Pokud ne, přejít na soubor
      v `public/` kopírovaný v kroku 5 `scripts/build.ts` vedle `kostra.css`
      s relativním odkazem (`./favicon.svg` / `../favicon.svg`) a route
      v `src/server.ts`.
- [ ] Rozhodnutí o vizuálu ikony je na maintainerovi; první verze může být
      záměrně minimalistická a jde ji později vyměnit bez dopadu na strukturu.

**Dotčené části codebase:**

- `src/client/index.html`
- `src/client/pages/html/index.html`, `src/client/pages/preact/index.html`,
  `src/client/pages/plugins/index.html`, `src/client/pages/palettes/index.html`
- `src/client/plugins/theme-toggle/example.html`,
  `src/client/pages/palettes/preview.html`
- případně `scripts/build.ts` (krok 5) a `src/server.ts`

**Závislosti:**

- Žádné.

**Blokující prvky:**

- Žádné známé (volba vizuálu ikony je na maintainerovi, ale neblokuje
  strukturu řešení).

**Ověření dokončení:**

- [ ] Průchod `/`, `/html/`, `/preact/`, `/plugins/`, `/palettes/`,
      `/plugins/theme-toggle/example.html` a
      `/palettes/{default,monochrome}/preview.html` nad `dist/` (např.
      `bunx serve dist`) nemá žádný request s 404.
- [ ] Totéž na `bun run dev`.
- [ ] `bun test` a `bun run build` procházejí; skeleton test
      `server.ts wires every showcase route` prochází i po případné nové
      route.

**Výsledek:**

Každá stránka i nebundlovaný dokument showcase má ikonu a průchod webem
neobsahuje žádný neúspěšný request.

---

<a id="task-002-minifikovana-kopie-design-systemu-pro-buildnute-stranky"></a>

## [ ] TASK-002: Minifikovaná kopie design systému pro buildnuté stránky

Vrátí první návštěvě stránky velikost, kterou měla před sdílením
`kostra.css`, aniž by se ztratil čitelný distributable ke stažení. Jediný
úkol s předem změřeným přínosem: `/` 10,3 KB → ≈ 5,5 KB gzip.

**Kontext z plánu:**

Frontend-perf plán (`UPDATE_FRONT.md`, dokončený 2026-09-28) počítal s tím,
že stránky budou linkovat právě distributable `kostra.css`, a velikost
neřešil. Závěrečné měření ukázalo: sdílený `dist/kostra.css` je čitelný
soubor s komentáři, 28,2 KB raw / 8,1 KB gzip. Dřív se design systém
bundloval minifikovaně (≈ 3,2–3,7 KB gzip v každém page chunku). Cache mezi
stránkami proto v součtu CSS za navigaci ušetří málo (12,3 KB vs. 12,9 KB
gzip) a první návštěva jedné stránky je dražší: `/` 10,3 KB gzip místo
5,5 KB. Hrubé odstranění komentářů a whitespace z `kostra.css` dávalo při
tom měření ≈ 13,3 KB raw / 3,2 KB gzip (měřeno mimo repo, prototyp musí
číslo zreprodukovat). Zadání: rozhodnout (a) ponechat čitelný soubor jako
součást pitche, nebo (b) linkovat ze stránek minifikovanou kopii (např.
`dist/kostra.min.css`) a `kostra.css` nechat ke stažení; při (b) použít
minifikátor, který nesahá na `light-dark()`, a ověřit shodu vypočtených
stylů.

**Současný stav:**

- Krok 5 `scripts/build.ts` kopíruje `public/kostra.css` do `dist/kostra.css`
  a vkládá `<link rel="stylesheet" href="./kostra.css">` (resp.
  `../kostra.css`) před první `<style>`/stylesheet `<link>` v `<head>` každé
  stránky. Následná kontrola hlídá, že žádný `chunk-*.css` neobsahuje
  `@layer kostra{` ani `.dot--connecting`.
- `dist/kostra.css` = 28 162 B raw / 8 110 B gzip (ověřeno 2026-09-28).
  `dist/index.html` = 6 118 B raw / 2 200 B gzip.
- `Bun.build` s `minify: true` (dnes na ř. 103 `scripts/build.ts` pro page
  chunky) nelze pro `kostra.css` použít: downleveluje `light-dark()`.
  Žádný jiný CSS minifikátor není v závislostech (`package.json` má jen
  `preact`, `preact-render-to-string`, `@types/bun`; skeleton test hlídá,
  že `dependencies` je přesně `["preact"]`).
- Nebundlované dokumenty linkují neminifikovaný soubor dál:
  `src/client/plugins/theme-toggle/example.html` ř. 33 → `../../kostra.css`
  (v `dist/` je to `dist/kostra.css`), palette previews
  (`src/client/pages/palettes/preview.html` ř. 24) → vlastní
  `palettes/<id>/kostra.css`. Dokud `/plugins` vkládá example přes
  `<iframe>`, první návštěva `/plugins` stáhne minifikovanou i
  neminifikovanou kopii.
- `tests/cascade.test.ts` čte `public/kostra.css` (`CORE_CSS`, ř. 44 a 459);
  minifikovanou kopii nic netestuje. CI spouští `bun test` před
  `bun run build`.
- Odkaz ke stažení na `/`: `src/client/index.html` ř. 100
  `<a href="./kostra.css" download>`.

**Implementace:**

- [ ] Rozhodnout: (a) ponechat čitelný `kostra.css` jako linkovaný soubor
      (součást pitche: návštěvník si stáhne přesně to, co stránky používají),
      nebo (b) stránky linkují `dist/kostra.min.css` a `dist/kostra.css`
      zůstává ke stažení. Doporučení: (b), protože čitelnost distributable
      zůstane zachovaná (soubor v `dist/` zůstává a je odkazovaný z `/`) a
      bajtový rozdíl je největší právě na první návštěvě.
- [ ] Při (a): zapsat důvod do hlavičky `scripts/build.ts` (krok 5) a do
      `AGENTS.md` („Production is static“), úkol tím končí.
- [ ] Při (b): vlastní minifikace v `scripts/build.ts` — strip komentářů
      (kromě zónových markerů `/* kostra:palette-begin */`,
      `/* kostra:palette-end */` a řádku manifestu `/* kostra palette: … */`,
      které skill při re-vendoru hledá; rozhodnout, zda je v min kopii
      ponechat, nebo je vědomě vypustit s poznámkou, že min kopie není
      vendorovatelný artefakt), sloučení whitespace, žádná změna hodnot.
      Nesahat na `light-dark()`, `color-mix()`, data URI ani na `@layer`
      statement.
- [ ] Při (b): krok 5 linkuje `kostra.min.css`; kontrola „design systém
      není v chunku“ zůstává. Zvážit, zda `example.html` má také linkovat
      min kopii (dnes linkuje `../../kostra.css`, což je zároveň cesta ve
      skill layoutu, kde žádná min kopie není — proto spíš ne; viz
      [TASK-003: Rozhodnutí o iframe workaroundu theme-toggle na /plugins](#task-003-rozhodnuti-o-iframe-workaroundu-theme-toggle-na-plugins)).
- [ ] Při (b): doplnit test, že min kopie je funkčně shodná: buď rozšířit
      `tests/cascade.test.ts` o běh nad `dist/kostra.min.css` (vyžaduje
      build před testem, což CI dnes dělá v opačném pořadí), nebo levnější
      strukturální test ve `tests/skeleton.test.ts` (min kopie po odstranění
      whitespace a komentářů z originálu je bajtově shodná, obsahuje stejný
      počet `light-dark(` a stejný `@layer` statement).
- [ ] Při (b): aktualizovat `AGENTS.md` (odstavce o sdíleném `kostra.css`
      a „What ships vs. what doesn't“) a hlavičku `scripts/build.ts`; odkaz
      „download `kostra.css`“ na `/` musí dál mířit na čitelný soubor.
- [ ] Změřit znovu první návštěvu každé stránky a navigaci (postup:
      statický server nad `dist/`, např. `bunx serve dist`, DevTools
      Network s vypnutou cache, součet přenesených bajtů gzip a počet
      requestů; výchozí čísla jsou v Summary výše) a čísla zapsat sem do
      `Současný stav` po dokončení.

**Dotčené části codebase:**

- `scripts/build.ts` (krok 5, hlavička)
- `AGENTS.md`
- `tests/skeleton.test.ts` nebo `tests/cascade.test.ts`
- `src/client/index.html` (kontrola odkazu ke stažení)

**Závislosti:**

- Rozhodnutí maintainera (a)/(b); práce může začít prototypem minifikace a
  měřením, rozhodnutí se pak dělá nad čísly.

**Související úkoly:**

- [TASK-003: Rozhodnutí o iframe workaroundu theme-toggle na /plugins](#task-003-rozhodnuti-o-iframe-workaroundu-theme-toggle-na-plugins)
  — dokud iframe zůstává, `/plugins` stahuje obě kopie.

**Blokující prvky:**

- Chybí rozhodnutí (a)/(b). Dopad: bez něj se buď nic nemění, nebo se
  přidává soubor navíc. Odblokování: udělat prototyp stripu, změřit gzip
  min kopie a první návštěvu `/`, předložit obě čísla vedle sebe.
- Kaskádová sonda netestuje `dist/`. Dopad: chybný strip (např. poškozený
  `@layer` statement nebo data URI) by prošel testy a rozbil web.
  Odblokování: strukturální test v `tests/skeleton.test.ts` popsaný výše
  plus vizuální průchod.

**Ověření dokončení:**

- [ ] Při (a): důvod je zapsaný v `scripts/build.ts` a `AGENTS.md`.
- [ ] Při (b): první návštěva `/` ≤ ~6 KB gzip (HTML + linkované CSS),
      `dist/kostra.min.css` neobsahuje `--buncss-` a obsahuje stejný počet
      `light-dark(` jako `dist/kostra.css`.
- [ ] Při (b): `/`, `/html/`, `/preact/`, `/plugins/`, `/palettes/` nad
      `dist/` vypadají ve světlém i tmavém `prefers-color-scheme` stejně
      jako před změnou (vizuální průchod, bez chyb v konzoli).
- [ ] `CASCADE_REQUIRED=1 bun test` a `bun run build` procházejí; dvojí
      `bun run build` nevytvoří diff v trackovaných souborech.

**Výsledek:**

Je zapsané rozhodnutí o velikosti design-system souboru na stránkách. Při
variantě (b) stránky linkují minifikovanou kopii s nativním `light-dark()`,
čitelný `kostra.css` zůstává ke stažení a dokumentace odpovídá.

---

<a id="task-003-rozhodnuti-o-iframe-workaroundu-theme-toggle-na-plugins"></a>

## [ ] TASK-003: Rozhodnutí o iframe workaroundu theme-toggle na /plugins

Uzavře otázku, kterou si `scripts/build.ts` sám klade v komentáři u kroku 6:
jestli je po přechodu stránek na nativní `light-dark()` iframe pro demo
`theme-toggle` ještě potřeba. Výsledkem je buď jednodušší stránka, nebo
zdokumentovaný důvod, proč iframe zůstává.

**Kontext z plánu:**

Demo `theme-toggle` na `/plugins` běží v `<iframe>` nad nebundlovanými
soubory, protože Bun v bundlovaných chuncích downleveluje `light-dark()` na
polyfill `--buncss-*`, který ignoruje `color-scheme`. Od sdílení
`kostra.css` (frontend-perf plán, 2026-09-28) dostávají buildnuté stránky
design systém nebundlovaný a inline `<style>` Bun nepřepisuje, takže
`light-dark()` je na stránkách nativní. Iframe možná už není potřeba; otázka
vznikla jako blokující prvek při zavádění sdíleného `kostra.css` („zda po
přechodu na nativní `light-dark()` zjednodušit iframe workaround“). Zadání:
prototyp dema inline na stránce (plugin CSS jako inline `<style>` nebo přes
bundlovaný chunk), ověřit přepínání v obou `prefers-color-scheme`, vyřešit
rozsah (`example.html` je „document switch“ s `data-theme` na `<html>`,
inline by přepnul celou stránku; plugin má i subtree variantu `[data-theme]`
ostrov) a podle výsledku iframe odstranit, nebo důvod zapsat.

**Současný stav:**

- `src/client/pages/plugins/index.html` ř. 21–26 vysvětluje, proč
  `theme-toggle/plugin.css` není linkovaný (bundler by downleveloval
  `light-dark()`), a ř. 1159–1164 vkládá `../plugins/theme-toggle/example.html`
  přes `<iframe class="ds-frame">`; průvodní text (ř. 1165+) iframe
  obhajuje dvěma důvody: toggle působí na dokument a stránka je bundlovaná.
- Krok 6 `scripts/build.ts` (komentář ř. 194–196) kopíruje `example.html`,
  `plugin.css` a `.claude/skills/kostra-css/palettes/default/toggle-patch.css`
  raw do `dist/`; `src/server.ts` ř. 42–64 má pro stejné tři cesty routes
  s komentářem stejného znění.
- `src/client/plugins/theme-toggle/plugin.css` `light-dark()` v pravidlech
  nepoužívá (dvě zmínky na ř. 8 a 46 jsou jen v komentářích) — jen
  `:root[data-theme]` (dokument) a `[data-theme]` (ostrov) nastavují
  `color-scheme`. Tokeny, které přepíná, žijí v nebundlovaném `kostra.css`
  (v `dist/` na všech stránkách). Ostrovní variantu testuje
  `tests/cascade.test.ts` („a dark subtree island resolves the dark halves,
  and nests“).
- Druhý důvod z textu stránky („showcase page is bundled“) už pro tokeny
  neplatí. První důvod (dokumentový přepínač) platí dál: inline demo by
  přepnulo celou stránku `/plugins`, nebo by muselo použít ostrov.
- V `bun run dev` prochází `styles.css` Bun HTML loaderem, takže tam je
  `light-dark()` polyfill a inline demo by v dev nefungovalo.
- Známý gap zapsaný na stránce (ř. ~1239) a v `docs/palette-system.md` §8:
  `toggle-patch.css` je `:root`-scoped, takže `<select>` uvnitř
  `data-theme` ostrova si nechá chevron dokumentu.

**Implementace:**

- [ ] Prototyp na buildnuté stránce: sekce theme-toggle s ostrovem
      (`<div data-theme="…">` s vlastním přepínačem) místo iframe; plugin
      CSS jako inline `<style>` (Bun inline `<style>` nepřepisuje) nebo
      přidat `theme-toggle/plugin.css` mezi linkované plugin CSS (projde
      bundlerem, ale `light-dark()` v pravidlech neobsahuje, takže by mělo
      přežít beze změny — ověřit v chunku).
- [ ] Ověřit v obou `prefers-color-scheme`, že přepnutí `data-theme` na
      ostrově mění vypočtené barvy (`getComputedStyle`), včetně chevronu
      `<select>` (patch je `:root`-scoped, ostrov si ho nepřevezme; inline
      demo by tento known gap zviditelnilo).
- [ ] Vyřešit dev/prod rozdíl: buď demo v dev nechat v iframe a v buildu
      inline (dvě cesty, více kódu), nebo iframe ponechat všude a otázku
      uzavřít zápisem důvodu.
- [ ] Podle výsledku: (i) iframe odstranit — upravit sekci na stránce,
      krok 6 `scripts/build.ts` (example.html a plugin.css se už nekopírují,
      pokud je nic nelinkuje; `toggle-patch.css` zůstává, dokud ho linkuje
      example), routes v `src/server.ts` a test `server.ts wires every
      showcase route`, odstavec o raw souborech v `AGENTS.md` („Routes“);
      nebo (ii) iframe ponechat — přepsat komentář na ř. 21–26 a text u
      iframe tak, aby uváděly dnes platný důvod (dokumentový přepínač + dev
      polyfill), a odstranit větu „whether the iframe is still needed is a
      NEXT.md follow-up“ z `scripts/build.ts`.

**Dotčené části codebase:**

- `src/client/pages/plugins/index.html`
- `scripts/build.ts` (krok 6, hlavička)
- `src/server.ts`
- `AGENTS.md`
- `tests/skeleton.test.ts` (route test) při variantě (i)

**Závislosti:**

- Žádné.

**Související úkoly:**

- [TASK-002: Minifikovaná kopie design systému pro buildnuté stránky](#task-002-minifikovana-kopie-design-systemu-pro-buildnute-stranky)
  — iframe linkuje neminifikovaný `kostra.css`; jeho odstranění je
  podmínkou, aby se úspora z minifikace projevila i na `/plugins`.

**Blokující prvky:**

- Dev server bundluje `styles.css`, takže inline demo v `bun run dev`
  nefunguje. Dopad: dev a prod by se lišily. Odblokování: prototyp
  rozhodne; pokud je jediná cesta dvojí implementace, doporučená varianta
  je (ii) iframe ponechat a důvod zapsat.
- Dokumentový přepínač vs. ostrov: inline demo musí být ostrov, což je jiný
  příběh než ten, který sekce dnes vypráví (přepínač celého dokumentu).
  Dopad: text sekce se přepisuje v obou variantách.

**Ověření dokončení:**

- [ ] Demo theme-toggle na `/plugins` přepíná schéma ve světlém i tmavém
      systémovém režimu na `bun run dev` i nad `dist/`.
- [ ] Komentáře v `scripts/build.ts`, `src/server.ts` a
      `src/client/pages/plugins/index.html` neobsahují už otevřenou otázku
      a uvádějí platný důvod pro zvolenou variantu.
- [ ] `CASCADE_REQUIRED=1 bun test` a `bun run build` procházejí.

**Výsledek:**

Buď `/plugins` ukazuje theme-toggle bez iframe a build/dev server nenesou
raw kopie, které nic nelinkuje, nebo iframe zůstává a všechny tři komentáře
říkají proč. Otázka z kroku 6 `scripts/build.ts` neexistuje.

---

<a id="task-004-navrh-hodnot-a-podklady-pro-rozhodnuti-o-palete-default-2"></a>

## [ ] TASK-004: Návrh hodnot a podklady pro rozhodnutí o paletě default @2

Připraví vše, co maintainer potřebuje k rozhodnutí o `default @2`: konkrétní
kandidátní hodnoty, spočtený kontrast a L\*, a náhled v obou módech.
Samotné vydání je oddělené v
[TASK-005: Vydání palety default @2 nebo zapsání rozhodnutí odchylky ponechat](#task-005-vydani-palety-default-2-nebo-zapsani-rozhodnuti-odchylky-ponechat),
protože bez rozhodnutí se shipnuté barvy měnit nesmí.

**Kontext z plánu:**

Paleta `default` (vzhled, který kostra shipuje od začátku) nesplňuje ve dvou
bodech vlastní kontrastní checklist pro palety. Při extrakci palety se
odchylky záměrně jen zdokumentovaly — oprava je vizuální změna už
shipnutého UI, a proto patří do samostatné verze `default @2` s vlastním
argumentem a explicitním souhlasem maintainera. Kontrastní cíle definuje
checklist generované palety v `docs/palette-system.md` §5 „Skill runtime
procedure“ (podsekce „The generated-palette path“, body §5.3/§5.4).

Dvě odchylky `default @1` (zdroj: `src/client/palettes/default/README.md`,
sekce „Contrast“ a odstavec „Two honest caveats“):

1. **Tmavé hairliny pod cílem ≥ 1.5:** `--border` v tmavém módu `#2a2f37`
   má kontrast 1.41 na `--background` a 1.32 na `--card` (světlý mód 1.53 /
   1.62 je v pořádku). `--border-soft` (1.23 / 1.29) je pod cílem záměrně —
   je to „šeptací“ dělicí linka, neopravuje se.
2. **Stavová trojice oddělená jen odstínem, ne světlostí:** L\* 39.5 / 46.9 /
   45.9 (světlý) a 57.2 / 79.2 / 80.7 (tmavý) pro destructive / success /
   warning; success (`#16803c` / `#4ade80`) a warning (`#a15c00` / `#fbbf24`)
   jsou si v obou módech do ~1 L\*. Kdo nevidí odstín, nerozliší `.dot--ok`
   od `.dot--connecting`. Paleta `monochrome` ukazuje, že omezení splnit jde
   (min. L\* rozestup stavové trojice 6.9).

Odblokování rozhodnutí = předložit maintainerovi varianty (a) `@2` s opravou
obou odchylek, (b) jen hairliny, (c) odchylky trvale ponechat jako vlastnost
`default` identity, s náhledem navržených hodnot v obou módech.

**Současný stav:**

- `src/client/palettes/default/palette.css`: `--background:
  light-dark(#f4f4f2, #0e1014)` (ř. 6), `--card: light-dark(#fbfbfa,
  #15181d)` (ř. 8), `--destructive: light-dark(#b42318, #ef5350)` (ř. 20),
  `--border: light-dark(#c8c8c2, #2a2f37)` (ř. 22), `--input: var(--border)`
  (ř. 23), `--success: light-dark(#16803c, #4ade80)` (ř. 27), `--warning:
  light-dark(#a15c00, #fbbf24)` (ř. 28), `--border-soft: light-dark(#deded9,
  #232830)` (ř. 29), `--border-strong: light-dark(#8f928a, #3f4651)` (ř. 30).
- Referenční rozestup: `src/client/palettes/monochrome/palette.css`
  `--destructive: light-dark(#6f1d16, #d97b6e)`, `--success:
  light-dark(#2f6042, #79b490)`, `--warning: light-dark(#8a6209, #e0c274)`.
- V repu není kalkulačka kontrastu ani L\* (grep `luminance|contrast` přes
  `tools/` a `scripts/` nic nevrací); tabulka v README vznikla mimo repo.
- Dev server umí paletu zobrazit z pracovní kopie:
  `/palettes/:id/preview.html` + `/palettes/:id/kostra.css` (`src/server.ts`
  ř. 70–81) splicuje `src/client/styles.css` s aktuální zónou palety za
  běhu, takže náhled kandidáta nevyžaduje build. `paletteZones` se plní při
  startu serveru z `collectPalettes()`, tj. z každého adresáře pod
  `src/client/palettes/` — dočasná paleta pod jiným `id` vyžaduje restart
  dev serveru a před `bun test` / `bun run build` musí zmizet (skeleton
  test porovnává skill strom a `catalog.md` s regenerací).
- `tools/` obsahuje jen opt-in helpery pro stroj, který showcase hostuje
  (`install-git-hooks.sh`, `rebuild-dist.sh`, popis v `tools/README.md`);
  `scripts/` jsou build kroky zapojené do `package.json` a běžící i v CI.

**Implementace:**

- [ ] Napsat malý skript (WCAG 2.x relativní luminance + kontrast, CIE L\*)
      nad `palette.css` dané palety, který vypíše tabulku ve tvaru sekce
      „Contrast“ z README. Umístění: `tools/` (opt-in helper, doplnit do
      `tools/README.md`) nebo scratchpad; do `scripts/` jen pokud se má
      stát součástí `build:palettes` validace (rozhodnutí mimo tento úkol).
- [ ] Ověřit skriptem, že reprodukuje čísla z README `default @1`
      a `monochrome @1` (kontrola kalkulačky před návrhem hodnot).
- [ ] Kandidát pro variantu (b) „jen hairliny“: nový tmavý `--border` s
      kontrastem ≥ 1.5 na `#0e1014` i `#15181d`, přitom viditelně slabší
      než `--border-strong` `#3f4651`; zkontrolovat i `--input` (= `--border`)
      a tmavý `--border-soft` `#232830`, který musí zůstat pod ním.
- [ ] Kandidát pro variantu (a) navíc: `--success` a/nebo `--warning`
      v obou módech tak, aby se trojice lišila světlostí (rozestup ≥ ~6 L\*
      jako `monochrome`), text na `--background` ≥ 4.5 a odstín zůstal
      rozpoznatelný jako zelená/oranžová (identita `default`).
- [ ] Náhled: dočasná paleta (např. `src/client/palettes/default-2/`
      nekomitovaná, nebo lokální editace `palette.css`, která se před
      commitem vrátí) zobrazená přes `/palettes/default-2/preview.html` na
      dev serveru ve světlém i tmavém módu; screenshoty `@1` vs. kandidát
      vedle sebe, včetně `.dot--ok`, `.dot--connecting` a `.dot--error`
      a hairlinů karet v tmavém módu.
- [ ] Sepsat podklad pro rozhodnutí (do tohoto úkolu, nová sekce
      „Podklady“): tabulka kontrastů a L\* pro `@1`, kandidát (b) a
      kandidát (a), odkazy na screenshoty, a doporučení.
- [ ] Získat rozhodnutí maintainera: (a) / (b) / (c) a zapsat ho sem.

**Dotčené části codebase:**

- `src/client/palettes/default/palette.css` (jen čtení a dočasný náhled)
- `src/client/palettes/default/README.md` (zdroj čísel `@1`)
- `src/client/palettes/monochrome/palette.css`, `README.md` (referenční
  rozestup)
- `tools/` (nový skript) a `tools/README.md`
- `src/server.ts` (existující routes `/palettes/:id/*` pro náhled)

**Závislosti:**

- Dev server (`bun run dev`) a prohlížeč pro náhled; žádné nové závislosti
  (skeleton test hlídá `dependencies` = `["preact"]`).

**Blokuje:**

- [TASK-005: Vydání palety default @2 nebo zapsání rozhodnutí odchylky ponechat](#task-005-vydani-palety-default-2-nebo-zapsani-rozhodnuti-odchylky-ponechat)

**Blokující prvky:**

- Žádné známé pro přípravu podkladů. Rozhodnutí samotné je na maintainerovi;
  dopad a odblokování jsou popsané v
  [TASK-005: Vydání palety default @2 nebo zapsání rozhodnutí odchylky ponechat](#task-005-vydani-palety-default-2-nebo-zapsani-rozhodnuti-odchylky-ponechat).

**Ověření dokončení:**

- [ ] Skript reprodukuje tabulku „Contrast“ z README `default @1`
      a `monochrome @1` na dvě desetinná místa.
- [ ] Pro kandidáta (b) i (a) existují konkrétní hex hodnoty se spočteným
      kontrastem/L\* splňujícím cíle výše.
- [ ] Existují screenshoty `@1` vs. kandidát v obou módech.
- [ ] Rozhodnutí maintainera (a/b/c) je zapsané v tomto úkolu.
- [ ] Pracovní strom neobsahuje dočasnou paletu ani editaci zóny; `bun test`
      prochází.

**Výsledek:**

Maintainer má v ruce konkrétní hodnoty, čísla a náhledy pro tři varianty a
rozhodl.
[TASK-005: Vydání palety default @2 nebo zapsání rozhodnutí odchylky ponechat](#task-005-vydani-palety-default-2-nebo-zapsani-rozhodnuti-odchylky-ponechat)
může začít bez dalšího hledání.

---

<a id="task-005-vydani-palety-default-2-nebo-zapsani-rozhodnuti-odchylky-ponechat"></a>

## [ ] TASK-005: Vydání palety default @2 nebo zapsání rozhodnutí odchylky ponechat

Provede rozhodnutí z
[TASK-004: Návrh hodnot a podklady pro rozhodnutí o paletě default @2](#task-004-navrh-hodnot-a-podklady-pro-rozhodnuti-o-palete-default-2).
Buď se vydá `default @2` (vizuální změna shipnutého UI, explicitně
pojmenovaná v commitu), nebo se v README palety zapíše konečné rozhodnutí
odchylky ponechat. V obou případech zmizí otevřená otázka „kandidát na
`default @2`“.

**Kontext z plánu:**

Odchylky a varianty (a)/(b)/(c) jsou popsané v
[TASK-004: Návrh hodnot a podklady pro rozhodnutí o paletě default @2](#task-004-navrh-hodnot-a-podklady-pro-rozhodnuti-o-palete-default-2).
Verzování palet a re-vendor politika: `docs/palette-system.md` §7
„Freshness & re-vendoring“ a rozhodnutí 11 a 14 v §10 „Decision log“;
shrnutí pravidel v `AGENTS.md`, sekce „Palettes“: verze palety je monotónní
integer ve frontmatteru `README.md`, `public/kostra.css` a skill vždy nesou
bundlovanou verzi `default`, konzumenti s `origin: bundled` dostanou při
re-vendoru jen zmínku o novější verzi. Zadání při vydání `@2`: zvednout
tmavý `--border` tak, aby kontrast na `--background` i `--card` byl ≥ 1.5 a
`--border-strong` zůstal viditelně silnější; při (a) navíc přeladit
`--success` a/nebo `--warning` v obou módech (rozestup ≥ ~6 L\*, text na
`--background` ≥ 4.5); zvednout verzi, přepočítat kontrastní tabulku,
přepsat sekci s odchylkami, `bun run build`, aktualizovat texty se
`default @1`, vizuální změnu v commitu explicitně pojmenovat (disciplína
zamrzlého core — shipnuté UI se mění vědomě).

**Současný stav:**

- `src/client/palettes/default/README.md` má `version: 1` (frontmatter
  ř. 4), tabulku kontrastů s tučnými 1.41 / 1.32 (ř. 64–65) a odstavec
  „Two honest caveats“ (ř. 71–84), který říká, že oprava „belongs in a
  `default @2` with its own argument“.
- Zóna v `src/client/styles.css` (ř. 86) nese manifest
  `/* kostra palette: default @1 · origin: bundled */`; `bun run build`
  (přes `build:palettes`) ji přegeneruje z `palette.css` a synchronizuje
  `public/kostra.css`, `.claude/skills/kostra-css/kostra.css`,
  `.claude/skills/kostra-css/palettes/` (`palette.css`, `README.md`,
  `toggle-patch.css`, `catalog.md`, `TOKENS.md`). Skeleton testy hlídají,
  že skill strom i zóna jsou přesná regenerace.
- **`tests/skeleton.test.ts` ř. 140–144 natvrdo očekává** `manifest[1] ===
  "default"`, `manifest[2] === "1"`, `manifest[3] === "bundled"` s
  komentářem „The distributable and the skill's bundled copy always carry
  default @1“. Při vydání `@2` se test musí změnit ve stejném commitu
  (ověřeno grepem 2026-09-28; jiné natvrdo zapsané hex hodnoty `@1` v
  testech nebyly hledány).
- Texty zmiňující `default @1` jako shipovanou verzi mimo generované
  soubory (grep 2026-09-28): `src/client/palettes/default/README.md`
  (ř. 21, 36), `src/client/pages/palettes/index.html` (ř. 111),
  `src/client/pages/plugins/index.html` (ř. 1239),
  `src/client/plugins/theme-toggle/README.md` (ř. 30, 42),
  `docs/palette-system.md` (ř. 332, 462), `AGENTS.md` (ř. 248, 268, 349),
  `.claude/skills/kostra-css/SKILL.md` (ř. 398, 512). Generované kopie
  (`.claude/skills/kostra-css/palettes/default/*`, `kostra.css`,
  `plugins/theme-toggle/README.md`, `public/kostra.css`) přepíše build.
- `.agents/skills/kostra-css/` je druhá, gitem trackovaná kopie skillu,
  kterou build nesynchronizuje a která nese `default @1` — řeší
  [TASK-006: Synchronizace nebo odstranění Codex mirroru skillu v .agents/](#task-006-synchronizace-nebo-odstraneni-codex-mirroru-skillu-v-agents).

**Implementace:**

- [ ] Při (c): přepsat odstavec „Two honest caveats“ v
      `src/client/palettes/default/README.md` tak, aby zaznamenal konečné
      rozhodnutí a důvod (odchylky jsou součást identity `default`), spustit
      `bun run build:palettes` (README se kopíruje do skillu) a úkol uzavřít.
- [ ] Při (a)/(b): zapsat hodnoty z
      [TASK-004: Návrh hodnot a podklady pro rozhodnutí o paletě default @2](#task-004-navrh-hodnot-a-podklady-pro-rozhodnuti-o-palete-default-2)
      do `src/client/palettes/default/palette.css` (jen hodnoty, názvy
      tokenů se nemění); při (b) jen tmavý `--border`, při (a) navíc
      `--success` a/nebo `--warning`.
- [ ] Zvednout `version: 1` → `2` ve frontmatteru README, přepočítat
      tabulku „Contrast“ skriptem z
      [TASK-004: Návrh hodnot a podklady pro rozhodnutí o paletě default @2](#task-004-navrh-hodnot-a-podklady-pro-rozhodnuti-o-palete-default-2),
      přepsat „Two honest caveats“ (při (b) zůstává jedna odchylka — stavová
      trojice — a musí zůstat zapsaná).
- [ ] Upravit `tests/skeleton.test.ts` ř. 140–144 (očekávaná verze
      manifestu `"2"` a komentář) ve stejném commitu.
- [ ] `bun run build`: nová zóna se splicuje do `src/client/styles.css`
      a synchronizuje do `public/kostra.css` a skillu včetně
      `palettes/catalog.md` (sloupec `v`) a `toggle-patch.css` (mění se jen
      při změně `--select-chevron-color`, tedy v (a)/(b) ne).
- [ ] Aktualizovat negenerované texty se `default @1` (seznam výše) na `@2`,
      kde označují shipovanou verzi; příklady manifestu v `AGENTS.md`
      a `SKILL.md` posoudit jednotlivě (některé jsou ilustrace formátu, ne
      tvrzení o aktuální verzi).
- [ ] Commit pojmenovat jako vědomou vizuální změnu shipnutého UI
      (disciplína zamrzlého core), s odkazem na rozhodnutí v
      [TASK-004: Návrh hodnot a podklady pro rozhodnutí o paletě default @2](#task-004-navrh-hodnot-a-podklady-pro-rozhodnuti-o-palete-default-2).

**Dotčené části codebase:**

- `src/client/palettes/default/palette.css`
- `src/client/palettes/default/README.md`
- `src/client/styles.css` (generovaná zóna, needitovat ručně)
- `public/kostra.css`, `.claude/skills/kostra-css/kostra.css`
- `.claude/skills/kostra-css/palettes/` (generované)
- `.claude/skills/kostra-css/SKILL.md`, `AGENTS.md`,
  `docs/palette-system.md`, `src/client/pages/palettes/index.html`,
  `src/client/pages/plugins/index.html`,
  `src/client/plugins/theme-toggle/README.md`
- `tests/skeleton.test.ts` (ř. 140–144 — očekávaná verze manifestu),
  `tests/cascade.test.ts` (běží, needituje se, pokud nekóduje konkrétní
  hodnoty `@1` — ověřit grepem hex hodnot)

**Závislosti:**

- Vyžaduje dokončení
  [TASK-004: Návrh hodnot a podklady pro rozhodnutí o paletě default @2](#task-004-navrh-hodnot-a-podklady-pro-rozhodnuti-o-palete-default-2)
  včetně zapsaného rozhodnutí.
- Bun ≥ 1.4 pro kaskádovou sondu.

**Související úkoly:**

- [TASK-006: Synchronizace nebo odstranění Codex mirroru skillu v .agents/](#task-006-synchronizace-nebo-odstraneni-codex-mirroru-skillu-v-agents)
  — měl by být rozhodnutý před vydáním `@2`, jinak mirror ponese `@1`.

**Blokující prvky:**

- Chybí rozhodnutí maintainera. Dopad: bez něj nelze měnit shipnuté barvy
  (změna vzhledu všech konzumentů s `origin: bundled` při příštím
  re-vendoru — dostanou zmínku o novější verzi, ne tiché přepsání).
  Odblokování:
  [TASK-004: Návrh hodnot a podklady pro rozhodnutí o paletě default @2](#task-004-navrh-hodnot-a-podklady-pro-rozhodnuti-o-palete-default-2).
- Skeleton test kóduje verzi `1` natvrdo. Dopad: vydání `@2` bez úpravy
  testu shodí `bun test`. Odblokování: krok v Implementaci výše.

**Ověření dokončení:**

- [ ] Rozhodnutí maintainera je zapsané v `src/client/palettes/default/README.md`.
- [ ] Při (a)/(b): tmavý `--border` má kontrast ≥ 1.5 na `--background`
      i `--card`; tabulka v README odpovídá výstupu skriptu.
- [ ] Při (a): stavová trojice je oddělená světlostí (≥ ~6 L\*) v obou
      módech a text success/warning/destructive na `--background` má ≥ 4.5.
- [ ] Manifest zóny v `src/client/styles.css` a `public/kostra.css` zní
      `default @2 · origin: bundled`; `catalog.md` uvádí `v` = 2.
- [ ] `grep -rn 'default @1'` mimo generované soubory a záměrné ilustrace
      formátu nic nevrací.
- [ ] `CASCADE_REQUIRED=1 bun test` prochází; dvojí `bun run build`
      nevytvoří diff.
- [ ] `/html`, `/preact`, `/plugins`, `/palettes` a
      `/palettes/default/preview.html` zkontrolované nad `dist/` ve světlém
      i tmavém módu.

**Výsledek:**

Buď je vydaná `default @2` bez (nebo s jednou vědomě ponechanou) kontrastní
odchylkou a všechny kopie i texty nesou verzi 2, nebo README palety `default`
nese konečné rozhodnutí odchylky ponechat. Otevřená otázka „kandidát na
`default @2`“ už v repu neexistuje.

---

<a id="task-006-synchronizace-nebo-odstraneni-codex-mirroru-skillu-v-agents"></a>

## [ ] TASK-006: Synchronizace nebo odstranění Codex mirroru skillu v .agents/

Rozhodne, co s druhou trackovanou kopií skillu `kostra-css`, kterou build
nesynchronizuje a která se už rozchází se zdrojem. Vyčleněno z blokátorů
vydání palety, protože je to samostatné rozhodnutí s vlastním dopadem
(každá změna `styles.css`, pluginu nebo palety mirror dál zastarává).

**Kontext z plánu:**

Původně zapsáno jako blokující prvek vydání `default @2`: „`.agents/skills/
kostra-css/` je trackovaná kopie skillu mimo build pipeline a už dnes je
zastaralá. Dopad: po vydání `@2` by nesla `@1` a dál by se rozcházela.
Odblokování: zjistit původ (git log) a buď ji zahrnout do
`build:css`/`build:palettes` syncu, nebo z repa odstranit; je to samostatné
rozhodnutí.“ Původ je zjištěný (viz Současný stav).

**Současný stav:**

- Commit `036324c` (2026-09-24, „Add Codex skill mirrors under
  .agents/skills“) přidal mirror skillů `kostra-css` (s plugin a palette
  katalogy), `domain-modeling`, `grilling`, `grill-me`,
  `improve-codebase-architecture` pro Codex; lokální `git-activity`
  a `source-command-log-session` jsou v `.gitignore`.
- `diff -rq .agents/skills/kostra-css .claude/skills/kostra-css` (2026-09-28)
  hlásí tři rozdíly: `kostra.css` (mirroru chybí blok
  `@media (prefers-reduced-motion: reduce) { .dot--connecting { animation:
  none } }` z commitu `7585c96`), `SKILL.md` (mirror má záměrně přepsané
  cesty `.claude/skills/` → `.Codex/skills/` na ř. 22, 588, 590) a
  `examples/status.html`.
- `scripts/build.ts`, `scripts/palettes.ts` ani `scripts/plugins.ts`
  o `.agents/` nevědí (`skillDir` v `scripts/palettes.ts` míří jen na
  `.claude/skills/kostra-css/palettes`); skeleton test sync invariant hlídá
  jen `public/kostra.css` a `.claude/skills/kostra-css/kostra.css`.
- Mirror nese `default @1` ve všech generovaných souborech (`kostra.css`
  ř. 86, `palettes/default/*`, `plugins/theme-toggle/README.md`).

**Implementace:**

- [ ] Rozhodnout s maintainerem: (a) mirror zahrnout do syncu — `build:css`
      kopíruje `kostra.css` i do `.agents/skills/kostra-css/`,
      `build:plugins` a `build:palettes` emitují subset i tam, `SKILL.md`
      se generuje z `.claude/` verze s náhradou cesty (`.Codex/skills/`
      místo `.claude/skills/`) a `examples/` se kopírují; skeleton sync
      invariant rozšířit o mirror; nebo (b) mirror z repa odstranit a do
      `AGENTS.md` / `CONTRIBUTING.md` zapsat, že Codex používá
      `.claude/skills/` přímo (nebo symlink), případně (c) ponechat jako
      ručně udržovaný a zapsat to jako vědomé rozhodnutí včetně toho, kdo
      a kdy ho obnovuje.
- [ ] Při (a): rozšířit `scripts/build.ts` / `scripts/palettes.ts` /
      `scripts/plugins.ts`, přidat kontrolu do `tests/skeleton.test.ts`,
      spustit `bun run build` a ověřit, že `diff -rq` je prázdný až na
      záměrnou náhradu cest v `SKILL.md`.
- [ ] Při (b): `git rm -r .agents/skills/kostra-css` (ostatní mirrory
      v `.agents/skills/` posoudit zvlášť — nejsou generované, netýká se
      jich build sync), upravit `.gitignore`, pokud na `.agents/` odkazuje,
      a zapsat důvod do commitu.
- [ ] V obou případech aktualizovat popis topologie v `AGENTS.md`
      („What ships vs. what doesn't“, „Plugins“ a „Palettes“ — Topology).

**Dotčené části codebase:**

- `.agents/skills/kostra-css/` (celý strom)
- `scripts/build.ts`, `scripts/palettes.ts`, `scripts/plugins.ts` při (a)
- `tests/skeleton.test.ts` při (a)
- `AGENTS.md`, `CONTRIBUTING.md`, `.gitignore`

**Závislosti:**

- Žádné technické. Rozhodnutí maintainera (a)/(b)/(c).

**Blokuje:**

- Částečně
  [TASK-005: Vydání palety default @2 nebo zapsání rozhodnutí odchylky ponechat](#task-005-vydani-palety-default-2-nebo-zapsani-rozhodnuti-odchylky-ponechat)
  — vydání `@2` bez tohoto rozhodnutí je možné, ale prohloubí rozchod
  mirroru.

**Blokující prvky:**

- Chybí rozhodnutí, zda Codex mirror vůbec má existovat. Dopad: bez něj
  každá změna designu mirror dál zastarává a Codex dostává jiný skill než
  Claude Code. Odblokování: předložit maintainerovi výstup `diff -rq`
  a tři varianty výše.

**Ověření dokončení:**

- [ ] Při (a): po `bun run build` je `diff -rq .agents/skills/kostra-css
      .claude/skills/kostra-css` prázdný až na `SKILL.md` s náhradou cest,
      a skeleton test drift hlídá.
- [ ] Při (b): `.agents/skills/kostra-css/` v repu neexistuje a `AGENTS.md`
      říká, jak Codex skill získá.
- [ ] Při (c): `AGENTS.md` uvádí, že mirror je ručně udržovaný, a kdo ho
      obnovuje.
- [ ] `bun test` a `bun run build` procházejí.

**Výsledek:**

Repo má buď jednu kopii skillu, nebo dvě, které build drží synchronizované
a test hlídá, nebo zapsané vědomé rozhodnutí o ručním mirroru. Otázka
„zastaralý `.agents/` mirror“ už není blokátorem vydání palety.
