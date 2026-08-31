# tools/

Server-side operational tooling. Unlike `scripts/` (build steps wired into
`package.json` and run everywhere, including CI), these are opt-in helpers
for a machine that serves the showcase itself.

## Local static hosting: auto-rebuild hooks

On `lithium`, nginx serves the showcase straight from this repo's `dist/`
(`https://kostra.lithium.klab.cz/`, vhost `kostra.conf`). CI only deploys
GitHub Pages, and `dist/` is gitignored — so without help it goes stale (or
missing, which renders as a bare 404) after commits, pulls, or a fresh clone.

- **`rebuild-dist.sh`** — runs `bun run build` from the repo root, appending
  output to `.git/rebuild.log`. Exits 0 always, so a failed build never
  breaks the git operation that triggered it; check the log if the site
  looks stale.
- **`install-git-hooks.sh`** — installs `post-commit` and `post-merge` stub
  hooks in `.git/hooks/` that call `rebuild-dist.sh`. Idempotent; refuses to
  overwrite hooks it did not install.

Setup on a serving machine (once per clone, since `.git/hooks/` is not
versioned):

```bash
tools/install-git-hooks.sh
```
