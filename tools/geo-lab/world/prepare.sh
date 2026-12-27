set -eu
mods=${MODULES:-node_modules}
cp "$mods"/three/build/three.{module,core}.js public/
cp "$mods"/three/examples/jsm/utils/{BufferGeometryUtils,SkeletonUtils}.js public/
sed "s@'../utils/@'./@g" "$mods"/three/examples/jsm/loaders/GLTFLoader.js >public/GLTFLoader.js
cp "$mods"/three/LICENSE public/three-LICENSE
cp "$mods"/h3-js/dist/h3-js.umd.js public/
cp "$mods"/h3-js/LICENSE public/h3-LICENSE
cp "$mods"/h3-js/NOTICE public/h3-NOTICE
cp ../pack/MCI-terrain-lod1.glb ../pack/MCI-runway*.glb public/
