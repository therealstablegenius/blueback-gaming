#!/usr/bin/env bash
set -euo pipefail
repo="$(git rev-parse --show-toplevel)"
base=b917294f7b3e3b53574f21c196c360ec7e25aa98
here="$repo/docs/realism-evidence/2027-01-01-sh9-goat-horns"
dest="${1:?provide a fresh output directory}"
test ! -e "$dest" || { echo 'Refusing to overwrite existing fixture directory'; exit 1; }
git -C "$repo" merge-base --is-ancestor "$base" HEAD
git -C "$repo" diff --quiet "$base" HEAD -- public/slaughterhouse9 ':!public/slaughterhouse9/infected.js' axiom0-casino/floor/underground-cave.js in-the-margin/game/js/three.module.js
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
  test "$(git hash-object "$dest/$variant/casino-floor/three.module.js")" = 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7
  test "$(git hash-object "$dest/$variant/slaughterhouse9/fight.js")" = dd7416aad61efbc36199125c1eaeab87207a4ded
  cp "$here/fixture.html" "$dest/$variant/fixture.html"
done
test "$(git hash-object "$dest/baseline/slaughterhouse9/infected.js")" = 99a20854f7c79a690b25c7388dff43dcc5afbd86
cp "$here/native-test.mjs" "$here/browser-test.py" "$dest/"
