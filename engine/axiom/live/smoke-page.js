// Served only by the live visual test (never built into dist-casino). Proves the built casino bundles
// work in a real browser under the production floor CSP: meshopt + KTX2 through both loaders, and the
// WebGPU bundle falling back to (and drawing on) WebGL2.
import * as THREE from './three.module.js';
import { AssetLibrary, createAssetLoader, pickTier, readDevice } from './axiom.webgl.js';

const violations = [];
addEventListener('securitypolicyviolation', (e) => violations.push(e.violatedDirective + ' ' + e.blockedURI));
const mesh = (root) => { let found; root.traverse((o) => { if (o.isMesh) found = o; }); return found; };
try {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  document.body.style.margin = '0';
  renderer.setSize(innerWidth, innerHeight);
  document.body.append(renderer.domElement);
  const tier = pickTier(readDevice(renderer));
  const loader = createAssetLoader({ renderer });
  const { scene: model } = await loader.load('./fixture-ktx2.glb');
  const library = await new AssetLibrary({ renderer, base: './fixture-manifest/' }).init();
  const copy = await library.acquire('torus');
  const libraryCompressed = !!mesh(copy.scene).material.map?.isCompressedTexture;
  const texture = mesh(model).material.map, triangles = mesh(model).geometry.index.count / 3;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101418);
  const sun = new THREE.DirectionalLight(0xffffff, 2.5); sun.position.set(2, 4, 3);
  scene.add(copy.scene, sun, new THREE.HemisphereLight(0xbfd4ff, 0x302418, 1));
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 50);
  camera.position.set(0, 2.6, Math.max(3.4, 3.2 / camera.aspect)); camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
  const gpu = await import('./axiom.webgpu.js');
  const made = await gpu.createRenderer({ backend: 'webgl2' });
  await made.renderer.renderAsync(new gpu.THREE.Scene(), new gpu.THREE.PerspectiveCamera());
  made.renderer.dispose();
  window.__smoke = { tier, triangles, libraryCompressed, compressed: !!texture?.isCompressedTexture, width: texture?.image?.width, fallback: made.backend, violations };
} catch (error) {
  window.__smoke = { error: String(error?.stack || error), violations };
}
