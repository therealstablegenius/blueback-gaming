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
import { seatRanger } from './fleet-models.js';
import { MissionWaypointManager } from './missions.js';
import { TileHeightfieldStreamer, buildFallbackSavannaTerrain, terrainHeightAt, loadRealTerrainTiles, dropRealTerrain, groundLimit } from './terrain.js';
import { createTruthPlayer } from './player.js';
import { COUNTRIES, LANDMARKS, REGIONS } from './places.js';
import { buildCity, loadStreets } from './city.js';
import { openGarage, mph, rideNote } from './rides.js';
import { GLBAssetSwapper, TwoBoneFootIK, bindVehicleStage, buildHeliAt, buildJeepAt, buildPlaneAt, createRiggedBiped, createVehicles } from './vehicles.js';

// [BUILD-COMPLETED: boot diagnostic breadcrumb — reaching this line
//  proves main.js executed, i.e. every import resolved.]
if (window.__bootMark) window.__bootMark('module executing (imports resolved)');


// =========================================================================
// 9. MOBILE / TOUCH VIRTUAL JOYSTICK & FLIGHT-YOKE OVERLAY
// =========================================================================
// [BUILD-COMPLETED — TOUCH REWRITE (2026-12-30, Howard: "the controls
//  dont work" on his phone). What was wrong with the shipped overlay:
//   1. It bound ONLY legacy touch events (touchstart/touchmove) with no
//      pointer capture — the input layer every modern phone browser
//      handles worst, and a finger sliding off the stick base lost the
//      stick mid-move.
//   2. Its "look zone" was a fixed invisible slab (top:220px, right:0,
//      48vw x 45vh, pointer-events:auto) sitting ON TOP of the right
//      HUD — every mission / radio / ping button under it was dead to
//      touch. The panels themselves were not broken; the overlay was
//      eating them.
//   3. The canvas itself had NO touch handling at all — dragging the
//      scene (the natural gesture) did nothing.
//   4. There was no Sprint input and no helicopter yaw input on touch
//      (Shift / Q / E had no equivalents), so whole control axes were
//      missing on a phone.
//  This rewrite keeps the class name and the constructor contract
//  (onInputChange / onAction into the SAME unified input state the
//  keyboard writes) and rebuilds the mechanics on Pointer Events with
//  setPointerCapture: joystick with capture, look-drag bound to the
//  WebGL canvas itself (panel touches are never intercepted — the
//  handler only engages when the pointer lands on the canvas), hold
//  buttons for Sprint / throttle, tap buttons for Enter-Exit / Photo /
//  Ping / Camera, and a heli cluster (yaw + collective) that appears
//  only in HELI mode via setMode().]
class TouchControlsOverlay {
  constructor({ onInputChange, onAction }) {
    this.onInputChange = onInputChange;
    this.onAction = onAction;
    this.visible = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.mode = 'WALK';
    this._buildDOM();
  }

  _buildDOM() {
    const root = document.createElement('div');
    root.id = 'touch-overlay';
    root.style.cssText = `position: fixed; inset: 0; pointer-events: none; z-index: 1050; display: ${this.visible ? 'block' : 'none'};`;
    root.innerHTML = `
  <div id="touch-joy-base" style="
    position: fixed; bottom: 92px; left: 20px; width: 124px; height: 124px;
    border-radius: 50%; background: rgba(14, 18, 24, 0.55);
    border: 2px solid rgba(230, 184, 92, 0.55); pointer-events: auto; touch-action: none;
  ">
    <div id="touch-joy-knob" style="
      position: absolute; top: 38px; left: 38px; width: 44px; height: 44px;
      border-radius: 50%; background: rgba(230, 184, 92, 0.88);
      box-shadow: 0 4px 12px rgba(0,0,0,0.4); pointer-events: none;
    "></div>
  </div>

  <div id="touch-heli-cluster" style="
    position: fixed; bottom: 196px; right: 20px; display: none; gap: 8px; pointer-events: auto;
  ">
    <button data-hold="yaw-left" style="padding: 13px 16px; border-radius: 12px; background: #2b3544; touch-action: none;">Yaw &#9664;</button>
    <button data-hold="yaw-right" style="padding: 13px 16px; border-radius: 12px; background: #2b3544; touch-action: none;">Yaw &#9654;</button>
  </div>

  <div style="
    position: fixed; bottom: 20px; right: 20px; display: flex; flex-direction: column;
    gap: 8px; pointer-events: auto;
  ">
    <div style="display: flex; gap: 8px; justify-content: flex-end;">
      <button data-act="PING" style="padding: 12px 14px; border-radius: 50%; background: #c53030; touch-action: none;">Ping</button>
      <button data-hold="grapple" data-foot style="padding: 12px 14px; border-radius: 24px; background: #805ad5; touch-action: none;">Grapple</button>
      <button data-act="CAM" style="padding: 12px 14px; border-radius: 50%; background: #2b3544; touch-action: none;">View</button>
      <button data-hold="sprint" style="padding: 12px 14px; border-radius: 24px; background: #2b6cb0; font-weight: 700; touch-action: none;">Sprint</button>
    </div>
    <div style="display: flex; gap: 8px; justify-content: flex-end;">
      <button data-act="MOUNT" style="padding: 12px 16px; border-radius: 24px; background: #d97724; font-weight: 700; touch-action: none;">Enter / Exit</button>
    </div>
    <div style="display: flex; gap: 8px; justify-content: flex-end;">
      <button data-hold="down" style="padding: 14px 18px; border-radius: 12px; background: #2b3544; touch-action: none;">Slide / Brake</button>
      <button data-hold="up" style="padding: 14px 18px; border-radius: 12px; background: #2f855a; font-weight: 700; touch-action: none;">Jump / Thrust +</button>
    </div>
  </div>
`;
    document.body.appendChild(root);
    this.root = root;
    this.heliCluster = root.querySelector('#touch-heli-cluster');

    // --- Joystick (pointer capture: the stick keeps the finger even
    //     when it slides off the base) ---
    const base = root.querySelector('#touch-joy-base');
    const knob = root.querySelector('#touch-joy-knob');
    const maxRadius = 40;
    let joyPointer = null;
    const updateStick = (clientX, clientY) => {
      const rect = base.getBoundingClientRect();
      let dx = clientX - (rect.left + rect.width / 2);
      let dy = clientY - (rect.top + rect.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.onInputChange({ forward: -dy / maxRadius, right: dx / maxRadius });
    };
    const resetStick = () => {
      joyPointer = null;
      knob.style.transform = 'translate(0px, 0px)';
      this.onInputChange({ forward: 0, right: 0 });
    };
    base.addEventListener('pointerdown', (e) => {
      joyPointer = e.pointerId;
      base.setPointerCapture(e.pointerId);
      e.preventDefault();
      updateStick(e.clientX, e.clientY);
    });
    base.addEventListener('pointermove', (e) => {
      if (e.pointerId === joyPointer) updateStick(e.clientX, e.clientY);
    });
    base.addEventListener('pointerup', (e) => { if (e.pointerId === joyPointer) resetStick(); });
    base.addEventListener('pointercancel', (e) => { if (e.pointerId === joyPointer) resetStick(); });

    // --- Look-drag on the WebGL canvas itself. The handler engages
    //     ONLY when the pointer lands on the render canvas (no id —
    //     the radar canvas has one and lives inside a panel), so panel
    //     buttons are never intercepted again. ---
    let lookPointer = null;
    let lastLook = null;
    document.addEventListener('pointerdown', (e) => {
      if (!this.visible || lookPointer !== null) return;
      const t = e.target;
      if (t && t.tagName === 'CANVAS' && !t.id) {
        lookPointer = e.pointerId;
        lastLook = { x: e.clientX, y: e.clientY };
      }
    });
    document.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lookPointer || !lastLook) return;
      const dx = e.clientX - lastLook.x;
      const dy = e.clientY - lastLook.y;
      lastLook = { x: e.clientX, y: e.clientY };
      this.onAction('LOOK', { dx, dy });
    });
    const endLook = (e) => { if (e.pointerId === lookPointer) { lookPointer = null; lastLook = null; } };
    document.addEventListener('pointerup', endLook);
    document.addEventListener('pointercancel', endLook);

    // --- Hold + tap buttons (pointer events, capture per button) ---
    const bindHold = (el, down, up) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch (_) { /* capture is best-effort */ }
        down();
      });
      const release = () => up();
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('lostpointercapture', release);
    };
    root.querySelectorAll('[data-hold]').forEach((btn) => {
      const kind = btn.dataset.hold;
      if (kind === 'up') bindHold(btn, () => this.onInputChange({ up: 1 }), () => this.onInputChange({ up: 0 }));
      if (kind === 'down') bindHold(btn, () => this.onInputChange({ up: -1 }), () => this.onInputChange({ up: 0 }));
      if (kind === 'sprint') bindHold(btn, () => this.onInputChange({ sprint: 1 }), () => this.onInputChange({ sprint: 0 }));
      if (kind === 'grapple') bindHold(btn, () => this.onInputChange({ grapple: 1 }), () => this.onInputChange({ grapple: 0 }));
      if (kind === 'yaw-left') bindHold(btn, () => this.onInputChange({ yaw: 1 }), () => this.onInputChange({ yaw: 0 }));
      if (kind === 'yaw-right') bindHold(btn, () => this.onInputChange({ yaw: -1 }), () => this.onInputChange({ yaw: 0 }));
    });
    root.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.onAction(btn.dataset.act);
      });
    });
  }

  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.root.querySelectorAll('[data-foot]').forEach((b) => { b.style.display = mode === 'WALK' ? '' : 'none'; });
    if (this.heliCluster) this.heliCluster.style.display = mode === 'HELI' ? 'flex' : 'none';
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
let here = LANDMARKS[0]; // where you are: a landmark or a country (places.js)

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
// [BUILD-COMPLETED — D3 RENDER QUALITY: capability-gated resolution.
//  'std' is the shipped default (min(devicePixelRatio, 2)); 'high'
//  raises the cap; '4k' targets a 3840-px long edge where the hardware
//  offers it (on a desktop with a 1920 CSS-px window that is a true 4K
//  drawing buffer; on a phone it is capped at 3x so the frame rate is
//  not cratered — "4K where possible", chosen by the player in the
//  panel, never hard-forced).]
let renderQuality = 'std';
function applyRenderQuality(q) {
  renderQuality = q;
  const dpr = window.devicePixelRatio || 1;
  const iw = Math.max(1, window.innerWidth);
  const ih = Math.max(1, window.innerHeight);
  let pr = Math.min(dpr, 2);
  if (q === 'high') pr = Math.min(dpr, 2.5);
  if (q === '4k') {
    // [BUILD-COMPLETED 2026-12-31 — 4K TIER hardened to Howard's spec
    //  ("4k tier", desktop/TV first, phones protected): honor
    //  devicePixelRatio and hard-cap the drawing buffer at a true
    //  3840x2160 — supersample up toward 4K but never past it on
    //  either axis (the previous formula ignored dpr and could push
    //  height past 2160 on squarer windows). On phone-class viewports
    //  (<=640 CSS px, this build's own phone breakpoint) '4k' falls
    //  back to the shipped 'std' caps — and the option is disabled in
    //  the select at wiring time below — so the phone default and
    //  phone experience are exactly the shipped behavior.]
    if (iw <= 640) {
      pr = Math.min(dpr, 2);
    } else {
      const capW = 3840 / iw;
      const capH = 2160 / ih;
      const target = Math.max(dpr, Math.min(capW, capH));
      pr = Math.min(target, capW, capH, 3);
    }
  }
  renderer.setPixelRatio(Math.max(1, pr));
  renderer.setSize(window.innerWidth, window.innerHeight);
}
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
let tilesKey = ''; // only ever set by pressing Stream; whatever sits in the box is never used on its own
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

// [BUILD-COMPLETED: GTA PLAYER (player.js — the NUMBER ONE FAN rig).
//  Default WALK controller from this build on. The legacy Rapier
//  character-controller walk above stays in code, unselected — flip
//  USE_GTA_PLAYER to false and the old path runs exactly as before.
//  The player module owns walk movement + ground-following; main.js
//  mirrors its position into charBody and ranger.root every frame so
//  mount ranges, missions, co-op and photo capture read the position
//  they have always read.]
const USE_GTA_PLAYER = true;
const playerCtl = createTruthPlayer({ heightAt: (x, z) => terrainHeightAt(x, z), limit: groundLimit }); // Truth Ave's physics (truth-physics.js)
playerCtl.teleportTo(0, 0);
scene.add(playerCtl.root);
if (window.__bootMark) window.__bootMark('Truth Ave player physics ready');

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
  originLon: LANDMARKS[0].lon,
  heightAt: (x, z) => (tilesRenderer ? null : terrainHeightAt(x, z)) // instant; only Google's tiles need a ray
});
if (window.__bootMark) window.__bootMark('ecosystem constructed'); // [BUILD-COMPLETED: boot diagnostic breadcrumb]
// [BUILD-COMPLETED: LOCAL-FIRST POPULATE — herds, village and crowd are
//  built synchronously from built-in survey data, so missions and the
//  scene are complete at the first frame. The live GBIF survey is
//  fetched afterwards, in the background (end of this bootstrap), and
//  can only swap fresher data in — it can never gate the boot again.]
ecosystem.populateLocal(LANDMARKS[0].lat, LANDMARKS[0].lon);
if (window.__bootMark) window.__bootMark('populateLocal done (herds/village local)'); // [BUILD-COMPLETED: boot diagnostic breadcrumb]

const missions = new MissionWaypointManager({ scene, ecosystem, enabled: false });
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
const _posePos = new THREE.Vector3();
const _poseLook = new THREE.Vector3();
const keys = {};
const touchState = { forward: 0, right: 0, up: 0, sprint: 0, yaw: 0, grapple: 0 };

const touchUI = new TouchControlsOverlay({
  onInputChange: (patch) => Object.assign(touchState, patch),
  onAction: (act, payload) => {
    if (act === 'MOUNT') toggleMount();
    if (act === 'CAM') firstPerson = !firstPerson;
    if (act === 'PING') coop.spawnPing(coop.playerId, getActivePosition(), `${mode} Beacon`); // [REPAIR: template literal restored]
    if (act === 'LOOK' && payload) {
      camYaw -= payload.dx * 0.005;
      camPitch = THREE.MathUtils.clamp(camPitch + payload.dy * 0.004, -0.45, 1.15);
    }
  }
});

function getActivePosition() {
  if (mode === 'RIDE') return ranger.root.position; // kept on the ride every frame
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
  if (document.activeElement.tagName === 'INPUT' || tripDialog.open) return;
  if (e.code === 'Space') e.preventDefault(); // never press a focused button by jumping
  keys[e.code] = true;
  // On foot C crouches and slides, as on Truth Ave; X changes the camera anywhere.
  if (e.code === 'KeyX' || (e.code === 'KeyC' && mode !== 'WALK')) firstPerson = !firstPerson;
  if (e.code === 'KeyT') openTrip();
  if (e.code === 'KeyF') toggleMount();
  if (e.code === 'KeyG') coop.spawnPing(coop.playerId, getActivePosition(), `${mode} Marker`); // [REPAIR: template literal restored]
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
// [BUILD-COMPLETED — FOLLOW-UP REPAIR (2026-12-30, Finding 2): a key
//  held when the window loses focus (a device takeover mid-drive did
//  exactly this in the gameplay test) never receives its keyup, so it
//  latched ON and the craft kept driving under "no input" — and S
//  then only neutralised the latched W instead of braking. Blur now
//  clears every held key and the touch state.]
window.addEventListener('blur', () => {
  for (const k of Object.keys(keys)) keys[k] = false;
  Object.assign(touchState, { forward: 0, right: 0, up: 0, sprint: 0, yaw: 0, grapple: 0 });
});

function toggleMount() {
  const badge = document.getElementById('mode-badge');
  if (mode === 'RIDE') { // out of the driver's side; the ride stays where you parked it
    const d = garage.drive.state; garage.stop();
    mode = 'WALK'; charCollider.setEnabled(true); playerCtl.teleportTo(d.x + Math.cos(d.yaw) * 1.9, d.z - Math.sin(d.yaw) * 1.9);
    badge.textContent = 'WALK'; badge.style.background = '#2f855a'; return;
  }
  if (mode !== 'WALK') {
    const mount = activeCraft || (mode === 'DRIVE' || mode === 'PASSENGER_JEEP' ? jeep : mode === 'FLY' || mode === 'PASSENGER_PLANE' ? plane : heli);
    const exitPos = new THREE.Vector3();
    mount.sockets.socket_exit.getWorldPosition(exitPos);
    scene.attach(ranger.root);
    charBody.setNextKinematicTranslation(exitPos);
    if (USE_GTA_PLAYER) playerCtl.teleportTo(exitPos.x, exitPos.z);
    charCollider.setEnabled(true);
    activeCraft = null;
    mode = 'WALK';
    badge.textContent = 'WALK';
    badge.style.background = '#2f855a';
    return;
  }
  const p = ranger.root.position;
  if (garage && garage.parked && Math.hypot(garage.drive.state.x - p.x, garage.drive.state.z - p.z) < 5) { getInRide(); return; }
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
    if (best) mountCraft(best);
  }
}
function mountCraft(best) {
  const badge = document.getElementById('mode-badge');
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

// [BUILD-COMPLETED — PHONE LAYOUT (Defect 1): the right panel gets the
//  same collapse pattern as the left, and on phone-width screens the
//  left drawer starts closed so the scene and the touch controls own
//  the screen; both panels reopen from their floating buttons.]
const rightHud = document.getElementById('right-hud');
const toggleRightBtn = document.getElementById('toggle-right-btn');
document.getElementById('collapse-right-btn').addEventListener('click', () => {
  rightHud.classList.add('collapsed');
  toggleRightBtn.style.display = 'block';
});
toggleRightBtn.addEventListener('click', () => {
  rightHud.classList.remove('collapsed');
  toggleRightBtn.style.display = 'none';
});
// A phone either way up: only the controller stays on screen, everything else is pulled up when needed.
if (window.innerWidth <= 640 || window.innerHeight <= 500) {
  leftHud.classList.add('collapsed'); toggleLeftBtn.style.display = 'block';
  rightHud.classList.add('collapsed'); toggleRightBtn.style.display = 'block';
}

// [BUILD-COMPLETED — D3: render quality + overlay toggles, wired to the
//  section-7 controls in the panel. Overlays default ON (mission
//  beacon, boot diagnostics); each stays individually toggleable.]
const qualitySelect = document.getElementById('quality-select');
qualitySelect.addEventListener('change', () => applyRenderQuality(qualitySelect.value));
// [BUILD-COMPLETED 2026-12-31 — the 4K tier is desktop/TV-class only:
//  on a phone-class viewport the option is disabled so it is never
//  offered there; the shipped phone default ('std') is untouched.]
if (window.innerWidth <= 640) {
  const opt4k = qualitySelect.querySelector('option[value="4k"]');
  if (opt4k) opt4k.disabled = true;
}
const diagToggleBtn = document.getElementById('diag-toggle-btn');
diagToggleBtn.addEventListener('click', () => {
  const el = document.getElementById('boot-diag');
  if (!el) return;
  const show = el.style.display === 'none';
  el.style.display = show ? 'block' : 'none';
  diagToggleBtn.classList.toggle('active', show);
  diagToggleBtn.textContent = show ? 'Diag: ON' : 'Diag: OFF';
});
const latInput = document.getElementById('lat-input');
const lonInput = document.getElementById('lon-input');
document.getElementById('load-tiles-btn').addEventListener('click', () => {
  tilesKey = document.getElementById('api-key-input').value.trim();
  attachGoogle3DTiles(tilesKey, { lat: parseFloat(latInput.value), lon: parseFloat(lonInput.value), height: here.height || 50 });
});
document.getElementById('teleport-btn').addEventListener('click', () => {
  const lat = parseFloat(latInput.value), lon = parseFloat(lonInput.value);
  if (!(Math.abs(lat) <= 85 && Math.abs(lon) <= 180)) { say('That is not a place on the map. Check the two numbers.'); return; }
  travelTo({ key: 'custom', name: `${lat.toFixed(3)}, ${lon.toFixed(3)}`, city: '', lat, lon, height: 50, streets: '' });
});

// =========================================================================
// START A TRIP (Howard, 2027-01-01): "Car selection should be like the living
// map and country selection as well." The same panel as Kansas City 3D: your
// ride on top, where to go below, and the one you picked in gold.
// =========================================================================
const tripDialog = document.getElementById('trip');
const sayEl = document.getElementById('say');
let sayTimer = 0;
function say(text, hold = 6000) { sayEl.textContent = text; sayEl.hidden = false; clearTimeout(sayTimer); if (hold) sayTimer = setTimeout(() => { sayEl.hidden = true; }, hold); }
function openTrip() {
  if (tripDialog.open) return;
  if (document.pointerLockElement) document.exitPointerLock();
  for (const k of Object.keys(keys)) keys[k] = false;
  Object.assign(touchState, { forward: 0, right: 0, up: 0, sprint: 0, yaw: 0, grapple: 0 });
  tripDialog.showModal();
}
document.getElementById('trip-btn').addEventListener('click', openTrip);
document.getElementById('choose-ride-btn').addEventListener('click', openTrip);
document.getElementById('choose-country-btn').addEventListener('click', openTrip);
document.getElementById('trip-x').addEventListener('click', () => tripDialog.close());

// What stops you: buildings in a city, huts and tree trunks in open country.
let worldBoxes = [], city = null;
function refreshBoxes() {
  worldBoxes = city ? [...city.boxes] : ecosystem.buildings.map((b) => ({ minX: b.x - 2.3, maxX: b.x + 2.3, minZ: b.z - 2.3, maxZ: b.z + 2.3, topY: b.y + 3.3 }));
  for (const t of collectTreePositions()) worldBoxes.push({ minX: t.x - 0.35, maxX: t.x + 0.35, minZ: t.z - 0.35, maxZ: t.z + 0.35, topY: terrainHeightAt(t.x, t.z) + 4.9 });
  playerCtl.setBoxes(worldBoxes);
}
const blockedAt = (x, z, r) => worldBoxes.some((b) => x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r);
/** The nearest open ground to x, z. */
function openSpot(x, z, r = 1.5) {
  for (let d = 0; d < 60; d += 2) for (let a = 0; a < 12; a++) { const px = x + Math.cos(a * 0.5236) * d, pz = z + Math.sin(a * 0.5236) * d; if (!blockedAt(px, pz, r)) return { x: px, z: pz }; if (!d) break; }
  return { x, z };
}

// ---- your ride ----
let garage = null, pickedRide = '';
const rideList = tripDialog.querySelector('[data-trip-rides]');
const AFRICA_CRAFT = [
  { key: 'JEEP', name: '4x4 Safari Jeep', note: 'built for open country' },
  { key: 'PLANE', name: 'Bush Plane', note: 'short take-off, high wing' },
  { key: 'HELI', name: 'Safari Helicopter', note: 'straight up, land anywhere' }
];
function rideButton(key, name, note, run) {
  const b = document.createElement('button'), n = document.createElement('small'); b.type = 'button'; b.dataset.key = key; b.textContent = name; n.textContent = note; b.append(n);
  b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { tripDialog.close(); run(); }); rideList.append(b);
}
function markRide(key) { pickedRide = key; for (const b of rideList.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.key === key)); }
rideButton('WALK', 'On foot', 'run, slide, wall-run, grapple', () => { if (mode !== 'WALK') toggleMount(); markRide('WALK'); });
for (const c of AFRICA_CRAFT) rideButton(c.key, c.name, c.note, () => { if (mode !== 'WALK') toggleMount(); mountCraft(spawnCraft(c.key, null)); markRide(c.key); say(`You're in the ${c.name}. F to get out.`); });
markRide('WALK');
function getInRide() {
  const badge = document.getElementById('mode-badge'); mode = 'RIDE'; charCollider.setEnabled(false); playerCtl.core.releaseGrapple();
  badge.textContent = garage.current.name; badge.style.background = '#d97724'; markRide(garage.current.key); camYaw = 0; camPitch = 0.22;
}
function takeRide(key) {
  const r = garage.rides.find((q) => q.key === key), was = mode === 'RIDE' ? { ...garage.drive.state } : null;
  if (!was && mode !== 'WALK') toggleMount();
  const from = was || ranger.root.position, yaw = was ? was.yaw : playerCtl.yaw, spot = openSpot(from.x, from.z, 1.6);
  garage.take(key, spot.x, spot.z, yaw); getInRide();
  say(`${was ? 'Switched to' : "You're in"} ${r.mine && !r.small ? '' : 'the '}${r.name}. W/S gas and brake, A/D steer, Space hand brake, F to get out.`);
}
openGarage({ scene, heightAt: (x, z) => terrainHeightAt(x, z), blocked: blockedAt, limit: groundLimit }).then((g) => {
  garage = g; for (const r of g.rides) rideButton(r.key, r.name, rideNote(r), () => takeRide(r.key)); markRide(pickedRide);
  if (window.__bootMark) window.__bootMark('living map garage ready');
}).catch((err) => { console.warn('[Africa] The garage did not load.', err); const n = document.createElement('p'); n.textContent = "The garage cars didn't load. Reload the page to try again; the jeep, plane and helicopter still work."; rideList.after(n); });

// ---- where to ----
const placeList = tripDialog.querySelector('[data-trip-places]');
function placeButton(box, p) {
  const b = document.createElement('button'), n = document.createElement('small'); b.type = 'button'; b.dataset.key = p.key; b.dataset.find = `${p.name} ${p.city}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  b.textContent = p.name; n.textContent = p.streets && !p.landmark ? `${p.city} · real streets` : p.city; b.append(n); b.addEventListener('click', () => { tripDialog.close(); travelTo(p); }); box.append(b);
}
for (const [title, list] of [...REGIONS.map((r) => [`${r} Africa`, COUNTRIES.filter((c) => c.region === r)]), ['Landmarks', LANDMARKS]]) {
  const sec = document.createElement('section'), h = document.createElement('h3'), box = document.createElement('div'); h.textContent = title; box.className = 'sites'; for (const p of list) placeButton(box, p); sec.append(h, box); placeList.append(sec);
}
function markPlace() { for (const b of placeList.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.key === here.key)); document.getElementById('here').textContent = here.city ? `${here.name} · ${here.city}` : here.name; }
markPlace();
document.getElementById('trip-find').addEventListener('input', (e) => {
  const q = e.target.value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); let n = 0;
  for (const sec of placeList.children) { let any = 0; for (const b of sec.querySelectorAll('button')) { b.hidden = !b.dataset.find.includes(q); if (!b.hidden) { any++; n++; } } sec.hidden = !any; }
  document.getElementById('trip-none').hidden = n > 0;
});

let tripNo = 0, realGround = null;
function setGround(group) { // group: real ground, or null for the procedural savanna
  if (realGround) { activeTerrainRoot.remove(realGround); realGround.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); }
  realGround = group;
  if (group) { activeTerrainRoot.remove(fallbackTerrain); activeTerrainRoot.add(group); } else { dropRealTerrain(); activeTerrainRoot.add(fallbackTerrain); }
}
function setCity(next) {
  if (city) { scene.remove(city.group); city.group.userData.dispose(); }
  city = next; if (city) scene.add(city.group); ecosystem.setCity(city); document.getElementById('street-credit').hidden = !city;
}
/** Park the three Africa craft beside x, z on the ground that is there now, clear of anything solid. */
function parkCraft(x, z) {
  for (const [v, dx, dz, r] of [[jeep, 7, 6, 2.6], [plane, -14, 12, 6.5], [heli, 16, -10, 5]]) {
    const s = openSpot(x + dx, z + dz, r);
    v.rigidBody.setTranslation({ x: s.x, y: terrainHeightAt(s.x, s.z) - (v.category === 'HELI' ? 0.19 : 0) + 0.02, z: s.z }, true); v.rigidBody.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    v.rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true); v.rigidBody.setAngvel({ x: 0, y: 0, z: 0 }, true); v.throttle = 0; v.mesh.position.copy(v.rigidBody.translation());
  }
}
/** Go there: its real ground, its real streets where we have them, and your ride comes with you. first: the page is opening. */
async function travelTo(place, first = false) {
  const trip = ++tripNo, current = () => trip === tripNo;
  if (!first) say(`Traveling to ${place.name}…`, 0);
  const [ground, streets] = await Promise.all([
    loadRealTerrainTiles({ lat: place.lat, lon: place.lon, name: place.name, trees: place.streets ? 0 : 170, current }),
    place.streets ? loadStreets(place.streets).catch((err) => { console.warn('[Africa] Streets did not load.', err); return null; }) : null
  ]);
  if (!current()) return;
  if (first && !ground) { refreshBoxes(); return; } // the savanna you started on simply stays
  const riding = mode === 'RIDE' ? garage.current.key : '';
  if (mode !== 'WALK') toggleMount();
  if (garage) garage.putAway();
  here = place; latInput.value = place.lat; lonInput.value = place.lon;
  setGround(ground); setCity(streets ? buildCity(streets, terrainHeightAt) : null);
  ecosystem.populateLocal(place.lat, place.lon); refreshBoxes();
  if (tilesKey) attachGoogle3DTiles(tilesKey, { lat: place.lat, lon: place.lon, height: place.height || 50 });
  const start = city && city.points.length ? city.points.reduce((a, b) => (Math.hypot(b.x, b.z) < Math.hypot(a.x, a.z) ? b : a)) : openSpot(0, 0);
  while (spawnedFleet.length) removeSpawnedCraft(spawnedFleet[0]);
  updateFleetBadge(); parkCraft(start.x, start.z);
  playerCtl.teleportTo(start.x, start.z); ranger.root.position.copy(playerCtl.position); ranger.root.rotation.set(0, 0, 0); verticalVel = 0;
  camPos.copy(playerCtl.position).add(new THREE.Vector3(0, 3, -6));
  terrainStreamer.update(playerCtl.position, true); missions._syncUI(); markPlace();
  if (riding) takeRide(riding); else markRide('WALK');
  if (!first) say(ground ? `Welcome to ${place.name}${place.city && !place.landmark ? `. This is ${place.city}` : ''}.` : `The real ground for ${place.name} didn't load, so this is the open savanna. Try again from Start a trip.`);
  if (!city) ecosystem.populateRegion(place.lat, place.lon).then(() => { if (current()) { refreshBoxes(); missions._syncUI(); } }).catch((err) => console.warn('[Africa] Live survey refresh failed; local survey data stays.', err));
}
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
// [BUILD-COMPLETED — SPAWN REWORK (2026-12-30, Howard: "the spawn for
//  vehicles needs work"). The old handler dropped every craft from
//  3.5 m above the ground at a fixed (+6, +4, +6) offset — floating or
//  buried on slopes, inside trees/huts/herds half the time, unrotated,
//  and the fleet grew forever. The rework: candidate spots are searched
//  on a ring around the anchor (player or ping); each candidate must
//  be ground-snapped (terrain height function), clear of trees,
//  village huts, herd animals and other craft, and gentle-sloped; the
//  craft is placed AT its physics rest height with its body created at
//  the spawn transform, zero velocity, facing the anchor; Near-Me
//  distances sit inside the existing F-key mount ranges (<= 7.2 m) so
//  a fresh spawn is immediately enterable; and spawning a craft
//  replaces the previously spawned craft of the same category (the
//  three primaries are never removed).]
const groundYAt = (x, z) => (tilesRenderer ? ecosystem.sampleY(x, z, terrainHeightAt(x, z)) : terrainHeightAt(x, z));
// [BUILD-COMPLETED — FOLLOW-UP REPAIR (2026-12-30, Finding 3):
//  restDrop values re-derived from the corrected collider bottoms in
//  vehicles.js — a craft now spawns at the pose where its wheels /
//  skids touch the ground (jeep origin +0.01, plane origin 0.00, heli
//  origin −0.19), instead of resting on a collider slab floating
//  0.40–0.50 m above the gear, which buried the wheels underground
//  and made the detailed models read as boxes on pillars.]
const SPAWN_SPEC = {
  JEEP: { dist: 5.0, clearance: 3.6, restDrop: 0.0 },
  PLANE: { dist: 6.2, clearance: 7.5, restDrop: 0.0 },
  HELI: { dist: 6.5, clearance: 5.5, restDrop: 0.19 }
};
function collectTreePositions() {
  const out = [];
  activeTerrainRoot.traverse((node) => {
    if (node.userData && Array.isArray(node.userData.treePositions)) out.push(...node.userData.treePositions);
  });
  return out;
}
function findSpawnTransform(cat, anchor) {
  const spec = SPAWN_SPEC[cat] || SPAWN_SPEC.JEEP;
  const trees = collectTreePositions();
  const isClear = (x, z) => {
    for (const t of trees) { const d = Math.hypot(t.x - x, t.z - z); if (d < spec.clearance) return false; }
    if (blockedAt(x, z, spec.clearance)) return false;
    for (const a of ecosystem.animals) { const d = Math.hypot(a.position.x - x, a.position.z - z); if (d < spec.clearance) return false; }
    for (const v of allCraft()) { const d = Math.hypot(v.mesh.position.x - x, v.mesh.position.z - z); if (d < spec.clearance + 2.0) return false; }
    return true;
  };
  const baseAngle = Math.random() * Math.PI * 2;
  let fallback = null;
  for (let i = 0; i < 10; i++) {
    const ang = baseAngle + (i / 10) * Math.PI * 2;
    const x = anchor.x + Math.cos(ang) * spec.dist;
    const z = anchor.z + Math.sin(ang) * spec.dist;
    const gy = groundYAt(x, z);
    if (!fallback) fallback = { x, z, gy };
    const slope = Math.max(
      Math.abs(groundYAt(x + 2, z) - gy), Math.abs(groundYAt(x - 2, z) - gy),
      Math.abs(groundYAt(x, z + 2) - gy), Math.abs(groundYAt(x, z - 2) - gy));
    if (slope > 1.6) continue;
    if (!isClear(x, z)) continue;
    return { x, z, gy };
  }
  return fallback;
}
function removeSpawnedCraft(craft) {
  const idx = spawnedFleet.indexOf(craft);
  if (idx >= 0) spawnedFleet.splice(idx, 1);
  if (craft.lights) {
    for (const l of craft.lights) {
      const li = envWeather.vehicleLights.indexOf(l);
      if (li >= 0) envWeather.vehicleLights.splice(li, 1);
    }
  }
  scene.remove(craft.mesh);
  world.removeRigidBody(craft.rigidBody);
}
function spawnCraft(cat, pingPos) {
  const atPing = !!pingPos;
  const anchor = atPing ? pingPos.clone() : getActivePosition().clone();
  // Replacement cleanup: one spawned craft per category.
  const prev = spawnedFleet.find((c) => c.category === cat);
  if (prev) {
    if (activeCraft === prev && mode !== 'WALK') toggleMount();
    removeSpawnedCraft(prev);
  }
  const spec = SPAWN_SPEC[cat] || SPAWN_SPEC.JEEP;
  const savedDist = spec.dist;
  if (atPing) spec.dist = savedDist * 1.6;
  const spot = findSpawnTransform(cat, anchor);
  spec.dist = savedDist;
  const spawnPos = new THREE.Vector3(spot.x, spot.gy - spec.restDrop + 0.01, spot.z);
  const id = `craft_${++craftSeq}`;
  const spawned = cat === 'JEEP' ? buildJeepAt(id, spawnPos) : cat === 'PLANE' ? buildPlaneAt(id, spawnPos) : buildHeliAt(id, spawnPos);
  // [BUILD-COMPLETED: body created AT the spawn transform — oriented
  //  toward the anchor, zero velocity, mesh snapped in the same frame.]
  const yaw = Math.atan2(anchor.x - spot.x, anchor.z - spot.z);
  const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
  spawned.rigidBody.setRotation({ x: quat.x, y: quat.y, z: quat.z, w: quat.w }, true);
  spawned.rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
  spawned.rigidBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
  spawned.mesh.position.copy(spawnPos);
  spawned.mesh.quaternion.copy(quat);
  spawnedFleet.push(spawned);
  if (spawned.lights) envWeather.vehicleLights.push(...spawned.lights);
  updateFleetBadge();
  coop.appendLog('System', `Spawned ${spawned.label} (${spawned.id})`);
  refreshBoneTree();
  return spawned;
}
document.getElementById('spawn-vehicle-btn').addEventListener('click', () => {
  const ping = coop.getLatestPingPosition();
  if (!ping) { say('Drop a ping on the radar first, then a craft can land there.'); return; }
  spawnCraft(document.getElementById('spawn-type-select').value, ping);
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
  applyRenderQuality(renderQuality);
});

// =========================================================================
// 12. 60 FPS SIMULATION & RENDER LOOP
// =========================================================================
const radarCtx = radarCanvas.getContext('2d');
const telemetryEl = document.getElementById('telemetry-text');
const clock = new THREE.Clock();

const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xf5b942 }));
rope.frustumCulled = false; rope.visible = false; scene.add(rope);
function drawRope() { // the grapple line, hand to hook
  const a = mode === 'WALK' ? playerCtl.tel.biometrics.grappleAnchor : null; rope.visible = !!a; if (!a) return;
  const p = rope.geometry.attributes.position, q = playerCtl.position; p.setXYZ(0, q.x, q.y + 1.5, q.z); p.setXYZ(1, a.x, a.y, a.z); p.needsUpdate = true;
}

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

  // [BUILD-COMPLETED: GTA PLAYER PATH — the default walk. The module
  //  integrates movement + ground-following; here we mirror its
  //  position into the physics body and the ranger node (missions,
  //  co-op, photo capture and mount ranges all read those), and take
  //  speed from the module for telemetry.]
  if (mode === 'WALK' && USE_GTA_PLAYER) {
    playerCtl.update(dt, {
      forward: fwdInput,
      right: rightInput,
      sprint: !!(keys['ShiftLeft'] || keys['ShiftRight'] || touchState.sprint),
      jump: upInput,
      crouch: !!(keys['KeyC'] || upInput < 0),
      grapple: !!(keys['KeyQ'] || touchState.grapple),
      camYaw,
      camPitch: firstPerson ? camPitch : camPitch - 0.3 // third person looks down at you; the grapple aims where a runner would look
    });
    const pp = playerCtl.position;
    charBody.setNextKinematicTranslation({ x: pp.x, y: pp.y + 1.0, z: pp.z });
    ranger.root.position.copy(pp);
    currentSpeed = playerCtl.speed;
    activePos = ranger.root.position;
    activeYaw = playerCtl.yaw;
  }

  if (mode === 'WALK' && !USE_GTA_PLAYER) {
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

  if (mode === 'RIDE') {
    const s = garage.step(dt, { ahead: fwdInput, turn: -rightInput, brake: upInput !== 0 });
    ranger.root.position.copy(garage.drive.car.position);
    activePos = ranger.root.position; activeYaw = s.yaw; currentSpeed = Math.abs(s.v);
  }

  if (mode === 'DRIVE') {
    const jc = activeCraft && activeCraft.category === 'JEEP' ? activeCraft : jeep;
    const b = jc.rigidBody;
    const q = b.rotation();
    const quat = new THREE.Quaternion(q.x, q.y, q.z, q.w);
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(quat);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(quat);
    // [BUILD-COMPLETED — FOLLOW-UP REPAIR (2026-12-30, Finding 2): the
    //  shipped suspension rays start exactly ON the jeep collider's
    //  side faces (wheelOffsets x = ±1.05 = the cuboid half-extent
    //  1.05), so castRay grazed the jeep's OWN body and returned
    //  timeOfImpact 0 — maximum suspension force (0.85 × 24000 per
    //  wheel) every frame, on the ground or in mid-air. A controlled
    //  Rapier reproduction with the exact body + this loop showed
    //  ZERO input climbing past 300 m at a terminal ~88 km/h vertical
    //  (yaw-dependent grazing), which is the flight the gameplay test
    //  saw. Repairs, all verified in that harness:
    //   (1) the wheel rays now EXCLUDE the driven craft's own rigid
    //       body — suspension only ever pushes on the ground;
    //   (2) a 0.10 m preload + a damper term, so the springs balance
    //       the 1,850 kg body exactly at the pose where the wheels
    //       touch (harness: parked at rest, ≤0.3 km/h, at both spawn
    //       yaws; driving stays at ground level, maxY 0.05 m);
    //   (3) the touch "Down / Brake" control (upInput < 0) now acts
    //       as brake/reverse in DRIVE — it was silently ignored here
    //       before, which is why the test's brake presses did nothing;
    //   (4) quadratic drag — the term FLY and HELI already had and
    //       DRIVE lacked — caps full throttle at ≈71 km/h on the flat
    //       instead of ~195 km/h and climbing, and a brake press now
    //       stops the jeep from top speed in about a second.]
    const driveInput = upInput < 0 ? Math.min(fwdInput, -1) : fwdInput;
    const lvNow = b.linvel();
    const upVel = lvNow.x * up.x + lvNow.y * up.y + lvNow.z * up.z;
    jc.wheelOffsets.forEach((off, idx) => {
      const wp = off.clone().applyQuaternion(quat).add(b.translation());
      const hit = world.castRay(new RAPIER.Ray(wp, { x: -up.x, y: -up.y, z: -up.z }), 0.85, true, undefined, undefined, undefined, b);
      if (hit) {
        const comp = Math.max(0, 0.85 - hit.timeOfImpact - 0.10);
        const spring = Math.max(0, comp * 24000 - upVel * 1500);
        b.applyImpulseAtPoint(up.clone().multiplyScalar(spring * dt), wp, true);
        b.applyImpulseAtPoint(forward.clone().multiplyScalar(driveInput * 15000 * dt), wp, true);
      }
      if (jc.wheels[idx]) jc.wheels[idx].rotation.x += (forward.x * lvNow.x + forward.y * lvNow.y + forward.z * lvNow.z) / 0.46 * dt; // wheels roll at road speed, coasting too
    });
    b.applyTorqueImpulse({ x: 0, y: -rightInput * 3400 * dt, z: 0 }, true);
    const lvDrag = b.linvel();
    const hSpeed = Math.hypot(lvDrag.x, lvDrag.z);
    if (hSpeed > 0.01) {
      const dragImp = 96 * hSpeed * dt;
      b.applyImpulse({ x: -lvDrag.x * dragImp, y: 0, z: -lvDrag.z * dragImp }, true);
    }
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
    const yawInput = ((keys['KeyQ'] ? 1 : 0) - (keys['KeyE'] ? 1 : 0)) || touchState.yaw;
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
      // [BUILD-COMPLETED — D1: blur disc fades in as the rotor spools up]
      if (v.rotorDisc) v.rotorDisc.material.opacity = THREE.MathUtils.clamp(((v.throttle || 0) - 0.06) * 0.4, 0, 0.16);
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
  coop.update(dt, { mode: mode === 'RIDE' ? 'WALK' : mode, playerPos: activePos, playerYaw: activeYaw });
  audio.update(dt, { mode: mode === 'RIDE' ? 'DRIVE' : mode, speed: currentSpeed, altitude: activePos.y, throttle: mode === 'HELI' ? (activeCraft || heli).throttle : mode === 'FLY' ? (activeCraft || plane).throttle : plane.throttle });

  const hrs = Math.floor(envWeather.timeOfDay);
  const mins = Math.floor((envWeather.timeOfDay % 1) * 60);
  timeLabel.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`; // [REPAIR: template literal restored]
  if (envWeather.autoAdvance) timeSlider.value = envWeather.timeOfDay;

  // [BUILD-COMPLETED: exactly one on-foot character is visible — the
  //  GTA rig on foot, the ranger (the seated figure) when mounted.]
  if (USE_GTA_PLAYER) {
    const onFoot = mode === 'WALK';
    playerCtl.root.visible = onFoot;
    // In a finished craft the seated ranger drives. Your own dropped-in character still takes the seat himself.
    const mounted = !onFoot && mode !== 'RIDE', seated = seatRanger(mounted && !ranger.isExternalGLB ? ranger.root.parent : null, !firstPerson);
    ranger.root.visible = mounted && !seated;
    if (onFoot) playerCtl.root.visible = !firstPerson;
    drawRope();
    touchUI.setMode(mode);
  }

  // Multi-Mode Camera Rig
  const targetPivot = new THREE.Vector3();
  const targetQuat = new THREE.Quaternion();
  const offset = new THREE.Vector3();
  const lookOff = new THREE.Vector3();
  if (mode === 'WALK' && USE_GTA_PLAYER) {
    // [BUILD-COMPLETED: GTA follow camera (player.js cameraPose — the
    //  NUMBER ONE FAN follow math); the rig's existing lerp smoothing
    //  below carries the camera to the pose.]
    playerCtl.root.getWorldPosition(targetPivot);
    playerCtl.cameraPose(camYaw, camPitch, firstPerson, _posePos, _poseLook);
    offset.copy(_posePos).sub(targetPivot);
    lookOff.copy(_poseLook).sub(targetPivot);
  } else if (mode === 'WALK') {
    ranger.root.getWorldPosition(targetPivot);
    const orbit = new THREE.Quaternion().setFromEuler(new THREE.Euler(camPitch, camYaw, 0, 'YXZ'));
    if (firstPerson) {
      offset.set(0, 1.65, 0.15);
      lookOff.set(0, 1.6, 10).applyQuaternion(orbit);
    } else {
      offset.set(0.55, 1.75, -3.8).applyQuaternion(orbit);
      lookOff.set(0.3, 1.4, 4.0).applyQuaternion(orbit);
    }
  } else if (mode === 'RIDE') {
    const d = garage.drive.state, u = garage.drive.car.userData, seat = u.driver, big = Math.max(5.6, (u.L || 4.5) + 2.4) + Math.abs(d.v) * 0.06;
    targetPivot.copy(garage.drive.car.position);
    targetQuat.setFromEuler(new THREE.Euler(0, d.yaw + camYaw, 0));
    if (firstPerson && seat) { offset.set(seat.x, seat.y + 0.68, seat.z).applyEuler(new THREE.Euler(0, d.yaw, 0)); lookOff.copy(offset).add(new THREE.Vector3(0, -Math.sin(camPitch - 0.2) * 10, 10).applyQuaternion(targetQuat)); }
    else { offset.set(0, 2.1 + Math.sin(camPitch) * 3, -big).applyQuaternion(targetQuat); lookOff.set(0, 1.2, 3).applyQuaternion(targetQuat); offset.y = Math.max(offset.y, terrainHeightAt(targetPivot.x + offset.x, targetPivot.z + offset.z) + 0.6 - targetPivot.y); }
  } else if (mode === 'DRIVE' || mode === 'PASSENGER_JEEP') {
    const jc = activeCraft && activeCraft.category === 'JEEP' ? activeCraft : jeep; // the jeep you are in, not always the first one
    jc.mesh.getWorldPosition(targetPivot);
    jc.mesh.getWorldQuaternion(targetQuat);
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
  // Truth Ave's own lens on foot: it widens as you sprint and kicks on a slide.
  const lens = mode === 'WALK' ? playerCtl.tel.pose.fov - (firstPerson ? 0 : 13) : mode === 'RIDE' ? 62 + Math.min(14, currentSpeed * 0.35) : 60;
  if (Math.abs(camera.fov - lens) > 0.05) { camera.fov += (lens - camera.fov) * Math.min(1, dt * 10); camera.updateProjectionMatrix(); }
  const alpha = firstPerson && (mode === 'WALK' || mode === 'RIDE') ? 1 : 1 - Math.exp(-12 * dt);
  camPos.lerp(targetPivot.clone().add(offset), alpha);
  camLook.lerp(targetPivot.clone().add(lookOff), alpha);
  camera.position.copy(camPos);
  camera.lookAt(camLook);
  if (mode === 'WALK' && firstPerson) camera.rotateZ(playerCtl.tel.pose.roll);

  const heading = Math.atan2(camera.getWorldDirection(new THREE.Vector3()).x, camera.getWorldDirection(new THREE.Vector3()).z);
  renderRadar(radarCtx, activePos, heading, ecosystem, jeep.mesh.position, plane.mesh.position, coop.peers, coop.pings, [heli.mesh.position, ...spawnedFleet.map((c) => c.mesh.position), ...(garage && garage.parked ? [garage.drive.car.position] : [])]);
  telemetryEl.textContent = `Speed: ${(currentSpeed * 3.6).toFixed(1)} km/h | Alt: ${activePos.y.toFixed(1)} m${mode === 'WALK' ? ` | Stamina: ${Math.round(playerCtl.tel.biometrics.stamina)}%` : mode === 'RIDE' ? ` | ${mph(currentSpeed)} mph` : ''} | Co-Op Peers: ${coop.peers.size}`; // [REPAIR: template literal restored]
  renderer.render(scene, camera);
  // [BUILD-COMPLETED: boot diagnostic breadcrumb — first full animate frame completed]
  if (!window.__africaAnimateMarked) { window.__africaAnimateMarked = true; if (window.__bootMark) window.__bootMark('animate() first frame completed'); }
}
animate();

// The opening place loads like any other trip, in the background: real ground, then the
// live wildlife survey. If its ground can't load, the savanna already on screen stays.
refreshBoxes();
travelTo(here, true).catch((err) => console.warn('[Africa] The opening place did not finish loading.', err));
// The boot log steps aside once the game is running; Diag in the menu brings it back. If something failed, it stays up.
const bootDiag = document.getElementById('boot-diag');
if (bootDiag && !(window.__bootTrail || []).some((l) => l.startsWith('[ERR]'))) { bootDiag.style.display = 'none'; diagToggleBtn.classList.remove('active'); diagToggleBtn.textContent = 'Diag: OFF'; }
window.__africa = { travelTo, takeRide, player: playerCtl, get garage() { return garage; }, get mode() { return mode; }, get here() { return here; }, get city() { return city; }, touchState, keys }; // for tests
}
startSimulation().catch((err) => {
  // [BUILD-COMPLETED: last-resort fail-soft — a bootstrap error is logged
  //  and named in the panel; the boot render loop keeps the savanna live.]
  console.error('[Africa] Bootstrap error — savanna stays live, systems degraded:', err);
  const mt = document.getElementById('mission-text');
  if (mt && !window.__africaBooted) mt.textContent = 'Some systems failed to start — the savanna is live; reload to retry the full simulation.';
});
