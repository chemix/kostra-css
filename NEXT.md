# NEXT: kostra — navazující práce po plugin & palette systému

Plugin systém (9 pluginů včetně `theme-toggle`) i palette systém (`default`,
`monochrome`, `light-dark()` substituční zóna, `build:palettes`, skeleton
invarianty + kaskádová sonda, runtime procedura ve skillu, `/palettes`
showcase, pravidla v `AGENTS.md` / `MAPPING.md` / `CONTRIBUTING.md`) jsou
hotové a ověřené: `bun test` = 59 pass / 2381 asercí lokálně i v CI
(GitHub Pages workflow, `CASCADE_REQUIRED=1`, běh ze 2026-08-31 zelený).

Frontend-perf plán [`UPDATE_FRONT.md`](./UPDATE_FRONT.md) (rozpis v
[`TODO.md`](./TODO.md)) je dokončený k 2026-09-28: `/preact` je předrenderovaný
bez JS (dříve 36,8 KB JS chunk), všechny stránky sdílejí jeden `kostra.css`,
`dist/` neobsahuje žádný `.js` (dříve 4 prázdné chunk requesty) a
`kostra-pulse` respektuje `prefers-reduced-motion`. Navigace `/` → `/html` →
`/preact` → `/plugins` → `/palettes` stáhne 54,6 KB gzip / 8 requestů místo
60,3 KB / 13 (−9,4 %); první návštěva samotné `/` je dražší (viz TASK-004).

**Současný stav a plánovaný výsledek:** zbývá otevřené rozhodnutí
maintainera, zda paletu `default` vydat ve verzi 2 s opravou dvou
zdokumentovaných kontrastních odchylek, nebo odchylky vědomě ponechat. Vedle
toho tři drobné follow-upy po frontend-perf práci (TASK-002 až TASK-004).

**Předpoklady a omezení:**

- Paleta se aplikuje při vendorování, ne za běhu; hodnoty žijí ve zdroji
  `src/client/palettes/default/palette.css` a build je splicuje do zóny
  mezi `/* kostra:palette-begin */` a `/* kostra:palette-end */`
  v `src/client/styles.css` (ruční editace zóny shodí skeleton test).
- Názvy tokenů jsou zamrzlé (shadcn kontrakt); mění se jen hodnoty.
- Verze palety je monotónní integer ve frontmatteru `README.md`. Konzumenti
  s `origin: bundled` dostanou při re-vendoru jen *zmínku* o novější verzi,
  nikdy tiché přepsání barev.
- Kaskádová sonda potřebuje Bun ≥ 1.4 (`Bun.WebView`).

**Otevřená rozhodnutí:** viz
[TASK-001: Rozhodnutí a případné vydání palety default @2](#task-001-rozhodnuti-a-pripadne-vydani-palety-default-2).

## Obsah

- [ ] [TASK-001: Rozhodnutí a případné vydání palety default @2](#task-001-rozhodnuti-a-pripadne-vydani-palety-default-2)
- [ ] [TASK-002: Prototyp zjednodušení iframe workaroundu theme-toggle na /plugins](#task-002-prototyp-zjednoduseni-iframe-workaroundu-theme-toggle-na-plugins)
- [ ] [TASK-003: Favicon v dist/](#task-003-favicon-v-dist)
- [ ] [TASK-004: Minifikovaný design systém pro buildnuté stránky](#task-004-minifikovany-design-system-pro-buildnute-stranky)

---

<a id="task-001-rozhodnuti-a-pripadne-vydani-palety-default-2"></a>

## [ ] TASK-001: Rozhodnutí a případné vydání palety default @2

Paleta `default` (vzhled, který kostra shipuje od začátku) nesplňuje ve dvou
bodech vlastní kontrastní checklist pro palety. Při extrakci palety se
odchylky záměrně jen zdokumentovaly — oprava je vizuální změna už
shipnutého UI, a proto patří do samostatné verze `default @2` s vlastním
argumentem a explicitním souhlasem maintainera.

**Kontext z plánu:**

Kontrastní cíle definuje checklist generované palety v
[`docs/palette-system.md` §5 Skill runtime procedure](./docs/palette-system.md#5-skill-runtime-procedure)
(podsekce „The generated-palette path“, body §5.3/§5.4); verzování palet
a re-vendor politika jsou v
[§7 Freshness & re-vendoring](./docs/palette-system.md#7-freshness--re-vendoring)
a v rozhodnutích 11 a 14 v [§10 Decision log](./docs/palette-system.md#10-decision-log).
Odchylky jsou zapsané v
[`src/client/palettes/default/README.md`](./src/client/palettes/default/README.md)
(sekce „Contrast“, odstavec „Two honest caveats“).

Dvě odchylky `default @1`:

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

**Současný stav:**

- `src/client/palettes/default/palette.css` obsahuje `--border:
  light-dark(#c8c8c2, #2a2f37)`, `--success: light-dark(#16803c, #4ade80)`,
  `--warning: light-dark(#a15c00, #fbbf24)`, `--destructive:
  light-dark(#b42318, #ef5350)`.
- `src/client/palettes/default/README.md` má `version: 1`, kontrastní
  tabulku s tučně označenými hodnotami 1.41 / 1.32 a odstavec „Two honest
  caveats“, který výslovně říká, že `default` není referenční implementace
  checklistu bodu 4.
- Rozhodnutí maintainera zatím nepadlo; nic z opravy není implementováno.

**Implementace:**

- [ ] Získat rozhodnutí maintainera: (a) vydat `default @2` s opravou obou
      odchylek, (b) opravit jen hairliny, nebo (c) odchylky trvale ponechat
      jako vlastnost `default` identity.
- [ ] Při (c): upravit odstavec „Two honest caveats“ v
      `src/client/palettes/default/README.md` tak, aby místo „belongs in a
      `default @2`“ zaznamenal konečné rozhodnutí a jeho důvod; úkol tím končí.
- [ ] Při (a)/(b): zvednout tmavou hodnotu `--border` (dnes `#2a2f37`) tak,
      aby kontrast na `--background` (`#0e1014`) i `--card` byl ≥ 1.5,
      a zkontrolovat, že `--border-strong` (`#3f4651`) zůstává viditelně
      silnější než nový `--border`.
- [ ] Při (a): přeladit `--success` a/nebo `--warning` v obou módech tak,
      aby se stavová trojice lišila světlostí (cílit na rozestup
      srovnatelný s `monochrome`, ≥ ~6 L\*) a přitom zůstal kontrast
      textu na `--background` ≥ 4.5.
- [ ] Zvednout `version: 1` → `2` ve frontmatteru, přepočítat kontrastní
      tabulku a přepsat sekci s odchylkami v `src/client/palettes/default/README.md`.
- [ ] Spustit `bun run build`, aby se nová zóna splicovala do
      `src/client/styles.css` a synchronizovala do `public/kostra.css`
      a `.claude/skills/kostra-css/` (včetně `palettes/catalog.md`
      a `toggle-patch.css`).
- [ ] Aktualizovat texty, které zmiňují `default @1` jako shipovanou verzi
      (např. `src/client/palettes/default/README.md`, `.claude/skills/kostra-css/SKILL.md`,
      `AGENTS.md`, `/palettes` showcase), pokud nejsou generované.
- [ ] Vizuální změnu v commitu explicitně pojmenovat (disciplína zamrzlého
      core — shipnuté UI se mění vědomě).

**Dotčené části codebase:**

- `src/client/palettes/default/palette.css`
- `src/client/palettes/default/README.md`
- `src/client/styles.css` (generovaná zóna — needitovat ručně)
- `public/kostra.css`, `.claude/skills/kostra-css/kostra.css`
- `.claude/skills/kostra-css/palettes/`
- `scripts/palettes.ts`
- `tests/skeleton.test.ts`, `tests/cascade.test.ts`

**Závislosti:**

- Rozhodnutí maintainera (varianta a/b/c).
- Bun ≥ 1.4 pro spuštění kaskádové sondy.

**Blokující prvky:**

- Chybí rozhodnutí maintainera. Dopad: bez něj nelze měnit shipnuté barvy
  (změna vzhledu stávajících konzumentů). Odblokování: předložit maintainerovi
  varianty a/b/c s náhledem navržených hodnot (např. na `/palettes`
  preview v obou módech).

**Ověření dokončení:**

- [ ] Rozhodnutí maintainera je zapsané v `src/client/palettes/default/README.md`.
- [ ] Při vydání `@2`: tmavý `--border` má kontrast ≥ 1.5 na `--background`
      i `--card`, tabulka v README odpovídá spočteným hodnotám.
- [ ] Při variantě (a): stavová trojice je oddělená světlostí v obou módech
      a text success/warning/destructive na `--background` má ≥ 4.5.
- [ ] Manifest zóny v `src/client/styles.css` odpovídá verzi palety.
- [ ] `bun test` prochází (skeleton i kaskádová sonda), dvojí `bun run build`
      nevytvoří diff.
- [ ] `/html`, `/preact`, `/plugins` a `/palettes` zkontrolované v prohlížeči
      ve světlém i tmavém módu.

**Výsledek:**

Buď je vydaná `default @2` bez kontrastních odchylek (s popsanou vizuální
změnou), nebo je v README palety `default` zapsané konečné rozhodnutí
odchylky ponechat — v obou případech už neexistuje otevřená otázka
„kandidát na `default @2`“.

---

<a id="task-002-prototyp-zjednoduseni-iframe-workaroundu-theme-toggle-na-plugins"></a>

## [ ] TASK-002: Prototyp zjednodušení iframe workaroundu theme-toggle na /plugins

Demo `theme-toggle` na `/plugins` běží v `<iframe>` nad nebundlovanými
soubory, protože Bun v bundlovaných chuncích downleveluje `light-dark()` na
polyfill `--buncss-*`, který ignoruje `color-scheme`. Od TASK-004 z
`TODO.md` dostávají buildnuté stránky design systém nebundlovaný
(`/kostra.css`) a inline `<style>` Bun nepřepisuje, takže `light-dark()` je
na stránkách nativní. Iframe možná už není potřeba.

**Kontext z plánu:**
[`TODO.md` → TASK-004, Blokující prvky](./TODO.md#task-004-sdileny-kostra-css-na-vsech-buildnutych-strankach)
(„zda po přechodu na nativní `light-dark()` zjednodušit iframe workaround“).

**Současný stav:**

- `scripts/build.ts` (krok 6) kopíruje `theme-toggle/example.html`,
  `plugin.css` a `palettes/default/toggle-patch.css` raw do `dist/`;
  `/plugins` je vkládá přes `<iframe>`.
- `plugin.css` pluginů se na `/plugins` bundluje do page chunku. Kdyby se
  `theme-toggle/plugin.css` přidal mezi ně, prošel by Bun CSS pipeline.
  Samotný plugin `light-dark()` nepoužívá (jen `color-scheme` pod
  `[data-theme]`), přepíná ale tokeny z nebundlovaného `kostra.css`.

**Implementace:**

- [ ] Prototyp: demo inline na stránce (plugin CSS jako inline `<style>`
      nebo přes bundlovaný chunk) a ověřit, že přepnutí `data-theme`
      mění vypočtené barvy v obou `prefers-color-scheme`.
- [ ] Vyřešit rozsah: `example.html` je „document switch“ (`data-theme`
      na `<html>`), inline by přepnul celou stránku. Plugin má i subtree
      variantu `[data-theme]` (ostrov), demo by se muselo přestavět na ni.
- [ ] Podle výsledku buď iframe odstranit (a upravit krok 6 `build.ts`,
      routes v `src/server.ts` a `AGENTS.md`), nebo důvod zapsat do komentáře
      a úkol uzavřít.

**Dotčené části codebase:**

- `src/client/pages/plugins/index.html`, `scripts/build.ts`, `src/server.ts`,
  `AGENTS.md`

**Závislosti:**

- Žádné.

**Blokující prvky:**

- **Dev server stále bundluje `styles.css`** (Bun HTML loader), takže v
  `bun run dev` je `light-dark()` pořád polyfill. Bez iframe by demo
  fungovalo jen v `dist/`, ne v dev. Dopad: dev a prod by se lišily.
  Odblokování: ověřit v prototypu, případně demo v dev nechat v iframe.
- Komentář u vynechaného linku v `src/client/pages/plugins/index.html`
  (ř. ~21–26) popisuje dev/původní build a je potřeba ho upravit spolu s
  rozhodnutím.

**Ověření dokončení:**

- [ ] `/plugins` demo přepíná schéma ve světlém i tmavém systémovém režimu
      na `bun run dev` i na statickém serveru nad `dist/`.
- [ ] `CASCADE_REQUIRED=1 bun test` a `bun run build` procházejí.

**Výsledek:**

Buď demo bez iframe, nebo zdokumentovaný důvod, proč iframe zůstává.

---

<a id="task-003-favicon-v-dist"></a>

## [ ] TASK-003: Favicon v dist/

Každá stránka v `dist/` (i v dev) vrací na `/favicon.ico` 404. Je to
předexistující stav, jediný neúspěšný request při průchodu showcase.

**Současný stav:**

- Žádná stránka nemá `<link rel="icon">` a `dist/` ani `public/` favicon
  neobsahuje. Prohlížeč proto zkouší `/favicon.ico` od kořene domény (na
  GitHub Pages mimo podcestu `/kostra-css/`).

**Implementace:**

- [ ] Přidat malou SVG ikonu jako inline data URI `<link rel="icon">` do
      entry HTML všech pěti stránek (bez dalšího souboru a requestu), nebo
      soubor v `public/` kopírovaný do `dist/` s relativním odkazem.

**Dotčené části codebase:**

- `src/client/index.html`, `src/client/pages/*/index.html`, případně
  `scripts/build.ts`

**Závislosti:**

- Žádné.

**Blokující prvky:**

- Žádné (volba vizuálu ikony je na maintainerovi).

**Ověření dokončení:**

- [ ] Průchod všemi stránkami nad `dist/` nemá žádný 404.

**Výsledek:**

Showcase nemá žádný neúspěšný request.

---

<a id="task-004-minifikovany-design-system-pro-buildnute-stranky"></a>

## [ ] TASK-004: Minifikovaný design systém pro buildnuté stránky

Sdílený `dist/kostra.css` je čitelný distributable s komentáři: 28,2 KB raw /
8,1 KB gzip. Dřív se design systém bundloval minifikovaně (≈ 3,2–3,7 KB gzip
v každém page chunku). Cache mezi stránkami proto v součtu CSS za navigaci
ušetří málo (12,3 KB vs. 12,9 KB gzip) a první návštěva jedné stránky je
dražší: `/` 10,3 KB gzip místo 5,5 KB.

**Kontext z plánu:**
[`TODO.md` → TASK-007, Naměřeno](./TODO.md#task-007-finalni-mereni-dist-a-aktualizace-dokumentace).
Plán v `UPDATE_FRONT.md` počítal s tím, že stránky budou linkovat právě
distributable `kostra.css`, a velikost neřešil.

**Současný stav:**

- Hrubé odstranění komentářů a whitespace z `kostra.css` dává ≈ 13,3 KB raw /
  3,2 KB gzip. Minifikace přes `Bun.build` nepřipadá v úvahu, protože by
  downlevelovala `light-dark()`.

**Implementace:**

- [ ] Rozhodnout: (a) ponechat (čitelný soubor, který si návštěvník může
      stáhnout, je součástí pitche), nebo (b) linkovat ze stránek
      minifikovanou kopii (např. `dist/kostra.min.css`) a `kostra.css`
      nechat jako ke stažení.
- [ ] Při (b): minifikátor, který nesahá na `light-dark()` (např. vlastní
      strip komentářů/whitespace v `scripts/build.ts`), a ověřit, že
      vypočtené styly jsou shodné (kaskádová sonda, vizuální průchod).

**Dotčené části codebase:**

- `scripts/build.ts`, `AGENTS.md`

**Závislosti:**

- Rozhodnutí maintainera.

**Blokující prvky:**

- Žádné technické.

**Ověření dokončení:**

- [ ] Při (b): první návštěva `/` ≤ ~6 KB gzip, `light-dark()` v
      linkovaném souboru nativní, `bun test` a `bun run build` procházejí.

**Výsledek:**

Vědomé rozhodnutí o velikosti sdíleného design-system souboru na stránkách.
