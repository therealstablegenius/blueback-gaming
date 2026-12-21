// Served only by the visual test (never built into dist-casino). Proves the shipped engine modules
// work in a real browser under the production floor CSP: meshopt + KTX2 decode, renderer fallback.
import { createRenderer } from './axiom-renderer.js';
import { createAssetLoader } from './axiom-loader.js';
import { applyQuality, resolveTier } from './axiom-quality.js';

const violations = [];
addEventListener('securitypolicyviolation', (e) => violations.push(e.violatedDirective + ' ' + e.blockedURI));
try {
  const { renderer, THREE, backend } = await createRenderer({ webgpu: false, parameters: { preserveDrawingBuffer: true } });
  document.body.style.margin = '0';
  renderer.setSize(innerWidth, innerHeight);
  document.body.append(renderer.domElement);
  const { tier } = resolveTier({ gl: renderer.getContext() });
  applyQuality(renderer, tier);
  const loader = createAssetLoader({ renderer });
  const { scene: model } = await loader.load('./fixture-ktx2.glb');
  let texture = null, triangles = 0;
  model.traverse((o) => { if (o.isMesh) { texture = o.material.map; triangles += o.geometry.index.count / 3; } });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101418);
  const sun = new THREE.DirectionalLight(0xffffff, 2.5); sun.position.set(2, 4, 3);
  scene.add(model, sun, new THREE.HemisphereLight(0xbfd4ff, 0x302418, 1));
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 50);
  camera.position.set(0, 2.6, Math.max(3.4, 3.2 / camera.aspect)); camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
  // WebGPU was never required: the flag must fall back cleanly, and the WebGPU build must import.
  const fallback = await createRenderer({ webgpu: true, gpu: { requestAdapter: async () => null } });
  fallback.renderer.dispose();
  const webgpuBuild = typeof (await import('./three.webgpu.js')).WebGPURenderer;
  window.__smoke = { backend, tier, triangles, compressed: !!texture?.isCompressedTexture, width: texture?.image?.width, fallback: fallback.backend, webgpuBuild, violations };
} catch (error) {
  window.__smoke = { error: String(error?.stack || error), violations };
}
