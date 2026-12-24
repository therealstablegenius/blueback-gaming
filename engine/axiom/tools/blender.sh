#!/usr/bin/env bash
# Runs a Blender script headless. Uses $BLENDER, then PATH, then a pinned download in .tools.
set -euo pipefail
cd "$(dirname "$0")/.."
V=4.5.18
SHA=1109ac2261edee8d1074283ddefc6f150a7590e1d6c73ac00144ce64cc81ffad
B="${BLENDER:-$(command -v blender || true)}"
if [ -z "$B" ]; then
  B=".tools/blender/blender"
  if [ ! -x "$B" ]; then
    mkdir -p .tools/blender
    curl -fsSL -o .tools/blender.tar.xz "${BLENDER_MIRROR:-https://mirrors.ocf.berkeley.edu/blender/release}/Blender${V%.*}/blender-$V-linux-x64.tar.xz"
    echo "$SHA  .tools/blender.tar.xz" | sha256sum -c -
    tar xJf .tools/blender.tar.xz -C .tools/blender --strip-components=1
    rm .tools/blender.tar.xz
  fi
fi
exec "$B" --background --factory-startup --python-exit-code 1 --python "$@"
