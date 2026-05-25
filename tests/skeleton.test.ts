import { describe, expect, test } from "bun:test";

describe("project skeleton", () => {
  test("keeps the package name stable", async () => {
    const pkg = await Bun.file("package.json").json();

    expect(pkg.name).toBe("kostra");
    expect(pkg.private).toBe(true);
  });
});
