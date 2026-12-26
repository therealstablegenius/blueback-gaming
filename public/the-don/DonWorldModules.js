// Public entry point. Procedural flight needs no decoders or network fetches.
import * as T from '../casino-floor/three.module.js';
export {T as THREE};
export {DonCharacterFactory} from './DonCharacterFactory.js';
export {HumanScaleCameraRig} from './HumanScaleCameraRig.js';
export {CameraToggleController} from './CameraToggleController.js';
export {WingmanFormationController, createFlightCraft, createTransformingCraft} from './WingmanFormationController.js';
export {HumanScaleHangarScene} from './HumanScaleHangarScene.js';
export {CaveSectorGenerator} from './CaveSectorGenerator.js';

export function fitMetricAsset(root, {axis = 'y', targetMeters = 1.82, groundToZero = true} = {}) {
  if (!['x','y','z'].includes(axis) || !Number.isFinite(targetMeters) || targetMeters <= 0) {
    throw new RangeError('Expected x, y or z and a positive length in metres');
  }
  const box = new T.Box3().setFromObject(root, true);
  const length = box.getSize(new T.Vector3())[axis];
  if (!Number.isFinite(length) || length < .0001) throw new RangeError('Empty or degenerate model');
  root.scale.multiplyScalar(targetMeters / length);
  if (groundToZero) root.position.y -= box.setFromObject(root, true).min.y;
  root.updateMatrixWorld(true);
  root.traverse(node => {
    if (node.isMesh) node.castShadow = node.receiveShadow = true;
  });
  return root;
}

// The portable ESM build includes all three loaders. The existing Blueback
// build exposes GLTFLoader and accepts injected, CSP-compatible decoders.
export function createFullScaleAssetLoader(renderer, {
  codecs, decoderPath = './codecs/draco/', transcoderPath = './codecs/basis/'
} = {}) {
  let pending, draco, ktx2, closed = false;
  async function prepare() {
    const loaders = codecs || await import('../casino-floor/gltf.js');
    if (closed) throw new Error('Asset loader disposed');
    const loader = new loaders.GLTFLoader();
    if (loaders.MeshoptDecoder) loader.setMeshoptDecoder(loaders.MeshoptDecoder);
    if (loaders.DRACOLoader) {
      draco = new loaders.DRACOLoader().setDecoderPath(decoderPath);
      loader.setDRACOLoader(draco);
    }
    if (renderer && loaders.KTX2Loader) {
      ktx2 = new loaders.KTX2Loader().setTranscoderPath(transcoderPath);
      ktx2.detectSupport(renderer);
      loader.setKTX2Loader(ktx2);
    }
    return loader;
  }
  return {
    async loadMetricAsset(url, options) {
      if (closed) throw new Error('Asset loader disposed');
      const loader = await (pending ||= prepare());
      const {scene, animations} = await loader.loadAsync(url);
      return {scene:fitMetricAsset(scene, options), animations};
    },
    dispose() { closed = true; draco?.dispose(); ktx2?.dispose(); }
  };
}
