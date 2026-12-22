// Build-time entry (deploy/build-casino.mjs bundles it to casino-floor/i70-kit-loaders.js).
// GLB + meshopt decoding for the I-70 road kit only, so other games' gltf.js stays the same size.
export { GLTFLoader } from '../../node_modules/three/examples/jsm/loaders/GLTFLoader.js';
export { MeshoptDecoder } from '../../node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
