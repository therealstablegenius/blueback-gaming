// Build-time entry (deploy/build-casino.mjs bundles it to casino-floor/real-city.js). 'three' stays external → ./three.module.js.
export { TilesRenderer } from '3d-tiles-renderer/three';
export { GoogleCloudAuthPlugin } from '3d-tiles-renderer/core/plugins';
export { GLTFLoader } from '../../node_modules/three/examples/jsm/loaders/GLTFLoader.js';
export { DRACOLoader } from '../../node_modules/three/examples/jsm/loaders/DRACOLoader.js';
