# MAPPING.md — migrační tahák kostra → Tailwind + shadcn/ui

Kostra je stavěná na přerůst: tokeny přímo implementují shadcn theme kontrakt
a varianty tříd kopírují shadcn slovník. Migrace je proto záměna stylesheetu
plus mechanický rename tříd na komponenty (jde napsat i codemodem).

## 1. Tokeny

### Tokeny shadcn kontraktu — identita

Tyto tokeny **jsou** shadcn theme kontrakt, jméno i sémantika 1:1. Žádné
mapování není potřeba — shadcn projekt je spotřebuje beze změny:

`--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`,
`--popover-foreground`, `--primary`, `--primary-foreground`, `--secondary`,
`--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`,
`--accent-foreground`, `--destructive`, `--destructive-foreground`,
`--border`, `--input`, `--ring`, `--radius`.

Pozn. k sémantice (shodná se shadcn): `--muted` je tlumené **pozadí** (tlumený
text je `--muted-foreground`); `--secondary` je pozadí sekundárních akcí —
v kostře alias `var(--muted)` (`--secondary-foreground` = `--foreground`),
shadcn projekt může oba odladit nezávisle; `--accent` je jemné hover/subtle
**pozadí** (primární akční barva je `--primary`); `--input` je **barva
rámečku** input prvků; `--ring` je **barva** focus ringu (ring sám se skládá
v komponentě).

Odvozené radiusy `--radius-sm/-xs/-lg` počítá kostra `calc()`em z `--radius`,
stejně jako shadcn — celou škálu ladí jedno číslo.

### Kostra extensions — mimo kontrakt

Shadcn kontrakt tyhle tokeny nemá; migrující projekt si je donese sám
(běžná shadcn thémata je stejně doplňují):

| kostra token | poznámka pro shadcn projekt |
|---|---|
| `--success`, `--warning` | doplň jako vlastní tokeny (běžná praxe v shadcn thématech) |
| `--border-soft`, `--border-strong` | odstíny borderů; případně nahraď `--border` + opacity utility |
| `--surface-translucent` | translucentní surface pro ghost/trigger stavy |
| `--ring-destructive` | ring destruktivních akcí; v shadcn se řeší v komponentě (`focus-visible:ring-destructive/20`) |
| `--overlay` | podklad `::backdrop` modálního dialogu; shadcn řeší v komponentě (`DialogOverlay`, `bg-black/50`) |
| `--select-chevron` | SVG data-URI chevronu pro `.select`; shadcn řeší ikonou v komponentě (`ChevronDownIcon`) |
| `--radius-pill` | ekvivalent `rounded-full` |
| `--font-sans`, `--font-mono` | mapuj na `--font-sans`/`--font-mono` v `@theme` |
| `--shadow-sm/-md/-lg` | mapuj na Tailwind shadow škálu, nebo ponech |
| `--transition-base`, `--transition-with-shadow` | v Tailwindu řeší `transition-*` utility |

Hover odstíny tokeny nemají — komponenty je skládají přes
`color-mix(in oklab, var(--primary) 88%, var(--foreground))`
(shadcn ekvivalent: `bg-primary/90`).

### Historické mapování — stará kostra → dnešní tokeny

Pro konzumenty migrující ze staré kostry (před renamem, např. warpwrap).
Stejný rename jako proběhl v kostře; pozor na sémantické pasti — `--muted`
a `--accent` dnes existují s novým významem a `--ring-*` mění obsah
(hotový box-shadow → jen barva):

| starý název | nový název | poznámka |
|---|---|---|
| `--bg` | `--background` | |
| `--text` | `--foreground` | |
| `--panel` | `--card` | |
| `--panel-soft` | `--card` | sloučeno do `--card` |
| `--panel-2` | `--muted` | tlumené pozadí |
| `--muted` | `--muted-foreground` | ⚠️ starý `--muted` byl text; dnešní `--muted` je pozadí |
| `--line` | `--border` | |
| `--line-soft` | `--border-soft` | extension |
| `--line-strong` | `--border-strong` | extension |
| `--accent` | `--primary` | ⚠️ starý `--accent` byl akční barva; dnešní `--accent` je subtle bg |
| `--accent-soft` | `--accent` | |
| `--accent-strong` | zrušen | hover přes `color-mix(in oklab, var(--primary) 88%, var(--foreground))` |
| `--on-accent` | `--primary-foreground` | |
| `--danger` | `--destructive` | |
| `--danger-strong` | zrušen | hover přes `color-mix` s `--destructive` |
| `--on-danger` | `--destructive-foreground` | |
| `--ring-accent` | `--ring` | ⚠️ ruční krok, sed ho nedělá — starý token byl hotový box-shadow, nový je jen barva; ring se skládá v komponentě (`box-shadow: 0 0 0 3px var(--ring)`) |
| `--ring-danger` | `--ring-destructive` | ⚠️ ruční krok, stejná změna sémantiky (box-shadow → barva); extension |
| `--radius-md` | `--radius` | základ škály (8px); `--radius-sm/-xs/-lg` se odvozují `calc()`em |

Rename provede tenhle sed (verze opravená po ostrém běhu na warpwrapu —
doplněn `--on-danger`, `--radius-md` a `\b` u `--danger`). Na pořadí
záleží: delší/specifičtější pattern musí stát před kratším, který je v něm
obsažený (`--accent-*` před `--accent`, `--on-danger` a `--danger-strong`
před `--danger`; případný budoucí řádek na `--radius` by musel až za
`--radius-md`). `--accent` a `--muted` se navíc „recyklují“, proto
placeholdery:

```bash
f=src/client/styles.css
sed -i \
  -e 's/--accent-soft/--__ACCENT__/g' \
  -e 's/--accent-strong/--__PRIMARY_HOVER__/g' \
  -e 's/--on-accent/--primary-foreground/g' \
  -e 's/--accent\b/--primary/g' \
  -e 's/--__ACCENT__/--accent/g' \
  -e 's/--muted\b/--muted-foreground/g' \
  -e 's/--panel-2/--muted/g' \
  -e 's/--panel-soft/--card/g' \
  -e 's/--panel\b/--card/g' \
  -e 's/--line-soft/--border-soft/g' \
  -e 's/--line-strong/--border-strong/g' \
  -e 's/--line\b/--border/g' \
  -e 's/--bg\b/--background/g' \
  -e 's/--text\b/--foreground/g' \
  -e 's/--danger-strong/--__DESTR_HOVER__/g' \
  -e 's/--on-danger/--destructive-foreground/g' \
  -e 's/--danger\b/--destructive/g' \
  -e 's/--radius-md\b/--radius/g' \
  "$f"
```

⚠️ **Skript pouštěj jen na CSS soubory.** Sed nezná kontext — v TSX/TS/HTML
přepíše i obyčejné stringy. Reálný případ z warpwrapu: CLI flag
`--dangerously-skip-permissions` v TSX literálu skončil jako neexistující
`--destructiveously-skip-permissions` (dnešní `\b` u `--danger` právě tohle
blokuje, ale např. doslovné `--text` nebo `--bg` v ne-CSS stringu projde
pořád). Zásahy mimo CSS projdi ručně přes `git diff`. Post-check na
zkomoleniny — nový název přilepený rovnou k dalšímu písmenu:

```bash
grep -rnE -- '--(background|foreground|card|muted|accent|primary|border|destructive|ring|radius)[a-z]' src/
```

Prázdný výstup = žádný rename nepřetekl do delšího slova (artefakt typu
`--destructiveously`).

Pak ručně:

- výskyty `--__PRIMARY_HOVER__`/`--__DESTR_HOVER__` nahradit color-mixem
  (viz výše) a sloučit duplicitní `--card` definice (vznikají z `--panel`
  i `--panel-soft`);
- `--ring-accent` a `--ring-danger` skript **záměrně nepřejmenovává**,
  protože nejde o prostý rename — mění se sémantika. Starý token byl hotový
  box-shadow (`box-shadow: var(--ring-accent)`), nové `--ring` /
  `--ring-destructive` jsou jen **barvy**. Postup: v definici tokenu ponech
  jen barvu ringu a přejmenuj (`--ring-accent` → `--ring`, `--ring-danger`
  → `--ring-destructive`); na každém místě použití slož ring v komponentě:
  `box-shadow: 0 0 0 3px var(--ring)` (resp. `var(--ring-destructive)`).
  Slepý sed by nechal barvu tam, kde se čeká celý box-shadow, a focus ring
  by tiše zmizel.

## 2. Třídy → shadcn komponenty

| kostra třída | shadcn | varianty |
|---|---|---|
| `.btn` | `Button` | `btn--default` → `variant="default"` · `btn--secondary` → `variant="secondary"` · `btn--destructive` → `variant="destructive"` · `btn--outline` → `variant="outline"` · `btn--ghost` → `variant="ghost"` · `btn--link` → `variant="link"` · `btn--sm` → `size="sm"` · `btn--lg` → `size="lg"` · `btn--icon` → `size="icon"` |
| `.btn-group` | `ButtonGroup` | `btn-group--vertical` → `orientation="vertical"` · `btn-group__separator` → `ButtonGroupSeparator` |
| `.badge` | `Badge` | `badge--default` → `variant="default"` · `badge--secondary` → `variant="secondary"` · `badge--outline` → `variant="outline"` · `badge--destructive` → `variant="destructive"` · `badge--success` → bez protějšku (kostra extension, donést vlastní variantu) |
| `.input` | `Input` | `input--sm`/`input--lg` → vlastní size prop/třída (shadcn Input má jednu velikost) |
| `.select` | `Select` | nativní `<select>` → `SelectTrigger`/`SelectContent`/`SelectItem`; `select--sm`/`select--lg` → kostra extension (shadcn Select má jednu velikost) |
| `.textarea` | `Textarea` | |
| `.card` | `Card` | `card__header` → `CardHeader` · `card__title` → `CardTitle` · `card__description` → `CardDescription` · `card__action` → `CardAction` · `card__footer` → `CardFooter`; `CardContent` nemá kostra třídu — jeho roli plní přímý potomek karty (vertikální rytmus), při migraci obsahové děti obal do `CardContent` |
| `.table` | `Table` | nativní sub-elementy → komponenty: `<thead>` → `TableHeader` · `<tbody>` → `TableBody` · `<tr>` → `TableRow` · `<th>` → `TableHead` · `<td>` → `TableCell` · `<caption>` → `TableCaption` |
| `.table--grid` | — | bez protějšku, kostra extension (shadcn DataTable je TanStack komponenta, ne styl); ponechat, nebo nahradit vlastní DataTable |
| `.menu` + `.menu__popup` | `DropdownMenu` | `<summary>` → `DropdownMenuTrigger`, `.menu__popup` → `DropdownMenuContent`, položky → `DropdownMenuItem` |
| `.dialog` | `Dialog` | `<dialog class="dialog">` → `DialogContent`, otevírací tlačítko → `DialogTrigger`, titulek/text → `DialogTitle`/`DialogDescription`, `.dialog__footer` → `DialogFooter`; `::backdrop` → `DialogOverlay` |
| `.kbd` | `Kbd` | |
| `.dot`, `.status` | — | bez protějšku, kostra extension; ponechat nebo nahradit ad hoc |

Příklad renamu:

```html
<!-- kostra -->
<button class="btn btn--outline btn--sm">Refresh</button>
```

```tsx
// shadcn
<Button variant="outline" size="sm">Refresh</Button>
```

Pravidlo pro smíšené projekty: kde už shadcn běží, staví se nové UI v shadcn
a kostra třídy se vyměňují oportunisticky (když se kód stejně sahá).

## 3. Kostra `:root` jako shadcn théma

`:root` + dark blok z `kostra.css` **je** hotové shadcn théma — vizuální
identita projektu přežije migraci beze změny. V cílovém Tailwind v4 + shadcn
projektu:

```css
/* globals.css cílového shadcn projektu */
@import "tailwindcss";

/* sem se vloží :root + dark blok z kostra.css beze změny */

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  /* … standardní shadcn @theme inline mapování zbylých tokenů … */
}
```

Po dobu přechodu můžou `kostra.css` a Tailwind běžet vedle sebe: komponentová
pravidla kostry žijí v `@layer kostra`, takže nevrstvené Tailwind utility je
deterministicky přepíšou. Tokenové `:root`/dark bloky jsou nevrstvené — vidí
je obě strany.
