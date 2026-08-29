// Palette build: reads the palette sources under src/client/palettes/<id>/,
// renders each one into the substitution zone form, splices the `default`
// palette back into src/client/styles.css, and emits the skill-necessary
// subset into the kostra-css skill (rendered palette.css, README.md, the
// per-palette toggle-patch.css, plus a generated catalog.md and TOKENS.md).
//
// Two things make this build different from scripts/plugins.ts, and both are
// deliberate (docs/palette-system.md §3):
//
//  1. `default` is not a special case — it goes through the same renderer and
//     the same `splicePalette()` as every other palette. The build therefore
//     performs, on every run, the exact operation the skill performs in a
//     consumer project, so the substitution mechanism cannot rot untested.
//  2. The `--select-chevron` data URIs are GENERATED from the declared
//     `--select-chevron-color`. A data URI cannot read a custom property, so
//     the stroke hex has to be baked in; generating it here (and the matching
//     toggle-patch.css, §8) from one source makes drift impossible.
//
// Run order matters: `build:palettes` edits styles.css, so it must run BEFORE
// `build:css`, which fans styles.css out to public/ and the skill.
import { mkdir, rm } from "node:fs/promises";
import { readdir } from "node:fs/promises";
import { parseFrontmatter } from "./plugins";

const root = new URL("..", import.meta.url).pathname;
const srcDir = `${root}src/client/palettes`;
const skillDir = `${root}.claude/skills/kostra-css/palettes`;
const stylesPath = `${root}src/client/styles.css`;

/* ── The zone contract (docs/palette-system.md §4) ───────────────────────── */

/** Opening marker of the substitution zone. */
export const BEGIN = "/* kostra:palette-begin */";
/** Closing marker of the substitution zone. */
export const END = "/* kostra:palette-end */";

/** The manifest line — always the FIRST line inside the zone, so one
 *  replacement between the markers can never leave a stale identity behind. */
export function renderManifest(
  id: string,
  version: number,
  origin: "bundled" | "generated" | "local" = "bundled",
): string {
  return `/* kostra palette: ${id} @${version} · origin: ${origin} */`;
}

/** The one canonical chevron template. `<select>` has no usable pseudo-element,
 *  so the arrow is a background-image data URI and the stroke color is baked
 *  into the string. Never hand-write one of these — derive it. */
export function chevronUri(hex: string): string {
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='${encodeURIComponent(hex)}' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;
}

/** Prose the renderer emits above the generated dark-chevron override. It is
 *  generated content (it describes generated content), which is why it is not
 *  in any palette.css. */
const CHEVRON_MEDIA_NOTE = `/* The single remaining scheme override in the file, and the only one there
 * will ever be: the dark half of the derived chevron URI (see above). It lives
 * inside the zone because it is palette data, and it disappears the day the
 * chevron is drawn from tokens instead of a data-URI. */`;

/* ── The required token set (docs/palette-system.md §2) ──────────────────── */

/** The color-carrying set every palette must define — no partial palettes.
 *  This array is the single authoritative list: TOKENS.md is generated from
 *  it, and `collectPalettes()` validates every palette against it. */
export const REQUIRED_TOKENS: { group: string; note: string; tokens: string[] }[] = [
  {
    group: "shadcn theme contract",
    note:
      "Frozen names and frozen semantics — this is the migration escape hatch. " +
      "A palette may re-color them; it may never rename or repurpose them.",
    tokens: [
      "--background",
      "--foreground",
      "--card",
      "--card-foreground",
      "--popover",
      "--popover-foreground",
      "--primary",
      "--primary-foreground",
      "--secondary",
      "--secondary-foreground",
      "--muted",
      "--muted-foreground",
      "--accent",
      "--accent-foreground",
      "--destructive",
      "--destructive-foreground",
      "--border",
      "--input",
      "--ring",
    ],
  },
  {
    group: "kostra extensions",
    note:
      "Beyond the shadcn contract. `--shadow-*` travel whole (geometry included), " +
      "`--select-chevron-color` is a plain color the build turns into data URIs.",
    tokens: [
      "--success",
      "--warning",
      "--border-soft",
      "--border-strong",
      "--surface-translucent",
      "--ring-destructive",
      "--overlay",
      "--select-chevron-color",
      "--shadow-sm",
      "--shadow-md",
      "--shadow-lg",
    ],
  },
];

/** Flat view of the required set, in declaration order. */
export const TOKEN_SET: string[] = REQUIRED_TOKENS.flatMap((g) => g.tokens);

/** Core-owned, mode-invariant structure. A palette may not touch these; they
 *  live in the first :root block, outside the markers. */
export const CORE_TOKENS = [
  "color-scheme",
  "--radius",
  "--radius-sm",
  "--radius-xs",
  "--radius-lg",
  "--radius-pill",
  "--font-sans",
  "--font-mono",
  "--transition-base",
  "--transition-with-shadow",
];

/** Generated by the renderer, never authored: derived from
 *  `--select-chevron-color`. Listed so a palette author knows why it is absent
 *  from palette.css yet present in the rendered zone. */
export const DERIVED_TOKENS = ["--select-chevron"];

/* ── Collection ──────────────────────────────────────────────────────────── */

export interface Palette {
  id: string;
  summary: string;
  version: number;
  tags: string[];
  dir: string;
  /** palette.css from the opening `:root {` onwards — the source-only prose
   *  header is dropped on render. */
  body: string;
  /** The declared `--select-chevron-color`, split per scheme. `dark` is null
   *  when the palette's chevron color is mode-invariant. */
  chevron: { light: string; dark: string | null };
}

/** Blank out every `/* … *\/` comment, replacing each non-newline character
 *  with a space. The result is the same length, line for line and column for
 *  column, as the input — so an offset found in the mask indexes the original
 *  string, and a match found in the mask can be applied to it.
 *
 *  This is what keeps prose from being parsed as code. A palette.css comment
 *  is allowed to *talk about* `:root {`, `--select-chevron-color:` or a token
 *  name (the shipped ones do), and none of those mentions may be mistaken for
 *  the declaration the build is looking for. */
function maskComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
}

/** Everything before the top-level `:root` rule in palette.css is source-only
 *  prose and is dropped on render.
 *
 *  The rule is located in the comment mask and must start at column 0: a
 *  palette is exactly one top-level `:root` block (docs/palette-system.md §2),
 *  and both "no rule" and "more than one" are author errors the build must
 *  name rather than render something surprising from. */
function paletteBody(css: string, id: string): string {
  const rules = [...maskComments(css).matchAll(/^:root\s*\{/gm)];
  if (rules.length === 0) {
    throw new Error(
      `palette ${id}: palette.css has no top-level \`:root {\` rule ` +
        `(it must start at column 0; a mention inside a comment does not count)`,
    );
  }
  if (rules.length > 1) {
    throw new Error(
      `palette ${id}: palette.css must hold exactly one top-level \`:root\` rule, ` +
        `found ${rules.length} — a palette is one block of light-dark() pairs ` +
        `(docs/palette-system.md §2); the renderer would drop everything before the first`,
    );
  }
  return css.slice(rules[0].index).replace(/\s*$/, "\n");
}

/** Top-level custom properties declared in the body (two-space indent —
 *  continuation lines of multi-line values are indented deeper). Read off the
 *  comment mask, so a commented-out declaration does not count as declared. */
function declaredTokens(body: string): string[] {
  return [...maskComments(body).matchAll(/^ {2}(--[a-z0-9-]+):/gm)].map((m) => m[1]);
}

/** Locate the one `--select-chevron-color` declaration in a palette body:
 *  where it starts, where it ends (just past the newline that terminates it)
 *  and its value.
 *
 *  The renderer inserts the derived `--select-chevron` at `end`, so this is
 *  also the assertion that the insertion point exists: the declaration must be
 *  a single two-space-indented one whose `;` ends its line. Anything else —
 *  an unusual indent, a trailing comment, two declarations, or only a mention
 *  in prose — is reported here, by name, instead of silently rendering a zone
 *  with no chevron in it. */
function chevronDecl(body: string, id: string): { end: number; value: string } {
  const masked = maskComments(body);
  const hits = [...masked.matchAll(/^ {2}--select-chevron-color:([^;]*);[^\S\n]*\n/gm)];
  if (hits.length === 0) {
    throw new Error(
      masked.includes("--select-chevron-color")
        ? `palette ${id}: --select-chevron-color must be a single declaration indented two ` +
          `spaces inside the :root rule, ended by \`;\` at the end of its own line — the ` +
          `derived --select-chevron is inserted directly after it and cannot be placed otherwise`
        : `palette ${id}: --select-chevron-color is not declared`,
    );
  }
  if (hits.length > 1) {
    throw new Error(
      `palette ${id}: --select-chevron-color is declared ${hits.length} times — ` +
        `the derived --select-chevron has no single insertion point`,
    );
  }
  const hit = hits[0];
  return { end: hit.index + hit[0].length, value: hit[1].trim() };
}

/** Read the declared chevron color. A `light-dark()` pair is mode-dependent
 *  (the common case); a bare hex is mode-invariant and gets no dark override
 *  and no toggle patch (§8). */
function parseChevron(body: string, id: string): Palette["chevron"] {
  const value = chevronDecl(body, id).value;
  const pair = value.match(
    /^light-dark\(\s*(#[0-9a-fA-F]{3,8})\s*,\s*(#[0-9a-fA-F]{3,8})\s*\)$/,
  );
  if (pair) return { light: pair[1], dark: pair[2] };
  if (/^#[0-9a-fA-F]{3,8}$/.test(value)) return { light: value, dark: null };
  throw new Error(
    `palette ${id}: --select-chevron-color must be a hex or a light-dark() hex pair, got \`${value}\``,
  );
}

/** Read every palette under src/client/palettes/, sorted by id (deterministic),
 *  validating each against the required token set.
 *
 *  `from` exists so the skeleton test can run the real collector over throwaway
 *  fixture palettes and prove the author errors above are actually raised;
 *  the build always uses the default. */
export async function collectPalettes(from = srcDir): Promise<Palette[]> {
  type Entry = { name: string; isDirectory(): boolean };
  let entries: Entry[];
  try {
    entries = (await readdir(from, { withFileTypes: true })) as unknown as Entry[];
  } catch {
    return [];
  }
  const dirs = entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();

  const palettes: Palette[] = [];
  for (const dirName of dirs) {
    const dir = `${from}/${dirName}`;
    const readme = Bun.file(`${dir}/README.md`);
    const css = Bun.file(`${dir}/palette.css`);
    if (!(await readme.exists()) || !(await css.exists())) continue;
    const fm = parseFrontmatter(await readme.text());
    const id = (fm.id as string) ?? dirName;
    const body = paletteBody(await css.text(), id);

    // Completeness is the whole point (§2): a missing token renders as
    // nothing, not as a default. Fail the build, loudly, at the source.
    const declared = declaredTokens(body);
    const missing = TOKEN_SET.filter((t) => !declared.includes(t));
    const extra = declared.filter((t) => !TOKEN_SET.includes(t));
    if (missing.length || extra.length) {
      throw new Error(
        `palette ${id}: token set mismatch` +
          (missing.length ? `\n  missing: ${missing.join(", ")}` : "") +
          (extra.length ? `\n  not a palette token: ${extra.join(", ")}` : ""),
      );
    }

    palettes.push({
      id,
      summary: (fm.summary as string) ?? "",
      version: Number(fm.version ?? 1),
      tags: Array.isArray(fm.tags) ? fm.tags : [],
      dir,
      body,
      chevron: parseChevron(body, id),
    });
  }
  return palettes;
}

/* ── Render / splice ─────────────────────────────────────────────────────── */

/** Render a palette into the zone: the two markers wrapping the manifest, the
 *  token block with the derived `--select-chevron` inserted right after
 *  `--select-chevron-color`, and — when the chevron color is mode-dependent —
 *  the minimal dark override for it.
 *
 *  This is the exact string that goes between (and including) the markers, in
 *  styles.css and in the skill's `palettes/<id>/palette.css` alike. */
export function renderPalette(
  palette: Palette,
  origin: "bundled" | "generated" | "local" = "bundled",
): string {
  const { light, dark } = palette.chevron;

  // The derived URI sits directly after the color it comes from, inside the
  // same :root rule — colour and derivation never separated. The insertion
  // point is located in the comment mask and its absence is an error there
  // (chevronDecl), so this can neither land inside prose nor quietly no-op.
  const at = chevronDecl(palette.body, palette.id).end;
  const tokens =
    palette.body.slice(0, at) +
    `  --select-chevron: ${chevronUri(light)};\n` +
    palette.body.slice(at);

  const darkBlock =
    dark === null
      ? ""
      : `\n${CHEVRON_MEDIA_NOTE}\n@media (prefers-color-scheme: dark) {\n  :root {\n    --select-chevron: ${chevronUri(dark)};\n  }\n}\n`;

  return `${BEGIN}\n${renderManifest(palette.id, palette.version, origin)}\n${tokens}${darkBlock}${END}`;
}

/** Replace the substitution zone of a kostra.css string with `zone` (a full
 *  `renderPalette()` result, markers included).
 *
 *  This is THE operation: the build uses it on styles.css and the skill uses
 *  it, described in the same words, on a consumer's vendored kostra.css. Pure
 *  string transform — no CSS parsing, nothing outside the markers touched. */
export function splicePalette(css: string, zone: string): string {
  const b = css.indexOf(BEGIN);
  const e = css.indexOf(END);
  if (b < 0 || e < 0 || e < b) {
    throw new Error("palette markers missing or out of order — refusing to splice");
  }
  return css.slice(0, b) + zone + css.slice(e + END.length);
}

/** The per-palette chevron patch for the `theme-toggle` add-on (§8).
 *
 *  `light-dark()` makes the toggle palette-agnostic for every other token —
 *  flipping `color-scheme` re-resolves them all. The chevron is the one leak:
 *  its URI is a baked string, so a manual toggle needs the two URIs restated
 *  under `[data-theme]`. Generated from the same source as the zone, so it
 *  cannot drift from it. Returns null when the palette's chevron color is
 *  mode-invariant — then there is nothing to patch. */
export function renderTogglePatch(palette: Palette): string | null {
  const { light, dark } = palette.chevron;
  if (dark === null) return null;
  return `/* GENERATED by \`bun run build:palettes\` from src/client/palettes/${palette.id}/palette.css.
 * Do not edit by hand — re-skinning regenerates it.
 *
 * theme-toggle patch for palette: ${palette.id} @${palette.version}
 *
 * The toggle plugin itself knows no palette value: it flips \`color-scheme\`,
 * and every \`light-dark()\` token re-resolves. \`--select-chevron\` is the one
 * exception — a data URI cannot read a custom property, so the stroke hex is
 * baked in and the manual override has to restate it. Append this next to
 * \`plugin.css\` when installing theme-toggle, and regenerate it whenever the
 * project is re-skinned.
 *
 * UNLAYERED on purpose: core's token block is unlayered too, and unlayered
 * declarations sort after every named layer — a token override from inside
 * \`@layer kostra-plugins\` could never win. \`:root[data-theme]\` (0,2,0) beats
 * both \`:root\` (0,1,0) forms in the zone regardless of <link> order.
 *
 * Scope note: these are :root rules, so a subtree island
 * (\`<div data-theme="dark">\`) flips its scheme but keeps the document's
 * chevron. Every other token follows the island correctly. */
:root[data-theme="light"] {
  --select-chevron: ${chevronUri(light)};
}

:root[data-theme="dark"] {
  --select-chevron: ${chevronUri(dark)};
}
`;
}

/* ── Generated docs ──────────────────────────────────────────────────────── */

/** The generated catalog.md — the lean index, the only palette data that
 *  enters the everyday skill context. Pure function of the palette list so the
 *  skeleton test can assert `on disk === regenerated`. */
export function renderCatalog(palettes: Palette[]): string {
  const rows = palettes
    .map(
      (p) =>
        `| [${p.id}](${p.id}/README.md) | ${p.summary} | ${p.tags.join(", ")} | ${p.version} |`,
    )
    .join("\n");
  return `<!-- GENERATED by \`bun run build:palettes\` from src/client/palettes/*/README.md.
     Do not edit by hand — regenerate instead (the skeleton test guards it). -->
# kostra palettes — catalog

Lean index of the bundled color identities. A palette is chosen **once, at
vendor time**: its rendered zone replaces the substitution zone of the
project's \`kostra.css\`. There is no runtime skin switching.

On a hit, read **only** that palette's folder (\`<id>/palette.css\` +
\`README.md\`); no other palette's values enter context. The required token set
every palette (bundled or generated) must define is \`TOKENS.md\`. Install flow,
the generated-palette checklist and the re-vendor procedure live in
\`SKILL.md\`.

| id | summary | tags | v |
|----|---------|------|---|
${rows}
`;
}

/** The generated TOKENS.md — the contract a palette is validated against. */
export function renderTokens(): string {
  const groups = REQUIRED_TOKENS.map(
    (g) =>
      `### ${g.group} (${g.tokens.length})\n\n${g.note}\n\n${g.tokens
        .map((t) => `- \`${t}\``)
        .join("\n")}`,
  ).join("\n\n");

  return `<!-- GENERATED by \`bun run build:palettes\`. Do not edit by hand —
     regenerate instead (the skeleton test guards it). -->
# kostra palettes — the required token set

A palette defines **every** token below, and **nothing else**. There are no
partial palettes: a missing token does not fall back to a default, it makes the
core rule that uses it render with nothing. ${TOKEN_SET.length} tokens.

Aliases count as definitions — \`--card-foreground: var(--foreground)\` is a
palette saying "these are the same color".

## The set

${groups}

## Generated by the renderer — do not author

${DERIVED_TOKENS.map((t) => `- \`${t}\``).join("\n")}

Derived from \`--select-chevron-color\` and inserted directly after it, because
a data URI cannot read a custom property. \`build:palettes\` URL-encodes the hex
into the SVG template; when the color is a \`light-dark()\` pair it also emits
the minimal \`@media (prefers-color-scheme: dark)\` override inside the zone and
a \`<id>/toggle-patch.css\` for the \`theme-toggle\` add-on. **Never hand-write a
chevron URI.**

## Core-owned — a palette may never touch these

${CORE_TOKENS.map((t) => `- \`${t}\``).join("\n")}

Mode-invariant structure (scheme, geometry, type, motion). It lives in the
first \`:root\` block, *outside* the palette markers.

## Checklist for a generated palette

1. **Complete.** Every token above, no exceptions, no extras. A new token name
   is not a palette — it is a core change, argued separately.
2. **Both modes.** Every value is a \`light-dark(<light>, <dark>)\` pair unless
   it is genuinely mode-invariant, and both halves are chosen deliberately. A
   dark mode that is the light mode on a dark background is not a dark mode.
3. **Contract-shaped semantics.** \`--muted\` is a *surface*,
   \`--muted-foreground\` is *text*; \`--accent\` is a subtle hover surface that
   \`--accent-foreground\` must read on; \`--ring\` is a focus ring visible
   against \`--card\` and \`--background\`; \`--secondary\` may alias \`--muted\`.
   Renaming or repurposing a contract token breaks the shadcn escape hatch.
4. **Contrast, computed in both modes** (report the numbers; never claim
   conformance you did not compute):
   - \`--foreground\` on \`--background\`, \`--card\`, \`--popover\`, \`--muted\` —
     target ≥ 7:1, never below 4.5:1.
   - \`--muted-foreground\` on \`--background\` and \`--card\` — ≥ 4.5:1 (it
     carries real text).
   - \`--primary-foreground\` on \`--primary\`, \`--destructive-foreground\` on
     \`--destructive\`, \`--accent-foreground\` on \`--accent\` — ≥ 4.5:1.
   - \`--border\` on \`--background\` and \`--card\` — ≥ 1.5:1; \`--border-soft\`
     may go lower, it is a whisper by design; \`--ring\` must be visibly
     distinct from the surface it surrounds.
   - \`--success\`, \`--warning\`, \`--destructive\` as text on \`--background\` —
     ≥ 4.5:1, and separated from each other by **lightness**, not hue alone.
5. **The alpha tokens are real choices.** \`--surface-translucent\` sits on
   \`--card\`-ish surfaces, \`--ring-destructive\` is a focus halo, and
   \`--overlay\` must actually dim the page in **both** modes.
6. **\`--select-chevron-color\` is a plain color.** The URI is generated.
7. **Write the manifest** as \`origin: generated\`, and offer to save the
   palette into the consumer's repo so a re-vendor can re-apply it verbatim
   (\`origin: local\` from then on).
8. **Never leave the file half-swapped.** Render the whole zone, then replace
   the whole zone.
`;
}

/* ── Emit ────────────────────────────────────────────────────────────────── */

/** Rebuild the skill's palettes/ folder: rendered zone per palette, the copied
 *  README, the toggle patch where one is needed, plus catalog.md and
 *  TOKENS.md. */
export async function emitPalettes(palettes: Palette[]): Promise<void> {
  await rm(skillDir, { recursive: true, force: true });
  await mkdir(skillDir, { recursive: true });

  for (const p of palettes) {
    const outDir = `${skillDir}/${p.id}`;
    await mkdir(outDir, { recursive: true });
    await Bun.write(`${outDir}/palette.css`, `${renderPalette(p)}\n`);
    await Bun.write(`${outDir}/README.md`, Bun.file(`${p.dir}/README.md`));
    const patch = renderTogglePatch(p);
    if (patch) await Bun.write(`${outDir}/toggle-patch.css`, patch);
  }

  await Bun.write(`${skillDir}/catalog.md`, renderCatalog(palettes));
  await Bun.write(`${skillDir}/TOKENS.md`, renderTokens());
}

/** Splice the `default` palette back into src/client/styles.css — the dogfood:
 *  the build runs the very substitution the skill runs in consumer projects. */
export async function spliceDefault(palettes: Palette[]): Promise<boolean> {
  const def = palettes.find((p) => p.id === "default");
  if (!def) throw new Error("no `default` palette — styles.css has nothing to carry");
  const before = await Bun.file(stylesPath).text();
  const after = splicePalette(before, renderPalette(def));
  if (after === before) return false;
  await Bun.write(stylesPath, after);
  return true;
}

if (import.meta.main) {
  const palettes = await collectPalettes();
  await emitPalettes(palettes);
  const changed = await spliceDefault(palettes);
  console.log(
    `built ${palettes.length} palette(s) into skill: ${palettes.map((p) => `${p.id}@${p.version}`).join(", ") || "(none)"}` +
      `\nstyles.css zone: ${changed ? "updated" : "already current"}`,
  );
}
