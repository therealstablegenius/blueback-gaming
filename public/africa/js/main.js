// [BUILD-COMPLETED: dedicated module split from the Africa monolith
//  (2026-12-30) so script-src 'self' authorizes it — the page CSP
//  stays strict, no inline scripts anywhere. Howard's code and data
//  are preserved verbatim inside; only import/export glue is new.]
import * as THREE from 'https://esm.sh/three@0.170.0';
import RAPIER from 'https://esm.sh/@dimforge/rapier3d-compat@0.17.3';
import { TilesRenderer } from 'https://esm.sh/3d-tiles-renderer@0.4.20';
import { GoogleCloudAuthPlugin, ReorientationPlugin, TileCompressionPlugin, TilesFadePlugin } from 'https://esm.sh/3d-tiles-renderer@0.4.20/plugins';
import { AfricaAudioEngine } from './audio.js';
import { CoopMultiplayerSystem } from './coop.js';
import { EcosystemManager } from './ecosystem.js';
import { EnvironmentWeatherSystem } from './environment.js';
import { MissionWaypointManager } from './missions.js';
import { TileHeightfieldStreamer, buildFallbackSavannaTerrain } from './terrain.js';
import { GLBAssetSwapper, TwoBoneFootIK, bindVehicleStage, buildHeliAt, buildJeepAt, buildPlaneAt, createRiggedBiped, createVehicles } from './vehicles.js';

// [BUILD-COMPLETED: boot diagnostic breadcrumb — reaching this line
//  proves main.js executed, i.e. every import resolved.]
if (window.__bootMark) window.__bootMark('module executing (imports resolved)');


// =========================================================================
// 9. MOBILE / TOUCH VIRTUAL JOYSTICK & FLIGHT-YOKE OVERLAY
// =========================================================================
class TouchControlsOverlay {
  constructor({ onInputChange, onAction }) {
    this.onInputChange = onInputChange;
    this.onAction = onAction;
    this.visible = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this._buildDOM();
  }

  _buildDOM() {
    const root = document.createElement('div');
    root.id = 'touch-overlay';
    // [REPAIR: cssText template literal restored — the paste lost its backticks]
    root.style.cssText = `position: fixed; inset: 0; pointer-events: none; z-index: 1050; display: ${this.visible ? 'block' : 'none'};`;
    // [REPAIR: innerHTML restored — the paste lost the entire template.
    //  Source: Howard's standalone TouchControlsOverlay.js on disk (same
    //  markup, same hooks), plus the v4 data-act="PING" button the v4
    //  onAction handler expects; button labels per the paste fragments:
    //  Ping, [P], [C], Enter / Exit, Down / Brake, Jump / Thrust +.]
    root.innerHTML = `
  <!-- Left Analog Stick (Move / Steer / Flight Yoke) -->
  <div id="touch-joy-base" style="
    position: fixed; bottom: 72px; left: 24px; width: 124px; height: 124px;
    border-radius: 50%; background: rgba(14, 18, 24, 0.55);
    border: 2px solid rgba(230, 184, 92, 0.55); pointer-events: auto; touch-action: none;
  ">
    <div id="touch-joy-knob" style="
      position: absolute; top: 38px; left: 38px; width: 44px; height: 44px;
      border-radius: 50%; background: rgba(230, 184, 92, 0.88);
      box-shadow: 0 4px 12px rgba(0,0,0,0.4);
    "></div>
  </div>

  <!-- Right Touch-Look Drag Zone -->
  <div id="touch-look-zone" style="
    position: fixed; top: 220px; right: 0; width: 48vw; height: 45vh;
    pointer-events: auto; touch-action: none;
  "></div>

  <!-- Bottom-Right Action Cluster -->
  <div style="
    position: fixed; bottom: 20px; right: 20px; display: flex; flex-direction: column;
    gap: 8px; pointer-events: auto;
  ">
    <div style="display: flex; gap: 8px; justify-content: flex-end;">
      <button data-act="PING" style="padding: 12px 14px; border-radius: 50%; background: #c53030;">Ping</button>
      <button data-act="PHOTO" style="padding: 12px 14px; border-radius: 50%; background: #805ad5;">[P]</button>
      <button data-act="CAM" style="padding: 12px 14px; border-radius: 50%; background: #2b3544;">[C]</button>
      <button data-act="MOUNT" style="padding: 12px 16px; border-radius: 24px; background: #d97724; font-weight: 700;">Enter / Exit</button>
    </div>
    <div style="display: flex; gap: 8px; justify-content: flex-end;">
      <button id="btn-throttle-down" style="padding: 14px 18px; border-radius: 12px; background: #2b3544;">Down / Brake</button>
      <button id="btn-throttle-up" style="padding: 14px 18px; border-radius: 12px; background: #2f855a; font-weight: 700;">Jump / Thrust +</button>
    </div>
  </div>
`;
    document.body.appendChild(root);
    this.root = root;
    const base = root.querySelector('#touch-joy-base');
    const knob = root.querySelector('#touch-joy-knob');
    const maxRadius = 40;
    const updateStick = (clientX, clientY) => {
      const rect = base.getBoundingClientRect();
      let dx = clientX - (rect.left + rect.width / 2);
      let dy = clientY - (rect.top + rect.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`; // [REPAIR: template literal restored]
      this.onInputChange({ forward: -dy / maxRadius, right: dx / maxRadius });
    };
    const resetStick = () => {
      knob.style.transform = 'translate(0px, 0px)';
      this.onInputChange({ forward: 0, right: 0 });
    };
    base.addEventListener('touchstart', (e) => { e.preventDefault(); updateStick(e.touches[0].clientX, e.touches[0].clientY); });
    base.addEventListener('touchmove', (e) => { e.preventDefault(); updateStick(e.touches[0].clientX, e.touches[0].clientY); });
    base.addEventListener('touchend', resetStick);
    base.addEventListener('touchcancel', resetStick);
    const lookZone = root.querySelector('#touch-look-zone');
    let lastTouch = null;
    lookZone.addEventListener('touchstart', (e) => { lastTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; });
    lookZone.addEventListener('touchmove', (e) => {
      if (!lastTouch) return;
      const dx = e.touches[0].clientX - lastTouch.x;
      const dy = e.touches[0].clientY - lastTouch.y;
      lastTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      this.onAction('LOOK', { dx, dy });
    });
    lookZone.addEventListener('touchend', () => { lastTouch = null; });
    const upBtn = root.querySelector('#btn-throttle-up');
    const downBtn = root.querySelector('#btn-throttle-down');
    upBtn.addEventListener('touchstart', (e) => { e.preventDefault(); this.onInputChange({ up: 1 }); });
    upBtn.addEventListener('touchend', () => this.onInputChange({ up: 0 }));
    downBtn.addEventListener('touchstart', (e) => { e.preventDefault(); this.onInputChange({ up: -1 }); });
    downBtn.addEventListener('touchend', () => this.onInputChange({ up: 0 }));
    root.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.onAction(btn.dataset.act);
      });
    });
  }

  toggle() {
    this.visible = !this.visible;
    this.root.style.display = this.visible ? 'block' : 'none';
    return this.visible;
  }
}

// =========================================================================
// 10. MINIMAP & TACTICAL RADAR RENDERER
// =========================================================================
function renderRadar(ctx, playerPos, playerYaw, ecosystem, jeepPos, planePos, peers, pings, extraPositions = []) {
  const w = 196, h = 196, cx = w / 2, cy = h / 2;
  const range = 180;
  const scale = (w * 0.46) / range;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(230, 184, 92, 0.18)';
  ctx.lineWidth = 1;
  [0.33, 0.66, 1.0].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, (w * 0.46) * r, 0, Math.PI * 2);
    ctx.stroke();
  });
  const toRadar = (worldPos) => {
    const dx = worldPos.x - playerPos.x;
    const dz = worldPos.z - playerPos.z;
    const cos = Math.cos(-playerYaw);
    const sin = Math.sin(-playerYaw);
    return {
      x: cx + (dx * cos - dz * sin) * scale,
      y: cy + (dx * sin + dz * cos) * scale
    };
  };
  ctx.strokeStyle = 'rgba(180, 145, 95, 0.55)';
  ctx.lineWidth = 3;
  for (const road of ecosystem.roads) {
    ctx.beginPath();
    road.forEach((pt, idx) => {
      const p = toRadar(pt);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }
  ctx.fillStyle = '#63b3ed';
  for (const b of ecosystem.buildings) {
    const p = toRadar(b);
    ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
  }
  ctx.fillStyle = '#f6ad55';
  for (const a of ecosystem.animals) {
    const p = toRadar(a.position);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#68d391';
  [jeepPos, planePos, ...extraPositions].forEach((vp) => {
    const p = toRadar(vp);
    ctx.fillRect(p.x - 3.5, p.y - 3.5, 7, 7);
  });
  ctx.fillStyle = '#f687b3';
  for (const peer of peers.values()) {
    const wp = new THREE.Vector3();
    peer.mesh.getWorldPosition(wp);
    const p = toRadar(wp);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tactical Co-Op Radar Pings
  const pulse = 4 + Math.sin(performance.now() * 0.008) * 2.5;
  ctx.strokeStyle = '#fc8181';
  ctx.lineWidth = 2;
  for (const ping of pings) {
    const p = toRadar(ping.position);
    ctx.beginPath();
    ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 6);
  ctx.lineTo(cx - 4.5, cy + 5);
  ctx.lineTo(cx + 4.5, cy + 5);
  ctx.closePath();
  ctx.fill();
}

// =========================================================================
// 11. MAIN SIMULATION BOOTSTRAP
// =========================================================================
// [BUILD-COMPLETED: the bootstrap runs inside startSimulation() so any
//  failing subsystem is caught and reported while the boot render loop
//  (started below, before the first await) keeps the savanna on screen —
//  crash-prevention rule 12: no single module may kill the scene.]
async function startSimulation() {
const LANDMARKS = [
  { name: 'Serengeti Plains, Tanzania', lat: -2.3333, lon: 34.8333, height: 1550 },
  { name: 'Mount Kilimanjaro, Tanzania', lat: -3.0674, lon: 37.3556, height: 5895 },
  { name: 'Victoria Island, Lagos', lat: 6.4281, lon: 3.4219, height: 18 },
  { name: 'Table Mountain, Cape Town', lat: -33.9628, lon: 18.4098, height: 1085 },
  { name: 'Pyramids of Giza, Egypt', lat: 29.9792, lon: 31.1342, height: 140 },
  { name: 'Victoria Falls, Zambia', lat: -17.9243, lon: 25.8572, height: 915 }
];

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
if (window.__bootMark) window.__bootMark('renderer created'); // [BUILD-COMPLETED: boot diagnostic breadcrumb]

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b5d6);
scene.fog = new THREE.FogExp2(0x9fc2d9, 0.00085);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.15, 15000);

const hemiLight = new THREE.HemisphereLight(0xfff5e4, 0x5c4b32, 0.95);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xffe6b8, 2.1);
sunLight.position.set(120, 220, 90);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
scene.add(sunLight);
if (window.__bootMark) window.__bootMark('scene/camera/lights up'); // [BUILD-COMPLETED: boot diagnostic breadcrumb]

// [BUILD-COMPLETED: terrain root + procedural savanna are created BEFORE
//  the physics await — they need only THREE — so the scene has something
//  real to render from the very first frame.]
const activeTerrainRoot = new THREE.Group();
scene.add(activeTerrainRoot);
const fallbackTerrain = buildFallbackSavannaTerrain(activeTerrainRoot);
if (window.__bootMark) window.__bootMark('procedural terrain built'); // [BUILD-COMPLETED: boot diagnostic breadcrumb]

// [BUILD-COMPLETED: RENDER-FIRST BOOT LOOP. Previously the render loop
//  (animate(), at the very end of this bootstrap) was gated behind two
//  top-level awaits — RAPIER.init() and the GBIF survey inside
//  populateRegion() — so a stall in either left the appended canvas
//  never painted: dark canvas, HUD up, mission panel stuck on
//  "Loading regional survey...". This lightweight loop starts painting
//  the savanna immediately and stands down the moment animate() runs.]
let mainLoopLive = false;
const bootLoopStart = performance.now();
let bootFrameMarked = false; // [BUILD-COMPLETED: diagnostic breadcrumb once-flag]
let bootRenderErrShown = false; // [BUILD-COMPLETED: render error shown once, not per frame]
(function bootRender() {
  if (mainLoopLive) return;
  requestAnimationFrame(bootRender);
  const bt = (performance.now() - bootLoopStart) / 1000;
  camera.position.set(Math.sin(bt * 0.045) * 30, 14 + Math.sin(bt * 0.1) * 1.6, Math.cos(bt * 0.045) * 30);
  camera.lookAt(0, 2, 0);
  // [BUILD-COMPLETED: a throwing render is written to the on-page
  //  diagnostics once instead of silently painting nothing forever.]
  try {
    renderer.render(scene, camera);
    if (!bootFrameMarked) { bootFrameMarked = true; if (window.__bootMark) window.__bootMark('bootRender first frame rendered OK'); }
  } catch (renderErr) {
    if (!bootRenderErrShown) { bootRenderErrShown = true; if (window.__bootError) window.__bootError('bootRender render failed: ' + (renderErr && renderErr.message ? renderErr.message : renderErr)); }
  }
})();
window.__africaSceneLive = true;

// [BUILD-COMPLETED: physics init is bounded (12 s race) and fail-soft —
//  if Rapier cannot start, the panel says so and the boot loop keeps
//  the living savanna on screen instead of a black page.]
try {
  await Promise.race([
    RAPIER.init(),
    new Promise((_, reject) => setTimeout(() => reject(new Error('RAPIER.init() timed out after 12s')), 12000))
  ]);
  if (window.__bootMark) window.__bootMark('RAPIER.init resolved'); // [BUILD-COMPLETED: boot diagnostic breadcrumb]
} catch (physErr) {
  if (window.__bootError) window.__bootError('RAPIER.init failed: ' + (physErr && physErr.message ? physErr.message : physErr)); // [BUILD-COMPLETED: boot diagnostic breadcrumb]
  console.error('[Africa] Physics engine failed to start; savanna stays live without physics.', physErr);
  const mt = document.getElementById('mission-text');
  if (mt) mt.textContent = 'Physics engine unavailable — the living savanna is on screen. Reload to retry the full simulation.';
  return;
}
const world = new RAPIER.World(new RAPIER.Vector3(0, -9.81, 0));
// [BUILD-COMPLETED: hand the scene + physics world to vehicles.js —
//  Howard's fleet builders (buildJeepAt / buildPlaneAt / buildHeliAt)
//  read those two names from shared scope; without this binding the
//  primary-heli build below throws ReferenceError and the boot dies.]
bindVehicleStage(scene, world);

let tilesRenderer = null;
function attachGoogle3DTiles(apiKey, { lat, lon, height }) {
  if (!apiKey) return;
  if (tilesRenderer) {
    activeTerrainRoot.remove(tilesRenderer.group);
    tilesRenderer.dispose();
  }
  fallbackTerrain.visible = false;
  tilesRenderer = new TilesRenderer();
  tilesRenderer.registerPlugin(new GoogleCloudAuthPlugin({ apiToken: apiKey }));
  tilesRenderer.registerPlugin(new TileCompressionPlugin());
  tilesRenderer.registerPlugin(new TilesFadePlugin());
  tilesRenderer.registerPlugin(
    new ReorientationPlugin({
      lat: THREE.MathUtils.degToRad(lat),
      lon: THREE.MathUtils.degToRad(lon),
      height
    })
  );
  tilesRenderer.setCamera(camera);
  tilesRenderer.setResolutionFromRenderer(camera, renderer);
  activeTerrainRoot.add(tilesRenderer.group);
}

const terrainStreamer = new TileHeightfieldStreamer({ physicsWorld: world, terrainGroup: activeTerrainRoot });
terrainStreamer.update(new THREE.Vector3(0, 0, 0), true);

const ranger = createRiggedBiped();
scene.add(ranger.root);
const rangerIK = new TwoBoneFootIK({ rig: ranger, terrainGroup: activeTerrainRoot, scene });
const glbSwapper = new GLBAssetSwapper();

const charBody = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 8, 0));
const charCollider = world.createCollider(RAPIER.ColliderDesc.capsule(0.65, 0.35), charBody);
const charController = world.createCharacterController(0.05);
charController.enableAutostep(0.45, 0.25, true);
charController.enableSnapToGround(0.5);

const { jeep, plane } = createVehicles(scene, world);
// [BUILD-COMPLETED: primary helicopter + fleet registry for the v5 spawner]
jeep.category = 'JEEP'; jeep.label = '4x4 Safari Jeep'; jeep.id = 'JEEP_MAIN';
plane.category = 'PLANE'; plane.label = 'STOL Bush Plane'; plane.id = 'PLANE_MAIN';
if (window.__bootMark) window.__bootMark('fleet builders: building primary heli (buildHeliAt)'); // [BUILD-COMPLETED: boot diagnostic breadcrumb — brackets the step that silently killed the boot on 2026-12-30]
const heli = buildHeliAt('HELI_MAIN', new THREE.Vector3(16, 8, -10));
if (window.__bootMark) window.__bootMark('primary heli built (fleet builders OK)'); // [BUILD-COMPLETED: boot diagnostic breadcrumb]
const spawnedFleet = [];
let craftSeq = 3;
const allCraft = () => [jeep, plane, heli, ...spawnedFleet];
const updateFleetBadge = () => {
  document.getElementById('fleet-count-badge').textContent = `Fleet: ${allCraft().length}`;
};
const envWeather = new EnvironmentWeatherSystem({ scene, sunLight, hemiLight, jeep, plane });
envWeather.vehicleLights.push(heli.lights[0]);

const ecosystem = new EcosystemManager({
  scene,
  terrainGroup: activeTerrainRoot,
  originLat: LANDMARKS[0].lat,
  originLon: LANDMARKS[0].lon
});
if (window.__bootMark) window.__bootMark('ecosystem constructed'); // [BUILD-COMPLETED: boot diagnostic breadcrumb]
// [BUILD-COMPLETED: LOCAL-FIRST POPULATE — herds, village and crowd are
//  built synchronously from built-in survey data, so missions and the
//  scene are complete at the first frame. The live GBIF survey is
//  fetched afterwards, in the background (end of this bootstrap), and
//  can only swap fresher data in — it can never gate the boot again.]
ecosystem.populateLocal(LANDMARKS[0].lat, LANDMARKS[0].lon);
if (window.__bootMark) window.__bootMark('populateLocal done (herds/village local)'); // [BUILD-COMPLETED: boot diagnostic breadcrumb]

const missions = new MissionWaypointManager({ scene, ecosystem });
if (window.__bootMark) window.__bootMark('missions constructed + first _syncUI done'); // [BUILD-COMPLETED: boot diagnostic breadcrumb — the constructor always runs _syncUI before returning (directly, or via nextMission -> _save)]
const audio = new AfricaAudioEngine();
const coop = new CoopMultiplayerSystem({ scene, jeep, plane, ecosystem, audio });

let mode = 'WALK'; // 'WALK' | 'DRIVE' | 'PASSENGER_JEEP' | 'FLY' | 'PASSENGER_PLANE' | 'HELI'
let activeCraft = null; // [BUILD-COMPLETED: set when mounted in the heli or a spawned craft]
let firstPerson = false;
let verticalVel = 0;
let camYaw = 0;
let camPitch = 0.22;
const camPos = new THREE.Vector3(0, 10, -6);
const camLook = new THREE.Vector3();
const keys = {};
const touchState = { forward: 0, right: 0, up: 0 };

const touchUI = new TouchControlsOverlay({
  onInputChange: (patch) => Object.assign(touchState, patch),
  onAction: (act, payload) => {
    if (act === 'MOUNT') toggleMount();
    if (act === 'CAM') firstPerson = !firstPerson;
    if (act === 'PHOTO') missions.tryPhotoCapture(ranger.root.position);
    if (act === 'PING') coop.spawnPing(coop.playerId, getActivePosition(), `${mode} Beacon`); // [REPAIR: template literal restored]
    if (act === 'LOOK' && payload) {
      camYaw -= payload.dx * 0.005;
      camPitch = THREE.MathUtils.clamp(camPitch + payload.dy * 0.004, -0.45, 1.15);
    }
  }
});

function getActivePosition() {
  if (activeCraft) return activeCraft.mesh.position;
  if (mode === 'DRIVE' || mode === 'PASSENGER_JEEP') return jeep.mesh.position;
  if (mode === 'FLY' || mode === 'PASSENGER_PLANE') return plane.mesh.position;
  if (mode === 'HELI') return heli.mesh.position;
  return ranger.root.position;
}

renderer.domElement.addEventListener('click', () => {
  if (!touchUI.visible) renderer.domElement.requestPointerLock();
});
window.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement) {
    camYaw -= e.movementX * 0.0022;
    camPitch = THREE.MathUtils.clamp(camPitch + e.movementY * 0.0018, -0.45, 1.15);
  }
});
window.addEventListener('keydown', (e) => {
  if (document.activeElement.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (e.code === 'KeyC') firstPerson = !firstPerson;
  if (e.code === 'KeyF') toggleMount();
  if (e.code === 'KeyP') missions.tryPhotoCapture(ranger.root.position);
  if (e.code === 'KeyG') coop.spawnPing(coop.playerId, getActivePosition(), `${mode} Marker`); // [REPAIR: template literal restored]
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function toggleMount() {
  const badge = document.getElementById('mode-badge');
  if (mode !== 'WALK') {
    const mount = activeCraft || (mode === 'DRIVE' || mode === 'PASSENGER_JEEP' ? jeep : mode === 'FLY' || mode === 'PASSENGER_PLANE' ? plane : heli);
    const exitPos = new THREE.Vector3();
    mount.sockets.socket_exit.getWorldPosition(exitPos);
    scene.attach(ranger.root);
    charBody.setNextKinematicTranslation(exitPos);
    charCollider.setEnabled(true);
    activeCraft = null;
    mode = 'WALK';
    badge.textContent = 'WALK';
    badge.style.background = '#2f855a';
    return;
  }
  const p = ranger.root.position;
  if (p.distanceTo(jeep.mesh.position) < 5.2) {
    const occupied = Boolean(coop.vehicleDrivers.JEEP);
    mode = occupied ? 'PASSENGER_JEEP' : 'DRIVE';
    charCollider.setEnabled(false);
    const seat = occupied ? jeep.sockets.socket_passenger_seat : jeep.sockets.socket_driver_seat;
    seat.add(ranger.root);
    ranger.root.position.set(0, 0, 0);
    ranger.root.rotation.set(0, 0, 0);
    badge.textContent = occupied ? 'PASSENGER (4x4)' : 'DRIVE 4x4';
    badge.style.background = '#d97724';
  } else if (p.distanceTo(plane.mesh.position) < 6.8) {
    const occupied = Boolean(coop.vehicleDrivers.PLANE);
    mode = occupied ? 'PASSENGER_PLANE' : 'FLY';
    charCollider.setEnabled(false);
    const seat = occupied ? plane.sockets.socket_passenger_seat : plane.sockets.socket_cockpit;
    seat.add(ranger.root);
    ranger.root.position.set(0, 0, 0);
    ranger.root.rotation.set(0, 0, 0);
    badge.textContent = occupied ? 'CO-PILOT (PLANE)' : 'FLY BUSH PLANE';
    badge.style.background = '#2b6cb0';
  } else {
    // [BUILD-COMPLETED: mount the helicopter or the nearest spawned craft]
    let best = null;
    let bestD = 7.2;
    for (const c of [heli, ...spawnedFleet]) {
      const d = p.distanceTo(c.mesh.position);
      if (d < bestD) { bestD = d; best = c; }
    }
    if (best) {
      activeCraft = best;
      mode = best.category === 'JEEP' ? 'DRIVE' : best.category === 'PLANE' ? 'FLY' : 'HELI';
      charCollider.setEnabled(false);
      const seat = best.sockets.socket_driver_seat || best.sockets.socket_cockpit;
      seat.add(ranger.root);
      ranger.root.position.set(0, 0, 0);
      ranger.root.rotation.set(0, 0, 0);
      badge.textContent = `PILOT: ${best.label}`;
      badge.style.background = best.category === 'JEEP' ? '#d97724' : '#2b6cb0';
    }
  }
}

// --- UI Bindings ---
const leftHud = document.getElementById('left-hud');
const toggleLeftBtn = document.getElementById('toggle-left-btn');
document.getElementById('collapse-left-btn').addEventListener('click', () => {
  leftHud.classList.add('collapsed');
  toggleLeftBtn.style.display = 'block';
});
toggleLeftBtn.addEventListener('click', () => {
  leftHud.classList.remove('collapsed');
  toggleLeftBtn.style.display = 'none';
});

const landmarkSelect = document.getElementById('landmark-select');
const latInput = document.getElementById('lat-input');
const lonInput = document.getElementById('lon-input');
LANDMARKS.forEach((lm, i) => {
  const opt = document.createElement('option');
  opt.value = i;
  opt.textContent = lm.name;
  landmarkSelect.appendChild(opt);
});
landmarkSelect.addEventListener('change', () => {
  const lm = LANDMARKS[Number(landmarkSelect.value)];
  latInput.value = lm.lat;
  lonInput.value = lm.lon;
});
document.getElementById('load-tiles-btn').addEventListener('click', () => {
  const key = document.getElementById('api-key-input').value.trim();
  const lm = LANDMARKS[Number(landmarkSelect.value)];
  attachGoogle3DTiles(key, { lat: parseFloat(latInput.value), lon: parseFloat(lonInput.value), height: lm.height });
});
document.getElementById('teleport-btn').addEventListener('click', async () => {
  const lat = parseFloat(latInput.value);
  const lon = parseFloat(lonInput.value);
  const lm = LANDMARKS[Number(landmarkSelect.value)];
  const key = document.getElementById('api-key-input').value.trim();
  if (mode !== 'WALK') toggleMount();
  charBody.setNextKinematicTranslation({ x: 0, y: 18, z: 0 });
  verticalVel = 0;
  jeep.rigidBody.setTranslation({ x: 7, y: 18, z: 6 }, true);
  jeep.rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
  plane.rigidBody.setTranslation({ x: -14, y: 18, z: 12 }, true);
  plane.rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
  heli.rigidBody.setTranslation({ x: 16, y: 18, z: -10 }, true);
  heli.rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
  if (key) attachGoogle3DTiles(key, { lat, lon, height: lm.height });
  terrainStreamer.update(new THREE.Vector3(0, 0, 0), true);
  await ecosystem.populateRegion(lat, lon);
});
const audioBtn = document.getElementById('audio-btn');
audioBtn.addEventListener('click', () => {
  const on = audio.toggle();
  audioBtn.textContent = on ? 'Audio: ON' : 'Audio: OFF';
  audioBtn.classList.toggle('active', on);
});
const touchToggleBtn = document.getElementById('touch-toggle-btn');
touchToggleBtn.classList.toggle('active', touchUI.visible);
touchToggleBtn.addEventListener('click', () => {
  const on = touchUI.toggle();
  touchToggleBtn.classList.toggle('active', on);
});

const timeSlider = document.getElementById('time-slider');
const timeLabel = document.getElementById('time-label');
timeSlider.addEventListener('input', () => {
  envWeather.timeOfDay = parseFloat(timeSlider.value);
  envWeather.autoAdvance = false;
});
const clearBtn = document.getElementById('weather-clear-btn');
const rainBtn = document.getElementById('weather-rain-btn');
clearBtn.addEventListener('click', () => {
  envWeather.setWeather('CLEAR');
  clearBtn.classList.add('active');
  rainBtn.classList.remove('active');
});
rainBtn.addEventListener('click', () => {
  envWeather.setWeather('RAIN');
  rainBtn.classList.add('active');
  clearBtn.classList.remove('active');
});

// Fleet Spawner UI (Howard's v5 paste)
document.getElementById('spawn-vehicle-btn').addEventListener('click', () => {
  const cat = document.getElementById('spawn-type-select').value;
  const locMode = document.getElementById('spawn-loc-select').value;
  const pingPos = coop.getLatestPingPosition();
  let spawnPos = getActivePosition().clone().add(new THREE.Vector3(6, 4, 6));
  if (locMode === 'PING' && pingPos) {
    spawnPos = pingPos.clone().add(new THREE.Vector3(0, 4, 0));
  }
  spawnPos.y = Math.max(spawnPos.y, ecosystem.sampleY(spawnPos.x, spawnPos.z, 0) + 3.5);
  const id = `craft_${++craftSeq}`;
  const spawned = cat === 'JEEP' ? buildJeepAt(id, spawnPos) : cat === 'PLANE' ? buildPlaneAt(id, spawnPos) : buildHeliAt(id, spawnPos);
  spawnedFleet.push(spawned);
  if (spawned.lights) envWeather.vehicleLights.push(...spawned.lights);
  updateFleetBadge();
  coop.appendLog('System', `Spawned ${spawned.label} (${spawned.id})`);
  refreshBoneTree();
});
document.getElementById('clear-fleet-btn').addEventListener('click', () => {
  if (mode !== 'WALK' && activeCraft) toggleMount();
  while (spawnedFleet.length) {
    const item = spawnedFleet.pop();
    scene.remove(item.mesh);
    world.removeRigidBody(item.rigidBody);
  }
  updateFleetBadge();
  refreshBoneTree();
});

// Rigging Inspector UI (Howard's v5 paste: SkeletonHelper + clickable tree)
let skelHelper = null;
let skelVisible = false;
let selectedNode = null;
const highlightGizmo = new THREE.AxesHelper(0.45);
highlightGizmo.visible = false;
scene.add(highlightGizmo);
function refreshBoneTree() {
  const listEl = document.getElementById('bone-tree-list');
  if (!listEl) return;
  listEl.innerHTML = '';
  const ikBones = new Set(Object.values(ranger.boneMap || {}));
  ranger.root.traverse((node) => {
    if (!node.isBone && !(node.name || '').startsWith('socket_')) return;
    const row = document.createElement('div');
    row.className = 'bone-item';
    const badge = (node.name || '').startsWith('socket_')
      ? '<span class="socket-tag">[SOCKET]</span>'
      : ikBones.has(node) ? '<span class="ik-tag">[IK]</span>' : '';
    row.innerHTML = `<span>${node.name || 'Bone'}</span>${badge}`;
    row.addEventListener('click', () => {
      selectedNode = node;
      highlightGizmo.visible = true;
    });
    listEl.appendChild(row);
  });
  const active = activeCraft || (mode === 'DRIVE' ? jeep : mode === 'FLY' ? plane : mode === 'HELI' ? heli : null);
  if (active) {
    Object.values(active.sockets).forEach((node) => {
      const row = document.createElement('div');
      row.className = 'bone-item';
      row.innerHTML = `<span>${node.name} (${active.label})</span><span class="socket-tag">[SOCKET]</span>`;
      row.addEventListener('click', () => {
        selectedNode = node;
        highlightGizmo.visible = true;
      });
      listEl.appendChild(row);
    });
  }
}
const rigDrawer = document.getElementById('rig-drawer');
document.getElementById('toggle-rig-drawer-btn').addEventListener('click', () => {
  rigDrawer.classList.toggle('open');
  refreshBoneTree();
});
const skelBtn = document.getElementById('toggle-skel-btn');
skelBtn.addEventListener('click', () => {
  skelVisible = !skelVisible;
  if (!skelHelper) {
    skelHelper = new THREE.SkeletonHelper(ranger.root);
    scene.add(skelHelper);
  }
  skelHelper.visible = skelVisible;
  skelBtn.textContent = skelVisible ? 'Skeleton Overlay: ON' : 'Skeleton Overlay: OFF';
  skelBtn.classList.toggle('active', skelVisible);
});
const ikVisBtn = document.getElementById('toggle-ik-vis-btn');
ikVisBtn.addEventListener('click', () => {
  const next = !rangerIK.showTargets;
  rangerIK.setTargetsVisible(next);
  ikVisBtn.textContent = next ? 'IK Targets: ON' : 'IK Targets: OFF';
  ikVisBtn.classList.toggle('active', next);
});
document.getElementById('load-lib-asset-btn').addEventListener('click', async () => {
  const val = document.getElementById('asset-library-select').value;
  if (!val) return;
  const [url, target] = val.split('|');
  const btn = document.getElementById('load-lib-asset-btn');
  btn.textContent = '...';
  try {
    await glbSwapper.loadFromUrl(url, target, { ranger, rangerIK, jeep, plane });
    btn.textContent = 'Loaded';
    refreshBoneTree();
  } catch (_) {
    btn.textContent = 'Err';
  }
  setTimeout(() => { btn.textContent = 'Load'; }, 1600);
});
refreshBoneTree();

const dropzone = document.getElementById('glb-dropzone');
const fileInput = document.getElementById('glb-file-input');
const handleGLBFile = async (file) => {
  if (!file) return;
  const target = document.getElementById('glb-target-select').value;
  dropzone.textContent = `Loading ${file.name}...`; // [REPAIR: template literal restored]
  await glbSwapper.loadFromFile(file, target, { ranger, rangerIK, jeep, plane });
  dropzone.textContent = `Loaded ${file.name} -> ${target}`; // [REPAIR: template literal restored]
};
dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('dragover');
  handleGLBFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener('change', (e) => handleGLBFile(e.target.files[0]));

document.getElementById('save-wp-btn').addEventListener('click', () => {
  missions.saveWaypoint(getActivePosition(), parseFloat(latInput.value), parseFloat(lonInput.value));
});
document.getElementById('next-mission-btn').addEventListener('click', () => missions.nextMission());
document.getElementById('ping-here-btn').addEventListener('click', () => {
  coop.spawnPing(coop.playerId, getActivePosition(), `${mode} Beacon`); // [REPAIR: template literal restored]
});

// Click directly on Minimap Radar to drop a tactical co-op ping at that coordinate
const radarCanvas = document.getElementById('radar-canvas');
radarCanvas.addEventListener('click', (e) => {
  const rect = radarCanvas.getBoundingClientRect();
  const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
  const nz = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  const heading = Math.atan2(camera.getWorldDirection(new THREE.Vector3()).x, camera.getWorldDirection(new THREE.Vector3()).z);
  const scale = 180 / 0.92;
  const rx = nx * scale;
  const rz = nz * scale;
  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  const ap = getActivePosition();
  const wx = ap.x + (rx * cos - rz * sin);
  const wz = ap.z + (rx * sin + rz * cos);
  const wy = ecosystem.sampleY(wx, wz, ap.y);
  coop.spawnPing(coop.playerId, new THREE.Vector3(wx, wy, wz), 'Radar Recon Ping');
});

// Co-Op Radio Text Chat & WebSocket Connect
const radioInput = document.getElementById('radio-input');
const sendRadio = () => {
  coop.sendChat(radioInput.value);
  radioInput.value = '';
};
document.getElementById('radio-send-btn').addEventListener('click', sendRadio);
radioInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendRadio(); });
document.getElementById('ws-connect-btn').addEventListener('click', () => {
  const url = document.getElementById('ws-url-input').value.trim();
  coop.connect(url, (status) => {
    document.getElementById('ws-status').textContent = status;
  });
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// =========================================================================
// 12. 60 FPS SIMULATION & RENDER LOOP
// =========================================================================
const radarCtx = radarCanvas.getContext('2d');
const telemetryEl = document.getElementById('telemetry-text');
const clock = new THREE.Clock();

function animate() {
  // [BUILD-COMPLETED: main loop is live — the boot render loop stands down.]
  mainLoopLive = true;
  window.__africaBooted = true;
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const fwdInput = ((keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0)) || touchState.forward;
  const rightInput = ((keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0)) || touchState.right;
  const upInput = ((keys['Space'] ? 1 : 0) - (keys['ControlLeft'] ? 1 : 0)) || touchState.up;
  let activePos = getActivePosition();
  let activeYaw = ranger.root.rotation.y;
  let currentSpeed = 0;

  if (mode === 'WALK') {
    const speed = keys['ShiftLeft'] ? 8.5 : 4.2;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).setY(0).normalize();
    const right = new THREE.Vector3().crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();
    const move = new THREE.Vector3()
      .addScaledVector(forward, fwdInput * speed * dt)
      .addScaledVector(right, rightInput * speed * dt);
    if (charController.computedGrounded() && upInput > 0) verticalVel = 6.2;
    else verticalVel -= 9.81 * dt;
    move.y = verticalVel * dt;
    charController.computeColliderMovement(charCollider, move);
    const corr = charController.computedMovement();
    const pos = charBody.translation();
    const next = { x: pos.x + corr.x, y: pos.y + corr.y, z: pos.z + corr.z };
    charBody.setNextKinematicTranslation(next);
    ranger.root.position.set(next.x, next.y - 1.0, next.z);
    const horizSpeed = Math.hypot(corr.x, corr.z) / Math.max(dt, 0.001);
    currentSpeed = horizSpeed;
    if (horizSpeed > 0.2) {
      ranger.root.rotation.y = Math.atan2(corr.x, corr.z);
      if (ranger.isExternalGLB && ranger.mixer) {
        if (ranger.walkAction && !ranger.walkAction.isRunning()) {
          ranger.idleAction?.fadeOut(0.2);
          ranger.walkAction.reset().fadeIn(0.2).play();
        }
      } else {
        ranger.walkPhase += dt * horizSpeed * 2.2;
        ranger.legs.left.thigh.rotation.x = Math.sin(ranger.walkPhase) * 0.55;
        ranger.legs.right.thigh.rotation.x = -Math.sin(ranger.walkPhase) * 0.55;
      }
    } else {
      if (ranger.isExternalGLB && ranger.mixer) {
        if (ranger.idleAction && !ranger.idleAction.isRunning()) {
          ranger.walkAction?.fadeOut(0.2);
          ranger.idleAction.reset().fadeIn(0.2).play();
        }
      } else {
        ranger.legs.left.thigh.rotation.x *= 0.85;
        ranger.legs.right.thigh.rotation.x *= 0.85;
      }
    }
    if (ranger.mixer) ranger.mixer.update(dt);
    rangerIK.update(dt);
    activePos = ranger.root.position;
    activeYaw = ranger.root.rotation.y;
  }

  if (mode === 'DRIVE') {
    const jc = activeCraft && activeCraft.category === 'JEEP' ? activeCraft : jeep;
    const b = jc.rigidBody;
    const q = b.rotation();
    const quat = new THREE.Quaternion(q.x, q.y, q.z, q.w);
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(quat);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(quat);
    jc.wheelOffsets.forEach((off, idx) => {
      const wp = off.clone().applyQuaternion(quat).add(b.translation());
      const hit = world.castRay(new RAPIER.Ray(wp, { x: -up.x, y: -up.y, z: -up.z }), 0.85, true);
      if (hit) {
        const comp = 0.85 - hit.timeOfImpact;
        b.applyImpulseAtPoint(up.clone().multiplyScalar(comp * 24000 * dt), wp, true);
        b.applyImpulseAtPoint(forward.clone().multiplyScalar(fwdInput * 15000 * dt), wp, true);
      }
      if (jc.wheels[idx]) jc.wheels[idx].rotation.x += fwdInput * 12 * dt;
    });
    b.applyTorqueImpulse({ x: 0, y: -rightInput * 3400 * dt, z: 0 }, true);
    const lv = b.linvel();
    currentSpeed = Math.hypot(lv.x, lv.y, lv.z);
    activePos = jc.mesh.position;
    activeYaw = new THREE.Euler().setFromQuaternion(quat, 'YXZ').y;
  }

  if (mode === 'FLY') {
    const pc = activeCraft && activeCraft.category === 'PLANE' ? activeCraft : plane;
    const b = pc.rigidBody;
    const q = b.rotation();
    const quat = new THREE.Quaternion(q.x, q.y, q.z, q.w);
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(quat);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(quat);
    const lv = b.linvel();
    currentSpeed = Math.hypot(lv.x, lv.y, lv.z);
    pc.throttle = THREE.MathUtils.clamp(pc.throttle + upInput * 0.55 * dt, 0, 1);
    const thrust = forward.clone().multiplyScalar(pc.throttle * 52000 * dt);
    const lift = up.clone().multiplyScalar(currentSpeed * currentSpeed * 15.0 * dt);
    const drag = new THREE.Vector3(-lv.x, -lv.y, -lv.z).multiplyScalar(0.32 * currentSpeed * dt);
    b.applyImpulse(thrust.add(lift).add(drag), true);
    const torque = new THREE.Vector3(
      fwdInput * 4400 * dt,
      -rightInput * 2200 * dt,
      -rightInput * 4200 * dt
    ).applyQuaternion(quat);
    b.applyTorqueImpulse(torque, true);
    activePos = pc.mesh.position;
    activeYaw = new THREE.Euler().setFromQuaternion(quat, 'YXZ').y;
  }

  // [BUILD-COMPLETED: helicopter flight — collective lift, cyclic tilt, Q/E yaw]
  if (mode === 'HELI') {
    const hc = activeCraft && activeCraft.category === 'HELI' ? activeCraft : heli;
    const b = hc.rigidBody;
    const q = b.rotation();
    const quat = new THREE.Quaternion(q.x, q.y, q.z, q.w);
    const lv = b.linvel();
    currentSpeed = Math.hypot(lv.x, lv.y, lv.z);
    hc.throttle = THREE.MathUtils.clamp(hc.throttle + upInput * 0.5 * dt, 0, 1);
    const lift = new THREE.Vector3(0, hc.throttle * 30500 * dt, 0);
    const drag = new THREE.Vector3(-lv.x, 0, -lv.z).multiplyScalar(0.22 * dt);
    b.applyImpulse(lift.add(drag), true);
    const yawInput = ((keys['KeyQ'] ? 1 : 0) - (keys['KeyE'] ? 1 : 0));
    const torque = new THREE.Vector3(
      fwdInput * 2600 * dt,
      -yawInput * 2600 * dt,
      -rightInput * 2600 * dt
    ).applyQuaternion(quat);
    b.applyTorqueImpulse(torque, true);
    activePos = hc.mesh.position;
    activeYaw = new THREE.Euler().setFromQuaternion(quat, 'YXZ').y;
  }

  if (mode === 'PASSENGER_JEEP' || mode === 'PASSENGER_PLANE') {
    const v = mode === 'PASSENGER_JEEP' ? jeep : plane;
    const lv = v.rigidBody.linvel();
    currentSpeed = Math.hypot(lv.x, lv.y, lv.z);
    activePos = v.mesh.position;
    activeYaw = v.mesh.rotation.y;
  }

  allCraft().forEach((v) => {
    const p = v.rigidBody.translation();
    const r = v.rigidBody.rotation();
    v.mesh.position.set(p.x, p.y, p.z);
    v.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    if (v.propeller) v.propeller.rotation.z += dt * (8 + (v.throttle || 0) * 55);
    if (v.mainRotor) {
      v.mainRotor.rotation.y += dt * (2 + (v.throttle || 0) * 42);
      if (v.tailRotor) v.tailRotor.rotation.x += dt * (2 + (v.throttle || 0) * 42);
    }
  });

  terrainStreamer.update(activePos);
  world.step();
  if (tilesRenderer) {
    camera.updateMatrixWorld();
    tilesRenderer.update();
  }
  if (selectedNode && highlightGizmo.visible) {
    const wp = new THREE.Vector3();
    const wq = new THREE.Quaternion();
    selectedNode.getWorldPosition(wp);
    selectedNode.getWorldQuaternion(wq);
    highlightGizmo.position.copy(wp);
    highlightGizmo.quaternion.copy(wq);
    document.getElementById('bone-inspector-readout').textContent =
      `${selectedNode.name}: (${wp.x.toFixed(2)}, ${wp.y.toFixed(2)}, ${wp.z.toFixed(2)})`;
  }
  ecosystem.update(dt, activePos, coop.isHerdHost());
  envWeather.update(dt, activePos);
  missions.update(dt, activePos, mode === 'HELI' ? 'FLY' : mode, currentSpeed);
  coop.update(dt, { mode, playerPos: activePos, playerYaw: activeYaw });
  audio.update(dt, { mode, speed: currentSpeed, altitude: activePos.y, throttle: mode === 'HELI' ? (activeCraft || heli).throttle : mode === 'FLY' ? (activeCraft || plane).throttle : plane.throttle });

  const hrs = Math.floor(envWeather.timeOfDay);
  const mins = Math.floor((envWeather.timeOfDay % 1) * 60);
  timeLabel.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`; // [REPAIR: template literal restored]
  if (envWeather.autoAdvance) timeSlider.value = envWeather.timeOfDay;

  // Multi-Mode Camera Rig
  const targetPivot = new THREE.Vector3();
  const targetQuat = new THREE.Quaternion();
  const offset = new THREE.Vector3();
  const lookOff = new THREE.Vector3();
  if (mode === 'WALK') {
    ranger.root.getWorldPosition(targetPivot);
    const orbit = new THREE.Quaternion().setFromEuler(new THREE.Euler(camPitch, camYaw, 0, 'YXZ'));
    if (firstPerson) {
      offset.set(0, 1.65, 0.15);
      lookOff.set(0, 1.6, 10).applyQuaternion(orbit);
    } else {
      offset.set(0.55, 1.75, -3.8).applyQuaternion(orbit);
      lookOff.set(0.3, 1.4, 4.0).applyQuaternion(orbit);
    }
  } else if (mode === 'DRIVE' || mode === 'PASSENGER_JEEP') {
    jeep.mesh.getWorldPosition(targetPivot);
    jeep.mesh.getWorldQuaternion(targetQuat);
    const seatX = mode === 'PASSENGER_JEEP' ? 0.45 : -0.45;
    offset.copy(firstPerson ? new THREE.Vector3(seatX, 1.52, 0.25) : new THREE.Vector3(0, 2.7, -6.8)).applyQuaternion(targetQuat);
    lookOff.copy(firstPerson ? new THREE.Vector3(seatX, 1.45, 12) : new THREE.Vector3(0, 1.3, 6.0)).applyQuaternion(targetQuat);
  } else if (mode === 'HELI') {
    const hc = activeCraft && activeCraft.category === 'HELI' ? activeCraft : heli;
    hc.mesh.getWorldPosition(targetPivot);
    hc.mesh.getWorldQuaternion(targetQuat);
    const seatX = -0.4;
    offset.copy(firstPerson ? new THREE.Vector3(seatX, 1.55, 1.05) : new THREE.Vector3(0, 3.4, -11.5)).applyQuaternion(targetQuat);
    lookOff.copy(firstPerson ? new THREE.Vector3(seatX, 1.45, 22) : new THREE.Vector3(0, 1.2, 12)).applyQuaternion(targetQuat);
  } else {
    const pc = activeCraft && activeCraft.category === 'PLANE' ? activeCraft : plane;
    pc.mesh.getWorldPosition(targetPivot);
    pc.mesh.getWorldQuaternion(targetQuat);
    const seatX = mode === 'PASSENGER_PLANE' ? 0.32 : -0.32; // pc selected above
    const eul = new THREE.Euler().setFromQuaternion(targetQuat, 'YXZ');
    const hQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(eul.x * 0.35, eul.y, 0, 'YXZ'));
    offset.copy(firstPerson ? new THREE.Vector3(seatX, 1.62, 0.72) : new THREE.Vector3(0, 3.8, -13.5)).applyQuaternion(firstPerson ? targetQuat : hQuat);
    lookOff.copy(firstPerson ? new THREE.Vector3(seatX, 1.55, 25) : new THREE.Vector3(0, 1.2, 14)).applyQuaternion(firstPerson ? targetQuat : hQuat);
  }
  const alpha = 1 - Math.exp(-12 * dt);
  camPos.lerp(targetPivot.clone().add(offset), alpha);
  camLook.lerp(targetPivot.clone().add(lookOff), alpha);
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  const heading = Math.atan2(camera.getWorldDirection(new THREE.Vector3()).x, camera.getWorldDirection(new THREE.Vector3()).z);
  renderRadar(radarCtx, activePos, heading, ecosystem, jeep.mesh.position, plane.mesh.position, coop.peers, coop.pings, [heli.mesh.position, ...spawnedFleet.map((c) => c.mesh.position)]);
  telemetryEl.textContent = `Speed: ${(currentSpeed * 3.6).toFixed(1)} km/h | Alt: ${activePos.y.toFixed(1)} m | Co-Op Peers: ${coop.peers.size}`; // [REPAIR: template literal restored]
  renderer.render(scene, camera);
  // [BUILD-COMPLETED: boot diagnostic breadcrumb — first full animate frame completed]
  if (!window.__africaAnimateMarked) { window.__africaAnimateMarked = true; if (window.__bootMark) window.__bootMark('animate() first frame completed'); }
}
animate();

// [BUILD-COMPLETED: BACKGROUND LIVE SURVEY — fired only after the main
//  loop is running. populateRegion() is internally bounded (6 s abort +
//  race), rebuilds herds/village from GBIF data on success, and on any
//  failure the local data simply stays; either way the mission panel is
//  refreshed so it names the survey source. A mission that was generated
//  fresh this boot as the no-animals fallback is upgraded once herds
//  exist; a restored (saved) mission is never touched.]
ecosystem.populateRegion(LANDMARKS[0].lat, LANDMARKS[0].lon)
  .then(() => {
    if (missions.createdFreshMission && missions.state.activeMission && missions.state.activeMission.type === 'BUSH_LANDING' && ecosystem.animals.length > 0) {
      missions.nextMission();
    } else {
      missions._syncUI();
    }
  })
  .catch((surveyErr) => {
    console.warn('[Africa] Live survey refresh failed; local survey data stays.', surveyErr);
    missions._syncUI();
  });
}
startSimulation().catch((err) => {
  // [BUILD-COMPLETED: last-resort fail-soft — a bootstrap error is logged
  //  and named in the panel; the boot render loop keeps the savanna live.]
  console.error('[Africa] Bootstrap error — savanna stays live, systems degraded:', err);
  const mt = document.getElementById('mission-text');
  if (mt && !window.__africaBooted) mt.textContent = 'Some systems failed to start — the savanna is live; reload to retry the full simulation.';
});
