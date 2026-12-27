// PROTOCOL 04 — CORTEX LAYER (author-supplied module fragment, received 2026-12-27)
// Saved verbatim as received. NOTE: the paste arrived TRUNCATED — it ends mid-statement
// at "oscL.connect(merger;" in section 5 (Web Audio binaural cortex pulse). The remainder
// of the audio graph and the animation loop did not arrive. Do not invent the missing tail;
// splice it here if the author re-pastes it.

<script type="module">
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
  import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
  import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

  // --- 1. SCENE & RENDERER ---
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d10);
  scene.fog = new THREE.FogExp2(0x090d10, 0.03);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(-4.8, 3.0, 5.8);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 2.0, -1.2);
  controls.update();

  // --- 2. CEREBRAL CORTEX BENDING POST-PROCESSING SHADER ---
  const CortexBendShader = {
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0.0 },
      uIntensity: { value: 0.0 } // 0.0 = baseline, 1.0 = peak cortical warp
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;

      void main() {
        vec2 centered = vUv - 0.5;
        float dist = length(centered);

        // Barrel/vortex cortical warp
        float angle = uIntensity * 0.35 * sin(dist * 10.0 - uTime * 4.0) * smoothstep(0.0, 0.8, dist);
        float s = sin(angle);
        float c = cos(angle);
        vec2 warpedUv = vec2(
          centered.x * c - centered.y * s,
          centered.x * s + centered.y * c
        ) * (1.0 - uIntensity * 0.12 * sin(uTime * 6.0)) + 0.5;

        // Horizontal synaptic scanline tear
        float tear = sin(vUv.y * 80.0 + uTime * 25.0) * 0.004 * uIntensity;
        warpedUv.x += tear;

        // Chromatic RGB split
        float shift = 0.008 * uIntensity * dist;
        float r = texture2D(tDiffuse, warpedUv + vec2(shift, 0.0)).r;
        float g = texture2D(tDiffuse, warpedUv).g;
        float b = texture2D(tDiffuse, warpedUv - vec2(shift, 0.0)).b;

        gl_FragColor = vec4(r, g, b, 1.0);
      }
    `
  };

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const cortexPass = new ShaderPass(CortexBendShader);
  composer.addPass(cortexPass);

  // --- 3. 3D DEFORMABLE CEREBRAL CORTEX WIREFRAME ASSET ---
  const cortexGeo = new THREE.IcosahedronGeometry(0.55, 4);
  // Shape into dual cerebral hemispheres
  const posAttr = cortexGeo.attributes.position;
  const basePositions = new Float32Array(posAttr.array.length);
  for (let i = 0; i < posAttr.count; i++) {
    let x = posAttr.getX(i);
    let y = posAttr.getY(i);
    let z = posAttr.getZ(i);
    // Longitudinal fissure groove down center
    const fissure = Math.exp(-Math.pow(x * 8.0, 2.0)) * 0.18;
    y -= fissure;
    z *= 1.35; // Elongate front-to-back
    x *= 1.1;
    posAttr.setXYZ(i, x, y, z);
  }
  basePositions.set(posAttr.array);

  const cortexMat = new THREE.MeshBasicMaterial({
    color: 0x7ef9c6,
    wireframe: true,
    transparent: true,
    opacity: 0.65
  });
  const cortexMesh = new THREE.Mesh(cortexGeo, cortexMat);
  cortexMesh.position.set(0, 3.1, 1.2);
  scene.add(cortexMesh);

  // --- 4. ENVIRONMENT & SCREEN ---
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.MeshStandardMaterial({ color: 0x22272a, roughness: 0.9 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024;
  screenCanvas.height = 512;
  const ctx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 5.5),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screenMesh.position.set(0, 3.6, -7.6);
  scene.add(screenMesh);

  scene.add(new THREE.AmbientLight(0x3a4d59, 1.5));

  // --- 5. WEB AUDIO BINAURAL CORTEX PULSE (CLICK TO ACTIVATE) ---
  let audioCtx, oscL, oscR, gainNode;
  window.addEventListener('click', () => {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const merger = audioCtx.createChannelMerger(2);
    gainNode = audioCtx.createGain();
    gainNode.gain.value = 0.08;

    oscL = audioCtx.createOscillator();
    oscR = audioCtx.createOscillator();
    oscL.frequency.value = 110; // Base carrier (Hz)
    oscR.frequency.value = 114; // 4Hz Theta-wave offset

    oscL.connect(merger;
