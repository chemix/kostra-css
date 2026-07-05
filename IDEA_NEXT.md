# IDEA_NEXT: Drobné follow-upy po sladění se shadcn kontraktem

*Stav k 2026-07-05. Nálezy QA z realizace TODO.md („Sladit kostru se shadcn theme
kontraktem", commity `2cd82d0`…`a9be7df`), které byly mimo rozsah tehdejších celků.
Žádný není blokující; každý je samostatně commitovatelný.*

## Obsah

1. [Zpřesnit formulaci migrace na intro stránce](#1-zpřesnit-formulaci-migrace-na-intro-stránce)
2. [Doplnit `--secondary` / `--secondary-foreground`](#2-doplnit---secondary----secondary-foreground)
3. [Označit Status dot jako kostra extension v CSS](#3-označit-status-dot-jako-kostra-extension-v-css)
4. [Provést rename tokenů ve warpwrapu](#4-provést-rename-tokenů-ve-warpwrapu)

---

## 1. Zpřesnit formulaci migrace na intro stránce

**Kde:** `src/client/index.html` (ř. ~139–142).

**Co:** Intro stránka popisuje migraci na shadcn slabší formulací „záměna
stylesheet, ne přepis šablon". Není to lež, ale README po celku dokumentace říká
přesněji: záměna stylesheetu **+ mechanický rename tříd na komponenty**
(`class="btn btn--outline btn--sm"` → `<Button variant="outline" size="sm">`).

**Akce:** Sjednotit formulaci s README „Filozofie" a odkázat na `MAPPING.md`.

**Hotovo, když:** intro stránka tvrdí totéž co README a hlavička `kostra.css`;
žádný ze tří textů nepopisuje migraci silněji, než jak funguje.

## 2. Doplnit `--secondary` / `--secondary-foreground`

**Kde:** `src/client/styles.css` (`:root` + dark blok), návazně `MAPPING.md`,
`SKILL.md`, showcase swatche.

**Co:** Referenční shadcn kontrakt (TODO.md sekce „Referenční shadcn theme
kontrakt") obsahuje `--secondary`/`--secondary-foreground`, kostra je nemá.
Tvrzení „`:root` blok = hotové shadcn théma" je tak o chlup silnější než realita —
migrující projekt si dnes musí secondary pár doplnit sám.

**Akce:** Zavést oba tokeny. Přirozený kandidát hodnot: dnešní vzhled
`.btn--secondary` (`--muted` pozadí + `--foreground` text) → `--secondary` může
být alias hodnoty `--muted`, `--secondary-foreground` = `--foreground`; komponenty
`.btn--secondary` a `.badge--secondary` pak přepnout na tyto tokeny (vizuál se
nezmění). Zvážit, zda tím `badge--secondary` zároveň nesrovnat se shadcn
(transparent border místo `--border-soft` — viz poznámka QA z celku 2).

**Hotovo, když:** všech 20 tokenů kontraktu z TODO.md existuje v `:root` i dark
bloku, `bun test` zelený, dokumentace (MAPPING.md „identita s kontraktem",
SKILL.md tabulka) aktualizovaná a swatche v obou showcase doplněné.

## 3. Označit Status dot jako kostra extension v CSS

**Kde:** `src/client/styles.css`, sekce Status dot (ř. ~446).

**Co:** Pravidlo v AGENTS.md („Component and naming rules") uvádí dot/status jako
příklad kostra extension a slibuje, že extensions jsou tak v CSS označené.
`badge--success` komentář nese, sekce Status dot ne. Kosmetika, ale ať CSS drží
slovo dané v AGENTS.md.

**Akce:** Doplnit k sekci Status dot komentář ve stylu
`/* kostra extension (shadcn nemá protějšek) */`. Projít i ostatní komponenty,
zda některá další extension komentář nepostrádá. Po úpravě `bun run build:css`.

**Hotovo, když:** každá komponenta bez shadcn protějšku nese extension komentář;
sync invariant tří kopií CSS platí.

## 4. Provést rename tokenů ve warpwrapu

**Kde:** `/var/www/warpwrap/src/client/styles.css` (~2 400 řádků) — **mimo tento
repozitář**, samostatná session ve warpwrapu.

**Co:** Warpwrap masivně používá staré názvy (`--muted` 53×, `--accent` 40×,
`--line` 30×, `--panel-2` 22×, …) ve staré sémantice. Dokud rename neproběhne,
je nekompatibilní s novou kostrou; detaily v TODO.md sekci 6.

**Akce:** Spustit tamtéž stejný sed skript s placeholdery (TODO.md krok 1);
`MAPPING.md` v tomto repu slouží jako tahák včetně historické tabulky
starý→nový a varování před dvěma sémantickými pastmi (`--accent`, `--muted`).
Při té příležitosti rozhodnout známý drift: `.more-menu__popup` vs. kostří
`.menu__popup` a lokální token `--accent-border-soft` (zpětně portovat do
kostry, nebo označit za lokální odchylku).

**Hotovo, když:** warpwrap nepoužívá žádný starý název tokenu (grep dle
MAPPING.md), vizuální kontrola light+dark beze změn a drift je rozhodnutý
(port, nebo zdokumentovaná odchylka).
