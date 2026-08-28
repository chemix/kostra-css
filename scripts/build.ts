// Static production build. All asset and nav URLs are relative, so dist/
// can be hosted from any base path (GitHub Pages project subpath, a domain
// root, file server, …). URL structure mirrors the dev server: /, /html,
// /preact, /plugins, plus /kostra.css as the downloadable distributable.
import { cp, rename, rm } from "node:fs/promises";

const root = new URL("..", import.meta.url).pathname;

await rm(`${root}dist`, { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: [
    `${root}src/client/index.html`,
    `${root}src/client/pages/html/index.html`,
    `${root}src/client/pages/preact/index.html`,
    `${root}src/client/pages/plugins/index.html`,
  ],
  outdir: `${root}dist`,
  root: `${root}src/client`,
  // No publicPath: Bun emits relative asset references.
  minify: true,
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

// Bun preserves the source directory structure (pages/html, pages/preact,
// pages/plugins); the public URLs are /html, /preact and /plugins.
await rename(`${root}dist/pages/html`, `${root}dist/html`);
await rename(`${root}dist/pages/preact`, `${root}dist/preact`);
await rename(`${root}dist/pages/plugins`, `${root}dist/plugins`);
await rm(`${root}dist/pages`, { recursive: true });

// The moved pages now sit one level deep instead of two, so their relative
// chunk references need one "../" stripped.
for (const page of [
  `${root}dist/html/index.html`,
  `${root}dist/preact/index.html`,
  `${root}dist/plugins/index.html`,
]) {
  const html = await Bun.file(page).text();
  await Bun.write(page, html.replaceAll('="../../chunk-', '="../chunk-'));
}

// Distributable, downloadable from the site.
await cp(`${root}public/kostra.css`, `${root}dist/kostra.css`);

console.log(`built ${result.outputs.length} outputs into dist/`);
