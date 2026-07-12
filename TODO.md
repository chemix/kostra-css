# TODO: Drobné follow-upy po sladění se shadcn kontraktem

*Stav k 2026-07-05. Nálezy QA z realizace epicu „Sladit kostru se shadcn theme
kontraktem" (commity `2cd82d0`…`a9be7df`), které byly mimo rozsah tehdejších celků.
Žádný není blokující; každý je samostatně commitovatelný.*

*Doplněno 2026-07-12: úkoly 1–4 hotové (kostra `2beb910`…`a46b306`, warpwrap
`530a59b`). Úkoly 5–6 jsou nové nálezy z jejich realizace — hlavně z ostrého
běhu sed skriptu při renamu warpwrapu.*

## Obsah

1. [x] [Zpřesnit formulaci migrace na intro stránce](#1-zpřesnit-formulaci-migrace-na-intro-stránce)
2. [x] [Doplnit `--secondary` / `--secondary-foreground`](#2-doplnit---secondary----secondary-foreground)
3. [x] [Označit Status dot jako kostra extension v CSS](#3-označit-status-dot-jako-kostra-extension-v-css)
4. [x] [Provést rename tokenů ve warpwrapu](#4-provést-rename-tokenů-ve-warpwrapu)
5. [x] [Opravit sed skript a poznámky v MAPPING.md podle ostrého běhu](#5-opravit-sed-skript-a-poznámky-v-mappingmd-podle-ostrého-běhu)
6. [ ] [Uklidit zbytky po renamu ve warpwrapu](#6-uklidit-zbytky-po-renamu-ve-warpwrapu)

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

**Co:** Referenční shadcn theme kontrakt obsahuje
`--secondary`/`--secondary-foreground`, kostra je nemá — seznam v MAPPING.md
(„Tokeny shadcn kontraktu — identita") je proto o tenhle pár kratší.
Tvrzení „`:root` blok = hotové shadcn théma" je tak o chlup silnější než realita —
migrující projekt si dnes musí secondary pár doplnit sám.

**Akce:** Zavést oba tokeny. Přirozený kandidát hodnot: dnešní vzhled
`.btn--secondary` (`--muted` pozadí + `--foreground` text) → `--secondary` může
být alias hodnoty `--muted`, `--secondary-foreground` = `--foreground`; komponenty
`.btn--secondary` a `.badge--secondary` pak přepnout na tyto tokeny (vizuál se
nezmění). Zvážit, zda tím `badge--secondary` zároveň nesrovnat se shadcn
(transparent border místo `--border-soft` — viz poznámka QA z celku 2).

**Hotovo, když:** všech 20 tokenů shadcn kontraktu (18 ze seznamu v MAPPING.md
+ doplněný secondary pár) existuje v `:root` i dark bloku, `bun test` zelený,
dokumentace (MAPPING.md „identita s kontraktem", SKILL.md tabulka)
aktualizovaná a swatche v obou showcase doplněné.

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
je nekompatibilní s novou kostrou.

**Akce:** Spustit tamtéž sed skript s placeholdery z `MAPPING.md` (sekce
„Historické mapování"); tamtéž je i tabulka starý→nový a varování před dvěma
sémantickými pastmi (`--accent`, `--muted`).
Při té příležitosti rozhodnout známý drift: `.more-menu__popup` vs. kostří
`.menu__popup` a lokální token `--accent-border-soft` (zpětně portovat do
kostry, nebo označit za lokální odchylku).

**Hotovo, když:** warpwrap nepoužívá žádný starý název tokenu (grep dle
MAPPING.md), vizuální kontrola light+dark beze změn a drift je rozhodnutý
(port, nebo zdokumentovaná odchylka).

## 5. Opravit sed skript a poznámky v MAPPING.md podle ostrého běhu

**Kde:** `MAPPING.md`, sekce „Historické mapování" (sed skript + poznámky u
tabulky starý→nový).

**Co:** Ostrý běh při renamu warpwrapu (commit `530a59b` tamtéž) odhalil tři
vady dokumentace:

a) Tvrzení, že skript přejmenuje `--on-danger` „ve dvou krocích", je mylné —
   pattern `s/--danger/--destructive/` na `--on-danger` nematchne (před
   „danger" je jen jedna pomlčka). Developer to musel řešit ručně.
b) Skript nepokrývá `--ring-accent`, `--ring-danger` ani `--radius-md`,
   ačkoli v tabulce jsou. Ring pár navíc mění sémantiku (hotový box-shadow →
   jen barva), takže nejde o prostý rename — na místech použití je potřeba
   ruční kompozice `box-shadow: 0 0 0 3px var(--ring)`.
c) Chybí varování, že sed zasáhne i ne-CSS stringy. Reálný případ: CLI flag
   `--dangerously-skip-permissions` v TSX string literálu skončil jako
   neexistující `--destructiveously-skip-permissions` — chytila to až QA.

**Akce:** Doplnit do skriptu `-e 's/--on-danger/--destructive-foreground/g'`
**před** řádek s `--danger` (a smazat mylnou poznámku o dvou krocích);
u `--ring-*`/`--radius-md` buď doplnit sed řádky, nebo je explicitně označit
za ruční kroky s postupem; přidat varování „skript pouštěj jen na CSS, u
TSX/TS/HTML projdi zásahy ručně" + doporučený post-check (grep na zkomolená
slova — nové názvy následované dalším písmenem, např. `destructiveously`).

**Hotovo, když:** skript aplikovaný na fixture se všemi starými názvy z
tabulky přejmenuje vše včetně `--on-danger`; žádné tvrzení v MAPPING.md
neodporuje skutečnému chování skriptu; varování před ne-CSS stringy a
post-check jsou v sekci uvedené.

## 6. Uklidit zbytky po renamu ve warpwrapu

**Kde:** `/var/www/warpwrap` — **mimo tento repozitář**, samostatná session
(nebo subagent) tamtéž.

**Co:** Nálezy z realizace úkolu 4, vědomě ponechané mimo rozsah renamu:

a) Kořenový `agent.html` (mimo `src/`) má vlastní izolovanou mini-paletu se
   staro-stylovými názvy tokenů, ale jinými hodnotami — bez vazby na
   `styles.css`. Rozhodnout: převést na nové názvy/kostří tokeny, nebo u
   palety zdokumentovat, že je záměrně izolovaná.
b) `--primary-border-softer` je definovaný, ale nikde nepoužitý (nepoužitý
   byl už před renamem). Smazat, nebo najít použití.
c) Tailwind scanner generuje mrtvou utility `text-(--danger)` z prózy ve
   warpwrap `TODO.md` — bez efektu, ale šum v generovaném CSS. Zvážit
   vyloučení markdownů ze scanneru (`@source` konfigurace), nebo přeformulovat
   text.

**Hotovo, když:** všechna tři místa mají rozhodnutí provedené a zapsané
(úprava, nebo komentář se zdůvodněním); `bun test` warpwrapu zelený a
rozpracované WIP soubory (`src/auth.ts`, `src/client/App.tsx`,
`tests/auth.test.ts`) zůstaly nedotčené.
