# IDEA: Sladit kostru se shadcn theme kontraktem

*Stav k 2026-07-05. Zadání pro budoucí pracovní session — obsahuje kontext, rozhodnutí,
mapovací tabulky i konkrétní postup. Cíl: kostra zůstane samostatný minimalistický
CSS-first systém, ale přestane bránit pozdější migraci konzumentů na Tailwind + shadcn/ui.*

## Kontext a motivace

Kostra je drop-in `kostra.css` (524 řádků, žádné deps) pro rychlý start projektů.
Konzumenti (dnes hlavně warpwrap, `/var/www/warpwrap`) z ní kopírují třídy a tokeny.
Ve warpwrapu padlo rozhodnutí (viz `warpwrap/IDEA_SHADCN.md`) přecházet postupně na
Tailwind v4 + shadcn/ui (Base UI varianta) — a tenhle přechod bude u projektů
startovaných z kostry pravidelný vzorec: **prototyp na kostře → dospělá appka na shadcn**.

Hlavička `kostra.css` i README tvrdí:

> „Tokeny pojmenované podle shadcn/Tailwind konvence — migrace na velkou knihovnu
> je záměna stylesheet."

**To dnes není pravda.** Názvy tokenů jsou vlastní (`--bg`, `--panel`, `--line`, `--text`)
a dva z nich jsou vůči shadcn přímo sémantické pasti:

| token | v kostře znamená | v shadcn znamená |
|---|---|---|
| `--muted` | tlumený **text** (používá se `color: var(--muted)`) | tlumené **pozadí**; text je `--muted-foreground` |
| `--accent` | **primární akční barva** (modrá tlačítka) | jemné hover/subtle **pozadí**; primární akce je `--primary` |

Projekt migrující na shadcn tedy nemůže tokeny jen „přemapovat" — každé
`var(--accent)` a `var(--muted)` by po záměně stylesheetu znamenalo něco jiného.
Tahle idea to opravuje, dokud jsou konzumenti dva (kostra showcase + warpwrap).

Co naopak **funguje skvěle a je to vzor**: varianty tlačítek
(`.btn--default/secondary/outline/ghost/destructive/link` + `--sm/--lg/--icon`)
kopírují shadcn Button API 1:1. Markup migrace je pak mechanická:
`class="btn btn--outline btn--sm"` → `<Button variant="outline" size="sm">` — jde
napsat i codemodem. Tenhle princip rozšiřujeme na tokeny a zbylé komponenty.

## Referenční shadcn theme kontrakt (Tailwind v4)

Shadcn projekty definují barvy jako CSS proměnné v `:root` / `.dark` a mapují je do
Tailwindu přes `@theme inline`. Kontrakt, na který se zarovnáváme:

```css
:root {
  --background: …;        --foreground: …;
  --card: …;              --card-foreground: …;
  --popover: …;           --popover-foreground: …;
  --primary: …;           --primary-foreground: …;
  --secondary: …;         --secondary-foreground: …;
  --muted: …;             --muted-foreground: …;
  --accent: …;            --accent-foreground: …;
  --destructive: …;       --destructive-foreground: …;
  --border: …;  --input: …;  --ring: …;
  --radius: 0.625rem;     /* sm/md/lg/xl se odvozují calc()em */
}
```

Pozn.: `--input` je v shadcn **barva rámečku** input prvků, ne pozadí.
`--ring` je **barva** focus ringu; samotný ring se skládá v utilitě/komponentě.

## 1. Přejmenování tokenů — mapovací tabulka

### Přímé mapování na kontrakt

| kostra dnes | nově (shadcn kontrakt) | poznámka |
|---|---|---|
| `--bg` | `--background` | |
| `--text` | `--foreground` | |
| `--panel` | `--card` | + přidat `--card-foreground` (= foreground) |
| `--panel-2` | `--muted` | tlumené pozadí — teď sedí sémanticky |
| `--muted` | `--muted-foreground` | ⚠️ přejmenovat **dřív**, než `--panel-2` obsadí `--muted` |
| `--line` | `--border` | |
| `--accent` | `--primary` | ⚠️ přejmenovat **dřív**, než `--accent-soft` obsadí `--accent` |
| `--on-accent` | `--primary-foreground` | |
| `--accent-soft` | `--accent` | subtle bg; + přidat `--accent-foreground` (= primary) |
| `--danger` | `--destructive` | |
| `--on-danger` | `--destructive-foreground` | |
| `--ring-accent` | zrušit; nový token `--ring` = barva | ring složit v komponentě: `box-shadow: 0 0 0 3px var(--ring)` — jako `--ring` použít dnešní hodnotu `--accent-soft` |
| `--panel-soft` | sloučit do `--card` | hodnoty jsou skoro totožné (light `#ffffff` vs `#fbfbfa`, dark `#1a1d22` vs `#15181d`); input bg pak = `--card`. Nový token `--input` = dnešní `--line` (border inputů dle kontraktu) |

### Hover odstíny — zrušit tokeny, použít color-mix

Shadcn řeší hover přes opacity (`bg-primary/90`). Ekvivalent v čistém CSS bez
dalších tokenů (podpora `color-mix` je 2026 univerzální):

```css
/* místo --accent-strong / --danger-strong */
.btn--default:hover {
  background: color-mix(in oklab, var(--primary) 88%, black);
}
```

Tokeny `--accent-strong` a `--danger-strong` smazat. (V dark módu byl „strong"
světlejší — `color-mix(... 88%, white)` přes dark blok, nebo jednodušeji nechat
mix s `var(--foreground)`, což funguje v obou módech.)

### Kostra extensions — vědomě mimo kontrakt, jasně oddělené

Shadcn kontrakt nemá success/warning ani odstíny borderů. Nechat je, ale v CSS
je oddělit komentářem `/* === kostra extensions (nad rámec shadcn kontraktu) === */`,
ať migrující agent ví, že tohle si musí donést sám (běžné shadcn théma je stejně
doplňuje):

- `--success`, `--warning` — ponechat beze změny
- `--line-soft` → `--border-soft`, `--line-strong` → `--border-strong`
- `--surface-translucent`, `--font-sans`, `--font-mono`, shadows, transitions — ponechat

### Radiusy — jeden `--radius` + odvození

```css
:root {
  --radius: 0.5rem; /* dnešní --radius-md: 8px */
  --radius-sm: calc(var(--radius) - 2px);   /* 6px, dnešní --radius-sm */
  --radius-xs: calc(var(--radius) - 4px);   /* 4px */
  --radius-lg: calc(var(--radius) + 6px);   /* 14px */
  --radius-pill: 999px;                     /* extension */
}
```

Komponenty dál používají `--radius-sm` atd. — mění se jen zdroj hodnot; celou
škálu pak ladí jedno číslo, stejně jako v shadcn.

## 2. Slovník variant podle shadcn i u zbytku komponent

- **Badge:** dnes `badge--accent/--danger/--success`; shadcn má
  `default/secondary/destructive/outline`. Přejmenovat `badge--accent` →
  `badge--default`, `badge--danger` → `badge--destructive`; `badge--success`
  ponechat jako extension, zvážit doplnění `badge--secondary` a `badge--outline`.
- **btn, btn-group, kbd:** už sedí — shadcn mezitím přidal vlastní `ButtonGroup`
  a `Kbd` komponenty, mapování 1:1 platí.
- **menu (details/summary):** mapuje na shadcn `DropdownMenu`; třídy nechat.
- **dot/status:** nemá shadcn protějšek — extension, nechat.
- **Nové pravidlo do AGENTS.md:** *Každá nová komponenta v kostře přebírá jméno
  a názvy variant z odpovídající shadcn komponenty (`ui.shadcn.com/docs/components`).
  Když protějšek neexistuje, je to extension a je tak označená.*

## 3. `@layer kostra` — koexistence s Tailwindem

Reálná migrace konzumenta trvá měsíce a oba stylesheety běží vedle sebe. Celý
obsah `kostra.css` (kromě `:root` bloků s tokeny — ty nechat nevrstvené, ať je
vidí obě strany) zabalit do:

```css
@layer kostra {
  .btn { … }
  /* … všechny komponentové rules … */
}
```

Vrstvené styly prohrávají s nevrstvenými → Tailwind utility přepíšou kostru vždy
a deterministicky, bez specificity válek. Pro samotnou kostru se nemění nic.
Druhá strana téže mince: **nikdy nezavádět utility třídy kolidující s Tailwind
názvy** (`.flex`, `.text-sm`, `.gap-2`, …) — dnes žádné nejsou, držet to tak.

## 4. Ukázka: before/after

```css
/* PŘED */
.btn--default {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--on-accent);
}
.btn--default:hover { background: var(--accent-strong); }

/* PO */
.btn--default {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--primary-foreground);
}
.btn--default:hover {
  background: color-mix(in oklab, var(--primary) 88%, var(--foreground));
}
```

A takhle budoucí Tailwind/shadcn projekt spotřebuje kostří tokeny beze změny —
`:root` blok kostry **je** hotové shadcn théma:

```css
/* globals.css cílového shadcn projektu */
@import "tailwindcss";
/* sem se vloží :root + dark blok z kostra.css beze změny */
@theme inline {
  --color-background: var(--background);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  /* … standardní shadcn @theme inline mapování … */
}
```

Tím se otáčí pozice kostry: dlouhodobě cenné aktivum je **vizuální identita
v tokenech**; komponentní CSS je jen její nativní-HTML nosič do doby, než
projekt doroste na shadcn.

## 5. Postup prací (pro agenta)

Zdroj pravdy je `src/client/styles.css`; `bun run build:css` z něj generuje
`public/kostra.css` a kopii ve skillu `.claude/skills/kostra-css/kostra.css`.

1. [x] **Rename tokenů v `src/client/styles.css`.** Pozor na pořadí — dva řetězce
   se „recyklují". Bezpečná sekvence (sed přes placeholder):

   ```bash
   f=src/client/styles.css
   sed -i \
     -e 's/--accent-soft/--__ACCENT__/g' \
     -e 's/--accent-strong/--__PRIMARY_HOVER__/g' \
     -e 's/--accent\b/--primary/g' \
     -e 's/--__ACCENT__/--accent/g' \
     -e 's/--on-accent/--primary-foreground/g' \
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
     -e 's/--danger/--destructive/g' \
     -e 's/--on-destructive/--destructive-foreground/g' \
     "$f"
   ```

   Pak ručně: sloučit duplicitní `--card` definice (bývalý panel-soft),
   nahradit `--__PRIMARY_HOVER__`/`--__DESTR_HOVER__` výskyty color-mixem,
   zavést `--ring`, `--input`, `--card-foreground`, `--accent-foreground`,
   `--popover`(+`-foreground`, = card) a radius calc blok. Zkontrolovat, že
   `--on-danger` prošel na `--destructive-foreground` (sed výše ho přejmenuje
   ve dvou krocích — ověřit grepem).

2. [x] **Varianty:** `badge--accent` → `badge--default`, `badge--danger` →
   `badge--destructive` (i v showcase stránkách `src/client/pages/html/index.html`,
   `src/client/pages/preact/main.tsx` a `.claude/skills/kostra-css/examples/`).

3. [x] **`@layer kostra`** kolem komponentní části (tokenové `:root`/dark bloky nechat venku).

4. [ ] **Build + verifikace:** `bun run build:css`, `bun test`, `bun run dev` a vizuální
   kontrola `/`, `/html`, `/preact` (light i dark). Grep kontrola, že staré názvy
   zmizely: `grep -nE 'var\(--(bg|text|panel|line|accent-soft|accent-strong|danger|on-accent)\b' public/kostra.css` → prázdné
   (pozor: `var(--accent)` a `var(--muted)` teď existují legitimně s novým významem).

5. [ ] **Dokumentace:** README „Filozofie" a hlavička CSS teď budou konečně pravdivé —
   přeformulovat na „tokeny = shadcn theme kontrakt, `:root` blok lze vložit do
   shadcn projektu jako théma". Do `SKILL.md` přidat sekci **„Exit strategy →
   shadcn"** s mapovací tabulkou tříd (btn→Button, badge→Badge, menu→DropdownMenu,
   btn-group→ButtonGroup, kbd→Kbd, input→Input; dot/status = bez protějšku)
   a pravidlem: v projektu, kde už shadcn běží, se nové UI staví v shadcn a kostra
   třídy se vyměňují oportunisticky. Vytvořit `MAPPING.md` (tokeny i třídy) jako
   samostatný migrační tahák.

6. [ ] **AGENTS.md:** doplnit pravidla — varianty podle shadcn, žádné Tailwind-kolizní
   utility, JS-vyžadující komponenty do kostry nepatří (dialog/tabs/tooltip =
   území Base UI/shadcn; drží to kostru minimální a migrační hranici čistou).

## 6. Dopad na konzumenty (follow-up, mimo tento repo)

**warpwrap** (`/var/www/warpwrap/src/client/styles.css`, 2 409 řádků) používá staré
názvy masivně: `--muted` 53×, `--accent` 40×, `--line` 30×, `--panel-2` 22×,
`--danger` 16×, `--panel-soft` 13×, `--panel` 13×, `--text` 12×, … Po dokončení
kostry provést tamtéž stejný rename (stejný sed skript funguje). Známý drift ke
zvážení při té příležitosti: warpwrap má `.more-menu__popup` (kostra: `.menu__popup`)
a vlastní token `--accent-border-soft`, který v kostře neexistuje — buď zpětně
portovat, nebo označit za lokální odchylku.

## Co se NEMĚNÍ

Filozofie zůstává celá: CSS-first (třída je API), jeden soubor, žádné deps,
žádné JS hooky, showcase = dokumentace, distribuce kopírováním. Mění se jen
**názvosloví** (tokeny + varianty) a přibývá `@layer`. Jediný breaking dopad je
rename tokenů u konzumentů — proto to dělat teď, dokud jsou dva.
