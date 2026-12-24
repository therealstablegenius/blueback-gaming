/**
 * Entry for the casino build (deploy/build-engine.mjs). Built twice: casino-floor/axiom.webgl.js shares
 * the games' three.module.js; casino-floor/axiom.webgpu.js uses three.webgpu.js. Same API, CSP-safe KTX2.
 */
import { LOD } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { AssetLibrary as BaseLibrary } from './assets.js';
import { useStaticWorker } from './ktx2-static-worker.js';

export * from './index.js';
export { GLTFLoader, KTX2Loader, MeshoptDecoder };
export { CCDIKSolver } from 'three/addons/animation/CCDIKSolver.js';
export { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const here = (file) => new URL(file, import.meta.url).href;
const staticKtx2 = () => ({ worker: here('axiom-ktx2-worker.js'), wasm: here('basis_transcoder.wasm') });

export class AssetLibrary extends BaseLibrary {
  constructor(options) { super({ transcoder: here('./'), staticWorker: staticKtx2(), ...options }); }
}

/**
 * For single GLBs that are not in an AssetLibrary manifest. Without a renderer KTX2 is off.
 * Pages with a <meta> CSP need connect-src blob: for textures embedded in a GLB.
 */
export function createAssetLoader({ renderer = null, manager, workerLimit = 2 } = {}) {
  const gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  let ktx2 = null;
  if (renderer) {
    ktx2 = useStaticWorker(new KTX2Loader(manager), staticKtx2()).setWorkerLimit(workerLimit).detectSupport(renderer);
    gltf.setKTX2Loader(ktx2);
  }
  const load = (url) => gltf.loadAsync(url);
  return {
    gltf, ktx2, load,
    /** levels: [{ url, distance }] nearest first. */
    async loadLOD(levels) {
      const lod = new LOD();
      const loaded = await Promise.all(levels.map((l) => load(l.url)));
      loaded.forEach((asset, i) => lod.addLevel(asset.scene, levels[i].distance, 0.05));
      return lod;
    },
    dispose() { ktx2?.dispose(); },
  };
}
