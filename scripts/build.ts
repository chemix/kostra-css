// Statický build pro produkci: nginx servíruje dist/ přímo, žádný runtime server.
// URL struktura musí zůstat shodná s dev serverem: /, /html, /preact.
import { cp, rename, rm } from "node:fs/promises";

const root = new URL("..", import.meta.url).pathname;

await rm(`${root}dist`, { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: [
    `${root}src/client/index.html`,
    `${root}src/client/pages/html/index.html`,
    `${root}src/client/pages/preact/index.html`,
  ],
  outdir: `${root}dist`,
  root: `${root}src/client`,
  // Absolutní cesty k assetům, aby šlo HTML soubory přesunout na finální URL.
  publicPath: "/",
  minify: true,
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

// Bun zachovává adresářovou strukturu zdrojů (pages/html, pages/preact);
// veřejné URL jsou ale /html a /preact.
await rename(`${root}dist/pages/html`, `${root}dist/html`);
await rename(`${root}dist/pages/preact`, `${root}dist/preact`);
await rm(`${root}dist/pages`, { recursive: true });

// Bun skládá publicPath + relativní cestu na "/../../chunk-*"; prohlížeče to
// normalizují na "/chunk-*", ale v HTML chceme rovnou čisté kořenové cesty.
for (const page of [`${root}dist/html/index.html`, `${root}dist/preact/index.html`]) {
  const html = await Bun.file(page).text();
  await Bun.write(page, html.replaceAll('="/../../chunk-', '="/chunk-'));
}

// Distributable ke stažení z webu.
await cp(`${root}public/kostra.css`, `${root}dist/kostra.css`);

console.log(`built ${result.outputs.length} outputs into dist/`);
