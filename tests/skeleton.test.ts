import { describe, expect, test } from "bun:test";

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
});
