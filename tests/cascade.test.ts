/*
 * Behavioral smoke test for the plugin layer cascade.
 *
 * tests/skeleton.test.ts guards the *text* of the layer contract (the sibling
 * `@layer kostra, kostra-plugins;` statement, its repetition at the top of
 * every plugin.css). This file guards the *behavior*: it loads the real built
 * artifacts into a real rendering engine and reads back computed colors, so a
 * change that keeps the text plausible but breaks the cascade — a nested
 * `kostra.plugins`, a dropped order statement, a plugin rule written outside
 * its layer — fails here instead of shipping.
 *
 * Three facts, in both stylesheet load orders:
 *   1. a plugin rule beats the core rule it targets
 *      (`.menubar__item { color: inherit }` over `a { color: var(--primary) }`),
 *   2. a consumer's unlayered CSS beats both layers,
 *   3. neither depends on which stylesheet the browser parses first — the
 *      adversarial order (plugin CSS before kostra.css) is what Bun's dev
 *      server serves and what a consumer can easily produce.
 *
 * Engine: Bun.WebView (Bun >= 1.4), headless. macOS drives system WebKit;
 * Linux/Windows drive an installed Chrome/Chromium/Edge/Brave over CDP. Where
 * neither is available — older Bun, or a headless box with no browser — the
 * whole suite SKIPS rather than fails, so `bun test` stays green for
 * contributors on any setup.
 *
 * A skip is not a pass, though, so a skip must never be how this guard dies in
 * CI. Setting CASCADE_REQUIRED=1 turns an unavailable backend into a hard
 * failure instead of a skip; the Pages workflow sets it. See CONTRIBUTING.md.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(import.meta.dir, "..");
const CORE_CSS = pathToFileURL(join(ROOT, "public", "kostra.css")).href;
const PLUGIN_CSS = pathToFileURL(
  join(ROOT, "src", "client", "plugins", "menubar", "plugin.css"),
).href;

/** The stylesheet order under test. `adversarial` puts the plugin first. */
type Order = "normal" | "adversarial";

/**
 * A page carrying one probe per cascade fact. The unlayered <style> is emitted
 * *before* both stylesheets on purpose: source order would lose it, the
 * cascade's layer rules must win it anyway.
 */
function fixture(order: Order): string {
  const links = [
    `<link rel="stylesheet" href="${CORE_CSS}">`,
    `<link rel="stylesheet" href="${PLUGIN_CSS}">`,
  ];
  if (order === "adversarial") links.reverse();

  return `<!doctype html>
<html><head><meta charset="utf-8"><title>kostra cascade probe</title>
<style>/* the consumer's unlayered utility */ .probe-unlayered { color: var(--destructive); }</style>
${links.join("\n")}
</head>
<body>
  <div class="menubar">
    <a id="probe-plugin" class="menubar__item" href="#">plugin over core</a>
    <a id="probe-unlayered" class="menubar__item probe-unlayered" href="#">consumer over both</a>
  </div>
  <a id="probe-core" href="#">core</a>
</body></html>`;
}

/**
 * Read the three probes plus the tokens they are expected to resolve to.
 * Expectations come from the live custom properties, never from hardcoded hex,
 * so retuning a token cannot break this test — and so light/dark defaults in
 * the engine are irrelevant.
 */
const READ_PROBES = `(() => {
  const norm = (value) => {
    const el = document.createElement("span");
    el.style.color = value.trim();
    document.body.appendChild(el);
    const computed = getComputedStyle(el).color;
    el.remove();
    return computed;
  };
  const token = (name) =>
    norm(getComputedStyle(document.documentElement).getPropertyValue(name));
  const probe = (id) => getComputedStyle(document.getElementById(id)).color;
  return {
    sheets: document.styleSheets.length,
    plugin: probe("probe-plugin"),
    core: probe("probe-core"),
    unlayered: probe("probe-unlayered"),
    foreground: token("--foreground"),
    primary: token("--primary"),
    destructive: token("--destructive"),
  };
})()`;

type Probes = {
  sheets: number;
  plugin: string;
  core: string;
  unlayered: string;
  foreground: string;
  primary: string;
  destructive: string;
};

// A WebView is expensive to start, so the suite shares one and re-navigates.
// The constructor throws when no browser backend is available; that is the
// skip signal, not a failure.
let view: any = null;
let scratch = "";
let unavailable = "";

try {
  const WebView = (Bun as unknown as { WebView?: new (o: unknown) => unknown })
    .WebView;
  if (typeof WebView !== "function") {
    throw new Error("Bun.WebView is not available (needs Bun >= 1.4)");
  }
  view = new WebView({ headless: true, width: 800, height: 600 });
  await (view as any).navigate("data:text/html,<title>probe</title>");
} catch (error) {
  unavailable = error instanceof Error ? error.message : String(error);
  view = null;
}

describe.skipIf(view === null)("plugin layer cascade (rendered)", () => {
  beforeAll(async () => {
    scratch = await mkdtemp(join(tmpdir(), "kostra-cascade-"));
  });

  afterAll(async () => {
    await view?.close?.();
    if (scratch) await rm(scratch, { recursive: true, force: true });
  });

  async function probes(order: Order): Promise<Probes> {
    const file = join(scratch, `${order}.html`);
    await writeFile(file, fixture(order), "utf8");
    await view.navigate(pathToFileURL(file).href);
    return (await view.evaluate(READ_PROBES)) as Probes;
  }

  for (const order of ["normal", "adversarial"] as const) {
    describe(`${order} load order`, () => {
      let p: Probes;
      beforeAll(async () => {
        p = await probes(order);
      });

      test("both stylesheets actually loaded", () => {
        // Guards against a silently 404'd file:// link turning every
        // assertion below into a vacuous pass.
        expect(p.sheets).toBe(3); // unlayered <style> + core + plugin
        // The three expected colors must be mutually distinct, or the
        // assertions could not tell the layers apart.
        expect(new Set([p.foreground, p.primary, p.destructive]).size).toBe(3);
      });

      test("a plugin rule beats the core rule it targets", () => {
        // `.menubar__item { color: inherit }` (kostra-plugins) over
        // `a { color: var(--primary) }` (kostra) — inherits .menubar's
        // --foreground. Under a nested `kostra.plugins`, or with the layer
        // order registered plugin-first, core would win and this reads
        // --primary instead.
        expect(p.plugin).toBe(p.foreground);
        expect(p.plugin).not.toBe(p.primary);
      });

      test("a core rule still applies where no plugin targets it", () => {
        expect(p.core).toBe(p.primary);
      });

      test("unlayered consumer CSS beats both layers", () => {
        expect(p.unlayered).toBe(p.destructive);
      });
    });
  }

  test("both load orders agree", async () => {
    const normal = await probes("normal");
    const adversarial = await probes("adversarial");
    expect(adversarial.plugin).toBe(normal.plugin);
    expect(adversarial.core).toBe(normal.core);
    expect(adversarial.unlayered).toBe(normal.unlayered);
  });
});

if (view === null) {
  if (Bun.env.CASCADE_REQUIRED === "1") {
    // CI opts in to this: the cascade guard is worthless if the day it would
    // have caught a regression is also the day the browser went missing and
    // the suite quietly reported green. Declared only on this path, so an
    // ordinary run's test count is unchanged.
    test("a browser backend is available (CASCADE_REQUIRED=1)", () => {
      throw new Error(
        `cascade test required but no browser backend available: ${unavailable}`,
      );
    });
  } else {
    console.log(`[cascade] skipped: ${unavailable}`);
  }
}
