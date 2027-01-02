/**
 * BLUEBACK ESTATES — a house outside Kansas City (Truth Ave) and every Ledger city, and a jet to fly between them.
 *  ESTATE  walk your grounds (third person): garage → drive a car or bike into that city's game (Truth Ave in KC, the Ledger games elsewhere);
 *          stable → ride a horse; coop → collect eggs; pasture → check the flock; hangar → fly.
 *  FLIGHT  STRATUS SJ50 personal jet (jet-core.js): cockpit view with the glass displays or chase view,
 *          simulated ATC from clearance to "clear of the runway", autopilot, autoland, CAPS, sim rate.
 *          True-scale Missouri with real USGS aerial imagery under you; GPS on every display.
 *          Every aircraft in the hangar flies on Howard's aerospace kernel (HyperAerospaceCore: RK4 translation, 1976
 *          standard atmosphere, speed of sound and transonic drag), with its glass-cockpit telemetry readout.
 *  SAVE    deeds, eggs, chapters read and exactly where you are (on the ground or mid-flight) autosave on
 *          this device — CONTINUE puts you back there.
 *  ONLINE  the shared sky: other players' jets and walkers with name tags, plus COMMS (text, quick calls,
 *          pins, opt-in proximity voice) — see bb-chat.js.
 */
import { createJukebox, pickFor } from './bb-music.js';
import { farmOf, doCheck, eggsFor, mood, farmHalf, CHECKS, CHECK_ICON, CHECK_LABEL, cellAt, workCell, nextWork, FIELD } from './estate-farm.js';
import { buildField, buildTractor } from './estate-farm-world.js';
import { AirPatrol, PATROL_CALLS } from './air-patrol.js';
import { LEDGER_RUN, runOf, finishLeg } from './estate-story.js';
import { createCopilot } from './ez-copilot.js';
import { campaign } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { ESTATES, ESTATE, runwayOf, deeds, buyDeed, priceOf, DEED_PRICE, CALLSIGN, toLonLat, fmtGPS, MSL0, AIRSPACE_NM } from './estates-data.js';
import { buildEstate, buildMissouri, buildAircraft } from './estate-world.js';
import { poseMountedRider, poseWagonRider, resetSeatedRider, saddleHorse, releaseEquine } from './estate-equine.js';
import { BREEDS, HORSE_MISSIONS, gait, buildTeam, buildMarker, MountedPatrol, buildHorseBreed, PatrolBeat, BEAT_ROUTE } from './estate-horses.js';
import { buildRunner, animateHuman } from './truth-ave-humans.js';
import { JetCore, KT, FT, AIRCRAFT } from './jet-core.js';
import { GlassAvionics } from './jet-avionics.js';
import { ATC, radioVoices } from './jet-atc.js';
import { ImageryGround, IMAGERY_CREDIT } from './geo-tiles.js';
import { Terrain, TERRAIN_CREDIT } from './geo-terrain.js';
import { arriveCity, CITY_GAME } from './truth-ave-travel.js';
import { createChat, chatTyping } from './bb-chat.js';
import { SFX, hoofInterval } from './bb-sfx.js';
import { RanchFight } from './estate-raid.js';
import { basementRackVisible, buildHouse, paintTV, homography, houseStep, DOOR as HOUSE_DOOR, DOOM_VIDEOS, LEVEL_NAMES, roomAt, FLOOR_H, GROUND_LEVEL, TVS } from './estate-house.js';
import { HANDS_OFFLINE, HANDS_DEFENDED, loseRanch, winRanch, payToll } from './estate-raid-core.js';
import { heistJob } from './heist-hook.js';
import { createKCSky } from './kc-sky.js';
import { createRecord } from './run-record.js';
import { AerospaceTelemetryHUD } from './aerospace-hud.js';
import { BRIDGE_SLOTS } from './aerospace-bridge-slots.js';
const record = createRecord({ game: 'Blueback Estates', state: () => [{ mode: st.mode, estate: st.estate, rate: st.rate }, { x: me.x, z: me.z, yaw: me.yaw, speed: me.speed }, jet], playing: () => st.mode !== 'menu' && !st.paused }); // counted time, full-state hash, SHA-256 seals

const sfx = new SFX();
const ENGINE = { sj50: ['jet'], longbow: ['jet'], skylark: ['prop', { rpm: 2700, blades: 2 }], mule: ['prop', { rpm: 1700, blades: 4, turbine: true }], redtail: ['prop', { rpm: 2900, blades: 4 }] };
addEventListener('pointerdown', () => sfx.unlock()); addEventListener('keydown', () => sfx.unlock());

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const coarse = matchMedia('(pointer: coarse)').matches || params.has('touch');
if (coarse) document.body.classList.add('touch');
const clamp = THREE.MathUtils.clamp, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const SAVE_KEY = 'bb-truth-ave-v1';
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } };
const patchSave = (fn) => { const v = loadSave(); fn(v); try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* private mode */ } return v; };

/* ---------------- renderer / scene ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
$('stage').append(renderer.domElement);
const scene = new THREE.Scene(), SKY = new THREE.Color(0x9cc4e4);
scene.background = SKY; scene.fog = new THREE.Fog(SKY, 600, 14000);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 400000); campaign.camera = camera;
scene.add(new THREE.HemisphereLight(0xdfeeff, 0x4a5a3a, 1.1));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 1, far: 900 }); sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

// Real Missouri: elevation (geo-terrain.js) under real aerial imagery (geo-tiles.js), every estate levelled on its real ground
const terrain = new Terrain({ enabled: !params.has('flat') });
const missouri = buildMissouri(scene, { terrain: terrain.enabled });
const fallbackTex = missouri.farm.clone(); fallbackTex.repeat.set(10, 10); fallbackTex.needsUpdate = true;
const imagery = new ImageryGround(scene, { enabled: !params.has('noimagery'), terrain, fallback: terrain.enabled ? fallbackTex : null, anisotropy: renderer.capabilities.getMaxAnisotropy() });
const estates = Object.fromEntries(ESTATES.map((e) => { const b = buildEstate(e, { low: params.get('quality') === 'low' }); scene.add(b.root); b.pad = terrain.addPad(e.x, e.z - 170, 900, 700); terrain.load(e.lon, e.lat, 12); return [e.id, b]; }));
const ground = (x, z) => terrain.height(x, z);
/* ---------------- farm life: the field, the tractor, the trough ---------------- */
for (const b of Object.values(estates)) {
  b.field = buildField(); b.root.add(b.field);
  b.tractor = buildTractor(); b.tractor.position.set(-268, 0, 40); b.tractor.rotation.y = -Math.PI / 2; b.root.add(b.tractor);
  const trough = new THREE.Mesh(new THREE.BoxGeometry(4, 0.8, 1.2), new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.8 })); trough.position.set(62, 0.4, 30); trough.castShadow = true; b.root.add(trough);
  const water = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.05, 0.9), new THREE.MeshStandardMaterial({ color: 0x3b82c4, roughness: 0.1, metalness: 0.3 })); water.position.set(62, 0.78, 30); b.root.add(water);
  b.interact.push({ kind: 'tractor', label: 'Drive the tractor', x: -268, z: 40, r: 6 }, { kind: 'trough', label: CHECK_LABEL.horses, x: 62, z: 33, r: 5 });
}
const farmSave = (fn) => { let out; patchSave((s) => { out = fn(s); }); return out; };
function paintField(b) { const f = farmSave((s) => farmOf(s, b.e.id)); b.field.userData.paint(f.field); return f; }
let terrainDirty = true; terrain.onChange(() => { terrainDirty = true; });

/* ---------------- state ---------------- */
const st = { mode: 'menu', estate: null, rate: 1, view: 'cockpit', capsArm: 0, saveT: 0, t: 0, aircraft: AIRCRAFT[loadSave().aircraft] ? loadSave().aircraft : 'sj50' };
const PLANE_K = { sj50: 1, skylark: 3, mule: 4, redtail: 5, longbow: 6 }, K_PLANE = Object.fromEntries(Object.entries(PLANE_K).map(([k, v]) => [v, k]));
const keys = new Set();
const toast = (msg, ms = 3600) => { const el = $('es-toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms); };
function fade(fn) { const f = $('es-fade'); f.hidden = false; requestAnimationFrame(() => f.classList.add('on')); setTimeout(() => { fn(); f.classList.remove('on'); setTimeout(() => { f.hidden = true; }, 650); }, 650); }

/* ---------------- the walker ---------------- */
const me = { mesh: buildRunner('marcus'), x: 0, z: 0, yaw: 0, camYaw: 0, camPitch: 0.25, horse: null, speed: 0 };
me.mesh.visible = false; scene.add(me.mesh);
function placeAtEstate(id, spot) {
  const b = estates[id]; st.estate = id; const s = spot || b.spawn;
  me.x = s.x; me.z = s.z; me.yaw = s.yaw ?? Math.PI; me.camYaw = me.yaw; me.mesh.visible = true;
  $('es-where').textContent = `${b.e.estate} · ${b.e.city.toUpperCase()}`;
}
function blocked(x, z) {
  const b = estates[st.estate]; if (!b) return false; const lx = x - b.e.x, lz = z - b.e.z;
  if (Math.hypot(lx, lz - 40) < b.fountR) return true;
  return b.blocks.some(([x0, z0, x1, z1]) => lx > x0 && lx < x1 && lz > z0 && lz < z1);
}
/* ---------------- desktop: captured walk, run and idle with planted feet for your own body (kc3d/human-motion.js).
 * Looks only: it poses the joints after the game has moved you. Phones, slow machines and any failed file keep the original motion. */
let motion = null, motionWatch = null; const gfx = { tier: 'low', state: 'original', error: null };
function dropMotion(why, error = null) { gfx.state = why; gfx.error = error && String(error.message || error); const m = motion; motion = null; try { m?.rest(); } catch { /* the original motion carries on */ } }
function moveBody(dt) { try { motion.update(dt); } catch (e) { console.warn('Body motion stopped; original motion restored.', e.message); dropMotion('failed', e); } }
function watchBody(raw) { // raw is the real frame time; only dt is capped
  if (params.get('quality') === 'high' || !motionWatch.frame(raw)) return;
  try { sessionStorage.setItem('bb-estates-motion', 'low'); } catch { /* */ } dropMotion('too slow'); // for the rest of this visit
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) motionWatch?.skipNext(); });
async function loadBodyMotion() {
  if (coarse || params.get('quality') === 'low') return;
  try {
    let quality = params.get('quality'); try { quality ??= sessionStorage.getItem('bb-estates-motion'); } catch { /* */ }
    if (quality === 'low' || !await me.mesh.userData.humanReady) return; // the motion needs the skinned body
    const { pickTier, slowWatch } = await import('./i70-kit.js'), gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    gfx.tier = pickTier({ quality, coarse, width: innerWidth, cores: navigator.hardwareConcurrency || 0, memory: navigator.deviceMemory ?? null, saveData: !!navigator.connection?.saveData, maxTexture: renderer.capabilities.maxTextureSize, gpu: String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) });
    if (gfx.tier !== 'high') return;
    gfx.state = 'loading'; const kit = await import('./kc3d/human-motion.js'), m = kit.createMotion({ mesh: me.mesh, motion: await kit.loadMotion(), ground });
    motionWatch = slowWatch(); motion = m; gfx.state = 'high';
  } catch (e) { console.warn('Body motion unavailable; original motion kept.', e.message); dropMotion('failed', e); }
}
{ const idle = () => (window.requestIdleCallback ? requestIdleCallback(loadBodyMotion, { timeout: 2500 }) : setTimeout(loadBodyMotion, 400)); document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true }); }
function walk(dt) {
  const b = estates[st.estate]; if (!b) return;
  if (motion && (me.horse || st.wagon || st.tractor || fight.active)) motion.rest(); // riding, driving and aiming keep their own poses
  let f = 0, r = 0; if (!chatTyping()) { if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) r += 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) r -= 1; }
  f += touchMove.y; r += touchMove.x;
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight'), mag = Math.min(1, Math.hypot(f, r));
  if (st.wagon) { driveWagon(dt, f, r, run); interactions(b); return; }
  if (st.tractor) { driveTractor(dt, f, r, run); interactions(b); return; }
  const br = me.horse ? BREEDS[me.horse.userData.breed] : null;
  const sp = br ? (run ? br.gallop : br.walk * 1.6) : (run ? 5.5 : 2.4);
  const fx = Math.sin(me.camYaw), fz = Math.cos(me.camYaw), rx = -fz, rz = fx;
  let vx = (fx * f + rx * r), vz = (fz * f + rz * r); const n = Math.hypot(vx, vz) || 1; vx /= n; vz /= n;
  me.speed += ((mag > 0.05 ? mag * sp : 0) - me.speed) * Math.min(1, dt * (br ? 2.5 : 8)); // horses build up speed
  if (me.speed > 0.05) {
    if (mag > 0.05) me.yaw += wrap(Math.atan2(vx, vz) - me.yaw) * Math.min(1, dt * (br ? 4 : 12));
    const nx = me.x + Math.sin(me.yaw) * me.speed * dt, nz = me.z + Math.cos(me.yaw) * me.speed * dt;
    if (!blocked(nx, me.z)) me.x = nx; if (!blocked(me.x, nz)) me.z = nz;
  }
  const gy = ground(me.x, me.z);
  if (me.horse) {
    me.horse.position.set(me.x, gy, me.z); me.horse.rotation.y = me.yaw; gait(me.horse, st.t, me.speed);
    animateHuman(me.mesh, dt, 0, 0); poseMountedRider(me.mesh, me.horse, me.speed);
  } else { me.mesh.position.set(me.x, gy, me.z); me.mesh.rotation.y = me.yaw; animateHuman(me.mesh, dt, me.speed, 0); if (motion && !fight.active) moveBody(dt); }
  // camera: third person, orbit with the mouse
  const back = me.horse ? 8 : 5.5, h = me.horse ? 3.6 : 2.6;
  camera.position.set(me.x - Math.sin(me.camYaw) * back * Math.cos(me.camPitch), gy + h + Math.sin(me.camPitch) * back, me.z - Math.cos(me.camYaw) * back * Math.cos(me.camPitch));
  camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + 0.6);
  camera.lookAt(me.x, gy + (me.horse ? 2.6 : 1.6), me.z);
  pets(dt);
  interactions(b);
}
let near = null;
function interactions(b) {
  let best = null, d0 = 1e9;
  for (const it of b.interact) { const d = Math.hypot(me.x - (b.e.x + it.x), me.z - (b.e.z + it.z)); if (d < it.r && d < d0) { d0 = d; best = it; } }
  for (const h of st.loose) { const d = Math.hypot(me.x - h.position.x, me.z - h.position.z); if (d < 4 && d < d0) { d0 = d; best = { kind: 'loose', h, label: `Ride ${h.userData.name}` }; } }
  for (const h of st.pets) { const d = Math.hypot(me.x - h.position.x, me.z - h.position.z); if (d < 3 && d < d0 && !me.horse) { d0 = d; best = { kind: 'pet', h, label: `Pet ${h.userData.name}` }; } }
  if (st.tractor) best = { kind: 'untractor', label: 'Climb down from the tractor' };
  else if (st.wagon) best = { kind: 'unhitch', label: st.mission ? 'Abandon the hay run' : 'Climb down from the wagon' };
  else if (me.horse) best = { kind: 'dismount', label: `Get down off ${me.horse.userData.name}` };
  near = best; const p = $('es-prompt');
  if (!best) { p.hidden = true; return; }
  const lbl = best.kind === 'garage' ? `${best.label} ${b.e.city} (${CITY_GAME[b.e.id]})` : best.kind === 'plane' ? `Fly the ${AIRCRAFT[best.plane].name} (${AIRCRAFT[best.plane].kind})` : best.label;
  p.textContent = `${coarse ? 'TAP' : 'E'} — ${lbl}`; p.hidden = false;
}
function use() {
  const b = estates[st.estate]; if (!near || !b) return;
  if (near.kind === 'garage') { autosave(); toast(`Pulling out of the garage — next stop, ${b.e.city}.`); setTimeout(() => arriveCity(b.e.id, { veh: near.veh, model: near.model, color: near.color, hp: 100, heat: 0 }), 700); return; }
  if (near.kind === 'horse' && !me.horse) {
    const here = new THREE.Vector3(me.x - b.e.x, 0, me.z - b.e.z);
    const h = b.horses.filter((x) => !x.userData.away && BREEDS[x.userData.breed].role !== 'pet').sort((a, c) => a.position.distanceTo(here) - c.position.distanceTo(here))[0];
    if (h) mount(h, b); return;
  }
  if (near.kind === 'loose') { st.loose = st.loose.filter((x) => x !== near.h); mount(near.h, null); return; }
  if (near.kind === 'dismount') { dismount(); return; }
  if (near.kind === 'unhitch') { endWagon(st.mission ? 'You left the hay wagon at the side of the road.' : 'Climbed down from the wagon.'); if (st.mission) endMission(false, ''); return; }
  if (near.kind === 'stable') { openStable(); return; }
  if (near.kind === 'pet') { toast(`${near.h.userData.name} nuzzles your hand. ❤`); near.h.userData.happy = 2; return; }
  if (near.kind === 'chickens') {
    const r = farmSave((s) => { const n = eggsFor(farmOf(s, b.e.id).content); s.eggs = (s.eggs || 0) + n; return { n, eggs: s.eggs, chk: doCheck(s, b.e.id, 'chickens') }; });
    toast(`${r.chk.already ? '' : 'Chickens fed. '}You collected ${r.n} eggs — ${r.eggs} in the basket all told.${checkNote(r.chk)}`, 4500); return;
  }
  if (near.kind === 'sheep') { const r = farmSave((s) => ({ chk: doCheck(s, b.e.id, 'sheep'), m: mood(farmOf(s, b.e.id).content) })); toast(`Fourteen sheep, all accounted for. ${{ content: 'The flock looks great.', fine: 'The flock looks fine.', hungry: 'They crowd the gate — they\u2019ve been waiting on you.', grumpy: 'Thin and grumpy. They needed you.' }[r.m]}${checkNote(r.chk)}`, 4500); return; }
  if (near.kind === 'trough') { const r = farmSave((s) => doCheck(s, b.e.id, 'horses')); toast(`${r.already ? 'The trough is full and the hay is down.' : 'Hay in the racks, fresh water in the trough. The horses crowd in.'}${checkNote(r)}`, 4500); return; }
  if (near.kind === 'tractor') { startTractor(b); return; }
  if (near.kind === 'untractor') { endTractor(); return; }
  if ((near.kind === 'plane' || near.kind === 'jet') && (me.horse || st.wagon)) { toast('Get down off the horse first.'); return; }
  if (near.kind === 'plane') { pickAircraft(near.plane); openPlan(); return; }
  if (near.kind === 'jet') { openPlan(); return; }
  if (near.kind === 'house') { if (me.horse || st.wagon || st.tractor) { toast('Leave the horse outside.'); return; } enterHouse(b); return; }
}

/* ---------------- sounds of the land: animals, hooves on grass or pavement, birds, wind, the chase ---------------- */
function surfaceAt(x, z) {
  const b = estates[st.estate]; if (!b) return 'grass'; const lx = x - b.e.x, lz = z - b.e.z;
  const fd = Math.hypot(lx, lz - 40);
  if ((Math.abs(lx) < 4.5 && lz > 60 && lz < 200) || (fd > 13 && fd < 23)) return 'hard';          // the drive
  if (Math.abs(lz + 320) < 16 && Math.abs(lx) < 605) return 'hard';                                // runway
  if (lx > 68 && lx < 192 && lz > -298 && lz < -230) return 'hard';                                // apron
  return 'grass';
}
function landSounds(dt) {
  if (!sfx.ready) return;
  const b = estates[st.estate], lyaw = st.wagon ? st.wagon.yaw : me.camYaw;
  st.amb = st.amb || sfx.ambience(); st.amb?.update({ speed: me.speed, vol: 1 });
  // your horse (or the team)
  if (me.horse || st.wagon) {
    st.hoofT = (st.hoofT || 0) - dt;
    const iv = hoofInterval(st.wagon ? st.wagon.v * 0.9 : me.speed);
    if (st.hoofT <= 0 && iv < 1) { sfx.hoof(surfaceAt(me.x, me.z), st.wagon ? 0.9 : 1, (Math.random() - 0.5) * 0.2); st.hoofT = iv * (0.9 + Math.random() * 0.2); if (st.wagon) sfx.hoof(surfaceAt(me.x, me.z), 0.7, 0.3); }
    if (me.horse && me.speed > 12 && Math.random() < dt * 0.04) sfx.snort(0.7, 0);
  }
  for (const h of st.pets) { h.userData.hoofT = (h.userData.hoofT || 0) - dt; const v = me.speed; if (h.userData.hoofT <= 0 && v > 0.5) { const p = SFX.place(me.x, me.z, lyaw, h.position.x, h.position.z, 30); sfx.hoof('grass', p.vol * 0.5, p.pan); h.userData.hoofT = hoofInterval(v) * 1.3; } }
  // the animals on the grounds
  st.animT = (st.animT || 1) - dt;
  if (b && st.animT <= 0) {
    st.animT = 0.7 + Math.random() * 1.8;
    const ry = b.root.position.y, a = b.animals[Math.floor(Math.random() * b.animals.length)];
    if (a && !a.mesh.userData.away) {
      const ax = b.e.x + a.mesh.position.x, az = b.e.z + a.mesh.position.z, p = SFX.place(me.x, me.z, lyaw, ax, az, 80), u = a.mesh.userData;
      if (p.vol > 0.02) {
        if (u.kind === 'chicken') sfx.cluck(p.vol, p.pan);
        else if (u.kind === 'sheep') { if (Math.random() < 0.45) sfx.baa(p.vol, p.pan); }
        else if (u.kind === 'horse') { const pitch = u.breed === 'pony' || u.breed === 'mini' ? 1.45 : u.breed === 'clydesdale' ? 0.78 : 1; if (Math.random() < 0.25) sfx.whinny(p.vol, p.pan, pitch); else sfx.snort(p.vol, p.pan); }
      }
      void ry;
    }
  }
  // songbirds out in the country
  st.birdT = (st.birdT || 3) - dt; if (st.birdT <= 0) { st.birdT = 2 + Math.random() * 6; sfx.bird(0.6 + Math.random() * 0.4, Math.random() * 1.6 - 0.8); }
  // the Mounted Patrol closing in
  for (const u of patrol.units) {
    const s = u.userData, p = SFX.place(me.x, me.z, lyaw, s.x, s.z, 320); s.hoofT = (s.hoofT || 0) - dt;
    if (s.hoofT <= 0) { sfx.hoof('grass', p.vol, p.pan); s.hoofT = hoofInterval(s.v) * (0.9 + Math.random() * 0.2); }
    s.whT = (s.whT ?? 3) - dt; if (p.d < 200 && s.whT <= 0) { sfx.whistle(Math.max(0.3, p.vol), p.pan); s.whT = 6 + Math.random() * 6; }
  }
}

/* ---------------- the stable: horses, pets, the wagon, missions ---------------- */
st.loose = []; st.pets = [];
function toWorld(h, b) { if (h.parent === scene) return; const w = new THREE.Vector3(); h.getWorldPosition(w); b.root.remove(h); h.position.copy(w); scene.add(h); h.userData.away = true; }
function toHome(h, b) { if (h.parent === b.root) return; scene.remove(h); h.position.set(h.position.x - b.e.x, 0, h.position.z - b.e.z); b.root.add(h); h.userData.away = false; h.userData.ridden = false; h.userData.walking = false; h.userData.wait = 3; }
function mount(h, b) {
  if (b) toWorld(h, b); h.userData.ridden = true; me.horse = h; me.speed = 0; saddleHorse(h,true);
  me.x = h.position.x; me.z = h.position.z; me.yaw = h.rotation.y; me.camYaw = me.yaw;
  const br = BREEDS[h.userData.breed];
  toast(`Up on ${h.userData.name === br.name ? 'the ' + br.name : h.userData.name}. Shift to ${br.role === 'pull' ? 'get her moving' : 'gallop'} (${Math.round(br.gallop * 2.237)} mph), E to get down. Ride anywhere — the land is real.`, 4500);
}
function nearestOwnEstate(x, z) { let best = null, d0 = 1e12; for (const b of Object.values(estates)) { const d = Math.hypot(x - b.e.x, z - b.e.z); if (d < d0) { d0 = d; best = b; } } return { b: best, d: d0 }; }
function dismount() {
  const h = me.horse; if (!h) return; me.horse = null; me.speed = 0; h.userData.ridden = false; saddleHorse(h,false); resetSeatedRider(me.mesh);
  const { b, d } = nearestOwnEstate(h.position.x, h.position.z);
  if (b && d < 400 && b.horses.includes(h)) { toHome(h, b); toast(`${h.userData.name} trots back to the paddock.`); }
  else { st.loose.push(h); toast(`You left ${h.userData.name} here. Come back and press E to ride again.`, 3500); }
  me.x += Math.cos(me.yaw) * 1.4; me.z -= Math.sin(me.yaw) * 1.4;
}
function pets(dt) {
  for (const [i, h] of st.pets.entries()) {
    const br = BREEDS[h.userData.breed], back = 3 + i * 2.2, side = i % 2 ? 1.8 : -1.8;
    const tx = me.x - Math.sin(me.yaw) * back + Math.cos(me.yaw) * side, tz = me.z - Math.cos(me.yaw) * back - Math.sin(me.yaw) * side;
    const dx = tx - h.position.x, dz = tz - h.position.z, d = Math.hypot(dx, dz), v = d > 1 ? Math.min(br.gallop, d * 1.6) : 0;
    if (d > 60) { h.position.set(tx, 0, tz); } // catch up after a gallop
    else if (v > 0) { h.rotation.y += wrap(Math.atan2(dx, dz) - h.rotation.y) * Math.min(1, dt * 5); h.position.x += Math.sin(h.rotation.y) * v * dt; h.position.z += Math.cos(h.rotation.y) * v * dt; }
    h.position.y = ground(h.position.x, h.position.z); gait(h, st.t, v);
    if (h.userData.happy > 0) { h.userData.happy -= dt; h.userData.head.rotation.x = Math.sin(st.t * 12) * 0.3; }
  }
}
function setPets(follow) {
  const b = estates[st.estate];
  if (follow) { for (const h of b.horses.filter((x) => BREEDS[x.userData.breed].role === 'pet')) { if (!st.pets.includes(h)) { toWorld(h, b); st.pets.push(h); } } toast(`${st.pets.map((h) => h.userData.name).join(' and ')} will follow you.`); }
  else { for (const h of st.pets) { const { b: hb } = nearestOwnEstate(h.position.x, h.position.z); const home = Object.values(estates).find((x) => x.horses.includes(h)); if (home) { h.position.set(home.e.x + rnd(-20, 20), 0, home.e.z + 80); toHome(h, home); } void hb; } st.pets = []; toast('The pets went home to the lawn.'); }
}
const rnd = (a, b) => a + Math.random() * (b - a);
function openStable() {
  const b = estates[st.estate]; $('es-stable-where').textContent = `${b.e.estate} · ${b.e.city.toUpperCase()}`;
  const hb = $('es-horses'); hb.textContent = '';
  for (const h of b.horses) {
    const br = BREEDS[h.userData.breed], c = document.createElement('button'); c.type = 'button'; c.className = 'es-ac';
    c.innerHTML = `<b>${h.userData.name === br.name ? br.name : `${h.userData.name} · ${br.name}`}</b><span class="tag">${{ fast: 'RUNS FAST', ride: 'ALL-ROUND', pull: 'PULLS', pet: 'PET' }[br.role]}</span><span>${Math.round(br.gallop * 2.237)} mph gallop</span><i>${br.blurb}</i>`;
    c.disabled = br.role === 'pet' || h.userData.away;
    c.addEventListener('click', () => { $('es-stable').hidden = true; if (me.horse) dismount(); mount(h, b); });
    hb.append(c);
  }
  const pb = $('es-pets'); pb.textContent = '';
  const follow = document.createElement('button'); follow.type = 'button'; follow.className = 'es-btn' + (st.pets.length ? '' : ' gold');
  follow.textContent = st.pets.length ? 'Send the pets home' : `Bring ${b.horses.filter((x) => BREEDS[x.userData.breed].role === 'pet').map((x) => x.userData.name).join(' and ')} along`;
  follow.addEventListener('click', () => { setPets(!st.pets.length); $('es-stable').hidden = true; }); pb.append(follow);
  const mb = $('es-missions'); mb.textContent = '';
  const best = loadSave().horseBest || {};
  for (const m of HORSE_MISSIONS) {
    const c = document.createElement('button'); c.type = 'button'; c.className = 'es-btn es-dest';
    c.innerHTML = `<b>${m.name} · +${m.reward} AFK</b><span>${m.brief}${best[m.id] ? ` Best: ${fmtT(best[m.id])}.` : ''}</span>`;
    c.addEventListener('click', () => { $('es-stable').hidden = true; startMission(m); }); mb.append(c);
  }
  const run = runOf(loadSave()), lg = LEDGER_RUN[run.leg], sb = document.createElement('button'); sb.type = 'button'; sb.className = 'es-btn es-dest gold';
  sb.innerHTML = `<b>📒 THE LEDGER RUN · ${run.leg + 1} of ${LEDGER_RUN.length}${run.done ? ' · finished once' : ''}</b><span>${lg.title}. Horseback to the hangar with the Mounted Police behind you, then fly to ${ESTATE[lg.to].estate} with the Missouri Air Patrol on your tail. +200 AFK a leg, +500 at the end.</span>`;
  sb.addEventListener('click', () => { $('es-stable').hidden = true; startStory(); }); mb.prepend(sb);
  $('es-stable').hidden = false;
}
$('es-stable-close').addEventListener('click', () => { $('es-stable').hidden = true; });
const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// the Clydesdale team and the hay wagon
function startWagon(b) {
  if (me.horse) dismount();
  const g = buildTeam(), x = b.e.x + 70, z = b.e.z + 42; scene.add(g);
  st.wagon = { g, x, z, yaw: Math.atan2(st.mission ? st.mission.target.x - x : 1, st.mission ? st.mission.target.z - z : 0), v: 0 };
  me.camYaw = st.wagon.yaw; toast('On the bench. W to get the team moving, A/D to steer, S to slow. Clydesdales pull — they don\u2019t race.', 5000);
}
function driveWagon(dt, f, r, run) {
  const w = st.wagon, top = run ? 9 : 6.5;
  w.v = clamp(w.v + (f > 0 ? f * 1.4 : f < 0 ? f * 3 : -0.6) * dt, 0, top);
  w.yaw += r * 0.55 * Math.min(1, w.v / 2.5) * dt;
  w.x += Math.sin(w.yaw) * w.v * dt; w.z += Math.cos(w.yaw) * w.v * dt;
  const gy = ground(w.x, w.z), ahead = ground(w.x + Math.sin(w.yaw) * 3, w.z + Math.cos(w.yaw) * 3);
  w.g.position.set(w.x, gy, w.z); w.g.rotation.set(-Math.atan2(ahead - gy, 3) * 0.8, w.yaw, 0, 'YXZ');
  for (const h of w.g.userData.horses) gait(h, st.t, w.v * 1.2);
  for (const wh of w.g.userData.wheels) wh.rotation.x += w.v * dt / 0.55;
  const seat = w.g.userData.bench.clone().applyEuler(w.g.rotation).add(w.g.position);
  me.x = w.x; me.z = w.z; me.yaw = w.yaw; animateHuman(me.mesh, dt, 0, 0); poseWagonRider(me.mesh, seat, w.yaw);
  me.camYaw += wrap(w.yaw - me.camYaw) * Math.min(1, dt * 1.5);
  camera.position.set(w.x - Math.sin(me.camYaw) * 13, gy + 6 + me.camPitch * 6, w.z - Math.cos(me.camYaw) * 13); camera.lookAt(w.x, gy + 2, w.z);
  me.speed = w.v;
}
function endWagon(msg) { if (!st.wagon) return; scene.remove(st.wagon.g); const w = st.wagon; for (const h of w.g.userData.horses) releaseEquine(h); st.wagon = null; resetSeatedRider(me.mesh); me.x = w.x + Math.cos(w.yaw) * 2.5; me.z = w.z - Math.sin(w.yaw) * 2.5; if (msg) toast(msg); }
// ---- farm: twice-daily checks and the tractor ----
function checkNote(r) {
  const h = farmHalf();
  if (r.complete && r.reward) return ` ${h.label[0]}${h.label.slice(1).toLowerCase()} done — the animals are content. +${r.reward} AFK.`;
  if (r.complete) return ` The ${h.label.toLowerCase()} is already done.`;
  return ` Still to do for the ${h.label.toLowerCase()}: ${r.missing.map((c) => CHECK_ICON[c]).join(' ')}.`;
}
const farmEl = document.createElement('div'); farmEl.id = 'es-farm'; farmEl.className = 'es-farm'; farmEl.hidden = true; document.body.append(farmEl);
function farmHud() {
  if (st.mode !== 'estate' || !st.estate || st.visitor) { farmEl.hidden = true; return; }
  const f = farmSave((s) => farmOf(s, st.estate)), h = farmHalf();
  farmEl.textContent = `${h.label} · ${CHECKS.map((c) => CHECK_ICON[c] + (f.done[c] ? '✓' : '·')).join(' ')} · animals ${mood(f.content)} · field: ${f.field.stage}${f.field.stage === 'planted' ? ' (growing)' : ''}`;
  farmEl.hidden = false;
}
const TOOL = { plow: 'plow', plant: 'plant', harvest: 'harvest' };
function startTractor(b) {
  if (me.horse) dismount();
  const g = b.tractor, w = new THREE.Vector3(); g.getWorldPosition(w); b.root.remove(g); scene.add(g); g.position.copy(w);
  const f = paintField(b), job = nextWork(f.field);
  g.userData.setTool(job ? TOOL[job] : null);
  st.tractor = { g, b, x: w.x, z: w.z, yaw: -Math.PI / 2, v: 0, job, note: 0 };
  me.camYaw = st.tractor.yaw; me.mesh.visible = false;
  toast(job ? `On the tractor with the ${job === 'plow' ? 'plow' : job === 'plant' ? 'seeder' : 'combine header'}. Drive the rows of the field to the west — every strip you cover gets ${job === 'plow' ? 'plowed' : job === 'plant' ? 'planted' : 'harvested'}. W/S drive, A/D steer.` : f.field.stage === 'planted' ? 'The corn is in and growing (six hours). Take her for a spin — the field needs nothing yet.' : 'Nothing to do in the field right now.', 6500);
}
function endTractor() {
  const t = st.tractor; if (!t) return; st.tractor = null; const b = t.b;
  scene.remove(t.g); t.g.position.set(t.x - b.e.x, 0, t.z - b.e.z); t.g.rotation.y = t.yaw; b.root.add(t.g); t.g.userData.setTool(null);
  me.x = t.x + Math.cos(t.yaw) * 2.4; me.z = t.z - Math.sin(t.yaw) * 2.4; me.mesh.visible = true; toast('Parked the tractor.');
}
function driveTractor(dt, f, r, run) {
  const t = st.tractor, top = run ? 9 : 6.5;
  t.v += clamp(f * top - t.v, -6 * dt, 2.5 * dt); if (Math.abs(f) < 0.05) t.v *= Math.pow(0.4, dt);
  t.yaw -= r * dt * 0.9 * clamp(Math.abs(t.v) / 3, 0, 1) * Math.sign(t.v || 1);
  t.x += Math.sin(t.yaw) * t.v * dt; t.z += Math.cos(t.yaw) * t.v * dt;
  const gy = ground(t.x, t.z); t.g.position.set(t.x, gy, t.z); t.g.rotation.y = t.yaw;
  // Nominal straight-line visual rolling: signed center travel / each modeled tire radius.
  for (const w of t.g.userData.wheels) w.rotation.x += t.v * dt / w.userData.rollRadius;
  // the implement on the back works the strip under it
  if (t.job && Math.abs(t.v) > 0.6) {
    const ix = t.x - Math.sin(t.yaw) * 3, iz = t.z - Math.cos(t.yaw) * 3, b = t.b, cell = cellAt(ix - b.e.x, iz - b.e.z);
    if (cell >= 0) {
      const res = farmSave((s) => workCell(s, b.e.id, cell));
      if (res.worked) {
        const fd = paintField(b).field;
        if (res.finished) {
          t.job = nextWork(fd); t.g.userData.setTool(t.job ? TOOL[t.job] : null);
          toast(res.stage === 'plowed' ? 'Field plowed. Swap to the seeder — drive it again to plant.' : res.stage === 'planted' ? 'Corn planted. It grows for six real hours — come back and harvest.' : `Harvest in! The co-op paid +${res.pay} AFK.`, 5500);
        } else if (st.t - t.note > 4) { t.note = st.t; toast(`${fd.cells.length} of ${FIELD.cols * FIELD.rows} strips ${t.job === 'plow' ? 'plowed' : t.job === 'plant' ? 'planted' : 'harvested'}`, 1500); }
      }
    }
  }
  me.x = t.x; me.z = t.z; me.speed = Math.abs(t.v); me.yaw = t.yaw;
  me.camYaw += wrap(t.yaw - me.camYaw) * Math.min(1, dt * 1.5);
  camera.position.set(t.x - Math.sin(me.camYaw) * 12, gy + 6 + me.camPitch * 6, t.z - Math.cos(me.camYaw) * 12); camera.lookAt(t.x, gy + 2, t.z);
}
// the county Mounted Police on their beat around whichever estate you're at
const beat = new PatrolBeat(scene, (x, z) => ground(x, z), BEAT_ROUTE);
function beatFrame(dt) {
  if (!st.estate) return; const b = estates[st.estate];
  if (!beat.at || beat.at[0] !== b.e.x || beat.at[1] !== b.e.z) beat.place(b.e.x, b.e.z);
  beat.visible = !patrol.units.length;
  const near = beat.update(dt, st.t, me.x, me.z);
  if (near && !patrol.units.length) toast(me.horse && me.speed > 10 ? 'The mounted officer calls out: \u201cEasy on the gallop near the road!\u201d' : 'A mounted officer touches the brim of his hat. \u201cEvening.\u201d', 2600);
}

// missions
// Ezmerelda rides along on the chase and puts on the Devil's Rejects soundtrack
let jukebox = null, ezc = null;
const chaseMusic = () => { if (!jukebox || jukebox.off) return; const a = jukebox.play('devilsRejects', 60); if (a && ezc) { ezc.show(true); ezc.dj(a.name, true); } };
const patrol = new MountedPatrol(scene, (x, z) => ground(x, z));
function startMission(def) {
  if (st.mission) endMission(false, '');
  if (def.kind === 'posse') { if (!jukebox) jukebox = createJukebox(); jukebox.warmUp(); if (!ezc) ezc = createCopilot({ name: () => { try { return JSON.parse(localStorage.getItem('bb-truth-ave-v1') || '{}').callsign || null; } catch { return null; } } }); }
  const b = estates[st.estate], tx = b.e.x + Math.sin(def.bearing) * def.dist, tz = b.e.z + Math.cos(def.bearing) * def.dist;
  const m = st.mission = { def, b, target: { x: tx, z: tz }, t: 0, markers: [], rings: [], idx: 0, lostT: 0, patrolAt: 6 };
  const put = (g, x, z) => { g.position.set(x, ground(x, z), z); scene.add(g); m.markers.push(g); return g; };
  if (def.kind === 'wagon') { put(buildMarker('CROSSROADS MARKET', 0xf5b942), tx, tz); startWagon(b); }
  if (def.kind === 'sprint') {
    if (!me.horse || BREEDS[me.horse.userData.breed].role !== 'fast') { const fast = b.horses.find((h) => h.userData.breed === 'thoroughbred' && !h.userData.away) || b.horses.find((h) => BREEDS[h.userData.breed].role === 'fast' && !h.userData.away); if (me.horse) dismount(); if (fast) mount(fast, b); }
    for (let i = 1; i <= def.rings; i++) { const along = def.dist * i, side = (i % 2 ? 1 : -1) * 140, x = me.x + Math.sin(def.bearing) * along + Math.cos(def.bearing) * side, z = me.z + Math.cos(def.bearing) * along - Math.sin(def.bearing) * side; m.rings.push(put(buildMarker(`RING ${i}`, i === def.rings ? 0x22c55e : 0x38e8ff, true), x, z)); }
    m.target = { x: m.rings[0].position.x, z: m.rings[0].position.z };
  }
  if (def.kind === 'posse') { if (!me.horse) { const h = b.horses.find((x) => x.userData.breed === 'arabian' && !x.userData.away) || b.horses.find((x) => BREEDS[x.userData.breed].role !== 'pet' && !x.userData.away); if (h) mount(h, b); } put(buildMarker('RIVER CROSSING', 0x38bdf8), tx, tz); }
  $('es-mission').hidden = false; $('es-mission-name').textContent = def.name;
  toast(def.brief, 6500);
}
function missionFrame(dt) {
  const m = st.mission; if (!m) return; m.t += dt;
  const d = Math.hypot(m.target.x - me.x, m.target.z - me.z), left = m.def.time - m.t, el = $('es-mission');
  let line = `${Math.round(d).toLocaleString()} m to go · ${fmtT(Math.max(0, left))} left`;
  if (m.def.kind === 'wagon') { if (!st.wagon) return endMission(false, 'The hay never made it.'); if (d < 14) return endMission(true, 'Hay delivered to the crossroads market. The farmers wave you off.'); }
  if (m.def.kind === 'sprint') {
    line = `RING ${m.idx + 1}/${m.def.rings} · ${Math.round(d)} m · ${fmtT(m.t)}`;
    if (d < 7) { m.rings[m.idx].visible = false; m.idx++; if (m.idx >= m.def.rings) return endMission(true, `Sprint finished in ${fmtT(m.t)}.`); m.target = { x: m.rings[m.idx].position.x, z: m.rings[m.idx].position.z }; toast(`Ring ${m.idx} ✓`, 900); }
  }
  if (m.def.kind === 'posse') {
    if (m.t > m.patrolAt && !patrol.units.length) { patrol.spawn(me.x, me.z, me.yaw, 3); chaseMusic(); toast('MOUNTED PATROL — "Pull up and hand over that page!" Ride!', 4000); }
    if (patrol.units.length) {
      const r = patrol.update(dt, st.t, me.x, me.z, me.speed);
      line += ` · patrol ${Math.round(r.nearest)} m`; el.classList.toggle('hot', r.nearest < 60);
      if (r.caught) return endMission(false, 'The Mounted Patrol rode you down and took the page. Back to the estate.', true);
      m.lostT = r.nearest > 900 ? m.lostT + dt : 0;
      if (m.lostT > 12) return endMission(true, 'You lost the Mounted Patrol in the hills. The page is yours.');
    }
    if (d < 25) return endMission(true, 'You made the river crossing. The Mounted Patrol reins in at the bank.');
  }
  if (left <= 0) return endMission(false, 'Out of time.');
  $('es-mission-line').textContent = line;
}
function endMission(ok, msg, caught = false) {
  record.end(ok ? 'mission done' : 'mission failed');
  const m = st.mission; if (!m) return; st.mission = null;
  for (const g of m.markers) scene.remove(g); patrol.clear(); if (m.def.kind === 'posse') { jukebox?.stop(); ezc?.show(false); } $('es-mission').hidden = true; $('es-mission').classList.remove('hot');
  if (st.wagon && ok) endWagon(null);
  if (ok) { const v = patchSave((s) => { s.afk = (s.afk ?? 250) + m.def.reward; if (m.def.kind === 'sprint') { s.horseBest = s.horseBest || {}; s.horseBest[m.def.id] = Math.min(s.horseBest[m.def.id] || 1e9, m.t); } }); toast(`${msg} +${m.def.reward} AFK (${v.afk.toLocaleString()} AFK).`, 5000); }
  else if (msg) toast(msg, 4500);
  if (caught) fade(() => { if (st.wagon) endWagon(null); if (me.horse) { const h = me.horse; dismount(); const home = Object.values(estates).find((x) => x.horses.includes(h)); if (home && h.parent === scene) { st.loose = st.loose.filter((x) => x !== h); toHome(h, home); h.position.set(rnd(80, 140), 0, rnd(25, 80)); } } placeAtEstate(m.b.e.id); });
}
$('es-mission-quit').addEventListener('click', () => { if (st.wagon) endWagon(null); endMission(false, 'Mission abandoned.'); });

/* ---------------- flight ---------------- */
let jet = null, jetMesh = null, cockpit = null, av = null, atc = null, plan = null, airborne = false;
const sayRadio = radioVoices(() => !st.muteRadio);
const say = (who, text) => { duckFor(text); sayRadio(who, text); };
const pfdCanvas = () => av && av.pfd;
function buildCockpit(avx) {
  const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.8 }), trim = new THREE.MeshStandardMaterial({ color: 0x2a2e35, roughness: 0.5, metalness: 0.4 });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.12), dark); panel.position.set(0, 1.55, -2.95); panel.rotation.x = -0.25; g.add(panel);
  const glare = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.32), trim); glare.position.set(0, 1.84, -2.86); g.add(glare);
  const scr = (tex, x) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.set(x, 1.56, -2.885); m.rotation.x = -0.25; g.add(m); return m; };
  scr(avx.pfdTex, -0.36); scr(avx.mfdTex, 0.36);
  // canopy bow overhead and slim side frames well out of the way
  const bow = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 0.08), trim); bow.position.set(0, 2.62, -1.7); g.add(bow);
  for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.6), trim); rail.position.set(0.86 * s, 1.72, -2.1); g.add(rail); }
  const stick = new THREE.Group(); stick.position.set(-0.78, 1.2, -2.25); stick.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.22, 8), trim)); const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.08, 4, 8), dark); grip.position.y = 0.14; stick.add(grip); g.add(stick);
  const quad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.3), dark); quad.position.set(0, 1.25, -2.4); g.add(quad);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.03), new THREE.MeshStandardMaterial({ color: 0xdddddd })); lever.position.set(0, 1.36, -2.4); g.add(lever);
  const caps = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: 0xd90429, emissive: 0x400000 })); caps.position.set(0, 2.4, -2.1); g.add(caps);
  g.userData = { stick, lever };
  return g;
}
const EYE = new THREE.Vector3(-0.3, 2.0, -2.05), BASE_EYE = EYE.clone();
function pickAircraft(id) { if (!AIRCRAFT[id]) return; st.aircraft = id; patchSave((s) => { s.aircraft = id; }); }
function startFlight(fromId, toId, resume = null) {
  if (fight.active) { netSend({ t: 'raid-quit' }); fight.stop(true); raid.side = null; toast('You left the fight.', 2500); }
  const from = ESTATE[fromId], to = toId ? ESTATE[toId] : null, rw = runwayOf(from);
  const type = (resume && resume.type) || st.aircraft, AC = AIRCRAFT[type]; st.flying = type;
  jet = new JetCore(type, { kernel: true }); jet.msl0 = MSL0; jet.ground = ground; EYE.fromArray(AC.eye); jet.wind = { dir: (250 + Math.random() * 50) * Math.PI / 180, kt: 4 + Math.random() * 10, gust: 0.6 + Math.random() * 0.8 };
  const fx = Math.sin(rw.heading), fz = -Math.cos(rw.heading);
  jet.place(rw.x - fx * (rw.length / 2 - 70), rw.z - fz * (rw.length / 2 - 70), rw.heading); jet.flaps = 1;
  if (resume) { jet.pos.fromArray(resume.pos); jet.vel.fromArray(resume.vel); Object.assign(jet, { heading: resume.heading, pitch: resume.pitch, roll: resume.roll, n1: resume.n1, throttle: resume.throttle, flaps: resume.flaps, gear: resume.gear, onGround: resume.onGround }); jet.updateQuat(); }
  if (jetMesh) scene.remove(jetMesh);
  jetMesh = buildAircraft(type); scene.add(jetMesh);
  for (const b of Object.values(estates)) for (const f of b.fleet) f.mesh.visible = !(b.e.id === fromId && f.id === type); // it's out of the hangar
  av = new GlassAvionics(); av.unlockAudio();
  cockpit = buildCockpit(av); cockpit.position.copy(EYE).sub(BASE_EYE); jetMesh.add(cockpit);
  const dest = to || from, rwTo = runwayOf(dest);
  plan = { from, to: dest, dist: Math.hypot(rwTo.x - rw.x, rwTo.z - rw.z), dir: rwTo.x >= rw.x ? 1 : -1, rwyFrom: rw, rwyTo: rwTo, local: !to };
  atc = new ATC(plan, { callsign: CALLSIGN, say, radio: AC.radio, ceiling: AC.ceiling });
  atc.onLine = (e) => { const log = $('es-radio-log'), d = document.createElement('div'); d.className = e.who; d.textContent = `${e.who === 'atc' ? atc.facility.toUpperCase() : CALLSIGN}: ${e.text}`; log.prepend(d); while (log.children.length > 6) log.lastChild.remove(); };
  if (resume && resume.atc) { atc.phase = resume.atc.phase; atc.cleared = resume.atc.cleared; atc.freq = resume.atc.freq; atc.facility = resume.atc.facility; atc.target = resume.atc.target; atc.fieldInSight = resume.atc.fieldInSight; }
  airborne = !jet.onGround; st.rate = 1; st.mode = 'flight'; st.capsArm = 0; st.ended = false; st.paused = false; st.apTarget = null; me.mesh.visible = false; jetMesh.visible = true;
  jetMesh.userData.chute.visible = jetMesh.userData.lines.visible = false;
  $('es-hud').hidden = true; $('es-plan').hidden = true; $('es-fly').hidden = false; $('es-menu').hidden = true;
  const cl = $('es-cluster'); cl.textContent = ''; cl.append(av.pfd, av.mfd);
  musicJukebox(); st.musicAt = null; st.patrolDone = false; airPatrol.stop();
  st.engine?.stop(); sfx.unlock(); const [ek, eo] = ENGINE[type] || ENGINE.sj50; st.engine = sfx.engine(ek, eo); st.lastTd = null;
  setView(st.view);
  if (!resume) toast(to ? `${AC.name} lined up on runway ${rw.ident} at ${from.estate}. Press T to call for your clearance to ${to.estate}, then full throttle (Shift).` : `Lined up on runway ${rw.ident}. Local flight — fly the pattern and land back here.`, 7000);
  else toast(`Back in the air, ${Math.round(Math.hypot(rwTo.x - jet.pos.x, rwTo.z - jet.pos.z) / 1852)} NM from ${dest.estate}.`, 4000);
}
function setView(v) { st.view = v; document.body.classList.toggle('cockpit', v === 'cockpit'); if (cockpit) cockpit.visible = v === 'cockpit'; for (const m of jetMesh?.userData.shell || []) m.visible = v !== 'cockpit'; camera.fov = v === 'cockpit' ? 72 : 60; camera.updateProjectionMatrix(); }
const look = { yaw: 0, pitch: -0.2 };
function flightInput() {
  const k = (c) => !chatTyping() && keys.has(c);
  let pitch = (k('KeyS') || k('ArrowDown') ? 1 : 0) - (k('KeyW') || k('ArrowUp') ? 1 : 0);
  let roll = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0);
  let yaw = (k('KeyE') ? 1 : 0) - (k('KeyQ') ? 1 : 0);
  pitch += -touchStick.y; roll += touchStick.x;
  const pad = navigator.getGamepads?.()[0];
  if (pad) { const dz = (v) => (Math.abs(v) < 0.12 ? 0 : v); roll += dz(pad.axes[0]); pitch += dz(pad.axes[1]); yaw += (pad.buttons[5]?.value || 0) - (pad.buttons[4]?.value || 0); const thr = (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0); if (Math.abs(thr) > 0.05) jet.throttle = clamp(jet.throttle + thr * 0.6 / 60, 0, 1); }
  return { pitch: clamp(pitch, -1, 1), roll: clamp(roll, -1, 1), yaw: clamp(yaw, -1, 1), brakes: k('KeyB') || k('Space') || touchHold.has('KeyB') || (pad?.buttons[1]?.pressed ?? false) };
}
function flyFrame(dt) {
  const inp = flightInput();
  if (!chatTyping()) { if (keys.has('ShiftLeft') || keys.has('ShiftRight')) jet.throttle = clamp(jet.throttle + 0.5 * dt, 0, 1); if (keys.has('ControlLeft') || keys.has('ControlRight')) jet.throttle = clamp(jet.throttle - 0.5 * dt, 0, 1); }
  if (touchHold.has('KeyQ')) inp.yaw = -1; if (touchHold.has('KeyE')) inp.yaw = 1;
  if (thrSlider.dragging) jet.throttle = thrSlider.value; else thrSlider.el.value = String(Math.round(jet.throttle * 100));
  // sim rate only on autopilot, well above the ground
  if (st.rate > 1 && (!jet.ap || jet.agl < 450 || jet.ap.mode === 'land')) { st.rate = 1; toast('Sim rate back to 1× (autopilot off, landing, or low).'); }
  const steps = st.rate; for (let i = 0; i < steps; i++) jet.step(dt, inp);
  if (jet.apDisc) { jet.apDisc = false; toast('Autopilot disconnected (stick input).'); }
  if (!jet.onGround && jet.agl > 30) airborne = true;
  st.engine?.update({ n1: jet.n1, ias: jet.ias * KT, gs: jet.gs, onGround: jet.onGround, inside: st.view === 'cockpit', vol: st.paused ? 0 : 1 });
  if (jet.touchdown && jet.touchdown !== st.lastTd) { st.lastTd = jet.touchdown; if (jet.touchdown.ok) sfx.chirp(Math.min(1, 0.3 + jet.touchdown.fpm / 700)); }
  // jet mesh + chute
  jetMesh.position.set(jet.pos.x, jet.pos.y - jet.ac.gearHeight, jet.pos.z);
  if (jetMesh.userData.prop) jetMesh.userData.prop.rotation.z += jet.n1 * dt * 70; jetMesh.quaternion.copy(jet.q);
  jetMesh.userData.gear.visible = jet.gear || !jet.ac.retract; jetMesh.userData.strobe.visible = Math.floor(st.t * 1.2 % 1 * 10) === 0;
  if (jet.caps) { jetMesh.userData.chute.visible = jetMesh.userData.lines.visible = true; }
  if (cockpit) { cockpit.userData.stick.rotation.set(-inp.pitch * 0.3, 0, -inp.roll * 0.3); cockpit.userData.lever.position.z = -2.4 - jet.throttle * 0.1; }
  // destination, ATC, displays
  const dest = plan.rwyTo, dist = Math.hypot(dest.x - jet.pos.x, dest.z - jet.pos.z);
  atc.update(dt * steps, jet, dist);
  // altitude preselect: the autopilot follows the altitude ATC assigns
  if (jet.ap && jet.ap.mode === 'nav' && atc.target && atc.target !== st.apTarget) { st.apTarget = atc.target; jet.ap.alt = atc.target / FT - MSL0; toast(`AP: new altitude ${atc.target.toLocaleString()} ft`, 1800); }
  const fd = flightDirector(dist);
  st.avT = (st.avT || 0) + dt; if (st.avT > 1 / 15) { av.update(jet, { dt: st.avT, t: st.t, fd, dest: plan.to, ap: jet.ap, atc }); st.avT = 0; }
  $('es-freq').textContent = `COM1 ${atc.freq}`; $('es-fac').textContent = atc.facility; $('b-ptt-t').textContent = atc.nextCall(jet);
  $('b-ap').classList.toggle('on', !!jet.ap && jet.ap.mode !== 'land'); $('b-land').classList.toggle('on', !!jet.ap && jet.ap.mode === 'land');
  $('b-ap').textContent = `AP (Z)${st.rate > 1 ? ` · ${st.rate}×` : ''}`;
  // camera
  if (st.view === 'cockpit') {
    const eye = EYE.clone().applyQuaternion(jet.q).add(jetMesh.position);
    camera.position.copy(eye);
    const q = jet.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ')));
    camera.quaternion.copy(q);
  } else {
    const back = new THREE.Vector3(0, 4.2, 17).applyAxisAngle(new THREE.Vector3(0, 1, 0), -jet.heading + look.yaw);
    const target = jetMesh.position.clone().add(back); camera.position.lerp(target, Math.min(1, dt * 4)); camera.lookAt(jetMesh.position.x, jetMesh.position.y + 1.6, jetMesh.position.z);
  }
  airChaseFrame(dt); flightMusic();
  // CAPS arm timeout
  if (st.capsArm > 0) st.capsArm -= dt;
  // outcomes
  if (jet.crashed && !st.ended) { if (st.story) storyFail('The run ended in a field. Try the leg again from the stable.'); st.ended = true; toast(jet.touchdown?.grade === 'GEAR UP — belly landing' ? 'Gear up! She slid to a stop on her belly. Everyone walks away.' : 'CRASH. Everyone is okay — this time.', 5000); setTimeout(() => fade(() => endFlight(plan.from.id, 'The tow truck brought you home.')), 3500); }
  else if (jet.onGround && airborne && jet.gs < 1.2 && !st.ended) landed();
}
function flightDirector(dist) {
  if (!jet || jet.onGround) return null;
  const rw = plan.rwyTo;
  if (atc.phase === 'approach' || atc.phase === 'ctaf' || atc.phase === 'final' || dist < 15000 || plan.local) { const g = jet.landGuidance(rw); return { hdg: g.hdg, alt: g.alt, spd: g.spd, gamma: g.path ?? undefined }; }
  const hdg = Math.atan2(rw.x - jet.pos.x, -(rw.z - jet.pos.z)), alt = (atc.target || 3000) / FT - MSL0;
  return { hdg, alt, spd: jet.ac.vcruise, gamma: clamp((alt - jet.pos.y) * 0.004, -0.11, 0.12) };
}
function onStrip(e) {
  const rw = runwayOf(e), fx = Math.sin(rw.heading), fz = -Math.cos(rw.heading), dx = jet.pos.x - rw.x, dz = jet.pos.z - rw.z;
  return Math.abs(dx * fx + dz * fz) < rw.length / 2 + 40 && Math.abs(dx * -fz + dz * fx) < rw.width / 2 + 25;
}
function landed() {
  st.ended = true; const where = ESTATES.find(onStrip), td = jet.touchdown;
  const grade = td ? `${td.grade} · ${Math.round(td.fpm)} fpm at ${Math.round(td.kt)} kt` : '';
  if (jet.caps) { toast(`Down under the canopy. ${grade}`, 5000); setTimeout(() => fade(() => endFlight(nearestEstate().id, 'A crane and a flatbed brought her home.')), 3000); return; }
  if (!where) { toast(`You put her down in a field. ${grade}. A tow is on the way.`, 5000); setTimeout(() => fade(() => endFlight(nearestEstate().id, 'Towed to the nearest strip.')), 3500); return; }
  if (st.story && st.story.phase === 'air') {
    if (where.id === st.story.to) { toast(`Down at ${where.estate}. ${grade}`, 4000); setTimeout(() => fade(() => { endFlight(where.id, null, !deeds().owned.includes(where.id)); storyArrive(where); }), 2200); return; }
    storyFail(`Wrong strip — the run goes to ${ESTATE[st.story.to].estate}. Start the leg again from the stable.`);
  }
  const owned = deeds().owned.includes(where.id), hj = where.id === 'kc' ? heistJob('pilot') : '';
  toast(`Welcome to ${where.estate}. ${grade}${hj ? ' ' + hj : ''}`, hj ? 9000 : 5000);
  setTimeout(() => {
    if (owned) fade(() => { endFlight(where.id); showChapter(where); });
    else { endFlight(where.id, null, true); showForSale(where); }
  }, 2600);
}
function nearestEstate() { return ESTATES.slice().sort((a, b) => Math.hypot(a.x - jet.pos.x, a.z - jet.pos.z) - Math.hypot(b.x - jet.pos.x, b.z - jet.pos.z))[0]; }
function endFlight(id, msg, visitor = false) {
  record.end('landed');
  st.mode = 'estate'; st.ended = false; st.rate = 1; if (jet) jet.setAutopilot(null);
  const b = estates[id]; if (jetMesh) { scene.remove(jetMesh); jetMesh = null; } cockpit = null;
  for (const e of Object.values(estates)) for (const f of e.fleet) f.mesh.visible = true; // every hangar has the whole fleet
  jet = null; atc = null; plan = null; window.speechSynthesis?.cancel(); st.engine?.stop(); st.engine = null;
  airPatrol.stop(); chaseEl.hidden = true; st.hotFlight = false; if (!st.story) jukebox?.stop();
  $('es-fly').hidden = true; $('es-hud').hidden = false; document.body.classList.remove('cockpit');
  placeAtEstate(id, { x: b.parking.x - 12, z: b.parking.z + 14, yaw: Math.PI });
  st.visitor = visitor; if (msg) toast(msg, 4000); autosave();
}

/* ---------------- in-flight music (takes turns with ATC) and the Missouri Air Patrol ---------------- */
function musicJukebox() { if (!jukebox) jukebox = createJukebox(); jukebox.warmUp(); return jukebox; }
function copilot() { if (!ezc) ezc = createCopilot({ name: () => loadSave().callsign || null }); return ezc; }
// ATC and the pilot talk over the music: it ducks while a call is on the radio, then comes back up
function duckFor(text) {
  if (!jukebox || !jukebox.artist) return;
  jukebox.volume(8); clearTimeout(duckFor.t);
  duckFor.t = setTimeout(() => { if (jukebox && jukebox.artist) jukebox.volume(st.mode === 'flight' ? 50 : 60); }, Math.max(2500, text.length * 70));
}
function flightMusic() {
  if (!jukebox || jukebox.off || !airborne || !jet) return;
  if (st.story && st.story.phase === 'air' && airPatrol.on) return; // the chase keeps its own soundtrack
  const near = nearestEstate().id;
  if (near !== st.musicAt) { st.musicAt = near; const a = jukebox.play(pickFor(near), 50); if (a) { copilot(); ezc.dj(a.name); } }
}
const airPatrol = new AirPatrol(scene, () => {
  const m = buildAircraft('mule', { paint: 0x1d3f8f, stripe: 0xf2f2f2 });
  const strobe = new THREE.Group(); const red = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a2a })); red.position.set(-0.6, 3.4, 1); const blue = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3b82f6 })); blue.position.set(0.6, 3.4, 1); strobe.add(red, blue); m.add(strobe); m.userData.strobe = red;
  const tag = buildMarker('MISSOURI AIR PATROL', 0x60a5fa); tag.children[0].visible = false; tag.scale.setScalar(0.5); m.add(tag);
  return m;
});
const chaseEl = document.createElement('div'); chaseEl.id = 'es-chase'; chaseEl.className = 'es-chase'; chaseEl.hidden = true; document.body.append(chaseEl);
function patrolCall(kind) { const a = PATROL_CALLS[kind], text = a[Math.floor(Math.random() * a.length)].replace(/\{cs\}/g, 'November seven zero Hotel Romeo'); radioLine('atc', text, 'MO AIR PATROL'); say('atc', text); }
function radioLine(who, text, fac) { const log = $('es-radio-log'), d = document.createElement('div'); d.className = who; d.textContent = `${fac}: ${text}`; log.prepend(d); while (log.children.length > 6) log.lastChild.remove(); }
function airChaseFrame(dt) {
  const wants = st.hotFlight || (st.story && st.story.phase === 'air');
  if (wants && !airPatrol.on && !st.patrolDone && airborne && jet.agl > 250) {
    airPatrol.launch(jet); st.rate = 1; patrolCall('launch'); st.patrolCloseT = 0;
    if (jukebox && !jukebox.off) { const a = jukebox.play('devilsRejects', 55); if (a) { copilot(); ezc.show(true); ezc.say('{n}, Missouri Air Patrol behind us. Get low in the hills or outrun him. I put the chase music on.', {}, 0, true); } }
    toast('MISSOURI AIR PATROL is on your tail. Shake it: get 5 NM clear, or drop under 500 ft for 15 seconds so their radar loses you in the hills.', 7000);
  }
  if (!airPatrol.on) { chaseEl.hidden = true; return; }
  if (st.rate > 1) st.rate = 1;
  const r = airPatrol.update(dt, jet, jet.agl);
  chaseEl.hidden = false; chaseEl.classList.toggle('hot', r.dist < 1200);
  chaseEl.textContent = `🚨 MO AIR PATROL ${r.dist < 1852 ? Math.round(r.dist) + ' m' : (r.dist / 1852).toFixed(1) + ' NM'} behind${r.hold > 1 ? ` · ON YOUR WING ${Math.ceil(10 - r.hold)}s` : ''}${r.low > 1 ? ` · low in the hills ${Math.floor(r.low)}/15 s` : ''}`;
  if (r.hold > 3 && st.t - (st.patrolCloseT || -99) > 20) { st.patrolCloseT = st.t; patrolCall('close'); }
  if (r.state === 'lost') {
    airPatrol.stop(); st.patrolDone = true; chaseEl.hidden = true; patrolCall('lost'); st.musicAt = null;
    if (st.story) st.story.shook = true;
    toast('You shook the Missouri Air Patrol. They\u2019re heading home.', 4500); if (ezc) ezc.say('Clean. Nobody on the radar but us, {n}.', {}, 0, true);
  } else if (r.state === 'busted' && !st.ended) {
    airPatrol.stop(); st.patrolDone = true; st.ended = true; chaseEl.hidden = true; patrolCall('busted');
    toast('The Air Patrol escorted you down. They towed you back home.', 5000);
    const from = plan.from.id; if (st.story) storyFail('The Air Patrol forced you down. The ledger went back with you — try the leg again.');
    setTimeout(() => fade(() => endFlight(from, null)), 3500);
  }
}
/* ---------------- THE LEDGER RUN — the story chase across Missouri ---------------- */
function storyPanel(kicker, title, text, btn, fn) {
  $('es-story-kicker').textContent = kicker; $('es-story-title').textContent = title; $('es-story-text').textContent = text;
  $('es-story-go').textContent = btn; $('es-story-go').onclick = () => { $('es-story').hidden = true; fn?.(); }; $('es-story').hidden = false;
}
function startStory() {
  const run = runOf(loadSave()), leg = LEDGER_RUN[run.leg]; if (st.mission) endMission(false, '');
  musicJukebox(); copilot();
  fade(() => {
    if (st.estate !== leg.from) placeAtEstate(leg.from);
    st.story = { leg: run.leg, phase: 'brief', to: leg.to, hot: run.leg > 0 && !!loadSave().ledgerRun?.hot };
    storyPanel(`THE LEDGER RUN · ${run.leg + 1} OF ${LEDGER_RUN.length}`, leg.title, leg.intro, 'Ride for the hangar ▸', storyRide);
  });
}
function storyRide() {
  const s = st.story, b = estates[st.estate], plane = b.fleet.find((f) => f.id === st.aircraft) || b.fleet[0];
  if (!me.horse) { const h = b.horses.find((x) => x.userData.breed === 'arabian' && !x.userData.away) || b.horses.find((x) => BREEDS[x.userData.breed].role === 'fast' && !x.userData.away); if (h) mount(h, b); }
  s.phase = 'ride'; s.target = { x: plane.x, z: plane.z + 8 }; s.plane = plane.id;
  s.marker = buildMarker(`THE HANGAR · ${AIRCRAFT[plane.id].name}`, 0x22c55e); s.marker.position.set(s.target.x, ground(s.target.x, s.target.z), s.target.z); scene.add(s.marker);
  patrol.spawn(me.x, me.z, me.yaw, 3); if (s.hot) for (const u of patrol.units) { u.userData.x = me.x + (u.userData.x - me.x) * 0.6; u.userData.z = me.z + (u.userData.z - me.z) * 0.6; }
  chaseMusic();
  $('es-mission').hidden = false; $('es-mission-name').textContent = 'THE LEDGER RUN';
  toast(s.hot ? 'They radioed ahead — the Mounted Police are already close. Ride!' : 'Mounted Police coming up the lane. Ride for the hangar!', 5000);
}
function storyFrame(dt) {
  const s = st.story; if (!s || s.phase !== 'ride') return;
  const d = Math.hypot(s.target.x - me.x, s.target.z - me.z), r = patrol.update(dt, st.t, me.x, me.z, me.speed);
  $('es-mission-line').textContent = `${Math.round(d)} m to the hangar · police ${Math.round(r.nearest)} m`; $('es-mission').classList.toggle('hot', r.nearest < 60);
  if (r.caught) { storyFail('The Mounted Police rode you down before you reached the hangar. Catch your breath — and try the leg again.'); fade(() => { if (me.horse) dismount(); placeAtEstate(st.estate); }); return; }
  if (d < 12) {
    scene.remove(s.marker); patrol.clear(); $('es-mission').hidden = true; if (me.horse) dismount();
    s.phase = 'air'; st.patrolDone = false; pickAircraft(s.plane);
    toast('Into the cockpit — get her in the air! The Air Patrol will be up after you.', 4000);
    startFlight(st.estate, s.to);
  }
}
function storyFail(msg) {
  const s = st.story; if (!s) return; if (s.marker) scene.remove(s.marker); patrol.clear(); airPatrol.stop(); $('es-mission').hidden = true; $('es-mission').classList.remove('hot');
  st.story = null; jukebox?.stop(); ezc?.show(false); toast(msg, 5500);
}
function storyArrive(where) {
  const s = st.story, hot = airPatrol.on || !s.shook; airPatrol.stop(); chaseEl.hidden = true;
  const res = farmSave((sv) => finishLeg(sv, hot)), leg = LEDGER_RUN[s.leg];
  st.story = null; jukebox?.stop(); ezc?.show(false);
  const pay = `+${res.pay} AFK${hot ? ' (they were still on you — half pay, and the riders start close next time)' : ' (clean landing — full pay)'}`;
  if (res.done) storyPanel('THE LEDGER RUN · COMPLETE', 'Out in the open', `${leg.arrive} ${pay}.`, 'Walk the grounds ▸');
  else storyPanel(`THE LEDGER RUN · LEG ${s.leg + 1} DONE`, where.estate, `${leg.arrive} ${pay}.`, `Next: ${res.next.title} ▸`, startStory);
}

/* ---------------- story chapters ---------------- */
function showChapter(e) {
  $('es-story-kicker').textContent = `${e.city.toUpperCase()} · CHAPTER`; $('es-story-title').textContent = e.chapter.title; $('es-story-text').textContent = e.chapter.text; $('es-story').hidden = false;
  $('es-story-go').textContent = 'Walk the grounds ▸';
  $('es-story-go').onclick = () => { $('es-story').hidden = true; window.speechSynthesis?.cancel(); };
  if (window.speechSynthesis && !st.muteRadio) { const u = new SpeechSynthesisUtterance(e.chapter.text); u.rate = 0.98; u.pitch = 0.92; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); }
  patchSave((s) => { s.chapters = [...new Set([...(s.chapters || []), e.id])]; });
}
function showForSale(e) {
  const cost = priceOf(e.id), d = deeds();
  $('es-story-kicker').textContent = `${e.city.toUpperCase()} · FOR SALE`; $('es-story-title').textContent = `${e.estate} is for sale`;
  $('es-story-text').textContent = `You landed at ${e.estate} outside ${e.city}. The deed is ${cost ? cost.toLocaleString() + ' AFK' : 'free (your first)'} — you have ${d.afk.toLocaleString()} AFK. Buy it and it's yours: the house, the garage, the horses, the strip.`;
  $('es-story-go').textContent = d.afk >= cost ? `Buy ${e.estate} ▸` : 'Look around as a visitor ▸';
  $('es-story-go').onclick = () => { if (d.afk >= cost) { const r = buyDeed(e.id); if (r.ok) { st.visitor = false; netSend({ t: 'deeds', list: deeds().owned }); showChapter(e); return; } } $('es-story').hidden = true; };
  netSend({ t: 'ranch-who', estate: e.id }); raid.askFor = e.id;
  $('es-story').hidden = false;
}

/* ---------------- flight plan panel ---------------- */
function openPlan() {
  const here = st.estate, d = deeds(), box = $('es-dests'); box.textContent = '';
  // THE HANGAR: pick the airplane
  const hangar = document.createElement('div'); hangar.className = 'es-hangar'; hangar.setAttribute('role', 'radiogroup'); hangar.setAttribute('aria-label', 'Choose an aircraft');
  for (const ac of Object.values(AIRCRAFT)) {
    const c = document.createElement('button'); c.type = 'button'; c.className = 'es-ac' + (ac.id === st.aircraft ? ' on' : ''); c.setAttribute('aria-pressed', String(ac.id === st.aircraft));
    c.innerHTML = `<b>${ac.name}</b><small>${ac.kind} · ${ac.seats} seat${ac.seats > 1 ? 's' : ''}</small><span>${Math.round(ac.vcruise * KT)} kt cruise · lands at ${Math.round(ac.vapp * KT)} kt · ${(ac.ceiling / 1000).toFixed(0)}k ft${ac.caps ? ' · parachute' : ''}${ac.retract ? '' : ' · fixed gear'}</span><i>${ac.blurb}</i>`;
    c.addEventListener('click', () => { pickAircraft(ac.id); openPlan(); });
    hangar.append(c);
  }
  box.append(hangar);
  const h = document.createElement('div'); h.className = 'es-kicker'; h.textContent = `DESTINATION · ${AIRCRAFT[st.aircraft].name}`; box.append(h);
  $('es-cs').textContent = CALLSIGN;
  for (const e of ESTATES) {
    if (e.id === here) continue;
    const owned = d.owned.includes(e.id), rw = runwayOf(e), a = runwayOf(ESTATE[here]), nm = Math.hypot(rw.x - a.x, rw.z - a.z) / 1852;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'es-btn es-dest';
    b.innerHTML = `<b>${owned ? '✈' : '🏷'} ${e.estate} · ${e.city}</b><span>${Math.round(nm)} NM · runway ${rw.ident} · ~${Math.round(nm / (AIRCRAFT[st.aircraft].vcruise * KT) * 60 + 8)} min at 1× ${owned ? '' : '· for sale — land and look, buy on arrival'}</span>`;
    b.addEventListener('click', () => startFlight(here, e.id)); box.append(b);
  }
  const hot = document.createElement('button'); hot.type = 'button'; hot.className = 'es-btn es-dest' + (st.hotFlight ? ' on' : ''); hot.setAttribute('aria-pressed', String(!!st.hotFlight));
  hot.innerHTML = `<b>🚨 Hot flight ${st.hotFlight ? 'ON' : 'off'}</b><span>The Missouri Air Patrol comes up after you once you're airborne. Shake them low in the hills or outrun them.</span>`;
  hot.addEventListener('click', () => { st.hotFlight = !st.hotFlight; openPlan(); }); box.append(hot);
  const loc = document.createElement('button'); loc.type = 'button'; loc.className = 'es-btn es-dest'; loc.innerHTML = '<b>↺ Local flight</b><span>Take off, fly around the estate, land back here</span>'; loc.addEventListener('click', () => startFlight(here, null)); box.append(loc);
  $('es-plan').hidden = false;
}
$('es-plan-close').addEventListener('click', () => { $('es-plan').hidden = true; });

/* ---------------- menu, deeds, continue ---------------- */
function renderMenu() {
  const d = deeds(), sv = loadSave(); $('es-afk').textContent = d.afk.toLocaleString();
  const box = $('es-deeds'); box.textContent = '';
  for (const e of ESTATES) {
    const owned = d.owned.includes(e.id), cost = priceOf(e.id), el = document.createElement('div'); el.className = 'es-deed' + (owned ? ' owned' : ''); el.style.setProperty('--a', e.accent);
    el.innerHTML = `<b>${e.estate}</b><small>${e.city} · runway ${runwayOf(e).ident} · ${AIRSPACE_NM} NM private airspace · ${fmtGPS(e.lon, e.lat)}</small><small>${owned ? 'YOUR ESTATE' : cost ? `${cost.toLocaleString()} AFK` : 'FREE — your first deed'}</small><div class="row"></div>`;
    const row = el.querySelector('.row');
    const go = document.createElement('button'); go.type = 'button'; go.className = 'es-btn' + (owned ? ' gold' : '');
    go.textContent = owned ? 'Go home ▸' : cost === 0 ? 'Claim the deed ▸' : d.afk >= cost ? `Buy · ${cost.toLocaleString()} AFK` : `Need ${(cost - d.afk).toLocaleString()} more AFK`;
    go.disabled = !owned && d.afk < cost;
    go.addEventListener('click', () => {
      if (!owned) { const r = buyDeed(e.id); if (!r.ok) { toast(`You need ${r.need} more AFK — run Truth Ave or a Ledger city to earn it.`); return; } netSend({ t: 'deeds', list: deeds().owned }); toast(r.reason === 'free' ? `${e.estate} is yours. Welcome home.` : `Bought ${e.estate} for ${r.cost} AFK.`); }
      enterEstate(e.id, true);
    });
    row.append(go); box.append(el);
  }
  const last = sv.estateLast, c = $('es-continue');
  if (last && ESTATE[last.id || last.from]) {
    c.hidden = false;
    c.textContent = last.mode === 'flight' ? `CONTINUE ▸ in flight to ${ESTATE[last.to]?.estate || 'home'}, ${Math.round(last.nm)} NM out` : `CONTINUE ▸ at ${ESTATE[last.id].estate}, ${ESTATE[last.id].city}`;
  } else c.hidden = true;
}
$('es-continue').addEventListener('click', () => {
  const last = loadSave().estateLast; if (!last) return;
  $('es-menu').hidden = true;
  if (last.mode === 'flight' && last.jet) { placeAtEstate(last.from); startFlight(last.from, last.to === last.from ? null : last.to, { ...last.jet, atc: last.atc }); }
  else enterEstate(last.id, false, last.x !== undefined ? { x: last.x, z: last.z, yaw: last.yaw } : null);
});
function enterEstate(id, story, spot) {
  $('es-menu').hidden = true; $('es-hud').hidden = false; st.mode = 'estate'; placeAtEstate(id, spot); paintField(estates[id]);
  const seen = loadSave().chapters || [];
  if (story && !seen.includes(id)) showChapter(ESTATE[id]);
  autosave();
}
function autosave() {
  patchSave((s) => {
    if (st.mode === 'flight' && jet && plan) s.estateLast = { mode: 'flight', from: plan.from.id, to: plan.to.id, nm: Math.hypot(plan.rwyTo.x - jet.pos.x, plan.rwyTo.z - jet.pos.z) / 1852, jet: { type: jet.ac.id, pos: jet.pos.toArray(), vel: jet.vel.toArray(), heading: jet.heading, pitch: jet.pitch, roll: jet.roll, n1: jet.n1, throttle: jet.throttle, flaps: jet.flaps, gear: jet.gear, onGround: jet.onGround }, atc: { phase: atc.phase, cleared: atc.cleared, freq: atc.freq, facility: atc.facility, target: atc.target, fieldInSight: atc.fieldInSight }, t: Date.now() };
    else if (st.mode === 'estate' && st.estate) s.estateLast = { mode: 'estate', id: st.estate, x: me.x, z: me.z, yaw: me.yaw, t: Date.now() };
  });
}
function openMenu() {
  if (st.mode === 'flight') { st.paused = !st.paused; toast(st.paused ? 'Paused — Esc to resume. Your flight is saved.' : 'Resumed.'); autosave(); return; }
  autosave(); renderMenu(); $('es-menu').hidden = !$('es-menu').hidden;
}

/* ---------------- input ---------------- */
addEventListener('keyup', (e) => { if (e.code === 'KeyX') fight.trigger = false; });
addEventListener('keydown', (e) => {
  if (chatTyping()) return;
  keys.add(e.code);
  if (e.code === 'Escape') { openMenu(); return; }
  if (st.mode === 'estate' && e.code === 'KeyE') use();
  else if (st.mode === 'house' && e.code === 'KeyE' && !e.repeat) houseUse();
  if (fight.active && e.code === 'KeyX') fight.trigger = true; if (fight.active && e.code === 'KeyR') fight.reload(); if (fight.active && e.code === 'KeyC') fight.medkit();
  if (st.mode !== 'flight' || !jet) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyF') { jet.flaps = (jet.flaps + 1) % 3; toast(`Flaps ${['UP', '50%', '100%'][jet.flaps]}`, 1200); }
  if (e.code === 'KeyG') { if (!jet.ac.retract) toast('Fixed gear on this airplane — it stays down.', 1600); else if (jet.onGround) toast("Squat switch — the gear won't come up on the ground.", 1800); else { jet.gear = !jet.gear; toast(`Gear ${jet.gear ? 'DOWN' : 'UP'}`, 1200); } }
  if (e.code === 'KeyT') ptt();
  if (e.code === 'KeyZ') toggleAP();
  if (e.code === 'KeyL') autoland();
  if (e.code === 'KeyV') setView(st.view === 'cockpit' ? 'chase' : 'cockpit');
  if (e.code === 'KeyM') { const r = [5, 10, 20, 40, 80, 160]; av.mapRange = r[(r.indexOf(av.mapRange) + 1) % r.length]; }
  if (e.code === 'KeyP') caps();
  if (e.code === 'KeyH') document.body.classList.toggle('help');
  if (e.code === 'BracketRight' || e.code === 'Equal') simRate(2);
  if (e.code === 'BracketLeft' || e.code === 'Minus') simRate(0.5);
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
function ptt() { if (!atc) return; atc.ptt(jet); }
function toggleAP() {
  if (jet.ap && jet.ap.mode !== 'land') { jet.setAutopilot(null); st.rate = 1; toast('Autopilot OFF', 1400); return; }
  const rw = plan.rwyTo, alt = (atc.target || (jet.onGround ? atc.cruiseFt : Math.max(3000, Math.round(jet.msl * FT / 500) * 500))) / FT - MSL0;
  jet.setAutopilot(plan.local ? { mode: 'hold', hdg: jet.heading, alt: Math.max(jet.pos.y, 900 / FT), spd: jet.ac.vapp * 1.8 } : { mode: 'nav', to: { x: rw.x, z: rw.z }, alt, spd: jet.ac.vcruise });
  toast(`Autopilot ON — ${plan.local ? 'HDG / ALT hold' : `NAV direct ${plan.to.estate}, ${Math.round((alt + MSL0) * FT / 100) * 100} ft`}. [ ] = sim rate.`, 3000);
}
function autoland() { if (!jet || jet.onGround) return; jet.setAutopilot({ mode: 'land', rwy: plan.rwyTo }); toast(`AUTOLAND armed — runway ${plan.rwyTo.ident} at ${plan.to.estate}. It flies the approach, lands and stops.`, 4000); }
function caps() {
  if (jet.caps) return;
  if (!jet.ac.caps) { toast(`No airframe parachute on the ${jet.ac.name}. Fly it down.`, 2200); return; }
  if (jet.agl < 120) { toast('Too low for the parachute.', 1600); return; }
  if (st.capsArm > 0) { jet.caps = true; jet.setAutopilot(null); toast('CAPS PULLED — the parachute is out. Hold on.', 5000); }
  else { st.capsArm = 2.5; toast('CAPS: press P again to pull the red handle.', 2500); }
}
function simRate(mult) {
  if (!jet) return; const next = clamp(Math.round(st.rate * mult), 1, 16);
  if (next > 1 && (!jet.ap || jet.ap.mode === 'land' || jet.agl < 450)) { toast('Sim rate works on autopilot (Z), above 1,500 ft, not on approach.', 2600); return; }
  st.rate = next; toast(`Sim rate ${st.rate}×`, 1200);
}
$('b-ptt').addEventListener('click', ptt); $('b-ap').addEventListener('click', () => jet && toggleAP()); $('b-land').addEventListener('click', autoland);
$('b-view').addEventListener('click', () => setView(st.view === 'cockpit' ? 'chase' : 'cockpit')); $('b-caps').addEventListener('click', () => jet && caps());
$('es-prompt').addEventListener('click', () => st.mode === 'house' ? houseUse() : use());
// mouse look (drag) — walker orbit or cockpit head
let drag = null;
renderer.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; if (!coarse && st.mode !== 'menu') renderer.domElement.requestPointerLock?.(); av?.unlockAudio(); });
addEventListener('pointerup', () => { drag = null; fight.trigger = false; });
renderer.domElement.addEventListener('pointerdown', (e) => { if (fight.active && e.button === 0 && (document.pointerLockElement || !coarse)) fight.trigger = true; });
addEventListener('pointermove', (e) => {
  const locked = document.pointerLockElement === renderer.domElement; if (!locked && !drag) return;
  const dx = locked ? e.movementX : e.clientX - drag.x, dy = locked ? e.movementY : e.clientY - drag.y; if (drag) { drag.x = e.clientX; drag.y = e.clientY; }
  if (coarse && (st.mode === 'estate' || st.mode === 'house') && drag && drag.x < innerWidth / 2) return; // left half = move stick on touch
  if (st.mode === 'estate') { me.camYaw -= dx * 0.004; me.camPitch = clamp(me.camPitch + dy * 0.003, -0.2, 1.2); }
  else if (st.mode === 'house') { hs.yaw -= dx * 0.003; hs.pitch = clamp(hs.pitch - dy * 0.003, -1.2, 1.2); }
  else if (st.mode === 'flight') { look.yaw = clamp(look.yaw - dx * 0.003, -2.4, 2.4); look.pitch = clamp(look.pitch - dy * 0.003, -0.9, 0.7); }
});
// touch: estate move-stick on the left half; flight stick + throttle slider + buttons
const touchMove = { x: 0, y: 0 }, touchStick = { x: 0, y: 0 }, touchHold = new Set();
if (coarse) {
  let mv = null;
  renderer.domElement.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) if ((st.mode === 'estate' || st.mode === 'house') && t.clientX < innerWidth / 2 && !mv) mv = { id: t.identifier, x: t.clientX, y: t.clientY }; }, { passive: true });
  renderer.domElement.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (mv && t.identifier === mv.id) { touchMove.x = clamp((t.clientX - mv.x) / 60, -1, 1); touchMove.y = clamp(-(t.clientY - mv.y) / 60, -1, 1); } }, { passive: true });
  const releaseMove = (e) => { for (const t of e.changedTouches) if (mv && t.identifier === mv.id) { mv = null; touchMove.x = touchMove.y = 0; } };
  renderer.domElement.addEventListener('touchend', releaseMove, { passive: true });
  renderer.domElement.addEventListener('touchcancel', releaseMove, { passive: true });
  addEventListener('blur', () => { mv = null; touchMove.x = touchMove.y = 0; });
  const stick = $('t-stick'), knob = stick.querySelector('i');
  const set = (e) => { const r = stick.getBoundingClientRect(); touchStick.x = clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1); touchStick.y = clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1); knob.style.transform = `translate(${touchStick.x * 45}px, ${touchStick.y * 45}px)`; };
  stick.addEventListener('pointerdown', (e) => { stick.setPointerCapture(e.pointerId); set(e); });
  stick.addEventListener('pointermove', (e) => { if (e.buttons) set(e); });
  stick.addEventListener('pointerup', () => { touchStick.x = touchStick.y = 0; knob.style.transform = ''; });
  document.querySelectorAll('.t-btns button').forEach((b) => {
    if (b.dataset.hold) { b.addEventListener('pointerdown', () => touchHold.add(b.dataset.hold)); b.addEventListener('pointerup', () => touchHold.delete(b.dataset.hold)); b.addEventListener('pointerleave', () => touchHold.delete(b.dataset.hold)); }
    if (b.dataset.k && !b.dataset.hold) b.addEventListener('click', () => dispatchEvent(new KeyboardEvent('keydown', { code: b.dataset.k })));
  });
}
const thrSlider = { el: $('t-thr'), dragging: false, value: 0 };
thrSlider.el.addEventListener('input', () => { thrSlider.dragging = true; thrSlider.value = +thrSlider.el.value / 100; });
thrSlider.el.addEventListener('change', () => { thrSlider.dragging = false; });

/* ---------------- the shared sky: other players + comms ---------------- */
const net = { ws: null, id: null, remote: new Map(), lastSent: 0, retry: 1500 };
function netConnect() {
  try { net.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/truth-ave/ws?city=sky'); } catch { return; }
  net.ws.onopen = () => { net.retry = 1500; const s = loadSave(); netSend({ t: 'hello', rid: /^[a-f0-9]{24}$/.test(s.rid || '') ? s.rid : '', name: s.callsign || `Pilot ${CALLSIGN.slice(-3)}`, char: 'marcus', role: 'runner', b: false, deeds: deeds().owned }); };
  net.ws.onmessage = (ev) => netReceive(ev.data);
  net.ws.onclose = () => { for (const r of net.remote.values()) scene.remove(r.mesh); net.remote.clear(); setTimeout(netConnect, net.retry = Math.min(20000, net.retry * 2)); };
  net.ws.onerror = () => {};
}
const netSend = (m) => { if (window.Estates?.netSent) window.Estates.netSent.push(m); if (net.ws && net.ws.readyState === 1) try { net.ws.send(JSON.stringify(m)); } catch { /* */ } };
function nameTag(text) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '700 34px system-ui'; const w = Math.ceil(g.measureText(text).width) + 28; c.width = w; c.height = 50; g.font = '700 34px system-ui';
  g.fillStyle = 'rgba(7,8,12,.78)'; g.fillRect(0, 0, w, 50); g.fillStyle = '#38e8ff'; g.textBaseline = 'middle'; g.fillText(text, 14, 27);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true })); s.scale.set(w / 110, 50 / 110, 1); return s;
}
function remoteMesh(r) {
  const flying = !!K_PLANE[r.k], mesh = flying ? buildAircraft(K_PLANE[r.k], { paint: 0xe8eef5, stripe: 0x38e8ff }) : buildRunner(r.char in { marcus: 1, elena: 1, devon: 1, tasha: 1 } ? r.char : 'marcus');
  const tag = nameTag(r.name); tag.position.y = flying ? 5 : 2.25; if (flying) tag.scale.multiplyScalar(4); mesh.add(tag); mesh.userData.k = r.k; scene.add(mesh); return mesh;
}
function netAdd(r) { if (r.id === net.id || net.remote.has(r.id)) return; net.remote.set(r.id, { ...r, tx: r.x, ty: r.y, tz: r.z, tyaw: r.yaw, mesh: remoteMesh(r) }); }
function netReceive(raw) {
  let m; try { m = JSON.parse(raw); } catch { return; }
  if (['chat', 'chat-denied', 'ping', 'voice', 'ptt', 'rtc'].includes(m.t)) { const p = net.remote.get(m.id || m.from); comms.handle(m, p ? p.mesh : null); return; }
  if (m.t === 'welcome') { net.id = m.id; (m.runners || []).forEach(netAdd); }
  else if (m.t === 'join') { netAdd(m.r); comms.sys(`${m.r.name} is in the sky.`); }
  else if (m.t === 'leave') { comms.handle(m); const p = net.remote.get(m.id); if (p) { scene.remove(p.mesh); net.remote.delete(m.id); } }
  else if (m.t === 'pos') { const p = net.remote.get(m.id); if (p) { Object.assign(p, { tx: m.x, ty: m.y, tz: m.z, tyaw: m.yaw, s: m.s }); if (p.k !== m.k) { p.k = m.k; const at = p.mesh.position.clone(); scene.remove(p.mesh); p.mesh = remoteMesh(p); p.mesh.position.copy(at); } } }
  else if (m.t === 'name') { const p = net.remote.get(m.id); if (p) p.name = m.name; }
  else if (['ranch', 'raid-start', 'raid-denied', 'raid-alert', 'raid-defender', 'raid-defender-left', 'hit', 'raid-wait', 'raid-over', 'raid-toll', 'refund'].includes(m.t)) raidReceive(m);
}
function netUpdate(dt) {
  const now = performance.now() / 1000;
  if (now - net.lastSent > 0.15 && st.mode !== 'menu') {
    net.lastSent = now;
    if (st.mode === 'flight' && jet) netSend({ t: 'pos', x: +jet.pos.x.toFixed(1), y: +clamp(jet.pos.y, 0, 5999).toFixed(1), z: +jet.pos.z.toFixed(1), yaw: +(((jet.heading % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)).toFixed(3), s: +Math.min(199, jet.gs).toFixed(1), k: PLANE_K[jet.ac.id] || 1, b: false });
    else if (st.mode === 'estate') netSend({ t: 'pos', x: +me.x.toFixed(2), y: 1.75, z: +me.z.toFixed(2), yaw: +(((me.yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)).toFixed(3), s: +me.speed.toFixed(2), k: st.wagon ? 7 : me.horse ? 2 : 0, b: false });
  }
  const k = Math.min(1, dt * 6);
  for (const p of net.remote.values()) {
    const g = p.mesh.position, flying = !!K_PLANE[p.k];
    g.x += (p.tx - g.x) * k; g.z += (p.tz - g.z) * k; g.y += ((flying ? p.ty - AIRCRAFT[K_PLANE[p.k]].gearHeight : ground(g.x, g.z)) - g.y) * k;
    const yaw = flying ? -p.tyaw : p.tyaw; let dy = wrap(yaw - p.mesh.rotation.y); p.mesh.rotation.y += dy * k;
    if (!flying) animateHuman(p.mesh, dt, p.s || 0, 0);
  }
}
const comms = createChat({
  send: (m) => { if (!net.ws || net.ws.readyState !== 1) { if (m.t === 'chat' || m.t === 'ping') comms.sys('Offline — nobody in the sky to hear you yet.'); return; } netSend(m); },
  myId: () => net.id, me: () => (st.mode === 'flight' && jet ? { x: jet.pos.x, z: jet.pos.z } : st.mode === 'estate' ? { x: me.x, z: me.z } : null),
  players: () => { const m = new Map(); for (const [id, p] of net.remote) m.set(id, { name: p.name, x: p.tx, z: p.tz, voice: !!p.voice, k: K_PLANE[p.k] ? 1 : p.k, mesh: p.mesh }); return m; },
  world: 'sky', scene, title: 'pilots and neighbours', bottom: 340,
});
if (!params.has('offline')) netConnect();

/* ---------------- Inside the house: four floors, every room, MF DOOM on every TV ---------------- */
for (const b of Object.values(estates)) b.interact.push({ kind: 'house', label: 'Go inside the house', x: 0, z: 16.5, r: 4.5 });
const hs = { house: null, estate: null, x: 0, z: 7.5, level: GROUND_LEVEL, on: null, y: 0, yaw: 0, pitch: 0, tvOn: false, cur: null, frame: null, paintT: 0 };
const houses = {};
// House interiors have no view of the exterior (the glazing is opaque).
// Keep them in a dedicated lighting scene on desktop: the sun/terrain,
// exterior shadow pass, snow and distant world no longer light or render
// through the walls. Compact rendering retains its original visual path.
const houseDetail = !coarse && params.get('quality') !== 'low';
const interiorScene = houseDetail ? new THREE.Scene() : null;
if(interiorScene){interiorScene.background=new THREE.Color(0x1b1714);interiorScene.add(new THREE.HemisphereLight(0xffecd1,0x77706a,1.0),new THREE.AmbientLight(0xe4d8c2,.25));}
const tvFrame = document.createElement('iframe'); tvFrame.className = 'es-tv-frame'; tvFrame.title = 'MF DOOM on the TV'; tvFrame.allow = 'autoplay; encrypted-media'; tvFrame.hidden = true; document.body.append(tvFrame);
function enterHouse(b) {
  const id = b.e.id; if (!houses[id]) { houses[id] = buildHouse(b.e, {detail: houseDetail}); (interiorScene || scene).add(houses[id].root); }
  const H = houses[id], py = b.pad.h ?? ground(b.e.x, b.e.z); H.root.position.set(b.e.x, py - 140, b.e.z); H.root.visible = true; // the interior lives below the estate, out of sight from outside
  Object.assign(hs, { house: H, estate: id, x: 0, z: 7.6, level: GROUND_LEVEL, on: null, y: 0, yaw: 0, pitch: 0, cur: null });
  st.mode = 'house'; me.mesh.visible = false; jukebox?.stop(); $('es-prompt').hidden = true;
  if (!coarse) renderer.domElement.requestPointerLock?.();
  toast(`Inside ${b.e.estate}. WASD to walk, mouse to look, the grand staircase goes from the basement to the third floor. Every TV plays MF DOOM: E turns them on. E at the front door to step out.`, 7000);
}
function leaveHouse() {
  const b = estates[hs.estate]; st.mode = 'estate'; me.mesh.visible = true; tvFrame.hidden = true; tvFrame.src = 'about:blank'; hs.tvOn = false; hs.cur = null;
  if (hs.house) hs.house.root.visible = false; placeAtEstate(hs.estate, { x: b.e.x, z: b.e.z + 19, yaw: 0 }); me.camYaw = 0;
}
function nearTV() {
  if (!hs.house) return null; let best = null, d0 = 1e9;
  for (const tv of hs.house.tvs) { if (tv.level !== hs.level || hs.on !== null) continue; const d = Math.hypot(tv.x - hs.x, tv.z - hs.z); if (d < 10 && d < d0) { d0 = d; best = tv; } }
  return best;
}
function houseUse() {
  if (hs.level === GROUND_LEVEL && hs.on === null && Math.hypot(hs.x - HOUSE_DOOR.x, hs.z - HOUSE_DOOR.z) < HOUSE_DOOR.r) { leaveHouse(); return; }
  const tv = nearTV(); if (!tv) return;
  hs.tvOn = !hs.tvOn; hs.cur = null; if (!hs.tvOn) { tvFrame.hidden = true; tvFrame.src = 'about:blank'; toast('TVs off.', 1500); } else toast(`${DOOM_VIDEOS[tv.v % DOOM_VIDEOS.length].title} — on every TV in the house now.`, 3500);
}
const _v = new THREE.Vector3();
function houseFrame(dt) {
  const H = hs.house; if (!H) return;
  // walk
  let f = 0, r = 0; if (!chatTyping()) { if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) r += 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) r -= 1; }
  f += touchMove.y; r += touchMove.x;
  if (Math.abs(f) + Math.abs(r) > 0.05) { const sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4.2 : 2.4) * dt, n = Math.hypot(f, r) || 1, fx = -Math.sin(hs.yaw), fz = -Math.cos(hs.yaw), rx = Math.cos(hs.yaw), rz = -Math.sin(hs.yaw);
    const p = houseStep(hs, hs.x + (fx * f + rx * r) / n * sp, hs.z + (fz * f + rz * r) / n * sp); Object.assign(hs, p); }
  else hs.y = hs.on !== null ? hs.y : (hs.level - GROUND_LEVEL) * FLOOR_H;
  const o = H.root.position; camera.position.set(o.x + hs.x, o.y + hs.y + 1.65, o.z + hs.z); camera.rotation.set(hs.pitch, hs.yaw, 0, 'YXZ');
  H.levels.forEach((g, L) => { g.visible = Math.abs(L - hs.level) <= 1; });
  if(H.wineRacks)H.wineRacks.visible=basementRackVisible(hs.x,hs.y+1.65,hs.z);
  // where am I
  const room = roomAt(hs.level, hs.x, hs.z); $('es-where').textContent = `${estates[hs.estate].e.estate} · ${hs.on !== null ? 'THE GRAND STAIRCASE' : `${LEVEL_NAMES[hs.level]} · ${room ? room.name : ''}`}`;
  const atDoor = hs.level === GROUND_LEVEL && hs.on === null && Math.hypot(hs.x - HOUSE_DOOR.x, hs.z - HOUSE_DOOR.z) < HOUSE_DOOR.r, tv = nearTV(), p = $('es-prompt');
  p.hidden = !(atDoor || tv); if (atDoor) p.textContent = `${coarse ? 'TAP' : 'E'} — step outside`; else if (tv) p.textContent = `${coarse ? 'TAP' : 'E'} — ${hs.tvOn ? 'turn the TVs off' : `turn on the ${tv.name.toLowerCase()}`}`;
  // TV pictures (the rooms on this floor), ~12 times a second
  hs.paintT -= dt; if (hs.paintT <= 0) { hs.paintT = 0.08; for (const t of H.tvs) if (t.level === hs.level) paintTV(t, st.t, hs.tvOn); }
  // the live player rides on the TV you're looking at
  if (hs.tvOn && tv) {
    if (hs.cur !== tv) { hs.cur = tv; const v = DOOM_VIDEOS[tv.v % DOOM_VIDEOS.length].id; tvFrame.src = `https://www.youtube-nocookie.com/embed/${v}?autoplay=1&playsinline=1&controls=0&rel=0&loop=1&playlist=${v}`; }
    const pts = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => { _v.set(sx * tv.w / 2, sy * tv.h / 2, 0); tv.screen.localToWorld(_v); _v.project(camera); return { x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight, z: _v.z }; });
    const facing = Math.cos(tv.yaw) * 0 + (Math.sin(tv.yaw) * (hs.x - tv.x) + Math.cos(tv.yaw) * (hs.z - tv.z)) > 0;
    const m = pts.every((q) => q.z < 1 && q.z > -1) && facing ? homography(640, 360, pts) : null;
    if (m) { tvFrame.hidden = false; tvFrame.style.transform = `matrix3d(${m.map((k) => k.toFixed(6)).join(',')})`; tvFrame.classList.remove('away'); }
    else tvFrame.classList.add('away'); // keeps playing (you still hear it), just out of sight
  } else if (hs.tvOn) tvFrame.classList.add('away');
}

/* ---------------- Ranch raids: fight for someone's ranch, or defend yours (Truth Ave arsenal) ---------------- */
const ezSay = (text) => { const c = copilot(); c.show(true); c.say(text, {}, 0, true); };
const raid = { side: null, estate: null, askFor: null, waitT: 0, ownerOnline: false };
const fight = new RanchFight({ scene, camera, ground: (x, z) => ground(x, z), blocked: (x, z) => blocked(x, z),
  me: () => ({ x: me.x, z: me.z, y: ground(me.x, me.z), yaw: me.yaw, camYaw: me.camYaw, speed: me.speed, mesh: me.mesh }),
  remote: (id) => net.remote.get(id)?.mesh || null,
  sendHit: (to, dmg, head) => netSend({ t: 'hit', to, dmg, head }),
  onEvent: (type) => {
    if (type === 'down') { netSend({ t: 'down' }); toast(raid.side === 'raider' ? 'You went down. The ranch holds.' : 'You went down defending your ranch…', 4000); }
    if (type === 'cleared') { toast('The ranch hands are down.', 3000); netSend({ t: 'raid-clear' }); }
    if (type === 'medkit') patchSave((s) => { if (s.armory) s.armory.medkits = fight.medkits; });
  } });
const raidPanel = document.createElement('div'); raidPanel.className = 'rf-panel'; raidPanel.hidden = true; document.body.append(raidPanel);
const raidBtn = document.createElement('button'); raidBtn.type = 'button'; raidBtn.className = 'rf-raid-btn'; raidBtn.hidden = true; raidBtn.textContent = '⚔ FIGHT FOR THIS RANCH'; document.body.append(raidBtn);
function panel(kicker, title, text, buttons) {
  raidPanel.textContent = ''; const k = document.createElement('div'); k.className = 'rf-k'; k.textContent = kicker; const h = document.createElement('h3'); h.textContent = title; const p = document.createElement('p'); p.textContent = text; raidPanel.append(k, h, p);
  for (const [label, go, fn] of buttons) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (go) b.className = 'go'; b.addEventListener('click', () => { raidPanel.hidden = true; fn?.(); }); raidPanel.append(b); }
  raidPanel.hidden = false;
}
function beginRaid() { if (!st.estate || fight.active) return; netSend({ t: 'raid', estate: st.estate }); }
raidBtn.addEventListener('click', beginRaid);
function startFightHere(side, hands, opponent) {
  const b = estates[st.estate]; raid.side = side; raid.estate = st.estate;
  fight.start({ side, estate: st.estate, center: { x: b.e.x, z: b.e.z }, padY: b.pad.h ?? ground(b.e.x, b.e.z), hands, save: loadSave(), opponent });
  if (!coarse) renderer.domElement.requestPointerLock?.();
}
function raidReceive(m) {
  const E = (id) => ESTATE[id]?.estate || 'the ranch';
  if (m.t === 'refund' && m.amount > 0) { patchSave((s) => { s.afk = (s.afk ?? 250) + m.amount; }); toast(`+${m.amount} AFK: ${m.note || 'refund'}`, 4000); return; }
  if (m.t === 'ranch') {
    if (m.estate !== st.estate || !st.visitor || !m.owner) { raidBtn.dataset.for = ''; return; }
    $('es-story').hidden = true; raid.ownerOnline = m.online; raidBtn.dataset.for = m.estate;
    panel(`${ESTATE[m.estate].city.toUpperCase()} · ${m.online ? 'OWNER ONLINE' : 'OWNER AWAY'}`, `${E(m.estate)} belongs to ${m.owner}`, `This ranch isn't for sale. Take it by force: ${m.online ? `${m.owner} gets 60 seconds to come defend it, with ranch hands holding the house until then` : `${HANDS_OFFLINE} ranch hands hold it while ${m.owner} is away`}. Win and the deed is yours, plus the loser's 20% AFK toll. Lose and you pay 20% of your AFK.`,
      [['⚔ Fight for it', true, beginRaid], ['Just visiting', false, null]]);
    return;
  }
  if (m.t === 'raid-denied') { toast({ busy: 'A fight is already on.', yours: 'That ranch is yours.', unowned: 'Nobody holds this ranch — buy the deed instead.', 'owner-busy': 'The owner is already in a fight. Try again soon.' }[m.reason] || 'No raid.', 3500); return; }
  if (m.t === 'raid-start') { raidBtn.hidden = true; startFightHere('raider', m.online ? HANDS_DEFENDED : HANDS_OFFLINE, null); toast(`RAID ON ${E(m.estate)}! ${m.online ? `${m.owner} has 60 seconds to show up.` : `${m.owner} is away — take out the ranch hands.`} Click / X to fire, R reload, C medkit.`, 7000); ezSay(`We're taking ${E(m.estate)}. Stay low and clear the hands.`); return; }
  if (m.t === 'raid-alert') {
    raid.alertFor = m.estate; raid.alertBy = m.by;
    panel('YOUR RANCH IS UNDER ATTACK', `${m.by} is raiding ${E(m.estate)}`, `Get there in 60 seconds and fight, or the ranch hands hold it alone. If they fall, the deed goes to ${m.by}, the ranch starts over and you pay a 20% AFK toll.`,
      [['🛡 Defend it now', true, () => { if (st.mode === 'flight') { toast('Land first — then defend.', 3000); return; } if (st.mode !== 'estate' || st.estate !== m.estate) enterEstate(m.estate, false); setTimeout(() => { startFightHere('defender', 0, m.id); netSend({ t: 'raid-join' }); }, 400); }], ['Leave it to the hands', false, null]]);
    ezSay(`${copilot().name}! ${m.by} is on your land at ${E(m.estate)}!`); return;
  }
  if (m.t === 'raid-defender') { fight.setOpponent(m.id); toast(`${m.name} came to defend the ranch. Take them down.`, 4000); return; }
  if (m.t === 'raid-defender-left') { fight.setOpponent(null); toast(`${m.name} ran off. Finish the hands.`, 3000); return; }
  if (m.t === 'hit') { fight.applyHit(m.dmg); return; }
  if (m.t === 'raid-wait') { fight.note = m.owner ? 'TAKE DOWN THE OWNER' : `HOLD THE RANCH ${Math.ceil(m.ms / 1000)}s`; raid.waitT = Math.max(2, (m.ms || 4000) / 1000); return; }
  if (m.t === 'raid-over') {
    const was = raid.side; fight.stop(true); raid.side = null; fight.note = ''; let toll = 0, msg = '';
    if (m.result === 'won') { patchSave((s) => winRanch(s, m.estate)); st.visitor = false; msg = `${E(m.estate)} is yours. ${m.vs} lost the deed and owes you their toll.`; ezSay(`It's ours. Welcome home to ${E(m.estate)}.`); }
    else if (m.result === 'lost' && (was === 'defender' || m.by) && was !== 'raider') { patchSave((s) => { toll = loseRanch(s, m.estate); }); if (st.estate === m.estate) st.visitor = true; msg = `${m.by} took ${E(m.estate)}${m.offline ? ' while you were away' : ''}. The ranch starts over without you, and you paid a ${toll.toLocaleString()} AFK toll.${deeds().owned.length ? '' : ' Your next deed is free.'}`; }
    else if (m.result === 'lost') { patchSave((s) => { toll = payToll(s); }); msg = `The raid failed. You paid ${m.vs} a ${toll.toLocaleString()} AFK toll.`; }
    else if (m.result === 'held') msg = `You held ${E(m.estate)}! ${m.by} pays you their toll.`;
    else msg = 'The raid was called off.';
    if (m.result === 'lost') netSend({ t: 'raid-toll', amt: toll });
    netSend({ t: 'deeds', list: deeds().owned });
    panel('RANCH RAID', m.result === 'won' || m.result === 'held' ? 'VICTORY' : m.result === 'lost' ? 'DEFEAT' : 'CALLED OFF', msg, [['OK', true, null]]);
    return;
  }
  if (m.t === 'raid-toll') { patchSave((s) => { s.afk = (s.afk ?? 250) + m.amt; }); toast(`+${m.amt.toLocaleString()} AFK toll from ${m.from}.`, 5000); }
}
function raidFrame(dt) {
  if (fight.active && fight.cleared && raid.side === 'raider' && raid.waitT > 0) { raid.waitT -= dt; if (raid.waitT <= 0) netSend({ t: 'raid-clear' }); }
  raidBtn.hidden = !(st.visitor && !fight.active && raidBtn.dataset.for === st.estate && net.ws && net.ws.readyState === 1);
}

/* ---------------- GPS readout (every vehicle: the jet, you on foot or horseback) ---------------- */
const gpsEl = document.createElement('div'); gpsEl.className = 'es-tag'; gpsEl.id = 'es-gps'; document.body.append(gpsEl);
const credit = document.createElement('div'); credit.className = 'es-help'; credit.id = 'es-credit'; credit.textContent = `${IMAGERY_CREDIT} · ${TERRAIN_CREDIT}`; document.body.append(credit);
function gps() {
  const p = st.mode === 'flight' && jet ? jet.pos : st.mode === 'estate' ? { x: me.x, z: me.z } : null; if (!p) { gpsEl.hidden = true; return; }
  const { lon, lat } = toLonLat(p.x, p.z); gpsEl.hidden = false;
  const elevFt = Math.round((ground(p.x, p.z) + MSL0) * FT);
  gpsEl.textContent = `GPS ${fmtGPS(lon, lat)} · GROUND ${elevFt.toLocaleString()} FT${st.mode === 'flight' && jet ? ` · ${Math.round(jet.msl * FT).toLocaleString()} FT MSL · GS ${Math.round(jet.gs * KT)} KT` : ''} · ${terrain.status} · ${imagery.status}`;
}

/* ---------------- loop ---------------- */
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; record.frame(raw, dt); st.t += dt;
  if (st.mode !== 'estate') { st.amb?.update({ speed: 0, vol: 0 }); farmEl.hidden = true; }
  if (st.mode === 'house') houseFrame(dt);
  if (st.mode === 'estate') { walk(dt); if (motion?.live) watchBody(raw); fight.update(dt); raidFrame(dt); missionFrame(dt); storyFrame(dt); beatFrame(dt); landSounds(dt); st.farmT = (st.farmT || 0) - dt; if (st.farmT <= 0) { st.farmT = 1.5; farmHud(); } }
  else if (st.mode === 'flight' && jet && !st.paused) flyFrame(dt);
  else if (st.mode === 'menu') { const e = ESTATE[deeds().owned[0] || 'kc'], a = st.t * 0.05; const py = estates[e.id].pad.h ?? 0; camera.position.set(e.x + Math.sin(a) * 260, py + 90, e.z + Math.cos(a) * 260); camera.lookAt(e.x, py + 10, e.z - 60); }
  // estates near the camera animate and draw
  for (const b of Object.values(estates)) { const d = Math.hypot(camera.position.x - b.e.x, camera.position.z - b.e.z); b.root.visible = d < 12000; b.root.position.y = b.pad.h ?? 0; if (d < 1500) b.tick(dt, st.t); }
  const agl = Math.max(1, camera.position.y - ground(camera.position.x, camera.position.z));
  st.terrT = (st.terrT || 0) + dt; if (st.terrT > 1) { st.terrT = 0; terrain.around(camera.position.x, camera.position.z, agl > 3000 ? 2 : 1); if (terrainDirty) { terrainDirty = false; missouri.reground(terrain); } }
  imagery.update(dt, camera.position.x, camera.position.z, agl);
  missouri.overKC(terrain, camera.position.x, camera.position.z, agl, params.get('quality') === 'low');
  scene.fog.near = agl > 800 ? 8000 : 900; scene.fog.far = agl > 800 ? 160000 : 16000;
  sun.position.set(camera.position.x + 300, camera.position.y + 600, camera.position.z + 200); sun.target.position.set(camera.position.x, Math.max(0, camera.position.y - 50), camera.position.z);
  sun.shadow.camera.far = 1400; sun.castShadow = agl < 2000;
  netUpdate(dt); comms.update(dt);
  st.saveT += dt; if (st.saveT > 4) { st.saveT = 0; if (st.mode !== 'menu') autosave(); }
  if (Math.floor(st.t * 4) !== Math.floor((st.t - dt) * 4)) gps();
  aeroHud();
  renderer.render(st.mode==='house' && interiorScene ? interiorScene : scene, camera);
}
/* Glass-cockpit telemetry from the aerospace kernel: attitude, true airspeed and Mach, altitude above sea level, heading, the state hash. */
const telemetry = { hud: null, snap: new Float64Array(BRIDGE_SLOTS) };
function aeroHud() {
  if (st.mode !== 'flight' || !jet || !jet.aero) { if (telemetry.hud) telemetry.hud.canvas.style.display = 'none'; return; }
  if (!telemetry.hud) { telemetry.hud = new AerospaceTelemetryHUD(document.body); telemetry.hud.canvas.style.zIndex = '8'; } // under the game's own panels, buttons and toasts
  const c = jet.aero, s = telemetry.snap, tas = jet.tas;
  jet.syncAero(); s.set(c.state, 0);
  s[13] = jet.msl; s[14] = tas; s[15] = tas / jet.sos; s[16] = 0.5 * jet.rho * tas * tas; s[17] = (jet.lift || 0) / (jet.ac.mass * 9.80665) || 1; s[18] = jet.aeroHash;
  s[19] = c.force[0]; s[20] = c.force[1]; s[21] = c.force[2]; s[32] = jet.ap ? 1 : 0; s[40] = jet.t; s[41] = Number(c.tickCount);
  telemetry.hud.canvas.style.display = ''; telemetry.hud.render(s);
}
renderMenu();
const kcSky = createKCSky(THREE, { scene, camera, selfTick: true, fogDistance: false }); // real Kansas City time and weather (kc-sky.js)
window.__kcSky = kcSky;
requestAnimationFrame(loop);
// deep links: /estates?at=kc  (from Truth Ave's pause menu)
const at = params.get('at');
if (at && deeds().owned.includes(at)) enterEstate(at, true);
addEventListener('pagehide', autosave);

window.Estates = { gfx, get motion() { return motion; }, hs, enterHouse, leaveHouse, houseUse, houseStepFn: houseStep, fight, raid, raidReceive, netSent: [], enterEstate, get st() { return st; }, get me() { return me; }, airPatrol, startStory, storyArrive: (id) => storyArrive(ESTATE[id]), get story() { return st.story; }, beat, startTractor: () => startTractor(estates[st.estate]), endTractor, paintField, farmHud, sfx, get jukebox() { return jukebox; }, get ezc() { return ezc; }, simulateGround(sec) { for (let i = 0; i < sec * 30 && st.mode === 'estate'; i++) { st.t += 1 / 30; walk(1 / 30); missionFrame(1 / 30); } }, keys, startMission, openStable, mount, dismount, setPets, patrol, get mission() { return st.mission; }, terrain, ground, simulate(sec) { for (let i = 0; i < sec * 60 && st.mode === 'flight' && jet && !st.ended; i++) { st.t += 1 / 60; flyFrame(1 / 60); } }, toggleAP: () => toggleAP(), autoland: () => autoland(), ptt: () => ptt(), setView: (v) => setView(v), camera, scene, renderer, st, estates, get jet() { return jet; }, get atc() { return atc; }, get av() { return av; }, startFlight, enterEstate, autosave, me, imagery, deeds, buyDeed, net, comms, toLonLat };
void DEED_PRICE; void pfdCanvas;
