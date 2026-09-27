# TODO: Výkonnostní úpravy frontendu (UPDATE_FRONT)

Implementační rozpis plánu [`UPDATE_FRONT.md`](./UPDATE_FRONT.md), jehož cílem
je zrychlit statický showcase nasazovaný na GitHub Pages. Týká se hlavně build
výstupu ze `scripts/build.ts` a z `src/client/styles.css` jen jedné animace.

## Summary

**Současný stav (ověřeno `bun run build` k 2026-09-27, Bun 1.4.0):**

- `Bun.build()` má pět HTML entrypointů: `/`, `/html`, `/preact`, `/plugins`,
  `/palettes`. Stránka `/palettes` přibyla až po sepsání plánu, takže čísla
  v `UPDATE_FRONT.md` jsou zastaralá.
- Design systém se bundluje do tří CSS chunků (velikosti se liší podle page
  chrome): `/` 14,1 KB, `/html` + `/preact` + `/palettes` 16,3 KB,
  `/plugins` 34,7 KB. Vedle nich je nehashovaný `dist/kostra.css` (28 KB).
- Čtyři JS chunky mají 0 B (`/`, `/html`, `/plugins`, `/palettes`), a přesto
  je stránky načítají přes `<script type="module" crossorigin>`.
- `/preact` má prázdný `#root` a vykreslí se až po spuštění JS chunku
  (36,8 KB raw). `main.tsx` volá `render()` přímo při importu modulu.
- `.dot--connecting` animuje `kostra-pulse` bez ohledu na
  `prefers-reduced-motion`.
- Z plánu zatím není implementováno nic.

**Plánovaný výsledek:** `/preact` se vykreslí bez JS, všechny stránky sdílejí
jeden cacheovatelný `kostra.css`, žádná stránka nenačítá prázdný skript a
pulzující tečka respektuje preferenci omezení pohybu.

**Předpoklady, omezení a blokující prvky:**

- **Stejné entry HTML používá dev server** (`src/server.ts` importuje
  `index.html` jako route). Úpravy entry HTML pro build proto nesmí změnit
  zdrojové soubory, jinak by dev server přišel o styly nebo o Preact runtime.
  Plán s tím počítá („z entry HTML před buildem vyjmout“), ale neříká jak.
  Řeší to [TASK-003: Předzpracování entry HTML před Bun.build](#task-003-predzpracovani-entry-html-pred-bun-build).
- **Bun downleveluje `light-dark()`** v bundlovaných chuncích na polyfill
  `--buncss-*`, který ignoruje `color-scheme`. Kvůli tomu dnes theme-toggle
  demo a palette previews běží nebundlované (iframe). Sdílený nebundlovaný
  `kostra.css` ([TASK-004](#task-004-sdileny-kostra-css-na-vsech-buildnutych-strankach))
  změní chování barevného schématu na všech stránkách z polyfillu na nativní
  `light-dark()`. Je potřeba to vizuálně ověřit.
- **Sync invariant** `src/client/styles.css == public/kostra.css ==
  .claude/skills/kostra-css/kostra.css` hlídá `tests/skeleton.test.ts`. Po
  změně `styles.css` je nutné spustit `bun run build:css`.
- **`preact-render-to-string` není v závislostech.** Přidání nové závislosti
  je součástí [TASK-006](#task-006-predrenderovani-preact-pri-buildu).
- GitHub Pages posílá `max-age=600` a komprimuje sám. HTTP hlavičky se
  ovlivnit nedají a hashované chunky zůstávají (viz pozn. u úkolu 2 plánu).

## Obsah

- [x] [TASK-001: prefers-reduced-motion pro kostra-pulse](#task-001-prefers-reduced-motion-pro-kostra-pulse)
- [x] [TASK-002: Odstranění prázdných JS chunků z buildu](#task-002-odstraneni-prazdnych-js-chunku-z-buildu)
- [x] [TASK-003: Předzpracování entry HTML před Bun.build](#task-003-predzpracovani-entry-html-pred-bun-build)
- [x] [TASK-004: Sdílený kostra.css na všech buildnutých stránkách](#task-004-sdileny-kostra-css-na-vsech-buildnutych-strankach)
- [x] [TASK-005: Oddělení komponenty Showcase od render volání](#task-005-oddeleni-komponenty-showcase-od-render-volani)
- [ ] [TASK-006: Předrenderování /preact při buildu](#task-006-predrenderovani-preact-pri-buildu)
- [ ] [TASK-007: Finální měření dist/ a aktualizace dokumentace](#task-007-finalni-mereni-dist-a-aktualizace-dokumentace)

**Implementační pořadí:** TASK-001 a TASK-002 jsou nezávislé a rychlé.
TASK-003 je společný základ pro TASK-004 a TASK-006. TASK-005 připravuje
TASK-006. TASK-007 uzavírá celou práci.

---

<a id="task-001-prefers-reduced-motion-pro-kostra-pulse"></a>

## [x] TASK-001: prefers-reduced-motion pro kostra-pulse

Pulzující `.dot--connecting` má respektovat systémovou preferenci omezení
pohybu. Je to jediná změna v samotném design systému, takže se propíše do
distributable, do skill kopie i do palette previews.

**Kontext z plánu:**
[`UPDATE_FRONT.md` → 4. `prefers-reduced-motion` pro `kostra-pulse`](./UPDATE_FRONT.md#task-4)

**Současný stav:**

- `src/client/styles.css` (sekce Status, přibližně ř. 823–849) obsahuje
  `.dot--connecting { background: var(--warning); animation: kostra-pulse 1s infinite; }`
  a `@keyframes kostra-pulse`. Obojí je uvnitř `@layer kostra`.
- Pluginy už mají zavedenou konvenci opačného směru:
  `@media (prefers-reduced-motion: reduce) { … animation: none; }`
  (`src/client/plugins/status-bar/plugin.css:116`,
  `src/client/plugins/tree/plugin.css:187`).
- `MAPPING.md:173` zmiňuje `.dot`/`.status` jen jako kostra extension a
  chování animace nedokumentuje.
- Animaci zmiňují hinty v `src/client/pages/html/index.html:481`,
  `src/client/pages/preact/main.tsx:476` a
  `.claude/skills/kostra-css/examples/status.html:16`.

**Implementace:**

- [x] Rozhodnout variantu (viz Blokující prvky): obalit přiřazení animace do
      `@media (prefers-reduced-motion: no-preference)` podle plánu, nebo
      použít konvenci pluginů `@media (prefers-reduced-motion: reduce) { animation: none }`.
- [x] Upravit pravidlo `.dot--connecting` v `src/client/styles.css`.
- [x] Spustit `bun run build:css`, který synchronizuje `public/kostra.css` a
      `.claude/skills/kostra-css/kostra.css`.
- [x] Doplnit do hintu sekce Status v obou showcase (`/html` a `/preact`,
      podle pravidla „update both showcases“ z `AGENTS.md`) poznámku, že
      pulz respektuje `prefers-reduced-motion`. Volitelně totéž v
      `.claude/skills/kostra-css/examples/status.html`.
- [x] `MAPPING.md` měnit jen v případě, že se chování třídy rozhodne
      dokumentovat. Dnes tam dokumentováno není.

**Dotčené části codebase:**

- `src/client/styles.css`
- `public/kostra.css`, `.claude/skills/kostra-css/kostra.css` (generováno přes `build:css`)
- `src/client/pages/html/index.html`, `src/client/pages/preact/main.tsx`
- `.claude/skills/kostra-css/examples/status.html` (volitelně)

**Závislosti:**

- Žádné.

**Blokuje:**

- Nic (nezávislý úkol). Ruční zásah do `main.tsx` je vhodné sladit s
  [TASK-005: Oddělení komponenty Showcase od render volání](#task-005-oddeleni-komponenty-showcase-od-render-volani),
  aby nevznikl konflikt v souboru.

**Blokující prvky:**

- **Rozhodnutí o variantě media query.** Plán navrhuje `no-preference`
  (animace je opt-in, bez podpory media query neběží). Pluginy používají
  `reduce` (animace je opt-out). Dopad: konzistence kódu v projektu.
  Doporučení: převzít konvenci pluginů, protože výsledek je v moderních
  prohlížečích stejný.

**Ověření dokončení:**

- [x] V `src/client/styles.css` je animace `.dot--connecting` podmíněná
      `prefers-reduced-motion`.
- [x] `bun test` prochází, včetně sync invariantu tří kopií `kostra.css`.
- [x] V prohlížeči s emulací `prefers-reduced-motion: reduce` tečka na `/html`
      nepulzuje, bez emulace pulzuje.
- [x] Palette preview `dist/palettes/<id>/kostra.css` po `bun run build`
      obsahuje stejnou úpravu (splice z `styles.css`).

**Výsledek:**
`kostra-pulse` běží jen tehdy, když uživatel nevyžaduje omezení pohybu. Všechny
tři kopie `kostra.css` jsou shodné.

---

<a id="task-002-odstraneni-prazdnych-js-chunku-z-buildu"></a>

## [x] TASK-002: Odstranění prázdných JS chunků z buildu

Build přestane nasazovat 0bajtové JS chunky a stránky přestanou posílat
requesty naprázdno.

**Kontext z plánu:**
[`UPDATE_FRONT.md` → 3. Odstranit prázdné JS chunky a jejich `<script>` tagy](./UPDATE_FRONT.md#task-3)

**Současný stav:**

- `Bun.build` emituje prázdný `chunk-*.js` pro každou HTML stránku bez
  module skriptu. Dnes jsou to čtyři stránky (`/`, `/html`, `/plugins`,
  `/palettes`), plán ještě počítal se třemi.
- Každá z těchto stránek na něj odkazuje přes
  `<script type="module" crossorigin src="…chunk-xxxx.js">`.
- `scripts/build.ts` už má post-processing smyčku přes přesunuté stránky
  (přepis `="../../chunk-` → `="../chunk-`), ale ta nepokrývá `dist/index.html`.
- Inline klasický `<script>` na `/plugins` (`src/client/pages/plugins/index.html:1678`)
  zůstává inline a chunk je přesto prázdný. Prázdný chunk tedy neznamená, že
  stránka nemá žádný skript.

**Implementace:**

- [x] V `scripts/build.ts` po přesunech a přepisu cest projít `result.outputs`
      (nebo `dist/chunk-*.js`) a najít soubory s nulovou velikostí.
- [x] Z **všech pěti** HTML v `dist/` (včetně `dist/index.html`) vystřihnout
      `<script …>` tag, jehož `src` končí názvem prázdného chunku (regex nad
      minifikovaným HTML).
- [x] Prázdné chunk soubory smazat.
- [x] Řešení postavit obecně (podle velikosti, ne podle konkrétních stránek),
      aby po [TASK-006](#task-006-predrenderovani-preact-pri-buildu) pokrylo
      i `/preact`.
- [x] Upravit komentář v hlavičce `scripts/build.ts`, pokud se změní popis
      výstupu.

**Dotčené části codebase:**

- `scripts/build.ts`

**Závislosti:**

- Žádné.

**Blokuje:**

- [TASK-006: Předrenderování /preact při buildu](#task-006-predrenderovani-preact-pri-buildu) (měkká vazba: po odstranění Preact skriptu vznikne na `/preact` další prázdný chunk, který tento krok odklidí)
- [TASK-007: Finální měření dist/ a aktualizace dokumentace](#task-007-finalni-mereni-dist-a-aktualizace-dokumentace)

**Blokující prvky:**

- Žádné známé. Riziko je jen v křehkém regexu nad minifikovaným HTML. Dá se
  ošetřit tím, že se bude matchovat přesný název chunku, ne libovolný
  `<script>`.

**Ověření dokončení:**

- [x] Po `bun run build` neexistuje v `dist/` žádný 0bajtový `.js` soubor.
- [x] `grep -o 'chunk-[a-z0-9]*\.js' dist/index.html dist/*/index.html`
      vrací jen neprázdné chunky (dnes jen `/preact`, po TASK-006 nic).
- [x] Inline `<script>` na `/plugins` zůstal zachovaný a demo funguje.
- [x] Všech pět stránek se v prohlížeči (`bunx serve dist` nebo jiný
      statický server) načte bez 404 v konzoli.

**Výsledek:**
`dist/` neobsahuje prázdné JS chunky a žádná stránka na ně neodkazuje.

---

<a id="task-003-predzpracovani-entry-html-pred-bun-build"></a>

## [x] TASK-003: Předzpracování entry HTML před Bun.build

Zavede do buildu krok, který připraví upravené kopie entry HTML a předá je
`Bun.build`, zatímco zdrojové soubory (a tedy dev server) zůstanou beze
změny. Je to společný základ pro sdílený `kostra.css` (odebrání linku) a pro
předrender `/preact` (odebrání module skriptu a vložení HTML do `#root`).

**Kontext z plánu:**
[`UPDATE_FRONT.md` → 2.](./UPDATE_FRONT.md#task-2) („z entry HTML před buildem
vyjmout link“) a [→ 1.](./UPDATE_FRONT.md#task-1) („odstranit `<script
type="module" src="./main.tsx">` z entry HTML“, „dev server nechat beze
změny“). Plán mechanismus nespecifikuje.

**Současný stav:**

- `scripts/build.ts` volá `Bun.build({ entrypoints: [5 × index.html], root: src/client, outdir: dist })`
  přímo nad `src/client`.
- `src/server.ts` importuje tytéž HTML jako routes. Úprava zdrojových HTML by
  změnila i dev chování.
- Entry HTML odkazují relativně na `../../styles.css`, `../../showcase.css`,
  `../../plugins/*/plugin.css` a `./main.tsx`, takže kopie musí zachovat
  adresářovou strukturu.
- Po buildu se výstup přesouvá (`dist/pages/*` → `dist/*`) a přepisují se
  cesty k chunkům. Tato logika musí fungovat i nad novým zdrojem.

**Implementace:**

- [x] Rozhodnout mechanismus (viz Blokující prvky). Doporučeno: staging
      adresář, tedy zkopírovat `src/client` do dočasného adresáře (např.
      `dist/.stage` nebo `os.tmpdir()`), v kopii upravit entry HTML a
      spustit `Bun.build` s `root` a `entrypoints` ukazujícími do stagingu.
- [x] Vytvořit v `scripts/build.ts` funkci/hook pro transformaci
      obsahu entry HTML podle stránky (zatím identita, konkrétní transformace
      doplní TASK-004 a TASK-006).
- [x] Zajistit, že výstupní cesty v `dist/` zůstanou stejné (`root` stagingu =
      kopie `src/client`) a že post-processing přesunů a přepisu chunků dál
      funguje.
- [x] Staging po buildu uklidit (i při chybě `Bun.build`).
- [x] Ověřit, že se `import` z `main.tsx` na `preact` správně resolvuje i ze
      stagingu. Pokud staging leží mimo repo, `node_modules` se nenajde.
      V tom případě dát staging dovnitř repa, např. do gitignorovaného `dist/`.

**Dotčené části codebase:**

- `scripts/build.ts`

**Závislosti:**

- Žádné.

**Blokuje:**

- [TASK-004: Sdílený kostra.css na všech buildnutých stránkách](#task-004-sdileny-kostra-css-na-vsech-buildnutych-strankach)
- [TASK-006: Předrenderování /preact při buildu](#task-006-predrenderovani-preact-pri-buildu)

**Blokující prvky:**

- **Otevřené rozhodnutí: mechanismus předzpracování.** Možnosti jsou
  (a) staging kopie `src/client`, což je jednoduché a ověřitelné, a
  (b) Bun build plugin s `onLoad` pro `.html`. Varianta (b) nebyla v Bun 1.4
  pro HTML entrypointy ověřena, proto na ní nestavět bez prototypu.
  Doporučena je (a).
- **Resolving `node_modules` ze stagingu.** Dopad: build `/preact` selže na
  `import "preact"`. Odblokování: staging uvnitř repa.

**Ověření dokončení:**

- [x] S identickou transformací je `dist/` po `bun run build` funkčně
      shodný s výstupem před změnou (stejná sada souborů, stránky fungují).
- [x] Zdrojové soubory v `src/client` zůstaly nezměněné (`git status`).
- [x] `bun run dev` servíruje všechny stránky jako dřív.
- [x] Po buildu nezůstal v `dist/` ani jinde staging adresář.

**Výsledek:**
`scripts/build.ts` buildí z upravitelných kopií entry HTML. Transformace se
definují na jednom místě a neovlivní dev server.

---

<a id="task-004-sdileny-kostra-css-na-vsech-buildnutych-strankach"></a>

## [x] TASK-004: Sdílený kostra.css na všech buildnutých stránkách

Buildnuté stránky budou linkovat jeden sdílený nehashovaný `kostra.css`.
`Bun.build` bude bundlovat jen CSS specifické pro danou stránku, takže
navigace mezi stránkami trefí cache.

**Kontext z plánu:**
[`UPDATE_FRONT.md` → 2. Sdílet `kostra.css` mezi stránkami místo trojího bundlování](./UPDATE_FRONT.md#task-2)

**Současný stav:**

- Všech pět entry HTML linkuje `styles.css` (`./styles.css` u `/`,
  `../../styles.css` u podstránek) a vedle toho `showcase.css`, plugin CSS
  (`/plugins`) a inline `<style>` (`/`, `/plugins`, `/palettes`).
- `dist/kostra.css` už existuje (`cp public/kostra.css`). Díky sync invariantu
  je obsahově shodný se `src/client/styles.css`.
- Vrstvy: `styles.css` i každý `plugin.css` deklarují
  `@layer kostra, kostra-plugins;`, takže pořadí vrstev nezávisí na tom, ve
  kterém souboru jsou. `showcase.css` je nevrstvený a `light-dark()`
  nepoužívá.
- Bundlované chunky dnes obsahují polyfill `--buncss-*` pro `light-dark()`.
  Nebundlovaný `kostra.css` bude mít nativní `light-dark()` (viz summary).

**Implementace:**

- [x] V transformaci z [TASK-003](#task-003-predzpracovani-entry-html-pred-bun-build)
      odebrat ze staged entry HTML `<link rel="stylesheet" href="…styles.css">`.
- [x] Po buildu (a po přesunu stránek) vložit do každé stránky
      `<link rel="stylesheet" href="./kostra.css">` pro `dist/index.html`,
      resp. `href="../kostra.css"` pro `dist/{html,preact,plugins,palettes}/index.html`.
      Link musí být **před** linkem na page chunk, aby se zachovalo pořadí
      z původního zdroje.
- [x] Ověřit, že `dist/kostra.css` se kopíruje dřív nebo nezávisle na
      injekci linku (pořadí v `build.ts`) a že je to stále plná verze
      (`public/kostra.css`) s výchozí paletou.
- [x] Zkontrolovat, že chunky stránek už neobsahují pravidla design systému
      (např. hledat `.dot--connecting` nebo `@layer kostra{` v `dist/chunk-*.css`).
- [x] Vizuálně projít všech pět stránek ve světlém i tmavém schématu
      (`prefers-color-scheme`), protože se mění cesta `light-dark()` z
      polyfillu na nativní.
- [x] Aktualizovat komentáře v `scripts/build.ts` (hlavička, pasáž o
      theme-toggle demu), pokud přestanou být přesné.

**Dotčené části codebase:**

- `scripts/build.ts`
- výstup `dist/*.html`, `dist/chunk-*.css`

**Závislosti:**

- Vyžaduje dokončení [TASK-003: Předzpracování entry HTML před Bun.build](#task-003-predzpracovani-entry-html-pred-bun-build).

**Blokuje:**

- [TASK-007: Finální měření dist/ a aktualizace dokumentace](#task-007-finalni-mereni-dist-a-aktualizace-dokumentace)

**Blokující prvky:**

- **Změna chování `light-dark()` na stránkách.** Dopad: barvy tokenů se začnou
  řídit `color-scheme` místo polyfillu. Mělo by to být korektnější (stejně
  jako u konzumentů), ale musí se to vizuálně ověřit. *Ověřeno při
  implementaci:* Bun inline `<style>` nepřepisuje, takže po změně není v
  `dist/` žádný `--buncss-*` polyfill (grep prázdný) a `light-dark()` je
  nativní na všech stránkách.
- **Otevřené rozhodnutí (mimo rozsah plánu):** zda po přechodu na nativní
  `light-dark()` zjednodušit iframe workaround pro theme-toggle demo na
  `/plugins`. Plán to nepožaduje, doporučuji to zapsat do `NEXT.md` jako
  samostatný follow-up, ne to řešit v tomto úkolu.
- `dist/kostra.css` je nehashovaný. Podle plánu je to při `max-age=600` na
  GitHub Pages v pořádku, takže to není blokující.

**Ověření dokončení:**

- [x] Každý `dist/**/index.html` (mimo palette previews) obsahuje link na
      sdílený `kostra.css` se správnou relativní cestou.
- [x] V `dist/chunk-*.css` nejsou pravidla design systému, jen page chrome,
      plugin CSS a inline styly.
- [x] Návštěva `/` → `/html` → `/preact` → `/plugins` → `/palettes`
      stáhne `kostra.css` jen jednou (DevTools Network, cache hit).
- [x] Stránky vypadají ve světlém i tmavém schématu stejně jako před
      změnou. Cascade plugin > core > nevrstvený consumer na `/plugins`
      platí.
- [x] `bun test` prochází.

**Výsledek:**
Design systém se v `dist/` nasazuje jednou jako `kostra.css` a všechny stránky
ho sdílejí. Page chunky obsahují jen CSS specifické pro stránku.

---

<a id="task-005-oddeleni-komponenty-showcase-od-render-volani"></a>

## [x] TASK-005: Oddělení komponenty Showcase od render volání

Připraví `Showcase` tak, aby šel importovat v build skriptu bez vedlejšího
efektu `render()` do DOM. Je to předpoklad pro `preact-render-to-string`.

**Kontext z plánu:**
[`UPDATE_FRONT.md` → 1.](./UPDATE_FRONT.md#task-1) („render `Showcase` přes
`preact-render-to-string`“). Plán refaktor explicitně nezmiňuje, ale
současný kód ho vyžaduje.

**Současný stav:**

- `src/client/pages/preact/main.tsx` (739 řádků) definuje `Showcase` a na
  konci modulu volá `document.getElementById("root")` + `render(<Showcase />, root)`.
  Import v Bun build skriptu by selhal na chybějícím `document`.
- Jediná interaktivita je `onClick` na tlačítku „Open dialog“ (ř. 544), který
  volá `showModal()` na `#demo-dialog`. Jiné handlery v souboru nejsou.
- `tsconfig.json` má `jsx: react-jsx`, `jsxImportSource: preact`.

**Implementace:**

- [x] Přesunout `Showcase` a pomocné komponenty do samostatného modulu
      (např. `src/client/pages/preact/showcase.tsx`) s `export function Showcase`.
- [x] `main.tsx` zredukovat na import `Showcase` a `render()` do `#root`.
      Dev server tak funguje beze změny.
- [x] Tlačítku dialogu přidat stabilní selektor (např. `id` nebo
      `data-*` atribut), aby ho mohl po předrenderu najít inline skript z
      [TASK-006](#task-006-predrenderovani-preact-pri-buildu). `onClick`
      v komponentě zůstane kvůli dev režimu.

**Dotčené části codebase:**

- `src/client/pages/preact/main.tsx`
- nový `src/client/pages/preact/showcase.tsx` (název je návrh)

**Závislosti:**

- Žádné. Při souběhu s [TASK-001](#task-001-prefers-reduced-motion-pro-kostra-pulse)
  pozor na úpravu hintu v témže souboru.

**Blokuje:**

- [TASK-006: Předrenderování /preact při buildu](#task-006-predrenderovani-preact-pri-buildu)

**Blokující prvky:**

- Žádné.

**Ověření dokončení:**

- [x] `bun run dev`: `/preact` vypadá a chová se stejně jako předtím,
      dialog se otevírá.
- [x] `bun -e 'import("./src/client/pages/preact/showcase.tsx")'` (nebo
      ekvivalent) projde bez DOM chyby.
- [x] `bun run build` a `bun test` procházejí.

**Výsledek:**
`Showcase` je čistě importovatelná komponenta bez vedlejších efektů a
`main.tsx` je jen klientský vstupní bod.

---

<a id="task-006-predrenderovani-preact-pri-buildu"></a>

## [ ] TASK-006: Předrenderování /preact při buildu

`dist/preact/index.html` bude obsahovat předrenderované HTML komponenty
`Showcase` a neponese Preact runtime. První vykreslení tak nebude čekat na JS.

**Kontext z plánu:**
[`UPDATE_FRONT.md` → 1. Předrenderovat `/preact` — zrušit JS-gated první vykreslení](./UPDATE_FRONT.md#task-1)

**Současný stav:**

- `src/client/pages/preact/index.html` má prázdný `<div id="root">` a
  `<script type="module" src="./main.tsx">`. V `dist/` z toho vznikne chunk
  o velikosti 36,8 KB.
- `preact` je v `dependencies` (`^10.27.2`). `preact-render-to-string` v
  projektu není.
- Inline klasický `<script>` přežije `Bun.build` jako inline (ověřeno na
  `/plugins`).

**Implementace:**

- [ ] Přidat `preact-render-to-string` (`bun add -d …`, viz rozhodnutí o
      typu závislosti) a aktualizovat `bun.lock`.
- [ ] V `scripts/build.ts` importovat `Showcase` z modulu z
      [TASK-005](#task-005-oddeleni-komponenty-showcase-od-render-volani) a
      vyrenderovat ho přes `renderToString(<Showcase />)`. Build skript je
      `.ts`, takže render udělat v `.tsx` helperu nebo přes `h()`.
- [ ] V transformaci z [TASK-003](#task-003-predzpracovani-entry-html-pred-bun-build)
      pro stránku `/preact`: vložit výstup do `<div id="root">`, odebrat
      `<script type="module" src="./main.tsx">` a přidat inline `<script>`,
      který na tlačítko dialogu (selektor z TASK-005) naváže `showModal()`.
- [ ] Ověřit, že prázdný JS chunk, který pro `/preact` nyní vznikne, odklidí
      [TASK-002](#task-002-odstraneni-prazdnych-js-chunku-z-buildu).
- [ ] Dev server nechat beze změny: `bun run dev` dál renderuje živě přes
      `main.tsx`.
- [ ] Upravit texty, které tvrdí, že `/preact` běží jako živá Preact aplikace
      (hlavička `main.tsx`, intro na `/` a sekce Routes v `AGENTS.md`), pokud
      přestanou odpovídat. V produkci jde o build-time render.

**Dotčené části codebase:**

- `scripts/build.ts`
- `src/client/pages/preact/` (modul se `Showcase`)
- `package.json`, `bun.lock`
- případně `AGENTS.md`, `src/client/index.html` (texty)

**Závislosti:**

- Vyžaduje dokončení [TASK-003: Předzpracování entry HTML před Bun.build](#task-003-predzpracovani-entry-html-pred-bun-build).
- Vyžaduje dokončení [TASK-005: Oddělení komponenty Showcase od render volání](#task-005-oddeleni-komponenty-showcase-od-render-volani).
- Měkce navazuje na [TASK-002: Odstranění prázdných JS chunků z buildu](#task-002-odstraneni-prazdnych-js-chunku-z-buildu).
- Knihovna `preact-render-to-string`.

**Blokuje:**

- [TASK-007: Finální měření dist/ a aktualizace dokumentace](#task-007-finalni-mereni-dist-a-aktualizace-dokumentace)

**Blokující prvky:**

- **Otevřené rozhodnutí: vzdát se živého Preact runtime v produkci.**
  Stránka pak dokazuje „stejné třídy fungují v Preactu“ jen jako build-time
  fakt a v produkci už nebude živou Preact aplikací. Dev a prod se začnou
  lišit. Pokud to maintainer odmítne, alternativou je předrender **s
  hydratací** (`hydrate()`). FCP by se zlepšil, ale JS by zůstal a úspora
  přenosu by odpadla.
- **Otevřené rozhodnutí: `dependencies` vs. `devDependencies`.** Knihovna je
  potřeba jen při buildu, takže je doporučeno `-d`. CI instaluje přes
  `bun install --frozen-lockfile`, takže v CI budou dostupné obě varianty.
- Proti skutečnému API `preact-render-to-string` je potřeba ověřit import
  (`import { renderToString } from "preact-render-to-string"` nebo default
  export podle nainstalované verze).

**Ověření dokončení:**

- [ ] `dist/preact/index.html` obsahuje v `#root` kompletní markup showcase a
      neodkazuje na žádný `.js` chunk.
- [ ] S vypnutým JavaScriptem se `/preact` v prohlížeči vykreslí celý.
- [ ] Se zapnutým JS se dialog otevře tlačítkem a zavře přes
      `<form method="dialog">`.
- [ ] `/preact` a `/html` jsou vizuálně shodné (stejné třídy a sekce).
- [ ] `bun run dev` → `/preact` dál funguje jako živá Preact aplikace.
- [ ] `bun test` a `bun run build` procházejí.

**Výsledek:**
Produkční `/preact` je statické HTML vyrenderované z Preact komponent při
buildu, bez runtime JS kromě inline handleru dialogu.

---

<a id="task-007-finalni-mereni-dist-a-aktualizace-dokumentace"></a>

## [ ] TASK-007: Finální měření dist/ a aktualizace dokumentace

Ověří „čistý efekt“ slíbený v plánu na reálném `dist/` a srovná dokumentaci
s novou build pipeline.

**Kontext z plánu:**
[`UPDATE_FRONT.md`](./UPDATE_FRONT.md), závěrečný odstavec „Čistý efekt úkolů 1–3“.

**Současný stav:**

- Výchozí čísla jsou v sekci [Summary](#summary) tohoto souboru.
- `AGENTS.md` popisuje build, routes a caveat k `light-dark()`.
  Hlavička `scripts/build.ts` popisuje strukturu výstupu.
- `NEXT.md` je jediný seznam otevřené práce v projektu (TODO.md byl dříve
  sloučen do něj).

**Implementace:**

- [ ] `bun run build` a sepsání velikostí `dist/*.css`, `dist/*.js` a
      `dist/**/index.html` (raw i gzip) pro srovnání se stavem ze Summary.
- [ ] Projít všech pět stránek + `/plugins/theme-toggle/example.html` a
      `/palettes/<id>/preview.html` na statickém serveru nad `dist/`
      (bez 404, bez chyb v konzoli, světlé i tmavé schéma).
- [ ] Aktualizovat `AGENTS.md` (build pipeline, sdílený `kostra.css`,
      předrender `/preact`), pokud to TASK-004/TASK-006 neudělaly.
- [ ] Zapsat případné follow-upy (iframe workaround pro theme-toggle, viz
      [TASK-004](#task-004-sdileny-kostra-css-na-vsech-buildnutych-strankach))
      do `NEXT.md`.
- [ ] Rozhodnout, co s `UPDATE_FRONT.md` a `TODO.md` po dokončení (smazat,
      nebo sloučit do `NEXT.md` podle zavedené praxe).

**Dotčené části codebase:**

- `AGENTS.md`, `NEXT.md`, `scripts/build.ts` (komentáře)

**Závislosti:**

- Vyžaduje dokončení [TASK-001](#task-001-prefers-reduced-motion-pro-kostra-pulse),
  [TASK-002](#task-002-odstraneni-prazdnych-js-chunku-z-buildu),
  [TASK-004](#task-004-sdileny-kostra-css-na-vsech-buildnutych-strankach) a
  [TASK-006](#task-006-predrenderovani-preact-pri-buildu).

**Blokující prvky:**

- Žádné.

**Ověření dokončení:**

- [ ] `dist/` obsahuje jediný design-system stylesheet (`kostra.css`),
      žádný prázdný `.js` a žádný `.js` pro `/preact`.
- [ ] CI workflow (`bun test` s `CASCADE_REQUIRED=1`, `bun run build`) by
      prošel. Lokálně ověřeno stejnými příkazy.
- [ ] Dokumentace odpovídá skutečné build pipeline.

**Výsledek:**
Efekt z plánu je změřený a potvrzený a dokumentace a `NEXT.md` odpovídají
novému stavu.
