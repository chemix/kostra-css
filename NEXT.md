# NEXT: kostra — navazující práce po plugin & palette systému

Plugin systém (9 pluginů včetně `theme-toggle`) i palette systém (`default`,
`monochrome`, `light-dark()` substituční zóna, `build:palettes`, skeleton
invarianty + kaskádová sonda, runtime procedura ve skillu, `/palettes`
showcase, pravidla v `AGENTS.md` / `MAPPING.md` / `CONTRIBUTING.md`) jsou
hotové a ověřené: `bun test` = 59 pass / 2381 asercí lokálně i v CI
(GitHub Pages workflow, `CASCADE_REQUIRED=1`, běh ze 2026-08-31 zelený).

**Současný stav a plánovaný výsledek:** zbývá jediné otevřené rozhodnutí
maintainera — zda paletu `default` vydat ve verzi 2 s opravou dvou
zdokumentovaných kontrastních odchylek, nebo odchylky vědomě ponechat.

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
