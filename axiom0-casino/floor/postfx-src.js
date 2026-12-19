// Build-time entry (deploy/build-casino.mjs bundles it to casino-floor/postfx.js).
// Three.js post-processing for the Oracle world: render + bloom + output.
// 'three' stays external and resolves to the same ./three.module.js walk.js uses.
export { EffectComposer } from '../../node_modules/three/examples/jsm/postprocessing/EffectComposer.js';
export { RenderPass } from '../../node_modules/three/examples/jsm/postprocessing/RenderPass.js';
export { UnrealBloomPass } from '../../node_modules/three/examples/jsm/postprocessing/UnrealBloomPass.js';
export { OutputPass } from '../../node_modules/three/examples/jsm/postprocessing/OutputPass.js';
export { CSS3DRenderer, CSS3DObject } from '../../node_modules/three/examples/jsm/renderers/CSS3DRenderer.js';
