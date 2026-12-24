/**
 * Renderer factory: WebGPU when the browser has it, otherwise the same renderer on WebGL2.
 * Use from the WebGPU bundle, where 'three' resolves to 'three/webgpu'. Existing games keep their own
 * THREE.WebGLRenderer and pass it to AssetLibrary and QualityGovernor instead.
 */
import * as THREE from 'three';

export async function createRenderer({ canvas, backend = 'auto', antialias = true, onLost = null } = {}) {
  if (!THREE.WebGPURenderer) throw Error('createRenderer needs the WebGPU build of three');
  let adapter = null;
  if (backend !== 'webgl2' && globalThis.navigator?.gpu) adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
  const open = async (forceWebGL) => {
    const r = new THREE.WebGPURenderer({ canvas, antialias, forceWebGL, powerPreference: 'high-performance' });
    await r.init(); return r;
  };
  let renderer, reason = adapter ? '' : backend === 'webgl2' ? 'requested' : 'WebGPU unavailable';
  try { renderer = await open(!adapter); }
  catch (e) {
    if (!adapter) throw e;
    reason = 'WebGPU failed to start: ' + e.message;
    renderer = await open(true);
  }
  // After a lost GPU device three stops drawing and the canvas stays blank, so the game must be told.
  const lost = renderer.onDeviceLost;
  renderer.onDeviceLost = (info) => { lost.call(renderer, info); onLost?.(info); };
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return { renderer, backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2', reason, adapterInfo: adapter?.info };
}

/** Applies tier and governor scale. Always sizes the real drawing buffer; never upscales a small copy. */
export function applyResolution(renderer, tier, scale, width, height, dpr = globalThis.devicePixelRatio || 1) {
  const ratio = Math.min(dpr, tier.pixelRatio) * scale;
  renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
  return ratio;
}
