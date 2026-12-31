#!/usr/bin/env bash
# Run from a clean, disposable checkout with Node 24 and dependencies installed.
# No cloud writes. The Azure tests recreate dist-casino.
set -euo pipefail
cd "$(dirname "$0")/.."
test "$(node -p 'process.versions.node.split(".")[0]')" -ge 24
node --test azure/test-azure.mjs
node --test test-kc-map.mjs test-institute.mjs test-transport-audio.mjs tests/engine/*.test.mjs
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
test -s dist-casino/casino-floor/index.html
if find dist-casino -type l -print -quit | grep -q .; then
  echo "Resolve symbolic links before packaging" >&2
  exit 1
fi
manifest(){
  (cd "$1" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum)
}
manifest dist-casino > "$work/build.sha256"
tar -cf "$work/game.tar" -C dist-casino .
mkdir "$work/stage"
tar -xf "$work/game.tar" -C "$work/stage"
manifest "$work/stage" > "$work/stage.sha256"
diff -u "$work/build.sha256" "$work/stage.sha256"
echo "Verified $(wc -l < "$work/build.sha256") files at $(git rev-parse HEAD)"
du -sb "$work/stage"
sha256sum "$work/build.sha256"
echo "Offline checks only. No traffic or player records moved."
