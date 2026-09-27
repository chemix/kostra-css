# UPDATE_FRONT: Výkonnostní úpravy frontendu

*Stav k 2026-08-27. Výstup z analýzy frontend výkonu (bundle size, render,
síť, cache). Runtime kód je v pořádku — všechny nálezy se týkají build
výstupu ze `scripts/build.ts` (`Bun.build()`), tedy toho, co se nasazuje
na GitHub Pages.*

**Co je už teď zdravé (neměnit):** systémové font stacky (žádné webfonty),
chevron selectu jako inline data URI, žádné third-party skripty, žádný
WebSocket. CSS je runtime-levné: univerzální selektor jen na `box-sizing`,
animace `kostra-pulse` jen přes `opacity`. Preact showcase nemá žádný stav,
takže žádné zbytečné re-rendery neexistují — strom se renderuje přesně
jednou.

## Obsah

1. [ ] [Předrenderovat `/preact` — zrušit JS-gated první vykreslení](#task-1)
2. [ ] [Sdílet `kostra.css` mezi stránkami místo trojího bundlování](#task-2)
3. [ ] [Odstranit prázdné JS chunky a jejich `<script>` tagy](#task-3)
4. [ ] [`prefers-reduced-motion` pro `kostra-pulse`](#task-4)

---

<a id="task-1"></a>
## 1. Předrenderovat `/preact` — zrušit JS-gated první vykreslení

**Problém.** `dist/preact/index.html` obsahuje prázdný `<div id="root">`
a stránka je bílá, dokud se nestáhne, neparsuje a nespustí
`chunk-yc8cx1vp.js` (36 KB raw / 9,7 KB gzip — prakticky celý Preact
runtime + strom komponent). Přitom `Showcase` v
`src/client/pages/preact/main.tsx` nemá žádný stav ani data; jediná
interaktivita je jeden `showModal()` handler u dialogu. FCP/LCP je tak
zbytečně vázané na JS — `/html` verze dokazuje, že tentýž obsah funguje
staticky za 5,3 KB gzip bez JS.

**Řešení.** V build kroku předrenderovat přes `preact-render-to-string`
a vygenerované HTML vložit do `#root`. Protože nic nepotřebuje hydrataci,
runtime bundle úplně vypustit a trigger dialogu nahradit dvouřádkovým
inline scriptem. Stránka dál dokazuje „stejné třídy fungují v Preactu"
(to je build-time fakt), ale LCP klesne na rychlost čistého CSS.

**Kroky:**
- do `scripts/build.ts` (nebo samostatného kroku před `Bun.build`) přidat
  render `Showcase` přes `preact-render-to-string`,
- výstup injektovat do `#root` v `dist/preact/index.html`,
- odstranit `<script type="module" src="./main.tsx">` z entry HTML a místo
  něj inline script pro `showModal()`,
- dev server (`bun run dev`) nechat beze změny — tam živý TSX import dává
  smysl.

<a id="task-2"></a>
## 2. Sdílet `kostra.css` mezi stránkami místo trojího bundlování

**Problém.** Každý HTML entrypoint linkuje `styles.css` přímo, takže
`Bun.build` zkompiluje design system do samostatného chunku pro každou
unikátní sadu stylesheetů:

| chunk | velikost | stránky |
|---|---|---|
| `chunk-b7zhknh5.css` | 13,5 KB | `/` |
| `chunk-g7nqvr98.css` | 15,7 KB | `/html`, `/preact` |
| `chunk-vzgbjen7.css` | 16,9 KB | `/plugins` |

Všechny tři obsahují kompletní `kostra.css`, který je navíc nasazený
počtvrté jako nehashovaný distributable `dist/kostra.css`. Návštěvník
procházející showcase (`/` → `/html` → `/preact` → `/plugins`) stahuje
design system skoro při každé navigaci znovu, místo cache hitu. Absolutně
jde o ~3–4 KB gzip na stránku, ale je to největší opakovaný přenos — a web,
jehož pitch je „jeden CSS soubor", ho posílá čtyřmo.

**Řešení.** Buildnuté stránky mají linkovat sdílený `../kostra.css` (v
`dist/` už je) a `Bun.build` má bundlovat jen page-specific chrome
(`showcase.css`, inline styly, plugin CSS). Mechanicky nejjednodušší:
post-processing v `build.ts` po vzoru existujícího přepisu
`../../chunk-` → `../chunk-` — z entry HTML před buildem vyjmout link na
`styles.css` a po buildu injektovat `<link rel="stylesheet" href="../kostra.css">`
(resp. `./kostra.css` pro root stránku).

**Pozn.:** GitHub Pages posílá `max-age=600` a komprimuje samo — hlavičky
neovlivníme, hashované chunky jsou pro tenhle svět správně a nehashovaný
`kostra.css` je při 10min TTL v pohodě.

<a id="task-3"></a>
## 3. Odstranit prázdné JS chunky a jejich `<script>` tagy

**Problém.** `Bun.build` emituje prázdný module chunk pro každý HTML entry
bez skriptů: `chunk-k8sys88z.js` (linkovaný z `/`), `chunk-b7b03nc1.js`
(`/html`) a `chunk-rff3napd.js` (`/plugins`) mají 0 bajtů, ale stránky je
referencují jako `<script type="module" crossorigin>` — tři requesty
naprázdno, na GitHub Pages každý celý round trip.

**Řešení.** V existující post-processing smyčce v `build.ts` smazat chunk
soubory s nulovou velikostí a ze čtyř HTML souborů vystřihnout `<script>`
tagy, které na ně odkazují (stačí regex). Po úkolu 1 zmizí i poslední
neprázdný chunk a krok pokryje všechny stránky.

<a id="task-4"></a>
## 4. `prefers-reduced-motion` pro `kostra-pulse`

**Problém.** `.dot--connecting` (`src/client/styles.css`, sekce Status)
běží v nekonečné 1s animaci a obě showcase stránky jednu trvale zobrazují.
Energeticky triviální, ale je to trvalá idle práce a accessibility nit.

**Řešení.** Obalit přiřazení `animation: kostra-pulse …` do
`@media (prefers-reduced-motion: no-preference)`. Jde o změnu ve zdrojovém
`styles.css`, takže poté `bun run build:css` (sync invariant tří kopií) a
aktualizovat `MAPPING.md`, pokud se chování třídy dokumentuje.

---

**Čistý efekt úkolů 1–3:** `/preact` přejde z JS-gated bílé stránky na
první vykreslení čistě z CSS, navigace mezi stránkami trefuje cache místo
opakovaného stahování design systemu a každá stránka ztratí jeden mrtvý
request.
