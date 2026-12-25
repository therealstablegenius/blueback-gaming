/**
 * KILLA CITY ARENA — Blueback 3D tactical engine (Howard's KCLandmarksAndExtraction / ArenaAndCollision /
 * GameStateAndAudio / MultiplayerClient / RunnerBadgeEditor specs, built on the Truth Ave modules).
 *
 *  - Solo: waves of Syndicate bots run on this device (StreetCombat AI).
 *  - Co-op online: /arena/ws — the server owns the bots (puppets here), waves, Howard and the extraction clock,
 *    and writes the runner ledger + leaderboard. Spendable AfroKoin stays on this device (shared with Truth Ave).
 *  - 8 eliminations open the Truth Ave fold at (0, -48). Step in: Howard, Keeper of the Ledger, rises (his own
 *    model — the mole on the right side of his face stays). Hold the fold 15 s to extract for 1,500 AFK.
 * AfroKoin are Blueback demo credits: nonredeemable, no real money.
 */
import { place } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { AxiomHyperGeodesicCore, rayAABB, EYE } from './truth-ave-core.js';
import { StreetCombat, BOT_ARCHETYPES, waveRoster, bounty } from './truth-ave-combat.js';
import { AxiomArmorySystem } from './truth-ave-armory.js';
import { ARSENAL_WEAPONS, ATTACHMENTS, fitFor } from './truth-ave-arsenal.js';
import { TacticalSystem, TACTICAL_CATALOG, TACTICAL_ORDER } from './truth-ave-tactical.js';
import { AxiomAudioSystem } from './truth-ave-audio.js';
import { LocalDeck } from './truth-ave-radio.js';
import { RUNNERS, buildHuman, buildHoward, animateHuman } from './truth-ave-humans.js';
import { pbr, skylineLandmark, paseoFountain, kitOn, QUALITY_LOW } from './kc-kit.js';
import { createStreet } from './killa-light.js';
import { loadSettings, applySubtitles, installRemap, GamepadInput, renderSettings, diff } from './game-input.js';
import { createKCSky } from './kc-sky.js';
import { createRecord } from './run-record.js';
const record = createRecord({ game: 'Killa City', state: () => [{ x: core.x, y: core.y, z: core.z, tick: core.tick, skipped: core.skippedTicks, chain: core.stateChainHash }, state], playing: () => state.phase === 'playing' && !state.paused }); // counted time, full-state hash, SHA-256 seals

const $ = (id) => document.getElementById(id);
// Full quality on every device by default (Howard's call); ?quality=low brings back the low-power mode.
const LOW = QUALITY_LOW;

/* ---------- Arena layout: MUST match src/arena-hub.ts ARENA_BLOCKS (x, z, w, d, h) ---------- */
export const ARENA_LAYOUT = [
  [0, -18, 18, 14, 4.2], [-32, 16, 16, 22, 7.5], [32, 16, 16, 22, 7.5], [-34, -34, 18, 18, 9], [34, -34, 18, 18, 9],
  [-10, 8, 4.5, 1.5, 1.4], [10, 8, 4.5, 1.5, 1.4], [0, 18, 6, 1.6, 1.5], [-18, -2, 3.2, 3.2, 2.2], [18, -2, 3.2, 3.2, 2.2], [0, -38, 8, 2, 1.6],
];
export const ARENA_HALF = 62;
export const EXTRACT = { x: 0, z: -48, radius: 5.5, hold: 15, unlockKills: 8, payout: 1500 };
export const CREWS = { IND: ['Independence Ave', '#38bdf8'], '18V': ['18th & Vine', '#fbbf24'], PRS: ['Prospect', '#f87171'], PAS: ['The Paseo', '#a78bfa'], TRV: ['Truth Ave', '#00f0ff'] };
const FOUNTAIN = { x: -16, z: 34 }; // moved out of the west warehouse (the spec's (-28, 8) sits inside it)
const SPAWNS = [[-50, -54], [50, -54], [-55, -6], [55, -6], [-52, 46], [52, 46], [0, -57], [-20, 55], [20, 55]];
const SLOT_KEYS = ['pulse_carbine', 'void_shotgun', 'rail_sniper', 'arc_smg', 'plasma_launcher', 'tactical_blade'];
const LOANERS = ['pulse_carbine', 'tactical_blade']; // free in the Arena; the rest are bought with AFK (shared with Truth Ave)
const TAC_KEYS = { KeyG: 'frag_grenade', KeyQ: 'emp_pulse', KeyX: 'stim_injector', KeyV: 'deploy_shield', KeyF: 'recon_dart' };
const ARMOR_COST = 100, AMMO_COST = 60, TAC_REFILL = 60;

/* ---------- save (shared with Truth Ave: same wallet, same Arsenal) ---------- */
const SAVE_KEY = 'bb-truth-ave-v1';
function loadSave() {
  let v = {}; try { v = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch { v = {}; }
  if (typeof v.afk !== 'number') v.afk = 250;
  v.armory = { owned: [], ammo: {}, armor: 0, ...(v.armory || {}) }; v.armory.att ||= { owned: [], fit: {} }; v.armory.att.fit ||= {};
  v.tactical ||= [];
  v.arena = { handle: '', crew: 'IND', rid: '', best: 0, kills: 0, extractions: 0, ...(v.arena || {}) };
  if (!/^[a-f0-9]{24}$/.test(v.arena.rid)) v.arena.rid = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (!v.arena.handle && v.callsign) v.arena.handle = String(v.callsign).slice(0, 14);
  return v;
}
const save = loadSave();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ } }
const owns = (id) => LOANERS.includes(id) || save.armory.owned.includes(id);
const weapon = (id) => ARSENAL_WEAPONS.find((w) => w.id === id);
const kit = (w) => fitFor(w, save.armory.att.fit, save.armory.att.owned);
const badge = () => `[${save.arena.crew}] ${save.arena.handle || 'Runner'}`;
/* ---------- player settings: difficulty, remapped keys, controller, subtitles ---------- */
const settings = loadSettings();
const ACTIONS = [
  ['forward', 'Move forward', 'KeyW'], ['back', 'Move back', 'KeyS'], ['left', 'Strafe left', 'KeyA'], ['right', 'Strafe right', 'KeyD'],
  ['sprint', 'Sprint', 'ShiftLeft'], ['crouch', 'Crouch / slide', 'KeyC'], ['jump', 'Jump', 'Space'], ['reload', 'Reload', 'KeyR'],
  ['next', 'Next weapon', 'KeyE'], ['frag', 'Frag (hold to cook)', 'KeyG'], ['emp', 'EMP', 'KeyQ'], ['stim', 'Stim', 'KeyX'], ['shield', 'Hard-light wall', 'KeyV'],
  ['dart', 'Recon dart', 'KeyF'], ['optic', 'Cycle optic', 'KeyT'], ['muzzle', 'Cycle muzzle', 'KeyY'], ['grip', 'Cycle grip', 'KeyU'],
  ['armory', 'Armory', 'KeyB'], ['music', 'Music', 'KeyM'], ['pause', 'Pause', 'KeyP'],
  ['w1', 'Pulse carbine', 'Digit1'], ['w2', 'Shotgun', 'Digit2'], ['w3', 'Railgun', 'Digit3'], ['w4', 'SMG', 'Digit4'], ['w5', 'Launcher', 'Digit5'], ['w6', 'Blade', 'Digit6'],
].map(([id, label, code]) => ({ id, label, code }));
const PAD_MAP = { 0: 'Space', 1: 'KeyC', 2: 'KeyR', 3: 'KeyE', 4: 'KeyG', 5: 'KeyQ', 6: 'aim', 7: 'fire', 8: 'KeyB', 9: 'KeyP', 10: 'ShiftLeft', 11: 'Digit6', 12: 'KeyX', 13: 'KeyV', 14: 'KeyF', 15: 'KeyM' };
const PAD_NAMES = { Space: 'Jump', KeyC: 'Crouch / slide', KeyR: 'Reload', KeyE: 'Next weapon', KeyG: 'Frag (hold)', KeyQ: 'EMP', aim: 'Aim', fire: 'Fire', KeyB: 'Armory', KeyP: 'Pause', ShiftLeft: 'Sprint (hold)', Digit6: 'Blade', KeyX: 'Stim', KeyV: 'Wall', KeyF: 'Dart', KeyM: 'Music' };
installRemap(ACTIONS, () => settings);
applySubtitles(settings);

/* ---------- renderer / scene ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: !LOW, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, LOW ? 1 : 1.75)); renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
$('tv-stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d); scene.fog = new THREE.FogExp2(0x070a14, 0.012);
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 600);
scene.add(camera);
let composer = null;
function draw() { if (composer) composer.render(); else renderer.render(scene, camera); }

function canvasTex(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/* Wet-street look: glossy asphalt + puddle roughness, lit by a PMREM city environment (sodium bars + a cool skyline glow). */
function buildEnvironment() {
  const pm = new THREE.PMREMGenerator(renderer), env = new THREE.Scene(); env.background = new THREE.Color(0x04060c);
  const bar = new THREE.BoxGeometry(0.6, 0.2, 8), warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 3.2, 1.8) }), cool = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 2.8, 5) });
  for (let z = -60; z <= 60; z += 18) for (const x of [-9, 9]) { const m = new THREE.Mesh(bar, warm); m.position.set(x, 10, z); env.add(m); }
  const glow = new THREE.Mesh(new THREE.BoxGeometry(120, 2.5, 1), cool); glow.position.set(0, 3, -55); env.add(glow);
  scene.environment = pm.fromScene(env, 0.02).texture; pm.dispose();
}
/* Original masonry facades for the tall blocks (default tier): brick courses and mortar, stone floor bands and
 * sills, recessed windows whose glass reflects the PMREM street environment, and only the lit panes glow.
 * One shared atlas tile = 4 bays x 4 floors (16 m x 14 m); UVs are written in metres so every face keeps real scale.
 * A private seeded generator: the arena's Math.random sequence (spawns, bots) is untouched. Scenery only. */
function masonryFacade() {
  let seed = 0x4b43ac1d; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const N = matchMedia('(pointer: coarse)').matches ? 512 : 1024, k = N / 1024, TW = 16, TH = 14;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return [c, c.getContext('2d')]; };
  const [ca, a] = mk(), [ce, e] = mk(), [cr, r] = mk(), [cb, b] = mk();
  // base: brick field with per-brick tone, mortar lines
  const bh = 14 * k, bw = 34 * k; a.fillStyle = '#3a2a24'; a.fillRect(0, 0, N, N); r.fillStyle = '#d8d8d8'; r.fillRect(0, 0, N, N); b.fillStyle = '#9a9a9a'; b.fillRect(0, 0, N, N);
  e.fillStyle = '#000'; e.fillRect(0, 0, N, N);
  for (let y = 0, row = 0; y < N; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < N; x += bw) {
    const t = rnd(), v = 0.75 + rnd() * 0.35; a.fillStyle = `rgb(${Math.round((t < 0.15 ? 96 : 118) * v)},${Math.round((t < 0.15 ? 68 : 62) * v)},${Math.round((t < 0.15 ? 56 : 48) * v)})`;
    a.fillRect(x + 1.5 * k, y + 1.5 * k, bw - 3 * k, bh - 3 * k); b.fillStyle = '#c8c8c8'; b.fillRect(x + 1.5 * k, y + 1.5 * k, bw - 3 * k, bh - 3 * k);
  }
  const bay = N / 4, fl = N / 4; // 4 m bays, 3.5 m floors
  for (let f = 0; f < 4; f++) {
    const fy = f * fl;
    // limestone floor band + cornice line at each floor
    a.fillStyle = '#6d665c'; a.fillRect(0, fy, N, 10 * k); b.fillStyle = '#e6e6e6'; b.fillRect(0, fy, N, 10 * k); r.fillStyle = '#c4c4c4'; r.fillRect(0, fy, N, 10 * k);
    for (let i = 0; i < 4; i++) {
      const wx = i * bay + bay * 0.22, wy = fy + fl * 0.24, ww = bay * 0.56, wh = fl * 0.56;
      // lintel + sill (stone), reveal (recess), frame, glass with mullion
      a.fillStyle = '#7a7266'; a.fillRect(wx - 5 * k, wy - 9 * k, ww + 10 * k, 8 * k); a.fillRect(wx - 7 * k, wy + wh + 1 * k, ww + 14 * k, 7 * k);
      b.fillStyle = '#f0f0f0'; b.fillRect(wx - 5 * k, wy - 9 * k, ww + 10 * k, 8 * k); b.fillRect(wx - 7 * k, wy + wh + 1 * k, ww + 14 * k, 7 * k);
      a.fillStyle = '#1b1614'; a.fillRect(wx, wy, ww, wh); b.fillStyle = '#303030'; b.fillRect(wx, wy, ww, wh);
      const lit = rnd() < 0.46, warm = rnd() < 0.72, shade = rnd();
      const gx = wx + 4 * k, gy = wy + 4 * k, gw = ww - 8 * k, gh = wh - 8 * k;
      a.fillStyle = '#2b2f33'; a.fillRect(wx + 2 * k, wy + 2 * k, ww - 4 * k, wh - 4 * k); // frame
      const glass = a.createLinearGradient(gx, gy, gx + gw, gy + gh); glass.addColorStop(0, '#1a2430'); glass.addColorStop(1, '#0a0e14'); a.fillStyle = glass; a.fillRect(gx, gy, gw, gh);
      r.fillStyle = '#141414'; r.fillRect(gx, gy, gw, gh); b.fillStyle = '#262626'; b.fillRect(gx, gy, gw, gh);
      if (lit) { // interior glow, blinds pulled to a random height, warm or cool
        const g = e.createLinearGradient(0, gy, 0, gy + gh); const c0 = warm ? '255,196,120' : '150,205,255';
        g.addColorStop(0, `rgba(${c0},.35)`); g.addColorStop(0.5, `rgba(${c0},.95)`); g.addColorStop(1, `rgba(${c0},.7)`); e.fillStyle = g; e.fillRect(gx, gy, gw, gh);
        e.fillStyle = 'rgba(0,0,0,.55)'; for (let s = 0; s < gh * shade * 0.7; s += 3 * k) e.fillRect(gx, gy + s, gw, 1.5 * k);
      }
      a.fillStyle = '#2b2f33'; a.fillRect(gx + gw / 2 - 1.5 * k, gy, 3 * k, gh); e.fillStyle = '#000'; e.fillRect(gx + gw / 2 - 1.5 * k, gy, 3 * k, gh); // mullion
    }
  }
  // grime: darker streaks running down from each sill
  a.globalAlpha = 0.18; for (let i = 0; i < 70; i++) { const x = rnd() * N, y = rnd() * N, l = 30 * k + rnd() * 120 * k; const g = a.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); a.fillStyle = g; a.fillRect(x, y, 6 * k + rnd() * 16 * k, l); } a.globalAlpha = 1;
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  const side = new THREE.MeshStandardMaterial({ map: tex(ca, true), emissive: 0xffffff, emissiveMap: tex(ce, true), emissiveIntensity: 1.25, roughness: 1, roughnessMap: tex(cr, false), bumpMap: tex(cb, false), bumpScale: 2.2, metalness: 0.04, envMapIntensity: 1.1 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.92, metalness: 0.05 });
  const geometry = (w, h, d) => { // metre UVs per face: x/z faces span their own width, v starts at the street
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); if (ny > 0.5) continue; const along = nx > 0.5 ? p.getZ(i) * Math.sign(n.getX(i)) : -p.getX(i) * Math.sign(n.getZ(i)); uv.setXY(i, (along + (nx > 0.5 ? d : w) / 2) / TW, (p.getY(i) + h / 2) / TH); }
    return g;
  };
  return { geometry, materials: [side, side, roof, roof, side, side] };
}
/* Original post-top street fixtures. All dimensions are metres; three batches for the eight
 * existing posts. The optical panes are directional-looking, not a new photometric simulation.
 * No new collision, light, random number, textures, or game-state dependencies. */
export function buildArenaStreetlights(scene, lamps, low) {
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x181b20, metalness: 0.85, roughness: 0.3 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x363b40, metalness: 0.72, roughness: 0.42 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0xfff0dd, emissive: 0xffb86c, emissiveIntensity: 8, toneMapped: false });
  // Flanged base, tapered shaft, neck meeting the underside of its metal fixture.
  const profile = [[0, 0], [.12, 0], [.12, .08], [.109, .12], [.106, .22],
    [.08, 7.28], [.08, 7.35], [0, 7.35]].map(([r, y]) => new THREE.Vector2(r, y));
  const poles = new THREE.InstancedMesh(new THREE.LatheGeometry(profile, low ? 8 : 12), poleMat, lamps.length);
  // Chamfered original housing, 0.70 x 0.175 x 0.28 m; high tier has a beveled casting.
  const bevel = low ? 0 : .015, x = .35 - bevel, z = .14 - bevel, c = .035;
  const shape = new THREE.Shape();
  [[-x+c,-z],[x-c,-z],[x,-z+c],[x,z-c],[x-c,z],[-x+c,z],[-x,z-c],[-x,-z+c]]
    .forEach(([a,b],i) => i ? shape.lineTo(a,b) : shape.moveTo(a,b));
  shape.closePath();
  const body = new THREE.ExtrudeGeometry(shape, { depth: .175 - 2*bevel, steps: 1,
    bevelEnabled: !low, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 });
  body.rotateX(-Math.PI / 2); body.translate(0, 7.305 + bevel, 0);
  const housings = new THREE.InstancedMesh(body, housingMat, lamps.length);
  // Two underside optical panels, separated by the central post; upper surfaces seat in the housing.
  const optical = new THREE.BoxGeometry(.18, .035, .16); optical.translate(0, 7.31, 0);
  const lenses = new THREE.InstancedMesh(optical, lensMat, lamps.length * 2);
  const matrix = new THREE.Matrix4();
  lamps.forEach(([px,pz], i) => {
    poles.setMatrixAt(i, matrix.makeTranslation(px, 0, pz));
    housings.setMatrixAt(i, matrix.makeTranslation(px, 0, pz));
    for (const [j, offset] of [-.185, .185].entries()) lenses.setMatrixAt(2*i+j, matrix.makeTranslation(px+offset, 0, pz));
  });
  for (const [name, mesh] of [['post', poles], ['housing', housings], ['lens', lenses]]) {
    mesh.name = 'kc-streetlight-' + name; mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox(); mesh.computeBoundingSphere(); scene.add(mesh);
  }
}

let street = null; // lit shopfronts, the light they throw and the shadows under characters (killa-light.js)
function buildArena() {
  const colliders = [];
  const S = ARENA_HALF * 2 + 8;
  const asphalt = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#16181d'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 18 + Math.random() * 22; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = '#c9a227'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2 - 6, 0); g.lineTo(w / 2 - 6, h); g.moveTo(w / 2 + 6, 0); g.lineTo(w / 2 + 6, h); g.stroke();
    g.strokeStyle = '#b8bec8'; g.setLineDash([40, 50]); g.lineWidth = 4; for (const x of [w * 0.3, w * 0.7]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.setLineDash([]); g.fillStyle = '#d8dde6'; for (let i = 0; i < 8; i++) g.fillRect(w * 0.36 + i * 34, h * 0.62, 18, 70); // crosswalk
  });
  const puddles = canvasTex(512, 512, (g, w, h) => { // roughness: dark = wet mirror, light = dry
    g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = Math.random() * w, y = Math.random() * h, r = 12 + Math.random() * 46, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, '#141414'); gr.addColorStop(1, 'rgba(200,200,200,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  });
  puddles.colorSpace = THREE.NoColorSpace; puddles.wrapS = puddles.wrapT = THREE.RepeatWrapping; puddles.repeat.set(3, 3);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshStandardMaterial({ map: asphalt, roughnessMap: puddles, roughness: 1, metalness: 0.12, envMapIntensity: LOW ? 0.6 : 1.3 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const winTex = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#0b0e14'; g.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 26) for (let x = 8; x < w; x += 22) { const lit = Math.random() < 0.38; g.fillStyle = lit ? (Math.random() < 0.7 ? '#f6c56a' : '#8fd3ff') : '#141822'; g.fillRect(x, y, 13, 15); }
  });
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.8, metalness: 0.2, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.9, map: winTex });
  const coverMat = new THREE.MeshStandardMaterial({ color: 0x4a4f58, roughness: 0.55, metalness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 2.2, toneMapped: false });
  const wantStreet = !LOW && kitOn('facades') && kitOn('street');
  let facade = null; const tallBlock = ([x, z, w, d, h]) => { // the plain blocks: ?quality=low, ?kit-off=street, ?kit-off=facades, or if the street can't be built
    const m = new THREE.Mesh(facade ? facade.geometry(w, h, d) : new THREE.BoxGeometry(w, h, d), facade ? facade.materials : bodyMat.clone());
    if (!facade) { m.material.map = winTex.clone(); m.material.emissiveMap = m.material.map; m.material.map.repeat.set(w / 8, h / 8); m.material.map.needsUpdate = true; }
    else m.name = 'kc-facade';
    m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = !LOW; scene.add(m);
    const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.12, d + 0.1), trimMat); t.position.set(x, h + 0.06, z); scene.add(t);
  };
  const coverCap = ([x, z, w, d, h]) => { const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.05, d + 0.04), trimMat); t.position.set(x, h + 0.02, z); scene.add(t); };
  if (!wantStreet && !LOW && kitOn('facades')) facade = masonryFacade(); // ?quality=low or ?kit-off=facades keeps the old window boxes
  for (const [x, z, w, d, h] of ARENA_LAYOUT) {
    if (h >= 4) { if (!wantStreet) tallBlock([x, z, w, d, h]); }
    else {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), coverMat); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = !LOW; scene.add(m);
      if (!wantStreet) coverCap([x, z, w, d, h]);
    }
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, maxY: h });
  }
  // perimeter: the corridor's back walls
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.9 });
  const H = ARENA_HALF;
  for (const [x, z, w, d] of [[0, -H - 2, 2 * H + 8, 4], [0, H + 2, 2 * H + 8, 4], [-H - 2, 0, 4, 2 * H], [H + 2, 0, 4, 2 * H]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 8, d), wallMat); m.position.set(x, 4, z); scene.add(m);
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, maxY: 8 });
  }
  // KC street signs on the building faces
  const sign = (text, sub, x, y, z, rotY, color) => {
    const tex = canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = '#06210f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8ecf2'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#f4f6f8'; g.font = 'bold 54px Arial, sans-serif'; g.textAlign = 'center'; g.fillText(text, w / 2, 70);
      g.fillStyle = color; g.font = 'bold 22px Consolas, monospace'; g.fillText(sub, w / 2, 104);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.4 }));
    m.position.set(x, y, z); m.rotation.y = rotY; scene.add(m);
  };
  sign('TRUTH AVE', 'EXTRACTION FOLD → NORTH', 0, 3.2, -10.9, 0, '#00f0ff');
  sign('INDEPENDENCE AVE', 'IND DIVISION', -23.9, 5.4, 16, Math.PI / 2, '#38bdf8');
  sign('18TH & VINE', 'JAZZ DISTRICT · 18V', 23.9, 5.4, 16, -Math.PI / 2, '#fbbf24');
  sign('PROSPECT AVE', 'PRS DIVISION', -24.9, 6.5, -34, Math.PI / 2, '#f87171');
  sign('THE PASEO', 'PAS DIVISION', 24.9, 6.5, -34, -Math.PI / 2, '#a78bfa');
  // Campaign posters and one screen on the back walls
  place(scene, camera, [[-26, -H + 0.12, 0], [24, -H + 0.12, 0], [-22, H - 0.12, Math.PI], [26, H - 0.12, Math.PI]].map(([x, z, yaw], k) => ({ x, y: 4.6, z, yaw, w: 5.4, k, kind: k === 1 ? 'tv' : 'poster' })).concat([[-H + 0.12, 28, Math.PI / 2], [H - 0.12, -20, -Math.PI / 2]].map(([x, z, yaw], k) => ({ x, y: 4.6, z, yaw, w: 5.4, k: k + 4, kind: k ? 'tv' : 'poster' }))));
  // City of Fountains: a basin you can vault, water that catches the light
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.9, 32), new THREE.MeshStandardMaterial({ color: 0x8b8d92, roughness: 0.6 }));
  basin.position.set(FOUNTAIN.x, 0.45, FOUNTAIN.z); scene.add(basin);
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.9, 32), new THREE.MeshStandardMaterial({ color: 0x0b3a52, roughness: 0.05, metalness: 0.3, envMapIntensity: 1.6 }));
  water.rotation.x = -Math.PI / 2; water.position.set(FOUNTAIN.x, 0.82, FOUNTAIN.z); scene.add(water);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.25, 3.2, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.45, emissive: 0x3aa0d8, emissiveIntensity: 0.6, depthWrite: false }));
  jet.position.set(FOUNTAIN.x, 2.4, FOUNTAIN.z); scene.add(jet);
  sign('CITY OF FOUNTAINS', 'KANSAS CITY, MO', FOUNTAIN.x, 1.9, FOUNTAIN.z - 3.45, Math.PI, '#38bdf8');
  if (kitOn('fountain')) paseoFountain(scene, FOUNTAIN.x, FOUNTAIN.z, 3.2, [basin, water, jet]).then((ok) => { window.__kcFountain = ok; }); // the same vaultable basin collider
  colliders.push({ minX: FOUNTAIN.x - 3.2, maxX: FOUNTAIN.x + 3.2, minZ: FOUNTAIN.z - 3.2, maxZ: FOUNTAIN.z + 3.2, maxY: 0.9 });
  // streetlights: sodium heads (emissive) + a few real lights
  const lamps = [[-14, 40], [14, 40], [-14, 0], [14, 0], [-14, -44], [14, -44], [-48, 4], [48, 4]];
  buildArenaStreetlights(scene, lamps, LOW);
  lamps.forEach(([x, z], i) => {
    if (!LOW || i % 2 === 0) { const l = new THREE.PointLight(0xffb36b, 34, 26, 1.6); l.position.set(x, 7, z); scene.add(l); }
  });
  if (wantStreet) {
    try { street = createStreet({ THREE, scene, layout: ARENA_LAYOUT, half: H, size: S, road: ground.material, lamps, basin: { x: FOUNTAIN.x, z: FOUNTAIN.z, r: 3.4 }, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), fine: !matchMedia('(pointer: coarse)').matches }); }
    catch (e) { console.warn('street light left out', e); facade = masonryFacade(); ARENA_LAYOUT.forEach((b) => (b[4] >= 4 ? tallBlock : coverCap)(b)); }
  }
  scene.add(new THREE.HemisphereLight(0x5a6a9a, 0x0b0b10, 0.55));
  const moon = new THREE.DirectionalLight(0x8fa8ff, 0.5); moon.position.set(-30, 60, 20); scene.add(moon);
  // Truth Ave v2 kit: photoreal surfaces stream in over the painted ones (the arena plays the same if they don't),
  // and Kansas City City Hall stands over the north wall, out past the fold. Scenery only — no colliders.
  if (kitOn('pbr')) {
    pbr(ground.material, 'wet_asphalt', [S / 4, S / 4], { keepMap: true, keepRoughness: true, metalness: 0.12, normal: 0.8 });
    pbr(coverMat, 'industrial_concrete', [2, 1], { tint: 0x9aa0a8, metalness: 0.2 });
    pbr(wallMat, 'dark_brick', [(2 * H + 8) / 2, 4], { tint: 0x8a8e98, metalness: 0.1 });
  }
  if (kitOn('skyline')) skylineLandmark(scene, 'kcmo_city_hall', { x: 14, z: -H - 230, rotY: 0.3, maxDist: 2000, haze: [0.08, 0.3], flood: 0xffc27a })
    .then((sky) => { if (sky) { sky.tick({ position: new THREE.Vector3(0, 1.7, 0) }, scene.fog.color, 0.3); window.__kcSkyline = true; } });
  return colliders;
}
/* The Truth Ave fold: a light column that turns gold when unlocked and green while you hold it. */
function buildBeacon() {
  const g = new THREE.Group(); g.position.set(EXTRACT.x, 0, EXTRACT.z);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.8, side: THREE.DoubleSide, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(EXTRACT.radius - 0.3, EXTRACT.radius, 64), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
  const colMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(EXTRACT.radius, EXTRACT.radius, 40, 48, 1, true), colMat); col.position.y = 20; g.add(col);
  const light = new THREE.PointLight(0xfbbf24, 0, 30, 1.4); light.position.y = 3; g.add(light);
  scene.add(g);
  return { ring, col, light, set(color, on) { ringMat.color.setHex(color); colMat.color.setHex(color); colMat.opacity = on ? (color === 0x22c55e ? 0.07 : 0.2) : 0.06; ringMat.opacity = on ? 0.9 : 0.35; light.color.setHex(color); light.intensity = on ? 40 : 0; } };
}

buildEnvironment();
const colliders = buildArena();
const beacon = buildBeacon();
const core = new AxiomHyperGeodesicCore({});
core.indexWorldColliders(colliders);
const audio = new AxiomAudioSystem();
const deck = new LocalDeck(audio);
const armory = new AxiomArmorySystem(scene, camera);
const tactical = new TacticalSystem(scene, { audio });
const combat = new StreetCombat(scene, { audio, low: LOW });
combat.nextCrate = Infinity; // crates drop from eliminations here

/* ---------- state ---------- */
const state = {
  phase: 'title', online: false, health: 100, kills: 0, wave: 0, earned: 0, intermission: 0, zone: 0, bossUp: false, bossDown: false, extracted: false,
  firing: false, fireEdge: false, paused: false, cooking: false, runTime: 0, stumble: 0, bannerT: 0, toastT: 0, reserve: {}, deaths: 0,
};
let yaw = 0, pitch = 0, jumpEdge = false;
const keys = {};
const running = () => state.phase === 'playing' && !state.paused;

/* ---------- line of sight + blocking ---------- */
const _q = [];
function hasLineOfSight(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-6) return true;
  for (const c of core.spatialIndex.queryRadius((ax + bx) / 2, (az + bz) / 2, L / 2 + 2, _q)) {
    const t = rayAABB(ax, ay, az, dx / L, dy / L, dz / L, c.minX, 0, c.minZ, c.maxX, c.maxY || 20, c.maxZ); if (t !== null && t < L) return false;
  }
  return true;
}
function crewLOS(ax, ay, az, bx, by, bz, dmg = 12) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz);
  for (const c of tactical.colliders) {
    const t = rayAABB(ax, ay, az, dx / L, dy / L, dz / L, c.minX, 0, c.minZ, c.maxX, c.maxY, c.maxZ);
    if (t !== null && t < L) { c.onBlock(dmg); combat.sparksAt(ax + dx / L * t, ay + dy / L * t, az + dz / L * t, 0x3b82f6, 5); return false; }
  }
  return hasLineOfSight(ax, ay, az, bx, by, bz);
}
function blocked(x, z) {
  if (Math.abs(x) > ARENA_HALF - 0.6 || Math.abs(z) > ARENA_HALF - 0.6) return true;
  for (const c of core.spatialIndex.queryRadius(x, z, 1, _q)) if (x > c.minX - 0.4 && x < c.maxX + 0.4 && z > c.minZ - 0.4 && z < c.maxZ + 0.4 && (c.maxY || 20) > 1.2) return true;
  return false;
}

/* ---------- HUD helpers ---------- */
function toast(msg, ms = 2600) { const el = $('event-toast'); el.textContent = msg; el.hidden = false; state.toastT = ms / 1000; }
function banner(msg, sec = 3) { const el = $('kc-banner'); el.textContent = msg; el.hidden = false; state.bannerT = sec; }
function hitMark(head) { const el = $('hitmarker'); el.classList.remove('on', 'head'); void el.offsetWidth; el.classList.add('on'); el.classList.toggle('head', !!head); audio.playTone(head ? 1450 : 880, 0.06, 'sine', 0.12); }
function killfeed(parts, head) {
  const item = document.createElement('div'); item.className = 'kf-item' + (head ? ' head' : '');
  for (const [txt, bold] of parts) { const n = bold ? document.createElement('b') : document.createTextNode(txt); if (bold) n.textContent = txt; item.append(n); }
  $('killfeed').append(item); setTimeout(() => item.remove(), 3500); while ($('killfeed').children.length > 5) $('killfeed').firstChild.remove();
}
function renderLeaderboard(rows) {
  const box = $('kc-lb-rows'); box.textContent = '';
  if (!rows || !rows.length) { const d = document.createElement('div'); d.textContent = state.online ? 'No runners on the ledger yet.' : `SOLO · BEST WAVE ${save.arena.best} · ${save.arena.extractions} EXTRACTIONS`; box.append(d); return; }
  rows.slice(0, 6).forEach((r, i) => {
    const d = document.createElement('div'); if (r.handle === badge()) d.className = 'me';
    const a = document.createElement('span'); a.textContent = `${i + 1}. ${r.handle}`; const b = document.createElement('b'); b.textContent = `${r.extractions}⟁ ${r.afk.toLocaleString()} AFK`;
    d.append(a, b); box.append(d);
  });
}
function updateHud() {
  const A = save.armory, hp = Math.max(0, Math.round(state.health)), ar = Math.round(A.armor || 0);
  $('txt-hp').textContent = `${hp} / 100`; $('bar-hp').style.width = hp + '%'; $('bar-hp').classList.toggle('low', hp < 35);
  $('txt-armor').textContent = `${ar} / 100`; $('bar-armor').style.width = ar + '%';
  $('hud-wave').textContent = state.wave; $('hud-kills').textContent = state.kills; $('hud-afk2').textContent = Math.floor(save.afk).toLocaleString();
  const w = armory.equippedWeapon;
  $('wp-name').textContent = w ? w.name : 'UNARMED';
  $('wp-ammo').textContent = !w ? '—' : w.ballistics.melee ? 'MELEE' : armory.reloadTimer > 0 ? 'RELOADING…' : `${armory.ammoInMag} / ${armory.rounds(w.id)}`;
  $('wp-atts').textContent = w && !w.ballistics.melee ? Object.values(armory.fit || {}).filter((k) => ATTACHMENTS[k] && ATTACHMENTS[k].cost > 0).map((k) => ATTACHMENTS[k].name).join(' · ') : '';
  const belt = $('tac-belt'); belt.textContent = '';
  for (const [key, id] of Object.entries(TAC_KEYS)) {
    if (!tactical.owned.includes(id)) continue;
    const e = tactical.equipment[id], s = document.createElement('span'); s.className = 'tac' + (e.charges ? '' : ' empty');
    s.textContent = `[${key.slice(3)}] ${TACTICAL_CATALOG[id].name.split(' ').slice(-1)[0]} ×${e.charges}`; belt.append(s);
  }
  const unlocked = extractUnlocked(), t = $('kc-extract-title');
  t.className = state.extracted ? 'done' : unlocked ? 'on' : '';
  t.textContent = state.extracted ? 'EXTRACTED — PAYOUT BANKED' : unlocked ? (state.zone > 0 ? `HOLDING THE FOLD… ${Math.max(0, EXTRACT.hold - state.zone).toFixed(1)} s` : 'TRUTH AVE EXTRACTION OPEN — GET TO THE GOLD COLUMN (NORTH)') : `TRUTH AVE EXTRACTION LOCKED (${Math.min(state.kills, EXTRACT.unlockKills)} / ${EXTRACT.unlockKills} ELIMS)`;
  $('kc-extract-bar').style.width = (unlocked ? Math.min(100, state.zone / EXTRACT.hold * 100) : Math.min(100, state.kills / EXTRACT.unlockKills * 100)) + '%';
  const boss = combat.crew.find((c) => c.spec.boss && !c.down);
  $('kc-boss').hidden = !boss; if (boss) $('kc-boss-hp').textContent = Math.max(0, Math.round(boss.hp));
  $('kc-net').textContent = state.online ? `CO-OP ONLINE · ${remotes.size + 1} RUNNER${remotes.size ? 'S' : ''} · ${badge()}` : `SOLO · ${badge()}`;
  const spread = armory.stats ? (armory.stats.hipSpread + (armory.stats.adsSpread - armory.stats.hipSpread) * armory.ads) : 0.02;
  $('crosshair').style.setProperty('--gap', `${Math.round(6 + spread * 420)}px`);
}
const extractUnlocked = () => state.kills >= EXTRACT.unlockKills || (state.online && state.wave >= 2);

/* ---------- weapons ---------- */
function equip(id) {
  const w = weapon(id); if (!w) return;
  if (!owns(id)) { toast(`${w.name} is locked — buy it in the armory (B) for ${w.costAFK} AFK.`); return; }
  if (!(id in state.reserve)) state.reserve[id] = w.ballistics.melee ? 0 : w.ballistics.magCapacity * 3;
  armory.equipWeapon(w, kit(w)); audio.playTone(520, 0.05, 'square', 0.06); updateHud();
}
function cycleWeapon(dir) {
  const list = SLOT_KEYS.filter(owns); if (!list.length) return;
  const i = list.indexOf(armory.equippedWeapon?.id); equip(list[(i + dir + list.length) % list.length]);
}
function cycleAttachment(slot) {
  const w = armory.equippedWeapon; if (!w || !w.compat || !w.compat[slot]) return;
  const opts = w.compat[slot].filter((k) => ATTACHMENTS[k].cost === 0 || save.armory.att.owned.includes(k)); if (opts.length < 2) { toast(`No other ${slot} owned for this gun — buy one in the armory (B).`); return; }
  const cur = kit(w)[slot], next = opts[(opts.indexOf(cur) + 1) % opts.length];
  (save.armory.att.fit[w.id] ||= {})[slot] = next; persist();
  const mag = armory.ammoInMag; armory.equipWeapon(w, kit(w)); armory.ammoInMag = Math.min(mag, armory.magCap); armory.fireCooldown = 0;
  toast(`${slot.toUpperCase()}: ${ATTACHMENTS[next].name}`); updateHud();
}

/* ---------- rewards, damage ---------- */
function pay(n, why) { save.afk += n; state.earned += n; persist(); if (why) toast(`+${n} AFK — ${why}`); }
function onKill(spec, head, how = '', c = null) {
  state.kills++; save.arena.kills++;
  const p = Math.round(bounty(spec) * diff(settings).pay); pay(p);
  killfeed([['ELIMINATED ', false], [spec.name, true], [`${head ? ' · HEADSHOT' : ''}${how ? ' · ' + how : ''} `, false], [`+${p} AFK`, true]], head);
  if (spec.boss) { state.bossDown = true; banner('HOWARD IS DOWN — HOLD THE FOLD', 4); audio.chord(330); }
  // supply: a runner low on rounds always gets an ammo crate; otherwise 45% (a third of those are med kits)
  const w = armory.equippedWeapon, low = w && !w.ballistics.melee && armory.rounds(w.id) < armory.magCap;
  if (c && (low || Math.random() < 0.45)) combat.dropPickup(c.x, c.z, !low && Math.random() < 0.35 ? 'med' : 'ammo');
  if (state.kills === EXTRACT.unlockKills) { banner('TRUTH AVE EXTRACTION UNLOCKED — NORTH, THE GOLD COLUMN', 4); audio.chord(523); }
}
/** One hit on bot i. Online: the server owns its HP (BOT_HIT); offline: local. */
function hitBot(i, dmg, point, head, how = '', stun = 0) {
  const c = combat.crew[i]; if (!c || c.down) return;
  if (c.puppet) {
    netSend({ type: 'BOT_HIT', botId: c.botId, damage: Math.round(dmg), isHeadshot: !!head, stunDuration: stun });
    combat.sparksAt(point.x, point.y, point.z, head ? 0xffd700 : 0xff4500, head ? 10 : 5); hitMark(head); return;
  }
  if (stun) combat.stun(i, stun, how === 'EMP');
  const spec = combat.damage(i, Math.round(dmg), point, head); hitMark(head);
  if (spec) onKill(spec, head, how, c);
}
function hurt(amount, from = null) {
  if (state.phase !== 'playing') return;
  const A = save.armory;
  if (A.armor > 0) { const soak = Math.min(A.armor, amount * 0.7); A.armor -= soak; amount -= soak; }
  state.health -= amount;
  const el = $('hurt'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  if (from) {
    const dx = from.x - core.x, dz = from.z - core.z, rel = Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -dx * Math.sin(yaw) - dz * Math.cos(yaw));
    const arc = $('dmg-arc'); arc.style.transform = `rotate(${rel}rad)`; arc.classList.remove('on'); void arc.offsetWidth; arc.classList.add('on');
  }
  if (state.health <= 0) { state.health = 0; gameOver(false); }
}
function applyBlast(b, emp = false, stun = 0) {
  const fall = (d) => (d >= b.radius ? 0 : 1 - d / b.radius);
  combat.crew.forEach((c, i) => {
    if (c.down) return; const f = fall(Math.hypot(c.x - b.x, c.z - b.z, c.h * 0.5 - b.y)); if (f <= 0) return;
    hitBot(i, b.damage * f, { x: c.x, y: c.h * 0.6, z: c.z }, false, emp ? 'EMP' : 'BLAST', emp ? stun : 0);
  });
  if (!emp) {
    const self = fall(Math.hypot(core.x - b.x, core.z - b.z, core.y - 1 - b.y));
    if (self > 0) hurt(b.damage * self * 0.5, { x: b.x, z: b.z });
    state.stumble = Math.max(state.stumble, 0.25 * Math.max(0.3, 1 - Math.hypot(core.x - b.x, core.z - b.z) / 40));
  }
}
function meleeStrike(k) {
  audio.playTone(260, 0.12, 'sawtooth', 0.08);
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  combat.crew.forEach((c, i) => {
    if (c.down) return; const dx = c.x - core.x, dz = c.z - core.z, d = Math.hypot(dx, dz);
    if (d <= k.reach + (c.spec.boss ? 0.6 : 0) && (dx * fx + dz * fz) / (d || 1) > 0.45) hitBot(i, k.damage, { x: c.x, y: c.h * 0.7, z: c.z }, false, 'BLADE', k.emp || 0);
  });
  core.speedBuff = Math.max(core.speedBuff, 1.15);
}
function useTactical(id) {
  if (!running()) return;
  const spec = TACTICAL_CATALOG[id];
  if (!tactical.owned.includes(id)) { state.cooking = false; toast(`${spec.name} isn't unlocked — buy it in the armory (B).`); return; }
  const before = tactical.equipment[id].charges;
  if (id === 'frag_grenade') { state.cooking = false; const sp = core.getHyperTelemetry().biometrics.speedMps; tactical.releaseFrag(camera, new THREE.Vector3(-Math.sin(yaw) * sp, 0, -Math.cos(yaw) * sp)); }
  else if (id === 'emp_pulse') tactical.throwEmp(camera);
  else if (id === 'stim_injector') { const heal = tactical.useStim(); if (heal) { state.health = Math.min(100, state.health + heal); toast('STIM: +55 health, +35% speed for 6 s.'); } }
  else if (id === 'deploy_shield') tactical.deployBarricade(core.x, core.z, core.y - EYE, yaw);
  else if (id === 'recon_dart') tactical.fireDart(camera);
  if (tactical.equipment[id].charges === before) toast(`${spec.name}: recharging (${Math.ceil(spec.cooldown - tactical.equipment[id].recharge)} s).`);
  updateHud();
}

/* ---------- waves (solo) ---------- */
function resupply() { // wave cleared: two mags for every gun you carry
  for (const id of SLOT_KEYS) { const w = weapon(id); if (w && owns(id) && !w.ballistics.melee) state.reserve[id] = (state.reserve[id] || 0) + w.ballistics.magCapacity * 2; }
  toast('SUPPLY DROP: +2 magazines for every gun.');
}
function startWave(n) {
  state.wave = n; state.intermission = 0; save.arena.best = Math.max(save.arena.best, n); persist();
  const roster = waveRoster(n);
  roster.forEach((type, k) => {
    // farthest open spawn points from the runner first, rotating
    const pts = SPAWNS.slice().sort((a, b) => Math.hypot(b[0] - core.x, b[1] - core.z) - Math.hypot(a[0] - core.x, a[1] - core.z));
    const [x, z] = pts[k % Math.min(5, pts.length)];
    const c = combat.spawnBot(type, x + (Math.random() - 0.5) * 4, z + (Math.random() - 0.5) * 4); combat.setHp(c, Math.round(c.hp * diff(settings).hp), Math.round(c.maxHp * diff(settings).hp));
  });
  banner(`WAVE ${n} — ${roster.length} SYNDICATE HOSTILES`, 3); audio.playTone(196, 0.5, 'sawtooth', 0.12);
}
function spawnBoss() {
  if (state.bossUp) return; state.bossUp = true;
  if (state.online) { netSend({ type: 'EXTRACT_ENTER' }); return; }
  { const c = combat.spawnBot('howard_boss', 0, -40, buildHoward); combat.setHp(c, Math.round(c.hp * diff(settings).howard), Math.round(c.maxHp * diff(settings).howard)); }
  banner('HOWARD, KEEPER OF THE LEDGER, RISES', 4); audio.caption('Howard steps out of the fold. Hold your ground — 15 seconds in the light and you walk out paid.', 5000);
  audio.playTone(55, 1.2, 'sawtooth', 0.25); audio.playTone(82, 1.0, 'square', 0.12, 0.2);
}
function extract() {
  if (state.extracted) return; state.extracted = true;
  if (state.online) { netSend({ type: 'EXTRACTION_COMPLETE' }); return; } // server validates the hold and pays the ledger; EXTRACTED pays here
  finishExtraction(Math.round(EXTRACT.payout * diff(settings).pay));
}
function finishExtraction(payout) {
  save.arena.extractions++; pay(payout); audio.chord(523); audio.chord(659);
  gameOver(true, payout);
}

/* ---------- co-op online (MultiplayerClient) ---------- */
let ws = null, myId = null, netT = 0, fxT = 0;
const remotes = new Map();
function netSend(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
function nameTag(text, color = '#00f0ff') {
  const tex = canvasTex(256, 48, (g, w, h) => { g.fillStyle = 'rgba(6,10,19,.75)'; g.fillRect(0, 0, w, h); g.fillStyle = color; g.font = 'bold 24px Consolas, monospace'; g.textAlign = 'center'; g.fillText(text.slice(0, 18), w / 2, 32); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false })); s.scale.set(1.9, 0.36, 1); s.position.y = 2.25; return s;
}
function upsertRemote(p) {
  if (p.id === myId) return;
  let r = remotes.get(p.id);
  if (!r) {
    const looks = Object.values(RUNNERS), mesh = buildHuman(looks[remotes.size % looks.length]); scene.add(mesh);
    r = { mesh, tag: null, name: '', x: p.pos.x, z: p.pos.z, tx: p.pos.x, tz: p.pos.z, rot: p.rotY, hp: p.hp }; remotes.set(p.id, r);
  }
  if (p.name && p.name !== r.name) { if (r.tag) r.mesh.remove(r.tag); r.name = p.name; r.tag = nameTag(p.name); r.mesh.add(r.tag); }
  r.tx = p.pos.x; r.tz = p.pos.z; r.rot = p.rotY; r.hp = p.hp; r.mesh.visible = p.hp > 0;
}
function dropRemote(id) { const r = remotes.get(id); if (r) { scene.remove(r.mesh); remotes.delete(id); } }
function syncBots(list) {
  const seen = new Set();
  for (const b of list) {
    seen.add(b.id);
    let c = combat.crew.find((k) => k.botId === b.id);
    if (!c) { if (b.hp <= 0) continue; c = combat.spawnBot(b.archetype, b.pos.x, b.pos.z, b.archetype === 'howard_boss' ? buildHoward : null); c.puppet = true; c.botId = b.id; }
    if (c.down) continue;
    c.tx = b.pos.x; c.tz = b.pos.z; c.trot = b.rotY; if (c.hp !== b.hp || c.maxHp !== b.maxHp) combat.setHp(c, b.hp, b.maxHp);
    c.stun = b.stunned ? 0.3 : 0;
  }
  for (const c of combat.crew.slice()) if (c.puppet && !c.down && !seen.has(c.botId)) combat.remove(c);
}
function botKilled(m) {
  const c = combat.crew.find((k) => k.botId === m.botId), spec = BOT_ARCHETYPES[m.archetype] || BOT_ARCHETYPES.enforcer;
  if (c && !c.down) { c.puppet = false; combat.damage(combat.crew.indexOf(c), 1e6); }
  if (m.boss) { state.bossDown = true; banner('HOWARD IS DOWN — HOLD THE FOLD', 4); }
  if (m.killerId === myId) {
    state.kills++; save.arena.kills++; pay(m.reward);
    killfeed([['ELIMINATED ', false], [m.botName, true], [`${m.isHeadshot ? ' · HEADSHOT' : ''} `, false], [`+${m.reward} AFK`, true]], m.isHeadshot);
    if (state.kills === EXTRACT.unlockKills) banner('TRUTH AVE EXTRACTION UNLOCKED — NORTH, THE GOLD COLUMN', 4);
  } else killfeed([[m.killerName + ' ', true], ['eliminated ', false], [spec.name, true]]);
}
function onNet(m) {
  switch (m.type) {
    case 'WELCOME':
      myId = m.id; state.wave = m.wave || 0; core.setPosition(m.spawnPos.x, m.spawnPos.z);
      for (const p of m.players || []) upsertRemote(p); syncBots(m.bots || []); renderLeaderboard(m.leaderboard);
      netSend({ type: 'HELLO', handle: save.arena.handle || 'Runner', crew: save.arena.crew, runnerId: save.arena.rid });
      toast('Connected to the Killa City Arena — co-op online.'); break;
    case 'WORLD_STATE':
      if (m.wave !== state.wave && m.wave) state.wave = m.wave;
      for (const p of m.players) upsertRemote(p);
      for (const id of [...remotes.keys()]) if (!m.players.some((p) => p.id === id)) dropRemote(id);
      syncBots(m.bots); break;
    case 'PLAYER_JOINED': upsertRemote(m.player); killfeed([[m.player.name, true], [' joined the arena', false]]); break;
    case 'PLAYER_LEFT': dropRemote(m.id); break;
    case 'PLAYER_RENAMED': { const r = remotes.get(m.id); if (r) upsertRemote({ id: m.id, name: m.name, pos: { x: r.tx, z: r.tz }, rotY: r.rot, hp: r.hp }); break; }
    case 'WAVE_STARTED': state.wave = m.wave; save.arena.best = Math.max(save.arena.best, m.wave); persist(); banner(`WAVE ${m.wave} — ${m.roster.length} SYNDICATE HOSTILES`, 3); audio.playTone(196, 0.5, 'sawtooth', 0.12); break;
    case 'WAVE_INTERMISSION': banner(`WAVE CLEARED — WAVE ${m.nextWave} IN ${m.seconds} s · [B] ARMORY`, m.seconds); break;
    case 'BOT_KILLED': botKilled(m); break;
    case 'BOSS_SPAWNED': state.bossUp = true; banner('HOWARD, KEEPER OF THE LEDGER, RISES', 4); audio.playTone(55, 1.2, 'sawtooth', 0.25); break;
    case 'BOT_SHOT': {
      combat.tracer(m.start.x, m.start.y, m.start.z, m.end.x, m.end.y, m.end.z, m.color);
      const d = Math.hypot(m.start.x - core.x, m.start.z - core.z), pan = Math.max(-1, Math.min(1, ((m.start.x - core.x) * Math.cos(yaw) - (m.start.z - core.z) * Math.sin(yaw)) / (d || 1)));
      audio.gunshot(d, 'rifle', pan); if (m.targetId === myId && !m.hit) audio.whiz(pan); break;
    }
    case 'DAMAGED': hurt(m.damage * diff(settings).dmg, m.attackerPos); break;
    case 'REMOTE_FIRE': combat.tracer(m.start.x, m.start.y, m.start.z, m.end.x, m.end.y, m.end.z, m.color); audio.gunshot(Math.hypot(m.start.x - core.x, m.start.z - core.z), 'rifle', 0); break;
    case 'PROJECTILE_DETONATE': combat.sparksAt(m.pos.x, m.pos.y, m.pos.z, m.color, 14); audio.explosion(); break;
    case 'EXTRACTED': finishExtraction(m.payout); break;
    case 'RUNNER_EXTRACTED': killfeed([[m.name, true], [' EXTRACTED through the Truth Ave fold', false]]); break;
    case 'PROFILE_SYNC': if (m.leaderboard) renderLeaderboard(m.leaderboard); break;
    case 'LEADERBOARD_UPDATE': renderLeaderboard(m.leaderboard); break;
    case 'RESPAWN_OK': core.setPosition(m.pos.x, m.pos.z); break;
    case 'FULL': toast('The arena is full (16 runners) — playing solo.'); goSolo(); break;
  }
}
function connect() {
  try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/arena/ws'); } catch { goSolo(); return; }
  const sock = ws;
  sock.onmessage = (e) => { if (sock === ws) { try { onNet(JSON.parse(e.data)); } catch { /* bad frame */ } } };
  sock.onerror = () => {};
  sock.onclose = () => { if (sock !== ws) return; ws = null; if (state.online && state.phase !== 'title') { toast('Arena connection lost — continuing solo.'); goSolo(); } };
}
function goSolo() {
  const was = state.online; state.online = false; if (ws) { const s = ws; ws = null; try { s.close(); } catch { /* closed */ } }
  for (const id of [...remotes.keys()]) dropRemote(id);
  for (const c of combat.crew.slice()) if (c.puppet) combat.remove(c);
  if (was && state.phase === 'playing') { state.bossUp = false; if (!combat.alive) state.intermission = 3; }
  renderLeaderboard(null);
}

/* ---------- armory (B) ---------- */
function openShop() {
  if (state.phase !== 'playing') return;
  $('kc-armory').classList.remove('hidden'); if (!state.online) state.paused = true; state.shop = true;
  if (document.pointerLockElement) document.exitPointerLock(); renderShop();
}
function closeShop() { $('kc-armory').classList.add('hidden'); state.shop = false; state.paused = false; lockMouse(); }
function shopBtn(label, cost, onBuy, disabled = false) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'shop-btn';
  const n = document.createElement('span'); n.textContent = label; const c = document.createElement('span'); c.className = 'c'; c.textContent = cost === 0 ? 'FREE' : typeof cost === 'number' ? `${cost} AFK` : cost;
  b.append(n, c); b.disabled = disabled || (typeof cost === 'number' && save.afk < cost);
  b.addEventListener('click', () => { if (typeof cost === 'number' && cost > 0) { if (save.afk < cost) return; save.afk -= cost; } onBuy(); persist(); audio.chord(620); renderShop(); updateHud(); });
  return b;
}
function renderShop() {
  $('kc-shop-afk').textContent = Math.floor(save.afk).toLocaleString();
  const wl = $('kc-shop-weapons'), gl = $('kc-shop-gear'); wl.textContent = ''; gl.textContent = '';
  SLOT_KEYS.forEach((id, i) => {
    const w = weapon(id); if (!w) return;
    if (!owns(id)) { wl.append(shopBtn(`[${i + 1}] BUY ${w.name}`, w.costAFK, () => { save.armory.owned.push(id); equip(id); })); return; }
    const on = armory.equippedWeapon?.id === id;
    wl.append(shopBtn(`[${i + 1}] ${w.name}${LOANERS.includes(id) && !save.armory.owned.includes(id) ? ' (arena loaner)' : ''}`, on ? 'EQUIPPED' : 'EQUIP', () => equip(id), on));
    if (!w.ballistics.melee) wl.append(shopBtn(`   ↳ +3 mags (${w.ballistics.magCapacity * 3} rds)`, AMMO_COST, () => { state.reserve[id] = (state.reserve[id] || 0) + w.ballistics.magCapacity * 3; }));
  });
  gl.append(shopBtn(`Kevlar armor plates +50 (now ${Math.round(save.armory.armor || 0)})`, ARMOR_COST, () => { save.armory.armor = Math.min(100, (save.armory.armor || 0) + 50); }, (save.armory.armor || 0) >= 100));
  for (const id of TACTICAL_ORDER) {
    const t = TACTICAL_CATALOG[id], key = Object.keys(TAC_KEYS).find((k) => TAC_KEYS[k] === id).slice(3);
    if (!tactical.owned.includes(id)) gl.append(shopBtn(`[${key}] BUY ${t.name}`, t.costAFK, () => { save.tactical.push(id); tactical.owned.push(id); tactical.equipment[id].charges = t.maxCharges; }));
    else gl.append(shopBtn(`[${key}] Refill ${t.name} (${tactical.equipment[id].charges}/${t.maxCharges})`, TAC_REFILL, () => { tactical.equipment[id].charges = t.maxCharges; }, tactical.equipment[id].charges >= t.maxCharges));
  }
  const w = armory.equippedWeapon;
  if (w && w.compat) {
    for (const [slot, list] of Object.entries(w.compat)) for (const k of list) {
      const a = ATTACHMENTS[k]; if (a.cost === 0) continue;
      const own = save.armory.att.owned.includes(k), fitted = kit(w)[slot] === k;
      gl.append(shopBtn(`${w.name.split(' ').slice(-1)[0]} · ${a.name}`, fitted ? 'FITTED' : own ? 'FIT' : a.cost, () => {
        if (!own) save.armory.att.owned.push(k);
        (save.armory.att.fit[w.id] ||= {})[slot] = k; const mag = armory.ammoInMag; armory.equipWeapon(w, kit(w)); armory.ammoInMag = Math.min(mag, armory.magCap);
      }, fitted));
    }
  }
}

/* ---------- title / badge editor (RunnerBadgeEditor) ---------- */
function renderBadge() {
  $('badge-afk').textContent = `${Math.floor(save.afk).toLocaleString()} AFK`;
  $('badge-wallet').textContent = `0x${save.arena.rid.slice(0, 6)}…${save.arena.rid.slice(-4)}`;
  $('badge-preview').textContent = badge(); $('badge-preview').style.color = CREWS[save.arena.crew][1];
  const box = $('badge-crews'); box.textContent = '';
  for (const [code, [name, color]] of Object.entries(CREWS)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'kc-pill' + (save.arena.crew === code ? ' on' : ''); b.style.color = color; b.textContent = `[${code}] ${name}`;
    b.addEventListener('click', () => { save.arena.crew = code; persist(); renderBadge(); }); box.append(b);
  }
}
$('badge-handle').value = save.arena.handle;
$('badge-handle').addEventListener('input', (e) => { save.arena.handle = e.target.value.replace(/[^\w .\-~']/g, '').slice(0, 14); persist(); renderBadge(); });
renderBadge(); renderLeaderboard(null);

/* ---------- run flow ---------- */
function showPhase(p) {
  state.phase = p; document.body.dataset.phase = p;
  $('screen-title').classList.toggle('hidden', p !== 'title'); $('screen-over').classList.toggle('hidden', p !== 'over');
  const play = p === 'playing'; $('kc-hud').hidden = !play; $('combat-hud').hidden = !play; $('center-ui').hidden = !play;
  $('touch').hidden = !(play && touch.active);
}
function deploy(online) {
  audio.init(); save.arena.handle ||= 'Runner'; persist();
  combat.reset(); combat.nextCrate = Infinity;
  Object.assign(state, { health: 100, kills: 0, wave: 0, earned: 0, intermission: online ? 0 : 2.5, zone: 0, bossUp: false, bossDown: false, extracted: false, paused: false, cooking: false, runTime: 0, stumble: 0, online, reserve: {} });
  for (const id of SLOT_KEYS) { const w = weapon(id); if (w && !w.ballistics.melee) state.reserve[id] = w.ballistics.magCapacity * (id === 'pulse_carbine' ? 7 : 4); }
  armory.reserve = state.reserve;
  tactical.reset(save.tactical.filter((id) => TACTICAL_CATALOG[id]));
  yaw = 0; pitch = 0; core.setPosition((Math.random() - 0.5) * 12, 30); core.speedBuff = 1;
  equip('pulse_carbine');
  showPhase('playing'); lockMouse(); updateHud();
  if (online) { state.online = true; connect(); } else { goSolo(); banner('SOLO DEPLOY — FIRST WAVE INBOUND', 2.5); }
  if (!deck.playing && state.music !== false) { deck.start(!deck.hasFiles); deck.setVolume(0.45); }
}
function gameOver(win, payout = 0) {
  record.end(win ? 'extracted' : 'down');
  if (state.phase !== 'playing') return;
  state.deaths += win ? 0 : 1; persist();
  if (document.pointerLockElement) document.exitPointerLock();
  $('over-tag').textContent = win ? 'EXTRACTION COMPLETE' : 'OPERATOR DOWN'; $('over-tag').classList.toggle('win', win);
  $('over-title').textContent = win ? 'YOU WALKED OUT PAID' : 'RUN TERMINATED';
  const st = $('over-stats'); st.textContent = '';
  for (const line of [`WAVE REACHED: ${state.wave}`, `ELIMINATIONS: ${state.kills}`, `AFK EARNED THIS RUN: ${state.earned.toLocaleString()}${payout ? ` (incl. ${payout.toLocaleString()} extraction)` : ''}`, `WALLET: ${Math.floor(save.afk).toLocaleString()} AFK`, state.online ? 'Career stats are on the arena ledger.' : 'Play co-op online to put your career on the leaderboard.']) {
    const d = document.createElement('div'); d.textContent = line; st.append(d);
  }
  $('btn-redeploy').textContent = state.online && !win ? 'RESPAWN (CO-OP)' : 'REDEPLOY';
  showPhase('over');
}
$('btn-deploy-online').addEventListener('click', () => deploy(true));
$('btn-deploy-solo').addEventListener('click', () => deploy(false));
$('btn-redeploy').addEventListener('click', () => {
  if (state.online && ws && !state.extracted) { // co-op: back into the same arena
    state.health = 100; netSend({ type: 'RESPAWN' }); showPhase('playing'); lockMouse(); return;
  }
  const online = state.online; goSolo(); deploy(online);
});
function resume() { $('screen-pause').classList.add('hidden'); $('kc-settings').classList.add('hidden'); state.paused = false; lockMouse(); }
$('btn-resume').addEventListener('click', resume);
$('btn-quit').addEventListener('click', () => { $('screen-pause').classList.add('hidden'); state.paused = false; goSolo(); combat.reset(); showPhase('title'); renderBadge(); });
$('btn-music').addEventListener('click', toggleMusic);
$('kc-shop-close').addEventListener('click', closeShop);
$('kc-track').addEventListener('change', async (e) => {
  audio.init(); const n = await deck.loadFiles(e.target.files);
  toast(n ? `Loaded ${n} track${n > 1 ? 's' : ''} — they play in the arena (M toggles).` : 'Those files could not be decoded as audio.');
  if (n && deck.playing) { deck.stop(); deck.start(false); deck.setVolume(0.45); }
});
function toggleMusic() {
  audio.init();
  if (deck.playing) { deck.stop(); state.music = false; } else { deck.start(!deck.hasFiles); deck.setVolume(0.45); state.music = true; }
  $('btn-music').textContent = `MUSIC: ${deck.playing ? 'ON' : 'OFF'}`; toast(deck.playing ? `♪ ${deck.nowPlaying || 'KC beat'}` : 'Music off');
}
function pause() { if (state.phase !== 'playing' || state.shop) return; if (!state.online) state.paused = true; $('screen-pause').classList.remove('hidden'); }

/* ---------- input ---------- */
function lockMouse() { if (touch.active) return; const el = renderer.domElement; try { const p = el.requestPointerLock?.({ unadjustedMovement: true }); if (p && p.catch) p.catch(() => el.requestPointerLock?.()); } catch { el.requestPointerLock?.(); } }
window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (state.phase !== 'playing') return;
  if (e.code === 'KeyB') { e.preventDefault(); if (state.shop) closeShop(); else openShop(); return; }
  if (e.code === 'Escape' && state.shop) { closeShop(); return; }
  if (e.code === 'KeyM') { toggleMusic(); return; }
  if (e.code === 'KeyP' || (e.code === 'Escape' && !document.pointerLockElement)) { if ($('screen-pause').classList.contains('hidden')) pause(); else resume(); return; }
  if (!running()) return;
  if (['Space', 'Tab'].includes(e.code)) e.preventDefault();
  if (!keys[e.code] && e.code === 'Space') jumpEdge = true;
  keys[e.code] = true;
  const n = /^Digit([1-6])$/.exec(e.code); if (n) { equip(SLOT_KEYS[+n[1] - 1]); return; }
  if (e.code === 'KeyR') armory.reload();
  if (e.code === 'KeyE') cycleWeapon(1);
  if (e.code === 'KeyT') cycleAttachment('optic'); if (e.code === 'KeyY') cycleAttachment('muzzle'); if (e.code === 'KeyU') cycleAttachment('underbarrel');
  const tac = TAC_KEYS[e.code];
  if (tac === 'frag_grenade') { if (!e.repeat && !state.cooking) { if (tactical.startCook()) state.cooking = true; else useTactical('frag_grenade'); } }
  else if (tac && !e.repeat) useTactical(tac);
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyG' && state.cooking) useTactical('frag_grenade'); });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; state.firing = false; armory.adsHeld = false; });
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement || !running()) return;
  const sens = 0.0022 * settings.sens * Math.min(1, camera.fov / 75); yaw -= e.movementX * sens; pitch = Math.max(-1.35, Math.min(1.35, pitch - e.movementY * sens * (settings.invertY ? -1 : 1)));
});
renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button === 2 && armory.equippedWeapon && !armory.equippedWeapon.ballistics.melee) armory.adsHeld = true;
  if (e.button === 0 && document.pointerLockElement === renderer.domElement) { state.firing = true; state.fireEdge = true; }
});
window.addEventListener('mouseup', (e) => { if (e.button === 2) armory.adsHeld = false; if (e.button === 0) state.firing = false; });
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.domElement.addEventListener('click', () => { if (running() && !touch.active) lockMouse(); });
window.addEventListener('wheel', (e) => { if (running() && document.pointerLockElement === renderer.domElement) cycleWeapon(e.deltaY > 0 ? 1 : -1); }, { passive: true });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && state.phase === 'playing' && !state.shop && !touch.active) pause(); });

/* touch: left stick moves, right half looks, buttons */
const touch = { active: matchMedia('(pointer: coarse)').matches, fx: 0, fz: 0, sprint: false, stickId: null, lookId: null, lx: 0, ly: 0 };
document.body.classList.toggle('kc-touch', touch.active);
if (touch.active) {
  const stick = $('stick'), knob = $('stick-knob');
  stick.addEventListener('touchstart', (e) => { touch.stickId = e.changedTouches[0].identifier; e.preventDefault(); }, { passive: false });
  window.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === touch.stickId) {
        const r = stick.getBoundingClientRect(), dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2), L = Math.min(45, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
        touch.fx = Math.cos(a) * L / 45; touch.fz = -Math.sin(a) * L / 45; knob.style.transform = `translate(${Math.cos(a) * L}px, ${Math.sin(a) * L}px)`;
      } else if (t.identifier === touch.lookId) {
        const k = 0.005 * settings.sens; yaw -= (t.clientX - touch.lx) * k; pitch = Math.max(-1.35, Math.min(1.35, pitch - (t.clientY - touch.ly) * k * (settings.invertY ? -1 : 1))); touch.lx = t.clientX; touch.ly = t.clientY;
      }
    }
  }, { passive: true });
  renderer.domElement.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; if (t.clientX > innerWidth * 0.4) { touch.lookId = t.identifier; touch.lx = t.clientX; touch.ly = t.clientY; } }, { passive: true });
  window.addEventListener('touchend', (e) => { for (const t of e.changedTouches) { if (t.identifier === touch.stickId) { touch.stickId = null; touch.fx = touch.fz = 0; knob.style.transform = ''; } if (t.identifier === touch.lookId) touch.lookId = null; } });
  document.querySelectorAll('#touch [data-t]').forEach((b) => {
    const t = b.dataset.t;
    b.addEventListener('touchstart', (e) => {
      e.preventDefault(); audio.init();
      if (t === 'fire') { state.firing = true; state.fireEdge = true; } else if (t === 'aim') { armory.adsHeld = !armory.adsHeld; b.classList.toggle('on', armory.adsHeld); } else if (t === 'jump') jumpEdge = true;
      else if (t === 'sprint') { touch.sprint = !touch.sprint; b.classList.toggle('on', touch.sprint); } else if (t === 'crouch') keys.KeyC = true; else if (t === 'reload') armory.reload();
      else if (t === 'frag') { if (tactical.startCook()) state.cooking = true; else useTactical('frag_grenade'); } else if (t === 'next') cycleWeapon(1);
      else if (t === 'more') {
        const open = $('touch').classList.toggle('more-open');
        b.classList.toggle('on', open); b.setAttribute('aria-expanded', String(open));
        b.textContent = open ? 'LESS' : 'MORE'; b.setAttribute('aria-label', open ? 'Primary controls' : 'More controls');
      }
      else if (t === 'emp') useTactical('emp_pulse'); else if (t === 'stim') useTactical('stim_injector'); else if (t === 'shield') useTactical('deploy_shield'); else if (t === 'dart') useTactical('recon_dart');
      else if (t === 'blade') equip('tactical_blade'); else if (t === 'music') toggleMusic(); else if (t === 'shop') openShop(); else if (t === 'pause') pause();
    }, { passive: false });
    b.addEventListener('touchend', () => { if (t === 'fire') state.firing = false; if (t === 'crouch') keys.KeyC = false; if (t === 'frag' && state.cooking) useTactical('frag_grenade'); });
  });
}

/* ---------- controller ---------- */
const pad = { x: 0, y: 0, menuPrev: {}, focus: 0 };
const gamepad = new GamepadInput({
  active: () => running(),
  move: (x, y) => { pad.x = x; pad.y = y; },
  look: (dx, dy) => { const z = Math.min(1, camera.fov / 75); yaw += dx * z; pitch = Math.max(-1.35, Math.min(1.35, pitch + dy * z)); },
  fire: (d) => { state.firing = d && running(); if (d) state.fireEdge = true; },
  aim: (d) => { armory.adsHeld = d && !!armory.equippedWeapon && !armory.equippedWeapon.ballistics.melee; },
  press: (code, down) => { const ev = new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }); ev.bbDirect = true; window.dispatchEvent(ev); },
  notice: (m) => toast(m),
}, PAD_MAP, () => settings);
/** Menus with a controller: d-pad / left stick moves the highlight, A presses it, B backs out. */
function padMenus() {
  const p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((g) => g && g.connected); if (!p) return;
  const open = ['kc-settings', 'kc-armory', 'screen-pause', 'screen-over', 'screen-title'].map($).find((n) => n && !n.classList.contains('hidden'));
  if (!open) return;
  const list = [...open.querySelectorAll('button:not(:disabled), input[type=range]')]; if (!list.length) return;
  const edge = (i, on) => { const was = pad.menuPrev[i]; pad.menuPrev[i] = on; return on && !was; };
  const down = edge('d', p.buttons[13]?.pressed || (p.axes[1] || 0) > 0.6), up = edge('u', p.buttons[12]?.pressed || (p.axes[1] || 0) < -0.6);
  if (down) pad.focus = (pad.focus + 1) % list.length; if (up) pad.focus = (pad.focus - 1 + list.length) % list.length;
  pad.focus = Math.min(pad.focus, list.length - 1);
  if (down || up || document.activeElement === document.body) list[pad.focus].focus();
  if (edge('a', p.buttons[0]?.pressed)) list[pad.focus].click();
  if (edge('b', p.buttons[1]?.pressed)) { if (!$('kc-settings').classList.contains('hidden')) closeSettings(); else if (state.shop) closeShop(); else if (state.paused) resume(); }
}

/* ---------- settings panel ---------- */
function openSettings() {
  renderSettings($('kc-settings-body'), { actions: ACTIONS, settings, padMap: PAD_MAP, padActions: PAD_NAMES, title: 'SETTINGS — KILLA CITY ARENA' });
  $('kc-settings').classList.remove('hidden'); if (document.pointerLockElement) document.exitPointerLock();
}
function closeSettings() { $('kc-settings').classList.add('hidden'); if (state.phase === 'playing' && $('screen-pause').classList.contains('hidden')) resume(); }
$('btn-settings').addEventListener('click', openSettings);
$('btn-settings2').addEventListener('click', openSettings);
$('kc-settings-close').addEventListener('click', closeSettings);

/* ---------- main loop ---------- */
const clock = new THREE.Clock();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const kcSky = createKCSky(THREE, { scene, camera, selfTick: true, mode: 'weather' }); // Killa City stays a night arena; KC's real rain and snow fall in it
window.__kcSky = kcSky;
function frame() {
  requestAnimationFrame(frame);
  const raw = clock.getDelta(), dt = Math.min(raw, 0.05); if (state.phase === 'playing' && !state.paused) core.skip(raw - dt); record.frame(raw, dt);
  if (gamepad.poll(dt) && !running()) padMenus();
  if (state.toastT > 0 && (state.toastT -= dt) <= 0) $('event-toast').hidden = true;
  if (state.bannerT > 0 && (state.bannerT -= dt) <= 0) $('kc-banner').hidden = true;
  if (state.phase !== 'playing' || state.paused) { if (state.phase === 'title') { if (!reducedMotion.matches) yaw += dt * 0.05; camera.position.set(Math.sin(yaw) * 40, 14, Math.cos(yaw) * 40); camera.lookAt(0, 3, -10); } draw(); return; }
  state.runTime += dt;
  core.yaw = yaw; core.pitch = pitch;
  const forward = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + touch.fz + pad.y, right = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touch.fx + pad.x;
  core.speedBuff = Math.max(tactical.speedMult, core.speedBuff > 1 ? core.speedBuff - dt * 0.2 : 1);
  const tel = core.step(dt, { forward, right, sprint: !!(keys.ShiftLeft || keys.ShiftRight) || touch.sprint, jumpPressed: jumpEdge, jumpHeld: !!keys.Space, crouch: !!(keys.KeyC || keys.ControlLeft), slide: false, grappleHeld: false });
  jumpEdge = false;
  // keep the runner inside the corridor
  if (Math.abs(core.x) > ARENA_HALF - 0.5 || Math.abs(core.z) > ARENA_HALF - 0.5) core.setPosition(Math.max(-ARENA_HALF + 0.6, Math.min(ARENA_HALF - 0.6, core.x)), Math.max(-ARENA_HALF + 0.6, Math.min(ARENA_HALF - 0.6, core.z)), core.y - EYE);
  const pose = tel.pose;
  state.stumble = Math.max(0, state.stumble - dt * 1.2);
  camera.position.set(pose.x, pose.y - state.stumble, pose.z);
  camera.rotation.set(pose.pitch - state.stumble * 0.5, pose.yaw, pose.roll, 'YXZ');
  const zf = armory.stats ? armory.stats.zoomFov : 62, tf = pose.fov + (zf - pose.fov) * armory.ads;
  if (Math.abs(camera.fov - tf) > 0.05) { camera.fov += (tf - camera.fov) * Math.min(1, dt * 10); camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
  $('scope').hidden = !(armory.ads > 0.85 && armory.stats && armory.stats.scope);

  // fire
  if (state.firing) {
    const r = armory.fire(state.fireEdge, tel.biometrics.speedMps / core.sprintSpeed);
    if (r && r.melee) meleeStrike(r);
    else if (r && r.dry) {
      if (state.fireEdge) audio.playTone(180, 0.05, 'square', 0.06);
      // dry and nothing left for this gun: swap to the next gun with rounds, else the blade
      const next = SLOT_KEYS.find((id) => owns(id) && id !== armory.equippedWeapon.id && (weapon(id).ballistics.melee ? false : (state.reserve[id] || 0) > 0)) || 'tactical_blade';
      equip(next); toast(`Out of rounds — switched to ${weapon(next).name}. Crates drop from eliminations; mags in the armory (B).`);
    }
    else if (r) {
      pitch = Math.min(1.35, pitch + r.pitch); yaw += r.yaw; state.recoil = (state.recoil || 0) + r.pitch;
      const w = armory.equippedWeapon, kind = w.id === 'void_shotgun' ? 'shotgun' : w.id === 'rail_sniper' ? 'rail' : w.id === 'plasma_launcher' ? 'launcher' : w.id === 'arc_smg' ? 'smg' : 'rifle';
      audio.gunshot(0, kind, 0, armory.stats && armory.stats.silent);
      if (state.online && (fxT -= 1) <= 0) { fxT = 2; const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); netSend({ type: 'FIRE_EFFECT', start: { x: camera.position.x, y: camera.position.y - 0.15, z: camera.position.z }, end: { x: camera.position.x + f.x * 60, y: camera.position.y + f.y * 60, z: camera.position.z + f.z * 60 }, color: w.pbrSpec.emissiveHex }); }
    }
    state.fireEdge = false;
  }
  // recoil recovery: the muzzle settles back toward where you were aiming (most of the kick, not all of it)
  if (state.recoil > 0) { const back = Math.min(state.recoil, (state.firing ? 0.35 : 1.6) * dt * Math.max(0.4, state.recoil * 6)); pitch -= back * 0.85; state.recoil -= back; }
  armory.feetY = core.y - EYE;
  for (const h of armory.update(dt, tel.biometrics.speedMps, null, core.spatialIndex, combat.targets())) {
    if (h.target === 'splash') { applyBlast(h); audio.explosion(); }
    else if (h.target === 'person') hitBot(h.index, h.damage, h.point, h.head);
  }
  for (const e of tactical.update(dt, { spatialIndex: core.spatialIndex, feetY: () => 0 })) {
    if (e.type === 'frag') applyBlast(e);
    else if (e.type === 'emp') applyBlast(e, true, e.stun);
    else if (e.type === 'scan') combat.markNear(e.x, e.z, e.radius, 2);
  }
  if (tactical.cookedOff) { tactical.cookedOff = false; state.cooking = false; useTactical('frag_grenade'); }

  // Syndicate AI (solo) / puppets (online)
  const out = combat.update(dt, { px: core.x, py: core.y, pz: core.z, yaw, speed: tel.biometrics.speedMps, inCar: false, los: crewLOS, active: false, safe: true, blocked, camera });
  if (!state.online) for (const h of out.hits) hurt(h.damage * diff(settings).dmg, h.from);
  for (const k of out.pickups) {
    if (k === 'med') { state.health = Math.min(100, state.health + 35); toast('+35 HEALTH'); }
    else { const w = armory.equippedWeapon; for (const id of SLOT_KEYS) { const s = weapon(id); if (s && !s.ballistics.melee) state.reserve[id] = (state.reserve[id] || 0) + Math.ceil(s.ballistics.magCapacity * (w && w.id === id ? 1 : 0.5)); } toast('AMMO CRATE: magazines restocked'); }
    audio.playTone(900, 0.1, 'triangle', 0.1);
  }
  if (!state.online) {
    if (state.intermission > 0) { state.intermission -= dt; if (state.intermission <= 0) startWave(state.wave + 1); }
    else if (state.wave > 0 && combat.alive === 0) { resupply(); state.intermission = 6; banner(`WAVE ${state.wave} CLEARED — WAVE ${state.wave + 1} IN 6 s · [B] ARMORY`, 5); }
  }

  // extraction fold
  const inFold = Math.hypot(core.x - EXTRACT.x, core.z - EXTRACT.z) <= EXTRACT.radius;
  const unlocked = extractUnlocked();
  if (unlocked && inFold && !state.bossUp) spawnBoss();
  state.zone = unlocked && inFold ? state.zone + dt : Math.max(0, state.zone - dt * 0.6);
  if (state.zone >= EXTRACT.hold && !state.extracted) extract();
  beacon.set(!unlocked ? 0x64748b : inFold ? 0x22c55e : 0xfbbf24, unlocked);
  beacon.col.rotation.y += dt * 0.4;

  // remote runners
  for (const r of remotes.values()) {
    const k = Math.min(1, dt * 10), ox = r.x, oz = r.z; r.x += (r.tx - r.x) * k; r.z += (r.tz - r.z) * k;
    r.mesh.position.set(r.x, 0, r.z); r.mesh.rotation.y = r.rot + Math.PI; animateHuman(r.mesh, dt, Math.hypot(r.x - ox, r.z - oz) / Math.max(dt, 1e-3), 0.3);
  }
  if (state.online && (netT -= dt) <= 0) {
    netT = 0.1;
    netSend({ type: 'TRANSFORM', pos: { x: +core.x.toFixed(2), y: +core.y.toFixed(2), z: +core.z.toFixed(2) }, rotY: +yaw.toFixed(3), pitch: +pitch.toFixed(3), weaponId: armory.equippedWeapon ? armory.equippedWeapon.id : 'none', hp: Math.round(state.health), armor: Math.round(save.armory.armor || 0) });
  }
  street?.update({ crew: combat.crew, remotes: remotes.values(), pickups: combat.pickups });
  updateHud();
  draw();
}

window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); composer?.setSize(window.innerWidth, window.innerHeight); });
(async () => {
  if (!LOW) {
    try {
      const fx = await import('./postfx.js');
      composer = new fx.EffectComposer(renderer); composer.addPass(new fx.RenderPass(scene, camera));
      composer.addPass(new fx.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.42, 0.5, 0.88)); composer.addPass(new fx.OutputPass());
    } catch { composer = null; }
  }
  showPhase('title'); frame();
})();

window.KillaCity = { look(y, p) { yaw = y; pitch = p; }, get yaw() { return yaw; }, state, save, combat, armory, tactical, core, scene, camera, deploy, gameOver, startWave, spawnBoss, extract, equip, applyBlast, hurt, onNet, hasLineOfSight, blocked, get remotes() { return remotes; }, get street() { return street; }, ARENA_LAYOUT, EXTRACT };
