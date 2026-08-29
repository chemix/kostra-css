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
import {
  collectPalettes,
  renderPalette,
  renderTogglePatch,
  splicePalette,
} from "../scripts/palettes";

const ROOT = resolve(import.meta.dir, "..");
const CORE_CSS = pathToFileURL(join(ROOT, "public", "kostra.css")).href;
const PLUGIN_CSS = pathToFileURL(
  join(ROOT, "src", "client", "plugins", "menubar", "plugin.css"),
).href;
/** The shipped `theme-toggle` plugin, inlined verbatim into the probe page
 *  below — the suite tests the real artifact, not a paraphrase of it. */
const TOGGLE_CSS = await Bun.file(
  join(ROOT, "src", "client", "plugins", "theme-toggle", "plugin.css"),
).text();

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
  // Scratch space for the generated fixture pages and the spliced stylesheet.
  // Both suites below share it; nothing here ever writes into the repo.
  scratch = await mkdtemp(join(tmpdir(), "kostra-cascade-"));
} catch (error) {
  unavailable = error instanceof Error ? error.message : String(error);
  view = null;
}

// Shared teardown: declared at module level, not inside a describe, because
// the first describe's afterAll would otherwise close the view before the
// second one runs.
afterAll(async () => {
  await view?.close?.();
  if (scratch) await rm(scratch, { recursive: true, force: true });
});

/** Write a fixture page into the scratch dir, load it, run `script` in it. */
async function evaluatePage(name: string, html: string, script: string) {
  const file = join(scratch, `${name}.html`);
  await writeFile(file, html, "utf8");
  await view.navigate(pathToFileURL(file).href);
  return await view.evaluate(script);
}

describe.skipIf(view === null)("plugin layer cascade (rendered)", () => {
  async function probes(order: Order): Promise<Probes> {
    return (await evaluatePage(order, fixture(order), READ_PROBES)) as Probes;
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

/* ══ Palette substitution ═══════════════════════════════════════════════════
 *
 * tests/skeleton.test.ts proves the *text* of a swap: the zone in styles.css
 * is byte-for-byte `renderPalette(default)`, every palette declares the whole
 * token set, the emitted files are a regeneration. None of that proves a
 * palette other than `default` actually paints.
 *
 * So this suite performs the real operation — `splicePalette()` on a scratch
 * copy of the shipped kostra.css, exactly as the skill does in a consumer's
 * project (the repo file is never touched) — loads the result into the engine
 * and reads back computed colors:
 *
 *   1. every probed token resolves to `monochrome`'s LIGHT value by default,
 *      and to its DARK value where the used `color-scheme` is dark — from the
 *      one `light-dark()` block, with no dark stylesheet anywhere;
 *   2. the values are the palette's own, not the ones `default` ships (so a
 *      splice that silently no-ops cannot pass);
 *   3. `[data-theme="dark"]` on <html> paints the whole document dark, subtree
 *      islands flip only themselves and nest, and the unlayered
 *      `:root[data-theme]` rule out-specifies the zone's own `color-scheme`
 *      whichever stylesheet the engine parsed first (§8);
 *   4. plugin-beats-core and unlayered-beats-both still hold under the swapped
 *      palette, in light and dark, in both stylesheet orders;
 *   5. the `<select>` chevron — the one token `color-scheme` cannot reach —
 *      follows the toggle through the palette's generated `toggle-patch.css`,
 *      and, as documented, does NOT follow a subtree island.
 *
 * The `[data-theme]` rules come from the shipped
 * `plugins/theme-toggle/plugin.css`, read off disk and inlined — this suite
 * tests the artifact a consumer installs, so a change to it that breaks the
 * toggle fails here.
 *
 * Both halves of a toggle are covered: pages loaded WITH the attribute (the
 * server-rendered / anti-FOUC path) and the attribute flipped at RUNTIME on an
 * already-painted document (what the example's button does).
 *
 * Task 15 recorded a suspicion that a runtime `color-scheme` change does not
 * re-resolve `light-dark()` on nodes that already exist. It was tracked down
 * while writing this suite and it is NOT an engine bug: kostra transitions
 * `color` (150ms, `--transition-base`), and `getComputedStyle` during a
 * running transition returns the interpolated frame — read one tick after the
 * flip, an element mid-transition still reports the old color while an element
 * with no transition already reports the new one. Wait for the animations to
 * finish (`settle()` below) and every node re-resolves, in both directions and
 * back to "system", on Chromium 151 (Bun.WebView) and 152 (CDP). No repaint
 * nudge is needed in the plugin, and the assertions below are the standing
 * guard for that.
 *
 * A second measurement trap, this one a property of custom properties:
 * `getComputedStyle(el).getPropertyValue("--foo")` returns the *unresolved*
 * `light-dark(a, b)` token stream in every scheme — the pair is resolved by
 * the property that consumes it. Read tokens through a real declaration
 * (`style.color = "var(--foo)"`), as the probes here do, or the measurement
 * looks frozen while the page is in fact retinting.
 */

/** Tokens probed end-to-end. Each is a plain `light-dark(#hex, #hex)` pair in
 *  both bundled palettes, so the expected values can be read off the source. */
const PROBED_TOKENS = [
  "--background",
  "--foreground",
  "--primary",
  "--muted-foreground",
  "--border",
  "--destructive",
];

/** Read the light/dark halves of `names` out of a palette body. */
function hexPairs(body: string, names: string[]): Record<string, [string, string]> {
  const out: Record<string, [string, string]> = {};
  for (const name of names) {
    const m = body.match(
      new RegExp(`^ {2}${name}: light-dark\\((#[0-9a-fA-F]{3,8}), (#[0-9a-fA-F]{3,8})\\);`, "m"),
    );
    if (!m) throw new Error(`${name} is not a plain light-dark() hex pair`);
    out[name] = [m[1], m[2]];
  }
  return out;
}

/** The probe page: the spliced stylesheet, the menubar plugin, a consumer's
 *  unlayered utility and a full theme-toggle install (plugin.css + the
 *  palette's chevron patch) — plus one scope per scheme.
 *  `theme` is the `data-theme` the document loads with (`null` = follow the
 *  OS, the state a toggle must be able to return to). */
function paletteFixture(
  cssHref: string,
  order: Order,
  theme: string | null,
  patch: string,
): string {
  const links = [
    `<link rel="stylesheet" href="${cssHref}">`,
    `<link rel="stylesheet" href="${PLUGIN_CSS}">`,
  ];
  if (order === "adversarial") links.reverse();

  return `<!doctype html>
<html${theme ? ` data-theme="${theme}"` : ""}><head><meta charset="utf-8"><title>kostra palette probe</title>
<style>/* the consumer's unlayered utility */ .probe-unlayered { color: var(--destructive); }</style>
<style>/* the shipped theme-toggle plugin.css, verbatim — unlayered on purpose (§8),
   and emitted BEFORE both <link>s so source order alone would lose it */
${TOGGLE_CSS}
/* …and the INSTALLED palette's generated toggle-patch.css, the other half of
   the install: the chevron is a baked data URI, the one palette value
   light-dark() cannot carry. */
${patch}</style>
${links.join("\n")}
</head>
<body>
  <div id="document-scope">
    <div class="menubar">
      <a id="probe-plugin" class="menubar__item" href="#">plugin over core</a>
      <a id="probe-unlayered" class="menubar__item probe-unlayered" href="#">consumer over both</a>
    </div>
    <a id="probe-core" href="#">core</a>
  </div>
  <div id="dark-island" data-theme="dark">
    <div class="menubar">
      <a id="probe-plugin-island" class="menubar__item" href="#">plugin over core, dark</a>
    </div>
    <a id="probe-core-island" href="#">core, dark</a>
    <select id="probe-chevron-island" class="select"><option>island</option></select>
    <div id="light-island" data-theme="light">nested back to light</div>
  </div>
  <select id="probe-chevron" class="select"><option>document</option></select>
</body></html>`;
}

/** Resolve the probed tokens in each scope and normalize the expected hexes in
 *  the same engine, so the comparison is rgb() against rgb(). */
function readPalette(expected: unknown, tokens: string[]): string {
  return `(async () => {
  const EXPECT = ${JSON.stringify(expected)};
  const NAMES = ${JSON.stringify(tokens)};
  const norm = (value) => {
    const el = document.createElement("span");
    el.style.color = value;
    document.body.appendChild(el);
    const computed = getComputedStyle(el).color;
    el.remove();
    return computed;
  };
  // light-dark() resolves against the *element's* used color-scheme, so every
  // token is read on a span inside the scope under test.
  const readIn = (id) => {
    const scope = document.getElementById(id);
    return Object.fromEntries(NAMES.map((name) => {
      const el = document.createElement("span");
      el.style.color = "var(" + name + ")";
      scope.appendChild(el);
      const computed = getComputedStyle(el).color;
      el.remove();
      return [name, computed];
    }));
  };
  const mapNorm = (obj) =>
    Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, norm(v)]));
  const probe = (id) => getComputedStyle(document.getElementById(id)).color;
  const scheme = () => getComputedStyle(document.documentElement).colorScheme;
  const html = document.documentElement;
  const loaded = html.getAttribute("data-theme");

  const out = {
    sheets: document.styleSheets.length,
    expected: { light: mapNorm(EXPECT.light), dark: mapNorm(EXPECT.dark) },
    other: mapNorm(EXPECT.other),
    document: readIn("document-scope"),
    island: readIn("dark-island"),
    nested: readIn("light-island"),
    plugin: probe("probe-plugin"),
    core: probe("probe-core"),
    unlayered: probe("probe-unlayered"),
    pluginIsland: probe("probe-plugin-island"),
    coreIsland: probe("probe-core-island"),
    scheme: { loaded: scheme() },
    // The chevron, in both scopes: the one token the toggle cannot flip on its
    // own, so this reads the *patch*, not \`color-scheme\`.
    chevron: getComputedStyle(document.getElementById("probe-chevron")).backgroundImage,
    chevronIsland: getComputedStyle(document.getElementById("probe-chevron-island"))
      .backgroundImage,
  };

  // A runtime toggle, both halves. Cascade: does the unlayered
  // \`:root[data-theme]\` rule (0,2,0) win over the zone's neighbour
  // \`:root { color-scheme: light dark }\` (0,1,0)? Paint: do the colors of
  // nodes that ALREADY EXIST re-resolve, and do they come back?
  // \`probe()\` reads elements present since load — never a fresh node, which
  // would pick up the new scheme even if the old ones were stale.
  //
  // The read has to WAIT: kostra transitions \`color\` (150ms, --transition-base
  // on .menubar__item and friends), and getComputedStyle during a running
  // transition returns the interpolated frame — the old color, one tick after
  // the flip. That is the whole of the "runtime flip does not re-resolve"
  // suspicion recorded in task 15: a measurement artifact, not an engine bug.
  const settle = async () => {
    await Promise.all(
      document.getAnimations().map((a) => a.finished.catch(() => {})),
    );
    await new Promise((r) => requestAnimationFrame(() => r()));
  };
  const painted = () => ({
    core: probe("probe-core"),
    plugin: probe("probe-plugin"),
    unlayered: probe("probe-unlayered"),
    island: probe("probe-core-island"),
  });
  html.setAttribute("data-theme", "dark");
  out.scheme.dark = scheme();
  await settle();
  out.runtimeDark = painted();
  html.setAttribute("data-theme", "light");
  out.scheme.light = scheme();
  await settle();
  out.runtimeLight = painted();
  html.removeAttribute("data-theme");
  out.scheme.absent = scheme();
  await settle();
  out.runtimeAbsent = painted();
  if (loaded !== null) html.setAttribute("data-theme", loaded);
  return out;
})()`;
}

describe.skipIf(view === null)("palette substitution (rendered)", () => {
  /** results[order][theme-at-load] */
  const results: Record<string, any> = {};
  const THEMES = [null, "dark"] as const;
  /** The URL-encoded stroke hexes the installed palette's patch declares. */
  let chevron: { light: string; dark: string };

  beforeAll(async () => {
    const palettes = await collectPalettes();
    const monochrome = palettes.find((p) => p.id === "monochrome");
    const dflt = palettes.find((p) => p.id === "default");
    if (!monochrome || !dflt) {
      throw new Error(
        "this probe needs the `default` and `monochrome` palettes — one is a " +
          `non-default palette to install, the other the control: got ${palettes
            .map((p) => p.id)
            .join(", ")}`,
      );
    }
    const mono = hexPairs(monochrome.body, PROBED_TOKENS);

    // THE operation, on a copy: the shipped stylesheet with monochrome's
    // rendered zone where default's was. The repo file is only ever read.
    const swapped = splicePalette(
      await Bun.file(join(ROOT, "public", "kostra.css")).text(),
      renderPalette(monochrome),
    );
    const file = join(scratch, "kostra-monochrome.css");
    await writeFile(file, swapped, "utf8");
    const cssHref = pathToFileURL(file).href;

    const expected = {
      light: Object.fromEntries(Object.entries(mono).map(([k, v]) => [k, v[0]])),
      dark: Object.fromEntries(Object.entries(mono).map(([k, v]) => [k, v[1]])),
      // The palette that is NOT installed — the control group: if the splice
      // silently no-opped, the probes would read these instead.
      other: Object.fromEntries(
        Object.entries(hexPairs(dflt.body, PROBED_TOKENS)).map(([k, v]) => [k, v[0]]),
      ),
    };

    // The other half of a theme-toggle install: the installed palette's
    // generated chevron patch. Its two URIs are what the probes below expect,
    // so a patch rendered from a *different* palette could not pass.
    const patch = renderTogglePatch(monochrome);
    if (!patch) {
      throw new Error("monochrome's chevron color is mode-dependent — it must emit a patch");
    }
    const strokes = [...patch.matchAll(/stroke='(%23[0-9a-fA-F]{3,8})'/g)].map((m) => m[1]);
    if (strokes.length !== 2 || strokes[0] === strokes[1]) {
      throw new Error(`expected a light and a dark chevron in the patch, got ${strokes}`);
    }
    chevron = { light: strokes[0], dark: strokes[1] };

    for (const order of ["normal", "adversarial"] as const) {
      for (const theme of THEMES) {
        const name = `${order}-${theme ?? "os"}`;
        results[name] = await evaluatePage(
          `palette-${name}`,
          paletteFixture(cssHref, order, theme, patch),
          readPalette(expected, PROBED_TOKENS),
        );
      }
    }
  });

  for (const order of ["normal", "adversarial"] as const) {
    describe(`${order} load order`, () => {
      test("the chevron follows the toggle — via the palette's patch", () => {
        // color-scheme cannot reach a baked data URI, so this is the patch
        // doing the work. Loaded light: the light URI; loaded dark: the dark
        // one, which the zone's own `prefers-color-scheme` override could not
        // have produced in this (light-preferring) engine.
        expect(results[`${order}-os`].chevron).toContain(chevron.light);
        expect(results[`${order}-dark`].chevron).toContain(chevron.dark);
      });

      test("a select inside an island keeps the DOCUMENT's chevron", () => {
        // The documented gap (§8, plugin README): the generated patch is
        // :root-scoped, so the one baked URI does not follow a subtree island
        // even though every other token under it does. Asserted rather than
        // merely written down — if a later patch variant starts covering bare
        // [data-theme], this test is where that decision surfaces.
        expect(results[`${order}-os`].chevronIsland).toContain(chevron.light);
        expect(results[`${order}-os`].island["--background"]).toBe(
          results[`${order}-os`].expected.dark["--background"],
        );
        expect(results[`${order}-dark`].chevronIsland).toContain(chevron.dark);
      });

      test("the spliced stylesheet actually loaded", () => {
        // 2 <style> + kostra + plugin. A 404'd file:// link would resolve
        // every token to nothing and make each comparison below vacuous.
        expect(results[`${order}-os`].sheets).toBe(4);
        expect(results[`${order}-dark`].sheets).toBe(4);
      });

      test("tokens resolve to the palette's light values by default", () => {
        const r = results[`${order}-os`];
        expect(r.document).toEqual(r.expected.light);
      });

      test("the values are the installed palette's, not the default palette's", () => {
        // Proves the splice took: monochrome's ink primary vs default's navy.
        const r = results[`${order}-os`];
        expect(r.document["--primary"]).not.toBe(r.other["--primary"]);
        expect(r.document["--background"]).not.toBe(r.other["--background"]);
        expect(r.expected.light["--primary"]).not.toBe(r.expected.dark["--primary"]);
      });

      test("a dark subtree island resolves the dark halves, and nests", () => {
        // One light-dark() block, no dark stylesheet anywhere: color-scheme on
        // an ancestor re-resolves every token underneath it, and a nested
        // island resolves back.
        const r = results[`${order}-os`];
        expect(r.island).toEqual(r.expected.dark);
        expect(r.nested).toEqual(r.expected.light);
        expect(r.document).toEqual(r.expected.light);
      });

      test("[data-theme=dark] on <html> paints the whole document dark", () => {
        const r = results[`${order}-dark`];
        expect(r.document).toEqual(r.expected.dark);
        expect(r.plugin).toBe(r.expected.dark["--foreground"]);
        expect(r.core).toBe(r.expected.dark["--primary"]);
        expect(r.unlayered).toBe(r.expected.dark["--destructive"]);
        // A light island inside it still reads light: the attribute is a
        // scheme, not a global.
        expect(r.nested).toEqual(r.expected.light);
      });

      test("the toggle's :root[data-theme] out-specifies the zone's color-scheme", () => {
        // (0,2,0) over (0,1,0), whichever stylesheet the engine parsed first —
        // a consumer who links the companion before kostra.css must not
        // silently lose their toggle.
        const { scheme } = results[`${order}-os`];
        expect(scheme.loaded).toBe("light dark"); // core's own :root
        expect(scheme.dark).toBe("dark");
        expect(scheme.light).toBe("light");
        expect(scheme.absent).toBe("light dark"); // the way back to "system"
      });

      test("a runtime flip repaints nodes that already exist", () => {
        // What the example's button does: set the attribute on an
        // already-painted document. Every probe here is an element present
        // since load, so this fails if `light-dark()` only re-resolved for
        // freshly inserted nodes (the suspicion task 15 recorded; it does not
        // reproduce on this backend — see the header).
        for (const theme of ["os", "dark"] as const) {
          const r = results[`${order}-${theme}`];
          expect(r.runtimeDark.core).toBe(r.expected.dark["--primary"]);
          expect(r.runtimeDark.plugin).toBe(r.expected.dark["--foreground"]);
          expect(r.runtimeDark.unlayered).toBe(r.expected.dark["--destructive"]);
          expect(r.runtimeLight.core).toBe(r.expected.light["--primary"]);
          expect(r.runtimeLight.plugin).toBe(r.expected.light["--foreground"]);
          expect(r.runtimeLight.unlayered).toBe(r.expected.light["--destructive"]);
          // …and removing the attribute hands the document back to the OS
          // (light in this headless engine) — the third state a toggle owes
          // its user.
          expect(r.runtimeAbsent.core).toBe(r.expected.light["--primary"]);
          // An island keeps its own scheme through every document flip.
          expect(r.runtimeDark.island).toBe(r.expected.dark["--primary"]);
          expect(r.runtimeLight.island).toBe(r.expected.dark["--primary"]);
          expect(r.runtimeAbsent.island).toBe(r.expected.dark["--primary"]);
        }
      });

      test("plugin-beats-core still holds under the swapped palette", () => {
        for (const theme of ["os", "dark"] as const) {
          const r = results[`${order}-${theme}`];
          const want = theme === "dark" ? r.expected.dark : r.expected.light;
          // `.menubar__item { color: inherit }` (kostra-plugins) over
          // `a { color: var(--primary) }` (kostra) — in the palette's own ink.
          expect(r.plugin).toBe(want["--foreground"]);
          expect(r.plugin).not.toBe(want["--primary"]);
          expect(r.core).toBe(want["--primary"]);
          expect(r.unlayered).toBe(want["--destructive"]);
          // …and the same three facts inside a dark island, always dark.
          expect(r.pluginIsland).toBe(r.expected.dark["--foreground"]);
          expect(r.coreIsland).toBe(r.expected.dark["--primary"]);
        }
      });
    });
  }

  test("both load orders agree", () => {
    for (const theme of ["os", "dark"] as const) {
      const normal = results[`normal-${theme}`];
      const adversarial = results[`adversarial-${theme}`];
      expect(adversarial.document).toEqual(normal.document);
      expect(adversarial.island).toEqual(normal.island);
      expect(adversarial.nested).toEqual(normal.nested);
      expect(adversarial.scheme).toEqual(normal.scheme);
      expect(adversarial.plugin).toBe(normal.plugin);
      expect(adversarial.core).toBe(normal.core);
      expect(adversarial.unlayered).toBe(normal.unlayered);
    }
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
