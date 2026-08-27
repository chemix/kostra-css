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
