// Build-time entry (deploy/build-casino.mjs bundles it to casino-floor/anatomy-kit.js).
// Loaders for the anatomy explorer; 'three' stays external → ./three.module.js.
export { GLTFLoader } from '../../node_modules/three/examples/jsm/loaders/GLTFLoader.js';
export { MeshoptDecoder } from '../../node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
export { OrbitControls } from '../../node_modules/three/examples/jsm/controls/OrbitControls.js';
export { RoomEnvironment } from '../../node_modules/three/examples/jsm/environments/RoomEnvironment.js';
