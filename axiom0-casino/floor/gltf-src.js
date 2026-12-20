// Build-time entry (deploy/build-casino.mjs bundles it to casino-floor/gltf.js).
// glTF loading for the Truth Ave v2 asset kit; 'three' stays external → ./three.module.js.
export { GLTFLoader } from '../../node_modules/three/examples/jsm/loaders/GLTFLoader.js';
export { clone as cloneSkinned } from '../../node_modules/three/examples/jsm/utils/SkeletonUtils.js';
