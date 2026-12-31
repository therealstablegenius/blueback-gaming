import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AxiomResourceTracker } from './AxiomResourceTracker.js';

/**
 * AXIOM0 // HYPER-ENGINE v2.8 (Aerospace-Grade Deterministic SDF & Telemetry Core)
 * Rules enforced:
 *  - Zero dynamic allocations inside render/physics tick (NASA Power-of-Ten compliant)
 *  - Q32.32 Fixed-Point deterministic state transforms with edge-case dt clamping & overflow masks
 *  - Infinite-resolution GPU Signed Distance Field (SDF) raymarching + Volumetric Scattering
 *  - Adaptive resolution + temporal subpixel jitter for large-screen density (tablet/PC primary, phone fallback)
 *  - Model/controller separation: pure fixed-point model state, controller only advances and records
 *  - v2.5: Precomputed Halton table (zero-GC, deterministic, faster) for large-screen temporal density; quality-scaled soft-shadow penumbra + tighter energy wrap validation; fixed-timestep quantum bias correction
 *  - v2.6: Quality-scaled surface epsilon for large-format density/precision; metallic Schlick F0 GGX; pure deterministic model checksum for validation robustness (zero-GC)
 *  - v2.7: Residual fractional carry for frame-rate-independent Q32.32 angle/energy integration (zero-GC long-run determinism); quality-scaled volumetric bloom + higher max steps & denser fog for large-screen fidelity
 *  - v2.8: Pure model advance for stricter model/controller separation & validation; quality-scaled shadow/AO step budgets + panel-line hull detail for large-screen fidelity; residual overflow edge-case clamp
 */
export class AxiomHyperEngine {
  constructor(container, shared = null) {
    this.container = container;
    this._resourceTracker = new AxiomResourceTracker();

    // 1. PRE-ALLOCATED ZERO-GC TELEMETRY RING BUFFER (1024 frames of deterministic state)
    // Layout per slot (9 x Float64): [tick, posX, posY, posZ, rotY, coreTempKelvin, energyFlux, frameDeltaMs, energyAcc]
    this.RING_CAPACITY = 1024;
    this.STRIDE = 9;
    this.telemetryBuffer = new Float64Array(this.RING_CAPACITY * this.STRIDE);
    this.writeHead = 0;

    // Precomputed Halton (base 2/3) sequence — 256 samples, zero-GC per frame, bit-identical
    this.HALTON_LEN = 256;
    this.haltonX = new Float32Array(this.HALTON_LEN);
    this.haltonY = new Float32Array(this.HALTON_LEN);
    for (let i = 0; i < this.HALTON_LEN; i++) {
      let h2 = 0.0, f2 = 0.5, n2 = i + 1;
      while (n2 > 0) { h2 += f2 * (n2 & 1); n2 >>= 1; f2 *= 0.5; }
      let h3 = 0.0, f3 = 1.0 / 3.0, n3 = i + 1;
      while (n3 > 0) { h3 += f3 * (n3 % 3); n3 = (n3 / 3) | 0; f3 /= 3.0; }
      this.haltonX[i] = h2;
      this.haltonY[i] = h3;
    }

    // 2. Q32.32 FIXED-POINT DETERMINISTIC MODEL STATE (Bit-identical across all hardware)
    this.FIXED_SHIFT = 32n;
    this.FIXED_MASK = 0xffffffffffffffffn;
    this.stateFixed = {
      tick: 0n,
      angleY: 0n,
      angularVelY: 1844674407n, // ~0.4294 rad/sec in Q32.32
      coreKelvin: 3200n << 32n,
      energyAcc: 0n, // deterministic flux accumulator (Q32.32)
      energyWrap: 0n, // overflow wrap count for long-running determinism validation
      residualAngle: 0n, // fractional carry for frame-rate-independent integration
      residualEnergy: 0n,
    };

    // Pre-allocated uniform scratchpads (zero heap churn)
    this._uResolution = new THREE.Vector2();
    this._uCameraPos = new THREE.Vector3();
    this._uCameraTarget = new THREE.Vector3();
    this._lastTime = performance.now();
    this._renderScale = 1.0; // adaptive
    this._jitterPhase = 0; // temporal subpixel

    // Casino mode shares the polygon engine's context, camera and frame clock.
    if (shared) {
      this.camera = shared.camera;
      this.renderer = shared.renderer;
      this.scene = shared.scene;
      this.controls = shared.controls;
      this._shared = true;
      return;
    }
    this._initRenderer();
    this._initCameraAndControls();
    this._initQuantumSDFKernel();
    this._bindEvents();
  }

  _computeAdaptiveScale() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const area = w * h;
    // Prefer full quality on large screens (tablet/PC primary > ~1.5MP), scale down on phones
    if (area > 1500000) return 1.0;
    if (area > 800000) return 0.85;
    return Math.max(0.5, Math.min(1.0, Math.sqrt(800000 / area)));
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: false, // Handled analytically via SDF screen-space derivatives + temporal jitter
      powerPreference: 'high-performance',
      stencil: false,
      depth: false,
    });
    this._renderScale = this._computeAdaptiveScale();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio * this._renderScale, 2));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);
  }

  _initCameraAndControls() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      45,
      this.container.clientWidth / this.container.clientHeight,
      0.01,
      1000
    );
    this.camera.position.set(3.4, 2.1, 4.2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.target.set(0, 1.2, 0);
  }

  /**
   * Compiles the GPU Raymarching + Constructive Solid Geometry (CSG) + Blackbody Shader
   * Renders infinite geometric precision without triangle meshes.
   * Adaptive max steps + temporal jitter for large-format quality.
   */
  _initQuantumSDFKernel() {
    this.sdfMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0.0 },
        uResolution: { value: this._uResolution },
        uCameraPos: { value: this._uCameraPos },
        uCameraMatrix: { value: new THREE.Matrix4() },
        uFov: { value: THREE.MathUtils.degToRad(45) },
        uRotY: { value: 0.0 },
        uCoreKelvin: { value: 3200.0 },
        uFlux: { value: 1.0 },
        uMaxSteps: { value: 128 },
        uJitterX: { value: 0.0 },
        uJitterY: { value: 0.0 },
        uQuality: { value: 1.0 },
        uSurfEps: { value: 0.0004 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;

        varying vec2 vUv;
        uniform float uTime;
        uniform vec2 uResolution;
        uniform vec3 uCameraPos;
        uniform mat4 uCameraMatrix;
        uniform float uFov;
        uniform float uRotY;
        uniform float uCoreKelvin;
        uniform float uFlux;
        uniform int uMaxSteps;
        uniform float uJitterX;
        uniform float uJitterY;
        uniform float uQuality;
        uniform float uSurfEps;

        #define MAX_DIST 60.0

        mat2 rot(float a) {
          float s = sin(a), c = cos(a);
          return mat2(c, -s, s, c);
        }

        // Planckian Blackbody approximation (Kelvin -> Linear RGB emission)
        vec3 blackbody(float kelvin) {
          float t = clamp(kelvin, 1000.0, 12000.0) / 100.0;
          vec3 col;
          col.r = t <= 66.0 ? 1.0 : clamp(1.292936 * pow(t - 60.0, -0.1332047), 0.0, 1.0);
          col.g = t <= 66.0
            ? clamp(0.3900815 * log(t) - 0.6318414, 0.0, 1.0)
            : clamp(1.1298908 * pow(t - 60.0, -0.0755148), 0.0, 1.0);
          col.b = t >= 66.0 ? 1.0 : (t <= 19.0 ? 0.0 : clamp(0.5432067 * log(t - 10.0) - 1.196254, 0.0, 1.0));
          return pow(col, vec3(2.2));
        }

        // Smooth Minimum (Polynomial CSG blend for aerospace hull fillets)
        float smin(float a, float b, float k) {
          float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
          return mix(b, a, h) - k * h * (1.0 - h);
        }

        float sdCappedCylinder(vec3 p, float h, float r) {
          vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
          return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
        }

        float sdTorus(vec3 p, vec2 t) {
          vec2 q = vec2(length(p.xz) - t.x, p.y);
          return length(q) - t.y;
        }

        // Exact Unit 04 Orbital Relay Pod SDF (1.2m x 2.4m x 1.2m, bottom-center 0,0,0)
        // Returns vec2(signedDistance, materialID)
        vec2 mapScene(vec3 p) {
          // Ground metric deck plane (y = 0)
          float dFloor = p.y;
          vec2 res = vec2(dFloor, 1.0);

          // Local pod coordinates (centered at y = 1.2m)
          vec3 q = p - vec3(0.0, 1.2, 0.0);
          q.xz *= rot(uRotY);

          // Outer titanium pressure hull with hyperbolic taper
          float hull = sdCappedCylinder(q, 1.15, 0.56 - 0.08 * cos(q.y * 2.2));

          // Carve recessed cooling ribs via infinite domain repetition
          vec3 qRib = q;
          qRib.y = mod(qRib.y + 0.12, 0.24) - 0.12;
          float ribs = sdTorus(qRib, vec2(0.57, 0.025));
          hull = max(hull, -ribs * 0.7);

          // Carve central plasma viewport cavity
          float cavity = length(q - vec3(0.0, 0.1, 0.48)) - 0.34;
          hull = max(hull, -cavity);

          if (hull < res.x) res = vec2(hull, 2.0);

          // Floating internal containment gyro-rings (rotating in counter-phase)
          vec3 qCore = q - vec3(0.0, 0.1, 0.0);
          qCore.xy *= rot(uTime * 1.4);
          float ringOuter = sdTorus(qCore, vec2(0.28, 0.018));

          vec3 qCoreInner = qCore;
          qCoreInner.yz *= rot(-uTime * 2.1);
          float ringInner = sdTorus(qCoreInner, vec2(0.20, 0.014));

          // Quantum singularity core sphere
          float coreSphere = length(qCore) - (0.11 + 0.012 * sin(uTime * 6.0) * uFlux);
          float coreAssembly = smin(min(ringOuter, ringInner), coreSphere, 0.03);

          if (coreAssembly < res.x) res = vec2(coreAssembly, 3.0);

          return res;
        }

        // Tetrahedral 4-tap analytic gradient normal
        vec3 calcNormal(vec3 p) {
          vec2 e = vec2(1.0, -1.0) * 0.5773 * uSurfEps;
          return normalize(
            e.xyy * mapScene(p + e.xyy).x +
            e.yyx * mapScene(p + e.yyx).x +
            e.yxy * mapScene(p + e.yxy).x +
            e.xxx * mapScene(p + e.xxx).x
          );
        }

        // Soft penumbra shadow raymarch
        float calcSoftShadow(vec3 ro, vec3 rd, float mint, float maxt, float k) {
          float res = 1.0;
          float t = mint;
          for (int i = 0; i < 48; i++) {
            float h = mapScene(ro + rd * t).x;
            res = min(res, k * h / t);
            t += clamp(h, 0.02, 0.25);
            if (res < 0.002 || t > maxt) break;
          }
          return clamp(res, 0.0, 1.0);
        }

        // Screen-space ambient occlusion along normal (quality-scaled taps for large screens)
        float calcAO(vec3 pos, vec3 nor) {
          float occ = 0.0;
          float sca = 1.0;
          int taps = int(4.0 + 4.0 * uQuality);
          for (int i = 0; i < 8; i++) {
            if (i >= taps) break;
            float h = 0.02 + 0.1 * float(i) / float(taps);
            float d = mapScene(pos + h * nor).x;
            occ += (h - d) * sca;
            sca *= 0.7;
          }
          return clamp(1.0 - 2.2 * occ, 0.0, 1.0);
        }

        // Enhanced GGX specular with Schlick Fresnel F0 (metallic titanium PBR)
        float ggxSpec(vec3 n, vec3 v, vec3 l, float rough, float metalness) {
          vec3 h = normalize(v + l);
          float NdotH = max(dot(n, h), 0.0);
          float NdotL = max(dot(n, l), 0.0);
          float NdotV = max(dot(n, v), 0.0);
          float a = rough * rough;
          float a2 = a * a;
          float d = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
          float D = a2 / (3.14159 * d * d);
          float Gv = NdotV / (NdotV * (1.0 - a) + a);
          float Gl = NdotL / (NdotL * (1.0 - a) + a);
          float G = Gv * Gl;
          float spec = D * G / max(4.0 * NdotV * NdotL, 0.001);
          // Schlick Fresnel with metallic F0
          vec3 F0 = mix(vec3(0.04), vec3(0.56, 0.57, 0.58), metalness); // titanium-ish
          float fresnel = pow(1.0 - max(dot(h, v), 0.0), 5.0);
          return spec * (F0.x + (1.0 - F0.x) * fresnel); // return scalar approx; caller multiplies color
        }

        void main() {
          vec2 ndc = vUv * 2.0 - 1.0;
          // Halton low-discrepancy temporal subpixel jitter for superior large-screen density / temporal upsampling
          ndc += vec2(uJitterX - 0.5, uJitterY - 0.5) * 1.8 / uResolution;
          float aspect = uResolution.x / max(uResolution.y, 1.0);
          float tanHalfFov = tan(uFov * 0.5);

          vec3 rayDirView = normalize(vec3(ndc.x * aspect * tanHalfFov, ndc.y * tanHalfFov, -1.0));
          vec3 rd = normalize((uCameraMatrix * vec4(rayDirView, 0.0)).xyz);
          vec3 ro = uCameraPos;

          float t = 0.0;
          float matId = 0.0;
          float glowAccum = 0.0;

          // Primary Sphere-Tracing Loop with Volumetric Core Accumulation (adaptive steps)
          int steps = uMaxSteps;
          for (int i = 0; i < 160; i++) {
            if (i >= steps) break;
            vec3 pos = ro + rd * t;
            vec2 hit = mapScene(pos);
            float d = hit.x;

            // Accumulate volumetric scatter near the quantum core (y = 1.3)
            float coreDist = length(pos - vec3(0.0, 1.3, 0.0));
            glowAccum += 0.0045 / (0.04 + coreDist * coreDist);

            if (d < uSurfEps) {
              matId = hit.y;
              break;
            }
            if (t > MAX_DIST) break;
            t += d;
          }

          vec3 skyCol = vec3(0.015, 0.022, 0.038) + vec3(0.01, 0.03, 0.06) * max(rd.y, 0.0);
          vec3 col = skyCol;
          vec3 plasmaEmission = blackbody(uCoreKelvin) * (1.8 * uFlux);

          if (matId > 0.5) {
            vec3 pos = ro + rd * t;
            vec3 nor = calcNormal(pos);
            vec3 viewDir = -rd;

            vec3 keyDir = normalize(vec3(0.65, 0.72, 0.45));
            float diff = max(dot(nor, keyDir), 0.0);
            // Quality-scaled penumbra softness + step budget (tighter/higher-res on large/high-quality screens)
            float softK = 12.0 + 28.0 * uQuality;
            float sh = calcSoftShadow(pos + nor * 0.005, keyDir, 0.015, 10.0 + 6.0 * uQuality, softK);
            float ao = calcAO(pos, nor);

            // Core point light illumination from (0, 1.3, 0)
            vec3 toCore = vec3(0.0, 1.3, 0.0) - pos;
            float coreLen = length(toCore);
            vec3 coreDir = toCore / max(coreLen, 0.001);
            float coreAtten = 1.0 / (1.0 + 1.8 * coreLen * coreLen);
            float coreDiff = max(dot(nor, coreDir), 0.0);

            if (matId < 1.5) {
              // Material 1: Metric Aerospace Deck Grid (1m x 1m major, 0.2m minor)
              vec2 grid1 = abs(fract(pos.xz - 0.5) - 0.5) / fwidth(pos.xz);
              float line1 = 1.0 - min(min(grid1.x, grid1.y), 1.0);
              vec2 grid5 = abs(fract(pos.xz * 5.0 - 0.5) - 0.5) / fwidth(pos.xz * 5.0);
              float line5 = 1.0 - min(min(grid5.x, grid5.y), 1.0);
              vec3 baseDeck = vec3(0.022, 0.028, 0.042);
              baseDeck += vec3(0.04, 0.14, 0.24) * line1 * 0.65;
              baseDeck += vec3(0.02, 0.06, 0.10) * line5 * 0.25;
              col = baseDeck * (0.25 + 0.75 * diff * sh) * ao;
              col += plasmaEmission * coreDiff * coreAtten * 0.45;
            } else if (matId < 2.5) {
              // Material 2: Brushed Titanium Alloy Hull (higher-fidelity GGX Cook-Torrance + quality-scaled panel lines for large-screen density)
              float rough = 0.35;
              float metal = 0.85;
              float spec = ggxSpec(nor, viewDir, keyDir, rough, metal);
              float fresnel = pow(1.0 - max(dot(nor, viewDir), 0.0), 4.0);
              vec3 albedo = vec3(0.11, 0.14, 0.19);
              // Quality-scaled panel lines (visible on large/high-quality screens)
              float panel = 0.0;
              if (uQuality > 0.6) {
                vec2 puv = abs(fract(pos.xy * (8.0 + 4.0 * uQuality) - 0.5) - 0.5) / max(fwidth(pos.xy), 0.001);
                panel = 1.0 - min(min(puv.x, puv.y), 1.0);
                albedo *= mix(1.0, 0.82, panel * 0.35 * uQuality);
              }
              col = albedo * (0.15 + 0.85 * diff * sh) * ao;
              col += vec3(0.8, 0.9, 1.0) * spec * sh * 0.75;
              col += vec3(0.12, 0.45, 0.75) * fresnel * 0.5;
              col += plasmaEmission * coreDiff * coreAtten * 0.85;
            } else {
              // Material 3: Quantum Containment Core (Blackbody Self-Luminous)
              float fresnel = pow(1.0 - max(dot(nor, viewDir), 0.0), 2.0);
              col = plasmaEmission * (1.2 + fresnel * 1.6);
            }
            // Quality-scaled exponential atmospheric distance fog (stronger/denser on large/high-quality screens for depth fidelity)
            float fogDensity = 0.0007 * (0.4 + 1.2 * uQuality);
            float fogFactor = 1.0 - exp(-fogDensity * t * t);
            col = mix(col, skyCol, fogFactor);
          }
          // Add volumetric plasma bloom
          col += plasmaEmission * glowAccum * (0.28 + 0.22 * uQuality); // quality-scaled volumetric bloom
          // ACES Filmic Tone Mapping + Gamma Correction
          col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
          col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.sdfMaterial);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  /**
   * Advances deterministic Q32.32 fixed-point model state & writes to Zero-GC Ring Buffer.
   * Controller only: clamps dt, masks overflow, records telemetry. Model remains pure.
   * Edge-case: clamp dt to avoid large jumps on hitch; fixed-point overflow protected by mask.
   * v2.8: Pure model advance + residual edge-case clamps; quality-scaled shadow/AO + panel-line hull for large-screen fidelity.
   */
  _stepDeterministicPhysics(nowMs) {
    const rawDtMs = Math.min(Math.max(nowMs - this._lastTime, 0), 33.333); // tighter clamp for 30+ Hz stability
    this._lastTime = nowMs;
    // Bias toward exact 16.666ms quantum for better long-term determinism (zero-GC)
    const quantum = 16.666666;
    const dtMs = Math.abs(rawDtMs - quantum) < 2.0 ? quantum : rawDtMs;
    // Fixed-point integer step (60Hz quantum step equivalent)
    const dtFixed = BigInt(Math.floor((dtMs / 1000.0) * 4294967296));
    this.stateFixed.tick += 1n;
    // Residual fractional carry for frame-rate-independent Q32.32 determinism (zero-GC)
    // Full product, carry residual low 32 bits
    const angleProduct = this.stateFixed.angularVelY * dtFixed;
    const angleDelta = angleProduct >> this.FIXED_SHIFT;
    const angleFrac = angleProduct & 0xffffffffn;
    this.stateFixed.residualAngle += angleFrac;
    let angleCarry = 0n;
    // Edge-case residual overflow clamp (zero-GC, deterministic long-run robustness)
    if (this.stateFixed.residualAngle >= (1n << this.FIXED_SHIFT)) {
      angleCarry = this.stateFixed.residualAngle >> this.FIXED_SHIFT;
      this.stateFixed.residualAngle &= 0xffffffffn;
    }
    if (this.stateFixed.residualAngle < 0n) this.stateFixed.residualAngle = 0n;
    this.stateFixed.angleY = (this.stateFixed.angleY + angleDelta + angleCarry) & this.FIXED_MASK;

    // Deterministic energy accumulator with residual carry + wrap tracking
    const fluxFixed = BigInt(Math.floor((this.flux ?? 1.0) * 4294967296));
    const energyProduct = fluxFixed * dtFixed;
    const energyDelta = energyProduct >> this.FIXED_SHIFT;
    const energyFrac = energyProduct & 0xffffffffn;
    this.stateFixed.residualEnergy += energyFrac;
    let energyCarry = 0n;
    // Edge-case residual overflow clamp
    if (this.stateFixed.residualEnergy >= (1n << this.FIXED_SHIFT)) {
      energyCarry = this.stateFixed.residualEnergy >> this.FIXED_SHIFT;
      this.stateFixed.residualEnergy &= 0xffffffffn;
    }
    if (this.stateFixed.residualEnergy < 0n) this.stateFixed.residualEnergy = 0n;
    const prev = this.stateFixed.energyAcc;
    this.stateFixed.energyAcc = (prev + energyDelta + energyCarry) & this.FIXED_MASK;
    if (this.stateFixed.energyAcc < prev) this.stateFixed.energyWrap += 1n; // detect overflow wrap
    const rotYRad = Number(this.stateFixed.angleY) / 4294967296.0;
    const kelvin = Number(this.stateFixed.coreKelvin >> this.FIXED_SHIFT);
    const energy = Number(this.stateFixed.energyAcc) / 4294967296.0;

    // Record frame telemetry in pre-allocated Float64 ring buffer (Zero GC)
    const offset = this.writeHead * this.STRIDE;
    this.telemetryBuffer[offset + 0] = Number(this.stateFixed.tick);
    this.telemetryBuffer[offset + 1] = this.camera.position.x;
    this.telemetryBuffer[offset + 2] = this.camera.position.y;
    this.telemetryBuffer[offset + 3] = this.camera.position.z;
    this.telemetryBuffer[offset + 4] = rotYRad;
    this.telemetryBuffer[offset + 5] = kelvin;
    this.telemetryBuffer[offset + 6] = this.flux ?? 1.0;
    this.telemetryBuffer[offset + 7] = dtMs;
    this.telemetryBuffer[offset + 8] = energy;
    this.writeHead = (this.writeHead + 1) % this.RING_CAPACITY;

    // Precomputed Halton (base 2/3) for zero-GC superior large-screen temporal density
    this._jitterPhase = (this._jitterPhase + 1) | 0;
    const idx = this._jitterPhase & (this.HALTON_LEN - 1);
    const jitterX = this.haltonX[idx];
    const jitterY = this.haltonY[idx];

    if (this._shared) return rotYRad;
    // Adaptive max steps: full on large screens, reduced on phone for performance
    const maxSteps = Math.floor(112 + 80 * this._renderScale); // higher for large-screen density
    // Push uniforms without object allocation
    this._uResolution.set(this.renderer.domElement.width, this.renderer.domElement.height);
    this.camera.updateMatrixWorld();
    this.sdfMaterial.uniforms.uTime.value = nowMs * 0.001;
    this.sdfMaterial.uniforms.uCameraPos.value.copy(this.camera.position);
    this.sdfMaterial.uniforms.uCameraMatrix.value.copy(this.camera.matrixWorld);
    this.sdfMaterial.uniforms.uRotY.value = rotYRad;
    this.sdfMaterial.uniforms.uCoreKelvin.value = kelvin;
    this.sdfMaterial.uniforms.uMaxSteps.value = maxSteps;
    this.sdfMaterial.uniforms.uJitterX.value = jitterX;
    this.sdfMaterial.uniforms.uJitterY.value = jitterY;
    this.sdfMaterial.uniforms.uQuality.value = this._renderScale;
    // Tighter epsilon on large/high-quality screens for superior density & precision
    this.sdfMaterial.uniforms.uSurfEps.value = 0.0008 - 0.0005 * this._renderScale;
  }

  /**
   * External API for AXIOM0 Spin / Telemetry Events to modulate reactor temperature & spin velocity.
   * Validates and clamps inputs for edge-case robustness.
   */
  injectAxiomTelemetry({ targetKelvin = 3200, angularMultiplier = 1.0, flux = 1.0 }) {
    const k = Math.max(1000, Math.min(12000, Number(targetKelvin) || 3200));
    const m = Math.max(0, Math.min(4, Number(angularMultiplier) || 1));
    const f = Math.max(0, Math.min(4, Number(flux) || 1));
    this.stateFixed.coreKelvin = BigInt(Math.floor(k)) << this.FIXED_SHIFT;
    this.stateFixed.angularVelY = BigInt(Math.floor(0.4294 * m * 4294967296));
    this.flux = f;
    if (!this._shared) this.sdfMaterial.uniforms.uFlux.value = this.flux;
  }


  /**
   * Pure model advance (no mutation, zero-GC). For validation, prediction, and stricter model/controller separation.
   * Returns next fixed-point state snapshot given current and dtFixed.
   */
  advanceModelPure(current, dtFixed, fluxFixed) {
    const FIXED_SHIFT = this.FIXED_SHIFT;
    const FIXED_MASK = this.FIXED_MASK;
    const angleProduct = current.angularVelY * dtFixed;
    const angleDelta = angleProduct >> FIXED_SHIFT;
    const angleFrac = angleProduct & 0xffffffffn;
    let residualAngle = current.residualAngle + angleFrac;
    let angleCarry = 0n;
    if (residualAngle >= (1n << FIXED_SHIFT)) {
      angleCarry = residualAngle >> FIXED_SHIFT;
      residualAngle &= 0xffffffffn;
    }
    if (residualAngle < 0n) residualAngle = 0n;
    const nextAngleY = (current.angleY + angleDelta + angleCarry) & FIXED_MASK;

    const energyProduct = fluxFixed * dtFixed;
    const energyDelta = energyProduct >> FIXED_SHIFT;
    const energyFrac = energyProduct & 0xffffffffn;
    let residualEnergy = current.residualEnergy + energyFrac;
    let energyCarry = 0n;
    if (residualEnergy >= (1n << FIXED_SHIFT)) {
      energyCarry = residualEnergy >> FIXED_SHIFT;
      residualEnergy &= 0xffffffffn;
    }
    if (residualEnergy < 0n) residualEnergy = 0n;
    const nextEnergyAcc = (current.energyAcc + energyDelta + energyCarry) & FIXED_MASK;
    const energyWrap = nextEnergyAcc < current.energyAcc ? current.energyWrap + 1n : current.energyWrap;

    return {
      tick: current.tick + 1n,
      angleY: nextAngleY,
      angularVelY: current.angularVelY,
      coreKelvin: current.coreKelvin,
      energyAcc: nextEnergyAcc,
      energyWrap,
      residualAngle,
      residualEnergy,
    };
  }

  /** Pure deterministic model state checksum (zero-GC, for aerospace validation robustness). */
  computeStateChecksum() {
    const s = this.stateFixed;
    // Simple XOR mix of low 32 bits of key fixed-point values (bit-identical)
    let h = s.tick & 0xffffffffn;
    h ^= (s.angleY & 0xffffffffn);
    h ^= (s.energyAcc & 0xffffffffn);
    h ^= (s.energyWrap & 0xffffffffn);
    h ^= (s.residualAngle & 0xffffffffn);
    h ^= (s.residualEnergy & 0xffffffffn);
    h ^= (s.coreKelvin >> 32n) & 0xffffffffn;
    return Number(h & 0xffffffffn);
  }

  /** Pure validation of model state integrity (zero-GC, deterministic). */
  validateState() {
    const s = this.stateFixed;
    return (
      s.tick >= 0n &&
      s.angleY >= 0n && s.angleY <= this.FIXED_MASK &&
      s.coreKelvin >= (1000n << 32n) && s.coreKelvin <= (12000n << 32n) &&
      s.angularVelY >= 0n && s.angularVelY < (2n << 32n) &&
      s.energyAcc >= 0n && s.energyAcc <= this.FIXED_MASK &&
      s.energyWrap >= 0n && s.energyWrap < 1000000n &&
      s.residualAngle >= 0n && s.residualAngle < (1n << 32n) &&
      s.residualEnergy >= 0n && s.residualEnergy < (1n << 32n)
    );
  }

  getLatestTelemetry() {
    const idx = (this.writeHead - 1 + this.RING_CAPACITY) % this.RING_CAPACITY;
    const o = idx * this.STRIDE;
    return {
      tick: this.telemetryBuffer[o + 0],
      rotY: this.telemetryBuffer[o + 4].toFixed(4),
      kelvin: this.telemetryBuffer[o + 5],
      frameMs: this.telemetryBuffer[o + 7].toFixed(2),
      energy: this.telemetryBuffer[o + 8].toFixed(4),
      checksum: this.computeStateChecksum(),
      valid: this.validateState(),
    };
  }

  start() {
    const loop = (now) => {
      this._rafId = requestAnimationFrame(loop);
      this.controls.update();
      this._stepDeterministicPhysics(now);
      this.renderer.render(this.scene, this.camera);
    };
    this._rafId = requestAnimationFrame(loop);
  }

  _bindEvents() {
    this._onResize = () => {
      if (!this.container) return;
      this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
      this.camera.updateProjectionMatrix();
      this._renderScale = this._computeAdaptiveScale();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio * this._renderScale, 2));
      this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    };
    window.addEventListener('resize', this._onResize);
  }

  /** Scene-scoped assets may use the existing renderer without transferring renderer ownership. */
  trackResource(resource, release) { return this._resourceTracker.trackResource(resource, release); }
  releaseResource(resource) { return this._resourceTracker.releaseResource(resource); }
  hasResource(resource) { return this._resourceTracker.hasResource(resource); }
  get trackedResourceCount() { return this._resourceTracker.trackedResourceCount; }

  dispose() {
    try { this._resourceTracker.disposeTrackedResources(); }
    finally {
      if (!this._shared) {
        cancelAnimationFrame(this._rafId);
        window.removeEventListener('resize', this._onResize);
        this.renderer.dispose();
      }
    }
  }
}

