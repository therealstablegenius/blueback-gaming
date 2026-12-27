import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { bargePosition, advanceClock, bargeDimensions } from './model.mjs';

const pause = document.querySelector('#pause');
const reset = document.querySelector('#reset');
const status = document.querySelector('#status');

try {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef2f5);
  scene.fog = new THREE.Fog(0xeef2f5, 60, 140);
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 300);
  camera.position.set(28, 24, 28);
  camera.zoom = Math.min(1, camera.aspect / 1.25);
  camera.updateProjectionMatrix();
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-label', 'Illustrative highway, river, bridge, dam and cargo barges');
  document.body.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI / 2.1;
  controls.minDistance = 8;
  controls.maxDistance = 100;
  controls.saveState();
  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  const sun = new THREE.DirectionalLight(0xfffaf0, 1.1);
  sun.position.set(25, 40, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 100;
  Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun);

  const material = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const box = (name, dims, pos, mat, parent = scene, castShadow = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...dims), mat);
    mesh.name = name;
    mesh.position.set(...pos);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Adapted from Howard's submitted procedural scene.
  const soil = material(0x8b6f52, 0.9);
  const grass = material(0x6b9a53, 0.85);
  const road = material(0x475569);
  const concrete = material(0xcbd5e1, 0.7);
  const steel = material(0x64748b, 0.4, { metalness: 0.6 });
  box('Terrain slab', [30, 3, 30], [0, -1.5, 0], soil, scene, false);
  for (const z of [-9.5, 9.5]) box('Grass bank', [30, 0.5, 11], [0, 0.25, z], grass, scene, false);
  box('River channel', [30, 0.4, 8], [0, 0.05, 0], material(0x3a82a8, 0.2, { metalness: 0.1, transparent: true, opacity: 0.88 }), scene, false);
  box('Illustrative interstate', [30, 0.15, 3.2], [0, 0.575, -8.5], road, scene, false);
  box('Elevated highway deck', [3.2, 0.35, 30], [-4, 2.2, 0], road);
  for (const z of [-5.5, 5.5, -11, 11]) box('Bridge pier', [2.6, 2.4, 0.8], [-4, 1, z], concrete);
  for (const side of [-1.5, 1.5]) {
    box('Bridge upper rail', [0.18, 0.18, 10], [-4 + side, 4.2, 0], steel);
    for (let z = -4; z <= 4; z += 2) box('Bridge post', [0.15, 2, 0.15], [-4 + side, 3.2, z], steel);
  }
  // Illustrative lane markings; not connected to a driveable road graph.
  const paint = material(0xf2dc79, 0.9);
  for (let x = -13; x <= 13; x += 2) box('Highway lane stripe', [0.88, 0.012, 0.06], [x, 0.658, -8.5], paint, scene, false);
  for (let z = -13; z <= 13; z += 2) box('Bridge lane stripe', [0.06, 0.012, 0.88], [-4, 2.382, z], paint, scene, false);
  box('Partial dam wall (visual only)', [1.2, 1.6, 5.5], [8, 0.7, 1.25], concrete);

  const hullMat = material(0x334155);
  const cabinMat = material(0xf8fafc);
  function createBarge(color) {
    const group = new THREE.Group();
    group.name = 'Illustrative animated cargo barge';
    box('Hull', [bargeDimensions.length, 0.45, bargeDimensions.width], [0, 0.25, 0], hullMat, group);
    box('Cargo', [2.2, 0.35, 0.9], [-0.2, 0.6, 0], material(color), group);
    box('Cabin', [0.6, 0.6, 0.8], [1.1, 0.75, 0], cabinMat, group);
    scene.add(group);
    return group;
  }
  const barges = [createBarge(0xac7046), createBarge(0xd9a348)];
  let elapsed = 0, paused = matchMedia('(prefers-reduced-motion: reduce)').matches, lost = false, previousTime = null;
  function refresh() {
    pause.textContent = paused ? 'Play barges' : 'Pause barges';
    pause.setAttribute('aria-pressed', String(paused));
    pause.disabled = lost;
    reset.disabled = lost;
    status.textContent = lost ? 'Graphics temporarily unavailable.' : paused ? 'Ready · barges paused' : 'Ready · scripted barge movement';
  }
  pause.addEventListener('click', () => { paused = !paused; refresh(); });
  reset.addEventListener('click', () => {
    controls.reset();
    camera.zoom = Math.min(1, camera.aspect / 1.25);
    camera.updateProjectionMatrix();
  });
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault(); lost = true; previousTime = null; controls.enabled = false; refresh();
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    lost = false; previousTime = null; controls.enabled = true; refresh();
  });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.zoom = Math.min(1, camera.aspect / 1.25);
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
  refresh();
  function frame(now) {
    requestAnimationFrame(frame);
    if (lost) return;
    const delta = previousTime === null ? 0 : (now - previousTime) / 1000;
    previousTime = now;
    elapsed = advanceClock(elapsed, delta, paused);
    barges.forEach((barge, i) => {
      const { x, z } = bargePosition(elapsed, i);
      barge.position.set(x, 0.25, z);
    });
    controls.update();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  status.textContent = '3D unavailable on this device. No map data was loaded.';
}
