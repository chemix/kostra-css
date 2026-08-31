#!/usr/bin/env bash
# Install the post-commit and post-merge hooks that keep dist/ in sync with
# the repo on a machine where nginx serves dist/ directly (see tools/README.md).
# Idempotent: re-running overwrites the stubs it owns, but refuses to clobber
# a hook it did not write.
set -euo pipefail
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOOKS="$REPO/.git/hooks"
MARKER="# installed by tools/install-git-hooks.sh"

for hook in post-commit post-merge; do
  target="$HOOKS/$hook"
  if [[ -e "$target" ]] && ! grep -qF "$MARKER" "$target"; then
    echo "SKIP $hook: existing hook not installed by this script — merge manually" >&2
    continue
  fi
  cat >"$target" <<EOF
#!/usr/bin/env bash
$MARKER
exec "\$(git rev-parse --show-toplevel)/tools/rebuild-dist.sh" $hook
EOF
  chmod +x "$target"
  echo "installed $hook"
done
