import { describe, expect, test } from "bun:test";
import { collectPlugins, renderCatalog, SHIPPED_FILES } from "../scripts/plugins";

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

/** The color-carrying set a palette owns — 19 shadcn + 11 kostra extensions. */
const COLOR_TOKENS = [
  "--background", "--foreground", "--card", "--card-foreground", "--popover",
  "--popover-foreground", "--primary", "--primary-foreground", "--secondary",
  "--secondary-foreground", "--muted", "--muted-foreground", "--accent",
  "--accent-foreground", "--destructive", "--destructive-foreground",
  "--border", "--input", "--ring",
  "--success", "--warning", "--border-soft", "--border-strong",
  "--surface-translucent", "--ring-destructive", "--overlay",
  "--select-chevron-color", "--shadow-sm", "--shadow-md", "--shadow-lg",
];

/** Mode-invariant structure core keeps; a palette may never touch these. */
const STRUCTURAL_TOKENS = [
  "--radius", "--radius-sm", "--radius-xs", "--radius-lg", "--radius-pill",
  "--font-sans", "--font-mono", "--transition-base", "--transition-with-shadow",
];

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
    const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");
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

  test("server.ts wires the three showcase routes", async () => {
    const code = await Bun.file("src/server.ts").text();
    expect(code).toContain('"/": index');
    expect(code).toContain('"/html": htmlShowcase');
    expect(code).toContain('"/preact": preactShowcase');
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
