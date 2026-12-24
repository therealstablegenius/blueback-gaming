/** Loads tiered KTX2 + Meshopt GLBs from the build manifest, shares them by reference count, frees GPU memory at zero. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { useStaticWorker } from './ktx2-static-worker.js';

export class AssetLibrary {
  constructor({ renderer, base, transcoder, tier = 'medium', anisotropy = 4, staticWorker = null }) {
    this.base = base; this.tier = tier; this.anisotropy = anisotropy; this.entries = new Map();
    this.ktx2 = new KTX2Loader().setTranscoderPath(transcoder).detectSupport(renderer);
    if (staticWorker) useStaticWorker(this.ktx2, staticWorker); // needed under the casino CSP
    this.gltf = new GLTFLoader().setKTX2Loader(this.ktx2).setMeshoptDecoder(MeshoptDecoder);
  }
  async init() {
    const r = await fetch(this.base + 'manifest.json');
    if (!r.ok) throw Error('Asset manifest: HTTP ' + r.status);
    this.manifest = await r.json(); return this;
  }
  variant(id, tier = this.tier) {
    const a = this.manifest.assets[id];
    if (!a) throw Error('Unknown asset: ' + id);
    return a.variants[tier] || a.variants.medium || Object.values(a.variants)[0];
  }
  /** Resolves to { scene, animations, release }. Call release() exactly when the copy leaves the world. */
  async acquire(id) {
    const v = this.variant(id), key = v.file;
    let e = this.entries.get(key);
    if (!e) {
      e = { refs: 0, variant: v, promise: this.#load(v) };
      this.entries.set(key, e);
      e.promise.catch(() => { if (this.entries.get(key) === e) this.entries.delete(key); });
    }
    e.refs++;
    const gltf = await e.promise;
    const scene = cloneSkinned(gltf.scene); let live = true;
    return { scene, animations: gltf.animations, extras: gltf.scene.userData, release: () => { if (live) { live = false; this.#drop(key, e); } } };
  }
  async #load(v) {
    const r = await fetch(this.base + v.file);
    if (!r.ok) throw Error(`${v.file}: HTTP ${r.status}`);
    const gltf = await this.gltf.parseAsync(await r.arrayBuffer(), this.base);
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      for (const m of [].concat(o.material)) for (const t of Object.values(m)) if (t?.isTexture) t.anisotropy = this.anisotropy;
    });
    return gltf;
  }
  #drop(key, e) {
    if (--e.refs > 0) return;
    this.entries.delete(key);
    e.promise.then((g) => disposeTree(g.scene), () => {});
  }
  stats() {
    let bytes = 0, textureGpuBytes = 0;
    for (const e of this.entries.values()) { bytes += e.variant.bytes; textureGpuBytes += e.variant.textureGpuBytes; }
    return { loaded: this.entries.size, bytes, textureGpuBytes };
  }
  dispose() { for (const e of this.entries.values()) e.promise.then((g) => disposeTree(g.scene), () => {}); this.entries.clear(); this.ktx2.dispose(); }
}

/** Draws one loaded model many times. Returns a group of InstancedMesh that shares the model's GPU data. */
export function instance(scene, matrices) {
  const group = new THREE.Group(), m = new THREE.Matrix4(); scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, matrices.length); im.castShadow = im.receiveShadow = true;
    matrices.forEach((x, i) => im.setMatrixAt(i, m.multiplyMatrices(x, o.matrixWorld))); im.computeBoundingSphere(); group.add(im);
  });
  return group;
}

export function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose(); o.skeleton?.dispose();
    for (const m of [].concat(o.material || [])) { for (const t of Object.values(m)) if (t?.isTexture) t.dispose(); m.dispose(); }
  });
}
