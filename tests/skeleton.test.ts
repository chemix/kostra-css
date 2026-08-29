import { describe, expect, test } from "bun:test";
import { collectPlugins, renderCatalog, SHIPPED_FILES } from "../scripts/plugins";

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

  test("no color literal lives outside the token blocks", async () => {
    // The palette system replaces the token blocks as a unit, so a color
    // literal anywhere else would survive the swap and keep painting the old
    // identity. Component rules may only reach colors through var() (or a
    // color-mix() over var()s).
    const css = await Bun.file("src/client/styles.css").text();

    // Everything from the component layer on is out-of-zone territory. The
    // token blocks (:root + the dark @media) sit above it.
    const layerStart = css.indexOf("@layer kostra {");
    expect(layerStart).toBeGreaterThan(0);

    // Comments are prose and may legitimately quote a color; strip them.
    const components = css.slice(layerStart).replace(/\/\*[\s\S]*?\*\//g, "");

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
        `${property}: hex literal outside the token blocks`,
      ).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      // Case-insensitive: CSS function names are keywords, so `RGB(...)` is
      // every bit as much a literal as `rgb(...)`. `color-mix(` and the
      // `in oklab` keyword stay unmatched under /i too, because \b…\( requires
      // the open paren immediately after the function name — `color-mix(`
      // has a hyphen there and `in oklab,` has a comma.
      expect(
        value,
        `${property}: color function literal outside the token blocks`,
      ).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/i);
      for (const word of value.toLowerCase().split(/[^a-z]+/)) {
        expect(NAMED.has(word), `${property}: named color "${word}"`).toBe(false);
      }
    }
  });

  test("--select-chevron data URIs are derived from --select-chevron-color", async () => {
    // A data URI cannot read a custom property, so the stroke hex is baked in.
    // The declared color is the source of truth; the URI must agree with it
    // (task 14 generates the URI outright — this keeps the pair honest now).
    const css = await Bun.file("src/client/styles.css").text();
    const colors = [...css.matchAll(/--select-chevron-color:\s*#([0-9a-fA-F]{6})/g)].map(
      (m) => m[1].toLowerCase(),
    );
    const uris = [...css.matchAll(/--select-chevron:\s*url\("([^"]*)"\)/g)].map((m) => m[1]);
    expect(colors.length).toBe(2); // light + dark
    expect(uris.length).toBe(colors.length);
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
