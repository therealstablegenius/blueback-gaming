// AXIOM Hyper-Engine: renderer factory. Default is the classic WebGLRenderer the games use today.
// WebGPU is opt-in: createRenderer({ webgpu: true }) or ?renderer=webgpu on a page that uses this.
//
// three 0.170 ships WebGPU as a separate, self-contained build, so its classes are NOT the ones in
// three.module.js. A game must build its whole scene from the returned `THREE`, and ShaderMaterial,
// onBeforeCompile and EffectComposer do not work on the WebGPU renderer.
import * as ThreeGL from './three.module.js';

export function webgpuRequested(search = globalThis.location?.search || '') {
  return new URLSearchParams(search).get('renderer') === 'webgpu';
}

export async function createRenderer({
  webgpu = webgpuRequested(),
  gpu = globalThis.navigator?.gpu,
  THREE = ThreeGL,
  loadWebGPU = () => import('./three.webgpu.js'),
  parameters = {},
} = {}) {
  const options = { antialias: true, powerPreference: 'high-performance', ...parameters };
  let fallbackReason = null;
  if (webgpu) {
    try {
      if (!gpu) throw new Error('navigator.gpu unavailable');
      if (!(await gpu.requestAdapter({ powerPreference: options.powerPreference }))) throw new Error('no WebGPU adapter');
      const W = await loadWebGPU();
      // Probe on a detached canvas: a canvas that has handed out a 'webgpu' context cannot later give WebGL.
      const probe = new W.WebGPURenderer({ antialias: options.antialias });
      await probe.init();
      probe.dispose();
      const renderer = new W.WebGPURenderer(options);
      await renderer.init();
      return { renderer, THREE: W, backend: renderer.backend?.isWebGPUBackend ? 'webgpu' : 'webgl2', fallbackReason };
    } catch (error) {
      fallbackReason = String(error?.message || error);
    }
  }
  return { renderer: new THREE.WebGLRenderer(options), THREE, backend: 'webgl2', fallbackReason };
}
