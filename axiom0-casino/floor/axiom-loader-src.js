// Build-time entry (deploy/build-casino.mjs bundles it to casino-floor/axiom-loader.js; 'three'
// stays external -> ./three.module.js). GLB loading with meshopt geometry and KTX2 textures.
import { LOD } from 'three';
import { GLTFLoader } from '../../node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from '../../node_modules/three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from '../../node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
export { clone as cloneSkinned } from '../../node_modules/three/examples/jsm/utils/SkeletonUtils.js';
export { GLTFLoader, KTX2Loader, MeshoptDecoder };

// Stock KTX2Loader starts its worker from a blob: URL, which the casino CSP blocks. The build
// writes the same worker to a static same-origin file (axiom-ktx2-worker.js) and we start that.
function useStaticWorker(ktx2, base) {
  ktx2.init = function init() {
    if (!this.transcoderPending) {
      this.transcoderPending = fetch(new URL('basis_transcoder.wasm', base)).then(async (response) => {
        if (!response.ok) throw new Error('basis_transcoder.wasm: HTTP ' + response.status);
        this.transcoderBinary = await response.arrayBuffer();
        this.workerPool.setWorkerCreator(() => {
          const worker = new Worker(new URL('axiom-ktx2-worker.js', base));
          const transcoderBinary = this.transcoderBinary.slice(0);
          worker.postMessage({ type: 'init', config: this.workerConfig, transcoderBinary }, [transcoderBinary]);
          return worker;
        });
      });
    }
    return this.transcoderPending;
  };
  const dispose = ktx2.dispose.bind(ktx2);
  ktx2.dispose = () => { ktx2.workerPool.dispose(); return ktx2.transcoderPending ? (dispose(), ktx2) : ktx2; };
  return ktx2;
}

/**
 * createAssetLoader({ renderer }) -> { gltf, ktx2, load(url), loadLOD(levels), dispose() }.
 * Without a renderer, KTX2 is disabled (plain and meshopt GLBs still load).
 * Pages with a <meta> CSP need connect-src blob: for textures embedded in a GLB.
 */
export function createAssetLoader({ renderer = null, basePath, manager, workerLimit = 2 } = {}) {
  const base = new URL(basePath || './', basePath ? document.baseURI : import.meta.url);
  const gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  let ktx2 = null;
  if (renderer) {
    ktx2 = useStaticWorker(new KTX2Loader(manager), base).setWorkerLimit(workerLimit).detectSupport(renderer);
    gltf.setKTX2Loader(ktx2);
  }
  const load = (url) => gltf.loadAsync(url);
  return {
    gltf, ktx2, load,
    /** levels: [{ url, distance }] nearest first, e.g. the _lod0/_lod1 files from build:assets. */
    async loadLOD(levels) {
      const lod = new LOD();
      const loaded = await Promise.all(levels.map((l) => load(l.url)));
      loaded.forEach((asset, i) => lod.addLevel(asset.scene, levels[i].distance, 0.05));
      return lod;
    },
    dispose() { ktx2?.dispose(); },
  };
}
