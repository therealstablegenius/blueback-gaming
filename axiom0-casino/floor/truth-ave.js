/**
 * ============================================================================
 * KANSAS CITY: TRUTH AVE RELAY — Blueback 3D Engine
 * A first-person chase through real Kansas City streets inside Blueback Gaming.
 *
 *  - 9-task extraction sequence: Tasks 1–8 open Truth Ave, Task 9 keeps your soul
 *  - Howard, the Oracle of the Core: muscular, handsome, fast; phases through
 *    buildings, cuts off intersections, 11500K singularity field, soul-tether lock
 *  - Bound Sentinels on Independence Ave, 18th & Vine and Prospect; rival runners
 *    you can divert Howard onto with decoy telemetry beacons
 *  - GTA-style AfroKoin store (B): Blueback demo credits, nonredeemable
 *  - Opening, broadcast and three endings narrated (SpeechSynthesis + captions)
 *  - Player physics: AxiomHyperGeodesicCore (Q64.64, 240 Hz, wall-run, grapple)
 *  - City: KCMOStreetAtlasEngine (WGS84 projection, live OSM + weather, offline grid)
 * No real money, no wagering. Progress, AFK balance and soul status stay in localStorage.
 * ============================================================================
 */
import * as THREE from './three.module.js';
import { AxiomHyperGeodesicCore, blackbodyRGB, rayAABB, EYE } from './truth-ave-core.js';
import { KCMOStreetAtlasEngine, WINDOW_LIGHTS } from './truth-ave-atlas.js';
import { CityLook, createAsphaltTextures } from './truth-ave-realism.js';
import { CityTraffic } from './truth-ave-traffic.js';
import { CarRadio, DEFAULT_CAR_RADIO } from './truth-ave-radio.js';
import { StreetCombat } from './truth-ave-combat.js';
import { VehicleSystem } from './truth-ave-vehicle.js';
import { RUNNERS, buildRunner, buildHoward, buildSentinel, animateHuman, tickHoward } from './truth-ave-humans.js';
import { AxiomAudioSystem, SCENE_SCRIPTS, TAUNTS } from './truth-ave-audio.js';
import { AXIOM_ARMORY_CATALOG, AxiomArmorySystem, SHIELD_KNOCKBACK, SHIELD_STUN } from './truth-ave-armory.js';
import { AxiomNetClient } from './truth-ave-net.js';
import { TransitSystem } from './truth-ave-transit.js';
import { ClipRecorder, ClipPlayer, pickMime } from './truth-ave-clip.js';

const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia('(pointer: coarse)').matches;
const LOW = coarse || Math.min(screen.width, screen.height) < 700 || /\bPi\b|aarch64|armv/i.test(navigator.userAgent);
const params = new URLSearchParams(location.search);

/* ============================================================================
   1. TASKS, STORE CATALOG, SAVED PROGRESS
   ========================================================================== */
export const TASKS = [
  { id: 1, zone: 'HOME SAFE HOUSE', title: '1. Sync Q32.32 Safe House Deck', reward: 75, kelvin: '3200K IDLE', k: 3200, hold: 1.5 },
  { id: 2, zone: 'INDEPENDENCE AVE', title: '2. Inject Telemetry at Independence Pod', reward: 100, kelvin: '6800K SPIN', k: 6800, hold: 3, pod: true, fastHash: true, fragment: 1 },
  { id: 3, zone: 'CLIFF DRIVE BLUFFS', title: '3. Align Cliff Drive Signal Dish', reward: 100, kelvin: '6800K SPIN', k: 6800, hold: 3 },
  { id: 4, zone: 'THE PASEO FOUNTAIN', title: '4. Cool Core in The Paseo Fountain', reward: 125, kelvin: '3200K COOLED', k: 3200, hold: 3 },
  { id: 5, zone: '18TH & VINE DISTRICT', title: '5. Match Live 18th & Vine Radio', reward: 125, kelvin: '6800K SPIN', k: 6800, hold: 2.4, tuner: true, fastHash: true, fragment: 2 },
  { id: 6, zone: 'PROSPECT AVENUE', title: '6. Recover Prospect Ave Dead-Drop', reward: 150, kelvin: '6800K SPIN', k: 6800, hold: 2.5, fragment: 3 },
  { id: 7, zone: 'PROSPECT & TRUMAN', title: '7. Survive 11500K Singularity Hold', reward: 200, kelvin: '11500K SINGULARITY', k: 11500, hold: 15, zoneHold: 7, pod: true, fastHash: true },
  { id: 8, zone: 'TRUTH AVE PORTAL', title: '8. Manifest Truth Ave Gate (Exit Map)', reward: 150, kelvin: '11500K FOLD', k: 11500, hold: 4, invariants: 43 },
  { id: 9, zone: 'INSIDE TRUTH AVE', title: '9. CORE INVERSION: Sever Soul-Ledger', reward: 300, kelvin: 'SOUL UNBOUND', k: 11500, hold: 5 },
];

export const STORE_CATALOG = [
  { id: 'boots', name: 'Kinetic Carbon Runners', cost: 120, desc: '+25% permanent sprint speed across Independence & Prospect.', kind: 'permanent' },
  { id: 'jammer', name: 'Blackbody Signal Decoy', cost: 150, desc: 'Blinds Howard for 6 seconds & resets his proximity tether. Press G to fire. Stackable.', kind: 'charge' },
  { id: 'hasher', name: 'Unit 04 Overclock Key', cost: 180, desc: 'Instant-completes relay hashing on pods without waiting (Task 2 instant; the Task 7 Singularity hold runs at half time).', kind: 'permanent' },
  { id: 'stims', name: 'Paseo Electrolyte Pack', cost: 100, desc: 'Doubles stamina regeneration rate during long sprints.', kind: 'permanent' },
  { id: 'ransom', name: 'Ledger Ransom', cost: 500, desc: "Buy your soul back off Howard's ledger. Clears your Bound status.", kind: 'ransom' },
];

const SAVE_KEY = 'bb-truth-ave-v1';
function loadSave() {
  const base = { afk: 250, soul: 'free', owned: {}, jammers: 0, runs: 0, escapes: 0, freeEscapes: 0, best: 0, callsign: '', armory: { owned: [], thumper: 0, syringe: 0, coolant: 0, equipped: null, ammo: {}, armor: 0, medkits: 0 } };
  try { const v = { ...base, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; v.armory = { ...base.armory, ...(v.armory || {}) }; return v; } catch { return base; }
}
const save = loadSave();
if (!/^[a-f0-9]{24}$/.test(save.rid || '')) save.rid = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
function setSoul(v, at = Date.now()) { if (save.soul !== v) { save.soul = v; save.boundAt = at; } }
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode: progress lasts this visit */ } }

/* ============================================================================
   2. RENDERER, SCENE, LIGHTS
   ========================================================================== */
const stage = $('tv-stage');
const renderer = new THREE.WebGLRenderer({ antialias: !LOW, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1 : 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const NIGHT = new THREE.Color(0x06080f), DAY = new THREE.Color(0x1c2838), UV_WHITE = new THREE.Color(0xd9ccff);
const skyBase = NIGHT.clone();
scene.background = skyBase.clone();
scene.fog = new THREE.FogExp2(skyBase.getHex(), 0.0052);
// Realistic city look: real Kansas City sun, atmospheric sky + sky-lit reflections, shadows (not on Pi/phones), bloom.
const cityLook = new CityLook(renderer, scene, { low: LOW });
scene.background = null;
let composer = null, uvAmt = 0;
function draw() { if (composer) composer.render(); else renderer.render(scene, camera); }
function castShadows(obj) { if (!LOW) obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); return obj; }
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.08, 1600);
camera.rotation.order = 'YXZ';
scene.add(camera); // first-person armory viewmodel rides on the camera

const hemi = new THREE.HemisphereLight(0x8ab4f8, 0x1e1b18, 0.85); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xbfd2ff, 0.55); moon.position.set(-300, 400, 200); scene.add(moon);
const lantern = new THREE.PointLight(0xffd7a0, 2.2, 26, 1.5); scene.add(lantern);          // ambient spill around the runner
const singularity = new THREE.PointLight(0xd8b4fe, 0, 260, 1.2); scene.add(singularity);   // Task 7: 11500K corridor flood

/* ============================================================================
   3. STATE
   ========================================================================== */
const audio = new AxiomAudioSystem();
const atlas = new KCMOStreetAtlasEngine(scene, { low: LOW });
const armory = new AxiomArmorySystem(scene, camera);
armory.reserve = (save.armory.ammo ||= {});
let toastTimer = 0;
function toast(text) { const el = $('event-toast'); el.textContent = text; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 4200); }
const net = new AxiomNetClient(scene, {
  onStatus: (st) => { $('hud-net').textContent = st; },
  onCount: (n) => { $('hud-runners').textContent = n; },
  onEvent: (text) => toast(text),
  onRescued: (by) => {
    setSoul('free'); persist(); if (core) core.soulTetherIntegrity = 100; state.boundStart = false;
    audio.shatter(); flash(0.8); audio.speak(`${by} broke your hash-chain. Your soul is yours again, Runner.`); updateHUD();
  },
  onLedger: (m) => {
    const local = save.soul === 'bound';
    if (m.bound !== local && state.mode !== 'howard') {
      setSoul(m.bound ? 'bound' : 'free', m.updated); persist();
      if (m.bound && core && state.phase === 'running') { core.soulTetherIntegrity = Math.min(core.soulTetherIntegrity, 50); if (!howard.active) howard.wakeAt = state.runTime + 6; toast("The Soul-Ledger says your soul is bound to Howard."); }
      if (!m.bound) toast('The Soul-Ledger shows your soul is free.');
      updateHUD();
    }
    if (m.stats) state.ledgerStats = m.stats;
  },
  onAuctions: () => { if (!$('store-modal').classList.contains('hidden')) renderStoreUI(); },
  onRefund: (amount, note) => { save.afk += amount; persist(); toast(`+${amount} AFK — ${note}`); updateHUD(); },
  onBid: (ok, m) => { if (!ok) { save.afk += m.amt || 0; persist(); toast(m.reason === 'own-soul' ? "You can't bid to keep your own soul bound." : 'That auction just closed — pledge returned.'); } else toast(`Pledged ${m.amt} AFK to ${m.side === 'free' ? 'FREE' : 'CLAIM'}.`); renderStoreUI(); updateHUD(); },
  onFreed: () => { setSoul('free'); persist(); if (core) core.soulTetherIntegrity = 100; state.boundStart = false; audio.shatter(); flash(0.8); audio.speak('The Soul-Auction bought you free, Runner.'); updateHUD(); },
  onSoulTaken: (name) => { if (state.mode === 'howard') { state.huntSouls++; save.afk += 100; state.earned += 100; persist(); audio.chord(220); toast(`You took ${name}'s soul. +100 AFK.`); } },
  onHowardDenied: () => { toast('Another player is Howard right now. Try again when the seat is free.'); if (state.mode === 'howard' && state.phase === 'running') { save.afk += 300; persist(); resetToIntro(); } },
  onRescuer: (name) => { save.afk += 250; state.earned += 250; persist(); audio.chord(700); audio.caption(`CO-OP RESCUE: you freed ${name}. +250 AFK rescue bounty.`, 5000); updateHUD(); },
});
let core = null, waypoints = [], baseColliders = [];
const state = {
  phase: 'loading', paused: false, character: 'marcus', taskIndex: 0, progress: 0, fragments: 0,
  truthOpen: false, inTruth: false, truthEnteredAt: 0, truthTraversed: false, soulSevered: false,
  t7Plugged: false, tunerOpen: false, tunerFreq: 88.0, tunerTarget: 99.1, invariants: 0,
  decoys: 0, anchorUsed: false, runTime: 0, lastTaunt: -99, lastZone: '', shatterCd: 0,
  boundStart: false, manifest: '', log: [], earned: 0, shieldUsed: false, coolantActive: false, firing: false, ePrev: false, mode: 'runner', huntLeft: 0, huntSouls: 0, dashCd: 0, ledgerStats: null,
  health: 100, lastHurt: -99, downed: false, vPrev: false, camSwing: 0, stallNoted: false,
};
let transit = null, clipPlayer = null, traffic = null, combat = null, vehicles = null;
const MAGS = { axiom_pdw_762: 30, paseo_arc_railgun: 6, independence_scatter_12: 8, kc9_sidearm: 15 };
const radio = new CarRadio(document.getElementById('car-radio'));
const clip = new ClipRecorder();
const howard = {
  mesh: null, active: false, x: 0, z: 0, vx: 0, vz: 0, stun: 0, divert: null, divertT: 0, phaseCd: 0,
  los: true, losT: 0, kelvin: 3200, dist: Infinity, wakeAt: Infinity, shieldOff: 0, lastKnown: null,
};
const thumpers = [];

/* ============================================================================
   4. WORLD OBJECTS: PODS, BEACON, DECOYS, CHARACTERS
   ========================================================================== */
const podMeshes = [];
const podGeo = new THREE.CylinderGeometry(0.6, 0.6, 2.4, 24);   // 1.2 × 2.4 × 1.2 m Orbital Relay Pod
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 140, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xf5b942, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
scene.add(beam);
const ring = new THREE.Mesh(new THREE.RingGeometry(6.6, 7, 64), new THREE.MeshBasicMaterial({ color: 0xd8b4fe, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
const decoyPickups = [];
const sentinels = [], rivals = [];
const lineup = new THREE.Group(); scene.add(lineup);
const grappleLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x38e8ff }));
grappleLine.visible = false; grappleLine.frustumCulled = false; scene.add(grappleLine);
const chainGeo = new THREE.BufferGeometry(); chainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 24), 3));
const chains = new THREE.LineSegments(chainGeo, new THREE.LineBasicMaterial({ color: 0xd8b4fe, transparent: true, opacity: 0.85 }));
chains.visible = false; chains.frustumCulled = false; scene.add(chains);

function wpPos(i) { const w = waypoints[i]; return { x: w.worldPos.x, z: w.worldPos.z, y: w.y || 0 }; }

function buildPods() {
  TASKS.forEach((t, i) => {
    const mat = new THREE.MeshStandardMaterial({ color: i === 8 ? 0xd8b4fe : 0xf5b942, emissive: i === 8 ? 0x9333ea : 0xd97706, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.8 });
    const mesh = new THREE.Mesh(podGeo, mat);
    const p = wpPos(i);
    mesh.position.set(p.x, p.y + 1.2, p.z);
    if (i === 8) mesh.visible = false;
    scene.add(mesh); podMeshes.push(mesh);
  });
}
function resetPods() {
  podMeshes.forEach((m, i) => {
    m.material.color.setHex(i === 8 ? 0xd8b4fe : 0xf5b942); m.material.emissive.setHex(i === 8 ? 0x9333ea : 0xd97706);
    m.visible = i !== 8;
  });
}

function buildDecoys() {
  const geo = new THREE.TetrahedronGeometry(0.6), mat = new THREE.MeshBasicMaterial({ color: 0x38e8ff, wireframe: true });
  for (const x of [-70, 130, 380]) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, 1.4, 4);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 12, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    b.position.y = 5; m.add(b); scene.add(m); decoyPickups.push({ mesh: m, taken: false });
  }
}

const SENTINEL_ROUTES = [
  { a: [-120, 6], b: [200, 6], base: 'marcus' },    // Independence Ave
  { a: [438, 900], b: [438, 1600], base: 'tasha' }, // Prospect Ave
  { a: [-10, 1726], b: [130, 1726], base: 'devon' },// 18th & Vine
  { a: [130, 1744], b: [-10, 1744], base: 'elena' },// 18th & Vine
];
function buildSentinels() {
  for (const r of SENTINEL_ROUTES) {
    const mesh = castShadows(buildSentinel(RUNNERS[r.base]));
    mesh.position.set(r.a[0], 0, r.a[1]); scene.add(mesh);
    sentinels.push({ mesh, route: r, t: Math.random(), dir: 1, x: r.a[0], z: r.a[1], stun: 0, speed: 0 });
  }
}
function resetSentinels() { sentinels.forEach((s) => { s.x = s.route.a[0]; s.z = s.route.a[1]; s.stun = 0; s.mesh.position.set(s.x, 0, s.z); }); }

// Rival runners (the three you didn't pick) jog loops along real arterials.
const RIVAL_LOOPS = [
  [[-160, 8], [260, 8]],          // Independence Ave
  [[6, 60], [6, 860]],            // The Paseo
  [[426, 200], [426, 1200]],      // Prospect Ave
];
function buildRivals(chosen) {
  rivals.forEach((r) => scene.remove(r.mesh)); rivals.length = 0;
  Object.keys(RUNNERS).filter((k) => k !== chosen).forEach((id, i) => {
    const loop = RIVAL_LOOPS[i % RIVAL_LOOPS.length], mesh = castShadows(buildRunner(id));
    mesh.position.set(loop[0][0], 0, loop[0][1]); scene.add(mesh);
    const off = i >= RIVAL_LOOPS.length ? 0.5 : 0, sx = loop[0][0] + (loop[1][0] - loop[0][0]) * off, sz = loop[0][1] + (loop[1][1] - loop[0][1]) * off;
    mesh.position.set(sx, 0, sz);
    rivals.push({ id, mesh, loop, leg: 1, x: sx, z: sz, speed: 4.6 + i * 0.5, bound: false });
  });
}

function buildLineup() {
  const h = wpPos(0);
  const ids = Object.keys(RUNNERS);
  ids.forEach((id, i) => {
    const m = castShadows(buildRunner(id)); m.position.set(h.x - 3 + i * 2, 0, h.z + 9); m.userData.id = id;
    lineup.add(m);
  });
  const hw = buildHoward(); hw.position.set(h.x, 0, h.z + 6); lineup.add(hw);
  lineup.userData.howard = hw;
  const key = new THREE.SpotLight(0xffe2b8, 60, 30, 0.7, 0.5, 1.4); key.position.set(h.x + 2, 7, h.z + 16); key.target.position.set(h.x, 1, h.z + 8);
  lineup.add(key, key.target);
}

/* ============================================================================
   5. INPUT: KEYBOARD, MOUSE, TOUCH
   ========================================================================== */
const keys = {};
let yaw = 0, pitch = 0, jumpEdge = false, grappleMouse = false;
const touchInput = { x: 0, y: 0, sprint: false, interact: false, grapple: false, active: false };
const running = () => state.phase === 'running' && !state.paused;

window.addEventListener('keydown', (e) => {
  if (e.repeat && !['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'ArrowLeft', 'ArrowRight'].includes(e.code)) return;
  keys[e.code] = true;
  if (state.phase !== 'running') return;
  if (e.code === 'KeyB') toggleStore();
  else if (e.code === 'Escape' || e.code === 'KeyP') { if (!$('store-modal').classList.contains('hidden')) toggleStore(); else togglePause(); }
  if (state.paused) return;
  if (e.code === 'Space') { jumpEdge = true; e.preventDefault(); }
  if (e.code.startsWith('Arrow') && state.phase === 'running') e.preventDefault(); // arrows move, never scroll
  if (e.code === 'KeyF') fireDecoy();
  if (e.code === 'KeyG') fireJammer();
  if (e.code === 'KeyR') armory.reload();
  if (e.code === 'KeyX') useCloak();
  if (e.code === 'KeyT') throwThumper();
  if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4') equipByKey(e.code.slice(-1));
  if (e.code === 'KeyV') toggleCar();
  if (e.code === 'KeyH') useMedkit();
  if (e.code === 'Digit0') { armory.equipWeapon(null); save.armory.equipped = null; persist(); }
  if (state.tunerOpen && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { tune(e.code === 'ArrowLeft' ? -0.1 : 0.1); e.preventDefault(); }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === renderer.domElement && running()) {
    if (vehicles && vehicles.driving) { state.camSwing = Math.max(-1.2, Math.min(1.2, (state.camSwing || 0) - e.movementX * 0.003)); return; }
    yaw -= e.movementX * 0.0022;
    pitch = Math.max(-1.35, Math.min(1.35, pitch - e.movementY * 0.0022));
  }
});
renderer.domElement.addEventListener('mousedown', (e) => { if (e.button === 2) grappleMouse = true; if (e.button === 0 && document.pointerLockElement === renderer.domElement) state.firing = true; });
window.addEventListener('mouseup', (e) => { if (e.button === 2) grappleMouse = false; if (e.button === 0) state.firing = false; });
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.domElement.addEventListener('click', () => { if (running() && !touchInput.active) renderer.domElement.requestPointerLock?.(); });
window.addEventListener('wheel', (e) => { if (state.tunerOpen && running()) tune(e.deltaY > 0 ? -0.1 : 0.1); }, { passive: true });
document.addEventListener('pointerlockchange', () => {
  // Esc releases the mouse: treat it as pause, never leave the run uncontrolled.
  if (!document.pointerLockElement && state.phase === 'running' && !state.paused && !touchInput.active) togglePause(true);
});

function setupTouch() {
  touchInput.active = true; document.body.classList.add('touch'); $('touch').hidden = false;
  const stick = $('stick'), knob = $('stick-knob');
  let stickId = null, lookId = null, lx = 0, ly = 0;
  const center = () => { const r = stick.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; };
  stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); move(e); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) move(e); });
  const end = (e) => { if (e.pointerId === stickId) { stickId = null; touchInput.x = touchInput.y = 0; knob.style.transform = ''; } };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  function move(e) {
    const c = center(); let dx = e.clientX - c.x, dy = e.clientY - c.y; const d = Math.hypot(dx, dy), m = c.r * 0.8;
    if (d > m) { dx = dx / d * m; dy = dy / d * m; }
    touchInput.x = dx / m; touchInput.y = -dy / m; knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId || !running()) return;
    yaw -= (e.clientX - lx) * 0.005; pitch = Math.max(-1.35, Math.min(1.35, pitch - (e.clientY - ly) * 0.005)); lx = e.clientX; ly = e.clientY;
  });
  cv.addEventListener('pointerup', (e) => { if (e.pointerId === lookId) lookId = null; });
  document.querySelectorAll('#touch [data-t]').forEach((b) => {
    const t = b.dataset.t;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); audio.init();
      if (t === 'interact') touchInput.interact = true;
      else if (t === 'grapple') touchInput.grapple = true;
      else if (t === 'jump') jumpEdge = true;
      else if (t === 'slide') keys.KeyC = true;
      else if (t === 'sprint') { touchInput.sprint = !touchInput.sprint; b.classList.toggle('on', touchInput.sprint); }
      else if (t === 'decoy') fireDecoy();
      else if (t === 'jammer') fireJammer();
      else if (t === 'store') toggleStore();
      else if (t === 'pause') togglePause();
      else if (t === 'fire') state.firing = true;
      else if (t === 'cloak') useCloak();
      else if (t === 'thumper') throwThumper();
      else if (t === 'car') toggleCar();
      else if (t === 'med') useMedkit();
    });
    const up = () => { if (t === 'interact') touchInput.interact = false; if (t === 'grapple') touchInput.grapple = false; if (t === 'slide') keys.KeyC = false; if (t === 'fire') state.firing = false; };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  });
}

/* ============================================================================
   6. STORE, PAUSE, CHARACTER SELECT
   ========================================================================== */
function toggleStore() {
  if (state.phase !== 'running') return;
  const modal = $('store-modal'), opening = modal.classList.contains('hidden');
  if (!$('pause-modal').classList.contains('hidden')) $('pause-modal').classList.add('hidden');
  modal.classList.toggle('hidden', !opening);
  state.paused = opening;
  if (opening) { document.exitPointerLock?.(); renderStoreUI(); }
  else if (!touchInput.active) renderer.domElement.requestPointerLock?.();
}
function togglePause(force) {
  if (state.phase !== 'running') return;
  const modal = $('pause-modal'), opening = force === true ? true : modal.classList.contains('hidden');
  $('store-modal').classList.add('hidden');
  modal.classList.toggle('hidden', !opening);
  state.paused = opening;
  if (opening) {
    document.exitPointerLock?.(); window.speechSynthesis?.pause?.();
    $('pause-stats').textContent = `${RUNNERS[state.character].name} · TASKS ${state.taskIndex}/9 · ${fmtTime(state.runTime)} · ${save.afk} AFK`;
  } else { window.speechSynthesis?.resume?.(); if (!touchInput.active) renderer.domElement.requestPointerLock?.(); }
}
$('btn-resume').addEventListener('click', () => togglePause(false));
$('btn-restart').addEventListener('click', () => { $('pause-modal').classList.add('hidden'); state.paused = false; resetToIntro(); });
$('btn-sound').addEventListener('click', (e) => { audio.setMuted(!audio.muted); e.target.textContent = 'SOUND: ' + (audio.muted ? 'OFF' : 'ON'); });
$('btn-voice').addEventListener('click', (e) => { audio.voiceOn = !audio.voiceOn; if (!audio.voiceOn) window.speechSynthesis?.cancel(); e.target.textContent = "HOWARD'S VOICE: " + (audio.voiceOn ? 'ON' : 'OFF'); });
$('btn-close-store').addEventListener('click', toggleStore);
$('btn-radio-save').addEventListener('click', () => {
  const links = $('radio-links').value.split(/\s+/).filter(Boolean).slice(0, 25);
  save.radioLinks = links; persist();
  const n = radio.setLinks([...DEFAULT_CAR_RADIO, ...links]);
  $('radio-note').textContent = n ? `${n} song/mix link(s) on the car radio.` : 'No valid YouTube links yet.';
});
$('btn-radio-toggle').addEventListener('click', (e) => { radio.on = !radio.on; e.target.textContent = 'CAR RADIO: ' + (radio.on ? 'ON' : 'OFF'); });
$('btn-topup-afk').addEventListener('click', () => { save.afk += 100; persist(); audio.playTone(780, 0.2); renderStoreUI(); updateHUD(); });

function owned(id) { return !!save.owned[id]; }
function renderStoreUI() {
  $('store-afrokoin').textContent = save.afk;
  const box = $('store-items'); box.textContent = '';
  // Live Soul-Auction board
  const ah = document.createElement('div'); ah.className = 'store-section mono'; ah.textContent = 'LIVE SOUL-AUCTION BOARD — pool AFK to FREE a bound runner, or bid to CLAIM them as a Sentinel for your crew'; box.append(ah);
  if (!net.online) { const n = document.createElement('p'); n.className = 'mono fine store-wide'; n.textContent = 'Connect to the live KCMO grid (start a run) to see and bid on auctions.'; box.append(n); }
  else if (!net.auctions.length) { const n = document.createElement('p'); n.className = 'mono fine store-wide'; n.textContent = 'No souls on the block right now.'; box.append(n); }
  for (const a of net.auctions) {
    const div = document.createElement('div'); div.className = 'store-item ransom';
    const h4 = document.createElement('h4'); h4.textContent = `${a.name}'s soul`;
    const left = Math.max(0, Math.round((a.closes - Date.now()) / 1000));
    const p = document.createElement('p'); p.textContent = `Receipt ${a.receipt}… · closes in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · FREE ${a.free} AFK vs CLAIM ${a.claim} AFK · ${a.bidders} pledge(s). Losing pledges are returned.`;
    div.append(h4, p);
    const row = document.createElement('div'); row.className = 'bid-row';
    for (const [side, amt] of [['free', 50], ['free', 250], ['claim', 50], ['claim', 250]]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (side === 'claim' ? ' btn-secondary' : '');
      b.textContent = `${side === 'free' ? 'FREE' : 'CLAIM'} +${amt}`; b.disabled = save.afk < amt;
      b.addEventListener('click', () => { if (save.afk < amt) return; save.afk -= amt; persist(); net.bid(a.id, side, amt); renderStoreUI(); updateHUD(); });
      row.append(b);
    }
    div.append(row); box.append(div);
  }
  for (const item of STORE_CATALOG) {
    if (item.kind === 'ransom' && save.soul !== 'bound') continue;
    const div = document.createElement('div'); div.className = 'store-item' + (item.kind === 'ransom' ? ' ransom' : '');
    const h = document.createElement('h4'); h.textContent = item.name;
    const p = document.createElement('p'); p.textContent = item.desc;
    div.append(h, p);
    if (item.kind === 'charge') { const o = document.createElement('div'); o.className = 'owned mono'; o.textContent = `CHARGES: ${save.jammers}`; div.append(o); }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
    const have = item.kind === 'permanent' && owned(item.id);
    b.textContent = have ? 'EQUIPPED' : `BUY (${item.cost} AFK)`;
    b.disabled = have || save.afk < item.cost;
    b.addEventListener('click', () => buy(item));
    div.append(b); box.append(div);
  }
  const sections = { WEAPON: 'AEROSPACE KINETIC & BLACKBODY WEAPONS', TOOL: 'TACTICAL FIELD TOOLS & BREACHING GEAR', SUPPLY: 'BIOMETRIC SUPPLIES & SOUL-LEDGER CONSUMABLES' };
  const A = save.armory;
  for (const [cat, label] of Object.entries(sections)) {
    const h = document.createElement('div'); h.className = 'store-section mono'; h.textContent = label; box.append(h);
    for (const item of AXIOM_ARMORY_CATALOG.filter((i) => i.category === cat)) {
      const div = document.createElement('div'); div.className = 'store-item';
      const h4 = document.createElement('h4'); h4.textContent = item.name;
      const p = document.createElement('p'); p.textContent = item.desc;
      div.append(h4, p);
      const have = !item.consumable && A.owned.includes(item.id);
      const count = item.id === 'seismic_thumper_beacon' ? A.thumper : item.id === 'soul_anchor_syringe' ? A.syringe : item.id === 'unit04_coolant_canister' ? A.coolant : null;
      if (count !== null || (cat === 'WEAPON' && have)) {
        const o = document.createElement('div'); o.className = 'owned mono';
        o.textContent = count !== null ? `IN PACK: ${count}` : (A.equipped === item.id ? `EQUIPPED · KEY ${item.key}` : `OWNED · KEY ${item.key}`); div.append(o);
      }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
      if (cat === 'WEAPON' && have) { b.textContent = A.equipped === item.id ? 'EQUIPPED' : 'EQUIP'; b.disabled = A.equipped === item.id; b.addEventListener('click', () => { equipWeapon(item.id); renderStoreUI(); }); }
      else { b.textContent = have ? 'OWNED' : `BUY (${item.costAFK} AFK)`; b.disabled = have || save.afk < item.costAFK; b.addEventListener('click', () => buyArmory(item)); }
      div.append(b); box.append(div);
    }
  }
}
function buyArmory(item) {
  const A = save.armory;
  if (save.afk < item.costAFK || (!item.consumable && A.owned.includes(item.id))) return;
  save.afk -= item.costAFK;
  if (!item.consumable) A.owned.push(item.id);
  if (item.category === 'WEAPON') { A.ammo[item.id] = (A.ammo[item.id] || 0) + MAGS[item.id] * 2; equipWeapon(item.id); }
  if (item.id === 'seismic_thumper_beacon') A.thumper++;
  if (item.id === 'unit04_coolant_canister') A.coolant++;
  if (item.id === 'soul_anchor_syringe') { A.syringe++; if (core) core.stamina = core.staminaMax; }
  if (item.id === 'ammo_bundle') addAmmo(item.effect.mags);
  if (item.id === 'kevlar_vest') A.armor = 100;
  if (item.id === 'field_medkit') A.medkits = (A.medkits || 0) + 1;
  persist(); applyGear(); audio.chord(620); renderStoreUI(); updateHUD();
}
/** Give every owned gun `mags` magazines (Coil Lance: 3 rounds per "mag"). */
function addAmmo(mags) {
  const A = save.armory;
  for (const id of Object.keys(MAGS)) if (A.owned.includes(id)) A.ammo[id] = (A.ammo[id] || 0) + (id === 'paseo_arc_railgun' ? 3 : MAGS[id]) * mags;
  persist();
}
function useMedkit() {
  if (!running() || !(save.armory.medkits > 0) || state.health >= 100) return;
  save.armory.medkits--; persist();
  state.health = Math.min(100, state.health + (state.character === 'tasha' ? 75 : 50)); audio.chord(500);
  audio.caption(state.character === 'tasha' ? 'Tasha patches herself up like the paramedic she is. +75 health.' : 'Field medkit: +50 health.', 2500); updateHUD();
}
function hurt(amount) {
  if (state.phase !== 'running' || state.mode === 'howard') return;
  const A = save.armory;
  if (A.armor > 0) { const soak = Math.min(A.armor, amount * 0.6); A.armor -= soak; amount -= soak; }
  state.health -= amount; state.lastHurt = state.runTime;
  const el = $('hurt'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  if (state.health <= 0) { state.health = 0; state.downed = true; persist(); triggerEnding('captured'); }
}
function toggleCar() {
  if (!running() || !vehicles || state.mode === 'howard') return;
  if (vehicles.driving) {
    const spot = vehicles.exit((x, z) => !core._hitsHorizontal(x, z, core.y, core.spatialIndex.queryRadius(x, z, 4, [])));
    core.setPosition(spot.x, spot.z); yaw = vehicles.cars.length ? yaw : yaw; document.body.classList.remove('driving');
    armory.viewModel.visible = true; audio.thud(); return;
  }
  let car = vehicles.nearest(core.x, core.z);
  if (!car && traffic) { // pull a stopped/slow car out of traffic
    const tc = traffic.cars.find((c) => c.on && c.v < 3 && Math.hypot((c.c.minX + c.c.maxX) / 2 - core.x, (c.c.minZ + c.c.maxZ) / 2 - core.z) < 3.6);
    if (tc) {
      const x = (tc.c.minX + tc.c.maxX) / 2, z = (tc.c.minZ + tc.c.maxZ) / 2, l = tc.lane;
      const cyaw = l.alongZ ? (l.dir > 0 ? 0 : Math.PI) : (l.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      const col = new THREE.Color(); traffic.carBody.getColorAt(tc.i, col);
      tc.on = false; tc.wait = 30; traffic.setCar(tc, null);
      car = vehicles.add(x, z, cyaw, col.getHex());
      audio.caption('You pulled the driver out and took the car.', 2500);
    }
  }
  if (!car) { audio.caption('Get right up to a car to take it (traffic stops for you).', 2500); return; }
  vehicles.enter(car); document.body.classList.add('driving'); state.firing = false; armory.viewModel.visible = false;
  audio.playTone(90, 0.5, 'sawtooth', 0.08); audio.caption('DRIVING — W/S gas & brake · A/D steer · SPACE handbrake · V to get out. Tasks are done on foot.', 4000);
}
function equipWeapon(id) {
  const item = AXIOM_ARMORY_CATALOG.find((i) => i.id === id && i.category === 'WEAPON');
  if (!item || !save.armory.owned.includes(id)) return;
  save.armory.equipped = id; persist(); armory.equipWeapon(item); audio.playTone(300, 0.12, 'square', 0.06);
}
function equipByKey(k) { const item = AXIOM_ARMORY_CATALOG.find((i) => i.key === k && i.category === 'WEAPON'); if (item) equipWeapon(item.id); }
function useCloak() {
  if (!running() || !save.armory.owned.includes('kerr_phase_cloak')) return;
  const item = AXIOM_ARMORY_CATALOG.find((i) => i.id === 'kerr_phase_cloak');
  if (armory.activateCloak(item)) { howard.lastKnown = { x: core.x, z: core.z }; audio.playTone(180, 0.6, 'sine', 0.12); audio.caption('KERR PHASE CLOAK: Howard has lost your radar lock for 8 seconds.', 3500); }
  else audio.caption(`Kerr cloak recharging: ${Math.ceil(armory.cloakCooldown)}s.`, 2000);
}
function throwThumper() {
  if (!running() || save.armory.thumper <= 0) return;
  save.armory.thumper--; persist();
  const item = AXIOM_ARMORY_CATALOG.find((i) => i.id === 'seismic_thumper_beacon');
  const x = core.x - Math.sin(yaw) * item.effect.throwM, z = core.z - Math.cos(yaw) * item.effect.throwM;
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0x2b2f38, emissive: 0xf5b942, emissiveIntensity: 1.2, metalness: 0.8, roughness: 0.3 }));
  spike.position.set(x, 0.8, z); spike.rotation.x = Math.PI; scene.add(spike);
  thumpers.push({ mesh: spike, t: item.effect.decoyDurationSec });
  if (howard.active) { howard.divert = { x, z, ghost: true }; howard.divertT = item.effect.decoyDurationSec; }
  audio.thud(); audio.caption('SEISMIC DECOY THUMPER deployed 60 m out — spoofed 11500K signature live for 12 s.', 3500); updateHUD();
}
function buy(item) {
  if (save.afk < item.cost || (item.kind === 'permanent' && owned(item.id))) return;
  save.afk -= item.cost;
  if (item.kind === 'permanent') save.owned[item.id] = true;
  if (item.kind === 'charge') save.jammers++;
  if (item.kind === 'ransom') {
    setSoul('free');
    if (core) core.soulTetherIntegrity = 100;
    audio.shatter(); flash(); audio.speak('Ledger ransom paid. Your soul-key is back in your hands, Runner.'); net.ransom();
  }
  persist(); applyGear(); audio.chord(660); renderStoreUI(); updateHUD();
}
function applyGear() {
  if (!core) return;
  core.sprintMult = 1 + (owned('boots') ? 0.25 : 0);
  core.staminaRegenMult = (owned('stims') ? 2 : 1) * (state.character === 'tasha' && state.inTruth ? 2 : 1);
  const winch = save.armory.owned.includes('grapple_winch_mk2');
  core.grappleRange = winch ? 68 : (CHAR_SPECS[state.character].grappleRange || 42); core.grappleWinch = winch ? 18 : 11;
}

document.querySelectorAll('.char-card').forEach((card) => card.addEventListener('click', () => {
  document.querySelectorAll('.char-card').forEach((c) => { c.classList.remove('selected'); c.setAttribute('aria-checked', 'false'); });
  card.classList.add('selected'); card.setAttribute('aria-checked', 'true');
  state.character = card.dataset.char;
}));
$('btn-play-intro-audio').addEventListener('click', () => { audio.init(); audio.speak(SCENE_SCRIPTS.intro); });
$('btn-start').addEventListener('click', () => startRun('runner'));
$('btn-howard').addEventListener('click', () => {
  if (save.afk < 300) { $('load-status').textContent = 'Play-as-Howard costs 300 AFK (demo credits). Run and earn, or use the simulated top-up in the store.'; return; }
  save.afk -= 300; persist(); startRun('howard');
});
$('btn-run-again').addEventListener('click', resetToIntro);
/* Clip theater: full screen on whatever device plays it, letterboxed (object-fit: contain). */
const theater = $('clip-theater'); let clipBlob = null, clipExt = 'mp4', clipUrl = null, idleTimer = 0;
function enterFullscreen(el) {
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (req && !document.fullscreenElement && !document.webkitFullscreenElement) {
    try { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch { /* not allowed here */ }
  }
  // iPhone Safari has no element fullscreen: use the video's native player when the clip is ready.
}
function exitFullscreen() { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); else if (document.webkitFullscreenElement) document.webkitExitFullscreen?.(); }
function wakeBar() { theater.classList.remove('idle'); clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (!$('clip-video').hidden) theater.classList.add('idle'); }, 2500); }
theater.addEventListener('pointermove', wakeBar); theater.addEventListener('pointerdown', wakeBar);
function clipFileName() { return `truth-ave-clip-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${clipExt}`; }
$('clip-full').addEventListener('click', () => {
  const v = $('clip-video');
  if (!v.hidden && !theater.requestFullscreen && !theater.webkitRequestFullscreen && v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  else if (document.fullscreenElement || document.webkitFullscreenElement) exitFullscreen(); else enterFullscreen(theater);
});
$('clip-save').addEventListener('click', () => {
  if (!clipUrl) return;
  const a = document.createElement('a'); a.href = clipUrl; a.download = clipFileName(); document.body.append(a); a.click(); a.remove();
});
$('clip-share').addEventListener('click', async () => {
  try { await navigator.share({ files: [new File([clipBlob], clipFileName(), { type: clipBlob.type })], title: 'Kansas City: Truth Ave Relay' }); } catch { /* cancelled */ }
});
$('clip-close').addEventListener('click', () => {
  const v = $('clip-video'); v.pause(); v.removeAttribute('src'); v.load(); v.hidden = true;
  if (clipUrl) { URL.revokeObjectURL(clipUrl); clipUrl = null; }
  exitFullscreen(); theater.hidden = true; $('ending-screen').classList.remove('hidden');
});
document.addEventListener('fullscreenchange', () => { $('clip-full').textContent = document.fullscreenElement ? 'EXIT FULL SCREEN' : 'FULL SCREEN'; });

$('btn-clip').addEventListener('click', () => {
  const samples = clip.window(); if (samples.length < 30 || !pickMime()) return;
  window.speechSynthesis?.cancel();
  // Go full screen now, while the tap still counts as a user gesture.
  theater.hidden = false; theater.classList.remove('idle');
  $('clip-video').hidden = true; $('clip-live').hidden = false; $('clip-live').textContent = '';
  for (const id of ['clip-save', 'clip-share', 'clip-close']) $(id).hidden = true;
  $('clip-note').textContent = 'RECORDING YOUR CLIP…';
  enterFullscreen(theater);
  try { screen.orientation?.lock?.('portrait').catch(() => {}); } catch { /* desktop */ }
  $('ending-screen').classList.add('hidden'); $('clip-status').textContent = 'Recording your clip…';
  const prevPhase = state.phase; state.phase = 'replay';
  const runnerMesh = state.mode === 'howard' ? buildHoward() : buildRunner(state.character);
  const title = state.mode === 'howard' ? `HOWARD HUNT · ${state.huntSouls} SOUL${state.huntSouls === 1 ? "" : "S"}` : `${RUNNERS[state.character].name} · ${$('ending-title').textContent}`;
  const wasVisible = howard.mesh.visible;
  $('tv-stage').style.visibility = 'hidden'; // the 9:16 composite is what shows, letterboxed
  clipPlayer = new ClipPlayer(samples, { renderer, scene, camera, runnerMesh, howardMesh: howard.mesh, animateHuman, title,
    onDone: (blob, ext) => {
      clipPlayer = null; state.phase = prevPhase; howard.mesh.visible = wasVisible;
      $('tv-stage').style.visibility = ''; $('clip-live').textContent = '';
      if (!blob) { $('clip-status').textContent = 'The clip could not be recorded in this browser.'; exitFullscreen(); theater.hidden = true; $('ending-screen').classList.remove('hidden'); return; }
      clipBlob = blob; clipExt = ext; if (clipUrl) URL.revokeObjectURL(clipUrl); clipUrl = URL.createObjectURL(blob);
      const v = $('clip-video'); v.src = clipUrl; v.hidden = false; $('clip-live').hidden = true;
      v.play().catch(() => {});
      $('clip-note').textContent = `YOUR CLIP · 9:16 ${ext.toUpperCase()} · ${(blob.size / 1e6).toFixed(1)} MB`;
      $('clip-save').hidden = false; $('clip-close').hidden = false;
      $('clip-share').hidden = !(navigator.canShare && navigator.canShare({ files: [new File([blob], 'clip.' + ext, { type: blob.type })] }));
      $('clip-status').textContent = 'Clip ready — saved to this screen; press SAVE VIDEO to keep it.';
      wakeBar();
    } });
  $('clip-live').append(clipPlayer.out);
});

/* ============================================================================
   7. RUN LIFECYCLE
   ========================================================================== */
const CHAR_SPECS = {
  // Standard PC base: walk 7.5, sprint 13, jump 8.5 — each runner keeps a small edge
  marcus: { sprintSpeed: 14.5, cornerBreak: true, jumpImpulse: 8.6 },
  elena: { sprintSpeed: 12.6, jumpImpulse: 8.3 },
  devon: { sprintSpeed: 13.0, jumpImpulse: 8.8 },
  tasha: { sprintSpeed: 12.8, staminaMax: 140, tetherResist: 0.4 },
};
function radarRange() { return state.character === 'devon' ? 70 : 45; }

function startRun(mode = 'runner') {
  if (mode !== 'howard') mode = 'runner';
  audio.init(); radio.warmUp(); // inside the START click: the browser lets this player make sound later
  window.speechSynthesis?.cancel();
  const spec = CHAR_SPECS[state.character];
  core = new AxiomHyperGeodesicCore(mode === 'howard' ? { walkSpeed: 8.0, sprintSpeed: 15.0, jumpImpulse: 9.5, staminaMax: 160 } : spec);
  core.tetherRate = 3.0;
  core.indexWorldColliders(atlas.colliders);
  if (transit) core.dynamic = transit.colliders;
  core.asphaltFriction = atlas.weatherState.surfaceFriction;
  const h = wpPos(0);
  core.setPosition(h.x, h.z + 5); yaw = 0; pitch = -0.05;
  Object.assign(state, {
    phase: 'running', paused: false, taskIndex: 0, progress: 0, fragments: 0, truthOpen: false, inTruth: false, truthTraversed: false,
    soulSevered: false, t7Plugged: false, tunerOpen: false, invariants: 0, decoys: 0, anchorUsed: false, runTime: 0, lastTaunt: -99,
    lastZone: '', shatterCd: 0, boundStart: save.soul === 'bound', manifest: '', log: [], earned: 0,
    tunerTarget: Math.round((88.5 + Math.random() * 19) * 10) / 10, tunerFreq: 88.0, shieldUsed: false, coolantActive: false, firing: false,
    mode, huntLeft: 15 * 60, huntSouls: 0, dashCd: 0,
  });
  clip.reset();
  state.health = 100; state.downed = false; state.lastHurt = -99; combat?.reset();
  Object.assign(howard, { active: false, stun: 0, divert: null, divertT: 0, phaseCd: 0, dist: Infinity, wakeAt: Infinity, kelvin: 3200, shieldOff: 0, lastKnown: null });
  const cs = ($('runner-name').value || '').trim();
  if (/^[\p{L}\p{N} ._'-]{2,20}$/u.test(cs)) { save.callsign = cs; }
  if (save.armory.equipped && mode === 'runner') equipWeapon(save.armory.equipped); else armory.equipWeapon(null);
  howard.mesh.visible = false;
  lineup.visible = false;
  buildRivals(mode === 'howard' ? null : state.character);
  applyGear();
  save.runs++; persist();
  if (mode === 'howard') {
    core.phaseThrough = true; state.boundStart = false;
    const s7 = wpPos(6); core.setPosition(s7.x + 10, s7.z - 10); yaw = Math.PI;
    podMeshes.forEach((m) => { m.visible = false; }); beam.visible = false;
    document.body.classList.add('as-howard');
  } else if (state.boundStart) { core.soulTetherIntegrity = 50; howard.wakeAt = 8; }
  document.body.dataset.phase = 'running';
  $('intro-screen').classList.add('hidden'); $('ending-screen').classList.add('hidden');
  $('hud').hidden = false; $('center-ui').hidden = false;
  if (coarse || params.has('touch')) { if (!touchInput.active) setupTouch(); } else renderer.domElement.requestPointerLock?.();
  renderTaskUI(); updateHUD();
  audio.speak(mode === 'howard' ? SCENE_SCRIPTS.huntIntro : SCENE_SCRIPTS.intro);
  logEvent('RUN_START', { runner: mode === 'howard' ? 'howard' : state.character, bound: state.boundStart });
  net.connect({ rid: save.rid, name: save.callsign || (mode === 'howard' ? 'Howard' : RUNNERS[state.character].name), character: state.character, role: mode, bound: mode === 'runner' && save.soul === 'bound', boundAt: save.boundAt || 0 });
  if (state.boundStart) net.event('sentinel');
}

function resetToIntro() {
  window.speechSynthesis?.cancel();
  if (atlas.truthAve.open) closeTruthAve();
  resetPods(); resetSentinels();
  decoyPickups.forEach((d) => { d.taken = false; d.mesh.visible = true; });
  rivals.forEach((r) => scene.remove(r.mesh)); rivals.length = 0;
  howard.mesh.visible = false; howard.active = false;
  thumpers.forEach((t) => scene.remove(t.mesh)); thumpers.length = 0; state.firing = false; document.body.classList.remove('cloaked', 'as-howard');
  if (state.mode === 'howard') net.disconnect();
  state.mode = 'runner'; if (clipPlayer) clipPlayer = null;
  if (vehicles?.driving) vehicles.exit(() => true); document.body.classList.remove('driving'); armory.viewModel.visible = true; combat?.reset();
  state.phase = 'intro'; state.paused = false; document.body.dataset.phase = 'intro';
  lineup.visible = true;
  $('ending-screen').classList.add('hidden'); $('hud').hidden = true; $('center-ui').hidden = true; $('tuner').hidden = true; $('touch').hidden = true;
  $('intro-screen').classList.remove('hidden');
  ring.visible = false; singularity.intensity = 0;
  showBoundNote();
  document.exitPointerLock?.();
}
function closeTruthAve() {
  const T = atlas.truthAve; T.open = false; T.group.visible = false; T.wave.visible = false;
  atlas.colliders = atlas.colliders.filter((c) => c.tag !== 'TRUTH_AVE_WALL');
}
function showBoundNote() {
  const n = $('bound-note');
  if (save.soul === 'bound') {
    n.hidden = false;
    n.textContent = "Your soul is BOUND to Howard's ledger. You spawn as a Bound Sentinel: the tether starts half-locked and Howard is awake from the first step. Complete Task 9 (Core Inversion) to break the hash-chain, or pay the Ledger Ransom in the AfroKoin store.";
  } else n.hidden = true;
}

function logEvent(type, data = {}) { state.log.push({ t: +state.runTime.toFixed(2), type, ...data, chain: core ? core.stateChainHash : 0 }); }

async function sha256Hex(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch { // insecure context: FNV-1a fallback, labelled as such
    let h = 0x811c9dc5; for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    return 'fnv1a-' + h.toString(16).padStart(8, '0');
  }
}

/* ============================================================================
   8. TASKS
   ========================================================================== */
function holdTime(t) {
  let s = t.hold;
  if (t.fastHash && state.character === 'elena') s *= 0.75;
  if (owned('hasher') && t.id === 2) s = 0.05;
  if (owned('hasher') && t.id === 7) s *= 0.5;
  if (state.coolantActive && t.id === 7) s *= 0.5;
  return s;
}
function nearTask(t, i, pose) {
  const p = wpPos(i);
  const horiz = Math.hypot(pose.x - p.x, pose.z - p.z);
  return { horiz, inside: horiz < (t.zoneHold && state.t7Plugged ? t.zoneHold : 3.6) && Math.abs(pose.feetY - p.y) < 1.6 };
}

function updateTasks(dt, pose) {
  const t = TASKS[state.taskIndex];
  const prompt = $('prompt'), prog = $('progress');
  prompt.hidden = true; prog.hidden = true;
  if (!t) return;
  if (t.id === 9 && !state.inTruth) return; // Node Nine only inside the fold
  const { inside } = nearTask(t, state.taskIndex, pose);
  const interact = !!keys.KeyE || touchInput.interact;
  const need = holdTime(t);
  if (t.tuner) {
    $('tuner').hidden = !(inside && state.tunerOpen);
    if (inside && !state.tunerOpen) { prompt.hidden = false; prompt.textContent = 'PRESS [E] — OPEN THE 18TH & VINE TRANSCEIVER'; if (interact) openTuner(); }
    if (state.tunerOpen && !inside) { state.tunerOpen = false; $('tuner').hidden = true; }
    if (state.tunerOpen) {
      const off = Math.abs(state.tunerFreq - state.tunerTarget), locked = off <= 0.15;
      $('tuner-lock').textContent = locked ? 'SIGNAL LOCK' : off < 1 ? 'CLOSE…' : 'NO LOCK';
      $('tuner-lock').className = locked ? 'cyan' : 'danger';
      if (locked) state.progress += dt / need;
      showProgress(state.progress);
      if (Math.random() < dt * 3) audio.playTone(locked ? 880 : 300 + Math.random() * 900, 0.06, 'sawtooth', locked ? 0.05 : 0.02 * Math.min(1, off));
      if (state.progress >= 1) { state.tunerOpen = false; $('tuner').hidden = true; completeTask(); }
    }
    return;
  }
  if (t.zoneHold) {
    if (!state.t7Plugged) {
      if (inside) { prompt.hidden = false; prompt.textContent = `PRESS [E] — PLUG ${state.fragments}/3 HASH FRAGMENTS INTO THE MASTER RELAY POD`; if (interact) plugMaster(); }
      return;
    }
    if (inside) state.progress += dt / need;
    prompt.hidden = false;
    prompt.textContent = inside ? `HOLD POSITION — 11500K SINGULARITY ${Math.ceil(need * (1 - state.progress))}s` : 'BACK INSIDE THE RING! THE SINGULARITY HOLD IS PAUSED';
    showProgress(state.progress);
    if (state.progress >= 1) completeTask();
    return;
  }
  if (!inside) return;
  prompt.hidden = false;
  if (t.invariants) {
    prompt.textContent = `HOLD [E] — 43/43 INVARIANT VALIDATION · ${state.invariants}/43`;
  } else prompt.textContent = `HOLD [E] — ${t.title.toUpperCase()}`;
  if (interact) {
    state.progress += dt / need;
    if (t.invariants) {
      const n = Math.min(43, Math.floor(state.progress * 43));
      if (n > state.invariants) { state.invariants = n; audio.playTone(500 + n * 12, 0.05, 'square', 0.04); }
    } else if (Math.random() < dt * 6) audio.playTone(420 + state.progress * 500, 0.05, 'triangle', 0.04);
  }
  showProgress(state.progress);
  if (state.progress >= 1) completeTask();
}
function showProgress(p) { $('progress').hidden = false; $('progress-fill').style.width = Math.min(100, p * 100) + '%'; }
function openTuner() { state.tunerOpen = true; $('tuner').hidden = false; $('tuner-dial').value = Math.round(state.tunerFreq * 10); $('tuner-freq').textContent = state.tunerFreq.toFixed(1); }
function tune(delta) {
  state.tunerFreq = Math.max(88, Math.min(108, Math.round((state.tunerFreq + delta) * 10) / 10));
  $('tuner-dial').value = Math.round(state.tunerFreq * 10); $('tuner-freq').textContent = state.tunerFreq.toFixed(1);
}
$('tuner-dial').addEventListener('input', (e) => { state.tunerFreq = e.target.value / 10; $('tuner-freq').textContent = state.tunerFreq.toFixed(1); });

function plugMaster() {
  state.t7Plugged = true; state.progress = 0;
  if (save.armory.coolant > 0) { save.armory.coolant--; persist(); state.coolantActive = true; audio.caption('LIQUID HELIUM COOLANT: reactor dropped to 3200K — hold time halved.', 4000); }
  ring.visible = true; const p = wpPos(6); ring.position.set(p.x, 0.08, p.z);
  howard.kelvin = 11500; singularity.position.set(p.x, 30, p.z); singularity.intensity = 60;
  audio.chord(330); flash(0.4);
  if (howard.active) { placeHowardAt(110); howard.stun = 0; }
  audio.speak("Fifteen seconds, Runner. I only need eight meters.");
  logEvent('T7_PLUGGED');
}

async function completeTask() {
  const i = state.taskIndex, t = TASKS[i];
  state.progress = 0; state.invariants = 0;
  save.afk += t.reward; state.earned += t.reward; persist();
  const m = podMeshes[i]; m.material.color.setHex(0x22c55e); m.material.emissive.setHex(0x16a34a);
  audio.chord(520 + i * 40);
  if (t.fragment) state.fragments = Math.max(state.fragments, t.fragment);
  logEvent('TASK_DONE', { task: t.id });
  net.event('task', t.id);
  howard.kelvin = t.k;
  state.taskIndex++;
  if (t.id === 1) audio.speak(SCENE_SCRIPTS.broadcast);
  if (t.id === 2) awakenHoward();
  if (t.id === 3) { // signal bounce scrambles Howard's first proximity lock
    core.soulTetherIntegrity = 100;
    if (howard.active) { placeHowardAt(140); howard.stun = 2.5; }
    if (atlas.cliffDish) atlas.cliffDish.rotation.z = 0.6;
    audio.caption('SIGNAL BOUNCE: Howard\'s proximity lock scrambled.', 4000);
  }
  if (t.id === 4) audio.caption('CORE COOLED: 6800K SPIN → 3200K.', 4000);
  if (combat && (t.id === 2 || t.id === 4 || t.id === 6)) { const p = wpPos(i); combat.dropPickup(p.x + 2, p.z + 2, 'ammo'); }
  if (t.id === 3) setTimeout(() => audio.caption('Long run to The Paseo fountain — steal a car (V). Traffic stops for you.', 5000), 4000);
  if (t.id === 7) { ring.visible = false; singularity.intensity = 25; }
  if (t.id === 8) {
    state.manifest = await sha256Hex(JSON.stringify({ runner: state.character, log: state.log, chain: core.stateChainHash }));
    logEvent('MANIFEST_SEALED', { sha256: state.manifest });
    const walls = atlas.openTruthAve(); walls.forEach((c) => core.addCollider(c));
    state.truthOpen = true; podMeshes[8].visible = true;
    core.soulTetherIntegrity = 100; audio.shatter(); flash(0.6); // 43/43 shatters the tether
    singularity.intensity = 0;
    audio.speak(SCENE_SCRIPTS.truthOpen);
  }
  if (t.id === 9) {
    state.soulSevered = true; audio.shatter(); flash(1);
    core.soulTetherIntegrity = 100;
    if (save.soul === 'bound') { setSoul('free'); persist(); }
    audio.speak(SCENE_SCRIPTS.soulSevered);
  }
  renderTaskUI(); updateHUD();
}

/* ============================================================================
   9. HOWARD — PURSUIT AI, SENTINELS, RIVALS, DECOYS
   ========================================================================== */
function placeHowardAt(dist, ahead = false) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), lat = (Math.random() - 0.5) * 30;
  const sgn = ahead ? 1 : -1;
  howard.x = core.x + fx * dist * sgn - fz * lat; howard.z = core.z + fz * dist * sgn + fx * lat;
  howard.mesh.position.set(howard.x, 0, howard.z);
}
function awakenHoward() {
  if (howard.active) return;
  howard.active = true; howard.mesh.visible = true; howard.phaseCd = 20;
  placeHowardAt(120);
  $('entity-alert').hidden = false; howard.alertUntil = state.runTime + 8;
  flash(0.35);
  setTimeout(() => audio.speak(TAUNTS['INDEPENDENCE AVE'][1]), 4500);
  logEvent('HOWARD_AWAKE');
  net.event('awake');
}
function fireDecoy() {
  if (!running() || state.decoys <= 0 || !howard.active) return;
  state.decoys--;
  const free = rivals.filter((r) => !r.bound);
  let target;
  if (free.length) {
    free.sort((a, b) => Math.hypot(a.x - howard.x, a.z - howard.z) - Math.hypot(b.x - howard.x, b.z - howard.z));
    target = free[0];
    audio.caption(`DECOY TELEMETRY: Howard diverted toward ${RUNNERS[target.id].name}.`, 4500);
  } else {
    target = { x: core.x + Math.sin(yaw) * 140, z: core.z + Math.cos(yaw) * 140, ghost: true };
    audio.caption('DECOY TELEMETRY: Howard chasing a ghost signal behind you.', 4500);
  }
  howard.divert = target; howard.divertT = 9;
  audio.playTone(1200, 0.3, 'square', 0.06); updateHUD();
}
function fireJammer() {
  if (!running() || save.jammers <= 0 || !howard.active) return;
  save.jammers--; persist();
  howard.stun = 6; core.soulTetherIntegrity = 100;
  audio.shatter(); flash(0.5); audio.caption('BLACKBODY SIGNAL DECOY: Howard blinded for 6 seconds. Tether reset.', 4500); net.event('jammed');
  updateHUD();
}

const _near = [];
function hasLineOfSight(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz);
  if (L < 0.5) return true;
  const list = core.spatialIndex.queryRadius((ax + bx) / 2, (az + bz) / 2, L / 2 + 4, _near);
  for (const c of list.concat(transit ? transit.colliders : [], traffic ? traffic.colliders : [])) {
    const t = rayAABB(ax, ay, az, dx / L, dy / L, dz / L, c.minX, 0, c.minZ, c.maxX, c.maxY || 20, c.maxZ);
    if (t !== null && t < L - 0.5) return false;
  }
  return true;
}

function nearestLiveHoward() {
  let best = null, d0 = Infinity;
  for (const h of net.howards()) { const d = Math.hypot(h.tx - core.x, h.tz - core.z); if (d < d0) { d0 = d; best = h; } }
  return best ? { h: best, d: d0 } : null;
}
function updateHoward(dt, pose) {
  // A live player as Howard: same rules as the city's Howard.
  const live = nearestLiveHoward();
  state.liveHoward = live;
  if (live && live.d < 1.6) {
    if (save.armory.syringe > 0 && !state.shieldUsed) { save.armory.syringe--; persist(); state.shieldUsed = true; core.soulTetherIntegrity = 60; flash(0.6); audio.shatter(); audio.caption('SOUL-ANCHOR INJECTOR: the live Howard could not bind you. Run!', 4000); }
    else { state.capturedBy = live.h.id; triggerEnding('captured'); return; }
  }
  if (!howard.active) {
    if (state.runTime >= howard.wakeAt) { awakenHoward(); placeHowardAt(160); }
    howard.dist = Infinity; return;
  }
  const T = atlas.truthAve;
  let tx = core.x, tz = core.z;
  const pvx = (core.x - (howard.lastPX ?? core.x)) / Math.max(dt, 1e-3), pvz = (core.z - (howard.lastPZ ?? core.z)) / Math.max(dt, 1e-3);
  howard.lastPX = core.x; howard.lastPZ = core.z;
  const dist = Math.hypot(core.x - howard.x, core.z - howard.z);
  // Cut off intersections: aim where the runner will be.
  const lead = Math.min(1.6, dist / 10);
  tx += pvx * lead; tz += pvz * lead;
  if (armory.cloaked && howard.lastKnown && !howard.divert) { tx = howard.lastKnown.x; tz = howard.lastKnown.z; }
  if (howard.divert) {
    howard.divertT -= dt;
    tx = howard.divert.x; tz = howard.divert.z;
    if (howard.divertT <= 0) howard.divert = null;
  }
  let speed = 5.8 + 0.25 * Math.min(8, state.taskIndex);
  if (state.t7Plugged && state.taskIndex === 6) speed = 8.6;     // full pursuit at 11500K
  if (state.inTruth) speed = 8.0;
  if (howard.divert) speed = 9.0;
  if (dist > 70 && !howard.divert) speed *= 1.5;                   // phases through blocks to close the gap
  // Fold ahead of the runner when far behind.
  howard.phaseCd -= dt;
  if (dist > 220 && howard.phaseCd <= 0 && !state.inTruth) {
    placeHowardAt(70, true); howard.phaseCd = 28; flash(0.25); audio.thud();
    audio.caption('HOWARD FOLDED THROUGH THE BLOCK AHEAD OF YOU.', 3500);
  }
  if (howard.stun > 0) { howard.stun -= dt; speed = 0; }
  if (howard.shieldOff > 0) howard.shieldOff -= dt;
  const dx = tx - howard.x, dz = tz - howard.z, d = Math.hypot(dx, dz);
  let vx = 0, vz = 0;
  if (d > 0.4 && speed > 0) { vx = dx / d * speed; vz = dz / d * speed; }
  let nx = howard.x + vx * dt, nz = howard.z + vz * dt;
  // Truth Ave: his bound code can't cross the fold for 12 seconds.
  if (T.open && state.inTruth && state.runTime - state.truthEnteredAt < 12) {
    if (Math.abs(nx - T.x) < 7 && nz < T.southZ + 2 && nz > T.northZ - 2) { nx = howard.x; nz = howard.z; vx = vz = 0; }
  }
  howard.vx = vx; howard.vz = vz; howard.x = nx; howard.z = nz;
  howard.mesh.position.set(nx, 0, nz);
  if (Math.hypot(vx, vz) > 0.1) howard.mesh.rotation.y = Math.atan2(vx, vz);
  animateHuman(howard.mesh, dt, Math.hypot(vx, vz) * 1.15, 1);
  howard.dist = Math.hypot(core.x - nx, core.z - nz);

  // Rival caught during a decoy: claimed, converted to a Bound Sentinel.
  if (howard.divert && !howard.divert.ghost && Math.hypot(howard.divert.x - nx, howard.divert.z - nz) < 2) {
    const r = howard.divert; r.bound = true; howard.divert = null;
    const s = buildSentinel(RUNNERS[r.id]); s.position.copy(r.mesh.position); scene.remove(r.mesh); r.mesh = s; scene.add(s);
    audio.caption(`Howard claimed ${RUNNERS[r.id].name}. Another soul on the ledger.`, 5000);
  }
  // Line of sight (every 0.25 s). Breaking it inside the tether shatters the lock.
  howard.losT -= dt; state.shatterCd -= dt;
  if (howard.losT <= 0) {
    howard.losT = 0.25;
    howard.los = hasLineOfSight(core.x, pose.y, core.z, nx, 1.5, nz);
    if (!howard.los && howard.dist < 14 && core.soulTetherIntegrity < 96 && state.shatterCd <= 0) {
      core.soulTetherIntegrity = 100; state.shatterCd = 5; audio.shatter();
      audio.caption('LINE OF SIGHT BROKEN — SOUL-TETHER SHATTERED.', 3000);
    }
  }
  // Capture
  if ((howard.dist < 1.6 && howard.stun <= 0) || core.soulTetherIntegrity <= 0) {
    if (state.character === 'tasha' && !state.anchorUsed) {
      state.anchorUsed = true; core.soulTetherIntegrity = 60; placeHowardAt(40); howard.stun = 3; flash(0.6); audio.shatter();
      audio.speak('Soul Anchor. Tasha pulls herself free of the tether.');
    } else if (save.armory.syringe > 0 && !state.shieldUsed) {
      save.armory.syringe--; persist(); state.shieldUsed = true; core.soulTetherIntegrity = 60; core.stamina = core.staminaMax;
      placeHowardAt(35); howard.stun = 3; flash(0.6); audio.shatter();
      audio.caption('UMBILICAL SOUL-ANCHOR INJECTOR: the tether could not bind you. Run!', 4000);
    } else triggerEnding('captured');
  }
  // Zone taunts
  const zone = TASKS[Math.min(state.taskIndex, 8)].zone;
  if (zone !== state.lastZone || state.runTime - state.lastTaunt > 45) {
    if (state.runTime - state.lastTaunt > 18 && TAUNTS[zone]) {
      const lines = TAUNTS[zone]; audio.speak(lines[Math.floor(Math.random() * lines.length)]);
      state.lastTaunt = state.runTime;
    }
    state.lastZone = zone;
  }
}

function updateSentinels(dt) {
  for (const s of sentinels) {
    const d = Math.hypot(core.x - s.x, core.z - s.z);
    let tx, tz, speed;
    if (howard.active && d < 22 && s.stun <= 0 && !armory.cloaked) { tx = core.x; tz = core.z; speed = 5.2; }
    else {
      const [ax, az] = s.dir > 0 ? s.route.b : s.route.a; tx = ax; tz = az; speed = 2.2;
      if (Math.hypot(ax - s.x, az - s.z) < 2) s.dir *= -1;
    }
    if (s.stun > 0) { s.stun -= dt; speed = 0; }
    const dx = tx - s.x, dz = tz - s.z, L = Math.hypot(dx, dz) || 1;
    s.x += dx / L * speed * dt; s.z += dz / L * speed * dt;
    s.mesh.position.set(s.x, 0, s.z); s.mesh.rotation.y = Math.atan2(dx, dz);
    animateHuman(s.mesh, dt, speed, 0.4);
    if (howard.active && d < 1.8 && s.stun <= 0 && !armory.cloaked) {
      core.soulTetherIntegrity = Math.max(0, core.soulTetherIntegrity - 30); s.stun = 3;
      audio.thud(); flash(0.25); audio.caption('A BOUND SENTINEL GRABBED YOU — SOUL-TETHER −30%.', 3000);
    }
  }
}
function updateRivals(dt) {
  for (const r of rivals) {
    if (r.bound) { animateHuman(r.mesh, dt, 0, 0.3); continue; }
    const [tx, tz] = r.loop[r.leg], dx = tx - r.x, dz = tz - r.z, L = Math.hypot(dx, dz);
    if (L < 1.5) { r.leg = 1 - r.leg; continue; }
    const flee = state.mode === 'howard' ? Math.hypot(core.x - r.x, core.z - r.z) < 30 : howard.active && Math.hypot(howard.x - r.x, howard.z - r.z) < 30;
    if (flee) { const th = state.mode === 'howard' ? core : howard; const far = Math.hypot(r.loop[0][0] - th.x, r.loop[0][1] - th.z) > Math.hypot(r.loop[1][0] - th.x, r.loop[1][1] - th.z) ? 0 : 1; if (far !== r.leg) { r.leg = far; continue; } }
    const sp = r.speed * (flee ? 1.6 : 1);
    r.x += dx / L * sp * dt; r.z += dz / L * sp * dt;
    r.mesh.position.set(r.x, 0, r.z); r.mesh.rotation.y = Math.atan2(dx, dz);
    animateHuman(r.mesh, dt, sp, flee ? 0.9 : 0.2, { lookBack: flee });
  }
}
function updateDecoyPickups(dt) {
  for (const d of decoyPickups) {
    if (d.taken) continue;
    d.mesh.rotation.y += dt * 2; d.mesh.position.y = 1.4 + Math.sin(state.runTime * 3) * 0.2;
    if (Math.hypot(core.x - d.mesh.position.x, core.z - d.mesh.position.z) < 2.6) {
      d.taken = true; d.mesh.visible = false; state.decoys++; audio.playTone(980, 0.2, 'triangle', 0.08);
      audio.caption('DECOY TELEMETRY BEACON picked up — press F to divert Howard onto a rival runner.', 4500);
    }
  }
}

/* Play-as-Howard: a 15-minute hunt through the folded city. */
function updateHuntMode(dt, pose) {
  state.huntLeft -= dt; state.dashCd = Math.max(0, state.dashCd - dt);
  if (keys.KeyF && state.dashCd <= 0) { // 11500K Kerr singularity dash
    state.dashCd = 4; const v = 26; core.vel.x = BigInt(Math.round(-Math.sin(yaw) * v * 2 ** 32)) << 32n; core.vel.z = BigInt(Math.round(-Math.cos(yaw) * v * 2 ** 32)) << 32n;
    flash(0.25); audio.thud();
  }
  for (const r of rivals) {
    if (r.bound) continue;
    if (Math.hypot(r.x - core.x, r.z - core.z) < 1.8) {
      r.bound = true; const s2 = buildSentinel(RUNNERS[r.id]); s2.position.copy(r.mesh.position); scene.remove(r.mesh); r.mesh = s2; scene.add(s2);
      state.huntSouls++; save.afk += 100; state.earned += 100; persist(); audio.chord(220); flash(0.4);
      audio.speak(`${RUNNERS[r.id].name.split(' ')[0]}, you ran well. Now you belong to me.`);
    }
  }
  const prompt = $('prompt'); prompt.hidden = false;
  const left = Math.max(0, state.huntLeft);
  prompt.textContent = `HUNT ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} · SOULS ${state.huntSouls} · DASH ${state.dashCd > 0 ? Math.ceil(state.dashCd) + 's' : 'READY [F]'}`;
  $('progress').hidden = true;
  if (state.huntLeft <= 0) triggerEnding('hunt');
  void pose;
}

/* ============================================================================
   10. TRUTH AVE, ENDINGS
   ========================================================================== */
function updateTruthAve(dt, pose) {
  const T = atlas.truthAve;
  T.node.rotation.y += dt * 2; atlas.mats.truthAveShader.uniforms.uTime.value += dt;
  const u = atlas.mats.truthAveShader.uniforms.uOpen; u.value += ((T.open ? 1 : 0) - u.value) * Math.min(1, dt * 2);
  if (!T.open) return;
  const inside = Math.abs(core.x - T.x) < 5 && core.z < T.southZ && core.z > T.northZ;
  if (inside && !state.inTruth && !state.truthTraversed) {
    state.inTruth = true; state.truthEnteredAt = state.runTime; T.wave.visible = true; applyGear();
    audio.speak(TAUNTS['INSIDE TRUTH AVE'][0]); logEvent('TRUTH_ENTER');
  }
  if (state.inTruth) {
    const since = state.runTime - state.truthEnteredAt;
    const waveZ = T.southZ - Math.max(0, since - 3) * 6.0;
    T.wave.position.z = waveZ;
    const gap = core.z - waveZ;                       // >0 means the wave is north of you: caught
    audio.collapse(Math.max(0, 1 - Math.abs(gap) / 60));
    if (gap > -0.6 && since > 3) { state.inTruth = false; audio.collapse(0); triggerEnding('captured'); return; }
    if (core.z < T.northZ - 1) {
      state.inTruth = false; state.truthTraversed = true; T.wave.visible = false; audio.collapse(0); applyGear();
      audio.caption(state.soulSevered ? 'THROUGH THE FOLD — SLAM THE SAFE HOUSE DOOR AT HOME!' : 'THROUGH THE FOLD — GET HOME. (Your soul-receipt is still on Howard\'s ledger.)', 6000);
      logEvent('TRUTH_EXIT', { severed: state.soulSevered });
    }
  }
  if (state.truthTraversed && atlas.homeDoorPos && Math.hypot(core.x - atlas.homeDoorPos.x, core.z - atlas.homeDoorPos.z) < 2.8) {
    triggerEnding(state.soulSevered ? 'winWithSoul' : 'winWithoutSoul');
  }
  void pose;
}

async function triggerEnding(type) {
  if (state.phase !== 'running') return;
  state.phase = 'ended'; document.body.dataset.phase = 'ended';
  document.exitPointerLock?.();
  $('tuner').hidden = true; $('center-ui').hidden = true;
  logEvent('ENDING', { type });
  const tag = $('ending-tag'), title = $('ending-title'), copy = $('ending-copy');
  let script = '';
  if (type === 'winWithSoul') {
    tag.textContent = '9/9 TASKS COMPLETE // CHAIN OF CUSTODY INTACT'; tag.className = 'mono cyan';
    title.textContent = 'ESCAPED WITH YOUR SOUL'; script = SCENE_SCRIPTS.winWithSoul;
    setSoul('free'); save.escapes++; save.freeEscapes++; audio.thud(); flash(1); net.event('free');
  } else if (type === 'winWithoutSoul') {
    tag.textContent = '8/9 TASKS COMPLETE // SOUL BOUND TO HOWARD'; tag.className = 'mono gold';
    title.textContent = 'ESCAPED — SOUL LEFT BEHIND'; script = SCENE_SCRIPTS.winWithoutSoul;
    setSoul('bound'); save.escapes++; audio.thud(); net.event('escaped');
  } else if (type === 'hunt') {
    tag.textContent = 'HOWARD HUNT COMPLETE // SOULS ON THE LEDGER'; tag.className = 'mono singularity';
    title.textContent = `${state.huntSouls} SOUL${state.huntSouls === 1 ? '' : 'S'} TAKEN`; script = SCENE_SCRIPTS.huntEnd;
    document.body.classList.remove('as-howard');
  } else {
    tag.textContent = state.downed ? 'DOWNED BY THE SYNDICATE // HOWARD COLLECTED YOUR SOUL' : 'CAPTURED BY HOWARD // LEDGER SEALED'; tag.className = 'mono danger';
    title.textContent = 'YOU BELONG TO HOWARD FOREVER'; script = SCENE_SCRIPTS.captured;
    setSoul('bound'); flash(1); net.event('claimed', 0, state.capturedBy || undefined);
  }
  if (type === 'winWithSoul' || type === 'winWithoutSoul') save.best = save.best ? Math.min(save.best, state.runTime) : state.runTime;
  persist();
  copy.textContent = (type === 'captured' ? '“' + SCENE_SCRIPTS.capturedLine + '” — Howard\n\n' : '') + script;
  $('ending-stats').textContent = type === 'hunt' ? `FINAL AFROKOIN: ${save.afk} AFK (+${state.earned} this hunt) | SOULS TAKEN: ${state.huntSouls} | TIME ${fmtTime(state.runTime)}` : `FINAL AFROKOIN: ${save.afk} AFK (+${state.earned} this run) | TASKS COMPLETED: ${state.taskIndex}/9 | TIME ${fmtTime(state.runTime)} | RUNNER ${RUNNERS[state.character].name}`;
  $('btn-clip').disabled = !pickMime() || clip.n < 30; $('clip-status').textContent = pickMime() ? '' : 'This browser cannot record video clips.';
  const receipt = await sha256Hex(JSON.stringify({ type, runner: state.character, log: state.log }));
  $('ending-receipt').textContent = `RUN RECEIPT (SHA-256): ${receipt} · TRUTH AVE MANIFEST: ${state.manifest || 'NOT SEALED'} · CORE CHAIN 0x${core.stateChainHash.toString(16).padStart(8, '0')} @ TICK ${core.tick}`;
  $('ending-screen').classList.remove('hidden'); $('hud').hidden = true; $('touch').hidden = true;
  audio.updateHowardProximity(Infinity); audio.collapse(0);
  if (type === 'captured') { audio.speak(SCENE_SCRIPTS.capturedLine); setTimeout(() => state.phase === 'ended' && audio.speak(script), 6500); }
  else audio.speak(script);
  $('btn-replay-ending').onclick = () => audio.speak(script);
}

/* ============================================================================
   11. HUD, MINIMAP, EFFECTS
   ========================================================================== */
function fmtTime(s) { const m = Math.floor(s / 60); return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }
function renderTaskUI() {
  const list = $('task-list'); list.textContent = '';
  if (state.mode === 'howard') {
    for (const line of ['HOWARD HUNT — you are the Oracle of the Core', 'Catch runners: get within 1.8 m', 'SHIFT sprint · SPACE rooftop leap · F Kerr dash', 'Buildings fold around you', '+100 AFK per soul (demo credits)']) { const d = document.createElement('div'); d.textContent = line; list.append(d); }
    return;
  }
  TASKS.forEach((t, i) => {
    const div = document.createElement('div');
    let cls = i < state.taskIndex ? 'task-done' : i === state.taskIndex ? 'task-active' : '';
    if (i === 8) cls += ' task-soul';
    div.className = cls; div.textContent = `${t.title} (+${t.reward} AFK)`;
    list.append(div);
  });
}
function updateHUD() {
  const t = TASKS[Math.min(state.taskIndex, 8)];
  $('hud-zone').textContent = state.truthTraversed ? 'HOME — SAFE HOUSE DOOR' : t.zone;
  $('hud-kelvin').textContent = state.taskIndex >= 9 ? 'SOUL UNBOUND' : t.kelvin;
  $('hud-afk').textContent = `${save.afk} AFK`;
  $('hud-soul').textContent = state.soulSevered ? 'SEVERED (FREE)' : save.soul === 'bound' ? 'BOUND TO HOWARD' : (howard.active ? 'TETHERED TO HOWARD' : 'UNSEALED');
  const gear = STORE_CATALOG.filter((i) => i.kind === 'permanent' && owned(i.id)).map((i) => i.name);
  $('hud-gear').textContent = gear.join(', ') || 'STANDARD DECK';
  $('hud-items').textContent = `DECOY BEACONS ${state.decoys} [F] · JAMMERS ${save.jammers} [G]`;
  $('hud-frags').textContent = `${state.fragments}/3`;
  const A = save.armory, w = armory.equippedWeapon;
  const parts = [w ? `${w.name.split(' (')[0]} ${armory.reloadTimer > 0 ? 'RELOADING' : armory.ammoInMag + '/' + w.ballistics.magCapacity} · RESERVE ${armory.rounds(w.id)}` : 'UNARMED'];
  if (A.medkits) parts.push(`MEDKITS ${A.medkits} [H]`);
  if (A.owned.includes('kerr_phase_cloak')) parts.push(armory.cloaked ? 'CLOAKED' : armory.cloakCooldown > 0 ? `CLOAK ${Math.ceil(armory.cloakCooldown)}s` : 'CLOAK READY [X]');
  if (A.thumper) parts.push(`THUMPERS ${A.thumper} [T]`);
  if (A.syringe) parts.push(`SOUL-SHIELD ${A.syringe}`);
  if (A.coolant) parts.push(`COOLANT ${A.coolant}`);
  if (howard.shieldOff > 0) parts.push('HOWARD SHIELD DOWN');
  $('hud-weapon').textContent = parts.join(' · ');
}
const mapCtx = $('minimap').getContext('2d');
let mapFrame = 0;
function drawMinimap(pose) {
  if (++mapFrame % 3) return;
  const c = mapCtx, W = 200, R = 100, scale = 0.25; // 1 px = 4 m
  c.clearRect(0, 0, W, W); c.save();
  c.beginPath(); c.arc(R, R, R, 0, Math.PI * 2); c.clip();
  c.fillStyle = 'rgba(5,6,10,.9)'; c.fillRect(0, 0, W, W);
  c.translate(R, R); c.rotate(yaw);
  const px = pose.x, pz = pose.z;
  const toMap = (x, z) => [(x - px) * scale, (z - pz) * scale];
  for (const r of atlas.roadSegments) {
    const mx = (r.x1 + r.x2) / 2, mz = (r.z1 + r.z2) / 2;
    if (!r.arterial && Math.abs(mx - px) > 450 && Math.abs(mz - pz) > 450) continue;
    const [ax, az] = toMap(r.x1, r.z1), [bx, bz] = toMap(r.x2, r.z2);
    c.strokeStyle = r.arterial ? 'rgba(245,185,66,.55)' : 'rgba(148,163,184,.28)'; c.lineWidth = r.arterial ? Math.max(2, r.width * scale) : 1.2;
    c.beginPath(); c.moveTo(ax, az); c.lineTo(bx, bz); c.stroke();
  }
  const T = atlas.truthAve;
  if (T.open) { const [ax, az] = toMap(T.x, T.southZ), [bx, bz] = toMap(T.x, T.northZ); c.strokeStyle = '#d8b4fe'; c.lineWidth = 3; c.beginPath(); c.moveTo(ax, az); c.lineTo(bx, bz); c.stroke(); }
  const dot = (x, z, color, rad = 3, clamp = false) => {
    let [mx, mz] = toMap(x, z); const d = Math.hypot(mx, mz);
    if (d > R - 6) { if (!clamp) return; mx = mx / d * (R - 6); mz = mz / d * (R - 6); }
    c.fillStyle = color; c.beginPath(); c.arc(mx, mz, rad, 0, Math.PI * 2); c.fill();
  };
  for (const d of decoyPickups) if (!d.taken) dot(d.mesh.position.x, d.mesh.position.z, '#38e8ff', 2.5);
  for (const r of rivals) dot(r.x, r.z, r.bound ? '#a78bfa' : '#f4f6fb', 2.5);
  for (const s of sentinels) if (Math.hypot(s.x - px, s.z - pz) < 80) dot(s.x, s.z, '#a78bfa', 3);
  const tgt = currentTarget();
  if (tgt && state.mode !== 'howard') dot(tgt.x, tgt.z, '#f5b942', 5, true);
  if (howard.active && howard.dist < radarRange()) dot(howard.x, howard.z, '#ff3b5c', 5);
  for (const h of net.howards()) if (Math.hypot(h.tx - px, h.tz - pz) < radarRange() || state.mode === 'howard') dot(h.tx, h.tz, '#ff3b5c', 5);
  if (state.mode === 'howard') for (const p of net.remote.values()) if (p.role !== 'howard') dot(p.tx, p.tz, p.b ? '#a78bfa' : '#38e8ff', 3.5);
  if (transit) for (const v of transit.vehicles) dot(v.mesh.position.x, v.mesh.position.z, '#5ef29c', 2.5);
  c.restore();
  c.fillStyle = '#38e8ff'; c.beginPath(); c.moveTo(R, R - 8); c.lineTo(R - 5, R + 6); c.lineTo(R + 5, R + 6); c.closePath(); c.fill();
}
function currentTarget() {
  if (state.truthTraversed) return atlas.homeDoorPos;
  if (state.taskIndex >= 9) return { x: atlas.truthAve.x, z: atlas.truthAve.northZ };
  const p = wpPos(state.taskIndex); return { x: p.x, z: p.z };
}
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
function updateCompass(pose) {
  const t = currentTarget(); if (!t) return;
  const dx = t.x - pose.x, dz = t.z - pose.z, d = Math.hypot(dx, dz);
  const bearing = Math.atan2(dx, -dz);                     // world bearing, 0 = north (-z)
  const rel = bearing + yaw;
  $('compass-arrow').style.transform = `rotate(${rel}rad)`;
  const label = state.truthTraversed ? 'HOME DOOR' : state.taskIndex >= 9 ? 'TRUTH AVE EXIT' : `TASK ${state.taskIndex + 1}`;
  $('compass-text').textContent = `${label} · ${d.toFixed(0)} m ${DIRS[(Math.round(((bearing + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4))) % 8]}`;
}
let flashTimer = 0;
function flash(strength = 1) {
  if (reducedMotion) strength *= 0.4;
  const f = $('flash'); f.style.opacity = String(strength); f.classList.add('on');
  clearTimeout(flashTimer); flashTimer = setTimeout(() => { f.classList.remove('on'); f.style.opacity = ''; }, 60);
}

/** The pursuer the runner core feels: the city's Howard or a live player as Howard, whichever is nearer. */
function pursuer() {
  if (state.mode === 'howard') return { pos: { x: 0, y: 0, z: 1e6 }, active: false };
  const local = { pos: { x: howard.x, y: 0, z: howard.z }, vel: { x: howard.vx, y: 0, z: howard.vz }, kelvin: howard.kelvin, active: howard.active && howard.stun <= 0 && !armory.cloaked };
  const live = state.liveHoward;
  if (live && !armory.cloaked && (!local.active || live.d < Math.hypot(howard.x - core.x, howard.z - core.z))) return { pos: { x: live.h.tx, y: 0, z: live.h.tz }, vel: { x: 0, y: 0, z: 0 }, kelvin: 11500, active: true };
  return local;
}

/* ============================================================================
   12. MAIN LOOP
   ========================================================================== */
const clock = new THREE.Clock();
let introAngle = 0, hudTimer = 0;
const _bg = new THREE.Color();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (state.phase === 'replay' && clipPlayer) { clipPlayer.step(dt); return; }
  podMeshes.forEach((m, i) => { m.rotation.y += dt * (i === 8 ? 3.5 : 1.5); });
  if (transit && !(state.phase === 'running' && state.paused)) transit.update(dt);
  if (traffic && !(state.phase === 'running' && state.paused)) {
    const live = state.phase === 'running' && core;
    const px = live ? core.x : camera.position.x, pz = live ? core.z : camera.position.z;
    const threat = state.mode === 'howard' && live ? { x: core.x, z: core.z } : combat && combat.gunfireNear() && live ? { x: core.x, z: core.z } : (vehicles && vehicles.driving && Math.abs(vehicles.driving.v) > 6) ? { x: vehicles.driving.x, z: vehicles.driving.z } : howard.active ? { x: howard.x, z: howard.z } : null;
    const near = traffic.update(dt, px, pz, threat);
    if (live) core.dynamic = (transit ? transit.colliders.concat(near) : near).concat(vehicles ? vehicles.colliders() : []);
    radio.update(dt, traffic.nearestRadio(px, pz), audio.muted || state.paused || state.phase !== 'running');
    $('car-radio').classList.toggle('on', radio.visible);
    $('car-radio').classList.toggle('tap', radio.blocked && radio.on);
  }
  if (atlas.fountainWater) atlas.fountainWater.material.emissiveIntensity = 0.5 + Math.sin(t * 2) * 0.15;

  if (state.phase === 'intro' || state.phase === 'loading') {
    if (waypoints.length) {
      const h = wpPos(0); introAngle += dt * 0.12;
      const sw = Math.sin(introAngle) * 0.9;
      camera.position.set(h.x + Math.sin(sw) * 9, 2.6, h.z + 8 + Math.cos(sw) * 9);
      camera.lookAt(h.x, 1.4, h.z + 8);
      lineup.children.forEach((m, i) => animateHuman(m, dt, 0, 0.1 * i));
      if (lineup.userData.howard) tickHoward(lineup.userData.howard, t, blackbodyRGB(11500), 0.6);
      lantern.position.set(h.x, 6, h.z + 8);
    }
  } else if (state.phase === 'running' && !state.paused && core) {
    state.runTime += dt;
    core.yaw = yaw; core.pitch = pitch;
    const arrows = !state.tunerOpen; // arrow keys tune the dish while the tuner is open
    const forward = touchInput.active ? touchInput.y : (keys.KeyW || (arrows && keys.ArrowUp) ? 1 : 0) - (keys.KeyS || (arrows && keys.ArrowDown) ? 1 : 0);
    const right = touchInput.active ? touchInput.x : (keys.KeyD || (arrows && keys.ArrowRight) ? 1 : 0) - (keys.KeyA || (arrows && keys.ArrowLeft) ? 1 : 0);
    const driving = vehicles && vehicles.driving;
    if (driving) {
      const T = atlas.truthAve, extra = T.open ? [{ minX: T.x - 5.6, maxX: T.x + 5.6, minZ: T.northZ - 2, maxZ: T.southZ + 2, maxY: 8 }] : [];
      vehicles.drive(dt, { throttle: forward, steer: right, handbrake: !!keys.Space }, core.spatialIndex, (traffic ? traffic.colliders : []).concat(transit ? transit.colliders : [], extra), Math.min(howard.active ? howard.dist : Infinity, state.liveHoward ? state.liveHoward.d : Infinity));
      if (vehicles.lastImpact > 12) { hurt(Math.min(30, (vehicles.lastImpact - 12) * 2)); audio.thud(); }
      vehicles.lastImpact = 0;
      if (vehicles.stall > 0 && !state.stallNoted) { state.stallNoted = true; audio.caption("HOWARD'S 11500K FIELD KILLED YOUR ENGINE — get out and run (V).", 3500); }
      if (vehicles.stall <= 0) state.stallNoted = false;
      core.setPosition(driving.x, driving.z);
    }
    const tel = driving ? core.getHyperTelemetry() : core.step(dt, {
      forward, right,
      sprint: !!(keys.ShiftLeft || keys.ShiftRight) || touchInput.sprint,
      jumpPressed: jumpEdge, jumpHeld: !!keys.Space,
      crouch: !!(keys.KeyC || keys.ControlLeft), slide: false, grappleHeld: grappleMouse || !!keys.KeyQ || touchInput.grapple,
    }, pursuer());
    jumpEdge = false;
    const pose = tel.pose;
    // Hard landing off Cliff Drive ledges: a stumble dip.
    if (core.lastLanding > 0) { state.stumble = Math.min(0.35, core.lastLanding * 0.02); core.lastLanding = 0; audio.thud(); }
    state.stumble = Math.max(0, (state.stumble || 0) - dt * 1.2);
    if (driving) { // chase camera behind the stolen car (mouse swings it around)
      const look = driving.yaw + Math.PI + (yaw - Math.round(yaw / (Math.PI * 2)) * Math.PI * 2) * 0;
      const ang = driving.yaw + Math.PI + state.camSwing, dist = 7 + Math.abs(driving.v) * 0.08;
      const tx = driving.x + Math.sin(ang) * dist, tz = driving.z + Math.cos(ang) * dist;
      camera.position.lerp(new THREE.Vector3(tx, 2.9 + Math.abs(driving.v) * 0.02, tz), Math.min(1, dt * 6));
      camera.lookAt(driving.x + Math.sin(driving.yaw) * 4, 1.2, driving.z + Math.cos(driving.yaw) * 4);
      void look;
      const f = 70 + Math.min(14, Math.abs(driving.v) * 0.4); if (Math.abs(camera.fov - f) > 0.05) { camera.fov += (f - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
    } else {
      camera.position.set(pose.x, pose.y - state.stumble, pose.z);
      camera.rotation.set(pose.pitch - state.stumble * 0.5, pose.yaw, pose.roll);
      if (Math.abs(camera.fov - pose.fov) > 0.05) { camera.fov += (pose.fov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }
    }
    lantern.position.set(pose.x, pose.y + 2.5, pose.z);

    clip.push(dt, { x: core.x, y: core.y, z: core.z, yaw, sp: tel.biometrics.speedMps, st: tel.biometrics.stamina / tel.biometrics.staminaMax * 100, tt: tel.biometrics.soulTether,
      ha: howard.active, hx: howard.x, hz: howard.z, hd: howard.active ? howard.dist : 999, task: state.taskIndex, chain: tel.receipt.chainHashHex, street: (state.street || 'KANSAS CITY') });
    if (state.mode === 'howard') {
      updateHuntMode(dt, pose); updateSentinels(dt); updateRivals(dt);
      net.update(t, dt, { x: core.x, y: core.y, z: core.z, yaw, s: tel.biometrics.speedMps, k: 0, b: false });
      $('stamina-fill').style.width = (tel.biometrics.stamina / tel.biometrics.staminaMax * 100) + '%';
      $('stamina-val').textContent = Math.round(tel.biometrics.stamina / tel.biometrics.staminaMax * 100) + '%';
      hudTimer -= dt;
      if (hudTimer <= 0) { hudTimer = 0.2; const loc = atlas.getPlayerLocationTelemetry(pose.x, pose.z); state.street = loc.street; $('hud-street').textContent = loc.street; $('hud-gps').textContent = `${loc.lat}°N, ${Math.abs(loc.lon).toFixed(6)}°W`; $('hud-zone').textContent = 'HOWARD HUNT'; $('hud-howard-dist').textContent = 'YOU ARE HOWARD'; }
      drawMinimap(pose);
      draw(); return;
    }
    updateHoward(dt, pose);
    if (state.phase !== 'running') { draw(); return; }
    updateSentinels(dt); updateRivals(dt); updateDecoyPickups(dt);
    if (driving) {
      $('prompt').hidden = true; $('progress').hidden = true;
      const t = TASKS[state.taskIndex];
      if (t && Math.hypot(core.x - wpPos(state.taskIndex).x, core.z - wpPos(state.taskIndex).z) < 25) { $('prompt').hidden = false; $('prompt').textContent = 'GET OUT [V] — TASKS ARE DONE ON FOOT'; }
    } else updateTasks(dt, pose);
    updateTruthAve(dt, pose);
    if (state.phase !== 'running') { draw(); return; }

    // Street combat: Syndicate crews, pickups, health
    if (combat) {
      const cr = combat.update(dt, { px: core.x, py: pose.y, pz: core.z, yaw: driving ? driving.yaw + Math.PI : yaw, speed: tel.biometrics.speedMps + (driving ? Math.abs(driving.v) : 0), inCar: !!driving,
        los: hasLineOfSight, active: howard.active || state.taskIndex >= 2, safe: Math.hypot(core.x - wpPos(0).x, core.z - wpPos(0).z) < 60 || state.inTruth });
      for (const dmg of cr.hits) hurt(driving ? dmg * 0.5 : dmg);
      if (state.phase !== 'running') { draw(); return; }
      for (const k of cr.pickups) {
        if (k === 'ammo') { addAmmo(1); audio.playTone(700, 0.12, 'square', 0.05); toast('AMMO CRATE: +1 magazine for every gun you own.'); }
        else if (state.health < 100) { state.health = Math.min(100, state.health + (state.character === 'tasha' ? 50 : 35)); audio.chord(500); toast('MEDKIT: health restored.'); }
        else { save.armory.medkits = (save.armory.medkits || 0) + 1; persist(); toast('MEDKIT stowed — press H when you need it.'); }
      }
      if (state.runTime - state.lastHurt > 6 && state.health < 60) state.health = Math.min(60, state.health + 3 * dt);
    }

    // Armory: fire, ballistics, hits on Howard and sentinels
    if (state.firing && armory.equippedWeapon && !driving) {
      const kick = armory.fire();
      if (kick && kick.dry) { state.firing = false; audio.playTone(1800, 0.03, 'square', 0.03); audio.caption('Out of ammo — grab a crate or buy an Ammo Bundle (B).', 2000); }
      else if (kick) { pitch = Math.min(1.35, pitch + kick.pitch); yaw += kick.yaw; audio.playTone(armory.equippedWeapon.id === 'paseo_arc_railgun' ? 1800 : 140, 0.08, 'sawtooth', 0.07); }
    }
    const crewT = combat ? combat.targets() : [];
    const hits = armory.update(dt, tel.biometrics.speedMps, howard.active ? howard.mesh : null, core.spatialIndex, sentinels.map((q) => ({ x: q.x, z: q.z, alive: true })).concat(crewT));
    for (const h of hits) {
      if (h.target === 'howard') {
        if (h.strips) { howard.shieldOff = h.strips; audio.shatter(); audio.caption('COIL LANCE: Howard\'s 11500K singularity shield stripped for 4.5 s.', 3000); }
        const open = howard.shieldOff > 0;
        const kb = h.knockbackM * (open ? 1 : SHIELD_KNOCKBACK), st = h.stunSec * (open ? 1 : SHIELD_STUN);
        howard.x += h.dir.x * kb; howard.z += h.dir.z * kb; howard.mesh.position.set(howard.x, 0, howard.z);
        howard.stun = Math.max(howard.stun, st); audio.thud();
      } else if (h.target === 'person') {
        if (h.index < sentinels.length) sentinels[h.index].stun = Math.max(sentinels[h.index].stun, h.stunSec);
        else if (combat && combat.damage(h.index - sentinels.length, h.damage)) { save.afk += 40; state.earned += 40; persist(); toast('Syndicate shooter down. +40 AFK — they dropped ammo.'); }
      }
    }
    document.body.classList.toggle('cloaked', armory.cloaked);
    for (let i = thumpers.length - 1; i >= 0; i--) { thumpers[i].t -= dt; thumpers[i].mesh.rotation.y += dt * 6; if (thumpers[i].t <= 0) { scene.remove(thumpers[i].mesh); thumpers.splice(i, 1); } }

    // Live grid + co-op soul rescue
    net.update(t, dt, { x: core.x, y: core.y, z: core.z, yaw, s: tel.biometrics.speedMps, k: state.taskIndex, b: save.soul === 'bound' && !state.soulSevered });
    const ePressed = (!!keys.KeyE || touchInput.interact) && !state.ePrev; state.ePrev = !!keys.KeyE || touchInput.interact;
    if (save.soul !== 'bound' && $('prompt').hidden) {
      const cap = net.nearestBound(core.x, core.z);
      if (cap) { $('prompt').hidden = false; $('prompt').textContent = `PRESS [E] — BREAK ${cap.name.toUpperCase()}'S HASH-CHAIN (CO-OP SOUL RESCUE)`; if (ePressed) net.rescue(cap.id); }
    }

    // Active-task beacon
    const tgt = currentTarget();
    if (tgt) {
      const bd = Math.hypot(pose.x - tgt.x, pose.z - tgt.z);
      beam.visible = bd > 10; beam.position.set(tgt.x, 70, tgt.z);
      beam.material.opacity = Math.min(0.22, (bd - 10) / 60 * 0.22);
      const rgb = blackbodyRGB(TASKS[Math.min(state.taskIndex, 8)].k); beam.material.color.setRGB(rgb.r, rgb.g, rgb.b);
    }
    // Howard visuals: blackbody halo, aura, flickering streetlights, UV-white sky, glitch, chains
    if (howard.active) {
      const rgb = blackbodyRGB(howard.kelvin), heat = Math.max(0, Math.min(1, 1 - howard.dist / 40));
      tickHoward(howard.mesh, t, rgb, 0.35 + heat * 0.65);
      atlas.flickerLamps(howard.x, howard.z, true, t);
      const uv = Math.max(0, 1 - howard.dist / 45) * 0.55 + (state.t7Plugged && state.taskIndex === 6 ? 0.18 : 0);
      uvAmt = Math.min(0.75, uv);
      const g = howard.dist < 8 ? (1 - howard.dist / 8) * (reducedMotion ? 0.35 : 0.85) : 0;
      const gl = $('glitch'); gl.style.opacity = String(g);
      if (g > 0 && !reducedMotion) gl.style.transform = `translate(${(Math.random() - 0.5) * 12 * g}px, ${(Math.random() - 0.5) * 8 * g}px)`;
      if (howard.dist < 8) {
        chains.visible = true;
        const a = chainGeo.attributes.position, hx = howard.x, hz = howard.z;
        for (let i = 0; i < 12; i++) {
          const f0 = i / 12, f1 = (i + 1) / 12, w = Math.sin(t * 9 + i) * 0.25;
          a.setXYZ(i * 2, hx + (pose.x - hx) * f0 + w, 1.6 + (pose.y - 0.6 - 1.6) * f0, hz + (pose.z - hz) * f0);
          a.setXYZ(i * 2 + 1, hx + (pose.x - hx) * f1 - w, 1.6 + (pose.y - 0.6 - 1.6) * f1, hz + (pose.z - hz) * f1);
        }
        a.needsUpdate = true;
      } else chains.visible = false;
      $('entity-alert').hidden = !(state.runTime < (howard.alertUntil || 0) || howard.dist < 20);
    } else { $('glitch').style.opacity = '0'; chains.visible = false; uvAmt = 0; }
    // Grapple cable
    const b = tel.biometrics;
    if (b.grappleActive && b.grappleAnchor) {
      grappleLine.visible = true;
      const a = grappleLine.geometry.attributes.position;
      a.setXYZ(0, pose.x + Math.cos(pose.yaw) * 0.35, pose.y - 0.25, pose.z - Math.sin(pose.yaw) * 0.35);
      a.setXYZ(1, b.grappleAnchor.x, b.grappleAnchor.y, b.grappleAnchor.z); a.needsUpdate = true;
    } else grappleLine.visible = false;

    audio.updateHowardProximity(Math.min(howard.active ? howard.dist : Infinity, state.liveHoward ? state.liveHoward.d : Infinity), tel.relativity.dopplerShift, state.character === 'devon' ? 90 : 65);

    // Bars every frame, text every 0.2 s
    const lock = 100 - b.soulTether;
    $('stamina-fill').style.width = (b.stamina / b.staminaMax * 100) + '%';
    $('stamina-val').textContent = Math.round(b.stamina / b.staminaMax * 100) + '%';
    $('howard-fill').style.width = lock + '%';
    $('howard-val').textContent = Math.round(lock) + '%';
    $('health-fill').style.width = state.health + '%'; $('health-val').textContent = Math.round(state.health) + (save.armory.armor > 0 ? ` · ARMOR ${Math.round(save.armory.armor)}` : '');
    hudTimer -= dt;
    if (hudTimer <= 0) {
      hudTimer = 0.2;
      const loc = atlas.getPlayerLocationTelemetry(pose.x, pose.z);
      $('hud-street').textContent = loc.street; state.street = loc.street;
      $('hud-gps').textContent = `${loc.lat}°N, ${Math.abs(loc.lon).toFixed(6)}°W`;
      let hd = howard.active ? `${howard.dist.toFixed(1)} m` : 'DORMANT';
      if (state.liveHoward) hd += ` · LIVE HOWARD ${state.liveHoward.d.toFixed(0)} m`;
      if (howard.active && state.character === 'devon' && !howard.los && howard.dist < 60) hd += ' · SUB-BASS: BEHIND WALL';
      if (howard.stun > 0) hd += ' · BLINDED';
      if (howard.divert) hd += ' · DIVERTED';
      $('hud-howard-dist').textContent = hd;
      $('hud-chain').textContent = tel.receipt.chainHashHex; $('hud-tick').textContent = tel.receipt.tick;
      $('hud-dilation').textContent = tel.relativity.timeDilation.toFixed(3);
      updateHUD(); updateCompass(pose);
    }
    drawMinimap(pose);
  }
  if (state.phase !== 'running') uvAmt = 0;
  scene.fog.color.copy(cityLook.frame(camera, uvAmt));
  draw();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight); composer?.setSize(window.innerWidth, window.innerHeight);
});

/* ============================================================================
   13. BOOT: MAP KANSAS CITY, THEN OPEN THE INTRO
   ========================================================================== */
/** Light the city for the real sun over Kansas City right now: night, golden hour or day. */
function applyLight(force, date = window.__bbTime ? new Date(window.__bbTime) : new Date()) {
  const phase = cityLook.updateSun(date, force), rain = cityLook.raining;
  const day = cityLook.uniforms.uDay.value, gold = cityLook.uniforms.uGold.value;
  hemi.intensity = 0.55 + 0.55 * day + 0.25 * gold;
  hemi.color.setRGB(0.54 + 0.1 * day, 0.7, 0.97); hemi.groundColor.setRGB(0.23 + 0.06 * gold, 0.2, 0.17);
  moon.intensity = phase === 'night' ? 0.55 : 0;
  WINDOW_LIGHTS.value = phase === 'night' ? 1 : phase === 'golden' ? 0.55 : 0.12;
  renderer.toneMappingExposure = phase === 'day' ? 1.0 : 1.1;
  scene.fog.density = (phase === 'day' ? 0.0032 : phase === 'golden' ? 0.0036 : 0.0052) * (rain ? 1.5 : 1);
  lantern.intensity = phase === 'night' ? 2.2 : 0.6;
  state.lightPhase = phase;
  const hw = $('hud-weather'); if (hw && hw.dataset.base) hw.textContent = `${hw.dataset.base} · ${phase.toUpperCase()} (KC SUN)`;
}
async function boot() {
  howard.mesh = castShadows(buildHoward()); howard.mesh.visible = false; scene.add(howard.mesh);
  animate();
  const status = (s) => { $('load-status').textContent = s; };
  const live = params.get('osm') !== '0';
  const [city, weather] = await Promise.all([
    atlas.buildKansasCity(live, status),
    atlas.syncLiveKCMOWeather(),
  ]);
  waypoints = city.waypoints; baseColliders = city.colliders.slice();
  // Task 8's pod stands in the mouth between the two storefronts, just south of the arch.
  waypoints[7].worldPos = { x: atlas.truthAve.x, z: atlas.truthAve.southZ + 4 };
  waypoints[8].worldPos = { x: atlas.truthAve.x, z: waypoints[8].worldPos.z };
  // Realistic city: textured asphalt (wetter when it rains in KC), real sun, shadows, bloom.
  const asphalt = createAsphaltTextures(weather.isRaining);
  Object.assign(atlas.mats.asphalt, { map: asphalt.map, roughnessMap: asphalt.roughnessMap, roughness: weather.isRaining ? 0.75 : 0.88 });
  atlas.mats.asphalt.color.setHex(0xffffff); atlas.mats.asphalt.needsUpdate = true;
  cityLook.setWeather(weather); applyLight(true); setInterval(() => applyLight(false), 30000);
  if (!LOW) {
    atlas.worldGroup.traverse((o) => { if (o.isMesh || o.isInstancedMesh) { const m = o.material; o.receiveShadow = true; if (m !== atlas.mats.asphalt && m !== atlas.mats.sidewalk && m !== atlas.mats.parkGrass && m !== atlas.mats.laneMarking && m !== atlas.mats.laneWhite && !(m && m.isShaderMaterial)) o.castShadow = true; } });
    try {
      const fx = await import('./postfx.js');
      composer = new fx.EffectComposer(renderer);
      composer.addPass(new fx.RenderPass(scene, camera));
      composer.addPass(new fx.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.32, 0.5, 0.9));
      composer.addPass(new fx.OutputPass());
    } catch { composer = null; }
  }
  buildPods(); buildDecoys(); buildSentinels(); buildLineup();
  transit = new TransitSystem(scene);
  traffic = new CityTraffic(scene, atlas.roadSegments, { low: LOW, audio });
  combat = new StreetCombat(scene, { audio, low: LOW });
  vehicles = new VehicleSystem(scene);
  radio.setLinks([...DEFAULT_CAR_RADIO, ...(save.radioLinks || [])]);
  $('radio-links').value = (save.radioLinks || []).join('\n');
  if (live) atlas.loadBusinesses(LOW ? 90 : 240).then((n) => { if (n) { $('osm-credit').hidden = false; toast(`${n} real Kansas City businesses on the map (OpenStreetMap).`); } }).catch(() => {});
  state.phase = 'intro';
  if (atlas.osmStatus === 'live') $('osm-credit').hidden = false;
  const src = atlas.osmStatus === 'live' ? `live OpenStreetMap (${atlas.osmCount} buildings)` : 'offline KC block grid (OpenStreetMap unreachable)';
  const sunNote = { day: 'daylight', golden: 'golden hour', night: 'night' }[state.lightPhase] || '';
  const wx = weather.source === 'live' ? (weather.isRaining ? 'RAIN — wet asphalt, longer slides' : 'dry') : 'weather offline';
  status(`Kansas City mapped from ${src} · live KC weather: ${wx} · KC sun right now: ${sunNote}.`);
  $('hud-weather').dataset.base = weather.source === 'live' ? `${weather.isRaining ? 'RAIN' : 'DRY'} · FRICTION ${weather.surfaceFriction}` : 'OFFLINE';
  $('hud-weather').textContent = `${$('hud-weather').dataset.base} · ${String(state.lightPhase || '').toUpperCase()} (KC SUN)`;
  $('runner-name').value = save.callsign || '';
  $('runner-name').placeholder = 'KC_Runner_' + String(Math.floor(Math.random() * 90) + 10);
  const btn = $('btn-start'); btn.disabled = false; btn.textContent = 'ENTER KCMO GRID (AUDIO + 3D)';
  showBoundNote();
  void baseColliders;
}
boot().catch((err) => {
  console.error(err);
  $('load-status').textContent = 'The 3D engine could not start on this device: ' + (err?.message || err);
});

// Exposed for tests and the console.
window.TruthAve = { wpPos, hasLineOfSight, get combat() { return combat; }, get vehicles() { return vehicles; }, hurt, toggleCar, addAmmo, get traffic() { return traffic; }, radio, cityLook, applyLight, get composer() { return composer; }, state, howard, clip, rivals, sentinels, get transit() { return transit; }, get clipPlayer() { return clipPlayer; }, TASKS, STORE_CATALOG, armory, net, AXIOM_ARMORY_CATALOG, buyArmory, equipWeapon, throwThumper, useCloak, get core() { return core; }, atlas, scene, camera, save, completeTask, triggerEnding, startRun, resetToIntro, renderer };
