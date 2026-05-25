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
    for (const token of ["--bg", "--text", "--accent", "--radius-sm", "--shadow-md"]) {
      expect(css).toContain(token);
    }
  });

  test("server.ts wires the three showcase routes", async () => {
    const code = await Bun.file("src/server.ts").text();
    expect(code).toContain('"/": index');
    expect(code).toContain('"/html": htmlShowcase');
    expect(code).toContain('"/preact": preactShowcase');
  });
});
