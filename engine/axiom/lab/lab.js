/**
 * Pipeline lab: a synthetic test strip (not a real location) that runs every AXIOM system in one scene.
 * Screenshot mode: ?shot=<name>&quality=<tier> gives a fixed camera, clock, size and WebGL2 backend.
 */
import * as THREE from 'three';
import { AssetLibrary, instance, createRenderer, applyResolution, TIERS, pickTier, assetTierFor, readDevice, QualityGovernor, WorldStreamer, FootPlanter, SpatialAudio } from '../src/index.js';

const params = new URLSearchParams(location.search), $ = (id) => document.getElementById(id), shot = params.get('shot');
const CELL = 60.96, COUNT = 40, LENGTH = CELL * COUNT, LANE = 5.5, PATH = 13.4, DRIVE = 29; // m, m/s (65 mph)
if (shot) document.body.classList.add('shot');

/** Rolling verge: flat at the road edge, up to 14 cm of relief where the figure walks. */
function height(x, z) {
  const k = THREE.MathUtils.smoothstep(x, 11.7, 13), far = Math.max(0, x - 18), flat = 1 - THREE.MathUtils.smoothstep(x, 16, 17.8);
  return -.36 + k * flat * (.075 * Math.sin(x * 2.3 + z * 1.9) + .05 * Math.sin(z * 3.7 - x * 1.3) + .015 * Math.sin(z * 9 + x * 7)) + far * .012;
}
function ground(x, z, n) { const e = .04; n?.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize(); return height(x, z); }

const sunDir = new THREE.Vector3(-.62, .50, .60).normalize();
/** Late-afternoon sky, used as both the background and the light source for reflections. */
function makeSky() {
  const w = 512, h = 256, data = new Uint16Array(w * h * 4), d = new THREE.Vector3(), c = new THREE.Color(), zenith = new THREE.Color(.13, .27, .52), mid = new THREE.Color(.42, .56, .72), rim = new THREE.Color(.93, .82, .68), earth = new THREE.Color(.16, .15, .11);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = (y + .5) / h, th = (v - .5) * Math.PI, ph = ((x + .5) / w - .5) * 2 * Math.PI;
    d.set(Math.cos(th) * Math.cos(ph), Math.sin(th), Math.cos(th) * Math.sin(ph));
    const up = Math.max(0, d.y); c.copy(rim).lerp(mid, THREE.MathUtils.smoothstep(up, 0, .22)).lerp(zenith, THREE.MathUtils.smoothstep(up, .12, .85));
    if (d.y < 0) c.lerp(earth, THREE.MathUtils.smoothstep(-d.y, 0, .08));
    const s = Math.max(0, d.dot(sunDir)), glow = Math.pow(s, 24) * .55 + Math.pow(s, 900) * 9;
    const i = (y * w + x) * 4; data[i] = THREE.DataUtils.toHalfFloat(c.r + glow); data[i + 1] = THREE.DataUtils.toHalfFloat(c.g + glow * .84); data[i + 2] = THREE.DataUtils.toHalfFloat(c.b + glow * .6); data[i + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

const canvas = $('view');
const made = await createRenderer({ canvas, backend: shot ? 'webgl2' : params.get('backend') || 'auto', onLost: (info) => {
  if (info.api === 'WebGPU') { params.set('backend', 'webgl2'); location.replace(location.pathname + '?' + params); return; } // a canvas cannot change API, so restart on WebGL2
  $('load').textContent = 'The graphics device was lost. Reload the page to continue.'; $('load').hidden = false;
} }), { renderer, backend } = made;
renderer.toneMappingExposure = 1.05; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .1, 900);
scene.background = scene.environment = makeSky(); scene.environmentIntensity = .75; scene.fog = new THREE.Fog(0xd9cdbb, 55, 260);
let sun;
/** A fresh light per tier: in three 0.170, switching castShadow off and on again on one light breaks its shadow node. */
function makeSun(size) {
  if (sun) { scene.remove(sun, sun.target); sun.dispose(); }
  sun = new THREE.DirectionalLight(0xffe0b8, 3.4); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 140 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  sun.castShadow = size > 0; if (size) sun.shadow.mapSize.set(size, size); scene.add(sun, sun.target);
}

let choice = params.get('quality') || 'auto', tierName = pickTier({ override: choice, backend, ...readDevice(renderer) });
let switches = 0, activeTier = null, library, streamer, figure, drive = false, paused = false, ikOn = true, clock = 0, walk = 0, car = 0, scale = 1, yaw = .62, pitch = .16, distance = 4.2, aim = .98, turnBy = 0;
const governor = new QualityGovernor({ tier: tierName, onScale: (s) => { scale = s; resize(); }, onTier: (t) => setTier(t) });

const special = { 1: ['i70-sign', 17.5, 0, -.1], 2: ['gem-theatre', 33, -30, -Math.PI / 2], 4: ['arthur-bryants', 32, -30, -Math.PI / 2] };
const at = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
function terrain(z0, x0, x1, nx, nz) {
  const g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, uv = g.attributes.uv, nor = g.attributes.normal, n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const x = x0 + (p.getX(i) + .5) * (x1 - x0), z = z0 - CELL * (p.getY(i) + .5), y = ground(x, z, n); p.setXYZ(i, x, y, z); nor.setXYZ(i, n.x, n.y, n.z); uv.setXY(i, x / 2, z / 2); }
  return g;
}
async function loadCell(cell, signal) {
  const extra = special[cell.index % 6], ids = ['i70-road', 'i70-guardrail', 'midwest-grass', ...(extra ? [extra[0]] : [])];
  const got = await Promise.allSettled(ids.map((id) => library.acquire(id))), assets = got.filter((g) => g.status === 'fulfilled').map((g) => g.value);
  const failed = got.find((g) => g.status === 'rejected');
  if (failed || signal.aborted) { assets.forEach((a) => a.release()); if (failed) throw failed.reason; return null; }
  const [road, rail, grass, prop] = assets, group = new THREE.Group(), z = -cell.index * CELL, own = [];
  group.add(instance(road.scene, Array.from({ length: 5 }, (_, i) => at(0, 0, z - i * 12.192))));
  group.add(instance(rail.scene, Array.from({ length: 16 }, (_, i) => at(11.26, -.268, z - (i + 1) * 3.81, -Math.PI / 2))));
  let material; grass.scene.traverse((o) => { if (o.isMesh) material = o.material; });
  for (const a of [[10.9, 18, 28, 240], [18, 90, 8, 12], [-70, -1.78, 8, 12]]) { const m = new THREE.Mesh(terrain(z, ...a), material); m.receiveShadow = true; own.push(m.geometry); group.add(m); }
  if (prop) { prop.scene.position.set(extra[1], height(extra[1], z + extra[2]), z + extra[2]); prop.scene.rotation.y = extra[3]; group.add(prop.scene); }
  scene.add(group);
  return { group, own, assets };
}
function unloadCell(h) { scene.remove(h.group); h.group.traverse((o) => o.isInstancedMesh && o.dispose()); h.own.forEach((g) => g.dispose()); h.assets.forEach((a) => a.release()); }

async function setTier(name) {
  tierName = name; const tier = TIERS[name], turn = ++switches;
  // The old scene keeps running until the new tier is ready, then both are swapped in one step.
  const next = new AssetLibrary({ renderer, base: './assets/', transcoder: './basis/', tier: assetTierFor(name, choice !== 'auto'), anisotropy: tier.anisotropy }); await next.init();
  if (turn !== switches) { next.dispose(); return; }
  const human = await next.acquire('calibration-human');
  if (turn !== switches) { human.release(); next.dispose(); return; }
  const old = { streamer, library, figure }; library = next; scale = 1; activeTier = name;
  old.streamer?.dispose(); if (old.figure) scene.remove(old.figure.root); old.library?.dispose();
  makeSun(tier.shadows);
  const root = new THREE.Group(); root.add(human.scene); root.rotation.y = Math.PI; scene.add(root);
  const bone = (n) => human.scene.getObjectByName(n), mixer = new THREE.AnimationMixer(human.scene), clip = human.animations.find((a) => a.name === 'walk'); mixer.clipAction(clip).play();
  let speed = 1; human.scene.traverse((o) => { if (o.userData.walkSpeed) speed = o.userData.walkSpeed; o.frustumCulled = !o.isSkinnedMesh; });
  figure = { root, mixer, clip, speed, feet: new FootPlanter({ figure: root, hips: bone('hips'), ground, legs: ['L', 'R'].map((s) => ({ upper: bone('upperLeg' + s), lower: bone('lowerLeg' + s), foot: bone('foot' + s) })) }) };
  streamer = new WorldStreamer({ cells: Array.from({ length: COUNT }, (_, i) => ({ id: 'strip-' + i, index: i, x: 8, z: -(i + .5) * CELL, size: CELL / 2 })), radius: tier.streamRadius, load: loadCell, unload: unloadCell });
  audio?.setHrtf(tier.hrtf); resize();
}
function resize() { camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 62 : 50; camera.updateProjectionMatrix(); applyResolution(renderer, TIERS[tierName], scale, innerWidth, innerHeight, shot ? 1 : devicePixelRatio); }
addEventListener('resize', resize);

const look = new THREE.Vector3();
function update(dt) {
  clock += dt; if (drive) car = (car + DRIVE * dt) % (LENGTH - 260); else walk = (walk + figure.speed * dt) % (LENGTH - 260);
  const z = -20 - walk, tier = TIERS[tierName];
  figure.root.position.set(PATH, height(PATH, z), z); figure.mixer.setTime((walk / figure.speed) % figure.clip.duration);
  // On the low tier the figure keeps its plain animation, so nothing is spent on IK.
  const useIk = ikOn && tier.ik; figure.root.position.y = smoothGround(z); figure.feet.update(shot ? 1 : dt, useIk ? 1 : 0);
  const eye = drive ? -4 - car : z;
  if (drive) { camera.position.set(LANE, 1.45, eye); camera.lookAt(look.set(LANE + 1.1 + turnBy, 1.3, eye - 30)); }
  else { look.set(PATH, height(PATH, z) + aim, z); const a = Math.PI - yaw, r = Math.cos(pitch) * distance; camera.position.set(look.x - Math.sin(a) * r, look.y + Math.sin(pitch) * distance, look.z - Math.cos(a) * r); const floor = height(camera.position.x, camera.position.z) + .15; if (camera.position.y < floor) camera.position.y = floor; camera.lookAt(look); }
  const focus = drive ? eye - 14 : z; sun.target.position.set(drive ? 8 : 12, 0, focus); sun.position.copy(sun.target.position).addScaledVector(sunDir, 60);
  streamer.update(drive ? LANE : PATH, eye, 0, drive ? -DRIVE : -figure.speed);
  camera.updateMatrixWorld(); audio?.listen(camera.matrixWorld.elements);
}
/** The body rides the average ground under it; the feet handle the detail. */
function smoothGround(z) { let s = 0; for (let i = -2; i <= 2; i++) s += height(PATH, z + i * .18); return s / 5; }

let audio, beacon;
function toggleSound() {
  if (!audio) {
    const c = new (window.AudioContext || window.webkitAudioContext)(), out = c.createGain(); out.connect(c.destination); audio = new SpatialAudio({ context: c, output: out, hrtf: TIERS[tierName].hrtf });
    // Test signal only: a soft hum placed at the highway sign so left/right and distance can be checked by ear.
    const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), pulse = c.createOscillator(), depth = c.createGain(); o.frequency.value = 220; o2.frequency.value = 331; g.gain.value = .09; pulse.frequency.value = 1.5; depth.gain.value = .06; pulse.connect(depth); depth.connect(g.gain); o.connect(g); o2.connect(g); [o, o2, pulse].forEach((n) => n.start());
    beacon = audio.place(g, { x: 17.5, y: 2, z: -CELL, refDistance: 5, maxDistance: 160 }); beacon.on = true;
  } else { beacon.on = !beacon.on; }
  beacon.on ? audio.context.resume() : audio.context.suspend(); return beacon.on;
}

const press = (id, get, act) => { const b = $(id); b.addEventListener('click', () => { act(); b.setAttribute('aria-pressed', String(get())); }); };
press('drive', () => drive, () => { drive = !drive; }); press('ik', () => ikOn, () => { ikOn = !ikOn; }); press('pause', () => paused, () => { paused = !paused; }); press('sound', () => beacon.on, toggleSound);
$('tier').value = TIERS[choice] ? choice : 'auto';
$('tier').addEventListener('change', (e) => { choice = e.target.value; const t = pickTier({ override: choice, backend, ...readDevice(renderer) }); governor.setTier(t); setTier(t); });
canvas.addEventListener('pointerdown', (e) => canvas.setPointerCapture(e.pointerId));
canvas.addEventListener('pointermove', (e) => { if (!canvas.hasPointerCapture(e.pointerId)) return; if (drive) turnBy = THREE.MathUtils.clamp(turnBy - e.movementX * .08, -25, 25); else { yaw -= e.movementX * .006; pitch = THREE.MathUtils.clamp(pitch + e.movementY * .005, -.12, 1.2); } });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); distance = THREE.MathUtils.clamp(distance * Math.exp(e.deltaY * .001), 1.4, 14); }, { passive: false });

const set = (id, v) => { $(id).textContent = v; };
let shown = false, frames = 0, since = performance.now(), last = since, began = since, fps = 0;
function hud(now) {
  frames++; if (now - since < 500) return; fps = frames * 1000 / (now - since); frames = 0; since = now;
  const s = library?.stats(), c = streamer?.counts();
  set('s-backend', backend === 'webgpu' ? 'WebGPU' : 'WebGL 2'); set('s-tier', tierName[0].toUpperCase() + tierName.slice(1) + (choice === 'auto' ? ' (auto)' : '')); set('s-fps', fps.toFixed(0) + ' fps'); set('s-res', `${renderer.domElement.width} × ${renderer.domElement.height}`);
  if (s) { set('s-cells', `${c.ready} of ${COUNT}`); set('s-tex', (s.textureGpuBytes / 1048576).toFixed(0) + ' MB'); } set('s-tri', renderer.info.render.triangles.toLocaleString('en-US'));
}
const SHOTS = { road: { drive: true, car: 8 }, figure: { yaw: .62, pitch: .10, distance: 3.6, walk: 14.35 }, feet: { yaw: 1.2, pitch: .2, distance: 1.5, aim: .3, walk: 6.2 }, sign: { drive: true, car: 34, turn: 9 }, street: { drive: true, car: 122, turn: 22 } };
async function frame(now) {
  const ms = now - last; last = now;
  if (streamer && library) { update(paused ? 0 : Math.min(ms / 1000, .1)); renderer.info.reset?.(); await renderer.renderAsync(scene, camera); if (choice === 'auto' && streamer.settled() && !paused) governor.sample(ms); hud(now); if (!shown && (streamer.settled() || now - began > 20000)) { shown = true; $('load').hidden = true; } }
  requestAnimationFrame(frame);
}
function state() { return { backend, reason: made.reason, tier: activeTier, scale, fps: Math.round(fps), drive, paused, ik: ikOn && TIERS[tierName].ik, walk, car, cells: streamer?.counts(), settled: !!streamer?.settled(), assets: library?.stats(), info: { ...renderer.info.render }, memory: { ...renderer.info.memory }, buffer: [renderer.domElement.width, renderer.domElement.height] }; }
window.render_game_to_text = () => JSON.stringify(state());
window.axiomFeet = () => ['L', 'R'].map((s) => { const p = figure.root.getObjectByName('foot' + s).getWorldPosition(new THREE.Vector3()); return { ankleAboveGround: p.y - height(p.x, p.z), toe: (() => { const t = figure.root.getObjectByName('toe' + s).getWorldPosition(new THREE.Vector3()); return t.y - height(t.x, t.z); })() }; });

try {
  await setTier(tierName);
  if (shot) {
    const s = SHOTS[shot]; if (!s) throw Error('Unknown shot: ' + shot);
    drive = !!s.drive; car = s.car ?? 0; walk = s.walk ?? 0; yaw = s.yaw ?? yaw; pitch = s.pitch ?? pitch; distance = s.distance ?? distance; aim = s.aim ?? aim; turnBy = s.turn ?? 0; ikOn = params.get('ik') !== '0';
    update(0); while (!streamer.settled()) { await new Promise((r) => setTimeout(r, 30)); }
    // Deliberate faults for checking that the screenshot gate really fails.
    const fault = params.get('fault'); if (fault === 'untextured') scene.traverse((o) => { if (o.material?.map) { o.material.map = null; o.material.needsUpdate = true; } }); if (fault === 'dark') renderer.toneMappingExposure = .8;
    for (let i = 0; i < 3; i++) { update(0); renderer.info.reset(); await renderer.renderAsync(scene, camera); }
    window.axiomReady = true;
  } else requestAnimationFrame(frame);
  if (shot) $('load').hidden = true;
} catch (e) { console.error(e); $('load').textContent = 'The lab could not start: ' + e.message; window.axiomError = e.message; }
