# TODO: Rozšíření kostry o formulářové prvky, dialog, tabulky a koncept karty

*Stav k 2026-07-12. Zadání nového celku: doplnit do `src/client/styles.css`
stylování `<select>`, `<textarea>`, `<dialog>`, datové tabulky, datagridu
a formalizovat koncept karty. Vše čistě minimalistické, v duchu dark
technického aplikačního stylu, který kostra už má. Každý úkol je samostatně
commitovatelný.*

## Obsah

1. [x] [Select (`.select`)](#1-select-select)
2. [x] [Textarea (`.textarea`)](#2-textarea-textarea)
3. [x] [Dialog (`.dialog` nad nativním `<dialog>`)](#3-dialog-dialog-nad-nativním-dialog)
4. [x] [Datová tabulka (`.table`)](#4-datová-tabulka-table)
5. [x] [Datagrid (`.table--grid`)](#5-datagrid-table--grid)
6. [x] [Koncept karty (`.card__*` anatomie)](#6-koncept-karty-card__-anatomie)

---

## Společné zásady (platí pro všechny úkoly)

- **Slovník shadcn.** Kde shadcn protějšek existuje (Select, Textarea,
  Dialog, Table, Card anatomie), přebíráme jeho pojmenování a sémantiku,
  aby dál platila exit strategy „stylesheet swap + mechanický rename".
  Co protějšek nemá, označit komentářem jako **kostra extension**
  (konvence z commitu `f18a57d`).
- **Žádný JS, žádné nové závislosti.** Dialog se otevírá nativním
  `showModal()`, select je nativní `<select>`. Kostra dodává jen CSS.
- **Jen tokeny.** Žádné hardcoded barvy/radiusy; hover odstíny přes
  `color-mix(in oklab, …)` jako u stávajících komponent. Dark mode musí
  fungovat automaticky přes existující token bloky — nové barvy jen
  pokud je stávající tokeny nepokryjí, a pak do `:root` i dark bloku.
- **Vizuální jazyk:** tiché plochy (`--background`/`--card`/`--muted`),
  tenké dělicí linky (`--border-soft`), výrazná jen akce a stav. Mono
  font (`--font-mono`) na datech a technických hodnotách. Žádné stíny
  navíc — stín má jen to, co levituje (popup, dialog).
- **Hotovo, když (společný rámec):** sekce v `src/client/styles.css`
  se section komentářem; ukázka v obou showcase (`src/client/pages/html/index.html`
  a zrcadlově `src/client/pages/preact/main.tsx`); řádek v `MAPPING.md`;
  katalog v `.claude/skills/kostra-css/SKILL.md` (+ příklad v `examples/`,
  kde dává smysl); `bun run build:css` (sync invariant hlídá `bun test`);
  `bun run build` kvůli statické produkci.

---

## 1. Select (`.select`)

**Kde:** `src/client/styles.css`, nová sekce hned za `=== Input (.input) ===`
(dnes končí ~ř. 360).

**Co:** Třída `.select` pro nativní `<select>`. Vizuálně dvojče `.input`:
stejná výška, border `--input`, radius `--radius-sm`, stejné focus/hover/disabled
stavy (sdílet hodnoty, ne nutně selektory). Nativní šipku nahradit vlastním
chevronem — doporučení: `appearance: none` + `background-image` z SVG data-URI
uloženého v tokenu (např. `--select-chevron` definovaný v `:root` a přebarvený
v dark bloku, protože data-URI neumí `currentColor`). Velikosti `--sm`/`--lg`
zrcadlí `.input--sm`/`.input--lg` (a jsou stejná kostra extension — shadcn
Select má jednu velikost; označit komentářem). `<select multiple>` neřešit
(mimo rozsah, chevron se u něj nevykresluje).

**Hotovo, když:** společný rámec + v showcase sekci Inputs (nebo nové sekci
Form controls) je select ve třech velikostech a disabled; `MAPPING.md` mapuje
`.select` → shadcn `Select`; příklad přidán do `examples/input.html`.

## 2. Textarea (`.textarea`)

**Kde:** `src/client/styles.css`, sekce vedle `.select` (za Input).

**Co:** Třída `.textarea` pro nativní `<textarea>`. Stejný vizuál jako
`.input` (border, radius, focus ring, disabled), navíc: `min-height`
(~4 řádky), `resize: vertical` (horizontální resize rozbíjí layout),
`field-sizing: content` zvážit jako progressive enhancement s pevným
`min/max-height`. Velikosti neřešit — shadcn Textarea je nemá a u víceřádkového
pole je řídí `rows`/výška; padding jedné velikosti stačí.

**Hotovo, když:** společný rámec + showcase ukazuje default a disabled;
`MAPPING.md` mapuje `.textarea` → shadcn `Textarea`; příklad
v `examples/input.html`.

## 3. Dialog (`.dialog` nad nativním `<dialog>`)

**Kde:** `src/client/styles.css`, nová sekce za `=== Dropdown menu ===`
(druhá „levitující" komponenta).

**Co:** Třída `.dialog` na nativním `<dialog>`; otevírání nechat na
nativním `dialog.showModal()` / `method="dialog"` — kostra JS nedodává,
jen to zdokumentovat v ukázce (tlačítko s pár řádky inline skriptu je
v showcase OK, do `kostra.css` nepatří nic). Vizuál: `--popover` pozadí,
`--border-soft` border, `--radius-lg`, `--shadow-lg`, `max-width` (~32rem)
a padding jako `.card`; převzít z `.card` i vertikální rytmus přímých
potomků a reset nadpisů. `::backdrop`: ztmavení přes `color-mix` z
`--background` (žádný nový token, pokud to půjde; jinak zavést `--overlay`
do obou token bloků). Element `.dialog__footer`: řádek akcí zarovnaný
doprava (`display:flex; gap; justify-content:flex-end`), mapuje se na
shadcn `DialogFooter`. Zvážit jemnou open animaci přes
`@starting-style` — jen opacity/translate, žádné divadlo.

**Hotovo, když:** společný rámec + showcase má sekci Dialog s funkčním
otevřením/zavřením (nativní API); `MAPPING.md` mapuje `.dialog` →
shadcn `Dialog`; nový `examples/dialog.html`.

## 4. Datová tabulka (`.table`)

**Kde:** `src/client/styles.css`, nová sekce za `=== Card ===` (nebo na
konec komponent před Badge — rozhodne implementace, drží se logického
pořadí souboru).

**Co:** Třída `.table` na nativní `<table>` — čtecí tabulka pro obsah
a dokumentaci, sémantika shadcn Table. Minimalisticky: `width: 100%`,
`border-collapse: collapse`, žádný vnější rámeček ani zebra; řádky dělí
jen spodní linka `--border-soft`. Hlavička (`thead th`): `--muted-foreground`,
menší/`font-weight: 500`, zarovnání vlevo. Buňky: vzdušný padding
(~0.625rem 0.75rem), `vertical-align: top`. Hover řádku v `tbody`:
podklad `--muted` v poloviční síle přes `color-mix` (shadcn `hover:bg-muted/50`).
`caption`: `--muted-foreground`, pod tabulkou (`caption-side: bottom`).
Responsivitu neřešit uvnitř třídy — přetékající tabulku si konzument
obalí do `overflow-x: auto` kontejneru (zdokumentovat v SKILL.md).

**Hotovo, když:** společný rámec + showcase má sekci Table s ukázkovými
daty (vč. caption); `MAPPING.md` mapuje `.table` → shadcn `Table`;
nový `examples/table.html`.

## 5. Datagrid (`.table--grid`)

**Kde:** `src/client/styles.css`, tamtéž — modifikátor v sekci Table.

**Co:** Modifikátor `.table--grid` na `.table` — hustá aplikační mřížka
pro data (log, seznam záznamů, metriky). **Kostra extension** — shadcn
protějšek nemá (jeho DataTable je TanStack komponenta, ne styl); označit
komentářem. Nad rámec `.table`: kompaktní padding (~0.375rem 0.5rem),
menší písmo, `--font-mono` + `font-variant-numeric: tabular-nums` na
buňkách s čísly (doporučení: automaticky na `td`, hlavička zůstává sans —
rozhodne implementace podle vzhledu), svislé dělicí linky sloupců
`--border-soft`, sticky hlavička (`thead th { position: sticky; top: 0;
background: var(--background) }` — funguje uvnitř scroll kontejneru
konzumenta). Zebra ani zde ne — hover + linky stačí, drží to tichý
technický vzhled.

**Hotovo, když:** společný rámec + showcase ukazuje `.table--grid` na
hustších datech (ideálně ve scroll kontejneru, ať je vidět sticky
hlavička); `MAPPING.md` uvádí `.table--grid` jako kostra extension bez
shadcn protějšku (řádek po vzoru `.dot`/`.status`); `examples/table.html`
pokrývá obě varianty.

## 6. Koncept karty (`.card__*` anatomie)

**Kde:** `src/client/styles.css`, rozšíření stávající sekce
`=== Card (.card) ===` (~ř. 362).

**Co:** Formalizovat kartu z „jednoho boxu s rytmem" na strukturu podle
shadcn Card anatomie, **zpětně kompatibilně** — holý `.card` s přímými
potomky musí vypadat stejně jako dnes. Nové elementy:

- `.card__header` — hlavička; grid/flex s místem pro `.card__action`
  vpravo (shadcn `CardAction`: typicky `.btn--ghost.btn--icon` nebo badge).
- `.card__title` — titulek (dnešní reset nadpisů v kartě přesměrovat sem,
  starý selektor `> h1/h2/h3` ponechat kvůli kompatibilitě).
- `.card__description` — `--muted-foreground`, menší písmo.
- `.card__footer` — patka pro akce; oddělená horní linkou `--border-soft`,
  akce zarovnané doprava (konzistentně s `.dialog__footer` z úkolu 3).

`.card__content` nezavádět — vertikální rytmus přímých potomků tu roli
plní; do MAPPING.md poznamenat, že `CardContent` ekvivalent je „přímý
potomek karty".

**Hotovo, když:** společný rámec + showcase sekce Card ukazuje holou
kartu (dnešní stav) i plnou anatomii (header + action + description +
footer); `MAPPING.md` mapuje `.card__*` → `CardHeader`/`CardTitle`/
`CardDescription`/`CardAction`/`CardFooter`; `examples/card.html`
rozšířen o strukturovanou variantu.
