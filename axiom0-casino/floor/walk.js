/**
 * THE ORACLE WORLD — Blueback's 3D Kansas City (replaces the casino-hall walkthrough,
 * which now stands inside it as a real building).
 *
 * History: begun from Howard's pasted Three.js starter (pointer lock + WASD +
 * crosshair), originally pinned to three@0.160.0/build/three.module.js and served
 * locally; now Three.js r170 from ./three.module.js, same idea, same CSP.
 *
 * What's here (modern-day AfroTron, real human casino, hybrid):
 *  - kc-world.js      obsidian street-grid floor, Missouri River, fog, towers, halo,
 *                     fountains, vinyl monolith portals, gold data-disks
 *  - casino-hall.js   the real Blueback casino hall (Howard dealing, Ezmerelda hosting)
 *  - sanctum.js       Howard, the Oracle, at the centre console
 *  - amphitheater.js  the Sankofa Stage with gimbal screens and the stage player
 *  - oracle-audio.js  Web Audio: synth, decks, stage analysis, the SignalFrame bus
 *  - ezmerelda-oracle.js  Ezmerelda's local brain answers the Oracle's questions
 *  - stage-queue.js   the stage queue and the Shift + A admin controller
 * Fills the whole screen on every device. Orbit (drag, zoom) or Walk (WASD /
 * pointer lock on desktop, drag + pad on phones). prefers-reduced-motion holds
 * ambient motion still. Points in the data hunt are practice points only.
 */
import { place } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { buildKCWorld, HALL_PLACE, SANCTUM, AMPH, WORLD_R, DATA_SPOTS, GLYPHS } from './kc-world.js';
import { buildCasinoHall, updateCasinoHall, hallCollide, hallInside } from './casino-hall.js';
import { buildSanctum } from './sanctum.js';
import { buildAmphitheater } from './amphitheater.js';
import { OracleAudio, SignalFrame, DECK_TRACKS } from './oracle-audio.js';
import { ezmereldaReads } from './ezmerelda-oracle.js';
import { startStageSync, onStage, stageOffset, trackUrl, advance, mountAdmin, stageState } from './stage-queue.js';
import { Presence } from './presence.js';
import { ChessMaster } from './chess-game.js';
import { buildPromoScreen } from './promo-screen.js';
import { createRecord } from './run-record.js';
const record = createRecord({ game: 'Blueback 3D world', state: () => [player], badge: false }); // a place, not a match: recorded, no badge

const $ = (id) => document.getElementById(id);
const stage = $('walkStage');
const hint = $('walkHint');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia('(pointer: coarse)').matches;
// Full quality on every device by default (Howard's call); ?quality=low brings back the low-power mode.
const LOW = new URLSearchParams(location.search).get('quality') === 'low';
const inWorld = () => document.body.getAttribute('data-view') === 'room' && document.body.getAttribute('data-room') === 'walk';

let started = false, renderer, scene, camera, clock, composer = null, bloom = null, cssRenderer = null, cssScene = null;
let world, hall, hallGroup, sanctum, amph, admin, presence, chess = null, promo = null;
const audio = new OracleAudio();
const ray = new THREE.Raycaster();
const portals = [];            // every clickable doorway: vinyl monoliths + hall game portals
const pointer = new THREE.Vector2(0, 0);

/* ---------------- camera rigs ---------------- */
const mode = { kind: 'orbit' };
const orbit = { target: new THREE.Vector3(0, 4, 0), r: 110, phi: 1.02, theta: .35, goal: null, idle: 0 };
orbit.goal = { target: orbit.target.clone(), r: 92, phi: 1.0, theta: .2 };
const player = new THREE.Vector3(0, 1.7, 34);
let yaw = 0, pitch = -.04, yawGoal = 0, pitchGoal = -.04;
const vel = new THREE.Vector3();
const keys = {}, moveHeld = {};

const JUMPS = {
  sanctum: { orbit: [0, 3.2, -1, 17, 1.2, .0], walk: [0, 16, 0] },
  river: { orbit: [-10, 0, -76, 64, .98, .3], walk: [-6, -60, 0] },
  vine: { orbit: [70, 2, 34, 34, 1.05, -.5], walk: [60, 46, -.67] },
  hall: { orbit: [-72, 4, 0, 70, .92, -1.2], walk: [-34, 0, Math.PI / 2] },
  stage: { orbit: [0, 7, 62, 48, 1.12, Math.PI], walk: [0, 40, Math.PI] },
  portals: { orbit: [0, 8, 0, 150, .9, .6], walk: [70, -30, 2.0] },
  skyline: { orbit: [0, 24, -6, 150, 1.32, .1], walk: [0, 30, 0] },
  chess: { orbit: [0, 24, -1, 30, .95, 0], walk: [0, 16, 0] },
};
const facePoint = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));

/* ---------------- HUD helpers ---------------- */
const hud = {};
function say(text) { if (hint) hint.textContent = text; if (coarse && mode.kind === 'walk' && /collected|restored|entered|muted|unmuted|full|said|now sees/.test(text)) toast(text); }
function toast(text) { const r = $('owReading'); if (!r) return; r.hidden = false; r.textContent = text; clearTimeout(showReading.t); showReading.t = setTimeout(() => { r.hidden = true; }, 3500); }
function flash(color = 'rgba(80,240,210,.9)', ms = 650) { const f = $('owFlash'); if (!f) return; f.style.background = color; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); setTimeout(() => f.classList.remove('on'), ms); }
function showReading(text, title = 'EZMERELDA READS THE ORACLE') {
  const r = $('owReading'); if (!r) return; r.hidden = false; r.replaceChildren(Object.assign(document.createElement('strong'), { textContent: title }), document.createTextNode(' ' + text));
  clearTimeout(showReading.t); showReading.t = setTimeout(() => { r.hidden = true; sanctum?.hideReading(); }, 22000);
}

/* ---------------- data hunt ---------------- */
const hunt = { carried: 0, deposited: 0, score: 0, best: 0 };
try { hunt.best = +localStorage.getItem('bb-oracle-best') || 0; } catch { /* storage off */ }
function huntText() { const el = $('owHunt'); if (el) el.textContent = `◈ Data ${hunt.deposited}/${DATA_SPOTS.length} · carrying ${hunt.carried} · ${hunt.score} pts (best ${hunt.best})`; }
function collect(d) {
  if (d.taken) return; d.taken = true; hunt.carried++; d.group.visible = false;
  audio.chime(true); say(`Gold data-disk collected. Bring it to a fountain — ${DATA_SPOTS.length - hunt.deposited - hunt.carried} still out there.`); huntText();
}
function deposit(fo) {
  if (!hunt.carried) return false;
  const n = hunt.carried, pts = n * 100 + (n >= 3 ? n * 50 : 0);
  hunt.deposited += n; hunt.carried = 0; hunt.score += pts;
  fo.uBoost.value = 2.2; world.u.uWaveT.value = clock.elapsedTime; world.u.uWaveC.value.set(fo.x, fo.z);
  audio.cascade(n); say(`${fo.name}: ${n} disk${n > 1 ? 's' : ''} restored, +${pts} practice points${n >= 3 ? ' (combo!)' : ''}.`);
  if (hunt.score > hunt.best) { hunt.best = hunt.score; try { localStorage.setItem('bb-oracle-best', String(hunt.best)); } catch { /* ignore */ } }
  huntText();
  if (hunt.deposited >= DATA_SPOTS.length) oracleSpeak('The city remembers, darling. Every data-disk is home. Howard is spinning one for you.', 'ALL 12 RESTORED');
  return true;
}
function resetHunt() {
  hunt.carried = 0; hunt.deposited = 0; hunt.score = 0;
  world.dataDisks.forEach((d) => { d.taken = false; d.group.visible = true; });
  huntText(); say('Data hunt: twelve gold disks are floating over the grid. Walk into one (or tap it), then bring them to a fountain. Practice points only.');
}

/* ---------------- the Oracle ---------------- */
let lastGreeting = -1e9, soundOn = false, chatMode = false;
function onlineText() { const el = $('owOnline'); if (!el || !presence) return; el.textContent = presence.online ? `● ${presence.count} here` : '○ offline'; el.classList.toggle('on', !!presence.online); }
function oracleSpeak(line, title = 'EZMERELDA READS THE ORACLE') {
  sanctum.perform({ title, text: line, onDrop: () => {
    audio.drop(); audio.reading(3);
    world.u.uWaveT.value = clock.elapsedTime; world.u.uWaveC.value.set(0, 0);
    flash('rgba(255,200,90,.35)', 500);
  } });
  showReading(line, title);
  if (soundOn && window.BBAudio && typeof window.BBAudio.speak === 'function') { try { window.BBAudio.speak(line, 'walk'); } catch { /* voice optional */ } }
}
function ask(question) {
  const { line, topic } = ezmereldaReads(question);
  if (mode.kind === 'orbit' && orbit.target.distanceTo(new THREE.Vector3(0, 3, 0)) > 30) setOrbitGoal(JUMPS.sanctum.orbit);
  oracleSpeak(line, topic === 'crisis' ? 'PLEASE REACH OUT' : 'EZMERELDA READS THE ORACLE');
}

/* ---------------- interactions ---------------- */
let insideHallNow = false;
function interactables() { return [...(promo ? [promo.hit] : []), ...(chess ? [chess.hit] : []), ...(presence ? presence.hits() : []), ...world.portals.map((p) => p.disc), ...(insideHallNow ? hall.portals : []), ...world.dataDisks.filter((d) => !d.taken).map((d) => d.hit), ...world.fountains.map((f) => f.hitMesh), sanctum.hit]; }
function pick(ndc) {
  camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(interactables(), false)[0] || null;
}
function enterPortal(point = pointer) {
  if (!camera || !inWorld()) return false;
  camera.updateMatrixWorld();
  ray.setFromCamera(point, camera);
  const hit = ray.intersectObjects(portals)[0];
  if (hit && (insideHallNow || !hall.portals.includes(hit.object)) && hit.distance < (mode.kind === 'orbit' ? 400 : 40)) { travel(hit.object); return true; }
  say('Aim at a spinning record or a lit doorway, then press Enter or tap it.');
  return false;
}
function travel(obj) {
  const { href, name } = obj.userData;
  if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
  if (href === 'drink') { window.EzCheckin?.ask(0); return; }
  audio.whoosh(); say(`Entering ${name}…`);
  const to = obj.getWorldPosition(new THREE.Vector3());
  const from = camera.position.clone(), t0 = performance.now();
  if (obj.material && obj.material.uniforms && obj.material.uniforms.uHi) obj.material.uniforms.uHi.value = 1;
  flight = { from, to, t0, dur: reducedMotion ? 10 : 900, href };
  flash('rgba(90,240,220,.95)', 900);
}
let flight = null;
function clickAt(ndc) {
  const hit = pick(ndc); if (!hit) return false;
  const u = hit.object.userData;
  if (u.kind === 'peer') { const msg = presence.toggleMute(u.id); if (msg) say(msg + ' (Tap them again to switch back.)'); return true; }
  if (u.kind === 'data') { collect(world.dataDisks[u.index]); return true; }
  if (u.kind === 'fountain') { const fo = world.fountains[u.index]; if (!deposit(fo)) tossCoin(fo); return true; }
  if (u.kind === 'promo') { say(window.BBAudio?.enabled === false ? 'Enable sound before playing the promo with audio.' : promo.toggleSound()); return true; }
  if (u.kind === 'chess') { chess.openMenu(); say('The Pinnacle Game: pick a mode.'); return true; }
  if (u.kind === 'sanctum') { $('owQuestion')?.focus(); say('Ask the Oracle below — Ezmerelda will read it.'); return true; }
  if (u.href) { travel(hit.object); return true; }
  return false;
}
// Harmonic coin toss: each fountain isolates part of the stage mix.
const coins = [];
function tossCoin(fo) {
  const mode2 = fo.stem;
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .04, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .75, .3).multiplyScalar(2.4), toneMapped: false }));
  const from = camera.position.clone().add(new THREE.Vector3(0, -.6, 0));
  scene.add(coin); coins.push({ coin, from, to: new THREE.Vector3(fo.x, 1.1, fo.z), t: 0 });
  const next = amph.stemMode === mode2 ? 'full' : mode2;
  amph.setStem(next); audio.chime(next !== 'full');
  say(next === 'rhythm' ? `${fo.name}: coin in — the stage strips down to drums and sub-bass.` : next === 'voice' ? `${fo.name}: coin in — vocals and lead guitars step forward.` : `${fo.name}: coin in — the full stage mix is back.`);
}

/* ---------------- decks ---------------- */
function deckPanel() {
  const p = $('owDecksPanel'); if (!p) return;
  p.querySelectorAll('[data-track]').forEach((b) => b.addEventListener('click', () => {
    setSound(true);
    const tr = DECK_TRACKS.find((d) => d.id === b.dataset.track);
    sanctum.perform({ title: 'ON THE DECKS', text: '', onDrop: () => { audio.drop(); audio.playDeck(tr.id); world.u.uWaveT.value = clock.elapsedTime; world.u.uWaveC.value.set(0, 0); } });
    sanctum.nowSpinning('You on the decks', tr.name);
    p.querySelectorAll('[data-track]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    hud.bpm = tr.bpm; say(`Howard drops “${tr.name}”. Ride the knobs — the whole city moves with you.`);
  }));
  const bind = (id, fn) => { const el = $(id); if (el) el.addEventListener('input', () => fn(+el.value / 100)); };
  bind('owFilter', (k) => audio.setFilter(k)); bind('owEcho', (k) => audio.setEcho(k)); bind('owTempo', (k) => { audio.setTempo(.8 + k * .4); });
  $('owDrop')?.addEventListener('click', () => { setSound(true); audio.drop(); world.u.uWaveT.value = clock.elapsedTime; world.u.uWaveC.value.set(0, 0); flash('rgba(255,190,80,.3)', 400); });
  $('owScratch')?.addEventListener('click', () => { setSound(true); audio.scratch(); });
  $('owDeckStop')?.addEventListener('click', () => { audio.stopDeck(); sanctum.platters.forEach((pl) => { pl.spinning = false; }); p.querySelectorAll('[data-track]').forEach((x) => x.setAttribute('aria-pressed', 'false')); });
}

/* ---------------- sound ---------------- */
function setSound(on) {
  // Deck effects and Oracle questions must not override a saved master mute.
  if (on && window.BBAudio?.enabled === false) return;
  soundOn = on; audio.setOn(on);
  if (camera && camera.userData.listener) camera.userData.listener.setMasterVolume(on ? 1 : 0);
  const b = $('owSound'); if (b) { b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Sound on' : 'Sound off'; }
  amph?.resume(on);
  chess?.setSound(on);
}

/* ---------------- stage sync ---------------- */
let lastKey = '';
function syncStage(force = false) {
  const s = stageState(); if (!s || !amph) return;
  const np = s.nowPlaying;
  // Nothing picked by the admin: the stage stays on air with the first playable item (KCMO Channel 2 by default).
  const track = np ? s.queue.find((t) => t.id === np.id) : s.queue.find((t) => trackUrl(t));
  const key = track ? track.id + '@' + (np ? np.startedAt : 'air') + '|' + trackUrl(track) : 'none';
  if (key === lastKey && !force) return;
  const isNew = key !== lastKey; lastKey = key;
  if (!track) { amph.play(null); return; }
  amph.play({ ...track, url: trackUrl(track) }, { at: np ? stageOffset() : 0, rotate: s.autoRotate });
  if (isNew) {
    sanctum.perform({ title: 'NOW SPINNING', text: '', onDrop: () => { audio.drop(); world.u.uWaveT.value = clock.elapsedTime; world.u.uWaveC.value.set(0, 66); } });
    sanctum.nowSpinning(track.artist, track.title);
    hud.bpm = track.bpm;
    const i = s.queue.indexOf(track); amph.prefetchNext(s.queue[(i + 1) % s.queue.length]);
  }
}

/* ---------------- controls ---------------- */
function setMode(kind) {
  if (kind === mode.kind) return;
  mode.kind = kind;
  const b = $('owView'); if (b) { b.setAttribute('aria-pressed', String(kind === 'walk')); b.textContent = kind === 'walk' ? 'Orbit view' : 'Walk mode'; }
  stage.classList.toggle('walking', kind === 'walk');
  if (kind === 'walk') {
    const tx = orbit.target.x, tz = orbit.target.z;
    if (Math.hypot(tx, tz) < 9) { player.set(0, 1.7, 18); } else player.set(tx, 1.7, tz);
    yaw = yawGoal = facePoint(player.x, player.z, 0, 0); pitch = pitchGoal = -.04;
    say(coarse ? 'Walk: drag to look, hold the arrows to move. Tap records, disks and fountains.' : 'Walk: click the view to look with the mouse, WASD to move, Shift to run, Enter to go through a record.');
  } else {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    orbit.goal = { target: new THREE.Vector3(player.x, 3, player.z), r: 40, phi: 1.05, theta: yaw };
    say('Orbit: drag to turn, scroll or pinch to zoom, right-drag to pan. Tap anything that glows.');
  }
}
function setOrbitGoal([x, y, z, r, phi, theta]) { orbit.goal = { target: new THREE.Vector3(x, y, z), r, phi, theta }; }
function jump(where) {
  if (where === 'chess') { if (mode.kind === 'orbit') setOrbitGoal(JUMPS.chess.orbit); chess?.openMenu(); say('The Pinnacle Game floats above the Sanctum. Choose how to play.'); return; }
  const j = JUMPS[where]; if (!j) return;
  if (mode.kind === 'orbit') setOrbitGoal(j.orbit);
  else { player.set(j.walk[0], 1.7, j.walk[1]); yaw = yawGoal = j.walk[2]; pitch = pitchGoal = -.04; vel.set(0, 0, 0); flash('rgba(0,0,0,.85)', 350); }
  say({ sanctum: 'The Sanctum: Howard at the console. Ask the Oracle anything.', river: 'The Missouri — liquid gold and indigo light.', vine: '18th & Vine: the jazz district and its fountain.',
    hall: 'The Blueback Casino: walk through the gold doorway. Howard deals, Ezmerelda hosts.', stage: 'The Sankofa Amphitheater. Press Shift + A to manage the stage queue.',
    portals: 'The ring of vinyl portals: every game in the house.', skyline: 'The skyline under the halo.' }[where] || '');
}

function groundHeight(x, z) {
  const r = Math.hypot(x - SANCTUM.x, z - SANCTUM.z);
  if (r < 6.15) return sanctum.DAIS_H;
  if (Math.abs(x) < 2.1 && z > 6.1 && z < 8.1) return z < 7.05 ? sanctum.DAIS_H * 2 / 3 : sanctum.DAIS_H / 3;
  return 0;
}
const obstacles = [];
function collideWorld(p) {
  const r = Math.hypot(p.x, p.z), max = WORLD_R - 4;
  if (r > max) { p.x *= max / r; p.z *= max / r; }
  for (const o of obstacles) {
    const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), min = o.r + .35;
    if (d < min && d > 1e-4) { p.x = o.x + dx / d * min; p.z = o.z + dz / d * min; }
  }
  const local = hallGroup.worldToLocal(p.clone());
  if (hallInside(local, 2)) { hallCollide(local); const w = hallGroup.localToWorld(local); p.x = w.x; p.z = w.z; }
}

/* ---------------- build ---------------- */
async function start() {
  if (started) return;
  try { renderer = new THREE.WebGLRenderer({ antialias: !LOW, powerPreference: 'high-performance' }); }
  catch { say('3D is unavailable on this device. Use the game links in Help.'); return; }
  started = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  stage.insertBefore(renderer.domElement, stage.firstChild);
  scene = new THREE.Scene(); clock = new THREE.Clock();
  camera = new THREE.PerspectiveCamera(60, 16 / 9, .1, 900);
  const listener = new THREE.AudioListener(); camera.add(listener); camera.userData.listener = listener; listener.setMasterVolume(0);
  scene.add(camera);

  world = buildKCWorld(scene, renderer, { LOW });
  scene.userData.listener = listener;
  if (scene.fog instanceof THREE.FogExp2) world.u.uFogDensity.value = scene.fog.density; // floor shader matches the scene fog
  // The real casino hall, door facing the Sanctum. Its four game panels use the
  // same premium artwork as the lobby gallery.
  const atlas = new THREE.TextureLoader().load('/media/rooms.webp', () => { portals.forEach((m) => { if (m.material && m.material.map) m.material.map.needsUpdate = true; }); });
  atlas.colorSpace = THREE.SRGBColorSpace;
  hallGroup = new THREE.Group(); hallGroup.position.set(HALL_PLACE.x, .03, HALL_PLACE.z); hallGroup.rotation.y = HALL_PLACE.rot; scene.add(hallGroup);
  hall = buildCasinoHall(hallGroup, { atlas, detailDecor: !LOW && !coarse });
  sanctum = buildSanctum(scene, { LOW });
  sanctum.hit = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 5, 8), new THREE.MeshBasicMaterial({ visible: false })); sanctum.hit.position.set(0, 3.5, -1.5); sanctum.hit.userData = { kind: 'sanctum' }; scene.add(sanctum.hit);

  // Post-processing + the CSS3D layer for YouTube (bundled at build time).
  let fx = null;
  try { fx = await import('./postfx.js'); } catch { fx = null; }
  if (fx && fx.CSS3DRenderer) {
    cssRenderer = new fx.CSS3DRenderer(); cssRenderer.domElement.className = 'ow-css3d'; stage.insertBefore(cssRenderer.domElement, renderer.domElement.nextSibling);
    cssScene = new THREE.Scene();
  }
  amph = buildAmphitheater(scene, audio, { LOW, cssLayer: fx && fx.CSS3DObject ? { CSS3DObject: fx.CSS3DObject, scene: cssScene } : null });
  amph.onEnded(() => { const c = amph.current(); if (c) advance(c.id); });

  // Clickable doors: vinyl monoliths (world) + the hall's four game panels.
  world.portals.forEach((p) => portals.push(p.disc));
  hall.portals.forEach((m) => portals.push(m));
  world.fountains.forEach((fo, i) => {
    fo.hitMesh = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 5.5, 8), new THREE.MeshBasicMaterial({ visible: false }));
    fo.hitMesh.position.set(fo.x, 2.7, fo.z); fo.hitMesh.userData = { kind: 'fountain', index: i }; scene.add(fo.hitMesh);
    fo.stem = fo.name === 'RIVER MARKET' ? 'rhythm' : fo.name === '18TH & VINE' ? 'voice' : 'full';
  });
  // Howard's AFROTRON promo on the plaza where visitors arrive.
  promo = buildPromoScreen(scene, { LOW });
  place(scene, () => camera, [{ kind: 'screen', x: -13.5, z: 22, yaw: Math.PI / 2 - 0.35, w: 7, up: 5.2, reach: 90 }, { kind: 'board', x: 13.5, z: 44, yaw: -Math.PI / 2 - 0.3, w: 6, up: 4.6, k: 1 }]); // campaign screen and board on the arrival plaza
  obstacles.push(...promo.footprint, ...world.obstacles, { x: 0, z: -1.4, r: 2.7 }, { x: 3.1, z: -1.3, r: .8 }, { x: AMPH.x, z: AMPH.z + 4, r: 16.6 });

  if (fx && fx.EffectComposer) {
    composer = new fx.EffectComposer(renderer);
    composer.addPass(new fx.RenderPass(scene, camera));
    bloom = new fx.UnrealBloomPass(new THREE.Vector2(512, 512), LOW ? .6 : .72, .5, .9);
    composer.addPass(bloom);
    composer.addPass(new fx.OutputPass());
  }

  admin = mountAdmin(stage);
  onStage(() => syncStage());
  startStageSync();

  presence = new Presence(scene, { onChange: onlineText, say });
  // The Pinnacle Game: the floating board over the Sanctum.
  const bloomBase = LOW ? .6 : .72;
  chess = new ChessMaster({ scene, camera, renderer, LOW, audio, amph, presence, say, isSoundOn: () => soundOn,
    setFlowGlow: (k) => { if (bloom) bloom.strength = bloomBase + k * .35; },
    // Ending chess speech must not replace the world mute with a slow volume recovery.
    duckWorld: (down) => { if (soundOn && audio.master && audio.ctx) audio.master.gain.setTargetAtTime(down ? .35 : .9, audio.ctx.currentTime, down ? .05 : .4); },
    exitPointerLock: () => { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } });
  presence.onChess = (m) => chess.onNet(m);
  if (inWorld()) presence.connect();
  wireInput(); deckPanel(); huntText(); onlineText();
  // Ground level first: you arrive on the plaza facing the Sanctum.
  mode.kind = 'orbit'; orbit.target.set(0, 3, 30); setMode('walk'); player.set(0, 1.7, 32); yaw = yawGoal = 0;
  resize(); new ResizeObserver(resize).observe(stage);
  say(coarse ? 'You are on the plaza. Drag to look, hold the arrows to walk. Tap anything that glows.' : 'You are on the plaza. Click the view, then WASD and the mouse to walk (Shift runs). Orbit view shows the whole city.');
  animate();
  pendingJump();
}

/* ---------------- quality ---------------- */
const quality = { cap: Math.min(window.devicePixelRatio || 1, LOW ? 1.5 : 2), pr: 1, tier: 'ULTRA', acc: 0, frames: 0, slow: 0, fast: 0, fps: 0, skip: true };
quality.pr = Math.min(quality.cap, LOW ? 1.25 : 1.5);
function resize() {
  if (!renderer) return;
  const w = stage.clientWidth || window.innerWidth, h = stage.clientHeight || window.innerHeight;
  // Very large displays: hold the drawing buffer near 4 megapixels.
  const prMax = Math.min(quality.pr, Math.sqrt(4.2e6 / Math.max(1, w * h)));
  renderer.setPixelRatio(prMax); renderer.setSize(w, h, false);
  renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
  camera.aspect = w / h; camera.fov = w / h < .8 ? 72 : 60; camera.updateProjectionMatrix();
  if (composer) { composer.setPixelRatio(prMax); composer.setSize(w, h); bloom.resolution.set(w * prMax / 2, h * prMax / 2); }
  if (cssRenderer) cssRenderer.setSize(w, h);
  world.u.uPix.value = prMax;
}
// Simulation dt is bounded for collision stability, but displayed cadence
// and resolution control need real foreground frame intervals. Otherwise a
// 500 ms render stall is treated as 50 ms and adaptive recovery takes ~10x
// longer in wall time. Discard only the first sample after visibility changes.
document.addEventListener('visibilitychange', () => {
  quality.acc = quality.frames = quality.slow = quality.fast = 0;
  quality.skip = true;
});
function tuneQuality(raw) {
  if (quality.skip) { quality.skip = false; return; }
  if (!(raw > 0) || !Number.isFinite(raw)) return;
  quality.acc += raw; quality.frames++;
  if (quality.acc < 1) return;
  quality.fps = quality.frames / quality.acc; quality.acc = 0; quality.frames = 0;
  if (quality.fps < 45) { quality.slow++; quality.fast = 0; } else if (quality.fps > 58) { quality.fast++; quality.slow = 0; } else { quality.slow = quality.fast = 0; }
  if (quality.slow >= 2 && quality.pr > .7) { quality.pr = Math.max(.7, quality.pr - .25); quality.tier = quality.pr <= .8 ? 'LOW' : 'BALANCED'; quality.slow = 0; resize(); world.fogLayers.slice(1).forEach((m) => { m.visible = quality.tier !== 'LOW'; }); }
  if (quality.fast >= 6 && quality.pr < quality.cap) { quality.pr = Math.min(quality.cap, quality.pr + .25); quality.tier = quality.pr >= 1.4 ? 'ULTRA' : 'BALANCED'; quality.fast = 0; resize(); world.fogLayers.forEach((m) => { m.visible = true; }); }
  const tel = $('owTelemetry'); if (tel) tel.textContent = `${quality.fps < 1 ? quality.fps.toFixed(1) : Math.round(quality.fps)} FPS · ${LOW ? 'LOW' : quality.tier} · ${hud.bpm || '—'} BPM`;
}

/* ---------------- GPU budget ----------------
 * Every point/spot light is evaluated for every lit pixel (forward renderer): the city had 18+ of them on at once.
 * Keep only the nearest LIGHT_BUDGET on (a constant count, so shaders never recompile), and while you sit at the
 * chess board (30 m above the plaza) skip the city's small props — they are a few pixels from up there. */
const LIGHT_BUDGET = LOW ? 4 : 7;
const budget = { t: 0, lights: [], props: null, focus: false, scan: 0 };
function gpuBudget(dt, chessActive) {
  budget.t -= dt; if (budget.t > 0) return; budget.t = 0.25;
  if ((budget.scan -= 1) <= 0) { budget.scan = 8; budget.lights = []; scene.traverse((o) => { if ((o.isPointLight || o.isSpotLight) && !o.userData.alwaysOn) budget.lights.push(o); }); }
  const cam = camera.position, wp = tmp;
  const ranked = budget.lights.map((l) => { l.getWorldPosition(wp); const reach = l.distance || 60; return [l, wp.distanceTo(cam) - reach]; }).sort((a, b) => a[1] - b[1]);
  ranked.forEach(([l], i) => { l.visible = i < LIGHT_BUDGET; });
  if (!world || !world.world) return;
  if (!budget.props) { budget.props = []; world.world.traverse((o) => { if (!o.isMesh || o.isInstancedMesh) return; o.geometry.computeBoundingSphere?.(); const R = (o.geometry.boundingSphere?.radius || 0) * Math.max(o.scale.x, o.scale.y, o.scale.z); if (R < 4) budget.props.push(o); }); }
  const focus = !!chessActive && cam.y > 20;
  if (focus !== budget.focus) { budget.focus = focus; for (const m of budget.props) { if (focus) { m.userData.preFocus = m.visible; m.visible = false; } else if (m.userData.preFocus !== undefined) { m.visible = m.userData.preFocus; delete m.userData.preFocus; } } }
}

/* ---------------- frame ---------------- */
const tmp = new THREE.Vector3(), aimNDC = new THREE.Vector2(0, 0);
const chessCam = { pos: new THREE.Vector3(0, 31, 12), target: new THREE.Vector3(0, 24, -1), was: false };
function animate() {
  requestAnimationFrame(animate);
  const raw = clock.getDelta(), dt = Math.min(raw, .05);
  if (document.hidden || !inWorld()) return;
  record.frame(raw, dt);
  const t = clock.elapsedTime;
  tuneQuality(raw); gpuBudget(dt, chess && chess.active);
  const sig = audio.frame(dt);

  // Camera.
  if (flight) {
    const k = Math.min(1, (performance.now() - flight.t0) / flight.dur), e = k * k * k;
    camera.position.lerpVectors(flight.from, flight.to, e * .92); camera.lookAt(flight.to);
    if (k >= 1) { const href = flight.href; flight = null; resetAfterTravel(); window.location.assign(href); }
  } else if (chess && chess.active) {
    const pose = chess.cameraPose(), k = reducedMotion ? 1 : Math.min(1, dt * 3.2);
    chessCam.pos.lerp(pose.pos, k); chessCam.target.lerp(pose.target, k);
    camera.position.copy(chessCam.pos); camera.up.set(Math.sin(pose.roll || 0), Math.cos(pose.roll || 0), 0); camera.lookAt(chessCam.target); camera.up.set(0, 1, 0);
  } else if (mode.kind === 'orbit') {
    const g = orbit.goal, k = Math.min(1, dt * 2.6);
    if (g) { orbit.target.lerp(g.target, k); orbit.r += (g.r - orbit.r) * k; orbit.phi += (g.phi - orbit.phi) * k;
      let dth = g.theta - orbit.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth)); orbit.theta += dth * k;
      if (Math.abs(g.r - orbit.r) < .05 && Math.abs(dth) < .002 && orbit.target.distanceTo(g.target) < .02) orbit.goal = null; }
    orbit.idle += dt; if (orbit.idle > 10 && !reducedMotion && !orbit.goal) orbit.theta += dt * .03;
    orbit.phi = Math.max(.25, Math.min(1.45, orbit.phi)); orbit.r = Math.max(10, Math.min(190, orbit.r));
    const sp = Math.sin(orbit.phi);
    camera.position.set(orbit.target.x + orbit.r * sp * Math.sin(orbit.theta), orbit.target.y + orbit.r * Math.cos(orbit.phi), orbit.target.z + orbit.r * sp * Math.cos(orbit.theta));
    if (camera.position.y < 1.2) camera.position.y = 1.2;
    camera.lookAt(orbit.target);
  } else {
    const run = keys.shift ? 2 : 1, speed = 6.5 * run;
    let fwd = 0, strafe = 0;
    if (keys.w || keys.arrowup || moveHeld.forward) fwd += 1;
    if (keys.s || keys.arrowdown || moveHeld.back) fwd -= 1;
    if (keys.a || keys.arrowleft || moveHeld.left) strafe -= 1;
    if (keys.d || keys.arrowright || moveHeld.right) strafe += 1;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const want = tmp.set((-sin * fwd + cos * strafe) * speed, 0, (-cos * fwd - sin * strafe) * speed);
    vel.lerp(want, Math.min(1, dt * 8));
    player.x += vel.x * dt; player.z += vel.z * dt;
    collideWorld(player);
    const gh = groundHeight(player.x, player.z);
    player.y += (gh + 1.7 - player.y) * Math.min(1, dt * 10);
    yaw += (yawGoal - yaw) * Math.min(1, dt * 14); pitch += (pitchGoal - pitch) * Math.min(1, dt * 14);
    camera.position.copy(player);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }

  // World + characters.
  world.update(t, dt, sig);
  const camLocalHall = hallGroup.worldToLocal(camera.position.clone()); camLocalHall.yaw = yaw - HALL_PLACE.rot;
  const insideHall = hallInside(camLocalHall); insideHallNow = insideHall;
  if (insideHall || camera.position.distanceTo(hallGroup.position) < 90) updateCasinoHall(t, dt, camLocalHall);
  sanctum.update(t, dt, camera, sig);
  chess.update(t, dt);
  promo.update(camera, !chess.active || camera.position.distanceTo(promo.root.position) < 95);
  if (chess.active !== chessCam.was) { chessCam.was = chess.active; if (chess.active) { chessCam.pos.copy(camera.position); chessCam.target.copy(camera.position).add(camera.getWorldDirection(tmp).multiplyScalar(10)); } else if (mode.kind === 'walk') camera.rotation.set(pitch, yaw, 0, 'YXZ'); }
  const dSanctum = Math.hypot(camera.position.x, camera.position.z);
  amph.update(t, dt, camera, sig, { nearSanctum: dSanctum, insideHall });
  for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i]; c.t += dt / .8; const k = Math.min(1, c.t);
    c.coin.position.lerpVectors(c.from, c.to, k); c.coin.position.y += Math.sin(k * Math.PI) * 3; c.coin.rotation.x += dt * 14;
    if (k >= 1) { scene.remove(c.coin); coins.splice(i, 1); } }

  presence.update(t, dt, mode.kind === 'walk' ? { x: player.x, y: player.y, z: player.z, yaw, m: 'walk' } : { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: orbit.theta, m: 'orbit' });
  // Visitors who walk up to the Sanctum get a reading.
  if (mode.kind === 'walk' && !chess.active && dSanctum < 15 && t - lastGreeting > 45) { lastGreeting = t; ask(''); }

  // Aim / hover highlight, proximity to records, data disks and fountains.
  const ndc = mode.kind === 'walk' ? aimNDC : pointer;
  const hit = !chess.active && (mode.kind === 'walk' || !coarse) ? pick(ndc) : null;
  let near = null, nearD = 1e9;
  for (const p of world.portals) { const d = Math.hypot(camera.position.x - p.x, camera.position.z - p.z); if (d < nearD) { nearD = d; near = p; } }
  if (near && nearD < 16) near.hi = 1;
  if (hit && hit.object.userData.kind === 'portal') { const p = world.portals.find((q) => q.disc === hit.object); if (p) p.hi = 1; }
  if (mode.kind === 'walk') {
    for (const d of world.dataDisks) if (!d.taken && Math.hypot(player.x - d.x, player.z - d.z) < 2.4) collect(d);
    if (hunt.carried) for (const fo of world.fountains) if (Math.hypot(player.x - fo.x, player.z - fo.z) < 7.5) deposit(fo);
  }
  const enterBtn = $('walkEnter');
  if (enterBtn) { const target = (hit && hit.object.userData.href) ? hit.object.userData.name : (near && nearD < 16 ? near.name : null);
    enterBtn.textContent = target ? `Enter ${target.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}` : 'Enter portal'; enterBtn.dataset.target = target || ''; }

  if (composer) composer.render(dt); else renderer.render(scene, camera);
  if (cssRenderer && cssScene) cssRenderer.render(cssScene, camera);
}
function resetAfterTravel() {
  // Coming back to the world should not leave you inside a record.
  if (mode.kind === 'orbit') setOrbitGoal(JUMPS.portals.orbit); else { player.set(0, 1.7, 30); yaw = yawGoal = 0; }
}

/* ---------------- input ---------------- */
function wireInput() {
  const el = renderer.domElement;
  const pts = new Map(); let downAt = null, moved = 0, pinch0 = 0;
  const ndcOf = (e) => { const b = el.getBoundingClientRect(); return new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); };
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    if (chess?.active) { chess.pointer('down', ndcOf(e)); return; }
    el.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button });
    downAt = { x: e.clientX, y: e.clientY }; moved = 0; orbit.idle = 0; orbit.goal = null;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  el.addEventListener('pointermove', (e) => {
    pointer.copy(ndcOf(e));
    if (chess?.active) { chess.pointer('move', pointer); return; }
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0 && mode.kind === 'orbit') { orbit.r *= pinch0 / d; pinch0 = d; }
      return;
    }
    if (mode.kind === 'orbit') {
      if (p.b === 2 || e.shiftKey) {     // pan
        const s = orbit.r * .0016; const sin = Math.sin(orbit.theta), cos = Math.cos(orbit.theta);
        orbit.target.x -= (cos * dx - sin * dy) * s; orbit.target.z -= (-sin * dx - cos * dy) * s;
      } else { orbit.theta -= dx * .0052; orbit.phi -= dy * .0042; }
    } else if (document.pointerLockElement !== el) { yawGoal -= dx * .0048; pitchGoal = Math.max(-1.2, Math.min(1.2, pitchGoal - dy * .0042)); }
  });
  const up = (e) => {
    if (chess?.active) { pts.delete(e.pointerId); chess.pointer('up', ndcOf(e)); return; }
    const p = pts.get(e.pointerId); pts.delete(e.pointerId);
    if (!p || moved > 8 || pts.size) return;
    if (document.pointerLockElement === el) { if (!clickAt(aimNDC)) enterPortal(aimNDC); return; }
    if (clickAt(ndcOf(e))) return;
    if (mode.kind === 'walk' && window.matchMedia('(pointer: fine)').matches && el.requestPointerLock) el.requestPointerLock();
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', (e) => pts.delete(e.pointerId));
  el.addEventListener('wheel', (e) => { if (mode.kind !== 'orbit') return; e.preventDefault(); orbit.goal = null; orbit.idle = 0; orbit.r *= Math.pow(1.0012, e.deltaY); }, { passive: false });
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === el) { yawGoal -= e.movementX * .0022; pitchGoal = Math.max(-1.2, Math.min(1.2, pitchGoal - e.movementY * .0022)); }
  });
  window.addEventListener('keydown', (e) => {
    if (!inWorld()) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (e.shiftKey && (e.key === 'A' || e.key === 'a') && !typing) { e.preventDefault(); admin.toggle(); return; }
    if (typing) return;
    if (chess?.active) { chess.key(e); return; }
    const k = e.key.toLowerCase();
    if ((k === 'enter' || k === 'e') && !e.repeat) { if (!clickAt(mode.kind === 'walk' ? aimNDC : pointer)) enterPortal(mode.kind === 'walk' ? aimNDC : pointer); return; }
    if (k === 'm' && !e.repeat) { setMode(mode.kind === 'walk' ? 'orbit' : 'walk'); return; }
    if (k === 't' && !e.repeat) { e.preventDefault(); $('owQuestion')?.focus(); return; }
    keys[k] = true; if (mode.kind === 'orbit' && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) setMode('walk');
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; for (const k in moveHeld) moveHeld[k] = false; });
  document.querySelectorAll('[data-move]').forEach((btn) => {
    const dir = btn.getAttribute('data-move');
    const on = (e) => { e.preventDefault(); moveHeld[dir] = true; if (mode.kind === 'orbit') setMode('walk'); };
    const off = () => { moveHeld[dir] = false; };
    btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off); btn.addEventListener('pointerleave', off); btn.addEventListener('pointercancel', off);
  });
  $('walkEnter')?.addEventListener('click', () => {
    const name = $('walkEnter').dataset.target;
    const p = name && world.portals.find((q) => q.name === name);
    if (p) travel(p.disc); else enterPortal(mode.kind === 'walk' ? aimNDC : pointer);
  });
  document.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => jump(b.getAttribute('data-jump'))));
  $('owSound')?.addEventListener('click', () => {
    if (!soundOn && window.BBAudio?.enabled === false) window.BBAudio.set(true);
    setSound(!soundOn);
  });
  $('owView')?.addEventListener('click', () => setMode(mode.kind === 'walk' ? 'orbit' : 'walk'));
  $('owAsk')?.addEventListener('submit', (e) => {
    e.preventDefault(); const q = $('owQuestion');
    if (chatMode) { if (!presence.online) say('Not connected to other visitors right now.'); else if (presence.chat(q.value)) say('You said: ' + q.value.trim().slice(0, 140)); }
    else { setSound(soundOn || true); ask(q.value); }
    q.value = ''; q.blur();
  });
  $('owAskMode')?.addEventListener('click', () => {
    chatMode = !chatMode; const b = $('owAskMode'), q = $('owQuestion');
    b.textContent = chatMode ? 'Say' : 'Oracle'; b.setAttribute('aria-pressed', String(chatMode));
    q.placeholder = chatMode ? 'Say something to everyone nearby (140 characters)…' : 'Ask the Oracle… Ezmerelda will read it';
    $('owAskLabel').textContent = chatMode ? 'Say to everyone' : 'Ask the Oracle';
  });
  document.querySelectorAll('[data-emote]').forEach((b) => b.addEventListener('click', () => { presence.emote(b.dataset.emote); say(`You ${{ wave: 'wave', dance: 'dance', cheer: 'cheer', clap: 'clap', bow: 'take a bow' }[b.dataset.emote]}.`); }));
  const nameIn = $('owName'); if (nameIn) { nameIn.value = presence.name;
    $('owNameSave')?.addEventListener('click', () => say(presence.setName(nameIn.value) ? `Everyone now sees you as ${presence.name}.` : 'Names are 2–20 letters, numbers, spaces, dots or dashes.')); }
  const toggle = (btnId, panelId) => { const b = $(btnId), p = $(panelId); if (!b || !p) return; b.addEventListener('click', () => { p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); }); };
  toggle('owDecks', 'owDecksPanel'); toggle('owHelp', 'owHelpPanel');
  $('owHuntBtn')?.addEventListener('click', () => { resetHunt(); });
  $('owLeave')?.addEventListener('click', () => { if (chess?.active) chess.leave(); });
  $('owAdminBtn')?.addEventListener('click', () => admin.toggle(true));
  $('owLeave')?.addEventListener('click', () => { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); audio.stopDeck(); setSound(false); });
  // The Three.js mixer and detached promo video are outside the casino mixer.
  function muteWorld() {
    if (soundOn) setSound(false);
    promo?.mute();
  }
  window.addEventListener('blueback-sound', () => { if (!window.BBAudio.enabled) muteWorld(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) muteWorld(); });
  // Back and room links can bypass the Leave button.
  new MutationObserver(() => { if (!inWorld()) { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); audio.stopDeck(); muteWorld(); presence.disconnect(); promo?.stop(); if (chess?.active) chess.leave(); } else presence.connect(); })
    .observe(document.body, { attributes: true, attributeFilter: ['data-room', 'data-view'] });
}

// Test hook: render one still frame from a named spot (no animation loop needed).
function look(where, p = -.1, y) {
  if (!renderer) return;
  if (Array.isArray(where)) { mode.kind = 'walk'; player.set(where[0], 1.7, where[1]); yaw = yawGoal = y ?? 0; pitch = pitchGoal = p; camera.position.copy(player); camera.rotation.set(pitch, yaw, 0, 'YXZ'); }
  else if (JUMPS[where]) { const [x, yy, z, r, phi, th] = JUMPS[where].orbit; mode.kind = 'orbit'; orbit.target.set(x, yy, z); orbit.r = r; orbit.phi = phi; orbit.theta = th; orbit.goal = null; }
}

// Deep link #/chess (the hallway's Pinnacle Chess door): open the board as soon as the world is up.
function pendingJump() { const j = window.__bbJump; if (j && started && scene) { window.__bbJump = null; jump(j); } }
window.addEventListener('blueback-room', () => setTimeout(pendingJump, 50));
window.Axiom0Walk = { start, jump, look, ask, setMode, glyphs: GLYPHS, get chess() { return chess; }, get debug() { return { scene, camera, sanctum, chess, promo, THREE, renderer, quality }; } };
// The room router runs before this module is fetched on a deep link.
if (document.body.getAttribute('data-room') === 'walk' &&
    document.body.getAttribute('data-view') === 'room') start();
