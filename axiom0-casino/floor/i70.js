/**
 * I-70 · ACROSS MISSOURI — a highway run, Kansas City ↔ St. Louis, every exit and mile marker on the way.
 *  - THE CASTLE RUN: start in KC, get sliders at Black Castle (Exit 249B, downtown St. Louis), optionally drive them back.
 *  - THE GATES RUN: start in St. Louis, get burnt ends at Gate City Bar-B-Q (Exit 3A, KC), optionally drive them back.
 *  - OPEN ROAD: just drive. Muscle car or motorcycle.
 * Real I-70 exit numbers, mileposts and towns (i70-exits.js); 1 mile = 55 m so a full crossing is a few minutes.
 * Missouri State Highway Patrol troopers sit in the median with radar: 80+ in a 70 and they come after you.
 * Pull off at any town stop for gas and local food, or to drop into that city's Truth Ave.
 */
import { campaign, dress, sign } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { workZoneLayer } from './mo-work-zones.js';
import { EXITS, STOPS, RIVERS, BILLBOARDS, I70_LENGTH_MI, gpsAtMile } from './i70-exits.js';
import { gamePointAtMile, gameTangentAtMile } from './i70-route.js';
import { boardAt, gantryAt, layoutTowns, markerAt, riverStrips, treeStands, treesAt } from './i70-scenery.js';
import { createTownBuildings } from './i70-buildings.js';
import { createPlayerCar } from './i70-car.js';
import { createPlayerBike } from './i70-bike.js';
import { createFleet } from './i70-fleet.js';
import { createNightLight } from './i70-light.js';
import { GROUND as DOWNTOWN, createSkyline } from './i70-skyline.js';
import { createDowntown } from './i70-downtown.js';
import { SHADOW, createSunShadow, shades } from './i70-sun.js';
import { bareOak, seasonFor } from './i70-season.js';
import { createSnow } from './i70-snow.js';
import { createBanks, createFlakes } from './i70-snowfall.js';
import { createTrees } from './i70-trees.js';
import { createTowers } from './i70-towers.js';
import { archGeometry } from './stl-landmarks.js';
import { renderLive, regionForMile } from './live-feeds.js';
import { AERO, buildAero, aeroModel } from './aero-vehicles.js';
import { GATEWAYS, CITY_ORDER, CITY_GAME, tripDir, pendingDeparture, arriveCity } from './truth-ave-travel.js';
import { createCopilot } from './ez-copilot.js';
import { createJukebox, pickFor, placeForMile } from './bb-music.js';
import { heistJob } from './heist-hook.js';
import { createKCSky, kcClock } from './kc-sky.js';
import { createRecord } from './run-record.js';
import { solo } from './motor-pool.js';
import {passed,getSchoolProgress,writeSchoolProgress,trainingRoute,allowExit,CDL_EXIT,CITY_URL,SCHOOL_URL} from './cdl-training-core.js';
import {EventBus,Telemetry,downloadLog} from './simkit-core.js';
const record = createRecord({ game: 'I-70', state: () => [st], playing: () => st.phase === 'drive' || st.phase === 'stop' }); // counted time, full-state hash, SHA-256 seals
let jukebox = null;
const ez = createCopilot({ name: () => { try { return JSON.parse(localStorage.getItem('bb-truth-ave-v1') || '{}').callsign || null; } catch { return null; } } });

const S = 55, L = I70_LENGTH_MI * S, LIMIT = 31.29 /* 70 mph */;
let RADAR = 35.76 /* 80 mph; 75 if a city's police radioed ahead */;
const MPH = (v) => v * 2.23694;
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const cdlMode = params.get('cdl')==='1', cdlStore={getItem:k=>sessionStorage.getItem(k),setItem:(k,v)=>sessionStorage.setItem(k,v)}; const cdlProgress=getSchoolProgress(cdlStore); const cdlRoute=trainingRoute(cdlProgress.route);const schoolBus=cdlMode?new EventBus():null,schoolTelemetry=schoolBus?new Telemetry(schoolBus):null;
const coarse = matchMedia('(pointer: coarse)').matches;

/* ---------------- road geometry: s = compressed route metres from the Kansas line; d = metres right of the MoDOT centerline */
const center = (s) => gamePointAtMile(s / S, S);
function frame(s) { const q = gameTangentAtMile(s / S, S), t = new THREE.Vector3(q.x, 0, q.z); return { t, r: new THREE.Vector3(-q.z, 0, q.x) }; }
const heading = (s) => { const t = frame(s).t; return Math.atan2(t.z, t.x); }; // angle of the road from +x (east) toward +z (south)
function pos(s, d, y = 0, out = new THREE.Vector3()) { const c = center(s), f = frame(s); return out.set(c.x, y, c.z).addScaledVector(f.r, d); }
const MED = 6.5, EDGE = 17.5, LANE_IN = 9.35, LANE_OUT = 13.05;

/* ---------------- renderer / scene */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; $('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.3, 2600);
const hour = (() => { const t = window.__bbTime ? new Date(window.__bbTime) : new Date(); return kcClock(t).hours; })(); // the clock in Kansas City
const SEASON = seasonFor(kcClock(window.__bbTime ? new Date(window.__bbTime) : new Date()).date, params.get('season')); // trees and grass by the Kansas City date (i70-season.js)
const NIGHT = params.get('night') === '1' || (params.get('night') !== '0' && (hour < 6.5 || hour > 18.5));
const SKY = new THREE.Color(NIGHT ? 0x0b1020 : 0x9cc4e4); scene.background = SKY; scene.fog = new THREE.Fog(SKY, 180, NIGHT ? 900 : 1500);
// Diffuse moon/sky and ground bounce: retain night contrast without crushing dark surfaces.
const fill = new THREE.HemisphereLight(NIGHT ? 0x9aacc8 : 0xdfefff, NIGHT ? 0x414650 : 0x56603a, NIGHT ? 0.85 : 1.1); scene.add(fill);
const sun = new THREE.DirectionalLight(NIGHT ? 0xb5c6e5 : 0xfff2d8, NIGHT ? 0.55 : 2.0); sun.position.set(-300, 500, 200); scene.add(sun); scene.add(sun.target);
const sunShadow = createSunShadow({ THREE, renderer, sun }); // off until the high-graphics look is on, by day (loadKit)

/* ---------------- ground + road */
// The ground is cut into 125 m squares: as two 6 km triangles its depth was so coarse that it could draw over the road.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000, 48, 48), new THREE.MeshStandardMaterial({ color: SEASON.ground[NIGHT ? 1 : 0], roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);
function roadTexture() {
  // 11 m across and 24 m along each repeated original road tile. Keep the
  // same RGBA footprint, UVs, marking widths and material for the low tier.
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#2b2d31'; g.fillRect(0, 0, 256, 512);
  // Preserve the original number and order of Math.random calls: no new
  // dependencies on the random stream used elsewhere in the game.
  for (let i = 0; i < 9000; i++) {
    const v = 34 + Math.random() * 26, x = Math.random() * 256, y = Math.random() * 512;
    g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(x, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2);
  }
  const u = (d) => ((d - MED) / (EDGE - MED)) * 256;
  // Polish and darker rubber residue in the four wheel paths. Broad feathered
  // cross-section, continuous at both ends of the repeat; no baked shadows.
  for (const lane of [LANE_IN, LANE_OUT]) for (const side of [-1, 1]) {
    const x = u(lane + side * 0.76), radius = u(MED + 0.42);
    const band = g.createLinearGradient(x - radius, 0, x + radius, 0);
    band.addColorStop(0, 'rgba(20,21,23,0)'); band.addColorStop(.5, 'rgba(20,21,23,.20)'); band.addColorStop(1, 'rgba(20,21,23,0)');
    g.fillStyle = band; g.fillRect(x - radius, 0, 2 * radius, 512);
  }
  // Longitudinal paving joints out on the shoulders, away from the paint.
  for (const d of [7.05, 16.1]) {
    const x = Math.round(u(d));
    g.fillStyle = 'rgba(15,16,18,.27)'; g.fillRect(x, 0, 1, 512);
    g.fillStyle = 'rgba(82,83,85,.21)'; g.fillRect(x + 1, 0, 1, 512);
  }
  // Keep the original markings' positions and dimensions, with tiny surface
  // defects limited to their interiors. Local PRNG used solely for paint wear.
  let seed = 0x70a5fa11;
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  function marking(d, y, h, color) {
    const x = u(d) - 3;
    g.fillStyle = color; g.fillRect(x, y, 5, h);
    g.fillStyle = 'rgba(53,54,56,.13)';
    for (let i = 0; i < h / 3; i++) g.fillRect(x + .6 + rand() * 3, y + rand() * (h - 1), .7, 1);
  }
  marking(7.5, 0, 512, '#e8c547'); marking(14.9, 0, 512, '#f2f2f2');
  for (let y = 0; y < 512; y += 256) marking(11.2, y, 96, '#f2f2f2');
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const asphalt = new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: NIGHT ? 0.55 : 0.85, side: THREE.DoubleSide });
if (NIGHT) { asphalt.color.setScalar(1.3); asphalt.emissive.setRGB(0.009, 0.0095, 0.0115); } // moonlit enough to tell the road from the grass; the road kit has its own surface
const roads = []; // the original ribbons; the high-graphics road kit hides them once it has loaded
function buildRoad() {
  const step = 2, n = Math.ceil((L + 400) / step), p = new THREE.Vector3();
  for (const side of [1, -1]) {
    const verts = new Float32Array((n + 1) * 2 * 3), uvs = new Float32Array((n + 1) * 2 * 2), idx = [];
    for (let i = 0; i <= n; i++) {
      const s = -200 + i * step;
      pos(s, side * MED, 0.02, p); verts.set([p.x, p.y, p.z], i * 6);
      pos(s, side * EDGE, 0.02, p); verts.set([p.x, p.y, p.z], i * 6 + 3);
      uvs.set([0, s / 24, 1, s / 24], i * 4);
      if (i < n) { const a = i * 2; side > 0 ? idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(verts, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const ribbon = new THREE.Mesh(geo, asphalt); scene.add(ribbon); roads.push(ribbon);
  }
}
buildRoad();

/* ---------------- sprites / signs */
function textCanvas(lines, w, h, bg, fg, border) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = border; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach(([txt, size, y, color]) => { g.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`; g.fillStyle = color || fg; let s = size; while (g.measureText(txt).width > w - 30 && s > 12) { s -= 2; g.font = `700 ${s}px "Segoe UI", system-ui, sans-serif`; } g.fillText(txt, w / 2, y); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const postMat = new THREE.MeshStandardMaterial({ color: 0x9aa1a8, metalness: 0.6, roughness: 0.45 });
function orient(obj, s, dir) { const f = frame(s).t; obj.rotation.y = Math.atan2(f.x * dir, f.z * dir); }

// Exit gantries over the lanes: every town stop, plus exits at least 0.45 mi (25 m here) from the last sign and from any stop's sign
const signExits = []; let lastMile = -9;
for (const e of EXITS) { const stop = STOPS.find((t) => t.exit === e[1]), room = e[0] - lastMile >= 0.45 && !STOPS.some((t) => Math.abs(t.mile - e[0]) < 0.45); if (stop || room) { signExits.push(e); lastMile = e[0]; } }
const gantries = [];
for (const [mile, exit, dest] of signExits) for (const dir of [1, -1]) {
  const s = gantryAt(mile, dir), g = new THREE.Group();
  const stop = STOPS.find((t) => t.exit === exit);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), new THREE.MeshBasicMaterial({ map: textCanvas([[`EXIT ${exit}`, 40, 34, '#ffffff'], [dest, 44, 92], [stop ? '★ STOP: ' + stop.town : (dir > 0 ? 'I-70 EAST' : 'I-70 WEST'), 30, 150, stop ? '#ffe28a' : '#d8f0dc']], 512, 182, '#0b6b3a', '#ffffff', '#ffffff'), fog: true }));
  panel.position.set(0, 7.2, 0); g.add(panel);
  const back = panel.clone(); back.material = new THREE.MeshStandardMaterial({ color: 0x5a6068 }); back.rotation.y = Math.PI; back.position.z = -0.05; g.add(back);
  for (const x of [-5.6, 5.6]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 8.8, 8), postMat); p.position.set(x, 4.4, 0); g.add(p); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.3, 0.3), postMat); beam.position.set(0, 8.9, 0); g.add(beam);
  pos(s, dir * 12, 0, g.position); orient(g, s, -dir); g.visible = false; scene.add(g); gantries.push({ g, s, panel });
}
// Mile markers: a small green post every mile, both directions
const markers = [];
for (let m = 1; m <= Math.floor(I70_LENGTH_MI); m++) for (const dir of [1, -1]) {
  const s = m * S, g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.5), new THREE.MeshBasicMaterial({ map: null, fog: true })); plate.position.y = 1.9; g.add(plate);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), postMat); post.position.y = 0.7; g.add(post);
  pos(s, dir * markerAt(m, dir), 0, g.position); orient(g, s, -dir); g.visible = false; scene.add(g); markers.push({ g, plate, s, m });
}
const markerTex = new Map();
const markerTexture = (m) => { if (!markerTex.has(m)) markerTex.set(m, textCanvas([['MILE', 22, 34], [String(m), 54, 92]], 96, 160, '#0b6b3a', '#ffffff', '#ffffff')); return markerTex.get(m); };

// Rivers + bridges
for (const r of RIVERS) {
  const s = r.mile * S, w = 120;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(w, 2400), new THREE.MeshStandardMaterial({ color: 0x4b5a52, roughness: 0.15, metalness: 0.2 }));
  water.rotation.x = -Math.PI / 2; pos(s, 0, -0.01, water.position); water.rotation.z = -heading(s); scene.add(water);
  for (const side of [1, -1]) for (let k = -5; k <= 5; k++) { const truss = new THREE.Mesh(new THREE.BoxGeometry(11, 4, 0.3), new THREE.MeshStandardMaterial({ color: 0x3f6f8f, metalness: 0.6, roughness: 0.4 })); pos(s + k * 11, side * (EDGE + 0.4), 2, truss.position); orient(truss, s, 1); truss.rotation.y += Math.PI / 2; scene.add(truss); }
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: textCanvas([[r.name, 40, 48, '#ffffff']], 512, 96, 'rgba(15,40,70,0.85)', '#fff'), fog: true })); sign.scale.set(18, 3.4, 1); pos(s - 70, 22, 6, sign.position); scene.add(sign);
}
// Billboards every ~3 miles, alternating sides
const boards = [], standing = []; // standing: footprints the towns keep out of
for (let m = 4, i = 0; m < I70_LENGTH_MI - 2; m += 2.9, i++) {
  const { s, side, off, footprint } = boardAt(m, i % 2 ? 1 : -1, 34, 14), g = new THREE.Group(); standing.push(footprint);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.6), new THREE.MeshStandardMaterial({ map: textCanvas([[BILLBOARDS[i % BILLBOARDS.length], 46, 72]], 512, 168, ['#f5b942', '#111827', '#b91c1c', '#0f766e'][i % 4], i % 4 === 0 ? '#111' : '#fff', null), emissive: 0xffffff, emissiveIntensity: NIGHT ? 0.25 : 0, emissiveMap: null }));
  face.material.emissiveMap = face.material.map; face.position.y = 7; g.add(face);
  for (const x of [-4, 4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7, 0.3), new THREE.MeshStandardMaterial({ color: 0x5b4636 })); p.position.set(x, 3.5, -0.2); g.add(p); }
  pos(s, side * off, 0, g.position); orient(g, s, side > 0 ? -1 : 1); g.rotation.y += side * 0.5; g.visible = false; scene.add(g); boards.push({ g, s, face });
}
// Campaign boards, one about every 15 miles, halfway between the painted ones
for (let k = 0, m = 5.45; m < I70_LENGTH_MI - 2; m += 14.5, k++) {
  const { s, side, off, footprint } = boardAt(m, k % 2 ? 1 : -1, 36, 13), g = sign({ kind: k % 3 === 1 ? 'screen' : 'board', w: 13, up: 4.5, k, both: true, reach: 300 }); standing.push(footprint);
  pos(s, side * off, 0, g.position); orient(g, s, side > 0 ? -1 : 1); g.rotation.y += side * 0.5; g.visible = false; scene.add(g); boards.push({ g, s });
}
campaign.camera = camera;
// Photoreal roadside boards (spec 10 follow-on, Howard 2026-12-20: "put it in the game, make it look real").
// Real photographs on big boards at real miles, riding the same boards[] visibility system as the
// painted billboards. Fail-safe by construction: dynamic import + try/catch, placeholder face until
// the photo texture lands, ?photo=off disables. Decoration only - no drive state is touched.
try {
  if (new URLSearchParams(location.search).get('photo') !== 'off') {
    const PHOTO_BOARDS = [
      { mile: 6, side: 1, mod: './photo-i70-keyart.js' },      // I-70 across Missouri, sunset
      { mile: 61, side: -1, mod: './photo-i70-rig.js' },       // Truth Logistics rig
      { mile: 98, side: 1, mod: './photo-horsechase.js' },     // horseback chase, river country
      { mile: 126, side: -1, mod: './photo-i70-chase.js' },    // Columbia night chase
      { mile: 193, side: 1, mod: './photo-i70-weigh.js' },     // Warrenton weigh station
    ];
    for (const pb of PHOTO_BOARDS) {
      const { s, off, footprint } = boardAt(pb.mile, pb.side, 36, 17), g = new THREE.Group(); standing.push(footprint);
      const mt = new THREE.MeshStandardMaterial({ color: 0x191512, roughness: 0.55, emissive: 0xffffff, emissiveIntensity: NIGHT ? 0.18 : 0 });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(17, 9.56), mt); face.position.y = 8.4; g.add(face);
      for (const x of [-6, 6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8.4, 0.35), new THREE.MeshStandardMaterial({ color: 0x4a3826 })); p.position.set(x, 4.2, -0.25); g.add(p); }
      pos(s, pb.side * off, 0, g.position); orient(g, s, pb.side > 0 ? -1 : 1); g.rotation.y += pb.side * 0.5; g.visible = false; scene.add(g); boards.push({ g, s });
      import(pb.mod).then((m) => {
        if (typeof m.default !== 'string') return;
        new THREE.TextureLoader().load(m.default, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mt.map = t; mt.emissiveMap = t; mt.color.set(0xffffff); mt.needsUpdate = true; });
      }).catch(() => { /* a missing photo must never break the drive */ });
    }
  }
} catch { /* decoration only */ }
// Towns: water tower with the town name + six buildings (i70-buildings.js) at each stop, clear of every stretch of road, the water, the boards and the kit's guide sign
standing.push({ ...pos((4.42 - 1) * S, 26.1), yaw: 0, w: 8, d: 8 });
for (const r of RIVERS) standing.push(...riverStrips(r.mile * S, 60)); standing.push(...riverStrips(L + 150, 130));
const sites = layoutTowns(STOPS, standing);
const towns = STOPS.map((t, i) => {
  const { s, side, off } = sites[i], g = new THREE.Group();
  pos(s, side * off, 0, g.position); orient(g, s, side); scene.add(g);
  return { ...t, s, g };
});
const townBuildings = createTownBuildings({ THREE, NIGHT, sites, stops: STOPS, groups: towns.map((t) => t.g), small: coarse || params.has('touch'), anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
const towers = createTowers({ THREE, NIGHT, stops: STOPS, groups: towns.map((t) => t.g), small: coarse || params.has('touch'), anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) }); // i70-towers.js
// Trees: oaks and cedars (i70-trees.js) in a forest that follows you
const TREES = 700, trees = createTrees({ THREE, NIGHT, oak: SEASON.name === 'winter' ? bareOak(renderer.getContext().getContextAttributes().antialias) : SEASON.oak, scene, small: coarse || params.has('touch'), max: TREES });
const grove = new Map(); // trees of each 40 m stretch, worked out once
let treeTile = -1;
function updateTrees(s) {
  const tile = Math.floor(s / 40); if (tile === treeTile) return; treeTile = tile;
  const list = tile < 35 ? [...downtown.trees] : [];
  for (let k = tile - 35; k <= tile + 35; k++) {
    if (!grove.has(k)) grove.set(k, treesAt(k).filter((t) => treeStands(t, sites, standing) && treeStands(t, [], [DOWNTOWN])));
    for (const t of grove.get(k)) if (list.length < TREES) list.push(t);
  }
  const { x, z } = pos(s, 0); trees.plant(list, (t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 170 ** 2);
}
// Kansas City skyline at the start, the Gateway Arch at the end
const skyline = createSkyline({ THREE, NIGHT, scene, small: coarse || params.has('touch'), anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) }); // i70-skyline.js
const downtown = createDowntown({ THREE, NIGHT, scene, lawn: SEASON.lawn, small: coarse || params.has('touch'), anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) }); // the streets it stands on (i70-downtown.js)
{
  const kc = new THREE.Sprite(new THREE.SpriteMaterial({ map: textCanvas([['KANSAS CITY', 64, 64, '#f5b942']], 512, 128, 'rgba(10,12,20,0.7)', '#f5b942'), fog: false })); kc.scale.set(40, 10, 1); pos(150, -160, 175, kc.position); scene.add(kc);
  const { geometry } = archGeometry(120), arch = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0xdfe5ec, metalness: 0.8, roughness: 0.25, emissive: NIGHT ? 0x2a2a30 : 0, fog: false }));
  pos(L + 420, 160, 0, arch.position); arch.rotation.y = Math.PI / 2 - heading(L); scene.add(arch);
  const stl = new THREE.Sprite(new THREE.SpriteMaterial({ map: textCanvas([['ST. LOUIS', 64, 64, '#9fe8ff']], 512, 128, 'rgba(10,12,20,0.7)', '#9fe8ff'), fog: false })); stl.scale.set(40, 10, 1); pos(L + 380, 60, 215, stl.position); scene.add(stl);
  const miss = new THREE.Mesh(new THREE.PlaneGeometry(260, 3000), new THREE.MeshStandardMaterial({ color: 0x46564e, roughness: 0.15, metalness: 0.2 })); miss.rotation.x = -Math.PI / 2; pos(L + 150, 0, -0.01, miss.position); scene.add(miss);
}

/* ---------------- vehicles */
function wheel(r = 0.38, w = 0.28) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 })); m.rotation.z = Math.PI / 2; return m; }
function lights(g, z0, z1, wid, y) {
  const head = new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xfff2c0, emissiveIntensity: NIGHT ? 2 : 0.4 });
  const tail = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff2020, emissiveIntensity: NIGHT ? 1.6 : 0.5 });
  for (const x of [-wid, wid]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.16, 0.05), head); h.position.set(x, y, z1); g.add(h); const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.05), tail); t.position.set(x, y, z0); g.add(t); }
}
// One combined player headlamp beam to bound fragment-light work. The beam and
// its target share the vehicle's local +Z heading, including westbound travel.
// No shadow map, extra texture, glare overlay, or change to driving state.
function addPlayerHeadlamp(vehicle, bike) {
  const front = bike ? 1.05 : 2.31, height = bike ? 0.9 : 0.75;
  const beam = new THREE.SpotLight(0xffebc8, bike ? 950 : 1550, 64, 0.30, 0.65, 2);
  beam.position.set(0, height, front);
  beam.target.position.set(0, 0.04, front + 25);
  vehicle.add(beam, beam.target);
}
// The player's own block car. Its looks are replaced (i70-car.js), but it is still made: see start().
function makeCar(color) {
  const g = new THREE.Group(), paint = new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 4.6), paint); body.position.y = 0.65; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.6, 2.3), new THREE.MeshStandardMaterial({ color: 0x1a1f26, metalness: 0.3, roughness: 0.1 }));
  cab.position.set(0, 1.28, -0.2); g.add(cab);
  for (const [x, z] of [[-0.95, 1.45], [0.95, 1.45], [-0.95, -1.45], [0.95, -1.45]]) { const w = wheel(); w.position.set(x, 0.38, z); g.add(w); }
  lights(g, -2.31, 2.31, 0.62, 0.75);
  return g;
}
// Traffic and troopers: the game moves an empty group; i70-fleet.js draws the vehicle there. bar = the light bar step() flashes.
let trooperTag = null;
function makeTrooper() {
  const g = new THREE.Group(); g.userData.bar = { red: { emissiveIntensity: 0 }, blue: { emissiveIntensity: 0 } };
  trooperTag ??= new THREE.SpriteMaterial({ map: textCanvas([['STATE TROOPER', 40, 48, '#ffd27a']], 384, 96, 'rgba(10,20,40,0.85)', '#fff'), fog: true });
  const tag = new THREE.Sprite(trooperTag); tag.scale.set(3.6, 0.9, 1); tag.position.y = 2.4; g.add(tag); return g;
}
function makeBike(color) {
  const g = new THREE.Group(), paint = new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.3 });
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 1.1), paint); tank.position.set(0, 0.92, 0.15); g.add(tank);
  const frameM = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 1.6), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.7 })); frameM.position.set(0, 0.62, -0.05); g.add(frameM);
  for (const z of [0.85, -0.85]) { const w = wheel(0.34, 0.16); w.position.set(0, 0.34, z); g.add(w); }
  const rider = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.7, 0.36), new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.7 })); rider.position.set(0, 1.38, -0.15); rider.rotation.x = 0.45; g.add(rider);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf5b942, metalness: 0.4, roughness: 0.3 })); helmet.position.set(0, 1.86, 0.1); g.add(helmet);
  lights(g, -1.1, 1.05, 0.05, 0.9);
  return g;
}
const playerCar = createPlayerCar({ THREE, NIGHT }); // the muscle car's looks (i70-car.js), made once here
const playerBike = createPlayerBike({ THREE, NIGHT }); // and the motorcycle's (i70-bike.js)

/* ---------------- state */
const stopAt = (exit) => STOPS.find((t) => t.exit === exit);
// Runs. goal = where you go first, back = where you bring it/them home. lines = what your passenger says on the way.
const MODES = {
  castle: { label: 'THE CASTLE RUN', dir: 1, startMile: 2.0, goal: '249B', back: '3A', carry: 'a sack of sliders', arrive: 'BLACK CASTLE — ORDER UP', goalBtn: 'Order a sack of sliders at Black Castle', backBtn: 'Deliver the sliders', timer: ['WARM', 480],
    lines: { back: ['The whole car smells like onions. Perfect.', 'Hold the bag level, man. Level!', 'Columbia — halfway. They\'re still warm. Probably.'] } },
  gates: { label: 'THE GATES RUN', dir: -1, startMile: 249.9, goal: '3A', back: '249B', carry: 'a pound of burnt ends', arrive: 'GATE CITY BAR-B-Q — "HI, MAY I HELP YOU?"', goalBtn: 'Order burnt ends at Gate City Bar-B-Q', backBtn: 'Deliver the burnt ends', timer: ['WARM', 480],
    lines: { back: ['Extra sauce in the bag. Don\'t brake hard.', 'Smells like Kansas City in here.', 'St. Louis folks are going to argue about this barbecue the whole night.'] } },
  pickup_kc: { label: 'THE PICKUP · KC', dir: 1, startMile: 4.6, goal: '247', back: '4B', carry: 'the kids', kids: true, arrive: 'THE HANDOFF', goalBtn: 'Pick up the kids on Grand Blvd', backBtn: 'Get everybody home', timer: ['BEDTIME', 600],
    intro: 'Your girl needs a ride to St. Louis to pick up her kids from their dad. Exit 247, Grand Blvd — be there on time, then get everybody home to KC safe.',
    lines: { out: ['"Thank you for doing this. He said four o\'clock, not a minute after."', '"Don\'t speed. If we get a ticket I will never hear the end of it."', '"Columbia already? Okay. We\'re making time."', '"Let me do the talking at the handoff. Keep it peaceful."'],
      back: ['Kids: "Are we there yet?"', 'Kids: "Can we stop for food?" — there\'s a ★ STOP coming up.', 'The kids fell asleep. Keep it smooth.', '"You did good today. For real."'] } },
  pickup_stl: { label: 'THE PICKUP · STL', dir: -1, startMile: 247.5, goal: '4B', back: '247', carry: 'the kids', kids: true, arrive: 'THE HANDOFF', goalBtn: 'Pick up the kids off 18th St', backBtn: 'Get everybody home', timer: ['BEDTIME', 600],
    intro: 'Your girl needs a ride to Kansas City to pick up her kids from their dad. Exit 4B, 18th St — be on time, then get everybody home to St. Louis safe.',
    lines: { out: ['"Thank you for this. He said four o\'clock sharp."', '"Watch your speed — troopers sit in that median every time."', '"Boonville. We\'re good on time."', '"I\'ll do the talking. Keep it peaceful."'],
      back: ['Kids: "Are we there yet?"', 'Kids: "I\'m hungry." — next ★ STOP has food.', 'Both kids asleep. Smooth driving.', '"Thank you. I mean it."'] } },
  como: { label: 'THE AIRPORT RUN · COLUMBIA', dir: 1, startMile: 126.8, goal: '235C', back: '126', carry: 'your cousin and her bags', arrive: 'LAMBERT ARRIVALS', goalBtn: 'Pick up your cousin at Arrivals', backBtn: 'Drop her off in Columbia', timer: ['BEFORE DINNER', 420],
    intro: 'Your cousin flies into Lambert. Run I-70 from Columbia to Exit 235C, grab her at Arrivals, and get her back to Columbia before the family dinner.',
    lines: { out: ['Text from your cousin: "Landed early!! Where are you??"', 'Text: "Standing at door 6 with three bags."'], back: ['"I forgot how flat it is out here."', '"Aunt Bev made the greens? Drive faster. Not that fast."'] } },
  jc: { label: 'THE BIRTHDAY RUN · JEFFERSON CITY', dir: -1, startMile: 128.6, goal: '4B', back: '128A', carry: 'your aunt', arrive: '18TH & VINE — BIRTHDAY DINNER', goalBtn: 'Get your aunt to her birthday dinner', backBtn: 'Get your aunt home to Jeff City', timer: ['PAST HER BEDTIME', 540],
    intro: 'Your aunt\'s birthday dinner is at 18th & Vine. Pick her up off US 63, run I-70 west to Exit 4B, then get her home to Jefferson City.',
    lines: { out: ['"Baby, you drive like your daddy did. Ease up."', '"Is that a trooper? That\'s a trooper."', '"I haven\'t been to 18th & Vine since the jazz festival."'], back: ['"That was the best birthday in years."', '"Take your time. I\'m in no rush."'] } },
  open: { label: 'OPEN ROAD', dir: 1, startMile: 2.0, goal: null },
  cdl: {label:'CDL PRACTICE · EXIT 4B',dir:-1,startMile:cdlRoute.mile,goal:CDL_EXIT,intro:'CDL exercise: steer, brake and plan your exit. Follow the simulator training limit.'},
};

const VEH = { semi: {accel:3.8,top:33,brake:7,grip:.13,crashKeep:.15,dmg:30}, car: { accel: 9.5, top: 66, brake: 20, grip: 0.24, crashKeep: 0.45, dmg: 18 }, bike: { accel: 12.5, top: 72, brake: 17, grip: 0.3, crashKeep: 0.18, dmg: 34 } };
const st = { phase: 'menu', mode: 'castle', veh: 'car', dir: 1, s: 0, r: LANE_OUT, lv: 0, v: 0, fuel: 100, dmg: 0, time: 0, tickets: 0, crashes: 0, stops: 0,
  leg: 'out', carrying: null, warm: 0, chase: null, pulled: 0, msgT: 0, best: {} };
try { st.best = JSON.parse(localStorage.getItem('bb-i70-best') || '{}'); } catch { /* storage blocked */ }
let player = null;
const keys = new Set();
addEventListener('keydown', (e) => { if (e.repeat || document.hidden) return; keys.add(e.code); if (e.code === 'KeyE' || e.code === 'Enter') tryExit(); if (e.code === 'KeyP' || e.code === 'Escape') togglePause(); });
addEventListener('keyup', (e) => keys.delete(e.code));
const touch = { gas: false, brake: false, left: false, right: false };
// A tab switch, interrupted touch gesture or lost window focus can swallow keyup/pointerup.
// Release only transient input; leave vehicle state and the active gamepad path alone.
function releaseDriveInput() { keys.clear(); for (const k of Object.keys(touch)) touch[k] = false; }
addEventListener('blur', releaseDriveInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseDriveInput(); });
for (const [id, k] of [['t-gas', 'gas'], ['t-brake', 'brake'], ['t-left', 'left'], ['t-right', 'right']]) {
  const el = $(id); if (!el) continue;
  const on = (e) => { e.preventDefault(); touch[k] = true; }, off = (e) => { e.preventDefault(); touch[k] = false; };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off);
}
$('t-exit')?.addEventListener('click', () => tryExit());
let pad = null; addEventListener('gamepadconnected', () => { pad = true; });
function input() {
  let gas = keys.has('KeyW') || keys.has('ArrowUp') || touch.gas, brake = keys.has('KeyS') || keys.has('ArrowDown') || keys.has('Space') || touch.brake;
  let steer = (keys.has('KeyD') || keys.has('ArrowRight') || touch.right ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') || touch.left ? 1 : 0);
  if (pad) { const gp = navigator.getGamepads?.()[0]; if (gp) { const ax = gp.axes[0] || 0; if (Math.abs(ax) > 0.15) steer = ax; if ((gp.buttons[7]?.value || 0) > 0.1) gas = gp.buttons[7].value; if ((gp.buttons[6]?.value || 0) > 0.1) brake = true; if (gp.buttons[0]?.pressed && !pad.a) tryExit(); pad = { a: gp.buttons[0]?.pressed }; } }
  return { gas: +gas, brake, steer };
}

/* ---------------- traffic + troopers */
const traffic = [], COLORS = [0x9b1c1c, 0x1f3a8a, 0xd9dbe0, 0x2f3b2f, 0x6b6f76, 0x111418, 0xb45309, 0x0f766e];
for (let i = 0; i < 34; i++) { const semi = i % 4 === 0, mesh = new THREE.Group(); if (i % 8 === 0) dress(mesh, { w: 9.8, half: 1.28, y: 2.72, z: -1.775, k: i / 8 }); /* fits i70-fleet.js's box trailer */ scene.add(mesh); traffic.push({ mesh, semi, len: semi ? 15 : 4.6, dir: i % 2 ? 1 : -1, r: 0, s: 0, v: 0, on: false }); }
function spawn(c, ps, far) {
  c.dir = Math.random() < 0.55 ? st.dir : -st.dir; c.r = Math.random() < 0.6 ? LANE_OUT : LANE_IN; if (c.semi) c.r = LANE_OUT;
  c.v = c.semi ? 24 + Math.random() * 4 : 27 + Math.random() * 7;
  const ahead = Math.random() < 0.7 ? 1 : -1; c.s = ps + st.dir * ahead * (far ? 500 + Math.random() * 500 : 60 + Math.random() * 900);
  c.on = c.s > -100 && c.s < L + 100;
  for (const o of traffic) if (o !== c && o.on && o.dir === c.dir && Math.abs(o.r - c.r) < 1 && Math.abs(o.s - c.s) < 30) c.on = false;
  c.mesh.visible = c.on;
}
const TROOPER_MILES = [9.5, 23, 41.5, 56, 72.5, 90.5, 108, 121.5, 137.5, 152, 168.5, 186, 201.5, 215.5, 233.5, 243.5];
const troopers = TROOPER_MILES.map((m, i) => { const mesh = makeTrooper(); scene.add(mesh); return { mesh, home: m * S, s: m * S, r: 3.6, dir: i % 2 ? 1 : -1, v: 0, state: 'parked' }; });
const nightLight = NIGHT ? createNightLight({ THREE, scene, max: traffic.length + troopers.length, small: coarse || params.has('touch') }) : null; nightLight?.towns(sites, towns.map((t) => t.g));
const fleet = createFleet({ THREE, NIGHT, scene, traffic, troopers, colors: COLORS, sun: sunShadow, glow: nightLight && { light: nightLight, time: () => st.time, own(light) { if (player && !kit) light.ahead(player.matrixWorld, st.veh === 'bike' ? 1.05 : 2.31); if (player && !st.model && st.veh!=='semi') { const bike = st.veh === 'bike'; light.own(player.matrixWorld, bike ? -1 : -2.35, (bike ? playerBike : playerCar).braking, bike); } } } }); // what they look like (i70-fleet.js)
scene.onBeforeRender = (_r, _s, cam) => fleet.update(cam); // whatever camera draws, just before it draws

/* ---------------- audio: engine, radar detector, siren */
let ac = null, eng = null, engGain = null, sirenOsc = null, sirenGain = null;
function audioInit() {
  if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  eng = ac.createOscillator(); eng.type = 'sawtooth'; engGain = ac.createGain(); engGain.gain.value = 0.0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
  eng.connect(lp); lp.connect(engGain); engGain.connect(ac.destination); eng.start();
  sirenOsc = ac.createOscillator(); sirenOsc.type = 'square'; sirenGain = ac.createGain(); sirenGain.gain.value = 0; sirenOsc.connect(sirenGain); sirenGain.connect(ac.destination); sirenOsc.start();
}
function beep(f = 1800, t = 0.06, v = 0.05) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + t); }

/* ---------------- HUD helpers */
const fmtT = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function toast(msg, ms = 3200) { const el = $('i70-toast'); el.textContent = msg; el.hidden = false; st.msgT = ms / 1000; }
const mileOf = (s) => s / S;
function nextExit() {
  const m = mileOf(st.s); let best = null;
  for (const e of EXITS) { const ahead = (e[0] - m) * st.dir; if (ahead > 0.02 && (!best || ahead < best.ahead)) best = { e, ahead }; }
  return best;
}
function nextStop() { const m = mileOf(st.s); let best = null; for (const t of STOPS) { const ahead = (t.mile - m) * st.dir; if (ahead > -0.05 && (!best || ahead < best.ahead)) best = { t, ahead }; } return best; }

/* ---------------- start / stops / end */
/* ---------------- THE HIGHWAY: city-to-city trips (the Truth Ave transportation layer) */
const TRIP_FOOD = { kc: 'GATE CITY BAR-B-Q', como: 'HOLE TRUTH DONUTS', jc: 'CENTRAL CREAMERY', stl: 'BLACK CASTLE' };
function tripMode(from, to) {
  const g0 = GATEWAYS[from], g1 = GATEWAYS[to], dir = tripDir(from, to);
  return { label: `${g0.name.toUpperCase()} → ${g1.name.toUpperCase()}`, dir, startMile: g0.mile + 0.12 * dir, goal: g1.exit, travel: { from, to },
    goalBtn: `Roll into ${g1.name}`, arrive: g1.name.toUpperCase(),
    intro: `I-70 ${dir > 0 ? 'EAST' : 'WEST'} out of ${g0.name}. ${g1.name} is Exit ${g1.exit}${g1.spur ? `, then ${g1.spur}` : ''} — ★ STOP signs mark it. ${Math.round(Math.abs(g1.mile - g0.mile))} miles; stops for ${TRIP_FOOD[to] ? 'gas and food' : 'gas'} on the way.` };
}
let playerColor = 0xf5b942, rideIn = null;
function rideOut() { return { veh: st.veh, ...(st.model ? { model: st.model } : {}), color: playerColor, hp: Math.max(25, Math.round(100 - st.dmg)), heat: st.fled ? 1 : 0 }; }
function startTrip(from, to, ride = {}) {
  MODES.trip = tripMode(from, to); rideIn = ride;
  playerColor = Number.isFinite(ride.color) ? ride.color : 0xf5b942;
  RADAR = ride.heat > 0 ? 33.53 /* 75 mph */ : 35.76;
  start('trip', aeroModel(ride.model) ? ride.model : ride.veh === 'bike' ? 'bike' : 'car');
  if (Number.isFinite(ride.hp)) st.dmg = Math.max(0, Math.min(70, 100 - ride.hp));
  if (ride.heat > 0) setTimeout(() => toast(`Police radioed the Highway Patrol from ${GATEWAYS[from].name} — radar trips at 75 today.`, 4500), 6800);
}
function start(mode, veh) {
  if(cdlMode&&(!passed(cdlProgress.answers)||mode!=='cdl'||veh!=='semi'))return;
  audioInit(); if(mode!=='cdl'){ if (!jukebox) jukebox = createJukebox(); jukebox.warmUp(); } st.musicPlace = null; st.mode = mode; st.model = aeroModel(veh) ? veh : null; veh = st.veh = st.model ? AERO[veh].family : veh; const M = MODES[mode];
  if (mode !== 'trip') { RADAR = 35.76; playerColor = 0xf5b942; rideIn = null; }
  st.fled = false; st.fledAny = false;
  Object.assign(st, { phase: 'drive', dir: M.dir, s: M.startMile * S, r: LANE_OUT, lv: 0, v: 0, fuel: 100, dmg: 0, time: 0, tickets: 0, crashes: 0, stops: 0, leg: 'out', carrying: null, warm: 0, chase: null, pulled: 0 });
  if(mode==='cdl'){schoolBus?.emit('highway-start',{route:cdlRoute.id});st.cdlOffroad=0;st.cdlSpeed=0;st.crashCd=0;cdlProgress.highway=false;cdlProgress.city=false;writeSchoolProgress(cdlStore,cdlProgress);$('cdl-highway-start').hidden=true;$('cdl-highway-status').hidden=false;$('cdl-highway-return').hidden=false;}
  if (player) scene.remove(player);
  player = st.model ? buildAero(st.model, rideIn ? playerColor : undefined) : veh === 'semi' ? solo('semi',0x1b4778,{detail:true}) : veh === 'bike' ? makeBike(playerColor) : makeCar(playerColor);
  // The block car is still made first: every three.js object takes numbers from Math.random, so skipping it would deal different traffic.
  if (!st.model && veh === 'car') playerCar.dress(player, playerColor);
  if (!st.model && veh === 'bike') playerBike.dress(player, playerColor); // the block bike likewise
  if (NIGHT) addPlayerHeadlamp(player, veh === 'bike');
  scene.add(player);
  traffic.forEach((c) => spawn(c, st.s, false)); troopers.forEach((t) => Object.assign(t, { s: t.home, v: 0, state: 'parked' }));
  $('i70-menu').hidden = true; $('i70-hud').hidden = false; $('i70-stop').hidden = true; $('i70-end').hidden = true;
  st.said = 0;
  toast(M.goal ? (M.intro || `${M.label}: ${M.dir > 0 ? 'Kansas City → St. Louis' : 'St. Louis → Kansas City'}. ${M.goalBtn}, Exit ${M.goal}.`) : 'OPEN ROAD: I-70 is yours. 70 mph limit — troopers in the median.', 6500);
  st.legStart = st.s;
}
function tryExit() {
  if (st.phase !== 'drive') return;
  const n = nextStop(); if (!n || n.ahead > 0.45 || n.ahead < -0.05) return toast('No town stop here — watch for the ★ STOP signs.');
  if (st.r < 11) return toast('Get in the right lane to take the exit.');
  if(st.mode==='cdl'&&n.t.exit!==CDL_EXIT)return toast('Training destination is Exit 4B, 18th Street.');
  if(st.mode==='cdl'&&(st.v>2.24||st.r>EDGE-1.3))return toast('Slow in the designated simulated exit zone and stay within the right lane before taking the training exit.');
  openStop(n.t);
}
function openStop(t) {
  if(st.mode==='cdl'){
    const met=allowExit({exit:t.exit,speed:st.v,rightLane:st.r>=11&&st.r<=EDGE-1.3,collisions:st.crashes,offroadSeconds:st.cdlOffroad,speedSeconds:st.cdlSpeed});
    st.v=0;st.stops++;st.phase='end';
    if(met){cdlProgress.highway=true;if(writeSchoolProgress(cdlStore,cdlProgress)){showEnd('Highway practice completed','Transfer to the existing Kansas City street scene at the 18th Street training gateway. This is a scene handoff, not a driven ramp.',false);const b=document.createElement('a');b.id='cdl-city-transfer';b.className='i70-btn primary';b.href=CITY_URL;b.textContent='Continue into Kansas City in the training truck';$('i70-again').before(b);return;}}
    showEnd('Review highway exercise','Training release withheld: collision, lane departure, speeding, wrong exit or progress storage failed. Retry after reviewing the route.',false);return;
  }
  st.phase = 'stop'; st.v = 0; st.stops++;
  if (st.chase) { st.time += 10; st.fled = true; st.fledAny = true; toast(`You ducked off at ${t.town}. The trooper rolls on by.`); endChase(); } else st.fled = false;
  const M = MODES[st.mode], goal = M.goal && stopAt(st.leg === 'out' ? M.goal : M.back);
  $('i70-stop-title').textContent = `EXIT ${t.exit} · ${t.town}`;
  const box = $('i70-stop-actions'); box.textContent = '';
  const btn = (label, fn, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'i70-btn ' + cls; b.textContent = label; b.addEventListener('click', fn); box.append(b); return b; };
  btn(`⛽ Fill up (${Math.round(100 - st.fuel)}% of a tank, +6 s)`, () => { st.fuel = 100; st.time += 6; beep(900, 0.1); toast('Tank full.'); });
  if (t.food) btn(`🍽 ${t.food} — ${t.bite} (fix the ride, +8 s)`, () => { st.dmg = Math.max(0, st.dmg - 45); st.time += 8; beep(660, 0.12); toast(`${t.bite[0].toUpperCase() + t.bite.slice(1)} from ${t.food}. Back to it.`); });
  if (M.travel && t.exit === M.goal) btn(`★ ${M.goalBtn} ▸`, () => arriveCity(M.travel.to, rideOut()), 'gold');
  else if (goal && t.exit === goal.exit) {
    if (st.leg === 'out') btn(`★ ${M.goalBtn}`, () => arrive(goal), 'gold');
    else btn(`★ ${M.backBtn}`, () => finish(true), 'gold');
  }
  if (t.city && !(M.travel && M.travel.to === t.city && t.exit === M.goal)) btn(`Exit into ${CITY_GAME[t.city]}: ${GATEWAYS[t.city].name} ▸`, () => arriveCity(t.city, rideOut()));
  btn('Back on I-70 ▸', () => { st.phase = 'drive'; $('i70-stop').hidden = true; st.r = LANE_OUT; }, 'primary');
  $('i70-stop').hidden = false;
}
function arrive(goal) {
  const M = MODES[st.mode]; st.carrying = M.carry; beep(880, 0.15); beep(1320, 0.2);
  const tOut = st.time, key = st.mode + '-' + (st.model || st.veh);
  st.best[key] = Math.min(st.best[key] || 1e9, tOut); try { localStorage.setItem('bb-i70-best', JSON.stringify(st.best)); } catch { /* */ }
  $('i70-stop').hidden = true;
  showEnd(M.arrive, `${M.label} — first leg: ${fmtT(tOut)} · ${st.tickets} ticket${st.tickets === 1 ? '' : 's'} · ${st.crashes} crash${st.crashes === 1 ? '' : 'es'} · ${st.stops} stop${st.stops === 1 ? '' : 's'}. You've got ${M.carry}. ${M.kids ? 'The handoff went fine — car seats buckled in.' : ''}`, true);
}
function driveBack() {
  const M = MODES[st.mode]; st.leg = 'back'; st.dir = -M.dir; st.warm = M.timer ? M.timer[1] : 0; st.phase = 'drive'; st.r = LANE_OUT; st.v = 0; st.said = 0; st.legStart = st.s; st.coldNoted = false;
  $('i70-end').hidden = true; toast(`Now get ${M.carry} home: Exit ${M.back}${M.kids ? '. Kids aboard — tickets and crashes cost double.' : '.'}`, 5000);
}
function finish(delivered) {
  record.end(delivered ? 'delivered' : 'finished');
  st.phase = 'end'; jukebox?.stop(); st.musicPlace = null; const M = MODES[st.mode];
  const warm = delivered && st.warm > 0, hj = delivered ? heistJob('driver') : '';
  showEnd(delivered ? (warm ? `HOME — ${M.timer[0]} ✓` : 'HOME (LATE)') : 'RUN OVER', `${M.label} round trip: ${fmtT(st.time)} · ${st.tickets} ticket(s) · ${st.crashes} crash(es) · ${st.stops} stop(s).${warm ? ` ${fmtT(st.warm)} to spare.` : ''}${hj ? ' ' + hj : ''}`, false);
}
function showEnd(title, text, canReturn) {
  if(cdlMode){schoolBus?.emit('highway-result',{message:title,impacts:st.crashes,overspeedSeconds:st.cdlSpeed,laneDepartureSeconds:st.cdlOffroad});$('cdl-highway-log').hidden=false;}record.end(title); st.phase = 'end'; jukebox?.stop(); st.musicPlace = null; $('i70-end-title').textContent = title; $('i70-end-text').textContent = text;
  $('i70-back').hidden = !canReturn; $('i70-end').hidden = false;
}
$('i70-back')?.addEventListener('click', driveBack);
// Live public feeds for wherever you are on I-70 (links out; nothing is re-streamed)
const workZones = workZoneLayer(THREE, scene, {
  shoulder: (mile, dir) => pos(mile * S, dir * (EDGE + 1), 0)
});
let livePaused = false;
$('i70-live-btn')?.addEventListener('click', () => {
  const m = mileOf(st.s), reg = regionForMile(m);
  renderLive($('i70-live-list'), reg, `MILE ${m.toFixed(0)} · ${reg === 'kc' ? 'KANSAS CITY' : reg === 'stl' ? 'ST. LOUIS' : 'MID-MISSOURI'}`);
  $('i70-live-list').prepend(workZones.control);
  if (st.phase === 'drive') { st.phase = 'paused'; livePaused = true; }
  $('i70-live').hidden = false;
});
$('i70-live-close')?.addEventListener('click', () => { $('i70-live').hidden = true; if (livePaused) { st.phase = 'drive'; livePaused = false; } });
$('i70-again')?.addEventListener('click', () => { $('i70-end').hidden = true; $('i70-menu').hidden = cdlMode; $('i70-hud').hidden = true; st.phase = 'menu'; if(cdlMode){$('cdl-city-transfer')?.remove();$('cdl-highway-start').hidden=false;} });
let pickedMode = 'castle', pickedVeh = 'car';
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { pickedMode = b.dataset.mode; document.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x === b)); }));
document.querySelectorAll('[data-veh]').forEach((b) => b.addEventListener('click', () => { pickedVeh = b.dataset.veh; document.querySelectorAll('[data-veh]').forEach((x) => x.classList.toggle('on', x === b)); }));
$('i70-go')?.addEventListener('click', () => start(pickedMode, pickedVeh));
// ROAD TRIP: city to city, ending inside that city's Truth Ave
const tripFrom = $('trip-from'), tripTo = $('trip-to');
for (const sel of [tripFrom, tripTo]) if (sel) for (const id of CITY_ORDER) { const o = document.createElement('option'); o.value = id; o.textContent = GATEWAYS[id].name; sel.append(o); }
if (tripTo) tripTo.value = 'stl';
$('trip-go')?.addEventListener('click', () => { if (tripFrom.value === tripTo.value) return toast('Pick two different cities.'); startTrip(tripFrom.value, tripTo.value, { veh: pickedVeh }); });
// sent here from a Truth Ave city's pause menu: skip the menu, you're already rolling
const departure = pendingDeparture();
if (!cdlMode&&departure) startTrip(departure.from, departure.to, departure); 
if(cdlMode){$('cdl-highway-log').onclick=()=>downloadLog(schoolTelemetry.json({module:'i70-cdl',route:cdlRoute.id,checkpoint:cdlProgress.highway===true}),'json','blueback-i70-practice');$('i70-menu').hidden=true;$('cdl-highway-start').hidden=false;$('cdl-highway-intro').textContent=passed(cdlProgress.answers)?cdlRoute.name+' westbound to Exit 4B · 18th Street.':'Complete the 38 pre-trip decisions at Blueback Truck Driving School first.';$('cdl-highway-go').disabled=!passed(cdlProgress.answers);$('cdl-highway-go').onclick=()=>start('cdl','semi');}
addEventListener('pointerdown', () => { try { ac && ac.state === 'suspended' && ac.resume(); } catch { /* */ } }, { once: false });
addEventListener('keydown', () => { try { ac && ac.state === 'suspended' && ac.resume(); } catch { /* */ } });
function togglePause() { if (st.phase === 'drive') { st.phase = 'paused'; toast('Paused — P to resume.', 99999); } else if (st.phase === 'paused') { st.phase = 'drive'; $('i70-toast').hidden = true; } }
function endChase() { if (!st.chase) return; const t = st.chase; t.state = 'return'; st.chase = null; }

/* ---------------- simulation */
const tmp = new THREE.Vector3(), camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let radarBeep = 0;
function step(dt) {
  const V = st.model ? AERO[st.model].road : VEH[st.veh], inp = input();
  if (st.pulled > 0) { st.pulled -= dt; st.v = Math.max(0, st.v - 25 * dt); if (st.pulled <= 0) { $('i70-pulled').hidden = true; } }
  else {
    const top = st.fuel > 0 ? V.top : 6;
    if (inp.gas) st.v += V.accel * inp.gas * (1 - st.v / top) * dt;
    if (inp.brake) st.v -= V.brake * dt;
    st.v -= (0.012 * st.v + 0.0009 * st.v * st.v) * dt;
    const off = st.r < MED || st.r > EDGE; if (off) st.v -= st.v * 0.9 * dt;
    st.v = THREE.MathUtils.clamp(st.v, 0, top);
  }
  const target = inp.steer * Math.min(st.v, 45) * V.grip;
  st.lv += (target - st.lv) * Math.min(1, dt * 5);
  st.r = THREE.MathUtils.clamp(st.r + st.lv * dt, 3.4, 21);
  if (st.r <= 3.4 || st.r >= 21) { st.v *= 1 - 1.5 * dt; st.lv *= -0.3; }
  const ds = st.v * dt; st.s += st.dir * ds; st.time += dt;
  if(st.mode==='cdl'){if(MPH(st.v)>65.1)st.cdlSpeed+=dt;if(st.r<MED+1.3||st.r>EDGE-1.3)st.cdlOffroad+=dt;if(st.s/S<stopAt(CDL_EXIT).mile-.15){st.v=0;showEnd('Missed the training exit','Review the exit approach. Restart the practice instead of reversing on the highway.',false);return;}}
  st.fuel = Math.max(0, st.fuel - ds * (0.0075 + st.v * 0.00006));
  if (st.fuel <= 0 && st.msgT <= 0) toast('Out of gas — coast to the next ★ STOP exit (E).');
  if (st.leg === 'back') { st.warm -= dt; }
  // ends of the road
  if (st.s < 0.2 * S) { st.s = 0.2 * S; st.v = 0; toast('Kansas line. Turn it around — I-70 is behind you.'); }
  if (st.s > L - 0.2 * S) { st.s = L - 0.2 * S; st.v = 0; toast('The Mississippi. Illinois can wait — take Exit 249B.'); }
  const pd = st.dir * st.r;
  // traffic
  for (const c of traffic) {
    if (!c.on || Math.abs(c.s - st.s) > 1150) { spawn(c, st.s, true); continue; }
    let v = c.v;
    if (c.dir === st.dir && Math.abs(c.r - st.r) < 2.2) { const gap = (st.s - c.s) * c.dir; if (gap > 0 && gap < 18) v = Math.min(v, st.v); }
    c.s += c.dir * v * dt;
    pos(c.s, c.dir * c.r, 0, c.mesh.position); orient(c.mesh, c.s, c.dir);
    if (st.pulled <= 0 && c.dir === st.dir && Math.abs(c.r - st.r) < (st.veh === 'semi' ? 2.3 : st.veh === 'bike' ? 1.5 : 1.95) && Math.abs(c.s - st.s) < c.len / 2 + (st.veh==='semi'?(player?.userData.L||21)/2:2.3)) crash(c);
  }
  // troopers
  for (const t of troopers) {
    if (t.state === 'parked') {
      t.s = t.home; pos(t.s, t.dir * t.r, 0, t.mesh.position); orient(t.mesh, t.s, -t.dir);
      const near = Math.abs(t.s - st.s);
      const passed = (st.s - t.s) * st.dir; // the radar locks on once you've gone by
      if (st.pulled <= 0 && t.dir === st.dir && passed > 0 && passed < 140 && st.v > RADAR && !st.chase && st.phase === 'drive') {
        t.state = 'chase'; t.v = 0; t.r = LANE_IN; t.close = 0; st.chase = t; st.chaseLost = 0;
        toast(`RADAR: ${Math.round(MPH(st.v))} in a 70. Missouri State Highway Patrol is on you — lose them or pull off at a town.`, 4200);
      }
    } else if (t.state === 'chase') {
      const gap = (st.s - t.s) * st.dir;
      const want = gap < 40 ? THREE.MathUtils.clamp(st.v + (gap - 5) * 0.9, 0, 70) : Math.min(Math.max(st.v + 6, 36), 70); t.v += THREE.MathUtils.clamp(want - t.v, -20 * dt, 11 * dt); // troopers have to wind up
      t.s += st.dir * t.v * dt; t.r += (st.r - t.r) * Math.min(1, dt * 1.8);
      pos(t.s, st.dir * t.r, 0, t.mesh.position); orient(t.mesh, t.s, st.dir);
      if (Math.abs(gap) < 9 && Math.abs(t.r - st.r) < 2.6) t.close += dt; else t.close = Math.max(0, t.close - dt);
      if (gap > 650) st.chaseLost += dt; else st.chaseLost = 0;
      if (t.close > 1.6) { pulledOver(); }
      else if (st.chaseLost > 4) { toast('Lost the trooper. Keep it under 80 near the median crossovers.'); endChase(); }
    } else if (t.state === 'return') { t.s += (t.home - t.s) * Math.min(1, dt * 0.25); pos(t.s, t.dir * 3.6, 0, t.mesh.position); if (Math.abs(t.s - t.home) < 2) { t.state = 'parked'; t.r = 3.6; } }
    const bar = t.mesh.userData.bar, flash = t.state === 'chase' ? (Math.sin(performance.now() / 70) > 0 ? 1 : 0) : 0;
    bar.red.emissiveIntensity = flash * 3; bar.blue.emissiveIntensity = (1 - flash) * (t.state === 'chase' ? 3 : 0);
  }
  if (sirenGain) { sirenGain.gain.value = st.chase ? 0.03 : 0; sirenOsc.frequency.value = 650 + 250 * Math.sin(performance.now() / 180); }
  if (engGain) { engGain.gain.value = st.phase === 'drive' ? 0.025 + st.v / 2600 : 0; eng.frequency.value = (st.veh === 'bike' ? 70 : 42) + st.v * (st.veh === 'bike' ? 4 : 2.6); }
  // radar detector: a parked trooper within ~450 m ahead
  const ahead = troopers.some((t) => t.state === 'parked' && t.dir === st.dir && (t.s - st.s) * st.dir > 0 && (t.s - st.s) * st.dir < 450);
  $('i70-radar').classList.toggle('on', ahead);
  if (ahead && (radarBeep -= dt) <= 0) { beep(2400, 0.05, 0.04); radarBeep = 0.6; }
  // goal / delivery timer
  if (st.leg === 'back' && st.warm <= 0 && !st.coldNoted) { st.coldNoted = true; toast(MODES[st.mode].kids ? 'Past bedtime. Get them home anyway — safely.' : `Too late for "${MODES[st.mode].timer[0].toLowerCase()}". Finish the run anyway.`); }
  // passenger lines, spread over the leg
  { const M = MODES[st.mode], lines = M.lines && M.lines[st.leg]; const g = M.goal && stopAt(st.leg === 'out' ? M.goal : M.back);
    if (lines && g && st.said < lines.length) { const total = Math.abs(g.mile * S - st.legStart) || 1, frac = Math.abs(st.s - st.legStart) / total; if (frac > (st.said + 0.5) / (lines.length + 0.5)) { toast(lines[st.said++], 5200); } } }
  // place the player
  pos(st.s, pd, 0, player.position);
  const f = frame(st.s).t; const yaw = Math.atan2(f.x * st.dir, f.z * st.dir) - Math.atan2(st.lv, Math.max(st.v, 4)) * 1;
  if (st.model) { player.rotation.set(0, yaw, 0); player.userData.aero.update(dt, { v: st.v, steer: -st.lv * 0.03, brake: st.v < (st.lastV ?? 0) - 6 * dt ? 1 : 0, boost: st.v > 47, ridden: true, turn: -st.lv * 1.1 / Math.max(st.v, 8) }); st.lastV = st.v; }
  else player.rotation.set(0, yaw, st.veh === 'bike' ? -st.lv * 0.09 : 0);
  if (!st.model && st.veh === 'car') playerCar.update(dt, st.v, -st.lv * 0.06);
  if (!st.model && st.veh === 'bike') playerBike.update(dt, st.v);
  if(st.veh==='semi')player.userData.brake?.(!!inp.brake);
  if (st.msgT > 0 && (st.msgT -= dt) <= 0) $('i70-toast').hidden = true;
}
function crash(c) {
  const V = st.model ? AERO[st.model].road : VEH[st.veh]; if (st.crashCd > 0) return; st.crashCd = 1.2;
  st.v *= V.crashKeep; st.lv = (st.r > c.r ? 1 : -1) * 6; st.dmg += V.dmg; st.crashes++; beep(120, 0.3, 0.12);
  c.v *= 0.6; c.r += st.r > c.r ? -1.5 : 1.5;
  if (st.dmg >= 100) { st.time += 30; st.dmg = 40; st.v = 0; toast(st.veh === 'bike' ? 'You laid it down. Tow truck and road rash: +30 s.' : 'Totaled. Tow truck to the shoulder: +30 s.', 4200); }
  else if (MODES[st.mode].kids && st.leg === 'back') { st.time += 10; toast('Crunch! Everybody okay back there? The kids are crying. +10 s.'); }
  else toast(st.veh === 'bike' ? 'Clipped a car! Bikes don\'t forgive.' : 'Crunch! Watch the traffic.');
}
function pulledOver() {
  const t = st.chase, mph = Math.round(MPH(Math.max(st.v, RADAR + 2)));
  const kids = MODES[st.mode].kids && st.leg === 'back';
  st.tickets++; st.time += kids ? 50 : 25; st.pulled = 3.5; endChase();
  $('i70-pulled-text').textContent = `Pulled over by the Missouri State Highway Patrol. Speeding: ${mph} in a 70${kids ? ' — with kids in the car' : ''}. Ticket: +${kids ? 50 : 25} s.`; $('i70-pulled').hidden = false;
  beep(500, 0.4, 0.06); void t;
}
function hud() {
  const m = mileOf(st.s), n = nextExit(), stop = nextStop();
  workZones.update({ mile:m, dir:st.dir });
  $('i70-dir').textContent = st.dir > 0 ? 'I-70 EAST' : 'I-70 WEST';
  $('i70-mile').textContent = `MILE ${m.toFixed(1)}`;
  { const g = gpsAtMile(m); const el = $('i70-gps'); if (el) el.textContent = `GPS · MoDOT ${g.lat.toFixed(5)}°N ${Math.abs(g.lon).toFixed(5)}°W`; }
  $('i70-next').textContent = n ? `NEXT EXIT ${n.e[1]} · ${n.e[2]} · ${n.ahead.toFixed(1)} MI` : 'END OF I-70 IN MISSOURI';
  $('i70-stopnext').textContent = stop ? `★ ${stop.t.town} · EXIT ${stop.t.exit} · ${Math.max(0, stop.ahead).toFixed(1)} MI${stop.ahead < 0.45 ? ' — PRESS E / TAP EXIT' : ''}` : '';
  $('i70-speed').textContent = Math.round(MPH(st.v)); $('i70-speed').classList.toggle('fast', st.v > RADAR);
  $('i70-fuel').style.setProperty('--v', st.fuel + '%'); $('i70-dmg').style.setProperty('--v', Math.min(100, st.dmg) + '%');
  $('i70-time').textContent = st.mode==='cdl'?'PRACTICE':fmtT(st.time);
  if(st.mode==='cdl')$('cdl-highway-status').textContent='65 MPH training target · impacts '+st.crashes+' · overspeed '+st.cdlSpeed.toFixed(1)+'s · lane departure '+st.cdlOffroad.toFixed(1)+'s';
  const M = MODES[st.mode];
  $('i70-goal').textContent = M.goal ? (st.leg === 'out' ? `${M.label} · EXIT ${M.goal}` : `${M.carry.toUpperCase()} → EXIT ${M.back} · ${st.warm > 0 ? M.timer[0] + ' ' + fmtT(st.warm) : 'LATE'}`) : 'OPEN ROAD';
  $('i70-heat').textContent = st.chase ? '🚨 STATE TROOPER BEHIND YOU' : (st.tickets ? `TICKETS: ${st.tickets}` : '');
}
function updateWorld() {
  const near = (s, r) => Math.abs(s - st.s) < r;
  for (const g of gantries) g.g.visible = near(g.s, 1400);
  for (const k of markers) { const v = near(k.s, 900); if (v && !k.plate.material.map) { k.plate.material.map = markerTexture(k.m); k.plate.material.needsUpdate = true; } k.g.visible = v; }
  for (const b of boards) b.g.visible = near(b.s, 1500);
  updateTrees(st.s); townBuildings.update(center(st.s));
  const c = center(st.s); ground.position.set(c.x, -0.05, c.z);
  sun.position.set(c.x - 300, 500, c.z + 200); sun.target.position.set(c.x, 0, c.z);
  if (sunShadow.on) sunShadow.update(pos(st.s + (player ? st.dir : 1) * SHADOW.ahead, 0));
  playerCar.shadow.visible = playerBike.shadow.visible = !(player && sunShadow.covers(player.position)); // one shadow each, never two
}
function cameraFollow(dt) {
  const f = frame(st.s).t.clone().multiplyScalar(st.dir), bike = st.veh === 'bike';
  const back = st.veh==='semi'?21:bike ? 6.2 : 8.5, up = st.veh==='semi'?8:bike ? 2.3 : 3.3, fov = 68 + Math.min(14, Math.max(0, st.v - 30) * 0.35);
  tmp.copy(player.position).addScaledVector(f, -back).setY(up);
  camPos.lerp(tmp, Math.min(1, dt * 6)); camera.position.copy(camPos);
  camLook.copy(player.position).addScaledVector(f, 14).setY(1.2); camera.lookAt(camLook);
  if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; record.frame(raw, dt);
  if (st.crashCd > 0) st.crashCd -= dt;
  if (player && (st.phase === 'drive' || st.pulled > 0)) {
    step(dt); hud();
    // Ezmerelda on the highway: troopers ahead, the chase, the next town, your speed
    const m = mileOf(st.s); let tr = null;
    for (const t of troopers) { if (t.state !== 'parked') continue; const ahead = (t.home - st.s) * st.dir / S; if (ahead > 0 && (tr === null || ahead < tr)) tr = ahead; }
    const ns = nextStop(); ez.show(true);
    // music by where you are on I-70: KC side, mid-Missouri, St. Louis side
    const place = placeForMile(m);
    if (jukebox && !jukebox.off && place !== st.musicPlace) { st.musicPlace = place; const a = jukebox.play(pickFor(place)); if (a) ez.dj(a.name); }
    ez.highway({ dt, mile: m, dir: st.dir, mph: MPH(st.v), trooperAheadMi: tr, chased: !!st.chase, nextStop: ns ? { town: ns.t.town.split(' (')[0], mi: Math.max(0, ns.ahead) } : null });
  } else if (st.phase === 'menu') ez.show(false);
  else if (player && st.phase !== 'menu') hud();
  if (player) { updateWorld(); cameraFollow(dt); }
  else { const t = now / 1000, s = 2 * S + t * 18; camera.position.copy(pos(s, -24, 7)); camera.lookAt(pos(s + 60, 10, 2)); st.s = s; updateWorld(); }
  snow.update(dt, kcSky.state.kind, st.phase !== 'menu', { camera, high: renderer.domElement.height, car: NIGHT ? player : null, s: st.s, dir: player ? st.dir : 1 }); if (kit) kitFrame(raw);
  renderer.render(scene, camera);
}
const kcSky = createKCSky(THREE, { scene, camera, selfTick: true, mode: 'weather', ground: false, flakes: false }); // real Kansas City time and weather (kc-sky.js)
window.__kcSky = kcSky;
// Snow on the ground while it snows in Kansas City (i70-snow.js). Looks only.
const snow = createSnow({ THREE, NIGHT, view: { renderer, scene, camera }, flakes: createFlakes({ THREE, NIGHT, scene, small: coarse || params.has('touch') }), banks: createBanks({ THREE, scene, pos, bare: (s) => s < -190 || s > L + 20 || RIVERS.some((r) => Math.abs(r.mile * S - s) < 64) }), beams: nightLight?.beams.material.color, sky: { colour: SKY, sun, fill }, onChange: () => watch?.skipNext(), surfaces: { field: [ground.material], ribbon: [asphalt], roof: [townBuildings.material, towers.material, skyline.material, downtown.material], tree: [trees.material], vehicle: [fleet.material, playerCar.materials.paint, playerCar.materials.trim, playerCar.materials.glass], post: [postMat], sign: [...gantries, ...markers.map((m) => ({ panel: m.plate })), ...boards].map((o) => (o.panel ?? o.face)?.material).filter(Boolean) } });
requestAnimationFrame(loop);

/* ---------------- high graphics: the photoreal road kit (i70-kit.js). Looks only; it reads st and never writes it.
 * Desktops that can take it load it when the page is idle. Phones, slow machines and any failed file keep the look above. */
let kit = null; const gfx = { tier: 'low', state: 'original', error: null, shadows: 'off' };
let watch = null; // slowWatch: sustained slow frames after the switch
function dropKit(why, error = null) { gfx.state = why; gfx.error = error && String(error.message || error); const k = kit; kit = null; townBuildings.setDetail(false); playerCar.setDetail(false); playerBike.setDetail(false); fleet.setDetail(false); trees.setDetail(false); towers.setDetail(false); sunShadow.set(false); snow.undress(); try { k?.dispose(); } catch { /* the original look is already back */ } }
function kitFrame(raw) {
  try { kit.update(st, player); } catch (e) { console.warn('I-70 road kit stopped; original look restored.', e.message); return dropKit('failed', e); }
  if (params.get('quality') === 'high' || !watch.frame(raw)) return; // raw is the real frame time; only dt is capped
  if (sunShadow.on) { sunShadow.set(false); gfx.shadows = 'too slow'; watch.skipNext(); try { sessionStorage.setItem('bb-i70-sun', 'off'); } catch { /* */ } return; } // first the shadows go, and only then the rest
  try { sessionStorage.setItem('bb-i70-gfx', 'low'); } catch { /* */ } dropKit('too slow'); // for the rest of this visit
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) watch?.skipNext(); });
async function loadKit() {
  if (coarse || params.has('touch') || params.get('quality') === 'low') return;
  try {
    let quality = params.get('quality'); try { quality ??= sessionStorage.getItem('bb-i70-gfx'); } catch { /* */ }
    const { pickTier, loadRoadKit, slowWatch } = await import('./i70-kit.js'), gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    gfx.tier = pickTier({ quality, coarse, width: innerWidth, cores: navigator.hardwareConcurrency || 0, memory: navigator.deviceMemory ?? null, saveData: !!navigator.connection?.saveData, maxTexture: renderer.capabilities.maxTextureSize, gpu: String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) });
    if (gfx.tier !== 'high') return;
    gfx.state = 'loading';
    const k = await loadRoadKit({ THREE, renderer, scene, camera, NIGHT, turf: SEASON.turf, pos, center, length: L, scale: S, rivers: RIVERS, legacy: { roads, ground, postMat, panels: [...gantries, ...markers.map((m) => ({ g: m.g, panel: m.plate }))] } });
    let casts = !NIGHT && params.get('shadows') !== 'off'; try { casts &&= sessionStorage.getItem('bb-i70-sun') !== 'off'; } catch { /* */ } if (casts) for (const o of [...gantries, ...markers, ...boards]) shades(o.g);
    snow.dress(k.surfaces, k.zenith);
    try { k.apply(); k.update(st, player); sunShadow.set(casts); const ready = renderer.compileAsync(scene, camera); k.revert(); sunShadow.set(false); await ready; k.apply(); } // shaders compile off to the side, then one switch
    catch (e) { k.dispose(); throw e; }
    watch = slowWatch(); kit = k; gfx.state = 'high'; townBuildings.setDetail(true); playerCar.setDetail(true); playerBike.setDetail(true, playerCar.sky); fleet.setDetail(true, playerCar.sky); trees.setDetail(true); towers.setDetail(true);
    if (casts) { shades(playerCar.root, { open: true }); shades(playerBike.root, { open: true }); sunShadow.set(true); gfx.shadows = 'on'; }
  } catch (e) { console.warn('I-70 road kit unavailable; original look kept.', e.message); dropKit('failed', e); }
}
{ const idle = () => (window.requestIdleCallback ? requestIdleCallback(loadKit, { timeout: 2500 }) : setTimeout(loadKit, 400)); document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true }); }
if (coarse || params.has('touch')) document.body.classList.add('touch');
window.I70 = { season: SEASON.name, nightLight, skyline, downtown, towns, townBuildings, playerCar, playerBike, fleet, trees, towers, gfx, sunShadow, snow, get kit() { return kit; }, gpsAtMile, st, start, startTrip, rideOut, get radar() { return RADAR; }, MODES, tryExit, openStop, troopers, traffic, frame, pos, S, step: (dt) => step(dt), STOPS, EXITS };
