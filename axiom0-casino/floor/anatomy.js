// Blueback University: the human body in 3D.
// Models: BodyParts3D, © The Database Center for Life Science, CC BY 4.0,
// converted by tools/anatomy/build.mjs into one .glb per body system.
import * as THREE from './three.module.js';
import { GLTFLoader, MeshoptDecoder, OrbitControls, RoomEnvironment } from './anatomy-kit.js';

const $ = s => document.querySelector(s);
const BASE = './anatomy/';
const FLIGHT = ['ascending aorta', 'arch of aorta', 'descending thoracic aorta', 'abdominal aorta', 'right common iliac artery', 'right external iliac artery', 'right femoral artery', 'right popliteal artery'];

const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04070f);
scene.fog = new THREE.Fog(0x04070f, 8, 20);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.minDistance = 0.08;
controls.maxDistance = 6;

scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x1a0f0a, 0.55));
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(1.5, 2.5, 2.2); scene.add(key);
const rim = new THREE.DirectionalLight(0x7fb8ff, 1.2); rim.position.set(-2, 1.6, -2.4); scene.add(rim);
const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: 0x0a1428, roughness: 0.9, metalness: 0 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 96), new THREE.MeshBasicMaterial({ color: 0xf5b942, transparent: true, opacity: 0.5 }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.001; scene.add(ring);

const state = { manifest: null, systems: new Map(), parts: new Map(), selected: null, xray: false, flying: null, home: null };

function look(target, dist) {
  const dir = new THREE.Vector3(0.3, 0.08, 1).normalize();
  controls.target.copy(target);
  camera.position.copy(target).addScaledVector(dir, dist);
  controls.update();
}

function material(sys) {
  const color = new THREE.Color().setRGB(...sys.color, THREE.SRGBColorSpace);
  const wet = sys.id === 'organs' || sys.id === 'muscles' || sys.id === 'arteries' || sys.id === 'veins';
  return new THREE.MeshPhysicalMaterial({
    color, roughness: sys.id === 'skeleton' ? 0.62 : 0.42, metalness: 0,
    clearcoat: wet ? 0.6 : 0.15, clearcoatRoughness: 0.35,
    sheen: sys.id === 'muscles' ? 0.4 : 0, sheenColor: new THREE.Color(0xffb0a0),
    transparent: true, opacity: 1, depthWrite: true, side: THREE.FrontSide,
  });
}

function setOpacity(sys, value) {
  sys.opacity = value;
  sys.material.opacity = value;
  sys.material.depthWrite = value > 0.98;
  sys.group.visible = value > 0.01 && sys.on;
}

function buildPanel() {
  const list = $('#systems');
  list.innerHTML = '';
  for (const sys of state.systems.values()) {
    const li = document.createElement('li');
    const swatch = `rgb(${sys.color.map(c => Math.round(c * 255)).join(',')})`;
    li.innerHTML = `<label><input type="checkbox"${sys.on ? ' checked' : ''}> <span class="sw"></span> ${sys.name} <small>${sys.structures}</small></label><span></span><input type="range" min="0" max="1" step="0.05" value="1" aria-label="${sys.name} opacity">`;
    li.querySelector('.sw').style.background = swatch;
    li.querySelector('input[type=checkbox]').addEventListener('change', e => { sys.on = e.target.checked; setOpacity(sys, sys.opacity); });
    li.querySelector('input[type=range]').addEventListener('input', e => setOpacity(sys, Number(e.target.value)));
    sys.slider = li.querySelector('input[type=range]');
    list.append(li);
  }
  $('#names').innerHTML = state.manifest.parts.map(p => `<option value="${p.name.replace(/"/g, '&quot;')}">`).join('');
}

function describe(part) {
  const sys = state.systems.get(part.system);
  $('#info').innerHTML = `<strong>${part.name}</strong><small>${sys ? sys.name : part.system}${part.volumeCm3 ? ` \u00b7 about ${part.volumeCm3} cm\u00b3` : ''} \u00b7 ${part.concept || part.id}</small>`;
}

const highlight = new THREE.MeshPhysicalMaterial({ color: 0xffd36a, emissive: 0xff9a1f, emissiveIntensity: 0.6, roughness: 0.35, clearcoat: 0.8 });
function select(mesh) {
  if (state.selected) state.selected.material = state.selected.userData.base;
  state.selected = mesh || null;
  if (!mesh) return;
  mesh.material = highlight;
  const part = state.parts.get(mesh.name);
  if (part) describe(part);
  if (state.group && state.group.includes(mesh) && part) {
    const q = $('#q').value.trim();
    $('#info').innerHTML += `<small>Part of the ${q.replace(/</g, '&lt;')}: ${state.group.length} structures. Showing ${part.name}.</small>`;
  }
}

function fadeOthers(keepSystem) {
  for (const s of state.systems.values()) {
    if (s.id === keepSystem) { setOpacity(s, s.opacity); continue; }
    s.material.opacity = Math.min(s.opacity, 0.1);
    s.material.depthWrite = false;
  }
  state.faded = keepSystem;
}
function unfade() {
  if (!state.faded) return;
  state.faded = null;
  for (const s of state.systems.values()) setOpacity(s, s.opacity);
}

function focusOn(mesh) {
  const part = state.parts.get(mesh.name);
  if (part) fadeOthers(part.system);
  const box = new THREE.Box3();
  for (const m of state.group && state.group.includes(mesh) ? state.group : [mesh]) box.expandByObject(m);
  const size = box.getSize(new THREE.Vector3()).length();
  look(box.getCenter(new THREE.Vector3()), Math.max(0.15, size * 2.2));
}

function find(name) {
  const q = name.trim().toLowerCase();
  if (!q) return null;
  const parts = state.manifest.parts;
  const part = parts.find(p => p.name.toLowerCase() === q)
    || parts.find(p => p.name.toLowerCase().includes(q))
    || parts.find(p => (p.within || []).some(w => w.toLowerCase() === q))
    || parts.find(p => (p.within || []).some(w => w.toLowerCase().includes(q)));
  if (!part) return null;
  // A whole organ ("heart") is several structures: frame all of them.
  const group = parts.filter(p => p.name.toLowerCase() === q || (p.within || []).some(w => w.toLowerCase() === q));
  if (group.length > 1) {
    const meshes = group.map(p => scene.getObjectByName(p.id)).filter(Boolean);
    state.group = meshes;
    return meshes[0] || null;
  }
  state.group = null;
  return scene.getObjectByName(part.id);
}

const ray = new THREE.Raycaster();
let down = null;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || state.flying) return;
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const meshes = [...state.systems.values()].filter(s => s.group.visible && s.opacity > 0.3).map(s => s.group);
  const hit = ray.intersectObjects(meshes, true)[0];
  select(hit ? hit.object : null);
  if (!hit) unfade();
});

function flight() {
  const parts = state.manifest.parts.filter(p => p.system === 'arteries' && p.center);
  let points = FLIGHT.map(n => parts.find(p => p.name.toLowerCase() === n)).filter(Boolean).map(p => new THREE.Vector3(...p.center));
  if (points.length < 4) {
    // Fall back to the main trunk: artery centers near the midline, from the heart down.
    points = parts.filter(p => Math.abs(p.center[0]) < 0.05).sort((a, b) => b.center[1] - a.center[1]).filter((p, i, a) => i % Math.max(1, Math.floor(a.length / 8)) === 0).map(p => new THREE.Vector3(...p.center));
  }
  if (points.length < 2) { $('#info').textContent = 'The arteries needed for the flight are not in this model set.'; return; }
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  fadeOthers('arteries');
  state.flying = { curve, t: 0, speed: 0.06 };
  controls.enabled = false;
  $('#fly').classList.add('on');
  $('#info').innerHTML = '<strong>Riding the bloodstream</strong><small>From the heart down the aorta to the leg. Tap the button again to stop.</small>';
}
function land() {
  const wasFlying = !!state.flying;
  state.flying = null;
  controls.enabled = true;
  $('#fly').classList.remove('on');
  unfade();
  if (wasFlying && state.home) look(state.home.center, state.home.dist);
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (state.flying) {
    const f = state.flying;
    f.t += f.speed * dt;
    if (f.t >= 1) land();
    else {
      const p = f.curve.getPointAt(f.t), ahead = f.curve.getPointAt(Math.min(1, f.t + 0.06));
      // Ride just in front of and above the artery, looking down its path.
      camera.position.copy(p).add(new THREE.Vector3(0.05, 0.07, 0.16));
      camera.lookAt(ahead);
    }
  } else controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

async function start() {
  resize();
  requestAnimationFrame(frame);
  try {
    const r = await fetch(BASE + 'manifest.json');
    if (!r.ok) throw new Error('missing');
    state.manifest = await r.json();
  } catch {
    $('#loading').textContent = 'The body models are being built. Check back soon.';
    return;
  }
  for (const p of state.manifest.parts) state.parts.set(p.id, p);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let loaded = 0;
  await Promise.all(state.manifest.systems.map(async s => {
    const gltf = await loader.loadAsync(BASE + s.file);
    const mat = material(s);
    gltf.scene.traverse(o => { if (o.isMesh) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.material = mat; o.userData.base = mat; } });
    // Skin starts hidden so the systems underneath are visible.
    const sys = { ...s, group: gltf.scene, material: mat, on: s.id !== 'skin', opacity: 1 };
    if (!sys.on) gltf.scene.visible = false;
    state.systems.set(s.id, sys);
    scene.add(gltf.scene);
    $('#loading').textContent = `Loading the body\u2026 ${++loaded} of ${state.manifest.systems.length}`;
  }));
  // Keep the panel in the manifest's order.
  state.systems = new Map(state.manifest.systems.map(s => [s.id, state.systems.get(s.id)]));
  const box = new THREE.Box3();
  for (const s of state.systems.values()) box.expandByObject(s.group);
  const center = box.getCenter(new THREE.Vector3()), height = box.getSize(new THREE.Vector3()).y;
  floor.position.y = ring.position.y = box.min.y - 0.002;
  const fit = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  state.home = { center, dist: fit * 1.15 };
  floor.scale.setScalar(height * 0.32); ring.scale.setScalar(height * 0.32);
  look(center, state.home.dist);
  buildPanel();
  $('#loading').hidden = true;
}

$('#q').addEventListener('change', e => { const m = find(e.target.value); if (m) { select(m); focusOn(m); } else $('#info').textContent = 'No structure by that name.'; });
$('#xray').addEventListener('click', e => {
  state.xray = !state.xray;
  e.currentTarget.setAttribute('aria-pressed', String(state.xray));
  for (const s of state.systems.values()) {
    const v = state.xray && (s.id === 'muscles' || s.id === 'organs' || s.id === 'skin') ? 0.18 : 1;
    setOpacity(s, v); if (s.slider) s.slider.value = v;
  }
});
$('#fly').addEventListener('click', () => (state.flying ? land() : flight()));
$('#reset').addEventListener('click', () => { land(); unfade(); select(null); if (state.home) look(state.home.center, state.home.dist); });
$('#toggle').addEventListener('click', e => { const p = $('#panel'); p.classList.toggle('closed'); e.currentTarget.setAttribute('aria-expanded', String(!p.classList.contains('closed'))); });

globalThis.anatomy = { state, scene, camera, find, select, focusOn, flight, land };
start();
