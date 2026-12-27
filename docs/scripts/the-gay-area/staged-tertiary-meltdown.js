/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Module: Cerebral Bending — Tertiary Psychological Meltdown
 * Architecture: Local-first, zero-network, gated from release routing.
 *
 * Expected local vendor layout (no external CDN):
 *   ./vendor/three.module.js
 *   ./vendor/EffectComposer.js
 *   ./vendor/RenderPass.js
 *   ./vendor/ShaderPass.js
 */

import * as THREE from './vendor/three.module.js';
import { EffectComposer } from './vendor/EffectComposer.js';
import { RenderPass } from './vendor/RenderPass.js';
import { ShaderPass } from './vendor/ShaderPass.js';

export const ATTRIBUTION = Object.freeze({
  status: 'STAGED_ONLY',
  routeRegistered: false,
  releaseGate: 'HOLD_FOR_SURVIVOR_AND_LEGAL_REVIEW',
  origin: 'STAGED_GENERATED_MODULE',
  authorCodePreserved: true,
});

const TertiaryMeltdownShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0.0 },
    uTier: { value: 3.0 },        // Tertiary escalation tier (0.0 -> 3.0)
    uShear: { value: 0.0 },       // Recursive fracture amplitude
    uAberration: { value: 0.0 },  // Channel desync
    uVignette: { value: 0.65 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uTier;
    uniform float uShear;
    uniform float uAberration;
    uniform float uVignette;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 p = vUv - 0.5;
      float r = length(p);

      // Tier 1-2: Cortical folding & radial torsion
      float fold = sin(r * 14.0 - uTime * 3.1) * cos(atan(p.y, p.x) * 3.0 + uTime * 1.7);
      float angle = fold * 0.18 * uShear;
      float cs = cos(angle);
      float sn = sin(angle);
      vec2 uv = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);

      // Tier 3: Tertiary stepped bands + horizontal phase slip
      float band = floor(vUv.y * 48.0);
      float slip = (hash12(vec2(band, floor(uTime * 18.0))) - 0.5) * 0.035 * uShear * uTier;
      uv.x += slip;

      // Echoed triple-channel split (bounded to prevent seizure-grade strobing)
      vec2 shift = normalize(p + vec2(1e-5)) * (0.004 + 0.012 * uAberration) * smoothstep(0.1, 0.9, r);
      vec2 baseUv = uv + 0.5;

      float cr = texture2D(tDiffuse, clamp(baseUv + shift, 0.0, 1.0)).r;
      float cg = texture2D(tDiffuse, clamp(baseUv, 0.0, 1.0)).g;
      float cb = texture2D(tDiffuse, clamp(baseUv - shift, 0.0, 1.0)).b;

      vec3 col = vec3(cr, cg, cb);

      // Tertiary phosphor ghosting & edge collapse
      float grain = (hash12(vUv * 512.0 + uTime * 37.0) - 0.5) * 0.07 * uShear;
      float vig = smoothstep(0.95, 0.25, r * (1.0 + uVignette * 0.55));
      col = (col + grain) * mix(0.35, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

/**
 * Builds deterministic procedural assets (no external files required):
 *  - Telemetry canvas texture (ring + phase-drift readouts)
 *  - Deformable dual-lobe cortex wireframe mesh
 *  - Bounded WebAudio tertiary drone/pulse controller (complete hookup)
 */
export function createTertiaryMeltdownKit({ scene, camera, renderer, anchor = new THREE.Vector3(0, 2.6, 0) }) {
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  const meltdownPass = new ShaderPass(TertiaryMeltdownShader);
  composer.addPass(renderPass);
  composer.addPass(meltdownPass);

  // 1. Deformable cortical mesh asset
  const baseGeo = new THREE.IcosahedronGeometry(0.62, 4);
  const pos = baseGeo.attributes.position;
  const restPositions = new Float32Array(pos.array.length);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const fissure = Math.exp(-x * x * 18.0) * 0.22;
    y -= fissure;
    z *= 1.32;
    x *= 1.08;
    pos.setXYZ(i, x, y, z);
  }
  restPositions.set(pos.array);

  const cortexMat = new THREE.MeshBasicMaterial({
    color: 0x6ef3c5,
    wireframe: true,
    transparent: true,
    opacity: 0.72,
  });
  const cortexMesh = new THREE.Mesh(baseGeo, cortexMat);
  cortexMesh.position.copy(anchor);
  scene.add(cortexMesh);

  // 2. Local telemetry screen asset (canvas-backed)
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const screenTexture = new THREE.CanvasTexture(canvas);
  screenTexture.minFilter = THREE.LinearFilter;
  screenTexture.magFilter = THREE.LinearFilter;

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(10.4, 5.2),
    new THREE.MeshBasicMaterial({ map: screenTexture })
  );
  screenMesh.position.set(0, 3.4, -7.2);
  scene.add(screenMesh);

  // 3. Complete, gated WebAudio hookup (no truncated tail)
  const audio = {
    ctx: null,
    master: null,
    carrierL: null,
    carrierR: null,
    lfo: null,
    lfoGain: null,
    enabled: false,

    async arm() {
      if (this.enabled) return;
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;

      const audioCtx = new AudioCtor();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      const merger = audioCtx.createChannelMerger(2);
      const master = audioCtx.createGain();
      master.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      master.connect(audioCtx.destination);

      const carrierL = audioCtx.createOscillator();
      const carrierR = audioCtx.createOscillator();
      carrierL.type = 'sawtooth';
      carrierR.type = 'triangle';
      carrierL.frequency.setValueAtTime(92, audioCtx.currentTime);
      carrierR.frequency.setValueAtTime(98.5, audioCtx.currentTime);

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, audioCtx.currentTime);
      filter.Q.setValueAtTime(4.5, audioCtx.currentTime);

      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      lfo.frequency.setValueAtTime(0.65, audioCtx.currentTime);
      lfoGain.gain.setValueAtTime(180, audioCtx.currentTime);

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      carrierL.connect(merger, 0, 0);
      carrierR.connect(merger, 0, 1);
      merger.connect(filter);
      filter.connect(master);

      carrierL.start();
      carrierR.start();
      lfo.start();

      this.ctx = audioCtx;
      this.master = master;
      this.carrierL = carrierL;
      this.carrierR = carrierR;
      this.lfo = lfo;
      this.lfoGain = lfoGain;
      this.filter = filter;
      this.enabled = true;
    },

    modulate(intensity, t) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const clampedGain = Math.min(0.09, 0.015 + intensity * 0.075);
      this.master.gain.setTargetAtTime(clampedGain, now, 0.08);
      this.carrierR.frequency.setTargetAtTime(96 + intensity * 26, now, 0.12);
      this.filter.frequency.setTargetAtTime(260 + intensity * 720 + Math.sin(t * 2.0) * 80, now, 0.1);
    },

    dispose() {
      if (!this.ctx) return;
      try {
        this.carrierL?.stop();
        this.carrierR?.stop();
        this.lfo?.stop();
        this.ctx.close();
      } catch (_) {
        // Ignore already-closed audio context errors
      }
      this.enabled = false;
      this.ctx = null;
    },
  };

  function renderTelemetry(t, meltdownIndex) {
    ctx.fillStyle = '#071114';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const alert = meltdownIndex > 0.72;
    ctx.fillStyle = alert ? '#ff6b8b' : '#6ef3c5';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(
      `TERTIARY MELTDOWN // INDEX ${(meltdownIndex * 100).toFixed(1)}% // [STAGED]`,
      36,
      54
    );

    ctx.strokeStyle = alert ? 'rgba(255,107,139,0.65)' : 'rgba(110,243,197,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (let x = 36; x < canvas.width - 36; x += 8) {
        const phase = t * (4.5 + i * 2.1) + x * 0.018;
        const tertiaryStep = Math.round(Math.sin(phase) * 3) / 3;
        const y = 175 + i * 95 + tertiaryStep * (26 + meltdownIndex * 38);
        if (x === 36) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    screenTexture.needsUpdate = true;
  }

  function update(elapsedSec, manualOverride = null) {
    const wave = 0.5 + 0.5 * Math.sin(elapsedSec * 0.55) * Math.cos(elapsedSec * 0.23);
    const meltdownIndex = manualOverride !== null ? THREE.MathUtils.clamp(manualOverride, 0, 1) : wave;

    meltdownPass.uniforms.uTime.value = elapsedSec;
    meltdownPass.uniforms.uTier.value = 1.0 + meltdownIndex * 2.0;
    meltdownPass.uniforms.uShear.value = Math.pow(meltdownIndex, 1.35);
    meltdownPass.uniforms.uAberration.value = meltdownIndex;

    // Deform cortical mesh vertices
    const p = baseGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const bx = restPositions[i * 3];
      const by = restPositions[i * 3 + 1];
      const bz = restPositions[i * 3 + 2];

      const fold = Math.sin(bx * 10.0 + elapsedSec * 4.2) * Math.cos(bz * 10.0 - elapsedSec * 3.1);
      const twist = by * meltdownIndex * 2.1 * Math.sin(elapsedSec * 1.6);
      const cs = Math.cos(twist);
      const sn = Math.sin(twist);

      const rx = bx * cs - bz * sn;
      const rz = bx * sn + bz * cs;
      const disp = fold * 0.08 * meltdownIndex;

      p.setXYZ(i, rx + disp, by + disp * 0.7, rz + disp);
    }
    p.needsUpdate = true;

    cortexMesh.rotation.y += 0.004 + meltdownIndex * 0.016;
    cortexMat.color.setHSL(0.45 - meltdownIndex * 0.42, 0.88, 0.58);
    renderTelemetry(elapsedSec, meltdownIndex);
    audio.modulate(meltdownIndex, elapsedSec);
    composer.render();
  }

  function resize(width, height) {
    composer.setSize(width, height);
    meltdownPass.setSize(width, height);
  }

  function dispose() {
    audio.dispose();
    baseGeo.dispose();
    cortexMat.dispose();
    screenTexture.dispose();
    composer.dispose();
  }

  return {
    attribution: ATTRIBUTION,
    cortexMesh,
    screenMesh,
    armAudio: () => audio.arm(),
    update,
    resize,
    dispose,
  };
}
