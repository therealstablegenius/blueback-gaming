// Served only by the live visual test (never built into dist-casino). Proves the built WebGPU bundle draws a
// meshopt + KTX2 model on a real WebGPU device (SwiftShader here) under the production floor CSP.
import * as api from './axiom.webgpu.js';

const { THREE } = api;
const violations = [];
addEventListener('securitypolicyviolation', (e) => violations.push(e.violatedDirective + ' ' + e.blockedURI));
const mesh = (root) => { let found; root.traverse((o) => { if (o.isMesh) found = o; }); return found; };
try {
  let lost = '';
  const canvas = document.createElement('canvas');
  canvas.dataset.gpu = '1';
  document.body.style.margin = '0';
  document.body.append(canvas);
  const { renderer, backend, reason } = await api.createRenderer({ canvas, backend: new URLSearchParams(location.search).get('backend') || 'auto', onLost: (info) => { lost = info?.message || 'lost'; } });
  renderer.setSize(innerWidth, innerHeight);
  const library = await new api.AssetLibrary({ renderer, base: './fixture-manifest/' }).init();
  const copy = await library.acquire('torus');
  const { map } = mesh(copy.scene).material, triangles = mesh(copy.scene).geometry.index.count / 3;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101418);
  const sun = new THREE.DirectionalLight(0xffffff, 2.5); sun.position.set(2, 4, 3);
  scene.add(copy.scene, sun, new THREE.HemisphereLight(0xbfd4ff, 0x302418, 1));
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 50);
  camera.position.set(0, 2.6, Math.max(3.4, 3.2 / camera.aspect)); camera.lookAt(0, 0, 0);
  await renderer.renderAsync(scene, camera);
  await renderer.backend.device?.queue.onSubmittedWorkDone(); // no device on the WebGL2 fallback
  window.__smoke = { backend, reason, triangles, compressed: !!map?.isCompressedTexture, format: map?.format, width: map?.image?.width, lost, violations };
} catch (error) {
  window.__smoke = { error: String(error?.stack || error), violations };
}
