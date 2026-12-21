#!/usr/bin/env bash
# Installs the pinned Khronos KTX encoder into engine/axiom/.tools (nothing system-wide).
set -euo pipefail
cd "$(dirname "$0")/.."
V=4.4.2
SHA=a8781bad05f9624edbf910b7f258cd0a4ba7d3e63b49ecc0a0ab440bf6a0a245
[ -x .tools/ktx/bin/ktx ] && { echo "ktx $V already installed"; exit 0; }
mkdir -p .tools/ktx
curl -fsSL -o .tools/ktx.tar.bz2 "https://github.com/KhronosGroup/KTX-Software/releases/download/v$V/KTX-Software-$V-Linux-x86_64.tar.bz2"
echo "$SHA  .tools/ktx.tar.bz2" | sha256sum -c -
tar xjf .tools/ktx.tar.bz2 -C .tools/ktx --strip-components=1
rm .tools/ktx.tar.bz2
.tools/ktx/bin/ktx --version
