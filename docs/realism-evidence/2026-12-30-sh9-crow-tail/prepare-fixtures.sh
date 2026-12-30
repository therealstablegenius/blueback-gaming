#!/usr/bin/env bash
set -euo pipefail
repo="$(git rev-parse --show-toplevel)"
here="$repo/docs/realism-evidence/2026-12-30-sh9-crow-tail"
dest="${1:?provide a fresh output directory}"
test ! -e "$dest" || { echo 'Refusing to overwrite existing fixture directory'; exit 1; }
base=a7686e856d17b379e0ae0937176b31c29c20caf7
mkdir -p "$dest"/{baseline,candidate}/{slaughterhouse9,casino-floor} "$dest/evidence"
printf '{"type":"module"}\n' > "$dest/package.json"
for variant in baseline candidate; do
  for file in infected.js fight.js; do
    if [[ "$variant" == baseline ]]; then
      git -C "$repo" show "$base:public/slaughterhouse9/$file" > "$dest/$variant/slaughterhouse9/$file"
    else
      cp "$repo/public/slaughterhouse9/$file" "$dest/$variant/slaughterhouse9/$file"
    fi
  done
  git -C "$repo" show "$base:axiom0-casino/floor/underground-cave.js" > "$dest/$variant/casino-floor/underground-cave.js"
  git -C "$repo" show "$base:in-the-margin/game/js/three.module.js" > "$dest/$variant/casino-floor/three.module.js"
  cp "$here/fixture.html" "$dest/$variant/fixture.html"
done
cp "$here/sh9-test.mjs" "$here/browser-test.py" "$dest/"
