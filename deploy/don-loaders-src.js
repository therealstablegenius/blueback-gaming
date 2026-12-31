// Explicit paths keep esbuild's external "three" rule from externalizing addons.
export {GLTFLoader} from '../node_modules/three/examples/jsm/loaders/GLTFLoader.js';
export {DRACOLoader} from '../node_modules/three/examples/jsm/loaders/DRACOLoader.js';
export {KTX2Loader} from '../node_modules/three/examples/jsm/loaders/KTX2Loader.js';
