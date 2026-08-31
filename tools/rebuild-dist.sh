#!/usr/bin/env bash
# Rebuild dist/ so the nginx vhost (kostra.lithium.klab.cz) serves fresh output.
# Installed as a post-commit + post-merge git hook by tools/install-git-hooks.sh;
# safe to run by hand from anywhere. Never fails the calling git operation.
#
# Output is appended to .git/rebuild.log (kept out of the work tree on purpose).
set -u
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO" || exit 0
LOG="$REPO/.git/rebuild.log"
{
  echo "=== $(date -Is) rebuild triggered by ${1:-manual} (HEAD $(git rev-parse --short HEAD)) ==="
  bun run build
  echo "=== exit $? ==="
} >>"$LOG" 2>&1 || true
exit 0
