/**
 * PASEO — DATE NIGHT IN KCMO (Blueback flagship).
 *  Pick her up at the Paseo fountain, cruise The Paseo south to The Landing, ride Troost and Emanuel Cleaver II
 *  to the Country Club Plaza, then Main St north past Union Station to the Power & Light District.
 *  Howard is out in his Trans Am. When he rolls up on her side he works his lines (paseo-core.js); let him stay
 *  there and she starts listening. If he talks her all the way over, or catches you parked, it's a fight in the
 *  street. Lose and she leaves with him: you'll have to win her back one-on-one on his half court (paseo-mansion.js).
 *  Your ride: the Prospect garage cars, a motorcycle (she rides on the back) or a tractor-trailer. Traffic is cars,
 *  bikes, semis and city buses; boats run on Brush Creek at the Plaza. Real KC time and weather (kc-sky.js).
 *  Tech N9ne — "The P.A.S.E.O." on the cruise (official upload). GPS: every metre maps back to real lat/lon.
 *  Howard keeps his mole on the right side of his face. AFK are Blueback test tokens.
 */
import * as THREE from './three.module.js';
import { LEGS, toWorld, toLatLon, swoonStep, howardSpeed, dateReply, MOVES, HOWARD_MOVES, FIGHT_TAUNTS, fightSpec, resolveHit, datePay, STOP_SPEED, STOP_RADIUS, STOP_HOLD, RIDES, rideById, trafficKind } from './paseo-core.js';
import { buildHuman, buildHoward, buildRunner, animateHuman } from './truth-ave-humans.js';
import { createCopilot } from './ez-copilot.js';
import { createJukebox } from './bb-music.js';
import { createKCSky } from './kc-sky.js';
import { creditWorldJob, SAVE_KEY } from './prospect-core.js';
import { createMansion } from './paseo-mansion.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const coarse = matchMedia('(pointer: coarse)').matches || params.has('touch');
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } };
const patchSave = (fn) => { const v = loadSave(); fn(v); try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* */ } return v; };
const paseoOf = (s) => (s.paseo ||= { runs: 0, wins: 0, babies: 0, fightsWon: 0, best: 0 });
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const MPH = (v) => v * 2.23694;
const ez = createCopilot({ name: () => loadSave().callsign || null });
let jukebox = null;

/* ---------------- renderer, scene, the KC sky ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true;
$('stage').append(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a1020); scene.fog = new THREE.Fog(0x0a1020, 40, 700);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 2000);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); mansion?.resize(); };
addEventListener('resize', resize);
const hemi = new THREE.HemisphereLight(0xcfe0f2, 0x2a2418, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.position.set(-200, 300, 120); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 900 }); scene.add(sun, sun.target);
let night = false, ready = false;
const sky = createKCSky(THREE, { scene, sun, hemi, onChange: (s) => { night = s.night; if (ready) nightLights(); } });
night = sky.state.night;

const canvasTex = (w, h, draw, rep = [1, 1]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const box = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
const cyl = (g, r0, r1, h, m, x, y, z, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; g.add(c); return c; };
const sign = (text, w, h, color = '#ffd36b', bg = null, font = 'Georgia') => { const t = canvasTex(1024, Math.max(64, Math.round(1024 * h / w)), (x, W, H) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, H); } x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; let sz = H * 0.72; x.font = `900 ${sz}px ${font}`; while (x.measureText(text).width > W * 0.92 && sz > 10) { sz -= 4; x.font = `900 ${sz}px ${font}`; } x.shadowColor = color; x.shadowBlur = bg ? 0 : 26; x.fillText(text, W / 2, H / 2); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !bg, toneMapped: false, side: THREE.DoubleSide })); };

/* ---------------- the route: real waypoints → one smooth road ---------------- */
const STEP = 2.5, HALF = 8.2; // road half-width (four lanes)
const wp = [], legEndIdx = [], notes = [];
LEGS.forEach((leg, li) => leg.pts.forEach((p, i) => { if (li > 0 && i === 0) return; const w = toWorld(...p.at); wp.push(new THREE.Vector3(w.x, 0, w.z)); notes.push({ ...p, leg: li }); if (i === leg.pts.length - 1) legEndIdx.push(wp.length - 1); }));
const curve = new THREE.CatmullRomCurve3(wp, false, 'centripetal', 0.5);
const TOTAL = curve.getLength(), NS = Math.ceil(TOTAL / STEP) + 1;
const P = [], T = [], Nr = [];
for (let i = 0; i < NS; i++) { const u = Math.min(1, (i * STEP) / TOTAL); const p = curve.getPointAt(u), t = curve.getTangentAt(u); P.push(p); T.push(new THREE.Vector3(t.x, 0, t.z).normalize()); Nr.push(new THREE.Vector3(-t.z, 0, t.x).normalize()); }
// s of each waypoint (nearest sample) → leg stops and the street-name table
const sOfPoint = (v) => { let best = 0, bd = 1e18; for (let i = 0; i < NS; i++) { const d = P[i].distanceToSquared(v); if (d < bd) { bd = d; best = i; } } return best * STEP; };
const wpS = wp.map(sOfPoint); const STOPS = legEndIdx.map((i) => wpS[i]);
const pose = (s, d = 0, out = new THREE.Vector3()) => { const f = clamp(s / STEP, 0, NS - 1.001), i = Math.floor(f), k = f - i; out.copy(P[i]).lerp(P[i + 1], k); const n = Nr[i]; out.x += n.x * d; out.z += n.z * d; return out; };
const tanAt = (s) => T[clamp(Math.round(s / STEP), 0, NS - 1)], norAt = (s) => Nr[clamp(Math.round(s / STEP), 0, NS - 1)];
const noteAt = (s) => { let k = 0; for (let i = 0; i < wpS.length; i++) if (wpS[i] <= s + 30) k = i; return notes[k]; };
const legOf = (s) => STOPS.findIndex((e) => s <= e + 5);

/* ---------------- the city along the road ---------------- */
const world = new THREE.Group(); scene.add(world);
{ // ground, road ribbon, lane paint, curbs and sidewalks
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), M(0x2f3a24, { roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.05; grass.receiveShadow = true; world.add(grass);
  const asphalt = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#2b2c30'; x.fillRect(0, 0, w, h); for (let k = 0; k < 16000; k++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.07})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }), roughness: 0.92 });
  const ribbon = (d0, d1, y, mat, vRep = 0.05) => { const pos = [], uv = [], idx = []; for (let i = 0; i < NS; i++) { const a = pose(i * STEP, d0), b = pose(i * STEP, d1); pos.push(a.x, y, a.z, b.x, y, b.z); uv.push(0, i * STEP * vRep, 1, i * STEP * vRep); if (i) { const q = i * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; world.add(m); return m; };
  ribbon(HALF, -HALF, 0.01, asphalt, 0.08);
  const yellow = new THREE.MeshBasicMaterial({ color: 0xf2c94c }), white = new THREE.MeshBasicMaterial({ color: 0xe5e7eb });
  ribbon(0.28, 0.12, 0.025, yellow); ribbon(-0.12, -0.28, 0.025, yellow);
  const dash = canvasTex(8, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#e5e7eb'; x.fillRect(0, 0, w, h * 0.45); });
  for (const d of [3.9, -3.9]) ribbon(d + 0.08, d - 0.08, 0.025, new THREE.MeshBasicMaterial({ map: dash, transparent: true, alphaTest: 0.5 }), 0.11);
  for (const d of [HALF, -HALF]) ribbon(d + 0.1 * Math.sign(d), d - 0.1 * Math.sign(d), 0.03, white);
  const walk = M(0x8f8c84, { roughness: 0.9 }); ribbon(HALF + 4.5, HALF + 0.2, 0.16, walk); ribbon(-HALF - 0.2, -HALF - 4.5, 0.16, walk);
}
// buildings: instanced blocks both sides, character by leg (Paseo homes, Troost / Main storefronts, downtown towers)
const winDay = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#8a6a55'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = '#1b2430'; x.fillRect(c * 64 + 12, r * 64 + 12, 40, 44); } });
const winNight = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#3a2c24'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = (r * 5 + c * 3) % 7 < 3 ? '#ffd58a' : '#141a22'; x.fillRect(c * 64 + 12, r * 64 + 12, 40, 44); } });
const bldMat = new THREE.MeshStandardMaterial({ map: winDay, roughness: 0.85, emissiveMap: winNight, emissive: 0x000000 });
const zoneQuiet = (s) => STOPS.some((e) => Math.abs(s - e) < 55) || s < 45;
{
  const dummy = new THREE.Object3D(), list = [];
  for (let s = 10; s < TOTAL - 10; s += 13) for (const side of [1, -1]) {
    if (zoneQuiet(s)) continue; const leg = legOf(s), seed = Math.sin(s * 12.9898 + side * 78.233) * 43758.5453, r = seed - Math.floor(seed), r2 = (r * 7.31) % 1;
    const nearDown = leg === 2 && s > STOPS[1] + (STOPS[2] - STOPS[1]) * 0.7;
    const w = 9 + r * 5, d = 10 + r2 * 6, h = leg === 0 ? 6 + r * 6 : nearDown ? 22 + r * 55 : 8 + r * 16;
    list.push({ s, side, w, d, h, c: new THREE.Color().setHSL(0.06 + r2 * 0.05, 0.25, 0.42 + r * 0.25) });
  }
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bldMat, list.length); inst.receiveShadow = true;
  list.forEach((b, i) => { const p = pose(b.s, b.side * (HALF + 5.2 + b.d / 2)), t = tanAt(b.s); dummy.position.set(p.x, b.h / 2, p.z); dummy.rotation.set(0, Math.atan2(t.x, t.z), 0); dummy.scale.set(b.w, b.h, b.d); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix); inst.setColorAt(i, b.c); });
  world.add(inst);
  // The Paseo: boulevard trees on both sides
  const trees = []; for (let s = 20; s < STOPS[0] - 50; s += 11) for (const side of [1, -1]) trees.push(pose(s, side * (HALF + 2.6)));
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.24, 3.2, 6), M(0x4a3523), trees.length), crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.3, 0), M(0x2f5a2a, { roughness: 1, flatShading: true }), trees.length);
  trees.forEach((p, i) => { dummy.rotation.set(0, i, 0); dummy.scale.set(1, 1, 1); dummy.position.set(p.x, 1.6, p.z); dummy.updateMatrix(); trunk.setMatrixAt(i, dummy.matrix); dummy.position.set(p.x, 4.2, p.z); dummy.scale.set(1, 1.2, 1); dummy.updateMatrix(); crown.setMatrixAt(i, dummy.matrix); });
  crown.castShadow = true; world.add(trunk, crown);
}
// streetlights: instanced poles; a pool of real lights follows you down the road at night
const lampS = []; for (let s = 15; s < TOTAL; s += 32) lampS.push(s);
const lampHeads = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd9a0, emissiveIntensity: 0 });
{ const dummy = new THREE.Object3D(), poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 8, 6), M(0x3a3f47, { metalness: 0.6 }), lampS.length * 2), heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.2, 1.0), lampHeads, lampS.length * 2); let k = 0;
  for (const s of lampS) for (const side of [1, -1]) { const p = pose(s, side * (HALF + 0.8)), n = norAt(s); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.position.set(p.x, 4, p.z); dummy.updateMatrix(); poles.setMatrixAt(k, dummy.matrix); dummy.position.set(p.x - n.x * side * 1.4, 7.9, p.z - n.z * side * 1.4); dummy.updateMatrix(); heads.setMatrixAt(k, dummy.matrix); k++; }
  world.add(poles, heads); }
const lampPool = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffc98a, 0, 26, 1.5); scene.add(l); return l; });
function nightLights() { bldMat.emissive.setHex(night ? 0xffffff : 0x000000); bldMat.emissiveIntensity = night ? 0.75 : 0; lampHeads.emissiveIntensity = night ? 3 : 0; for (const v of vehicles) for (const m of v.lights || []) m.material.emissiveIntensity = night ? 2.5 : 0.2; }

/* ---------------- landmarks ---------------- */
// a landmark set: local +z faces the road, so fronts and signs face you as you drive by
const lm = (s, side, dOff = 18) => { const p = pose(s, side * dOff), n = norAt(s); const g = new THREE.Group(); g.position.copy(p); g.rotation.y = Math.atan2(-side * n.x, -side * n.z); world.add(g); return g; };
const water = new THREE.MeshPhysicalMaterial({ color: 0x2b6f94, roughness: 0.08, metalness: 0.1, transmission: 0.2, transparent: true, opacity: 0.88 });
const jets = [];
function fountain(g, r) { cyl(g, r, r + 0.4, 0.7, M(0xcfc6b4), 0, 0.35, 0, 40); const w = cyl(g, r - 0.2, r - 0.2, 0.1, water, 0, 0.66, 0, 40); w.castShadow = false; cyl(g, 0.8, 1.2, 2.4, M(0xcfc6b4), 0, 1.2, 0, 20); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, j = cyl(g, 0.06, 0.14, 2.4, new THREE.MeshStandardMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.55, emissive: 0x6fb7e0, emissiveIntensity: 0.3 }), Math.cos(a) * r * 0.62, 1.6, Math.sin(a) * r * 0.62, 6); j.castShadow = false; jets.push(j); } }
{ // the Paseo fountain (start) — 9th & Paseo
  const g = lm(18, -1, 24); fountain(g, 7); const t = sign('THE PASEO', 8, 1.3, '#ffe9b0'); t.position.set(0, 5.4, 0); g.add(t);
  // 18th & Vine: neon down the cross street to the east
  const v = lm(wpS[2], 1, 30); for (let k = 0; k < 4; k++) box(v, 10, 9 + k * 2, 8, M(0x4a2c2a), k * 12 - 18, 4.5 + k, 0); const n = sign('18TH & VINE', 14, 2.2, '#ff5ca8'); n.position.set(0, 13, 4.2); v.add(n); const j = sign('JAZZ DISTRICT', 9, 1.1, '#7dd3fc'); j.position.set(0, 11, 4.2); v.add(j);
}
{ // The Landing — 63rd & Troost
  const g = lm(STOPS[0], 1, 30); box(g, 46, 6, 18, M(0x9d8f7a), 0, 3, -6); box(g, 46, 1, 3, M(0x7c2d12), 0, 6.2, 3.4);
  const t = sign('THE LANDING', 16, 2.4, '#ffd36b'); t.position.set(0, 7.6, 3.6); g.add(t); const p = new THREE.Mesh(new THREE.PlaneGeometry(46, 14), M(0x2a2b2f, { roughness: 0.95 })); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.03, 10); g.add(p);
}
const plazaBoats = [];
{ // the Country Club Plaza: Seville towers, holiday lights on every roofline, Brush Creek with boats
  const g = lm(STOPS[1], -1, 34), stucco = M(0xd9c3a0), tile = M(0x9a3b1f, { roughness: 0.8 });
  const bulbsPos = [], bulbsCol = [], pal = [0xff3b3b, 0x22c55e, 0x3b82f6, 0xfacc15, 0xf472b6, 0xffffff];
  for (let k = 0; k < 6; k++) { const x = -40 + k * 16, h = 9 + (k % 3) * 3; box(g, 14, h, 14, stucco, x, h / 2, -6); box(g, 14.6, 1.2, 14.6, tile, x, h + 0.6, -6); for (let b = 0; b < 28; b++) { const e = b / 28 * 4, side = Math.floor(e), f = e - side; const px = x + (side === 0 ? -7 + f * 14 : side === 1 ? 7 : side === 2 ? 7 - f * 14 : -7), pz = -6 + (side === 0 ? -7 : side === 1 ? -7 + f * 14 : side === 2 ? 7 : 7 - f * 14); bulbsPos.push(px, h + 1.3, pz); bulbsCol.push(pal[(b + k) % pal.length]); } }
  // the Giralda-style tower
  box(g, 6, 34, 6, stucco, 0, 17, -18); box(g, 6.6, 1, 6.6, tile, 0, 34.5, -18); const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 6, 4), tile); cap.position.set(0, 38, -18); cap.rotation.y = Math.PI / 4; g.add(cap);
  for (let b = 0; b < 40; b++) { const y = 2 + b * 0.82; bulbsPos.push(3.1, y, -14.9, -3.1, y, -14.9); bulbsCol.push(pal[b % pal.length], pal[(b + 3) % pal.length]); }
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ toneMapped: false }), bulbsCol.length); const dm = new THREE.Object3D();
  bulbsCol.forEach((c, i) => { dm.position.set(bulbsPos[i * 3], bulbsPos[i * 3 + 1], bulbsPos[i * 3 + 2]); dm.updateMatrix(); bulbs.setMatrixAt(i, dm.matrix); bulbs.setColorAt(i, new THREE.Color(c)); }); g.add(bulbs);
  const t = sign('COUNTRY CLUB PLAZA', 18, 2, '#ffe9b0'); t.position.set(0, 14, 2.2); g.add(t);
  const f = new THREE.Group(); f.position.set(-30, 0, 4); g.add(f); fountain(f, 5); // the J.C. Nichols fountain
  // Brush Creek and its boats
  const creek = new THREE.Mesh(new THREE.PlaneGeometry(160, 10), water); creek.rotation.x = -Math.PI / 2; creek.position.set(0, 0.06, 14); g.add(creek);
  for (const sx of [-1, 1]) box(g, 160, 0.6, 0.8, M(0xb8aa92), 0, 0.3, 14 + sx * 5.2);
  for (let k = 0; k < 3; k++) { const b = new THREE.Group(); box(b, 6, 0.7, 2, M(k === 1 ? 0x7c2d12 : 0xe5e7eb, { metalness: 0.2 }), 0, 0.35, 0); box(b, 2, 0.9, 1.6, M(0x1f2937), -0.8, 1.1, 0); const lamp = cyl(b, 0.05, 0.05, 1.4, M(0xd4a54a), 2.4, 1.0, 0, 6); void lamp; b.position.set(-60 + k * 50, 0.1, 14 + (k % 2 ? 2 : -2)); g.add(b); plazaBoats.push({ b, v: 2 + k * 0.7, dir: k % 2 ? -1 : 1 }); }
}
{ // Union Station and Crown Center on Main, then Power & Light
  const u = lm(wpS[wpS.length - 4], -1, 34); box(u, 70, 22, 24, M(0xc9b99a), 0, 11, 0); for (let k = 0; k < 3; k++) box(u, 9, 14, 0.6, new THREE.MeshStandardMaterial({ color: 0x1b2430, emissive: 0xffd58a, emissiveIntensity: 0.25 }), -14 + k * 14, 10, 12.2);
  const us = sign('UNION STATION', 20, 2.2, '#ffe9b0', null); us.position.set(0, 23.5, 12.4); u.add(us);
  const c = lm(wpS[wpS.length - 4] + 40, 1, 36); box(c, 30, 40, 26, M(0x8b8f99), 0, 20, 0); const cs = sign('CROWN CENTER', 14, 1.8, '#fecaca'); cs.position.set(0, 42, 13.2); c.add(cs);
  const g = lm(STOPS[2], 1, 30);
  const tower = M(0xc8b38a); box(g, 16, 70, 16, tower, -24, 35, -10); box(g, 12, 10, 12, tower, -24, 75, -10); const lantern = box(g, 7, 9, 7, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff7ab8, emissiveIntensity: 1.6 }), -24, 84.5, -10); lantern.userData.cycle = true; world.userData.lantern = lantern;
  box(g, 50, 16, 26, M(0x22252c, { metalness: 0.4 }), 12, 8, -8); const screen = box(g, 26, 9, 0.4, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x2563eb, emissiveIntensity: 1.3 }), 12, 11, 5.3); world.userData.screen = screen;
  const pl = sign('POWER & LIGHT', 20, 3, '#ffd36b'); pl.position.set(12, 18.5, 5.6); g.add(pl); const kl = sign('KC LIVE!', 10, 1.8, '#f472b6'); kl.position.set(12, 4.8, 5.6); g.add(kl);
}
// a gold ring at each stop
const rings = STOPS.map((s) => { const r = new THREE.Mesh(new THREE.TorusGeometry(STOP_RADIUS * 0.55, 0.25, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffd36b, toneMapped: false })); r.rotation.x = Math.PI / 2; r.position.copy(pose(s, 4)); r.position.y = 0.4; world.add(r); const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 80, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); beam.position.copy(r.position); beam.position.y = 40; world.add(beam); return { r, beam }; });

/* ---------------- vehicles ---------------- */
const vehicles = [];
function makeVehicle(kind, color = 0x888888, trim = 0xd4a54a) {
  const g = new THREE.Group(), paint = M(color, { metalness: 0.7, roughness: 0.28 }), glass = M(0x0b1220, { metalness: 0.5, roughness: 0.1 }), tire = M(0x111111, { roughness: 0.9 });
  const lights = []; const head = () => new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff6dc, emissiveIntensity: 0.2 }), tail = () => new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xff2020, emissiveIntensity: 0.2 });
  const wheel = (x, z, r = 0.36, w = 0.28) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), tire); m.rotation.z = Math.PI / 2; m.position.set(x, r, z); m.castShadow = true; g.add(m); return m; };
  let L = 4.6, W = 1.85, seat = new THREE.Vector3(0.42, 0.55, -0.1), driver = new THREE.Vector3(-0.42, 0.55, -0.1);
  if (kind === 'bike') {
    L = 2.2; W = 0.8; box(g, 0.34, 0.5, 1.5, paint, 0, 0.8, 0); box(g, 0.4, 0.3, 0.7, M(0x111111), 0, 1.1, -0.35); cyl(g, 0.03, 0.03, 0.9, M(0xc0c6cc, { metalness: 0.9 }), 0, 1.15, 0.75, 6).rotation.z = Math.PI / 2; wheel(0, 0.85, 0.34, 0.14); wheel(0, -0.8, 0.34, 0.16);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.05), head()); h.position.set(0, 1.0, 0.95); g.add(h); lights.push(h); const t = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.05), tail()); t.position.set(0, 1.05, -0.95); g.add(t); lights.push(t);
    driver = new THREE.Vector3(0, 0.62, 0.05); seat = new THREE.Vector3(0, 0.72, -0.55);
  } else if (kind === 'semi' || kind === 'bus') {
    if (kind === 'semi') { L = 17; W = 2.6; box(g, 2.5, 2.8, 3.2, paint, 0, 2.0, 6.6); box(g, 2.3, 0.9, 1.0, glass, 0, 2.9, 8.15); box(g, 2.5, 1.2, 2.2, paint, 0, 1.3, 8.9); box(g, 2.6, 3.4, 12.6, M(0xd1d5db, { metalness: 0.3 }), 0, 2.4, -1.8); for (const z of [8.4, 5.6, 4.4, -4.8, -6.1]) for (const sx of [-1, 1]) wheel(sx * 1.15, z, 0.5, 0.35); driver = new THREE.Vector3(-0.6, 2.1, 6.9); seat = new THREE.Vector3(0.6, 2.1, 6.9); }
    else { L = 12; W = 2.6; box(g, 2.55, 2.9, 12, M(0xf8fafc), 0, 1.85, 0); box(g, 2.6, 0.9, 11, glass, 0, 2.4, 0); box(g, 2.6, 0.35, 12, M(0x1d4ed8), 0, 0.85, 0); for (const z of [4, -3.6]) for (const sx of [-1, 1]) wheel(sx * 1.15, z, 0.5, 0.35); }
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.05), head()); h.position.set(sx * 0.9, 1.1, L / 2); g.add(h); lights.push(h); const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.05), tail()); t.position.set(sx * 0.9, 1.1, -L / 2); g.add(t); lights.push(t); }
  } else {
    const suv = kind === 'suv', H = suv ? 1.0 : 0.62; L = suv ? 5.6 : 4.6; W = suv ? 2.0 : 1.85;
    box(g, W, H, L, paint, 0, 0.45 + H / 2, 0);
    const cab = box(g, W * 0.9, suv ? 0.8 : 0.55, L * (kind === 'fastback' ? 0.48 : suv ? 0.62 : 0.42), glass, 0, 0.45 + H + (suv ? 0.4 : 0.27), suv ? -0.3 : -0.25); if (kind === 'fastback') cab.rotation.x = -0.12;
    if (kind === 'coupe') { box(g, 0.5, 0.02, L * 0.4, M(trim, { metalness: 0.9 }), 0, 0.45 + H + 0.005, L * 0.25); box(g, W + 0.02, 0.12, 0.3, M(trim, { metalness: 0.9 }), 0, 0.95, -L / 2 + 0.1); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) wheel(sx * (W / 2 - 0.1), sz * L * 0.32, suv ? 0.42 : 0.36);
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.05), head()); h.position.set(sx * W * 0.32, 0.8, L / 2); g.add(h); lights.push(h); const t = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.05), tail()); t.position.set(sx * W * 0.32, 0.85, -L / 2); g.add(t); lights.push(t); }
    if (suv) { seat.set(0.5, 0.95, 0.1); driver.set(-0.5, 0.95, 0.1); }
  }
  g.userData = { L, W, seat, driver, lights, kind };
  return g;
}
const seatIn = (veh, human, which, s = 1) => { const p = veh.userData[which]; human.position.copy(p); human.position.y -= 0.85 * s; human.scale.setScalar(s); veh.add(human); };

/* ---------------- you, her, Howard ---------------- */
const save0 = loadSave();
let RIDE = rideById(params.get('ride') || paseoOf(save0).ride || (save0.prospect && save0.prospect.car) || '280zx');
const her = () => buildHuman({ height: 1.68, build: 'lean', skin: 0x8a5a3c, top: 0x9f1239, jacket: 0x9f1239, legs: 0x9f1239, shoes: 0x111111, hair: 0x120d0a });
const HER_NAME = 'Simone';
const you = { s: 4, d: 4.2, rel: 0, v: 0, car: null, driverMan: null, date: null, crash: 0 };
function buildYourRide() {
  if (you.car) scene.remove(you.car);
  you.car = makeVehicle(RIDE.kind, RIDE.color, RIDE.trim || 0xd4a54a); scene.add(you.car); vehicles.push({ g: you.car, lights: you.car.userData.lights });
  you.driverMan = buildRunner('marcus'); seatIn(you.car, you.driverMan, 'driver', 0.92); you.date = her(); seatIn(you.car, you.date, 'seat', 0.92); nightLights();
}
const howard = { s: -260, d: 0, v: 0, car: makeVehicle('coupe', 0x0b0b0e, 0xd4a54a), man: buildHoward(), lean: 0 };
seatIn(howard.car, howard.man, 'driver', 0.92); scene.add(howard.car); vehicles.push({ g: howard.car, lights: howard.car.userData.lights });
{ const plate = sign('SECTION8', 0.9, 0.22, '#111', '#f5f5f5', 'monospace'); plate.position.set(0, 0.55, -2.32); plate.rotation.y = Math.PI; howard.car.add(plate); }

// traffic: both directions, the mix from paseo-core (cars, bikes, semis, city buses)
const traffic = [];
const carColors = [0x111827, 0xe5e7eb, 0x7f1d1d, 0x1e3a8a, 0x6b7280, 0x14532d, 0xa16207, 0x334155, 0x581c87];
for (let k = 0; k < 26; k++) { const kind = trafficKind(Math.random()), vk = kind === 'car' ? ['coupe', 'fastback', 'suv'][k % 3] : kind; const g = makeVehicle(vk, carColors[k % carColors.length]); scene.add(g); vehicles.push({ g, lights: g.userData.lights }); const dir = k % 3 === 0 ? -1 : 1; traffic.push({ g, dir, s: 60 + k * 70, d: dir > 0 ? (k % 2 ? 2.0 : 5.9) : (k % 2 ? -2.0 : -5.9), v: (vk === 'semi' || vk === 'bus' ? 12 : vk === 'bike' ? 19 : 15) + Math.random() * 4, L: g.userData.L, W: g.userData.W }); }

/* ---------------- the HUD ---------------- */
const run = { leg: 0, mode: 'intro', stopT: 0, swoon: { swoon: 0 }, peak: 0, fightsWon: 0, started: 0, capT: 0, stolenT: 0 };
function caption(who, text, ms = 3600) { const el = $('pd-cap'); el.innerHTML = ''; const b = document.createElement('b'); b.textContent = who; el.append(b, document.createTextNode(` ${text}`)); el.hidden = false; el.className = `pd-cap ${who.startsWith('HOWARD') ? 'howard' : who.startsWith('EZ') ? 'ez' : 'her'}`; clearTimeout(caption.t); caption.t = setTimeout(() => { el.hidden = true; }, ms); }
function setObjective() { const L = LEGS[run.leg]; $('pd-obj').textContent = L ? `${run.leg + 1}/3 · ${L.name.toUpperCase()} → ${L.dest} (${L.destNote})` : 'DATE NIGHT COMPLETE'; }
// GPS mini-map: the route in real lat/lon, you, Howard, the stops
const gps = $('pd-gps'), gx = gps.getContext('2d');
const allLL = LEGS.flatMap((l) => l.pts.map((p) => p.at)); const la0 = Math.min(...allLL.map((a) => a[0])), la1 = Math.max(...allLL.map((a) => a[0])), lo0 = Math.min(...allLL.map((a) => a[1])), lo1 = Math.max(...allLL.map((a) => a[1]));
const gpsXY = ([la, lo]) => [14 + (lo - lo0) / (lo1 - lo0) * (gps.width - 28), 12 + (la1 - la) / (la1 - la0) * (gps.height - 24)];
function drawGPS(meLL, hLL) {
  gx.clearRect(0, 0, gps.width, gps.height); gx.fillStyle = 'rgba(8,12,20,.82)'; gx.fillRect(0, 0, gps.width, gps.height);
  LEGS.forEach((l, i) => { gx.strokeStyle = i < run.leg ? '#6b7280' : i === run.leg ? '#ffd36b' : '#7dd3fc'; gx.lineWidth = 3; gx.beginPath(); l.pts.forEach((p, k) => { const [x, y] = gpsXY(p.at); k ? gx.lineTo(x, y) : gx.moveTo(x, y); }); gx.stroke(); const [ex, ey] = gpsXY(l.pts[l.pts.length - 1].at); gx.fillStyle = '#ffd36b'; gx.beginPath(); gx.arc(ex, ey, 4, 0, 7); gx.fill(); });
  gx.font = '700 9px ui-monospace, monospace'; gx.fillStyle = '#e5e7eb'; for (const [ll, t] of [[LEGS[0].pts[0].at, 'PASEO FOUNTAIN'], [LEGS[0].pts.at(-1).at, 'THE LANDING'], [LEGS[1].pts.at(-1).at, 'PLAZA'], [LEGS[2].pts.at(-1).at, 'P&L']]) { const [x, y] = gpsXY(ll); gx.fillText(t, x + 6, y + 3); }
  const [hx, hy] = gpsXY(hLL); gx.fillStyle = '#c084fc'; gx.beginPath(); gx.arc(hx, hy, 4, 0, 7); gx.fill();
  const [mx, my] = gpsXY(meLL); gx.fillStyle = '#22c55e'; gx.beginPath(); gx.arc(mx, my, 5, 0, 7); gx.fill(); gx.strokeStyle = '#fff'; gx.lineWidth = 1.5; gx.stroke();
}

/* ---------------- input ---------------- */
const keys = new Set(); const tbtn = { gas: 0, brake: 0, left: 0, right: 0 };
addEventListener('keydown', (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; keys.add(e.code); if (run.mode === 'fight') fightKey(e.code, true, e.repeat); if (e.code === 'KeyH' && run.mode === 'drive') honk(); });
addEventListener('keyup', (e) => { keys.delete(e.code); if (run.mode === 'fight') fightKey(e.code, false); });
addEventListener('blur', () => keys.clear());
for (const [id, k] of [['pd-t-gas', 'gas'], ['pd-t-brake', 'brake'], ['pd-t-left', 'left'], ['pd-t-right', 'right']]) { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); tbtn[k] = 1; }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { tbtn[k] = 0; }); }
for (const [id, k] of [['pd-f-jab', 'KeyJ'], ['pd-f-hook', 'KeyK'], ['pd-f-block', 'KeyL'], ['pd-f-back', 'KeyA'], ['pd-f-in', 'KeyD'], ['pd-f-med', 'KeyH']]) { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys.add(k); fightKey(k, true); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { keys.delete(k); fightKey(k, false); }); }
function honk() { try { const a = new AudioContext(), o = a.createOscillator(), o2 = a.createOscillator(), gn = a.createGain(); o.frequency.value = 392; o2.frequency.value = 494; o.type = o2.type = 'square'; gn.gain.value = 0.06; o.connect(gn); o2.connect(gn); gn.connect(a.destination); o.start(); o2.start(); setTimeout(() => { o.stop(); o2.stop(); a.close(); }, 380); } catch { /* */ } if (Math.abs(howard.s - you.s) < 12) caption(HER_NAME.toUpperCase(), 'Ha! Tell him.', 1800); }

/* ---------------- the intro: pick your ride ---------------- */
{ const list = $('pd-rides'); for (const r of RIDES) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pd-ride'; b.dataset.id = r.id; b.textContent = r.name; if (r.id === RIDE.id) b.classList.add('on'); b.addEventListener('click', () => { RIDE = r; for (const x of list.children) x.classList.toggle('on', x === b); patchSave((s) => { paseoOf(s).ride = r.id; }); buildYourRide(); }); list.append(b); } }
{ const p = paseoOf(save0); $('pd-record').textContent = `Dates finished: ${p.wins} · Fights won: ${p.fightsWon} · Howard & ${HER_NAME}'s babies: ${p.babies}`; }
buildYourRide();
$('pd-go').addEventListener('click', () => start());
function start() {
  $('pd-intro').hidden = true; run.mode = 'drive'; run.started = performance.now(); patchSave((s) => { paseoOf(s).runs++; });
  if (!jukebox) jukebox = createJukebox(); jukebox.warmUp(); const a = jukebox.play('paseo', 60); if (a) ez.dj?.(a.name);
  ez.show(true); setObjective(); caption('EZ', `Tech N9ne, "The P.A.S.E.O." Pick her up at the fountain and take The Paseo south. Howard's out tonight, ${sky.state.night ? 'and it\'s dark' : 'in broad daylight'}.`, 6000);
  setTimeout(() => caption(HER_NAME.toUpperCase(), 'You cleaned the car? Look at you. Let\'s ride.', 3200), 6200);
}

/* ---------------- the fight ---------------- */
const F = { on: false, u: 0, hu: 1.8, hp: 100, maxHp: 100, hhp: 100, hmax: 100, block: false, act: null, actT: 0, h: { act: null, t: 0, block: false, think: 1 }, med: 0, n: 0, tauntT: 3, grp: null, me: null, hw: null, date: null, axis: new THREE.Vector3(), origin: new THREE.Vector3(), side: new THREE.Vector3(), end: 0 };
function startFight(reason) {
  run.mode = 'fight'; jukebox?.volume(25); const spec = fightSpec(run.fightsWon, loadSave());
  Object.assign(F, { on: true, u: -1.3, hu: 1.3, hp: spec.yourHp, maxHp: spec.yourHp, hhp: spec.howardHp, hmax: spec.howardHp, aggro: spec.howardAggro, med: spec.medkits, act: null, actT: 0, block: false, h: { act: null, t: 0, block: false, think: 1.2 }, tauntT: 2.5, end: 0 });
  you.v = 0; const t = tanAt(you.s), n = norAt(you.s); F.axis.copy(t); F.side.copy(n); F.origin.copy(pose(you.s, HALF + 2.2)); F.origin.y = 0.16;
  F.grp = new THREE.Group(); scene.add(F.grp); F.me = buildRunner('marcus'); F.hw = buildHoward(); F.date = her(); F.grp.add(F.me, F.hw, F.date);
  howard.s = you.s - 8; howard.d = HALF - 1.6; you.d = HALF - 1.6;
  $('pd-fight').hidden = false; $('pd-swoonbox').hidden = true; caption('HOWARD', reason, 3200); fightHud();
}
const fpos = (obj, u, side = 0) => { obj.position.copy(F.origin).addScaledVector(F.axis, u).addScaledVector(F.side, side); };
function fightKey(code, down, repeat = false) {
  if (!F.on || F.end) return;
  if (code === 'KeyL' || code === 'ShiftLeft' || code === 'ShiftRight') { F.block = down; return; }
  if (!down || repeat || F.act) return;
  if (code === 'KeyJ') { F.act = 'jab'; F.actT = 0; }
  if (code === 'KeyK') { F.act = 'hook'; F.actT = 0; }
  if (code === 'KeyH' && F.med > 0 && F.hp < F.maxHp) { F.med--; F.hp = Math.min(F.maxHp, F.hp + 30); caption('YOU', 'Medkit. Back in it.', 1500); fightHud(); }
}
addEventListener('mousedown', (e) => { if (run.mode !== 'fight') return; if (e.button === 0) fightKey('KeyJ', true); if (e.button === 2) fightKey('KeyK', true); });
addEventListener('contextmenu', (e) => { if (run.mode === 'fight') e.preventDefault(); });
function fightHud() { $('pd-hp').style.width = `${Math.max(0, F.hp / F.maxHp * 100)}%`; $('pd-hhp').style.width = `${Math.max(0, F.hhp / F.hmax * 100)}%`; $('pd-med').textContent = F.med ? `H medkit ×${F.med}` : ''; }
const pose3 = (rig, which, sh, el) => { const A = rig.arms[which]; A.sh.rotation.x = sh; A.elbow.rotation.x = el; };
function fightUpdate(dt) {
  const me = F.me, hw = F.hw, dist = F.hu - F.u;
  // you: footwork, strikes
  const mv = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  if (!F.end) F.u = clamp(F.u + mv * 2.4 * dt * (F.block ? 0.5 : 1), F.hu - 6, F.hu - 0.7);
  if (F.act && !F.end) { const m = MOVES[F.act]; F.actT += dt; if (F.actT >= m.wind && !F.actHit) { F.actHit = true; const r = resolveHit(m, F.hu - F.u, F.h.block, !!F.h.act && F.h.t < HOWARD_MOVES[F.h.act].wind); if (r.hit) { F.hhp -= r.dmg; F.hu += r.counter ? 0.6 : 0.22; if (r.counter) { F.h.act = null; caption('YOU', 'Countered him mid-swing.', 1400); } thud(r.blocked ? 0.4 : 1); fightHud(); } } if (F.actT >= m.wind + m.recover) { F.act = null; F.actHit = false; } }
  // Howard: think, telegraph (the halo flares), strike
  const H = F.h;
  if (!F.end) {
    if (!H.act) { H.think -= dt; const want = 1.25; F.hu += clamp((F.u + want) - F.hu, -1, 1) * 2.0 * dt; H.block = F.act === 'hook' && Math.random() < 0.02 + F.aggro * 0.03 ? true : H.block && Math.random() < 0.97; if (H.think <= 0 && dist < 1.8) { H.act = Math.random() < 0.35 + F.aggro * 0.2 ? 'haymaker' : 'jab'; H.t = 0; H.hit = false; H.block = false; } if (H.think <= 0) H.think = 0.5 + (1 - F.aggro) * 1.2 * Math.random(); }
    else { const m = HOWARD_MOVES[H.act]; H.t += dt; if (H.t >= m.wind && !H.hit) { H.hit = true; const r = resolveHit(m, F.hu - F.u, F.block, !!F.act && F.actT < MOVES[F.act].wind); if (r.hit) { F.hp -= r.dmg; F.u -= 0.3; thud(r.blocked ? 0.3 : 0.9); fightHud(); } } if (H.t >= m.wind + m.recover) { H.act = null; } }
    if ((F.tauntT -= dt) <= 0) { F.tauntT = 5 + Math.random() * 4; caption('HOWARD', FIGHT_TAUNTS[Math.floor(Math.random() * FIGHT_TAUNTS.length)], 2600); }
  }
  // poses
  fpos(me, F.u, 0); fpos(hw, F.hu, 0); fpos(F.date, (F.u + F.hu) / 2, 3.2);
  const face = Math.atan2(F.axis.x, F.axis.z); me.rotation.y = face; hw.rotation.y = face + Math.PI; F.date.rotation.y = Math.atan2(-F.side.x, -F.side.z);
  animateHuman(me, dt, Math.abs(mv) * 1.5, 0.4); animateHuman(hw, dt, 0.6, 0.3); animateHuman(F.date, dt, 0, 0.2);
  const rr = me.userData.rig, hr = hw.userData.rig;
  if (F.block) { pose3(rr, 0, -1.25, -1.7); pose3(rr, 1, -1.25, -1.7); } else { pose3(rr, 0, -0.9, -1.6); pose3(rr, 1, -0.7, -1.7); }
  if (F.act) { const m = MOVES[F.act], k = F.actT < m.wind ? F.actT / m.wind : 1 - (F.actT - m.wind) / m.recover; pose3(rr, F.act === 'jab' ? 1 : 0, -0.9 - 0.75 * k, -1.6 + 1.5 * k); }
  pose3(hr, 0, -0.85, -1.6); pose3(hr, 1, -0.75, -1.7);
  if (H.act) { const m = HOWARD_MOVES[H.act]; const k = H.t < m.wind ? H.t / m.wind : 1 - (H.t - m.wind) / m.recover; const wind = H.t < m.wind; pose3(hr, H.act === 'jab' ? 1 : 0, wind ? -0.6 + 0.9 * k : -1.65, wind ? -1.9 : -0.1); }
  const halo = hw.userData.howard?.halo; if (halo) halo.material.color.setHex(H.act && H.t < HOWARD_MOVES[H.act].wind ? 0xff4d4d : 0xd8b4fe);
  // camera from the street side
  const mid = new THREE.Vector3().copy(F.origin).addScaledVector(F.axis, (F.u + F.hu) / 2); camera.position.copy(mid).addScaledVector(F.side, -6.5); camera.position.y = 2.1; camera.lookAt(mid.x, 1.2, mid.z);
  // results
  if (!F.end && F.hhp <= 0) { F.end = 1; hw.rotation.x = -Math.PI / 2.2; hw.position.y = 0.3; caption('YOU', 'Stay down, Howard.', 2500); setTimeout(() => caption(HER_NAME.toUpperCase(), 'My hero. Okay, let\'s go.', 2600), 1600); setTimeout(endFight, 3400); }
  if (!F.end && F.hp <= 0) { F.end = 2; me.rotation.x = Math.PI / 2.2; me.position.y = 0.3; caption('HOWARD', 'Told you. Come on, beautiful, pancakes at my place.', 3200); setTimeout(endFight, 3200); }
}
function endFight() {
  const won = F.end === 1; scene.remove(F.grp); F.on = false; $('pd-fight').hidden = true; $('pd-swoonbox').hidden = false; jukebox?.volume(60);
  if (won) { run.fightsWon++; run.swoon.swoon = 0; howard.s = you.s - 420; patchSave((s) => { paseoOf(s).fightsWon++; }); run.mode = 'drive'; caption('EZ', `Howard's down. He'll be back, he always is. ${run.fightsWon} fight${run.fightsWon > 1 ? 's' : ''} won tonight.`, 3400); return; }
  // lost: she walks to the Trans Am and they're gone
  run.mode = 'stolen'; run.stolenT = 0; you.date.visible = false; const d2 = her(); seatIn(howard.car, d2, 'seat', 0.92); howard.d = HALF - 2; howard.s = you.s + 6; howard.stolenDate = d2;
}
function thud(k) { try { const a = thud.a ||= new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(140 * (0.7 + k * 0.4), a.currentTime); o.frequency.exponentialRampToValueAtTime(50, a.currentTime + 0.12); g.gain.setValueAtTime(0.25 * k, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.16); o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.18); } catch { /* */ } }

/* ---------------- Howard's mansion ---------------- */
let mansion = null;
function toMansion() {
  run.mode = 'mansion'; $('pd-hud').hidden = true; jukebox?.volume(30);
  mansion = createMansion({ renderer, herName: HER_NAME, loadSave, patchSave, paseoOf, keys, caption,
    onWin: () => { mansion.dispose(); mansion = null; $('pd-hud').hidden = false; run.mode = 'drive'; you.date.visible = true; if (howard.stolenDate) { howard.car.remove(howard.stolenDate); howard.stolenDate = null; } run.swoon.swoon = 0; howard.s = you.s - 500; jukebox?.volume(60); caption(HER_NAME.toUpperCase(), 'You beat Howard at his own house? Get me out of here. Let\'s finish this date.', 4200); },
  });
}

/* ---------------- the frame ---------------- */
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), camPos = new THREE.Vector3(0, 6, 20), camLook = new THREE.Vector3();
let last = performance.now(), hudT = 0, tt = 0;
function placeVehicle(g, s, d, rel = 0, dir = 1) { pose(s, d, g.position); const t = tanAt(s), n = norAt(s); const fx = (t.x * Math.cos(rel) + n.x * Math.sin(rel)) * dir, fz = (t.z * Math.cos(rel) + n.z * Math.sin(rel)) * dir; g.rotation.y = Math.atan2(fx, fz); }
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; tt += dt;
  if (run.mode === 'mansion' && mansion) { mansion.update(dt); return; }
  sky.update(dt, camera);
  for (const j of jets) j.scale.y = 0.85 + 0.2 * Math.sin(tt * 5 + j.position.x);
  for (const b of plazaBoats) { b.b.position.x += b.v * b.dir * dt; if (Math.abs(b.b.position.x) > 75) b.dir *= -1; b.b.rotation.y = b.dir > 0 ? 0 : Math.PI; }
  if (world.userData.lantern) world.userData.lantern.material.emissive.setHSL((tt * 0.05) % 1, 0.8, 0.55);
  if (world.userData.screen) world.userData.screen.material.emissive.setHSL((tt * 0.11) % 1, 0.7, 0.45);

  const driving = run.mode === 'drive' || run.mode === 'intro';
  // you
  if (run.mode === 'drive') {
    const gas = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + tbtn.gas, brake = (keys.has('KeyS') || keys.has('ArrowDown') || keys.has('Space') ? 1 : 0) + tbtn.brake;
    const steer = ((keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) + tbtn.right) - ((keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + tbtn.left);
    if (gas) you.v += RIDE.acc * (1 - you.v / RIDE.top) * dt; if (brake) you.v -= (you.v > 0.5 ? 16 : 4) * dt; if (!gas && !brake) you.v -= (0.6 + you.v * 0.012) * dt;
    you.v = clamp(you.v, -4, RIDE.top);
    you.rel += steer * RIDE.grip * dt * clamp(Math.abs(you.v) / 10, 0.25, 1.1); if (!steer) you.rel *= 1 - Math.min(1, dt * 1.6);
    you.rel = clamp(you.rel, -0.75, 0.75);
    you.s += you.v * Math.cos(you.rel) * dt; you.d += you.v * Math.sin(you.rel) * dt;
    const lim = HALF - you.car.userData.W / 2 - 0.15; if (Math.abs(you.d) > lim) { you.d = Math.sign(you.d) * lim; you.v *= 1 - Math.min(1, dt * 2.5); you.rel *= 0.4; }
    you.s = clamp(you.s, 0, TOTAL - 2);
  }
  placeVehicle(you.car, you.s, you.d, you.rel);
  if (RIDE.kind === 'bike') you.car.rotation.z = -you.rel * 0.6;
  // traffic (and crashes)
  for (const c of traffic) {
    c.s += c.v * c.dir * dt;
    if (c.s - you.s > 520) c.s = you.s - 260 - Math.random() * 60; if (c.s - you.s < -280) c.s = you.s + 480 + Math.random() * 60;
    if (c.s < 0 || c.s > TOTAL) { c.s = clamp(you.s + 400, 0, TOTAL); }
    placeVehicle(c.g, clamp(c.s, 0, TOTAL - 1), c.d, 0, c.dir);
    if (run.mode === 'drive' && Math.abs(c.s - you.s) < (c.L + you.car.userData.L) / 2 && Math.abs(c.d - you.d) < (c.W + you.car.userData.W) / 2) { if (you.crash <= 0) { you.crash = 1.2; you.v = Math.min(you.v, c.dir > 0 ? c.v : 0) * 0.45; you.d += Math.sign(you.d - c.d || 1) * 0.8; thud(1); caption(HER_NAME.toUpperCase(), ['Babe!', 'Watch the road!', 'Really?', 'My drink!'][Math.floor(Math.random() * 4)], 1600); } }
  }
  you.crash -= dt;
  // Howard: the chase, the lines, the fight
  const gap = howard.s - you.s;
  if (run.mode === 'drive') {
    howard.v = howardSpeed(gap, you.v, run.fightsWon); howard.s += howard.v * dt;
    const wantD = Math.abs(gap) < 30 ? clamp(you.d + (you.car.userData.W / 2 + 1.6), -HALF + 1.2, HALF - 1.2) : 4.2; howard.d += (wantD - howard.d) * Math.min(1, dt * 1.8);
    const r = swoonStep(run.swoon, dt, gap); run.peak = Math.max(run.peak, run.swoon.swoon);
    if (r.line) { caption('HOWARD', r.line, 3300); setTimeout(() => { if (run.mode === 'drive') caption(HER_NAME.toUpperCase(), dateReply(run.swoon.swoon), 2200); }, 2400); howard.lean = 1; }
    if (r.fight) { you.v = 0; startFight('Pull over, playboy. She wants to see what you got.'); }
    // stops
    const stopS = STOPS[run.leg];
    if (stopS !== undefined && Math.abs(you.s - stopS) < STOP_RADIUS && Math.abs(you.v) < STOP_SPEED) { run.stopT += dt; $('pd-park').hidden = false; $('pd-park').textContent = `PARKING · ${Math.max(0, STOP_HOLD - run.stopT).toFixed(1)}s`; if (run.stopT >= STOP_HOLD) arrive(); } else { run.stopT = 0; $('pd-park').hidden = true; }
  } else if (run.mode === 'stolen') {
    run.stolenT += dt; howard.v = Math.min(40, howard.v + 14 * dt); howard.s += howard.v * dt; howard.d += (2 - howard.d) * dt;
    if (run.stolenT < 0.1) caption('EZ', `${HER_NAME} got in Howard's Trans Am. They're headed to his mansion. You can still win her back.`, 4500);
    if (run.stolenT > 4.5) toMansion();
  }
  howard.lean = Math.max(0, howard.lean - dt * 0.4);
  placeVehicle(howard.car, clamp(howard.s, 0, TOTAL - 1), howard.d, 0);
  howard.man.rotation.y = -howard.lean * 0.9; howard.man.position.x = howard.car.userData.driver.x + howard.lean * 0.25;
  // lights follow you at night
  if (night) { let k = 0; const i0 = lampS.findIndex((s) => s > you.s - 40); for (let i = Math.max(0, i0); i < lampS.length && k < lampPool.length; i += 1) for (const side of [1, -1]) { if (k >= lampPool.length) break; const p = pose(lampS[i], side * (HALF - 0.4)); lampPool[k].position.set(p.x, 7.4, p.z); lampPool[k].intensity = 70; k++; } } else for (const l of lampPool) l.intensity = 0;
  // camera: chase cam (or the fight cam)
  if (run.mode === 'fight') fightUpdate(dt);
  else {
    const g = you.car, fwd = tmp.set(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)), back = RIDE.kind === 'semi' ? 22 : RIDE.kind === 'bike' ? 6.5 : 9, up = RIDE.kind === 'semi' ? 7 : 3.4;
    tmp2.copy(g.position).addScaledVector(fwd, -back); tmp2.y += up; if (run.mode === 'intro') { tmp2.copy(g.position).addScaledVector(fwd, 7).add(new THREE.Vector3(norAt(you.s).x * -5, 2.2, norAt(you.s).z * -5)); }
    camPos.lerp(tmp2, Math.min(1, dt * 4)); camera.position.copy(camPos); camLook.copy(g.position).addScaledVector(fwd, run.mode === 'intro' ? 0 : 8); camLook.y += 1.1; camera.lookAt(camLook);
    camera.fov = lerp(camera.fov, 62 + Math.abs(you.v) * 0.22, dt * 2); camera.updateProjectionMatrix();
  }
  sun.position.set(camera.position.x - 120, 260, camera.position.z + 80); sun.target.position.copy(you.car.position);
  // the people in the cars
  animateHuman(you.driverMan, dt, 0, 0); animateHuman(you.date, dt, 0, Math.min(1, run.swoon.swoon / 100)); animateHuman(howard.man, dt, 0, 0);
  // HUD
  if ((hudT -= dt) <= 0) {
    hudT = 0.1; const n = noteAt(you.s), ll = toLatLon(you.car.position.x, you.car.position.z), hll = toLatLon(howard.car.position.x, howard.car.position.z);
    $('pd-street').textContent = n.street; $('pd-note').textContent = n.note; $('pd-speed').textContent = `${Math.round(MPH(Math.abs(you.v)))} MPH`;
    $('pd-ll').textContent = `${ll[0].toFixed(5)}, ${ll[1].toFixed(5)}`;
    $('pd-howard').textContent = Math.abs(gap) < 12 ? 'HOWARD IS RIGHT BESIDE YOU' : gap < 0 ? `HOWARD ${Math.round(-gap / 0.3)} m BEHIND` : `HOWARD ${Math.round(gap / 0.3)} m AHEAD`;
    $('pd-swoon').style.width = `${run.swoon.swoon}%`; $('pd-swoonbox').classList.toggle('hot', run.swoon.swoon > 65);
    drawGPS(ll, hll);
  }
  renderer.render(scene, camera);
}
function arrive() {
  const leg = LEGS[run.leg], hGap = you.s - howard.s; run.stopT = 0; $('pd-park').hidden = true;
  const scenes = { paseo: ['Shrimp and wings from The Landing, eaten on the hood. Perfect.', 'This was a good call.'], plaza: ['A walk under the Plaza lights by the fountain, the boats out on Brush Creek.', 'It\'s so pretty this time of year.'], pnl: ['Power & Light. The screen, the crowd, the music.', 'Best night I\'ve had in a long time.'] }[leg.id];
  caption('EZ', `${leg.dest}. ${scenes[0]}`, 3600); setTimeout(() => caption(HER_NAME.toUpperCase(), scenes[1], 2600), 2400);
  rings[run.leg].r.visible = rings[run.leg].beam.visible = false;
  if (hGap < 90 && hGap > -20 && run.leg < 2) { setTimeout(() => startFight('Saw you pull in. Nice spot. I\'ll take it from here, and her too.'), 3800); run.leg++; setObjective(); return; }
  run.leg++; setObjective();
  if (run.leg >= LEGS.length) finish();
}
function finish() {
  run.mode = 'end'; const pay = datePay({ finished: true, fightsWon: run.fightsWon, peakSwoon: run.peak });
  const s = patchSave((v) => { v.afk = (v.afk ?? 250) + pay; const p = paseoOf(v); p.wins++; p.best = Math.max(p.best, pay); creditWorldJob(v, 'date'); });
  $('pd-end').hidden = false; $('pd-end-title').textContent = 'DATE NIGHT: COMPLETE';
  $('pd-end-text').textContent = `${HER_NAME} made it to Power & Light with you. Fights won: ${run.fightsWon}. Howard got her up to ${Math.round(run.peak)}%. +${pay} AFK (now ${s.afk}) · Prospect rep +160.`;
}
$('pd-again').addEventListener('click', () => location.reload());
ready = true; nightLights(); setObjective(); resize(); requestAnimationFrame(loop);
window.Paseo = { you, howard, run, start, startFight, toMansion, STOPS, TOTAL, F, get mansion() { return mansion; }, sky };
