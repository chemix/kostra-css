// Static production build. All asset and nav URLs are relative, so dist/
// can be hosted from any base path (GitHub Pages project subpath, a domain
// root, file server, …). URL structure mirrors the dev server: /, /html,
// /preact, /plugins, /palettes, plus /kostra.css as the downloadable
// distributable. /preact is prerendered from its Preact components
// (scripts/prerender.tsx) and ships no Preact runtime; only dev mounts it live.
//
// Steps:
//   1. Stage: copy src/client into dist/.stage/ and run each page's entry HTML
//      through `transformEntry()`. The sources (and so the dev server, which
//      imports them directly) stay untouched. The stage lives inside the repo
//      so bare imports like `preact` still resolve from node_modules.
//      The transform drops each page's styles.css <link>: the design system is
//      not bundled into the pages at all. For /preact it also prerenders the
//      Showcase into #root and replaces the main.tsx module script with an
//      inline dialog handler.
//   2. Bundle the five staged entry HTML files with Bun.build (root = stage,
//      so output paths are the same as bundling src/client directly). The
//      stage is removed afterwards, also when the bundle fails. The page CSS
//      chunks now hold only page-specific CSS (showcase.css chrome, plugin
//      CSS); inline <style> blocks stay in the HTML, untouched by Bun.
//   3. Move dist/pages/* up to dist/* and fix the relative chunk paths.
//   4. Drop empty JS chunks: Bun emits a 0-byte chunk-*.js (plus a <script>
//      tag for it) for every page without a module script. Both go.
//   5. Copy kostra.css (the distributable, == src/client/styles.css by the
//      sync invariant) and link it from every page ahead of the page chunk,
//      so all pages share one unhashed, cacheable design-system file with
//      native (not downlevelled) light-dark(). Assert no chunk still carries
//      the design system.
//   6. Copy the unbundled extras: the theme-toggle demo and the per-palette
//      previews.
import { cp, readdir, rename, rm } from "node:fs/promises";

import { collectPalettes, renderPalette, splicePalette } from "./palettes.ts";
import { renderShowcase } from "./prerender.tsx";

const root = new URL("..", import.meta.url).pathname;
const dist = `${root}dist`;
const stage = `${dist}/.stage`;

// Page id → entry HTML, relative to src/client (and so to the stage).
const pages = {
  index: "index.html",
  html: "pages/html/index.html",
  preact: "pages/preact/index.html",
  plugins: "pages/plugins/index.html",
  palettes: "pages/palettes/index.html",
} as const;
type Page = keyof typeof pages;

// The one place for build-only rewrites of a page's entry HTML before it is
// bundled. Hooks:
//   - Every page: drop the design-system <link> (href ending in styles.css —
//     not showcase.css, not plugin CSS); step 5 links the shared kostra.css
//     in its place. Throws when a page has none, so an edited entry cannot
//     silently lose the design system.
//   - /preact: prerender `Showcase` into the empty #root and swap the module
//     <script> (main.tsx, i.e. the Preact runtime) for a tiny inline classic
//     script that wires the dialog trigger. No Preact ships to production;
//     the dev server still mounts main.tsx live. Throws when either
//     placeholder is missing.
const stylesLink = /[ \t]*<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="(?:[^"]*\/)?styles\.css"[^>]*>[ \t]*\n?/g;

const preactRoot = '<div id="root"></div>';
const preactEntry = '<script type="module" src="./main.tsx"></script>';
// Stands in for the onClick the live Preact page attaches to the trigger.
const dialogScript = `<script>
      for (const el of document.querySelectorAll("[data-dialog-open]")) {
        el.addEventListener("click", () => document.getElementById(el.dataset.dialogOpen)?.showModal());
      }
    </script>`;

function transformEntry(page: Page, html: string): string | Promise<string> {
  let out = html.replace(stylesLink, "");
  if (out === html) {
    throw new Error(`${pages[page]}: no <link rel="stylesheet" href="…styles.css"> to replace`);
  }
  if (page === "preact") {
    if (!out.includes(preactRoot)) throw new Error(`${pages[page]}: no empty ${preactRoot} to prerender into`);
    if (!out.includes(preactEntry)) throw new Error(`${pages[page]}: no ${preactEntry} to drop`);
    out = out
      .replace(preactRoot, () => `<div id="root">${renderShowcase()}</div>`)
      .replace(preactEntry, () => dialogScript);
  }
  return out;
}

await rm(dist, { recursive: true, force: true });

// 1 + 2. Stage, transform, bundle, clean up the stage.
let result: Awaited<ReturnType<typeof Bun.build>>;
try {
  await cp(`${root}src/client`, stage, { recursive: true });
  for (const [page, entry] of Object.entries(pages) as [Page, string][]) {
    const file = `${stage}/${entry}`;
    await Bun.write(file, await transformEntry(page, await Bun.file(file).text()));
  }
  result = await Bun.build({
    entrypoints: Object.values(pages).map((entry) => `${stage}/${entry}`),
    outdir: dist,
    root: stage,
    // No publicPath: Bun emits relative asset references.
    minify: true,
  });
} finally {
  await rm(stage, { recursive: true, force: true });
}

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

// 3. Bun preserves the source directory structure (pages/html, pages/preact,
// pages/plugins, pages/palettes); the public URLs are /html, /preact,
// /plugins and /palettes.
const htmlFiles = [`${dist}/index.html`];
for (const page of ["html", "preact", "plugins", "palettes"] as const) {
  await rename(`${dist}/pages/${page}`, `${dist}/${page}`);
  htmlFiles.push(`${dist}/${page}/index.html`);
}
await rm(`${dist}/pages`, { recursive: true });

// The moved pages now sit one level deep instead of two, so their relative
// chunk references need one "../" stripped.
for (const page of htmlFiles.slice(1)) {
  const html = await Bun.file(page).text();
  await Bun.write(page, html.replaceAll('="../../chunk-', '="../chunk-'));
}

// 4. Empty JS chunks. Size-based, not page-based: a page whose only scripts
// are inline (the /plugins demo script, the prerendered /preact dialog
// handler) still gets an empty chunk. Only the external <script> whose src ends in
// that exact chunk filename is removed; inline scripts are never matched.
const emptyChunks: string[] = [];
for (const name of await readdir(dist)) {
  if (/^chunk-[\w-]+\.js$/.test(name) && Bun.file(`${dist}/${name}`).size === 0) {
    emptyChunks.push(name);
  }
}
if (emptyChunks.length > 0) {
  for (const page of htmlFiles) {
    let html = await Bun.file(page).text();
    for (const name of emptyChunks) {
      const escaped = name.replaceAll(".", "\\.");
      html = html.replace(
        new RegExp(`<script\\b[^>]*\\bsrc="(?:[^"]*/)?${escaped}"[^>]*></script>`, "g"),
        "",
      );
    }
    await Bun.write(page, html);
  }
  for (const name of emptyChunks) await rm(`${dist}/${name}`);
}

// 5. The shared design system: the distributable, downloadable from the site
// and linked by every page. Inserted right before the first stylesheet in
// <head> — an inline <style> or the page's chunk <link> — so kostra core comes
// first, as in the source. (Bun appends the chunk <link> at the end of <head>,
// after any inline <style>; only unlayered showcase.css vs inline <style> is
// order-sensitive there, and that was already so before kostra.css moved out.)
await cp(`${root}public/kostra.css`, `${dist}/kostra.css`);

for (const page of htmlFiles) {
  const href = page === `${dist}/index.html` ? "./kostra.css" : "../kostra.css";
  const tag = `<link rel="stylesheet" href="${href}">`;
  const html = await Bun.file(page).text();
  const headEnd = html.indexOf("</head>");
  if (headEnd === -1) throw new Error(`${page}: no </head> to insert kostra.css into`);
  // First <style> or stylesheet <link> in <head>, else </head> itself.
  const anchor = html.slice(0, headEnd).search(/<style\b|<link\b[^>]*\brel="stylesheet"/);
  const at = anchor !== -1 ? anchor : headEnd;
  await Bun.write(page, html.slice(0, at) + tag + html.slice(at));
}

// The design system must be gone from every page chunk. Plugin CSS still
// declares `@layer kostra,kostra-plugins;` and lives in @layer kostra-plugins,
// so match the core block (`@layer kostra{`) and a core-only selector.
for (const name of await readdir(dist)) {
  if (!/^chunk-[\w-]+\.css$/.test(name)) continue;
  const css = await Bun.file(`${dist}/${name}`).text();
  if (css.includes("@layer kostra{") || css.includes(".dot--connecting")) {
    throw new Error(`dist/${name} still bundles the design system`);
  }
}

// 6. The theme-toggle demo, copied in RAW — deliberately not an entrypoint.
// Bun's CSS pipeline downlevels `light-dark()` into a `prefers-color-scheme`
// polyfill (--buncss-* switch variables) that ignores `color-scheme`. The
// pages no longer hit that: their design system is the unbundled kostra.css,
// and inline <style> blocks are left alone by Bun, so every light-dark() on
// the pages is native. Only light-dark() inside bundled page CSS (showcase.css,
// plugin CSS) would still be downlevelled.
// The /plugins page embeds the plugin's own example.html in an <iframe>, which
// links these unprocessed files plus dist/kostra.css (whether the iframe is
// still needed is a NEXT.md follow-up).
// Same paths as the dev server's routes, so one relative href works in both.
for (const [from, to] of [
  ["src/client/plugins/theme-toggle/example.html", "dist/plugins/theme-toggle/example.html"],
  ["src/client/plugins/theme-toggle/plugin.css", "dist/plugins/theme-toggle/plugin.css"],
  // Generated by `bun run build:palettes` from the palette source — the
  // chevron data URI is the one palette value `light-dark()` cannot carry.
  [
    ".claude/skills/kostra-css/palettes/default/toggle-patch.css",
    "dist/palettes/default/toggle-patch.css",
  ],
]) {
  await cp(`${root}${from}`, `${root}${to}`);
}

// The /palettes previews. One unbundled document per palette — same file every
// time, because it links `./kostra.css` relatively — beside a kostra.css that
// really carries that palette. The pair `renderPalette()` + `splicePalette()`
// is exactly what the kostra-css skill runs on a consumer's vendored file, so
// a preview cannot drift from the artifact it previews (and, like the
// theme-toggle demo, it has to stay out of the bundler: a downlevelled
// `light-dark()` ignores the `color-scheme` the two preview panels pin).
// Read from src (not the stage, which is gone by now).
const styles = await Bun.file(`${root}src/client/styles.css`).text();
for (const palette of await collectPalettes()) {
  const dir = `${dist}/palettes/${palette.id}`;
  await Bun.write(`${dir}/kostra.css`, splicePalette(styles, renderPalette(palette)));
  await cp(`${root}src/client/pages/palettes/preview.html`, `${dir}/preview.html`);
}

console.log(
  `built ${result.outputs.length} outputs into dist/, removed ${emptyChunks.length} empty chunk(s)`,
);
