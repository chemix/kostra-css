import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { collectPlugins, renderCatalog, SHIPPED_FILES } from "../scripts/plugins";
import {
  BEGIN as ZONE_BEGIN,
  CORE_TOKENS,
  END as ZONE_END,
  chevronUri,
  collectPalettes,
  renderCatalog as renderPaletteCatalog,
  renderManifest,
  renderPalette,
  renderTogglePatch,
  renderTokens,
  TOKEN_SET,
  type Palette,
} from "../scripts/palettes";

/**
 * The substitution-zone contract (docs/palette-system.md §4). The markers are
 * what makes a palette swap a five-line string operation instead of a CSS
 * parse, so their exact spelling is part of the published contract — this is
 * the one place the literals are written down.
 */
const BEGIN = "/* kostra:palette-begin */";
const END = "/* kostra:palette-end */";
/** `/* kostra palette: <id> @<version> · origin: <bundled|generated|local> *\/` */
const MANIFEST = /^\/\* kostra palette: ([a-z0-9][a-z0-9-]*) @(\d+) · origin: (bundled|generated|local) \*\/$/m;

/** Cut a stylesheet into the text before the zone, the zone, and after it. */
function splitZone(css: string): { before: string; zone: string; after: string } {
  const b = css.indexOf(BEGIN);
  const e = css.indexOf(END);
  if (b < 0 || e < 0 || e < b) throw new Error("palette markers missing or out of order");
  return {
    before: css.slice(0, b),
    zone: css.slice(b + BEGIN.length, e),
    after: css.slice(e + END.length),
  };
}

/** The color-carrying set a palette owns — 19 shadcn + 11 kostra extensions.
 *  Imported, never restated: `scripts/palettes.ts` is the single authoritative
 *  list (it also generates `palettes/TOKENS.md` from it), so a token added to
 *  the contract cannot be added to the build and forgotten here. */
const COLOR_TOKENS = TOKEN_SET;

/** Mode-invariant structure core keeps; a palette may never touch these.
 *  `color-scheme` is the one non-custom-property in the set and is asserted
 *  separately (it needs a different declaration shape). */
const STRUCTURAL_TOKENS = CORE_TOKENS.filter((t) => t.startsWith("--"));

/** Strip `/* … *\/` comments. Prose is allowed to *mention* markers, tokens and
 *  at-rules; only declarations count. */
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");

describe("kostra project", () => {
  test("keeps the package name stable", async () => {
    const pkg = await Bun.file("package.json").json();
    expect(pkg.name).toBe("kostra");
    expect(pkg.private).toBe(true);
  });

  test("ships exactly one runtime dependency (preact)", async () => {
    const pkg = await Bun.file("package.json").json();
    const deps = Object.keys(pkg.dependencies ?? {});
    expect(deps).toEqual(["preact"]);
  });

  test("design-system stylesheet exists and exposes the core tokens", async () => {
    const css = await Bun.file("src/client/styles.css").text();
    for (const token of ["--background", "--foreground", "--primary", "--radius-sm", "--shadow-md"]) {
      expect(css).toContain(token);
    }
  });

  test("no color literal lives outside the palette zone", async () => {
    // The palette system replaces the zone as a unit, so a color literal
    // anywhere else would survive the swap and keep painting the old identity.
    // Component rules may only reach colors through var() (or a color-mix()
    // over var()s), and the structural :root above the zone holds no colors at
    // all. The zone — including the transitional chevron @media block inside
    // it — is the only place a literal may live.
    const css = await Bun.file("src/client/styles.css").text();
    const { before, after } = splitZone(css);

    // Comments are prose and may legitimately quote a color; strip them.
    const components = `${before}\n${after}`.replace(/\/\*[\s\S]*?\*\//g, "");

    // Scan declaration *values* only — never property names, or
    // `white-space: nowrap` would read as the named color "white".
    const declarations = [...components.matchAll(/(?:^|[;{}])\s*([-\w]+)\s*:\s*([^;{}]*)/g)];
    expect(declarations.length).toBeGreaterThan(100); // the scan actually ran

    // Two keywords are not palette values and stay allowed: `transparent`
    // (an absent color) and `currentColor` (an indirection to `color`).
    const NAMED = new Set(
      `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen`.split(
        " ",
      ),
    );

    for (const [, property, rawValue] of declarations) {
      const value = rawValue.trim();
      expect(
        value,
        `${property}: hex literal outside the palette zone`,
      ).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      // Case-insensitive: CSS function names are keywords, so `RGB(...)` is
      // every bit as much a literal as `rgb(...)`. `color-mix(` and the
      // `in oklab` keyword stay unmatched under /i too, because \b…\( requires
      // the open paren immediately after the function name — `color-mix(`
      // has a hyphen there and `in oklab,` has a comma.
      expect(
        value,
        `${property}: color function literal outside the palette zone`,
      ).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/i);
      for (const word of value.toLowerCase().split(/[^a-z]+/)) {
        expect(NAMED.has(word), `${property}: named color "${word}"`).toBe(false);
      }
    }
  });

  test("styles.css carries the palette substitution zone", async () => {
    // The markers and the manifest are the whole machine-readable contract a
    // consumer's tooling (and the kostra-css skill) rely on: replace between
    // the markers, read the identity off the manifest. Each appears exactly
    // once, in order, and the manifest travels *inside* the zone so a swap
    // cannot leave a stale identity line behind.
    const css = await Bun.file("src/client/styles.css").text();
    expect(css.split(BEGIN).length - 1).toBe(1);
    expect(css.split(END).length - 1).toBe(1);
    expect(css.indexOf(BEGIN)).toBeLessThan(css.indexOf(END));

    const { before, zone, after } = splitZone(css);
    const manifest = zone.match(MANIFEST);
    expect(manifest, "manifest line missing or malformed inside the zone").not.toBeNull();
    // The distributable and the skill's bundled copy always carry default @1
    // (docs/palette-system.md §7); substitution happens in consumer copies.
    expect(manifest![1]).toBe("default");
    expect(manifest![2]).toBe("1");
    expect(manifest![3]).toBe("bundled");
    expect(before).not.toMatch(MANIFEST);
    expect(after).not.toMatch(MANIFEST);

    // The zone sits after the layer-order statement and before the component
    // layer, and is itself UNLAYERED — inside @layer kostra it would lose the
    // documented "override tokens in your own stylesheet" escape hatch and
    // could be beaten by any plugin's layer.
    expect(before).toContain("@layer kostra, kostra-plugins;");
    expect(before).not.toContain("@layer kostra {");
    expect(after).toContain("@layer kostra {");
    expect(zone).not.toContain("@layer");
  });

  test("colors live in one light-dark() block, structure stays outside it", async () => {
    const css = await Bun.file("src/client/styles.css").text();
    const { before, zone, after } = splitZone(css);

    // Exactly two :root rules in the zone: the single color block, plus the
    // minimal chevron @media override below it.
    expect(zone.match(/:root\s*\{/g)?.length).toBe(2);

    // Every color-carrying token is declared in the zone, and nowhere else.
    for (const token of COLOR_TOKENS) {
      const declaration = new RegExp(`^\\s*${token}:`, "m");
      expect(zone, `${token} must be declared in the palette zone`).toMatch(declaration);
      expect(before, `${token} must not be declared outside the zone`).not.toMatch(declaration);
      expect(after, `${token} must not be declared outside the zone`).not.toMatch(declaration);
    }
    // …and the mode-invariant structure the other way round.
    for (const token of STRUCTURAL_TOKENS) {
      const declaration = new RegExp(`^\\s*${token}:`, "m");
      expect(before, `${token} is core-owned structure, not palette`).toMatch(declaration);
      expect(zone, `${token} is core-owned structure, not palette`).not.toMatch(declaration);
    }
    expect(before).toMatch(/^\s*color-scheme: light dark;$/m);
    expect(zone).not.toMatch(/^\s*color-scheme:/m);

    // light-dark() is the whole point of collapsing the two blocks: a pair
    // outside the zone would be an identity value core kept for itself.
    // (Prose may name it; only declarations count.)
    expect(zone).toContain("light-dark(");
    expect(strip(before)).not.toContain("light-dark(");
    expect(strip(after)).not.toContain("light-dark(");

    // One scheme override survives in the whole file — the chevron data URI,
    // which cannot read a custom property — and it lives inside the zone
    // because it is palette data. Anything else is drift waiting to happen.
    const medias = [...strip(css).matchAll(/@media \(prefers-color-scheme: dark\)/g)];
    expect(medias.length).toBe(1);
    expect(zone).toContain("@media (prefers-color-scheme: dark)");
    const darkBlock = zone.slice(zone.indexOf("@media (prefers-color-scheme: dark)"));
    const declared = [...darkBlock.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]);
    expect(declared).toEqual(["--select-chevron"]);
  });

  test("--select-chevron data URIs are derived from --select-chevron-color", async () => {
    // A data URI cannot read a custom property, so the stroke hex is baked in.
    // The declared light-dark() pair is the source of truth; the light URI in
    // :root and the dark one in the @media override must agree with it, in
    // that order (task 14 generates both outright — this keeps them honest).
    const css = await Bun.file("src/client/styles.css").text();
    const pair = css.match(
      /--select-chevron-color:\s*light-dark\(\s*#([0-9a-fA-F]{6})\s*,\s*#([0-9a-fA-F]{6})\s*\)/,
    );
    expect(pair, "--select-chevron-color must be a light-dark() hex pair").not.toBeNull();
    const colors = [pair![1].toLowerCase(), pair![2].toLowerCase()];
    const uris = [...css.matchAll(/--select-chevron:\s*url\("([^"]*)"\)/g)].map((m) => m[1]);
    expect(uris.length).toBe(2); // light in :root, dark in the @media block
    expect(colors[0]).not.toBe(colors[1]); // or the pair proves nothing
    for (const [i, color] of colors.entries()) {
      expect(uris[i].toLowerCase()).toContain(`stroke='%23${color}'`);
    }
  });

  test("server.ts wires every showcase route", async () => {
    // One row per page the repo ships. The list has gone stale twice (once
    // when /plugins landed, once for /palettes), each time silently — a
    // showcase can only be *added* here, never quietly dropped.
    const code = await Bun.file("src/server.ts").text();
    expect(code).toContain('"/": index');
    expect(code).toContain('"/html": htmlShowcase');
    expect(code).toContain('"/preact": preactShowcase');
    expect(code).toContain('"/plugins": pluginsShowcase');
    expect(code).toContain('"/palettes": palettesShowcase');
  });

  test("distributed copies of kostra.css are in sync with the source", async () => {
    const source = await Bun.file("src/client/styles.css").text();
    const distributable = await Bun.file("public/kostra.css").text();
    const skillCopy = await Bun.file(
      ".claude/skills/kostra-css/kostra.css",
    ).text();
    expect(distributable).toBe(source);
    expect(skillCopy).toBe(source);
  });

  test("styles.css declares the plugin layer order as siblings", async () => {
    const css = await Bun.file("src/client/styles.css").text();
    expect(css).toContain("@layer kostra, kostra-plugins;");
    // A dotted `kostra.plugins` in any @layer statement/block would nest
    // plugins *inside* core, and rules written directly in a layer beat that
    // layer's sub-layers — every core rule would then outrank every plugin
    // rule regardless of specificity. (Prose mentioning it is fine.)
    expect(css).not.toMatch(/@layer[^;{]*kostra\.plugins/);
  });

  /**
   * The ONE sanctioned unlayered plugin (docs/palette-system.md §8, decision
   * 17). `theme-toggle` does not paint a component — it flips `color-scheme`
   * so core's `light-dark()` tokens re-resolve. Core's token block is
   * unlayered, and unlayered declarations sort after *every* named layer, so
   * the same rules inside `@layer kostra-plugins` would silently do nothing.
   *
   * The exemption is an id allow-list, not a frontmatter opt-out, precisely so
   * it cannot spread: a second unlayered plugin fails the test below until a
   * human argues its case here. Exempt plugins are not unchecked — they trade
   * the layer contract for the stricter one asserted in their own branch (no
   * `@layer` anywhere, `:root[data-theme]` for order-independence).
   */
  const UNLAYERED_PLUGINS = new Set(["theme-toggle"]);

  test("plugin ids and class-names are unique", async () => {
    const plugins = await collectPlugins();
    const ids = plugins.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);

    // Every plugin's rules are scoped to the sibling @layer kostra-plugins
    // (never the nested kostra.plugins, which core would outrank) and its
    // top-level class must be its id (BEM base). Guards against two plugins
    // fighting over one class name.
    const bases: string[] = [];
    for (const p of plugins) {
      const css = await Bun.file(`${p.dir}/plugin.css`).text();

      if (UNLAYERED_PLUGINS.has(p.id)) {
        // The exemption's own contract, asserted in the same breath as the
        // rule it lifts.
        // (Comments are prose — the file's header explains the layers it is
        // staying out of, so the check is on the rules, not the text.)
        expect(
          strip(css),
          `${p.id} is exempt: its rules must carry no @layer at all`,
        ).not.toContain("@layer");
        // `:root[data-theme]` (0,2,0) is what beats core's own
        // `:root { color-scheme: light dark }` (0,1,0) whichever stylesheet
        // the browser parses first; the bare form covers subtree islands.
        expect(css).toContain(':root[data-theme="dark"]');
        expect(css).toContain(':root[data-theme="light"]');
        expect(css).toMatch(/^\[data-theme="dark"\]/m);
        // The reason has to travel with the file: this one gets pasted into
        // kostra-plugins.css by hand, next to a layer block it must stay out of.
        expect(css).toContain("UNLAYERED ON PURPOSE");
        continue;
      }

      expect(css).toContain("@layer kostra-plugins {");
      expect(css).not.toContain("@layer kostra.plugins");

      // Layer order is fixed at *first registration*, so a plugin file that
      // the browser parses before kostra.css would otherwise register
      // `kostra-plugins` first and sort it BEFORE core — reviving the bug
      // this layer split fixed. Every plugin.css therefore repeats the order
      // statement ahead of its own block (a repeat is a no-op).
      const statement = css.indexOf("@layer kostra, kostra-plugins;");
      const block = css.indexOf("@layer kostra-plugins {");
      expect(statement).toBeGreaterThanOrEqual(0);
      expect(statement).toBeLessThan(block);

      expect(css).toContain(`.${p.id}`);
      bases.push(p.id);
    }
    expect(new Set(bases).size).toBe(bases.length);
  });

  test("skill plugin output matches the source (build subset)", async () => {
    const plugins = await collectPlugins();
    for (const p of plugins) {
      for (const file of SHIPPED_FILES) {
        const src = Bun.file(`${p.dir}/${file}`);
        if (!(await src.exists())) continue;
        const shipped = await Bun.file(
          `.claude/skills/kostra-css/plugins/${p.id}/${file}`,
        ).text();
        expect(shipped).toBe(await src.text());
      }
    }
  });

  test("generated catalog.md is in sync with the plugin sources", async () => {
    const onDisk = await Bun.file(
      ".claude/skills/kostra-css/plugins/catalog.md",
    ).text();
    expect(onDisk).toBe(renderCatalog(await collectPlugins()));
  });
});

/* ══ Palettes ═══════════════════════════════════════════════════════════════
 *
 * The palette library (docs/palette-system.md §9). Everything below is a drift
 * guard of the same shape as the plugin ones: the artifacts on disk — the zone
 * inside styles.css, the skill's palettes/ tree — are GENERATED, so the test
 * regenerates them from the sources and demands byte equality. A hand edit
 * anywhere downstream fails here, and the fix is always the same one line:
 * `bun run build:palettes`.
 *
 * The source-side invariants (complete token set, one light-dark() block, no
 * zone machinery authored by hand) are what makes that regeneration safe.
 */

const SKILL_PALETTES = ".claude/skills/kostra-css/palettes";

/** The argument lists of every `light-dark()` call in `css`, balanced to the
 *  matching close paren so nested `color-mix()` / `rgba()` stay intact. */
function lightDarkCalls(css: string): string[][] {
  const calls: string[][] = [];
  const needle = "light-dark(";
  for (let i = css.indexOf(needle); i >= 0; i = css.indexOf(needle, i + 1)) {
    const args: string[] = [];
    let current = "";
    let depth = 0;
    for (let j = i + needle.length - 1; j < css.length; j++) {
      const ch = css[j];
      if (ch === "(") {
        depth++;
        if (depth === 1) continue;
      } else if (ch === ")") {
        depth--;
        if (depth === 0) {
          args.push(current);
          break;
        }
      } else if (ch === "," && depth === 1) {
        args.push(current);
        current = "";
        continue;
      }
      current += ch;
    }
    calls.push(depth === 0 ? args.map((a) => a.trim()) : []); // [] = never closed
  }
  return calls;
}

describe("kostra palettes", () => {
  test("the zone markers written here are the ones the build uses", async () => {
    // This file spells the marker literals out as the published contract; the
    // build has its own copy because the skill quotes it. They are the same
    // contract, so they must agree character for character.
    expect(ZONE_BEGIN).toBe(BEGIN);
    expect(ZONE_END).toBe(END);
    expect(renderManifest("default", 1, "bundled")).toMatch(MANIFEST);
  });

  test("every palette declares exactly the required token set", async () => {
    // No partial palettes (§2): a missing token does not fall back to a
    // default, it makes the core rule that uses it render with nothing. And
    // nothing extra either — a new token name is a core change, argued
    // separately, not something a palette can smuggle in.
    const palettes = await collectPalettes();
    expect(palettes.length).toBeGreaterThan(1); // default + at least one other

    for (const p of palettes) {
      const css = strip(await Bun.file(`${p.dir}/palette.css`).text());
      const declared = [...css.matchAll(/^ {2}(--[a-z0-9-]+):/gm)].map((m) => m[1]);
      expect(new Set(declared).size, `${p.id}: a token is declared twice`).toBe(
        declared.length,
      );
      expect([...declared].sort(), `${p.id}: token set mismatch`).toEqual(
        [...TOKEN_SET].sort(),
      );
      // Core-owned structure stays out of every palette, in both directions.
      for (const token of [...STRUCTURAL_TOKENS, "color-scheme"]) {
        expect(css, `${p.id}: ${token} is core-owned, not palette`).not.toMatch(
          new RegExp(`^\\s*${token}:`, "m"),
        );
      }
    }
  });

  test("palette frontmatter is well-formed and ids are unique", async () => {
    const palettes = await collectPalettes();
    const ids = palettes.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("default"); // styles.css has nothing to carry without it

    for (const p of palettes) {
      // The id is the directory name: the skill resolves `palettes/<id>/` from
      // a catalog row, so a mismatch is a dead link in the two-tier catalog.
      expect(p.dir.endsWith(`/${p.id}`), `${p.id}: id must match its directory`).toBe(
        true,
      );
      expect(p.id).toMatch(/^[a-z0-9][a-z0-9-]*$/);
      expect(p.summary.length, `${p.id}: empty summary`).toBeGreaterThan(0);
      expect(p.tags.length, `${p.id}: no tags`).toBeGreaterThan(0);
      // A plain monotonic integer, exactly as for plugins (§2).
      expect(Number.isInteger(p.version), `${p.id}: version must be an integer`).toBe(
        true,
      );
      expect(p.version).toBeGreaterThanOrEqual(1);
    }
  });

  test("palette sources author values only — never zone machinery", async () => {
    // A palette.css is the *source* form: one :root rule of light-dark()
    // pairs. The markers, the manifest, the derived --select-chevron and the
    // dark chevron @media block are added by the renderer. Authoring one by
    // hand would produce a zone with two of it after the next render.
    for (const p of await collectPalettes()) {
      const raw = await Bun.file(`${p.dir}/palette.css`).text();
      const css = strip(raw); // QA: default/palette.css *discusses* @media in prose
      for (const machinery of [BEGIN, END, "@media", "@layer", "--select-chevron:"]) {
        expect(css, `${p.id}: ${machinery} is generated, not authored`).not.toContain(
          machinery,
        );
      }
      expect(css).not.toMatch(MANIFEST);
      expect(css.match(/:root\s*\{/g)?.length, `${p.id}: exactly one :root rule`).toBe(1);
    }
  });

  test("every light-dark() in a palette is a two-argument pair", async () => {
    // A one-armed `light-dark(#fff)` is invalid CSS that renders as *nothing*
    // — the token silently disappears in both modes, which the token-set check
    // above cannot see (the declaration is still there).
    for (const p of await collectPalettes()) {
      const css = strip(await Bun.file(`${p.dir}/palette.css`).text());
      const calls = lightDarkCalls(css);
      expect(calls.length, `${p.id}: a palette is light-dark() pairs`).toBeGreaterThan(10);
      for (const args of calls) {
        expect(args.length, `${p.id}: light-dark() takes exactly two arguments`).toBe(2);
        for (const arg of args) expect(arg.length).toBeGreaterThan(0);
      }
    }
  });

  test("the zone in styles.css is exactly renderPalette(default)", async () => {
    // The dogfood assertion, and the one that makes every hand edit inside the
    // markers a test failure: styles.css carries the output of the very
    // function the skill runs on a consumer's kostra.css. Fix = build:palettes.
    const css = await Bun.file("src/client/styles.css").text();
    const palettes = await collectPalettes();
    const def = palettes.find((p) => p.id === "default")!;
    const zone = css.slice(css.indexOf(BEGIN), css.indexOf(END) + END.length);
    expect(zone).toBe(renderPalette(def));
  });

  test("the skill palettes tree is exactly a regeneration", async () => {
    const palettes = await collectPalettes();

    // The inventory first: a palette folder left behind by a rename, or a file
    // nobody generates, is drift the content checks below would never see
    // (emitPalettes wipes the directory, so regenerating removes it).
    const expected = ["TOKENS.md", "catalog.md"];
    for (const p of palettes) {
      expected.push(p.id, `${p.id}/palette.css`, `${p.id}/README.md`);
      if (renderTogglePatch(p)) expected.push(`${p.id}/toggle-patch.css`);
    }
    const onDisk = await readdir(SKILL_PALETTES, { recursive: true });
    expect([...onDisk].sort()).toEqual(expected.sort());

    for (const p of palettes) {
      // The emitted palette.css is the zone itself — the exact string a splice
      // drops between the markers, so the skill never has to render anything.
      expect(
        await Bun.file(`${SKILL_PALETTES}/${p.id}/palette.css`).text(),
        `${p.id}/palette.css is generated — run build:palettes`,
      ).toBe(`${renderPalette(p)}\n`);
      expect(await Bun.file(`${SKILL_PALETTES}/${p.id}/README.md`).text()).toBe(
        await Bun.file(`${p.dir}/README.md`).text(),
      );
      const patch = renderTogglePatch(p);
      if (patch) {
        expect(
          await Bun.file(`${SKILL_PALETTES}/${p.id}/toggle-patch.css`).text(),
          `${p.id}/toggle-patch.css is generated — run build:palettes`,
        ).toBe(patch);
      }
    }
  });

  test("generated catalog.md and TOKENS.md are in sync with the sources", async () => {
    const palettes = await collectPalettes();
    expect(await Bun.file(`${SKILL_PALETTES}/catalog.md`).text()).toBe(
      renderPaletteCatalog(palettes),
    );
    expect(await Bun.file(`${SKILL_PALETTES}/TOKENS.md`).text()).toBe(renderTokens());
    // The catalog is the two-tier index: one row per palette, each linking to
    // a folder that exists.
    for (const p of palettes) {
      expect(await Bun.file(`${SKILL_PALETTES}/catalog.md`).text()).toContain(
        `[${p.id}](${p.id}/README.md)`,
      );
    }
  });

  test("every derived chevron URI encodes its palette's declared color", async () => {
    // Extends the styles.css check to the whole library: a data URI cannot
    // read a custom property, so each palette bakes its own hex — light in
    // :root, dark in the zone's @media block, and both again in the toggle
    // patch. All four strings come from one declared value; this is what
    // proves they still do.
    for (const p of await collectPalettes()) {
      const rendered = renderPalette(p);
      const uris = [...rendered.matchAll(/--select-chevron:\s*(url\("[^"]*"\))/g)].map(
        (m) => m[1],
      );
      const { light, dark } = p.chevron;
      expect(uris.length, `${p.id}: light in :root, dark in the @media block`).toBe(
        dark === null ? 1 : 2,
      );
      expect(uris[0]).toBe(chevronUri(light));
      expect(uris[0].toLowerCase()).toContain(
        `stroke='%23${light.slice(1).toLowerCase()}'`,
      );
      if (dark === null) continue;
      expect(light.toLowerCase()).not.toBe(dark.toLowerCase()); // or the pair proves nothing
      expect(uris[1]).toBe(chevronUri(dark));

      // The toggle patch (§8) restates those same two URIs, unlayered, under
      // :root[data-theme]. It exists exactly when the color is mode-dependent.
      const patch = renderTogglePatch(p)!;
      expect(patch).not.toBeNull();
      expect(patch).toContain(`:root[data-theme="light"] {\n  --select-chevron: ${uris[0]}`);
      expect(patch).toContain(`:root[data-theme="dark"] {\n  --select-chevron: ${uris[1]}`);
      expect(strip(patch), `${p.id}: the patch must be unlayered`).not.toContain("@layer");
    }
  });
});

/* ── Author errors in a palette source ───────────────────────────────────────
 *
 * The renderer finds the `:root` rule and the `--select-chevron-color`
 * declaration by scanning text, so what it must never do is find them in
 * PROSE — a palette.css comment legitimately talks about both. These run the
 * real collector over throwaway fixtures (in tmp, never in the repo tree) and
 * assert each broken assumption is named out loud instead of quietly rendering
 * something surprising.
 */

/** A minimal but valid palette source, generated from the authoritative token
 *  set so the fixture cannot fall behind the contract. */
const FIXTURE_CSS = [
  "/* palette: fixture — built by the skeleton test, never on disk in the repo. */",
  ":root {",
  ...TOKEN_SET.map((t) =>
    t === "--select-chevron-color"
      ? `  ${t}: light-dark(#626760, #8a93a0);`
      : `  ${t}: light-dark(#171a1f, #e6e8eb);`,
  ),
  "}",
  "",
].join("\n");

const FIXTURE_README = `---
id: fixture
summary: throwaway fixture
version: 1
tags: [test]
---
`;

/** Run the real `collectPalettes()` over a one-palette fixture directory. */
async function collectFixture(css: string): Promise<Palette[]> {
  const dir = await mkdtemp(join(tmpdir(), "kostra-palette-fixture-"));
  try {
    await mkdir(join(dir, "fixture"));
    await writeFile(join(dir, "fixture", "palette.css"), css, "utf8");
    await writeFile(join(dir, "fixture", "README.md"), FIXTURE_README, "utf8");
    return await collectPalettes(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

describe("palette source parsing", () => {
  test("the fixture itself is a valid palette", async () => {
    const [p] = await collectFixture(FIXTURE_CSS);
    expect(p.id).toBe("fixture");
    expect(p.chevron).toEqual({ light: "#626760", dark: "#8a93a0" });
    expect(renderPalette(p)).toContain(`  --select-chevron: ${chevronUri("#626760")};`);
  });

  test("a `:root {` inside a comment is prose, not the rule", async () => {
    const css = FIXTURE_CSS.replace(
      ":root {",
      "/* the block below is the one :root { rule */\n:root {",
    );
    const [p] = await collectFixture(css);
    // The body starts at the real rule, and the prose above it is dropped.
    expect(p.body.startsWith(":root {")).toBe(true);
    expect(p.body).not.toContain("the block below");

    // …and with no real rule at all, the mention is not silently accepted as
    // one (which would slice the body from inside a comment).
    await expect(
      collectFixture("/* mentions :root { in prose */\nhtml { color: red }\n"),
    ).rejects.toThrow(/no top-level `:root \{` rule/);
  });

  test("a second :root rule is refused, not silently dropped", async () => {
    // The renderer keeps everything from the first rule onwards, so a stray
    // second block would land in the zone and be validated as one palette.
    await expect(
      collectFixture(`${FIXTURE_CSS}\n:root {\n  --background: red;\n}\n`),
    ).rejects.toThrow(/exactly one top-level `:root` rule, found 2/);
  });

  test("--select-chevron-color mentioned in prose never wins over the declaration", async () => {
    // The regression this guards: a two-space-indented mention in a comment
    // ABOVE the real declaration used to match first, putting the derived
    // --select-chevron inside the comment and painting the wrong chevron.
    const css = FIXTURE_CSS.replace(
      "  --select-chevron-color:",
      [
        "  /* Historically this was",
        "  --select-chevron-color: light-dark(#ff0000, #ff0000);",
        "  and it must stay prose. */",
        "  --select-chevron-color:",
      ].join("\n"),
    );
    const [p] = await collectFixture(css);
    expect(p.chevron).toEqual({ light: "#626760", dark: "#8a93a0" });
    const rendered = renderPalette(p);
    expect(rendered).toContain(`  --select-chevron: ${chevronUri("#626760")};`);
    expect(rendered).not.toContain("%23ff0000");
    // Inserted after the real declaration, i.e. after the comment block.
    expect(rendered.indexOf("--select-chevron:")).toBeGreaterThan(
      rendered.indexOf("and it must stay prose"),
    );
  });

  test("a trailing comment on the chevron declaration still renders", async () => {
    // The declaration ends its line as far as CSS is concerned; the comment is
    // masked before the insertion point is measured, so the derived token
    // lands on the next line and the comment survives untouched.
    const [p] = await collectFixture(
      FIXTURE_CSS.replace(
        "  --select-chevron-color: light-dark(#626760, #8a93a0);",
        "  --select-chevron-color: light-dark(#626760, #8a93a0); /* = muted */",
      ),
    );
    expect(renderPalette(p)).toContain(
      `  --select-chevron-color: light-dark(#626760, #8a93a0); /* = muted */\n` +
        `  --select-chevron: ${chevronUri("#626760")};\n`,
    );
  });

  test("a chevron declaration the renderer cannot insert after is an error", async () => {
    // Two shapes with no defined insertion point. Both used to reach the same
    // bare "could not place the derived --select-chevron" (or, worse, matched
    // the wrong line); now each is named with the rule it broke.

    // Another declaration follows on the same line.
    await expect(
      collectFixture(
        FIXTURE_CSS.replace(
          "  --select-chevron-color: light-dark(#626760, #8a93a0);",
          "  --select-chevron-color: light-dark(#626760, #8a93a0); --input: red;",
        ),
      ),
    ).rejects.toThrow(/must be a single declaration indented two spaces/);

    // Not the two-space declaration indent the renderer writes — caught one
    // step earlier still, by the token-set check, which reads the same shape.
    await expect(
      collectFixture(FIXTURE_CSS.replace("  --select-chevron-color:", "\t--select-chevron-color:")),
    ).rejects.toThrow(/missing: --select-chevron-color/);

    // Declared twice: no single insertion point either.
    await expect(
      collectFixture(
        FIXTURE_CSS.replace(
          "  --select-chevron-color: light-dark(#626760, #8a93a0);",
          "  --select-chevron-color: light-dark(#626760, #8a93a0);\n" +
            "  --select-chevron-color: light-dark(#111111, #222222);",
        ),
      ),
    ).rejects.toThrow(/declared 2 times/);
  });

  test("a commented-out token counts as missing, not as declared", async () => {
    await expect(
      collectFixture(
        FIXTURE_CSS.replace(
          "  --warning: light-dark(#171a1f, #e6e8eb);",
          "  /* --warning: light-dark(#171a1f, #e6e8eb); */",
        ),
      ),
    ).rejects.toThrow(/token set mismatch[\s\S]*missing: --warning/);
  });
});
