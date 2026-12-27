# preflight_vendor.sh (run from staged_build/)
set -euo pipefail
for f in \
  vendor/three.module.js \
  vendor/EffectComposer.js \
  vendor/RenderPass.js \
  vendor/ShaderPass.js
do
  test -s "$f" || { echo "MISSING vendored asset: $f"; exit 1; }
done
echo "Vendored runtime files present."
