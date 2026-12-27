/**
 * RIVER RUN — a top-of-the-line speedboat down the Missouri River, Kansas City to the Mississippi and on to
 * St. Louis, with your own lavish houseboat docked at every major river town. Stay on budget (fuel, slips,
 * repairs) and stay away from Howard's black boat. True GPS and real river miles the whole way.
 * Play credits (AFK) only.
 */
import { campaign, sign as campaignSign } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { RIVER, CURRENT, FUEL_PRICE, SLIP_FEE, COSTS, BUDGET, Boat, burnGph, GREAT_LOOP, loopBudget, MPH, FT } from './boat-core.js';
import { geo, toLonLat, fmtGPS } from './estates-data.js';
import { pbr } from './kc-kit.js';
import { createCopilot } from './ez-copilot.js';
import { createJukebox, pickFor } from './bb-music.js';
import { heistJob } from './heist-hook.js';
import { createKCSky } from './kc-sky.js';
import { createRecord } from './run-record.js';
import { createRiverLook } from './river-look.js';
const record = createRecord({ game: 'River Run', state: () => [boat, { phase: st.phase, cash: st.cash, rate: st.rate, auto: st.auto, crashCd: st.crashCd }], playing: () => st.phase === 'run' }); // counted time, full-state hash, SHA-256 seals
import('./riverboat-art.js').catch(() => {}); // photoreal plates: pure enhancement — they can never take the game down

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SAVE_KEY = 'bb-truth-ave-v1';
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } };
const patchSave = (fn) => { const v = loadSave(); fn(v); try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* */ } return v; };
const clamp = THREE.MathUtils.clamp, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a);
const money = (v) => (v < 0 ? '−$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US');
const toast = (msg, ms = 3800) => { const el = $('rr-toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms); };

/* ---------------- renderer ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('stage').append(renderer.domElement);
const scene = new THREE.Scene(), SKY = new THREE.Color(0xa8c6e2); scene.background = SKY; scene.fog = new THREE.Fog(SKY, 800, 9000);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.2, 60000);
const hemi = new THREE.HemisphereLight(0xe0eeff, 0x4a5a3a, 1.05); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d6, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 700 }); scene.add(sun, sun.target);
// A DPR cap alone still permits an 8.3 MP buffer on a 4K display.
// Budget only the main drawing buffer; keep the DOM HUD at native CSS resolution.
// Explicit ?quality=high retains the previous DPR ceiling.
function riverPixelRatio(width, height, dpr, quality, coarse) {
  const nativeRatio = Math.min(Number.isFinite(dpr) && dpr > 0 ? dpr : 1, 1.75);
  if (quality === 'high') return nativeRatio;
  const low = quality === 'low' || coarse;
  const pixels = low ? 921600 : 2073600;
  const ratio = Math.sqrt(pixels / (Math.max(1, width) * Math.max(1, height)));
  return Math.min(nativeRatio, low ? 1 : 1.75, ratio);
}
const resize = () => {
  const width = Math.max(1, innerWidth), height = Math.max(1, innerHeight);
  const ratio = riverPixelRatio(width, height, devicePixelRatio, params.get('quality'), matchMedia('(pointer: coarse)').matches);
  if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
};
addEventListener('resize', resize); resize();
function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; }
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };

/* ---------------- the river: a smooth channel through the real towns ---------------- */
const pts = RIVER.map(([lon, lat]) => { const p = geo(lon, lat); return new THREE.Vector3(p.x, 0, p.z); });
const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
const N = 12000, path = curve.getSpacedPoints(N), cum = [0];
for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + path[i].distanceTo(path[i - 1]));
const LEN = cum[N];
// river miles: interpolate the real mile markers along the channel
const markS = RIVER.map(([lon, lat]) => { const p = geo(lon, lat); let best = 0, d0 = 1e18; for (let i = 0; i <= N; i += 4) { const d = (path[i].x - p.x) ** 2 + (path[i].z - p.z) ** 2; if (d < d0) { d0 = d; best = cum[i]; } } return best; });
export function mileAt(s) { for (let k = 1; k < RIVER.length; k++) if (s <= markS[k]) { const f = (s - markS[k - 1]) / (markS[k] - markS[k - 1] || 1); return RIVER[k - 1][3] + (RIVER[k][3] - RIVER[k - 1][3]) * f; } return RIVER[RIVER.length - 1][3]; }
function at(s) { s = clamp(s, 0, LEN - 1); let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cum[m] <= s) lo = m; else hi = m - 1; } const a = path[lo], b = path[Math.min(N, lo + 1)], t = (s - cum[lo]) / ((cum[lo + 1] - cum[lo]) || 1); const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, hdg = Math.atan2(b.x - a.x, b.z - a.z); return { x, z, hdg, i: lo }; }
let hint = 0;
/** Arc length and signed lateral offset (+ = river right when facing downstream) of a point; searches near the last answer. */
function project(x, z) {
  let best = 1e18, bi = hint; const from = Math.max(0, hint - 400), to = Math.min(N - 1, hint + 400);
  for (let i = from; i <= to; i++) { const d = (path[i].x - x) ** 2 + (path[i].z - z) ** 2; if (d < best) { best = d; bi = i; } }
  if (bi === from || bi === to) for (let i = 0; i < N; i += 8) { const d = (path[i].x - x) ** 2 + (path[i].z - z) ** 2; if (d < best) { best = d; bi = i; } }
  hint = bi; const a = path[bi], b = path[Math.min(N, bi + 1)], hx = b.x - a.x, hz = b.z - a.z, l = Math.hypot(hx, hz) || 1;
  const t = clamp(((x - a.x) * hx + (z - a.z) * hz) / (l * l), 0, 1), s = cum[bi] + l * t, lat = ((x - a.x) * hz - (z - a.z) * hx) / l;
  return { s, lat, hdg: Math.atan2(hx, hz) };
}
const HALF = 140; // channel half-width (m)
const oldLook = [], cliffs = []; // the plain river, banks and trees: still built (they use up the same random numbers), hidden when river-look.js draws its own
// a sky to reflect: gradient dome baked into an environment map
{
  const skyScene = new THREE.Scene(), skyG = new THREE.SphereGeometry(100, 32, 16), cols = [];
  const top = new THREE.Color(0x5f8fc8), hor = new THREE.Color(0xd8e6f2), bot = new THREE.Color(0x6a6a52);
  for (let k = 0; k < skyG.attributes.position.count; k++) { const y = skyG.attributes.position.getY(k) / 100; const c = y > 0 ? hor.clone().lerp(top, Math.pow(y, 0.6)) : hor.clone().lerp(bot, Math.min(1, -y * 4)); cols.push(c.r, c.g, c.b); }
  skyG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  skyScene.add(new THREE.Mesh(skyG, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff4d8 })); sunDisc.position.set(30, 80, 40); skyScene.add(sunDisc);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(skyScene, 0.02).texture; pm.dispose();
}
// ripples: a tiling normal map from a sum of waves
const rippleTex = (() => {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S), h = new Float32Array(S * S);
  const W = Array.from({ length: 14 }, () => ({ kx: Math.round(rnd(-9, 9)), ky: Math.round(rnd(-9, 9)), a: rnd(0.3, 1), p: rnd(0, 6.3) }));
  for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) { let v = 0; for (const w of W) v += w.a * Math.sin((w.kx * xx + w.ky * yy) / S * 6.2832 + w.p) / (1 + Math.hypot(w.kx, w.ky) * 0.15); h[yy * S + xx] = v; }
  for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) { const dx = h[yy * S + (xx + 1) % S] - h[yy * S + (xx + S - 1) % S], dy = h[((yy + 1) % S) * S + xx] - h[((yy + S - 1) % S) * S + xx], n = Math.hypot(dx, dy, 1.2), o = (yy * S + xx) * 4; im.data[o] = 128 - dx / n * 127; im.data[o + 1] = 128 - dy / n * 127; im.data[o + 2] = 128 + 1.2 / n * 127; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
})();
{
  const pos = [], idx = [];
  for (let i = 0; i <= N; i += 2) { const a = path[i], b = path[Math.min(N, i + 1)], hx = b.x - a.x, hz = b.z - a.z, l = Math.hypot(hx, hz) || 1, nx = hz / l, nz = -hx / l; const w = HALF + 30; pos.push(a.x + nx * w, 0.05, a.z + nz * w, a.x - nx * w, 0.05, a.z - nz * w); }
  for (let k = 0; k < pos.length / 6 - 1; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  // the Big Muddy: brown, silty water with moving ripples (two scrolling normal maps) reflecting the sky
  const waterM = new THREE.MeshStandardMaterial({ color: 0x5e4a30, roughness: 0.3, metalness: 0, normalMap: rippleTex, normalScale: new THREE.Vector2(0.28, 0.28), envMapIntensity: 0.55 });
  const water = new THREE.Mesh(g, waterM); g.computeVertexNormals();
  const uv = []; for (let k = 0; k < pos.length / 3; k++) uv.push(pos[k * 3] / 22, pos[k * 3 + 2] / 22); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  water.receiveShadow = true; scene.add(water); oldLook.push(water);
}
// the floodplain: farm fields that follow you, sandy banks, cottonwoods, limestone bluffs, wing dikes
const farmTex = canvasTex(1024, 1024, (x, w, h) => { const C = ['#6f8f3a', '#8a7a3a', '#5d7a32', '#9a8a5a', '#4e6b2a', '#7f9a46']; x.fillStyle = '#6a8538'; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.fillStyle = C[i % C.length]; x.fillRect(Math.random() * w, Math.random() * h, 120 + Math.random() * 260, 120 + Math.random() * 260); } for (let i = 0; i < 20000; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [24, 24]);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.MeshStandardMaterial({ map: farmTex, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.4; ground.receiveShadow = true; scene.add(ground);
const sandM = new THREE.MeshStandardMaterial({ color: 0xbfa77a, roughness: 1 }), rockM = new THREE.MeshStandardMaterial({ color: 0x8a8578, roughness: 0.95 }); pbr(rockM, 'limestone', [2, 2], { metalness: 0, tint: 0x9a9484 });
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const dikes = [], bars = [];
{
  // banks: sand strips both sides
  const bankG = new THREE.BoxGeometry(1, 0.6, 1), bank = new THREE.InstancedMesh(bankG, sandM, Math.ceil(N / 6) * 2); let k = 0;
  for (let i = 0; i < N; i += 6) { const a = path[i], b = path[i + 6] || path[N], hx = b.x - a.x, hz = b.z - a.z, l = Math.hypot(hx, hz) || 1, h = Math.atan2(hx, hz); for (const sd of [-1, 1]) { m4.compose(V3(a.x + hz / l * (HALF + 40) * sd, -0.05, a.z - hx / l * (HALF + 40) * sd), q.setFromEuler(e.set(0, h, 0)), V3(26, 1, l + 2)); bank.setMatrixAt(k++, m4); } }
  bank.count = k; bank.receiveShadow = true; scene.add(bank); oldLook.push(bank);
  // cottonwoods and oaks lining both banks
  const tg = new THREE.SphereGeometry(1, 7, 5), trees = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: 0x3f5a2c, roughness: 1 }), 26000); k = 0;
  const trunkG = new THREE.CylinderGeometry(0.3, 0.45, 1, 5), trunks = new THREE.InstancedMesh(trunkG, M(0x4a3a28, { roughness: 1 }), 26000);
  for (let i = 0; i < N && k < 26000; i += 1) { if (Math.random() < 0.45) continue; const a = path[i], b = path[Math.min(N, i + 1)], hx = b.x - a.x, hz = b.z - a.z, l = Math.hypot(hx, hz) || 1, sd = Math.random() < 0.5 ? -1 : 1, off = HALF + 60 + Math.random() * 260; const x = a.x + hz / l * off * sd, z = a.z - hx / l * off * sd, hh = rnd(9, 22), r = rnd(4, 8); m4.compose(V3(x, hh, z), q.identity(), V3(r, hh * 0.45, r)); trees.setMatrixAt(k, m4); m4.compose(V3(x, hh * 0.35, z), q.identity(), V3(1, hh * 0.7, 1)); trunks.setMatrixAt(k, m4); k++; }
  trees.count = trunks.count = k; trees.castShadow = true; scene.add(trees, trunks); oldLook.push(trees, trunks);
  // limestone bluffs on the outside of bends, like Rocheport and Hermann
  const bluffs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), rockM, 600); k = 0;
  for (let i = 30; i < N - 30 && k < 600; i += 20) { const a = path[i], h1 = Math.atan2(path[i + 20].x - path[i].x, path[i + 20].z - path[i].z), h0 = Math.atan2(path[i].x - path[i - 20].x, path[i].z - path[i - 20].z), bend = wrap(h1 - h0); if (Math.abs(bend) < 0.08 || Math.random() < 0.3) continue; const sd = bend > 0 ? -1 : 1, hx = Math.sin(h1), hz = Math.cos(h1), off = HALF + 120, hh = rnd(30, 75); m4.compose(V3(a.x + hz * off * sd, hh / 2 - 2, a.z - hx * off * sd), q.setFromEuler(e.set(0, h1, 0)), V3(80, hh, rnd(60, 140))); bluffs.setMatrixAt(k++, m4); cliffs.push(m4.clone()); }
  bluffs.count = k; bluffs.castShadow = bluffs.receiveShadow = true; scene.add(bluffs); oldLook.push(bluffs);
  // wing dikes: rock jetties from alternating banks (they keep the channel deep — and wreck props)
  const dk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), rockM, 1200); k = 0;
  for (let s = 800; s < LEN - 2000 && k < 1200; s += rnd(500, 900)) { const p = at(s), sd = k % 2 ? 1 : -1, len = rnd(45, 75), nx = Math.cos(p.hdg), nz = -Math.sin(p.hdg); m4.compose(V3(p.x + nx * (HALF - len / 2) * sd, 0.2, p.z + nz * (HALF - len / 2) * sd), q.setFromEuler(e.set(0, p.hdg + Math.PI / 2 + 0.3 * sd, 0)), V3(len, 1.6, 6)); dk.setMatrixAt(k++, m4); dikes.push({ s, sd, len }); }
  dk.count = k; scene.add(dk); oldLook.push(dk);
  // sandbars on the inside of bends
  const sb = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), sandM, 300); k = 0;
  for (let i = 60; i < N - 60 && k < 300; i += 45) { const h1 = Math.atan2(path[i + 30].x - path[i].x, path[i + 30].z - path[i].z), h0 = Math.atan2(path[i].x - path[i - 30].x, path[i].z - path[i - 30].z), bend = wrap(h1 - h0); if (Math.abs(bend) < 0.1) continue; const sd = bend > 0 ? 1 : -1, len = rnd(120, 260), s = cum[i]; const p = at(s), nx = Math.cos(p.hdg), nz = -Math.sin(p.hdg); m4.compose(V3(p.x + nx * (HALF - 35) * sd, -0.2, p.z + nz * (HALF - 35) * sd), q.setFromEuler(e.set(0, p.hdg, 0)), V3(32, 0.6, len / 2)); sb.setMatrixAt(k++, m4); bars.push({ s, sd, len }); }
  sb.count = k; scene.add(sb); oldLook.push(sb);
}
/** Water depth (m) under a point given its arc length and lateral offset. */
function depthAt(s, lat) {
  let d = 9.5 * (1 - (lat / HALF) ** 2);
  for (const k of dikes) if (Math.abs(k.s - s) < 5 && lat * k.sd > HALF - k.len) d = 0.3;
  for (const b of bars) if (Math.abs(b.s - s) < b.len / 2 && lat * b.sd > HALF - 62) d = Math.min(d, 0.5);
  return d;
}

/* ---------------- river towns: marinas with your houseboats, skylines, the Capitol, the Arch ---------------- */
const glass = M(0x14202c, { metalness: 0.9, roughness: 0.08 }), white = M(0xf3f3f0, { roughness: 0.35 }), teak = M(0x8a5a32, { roughness: 0.6 }), gold = M(0xd4a54a, { metalness: 0.9, roughness: 0.25 });
function buildHouseboat(name) {
  const g = new THREE.Group();
  g.add(box(9, 1.6, 26, white, 0, 0.6, 0)); g.add(box(8.6, 3, 20, white, 0, 2.9, -1)); g.add(box(8.8, 0.25, 21, teak, 0, 1.45, -1));
  for (const sd of [-1, 1]) g.add(box(0.08, 2.2, 18, glass, sd * 4.32, 3, -1));
  g.add(box(7.6, 2.6, 13, white, 0, 5.7, -3)); for (const sd of [-1, 1]) g.add(box(0.08, 1.9, 12, glass, sd * 3.82, 5.8, -3));
  g.add(box(7.8, 0.2, 14, teak, 0, 7.1, -3)); const tub = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.8, 18), M(0x38bdf8, { roughness: 0.1, metalness: 0.2 })); tub.position.set(0, 7.5, 1.5); g.add(tub);
  g.add(box(8.8, 0.9, 0.08, glass, 0, 7.6, 3.6)); g.add(box(0.2, 0.2, 26, gold, 4.5, 1.5, 0)); g.add(box(0.2, 0.2, 26, gold, -4.5, 1.5, 0));
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(6, 1), new THREE.MeshBasicMaterial({ map: canvasTex(512, 86, (x, w, h) => { x.fillStyle = '#0b1220'; x.fillRect(0, 0, w, h); x.fillStyle = '#d4a54a'; x.font = 'bold 46px Georgia'; x.textAlign = 'center'; x.fillText(name, w / 2, 60); }) })); plate.position.set(0, 2.2, 13.05); g.add(plate);
  const lights = new THREE.PointLight(0xffd8a0, 0.8, 30); lights.position.set(0, 4, 0); g.add(lights);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); return g;
}
const towns = [];
RIVER.forEach(([lon, lat, name, mile, marina], idx) => {
  if (!name) return; const s = markS[idx], p = at(s), nx = Math.cos(p.hdg), nz = -Math.sin(p.hdg), sd = idx % 2 ? 1 : -1, t = { name, mile, s, marina, sd, lon, lat, plain: [] };
  const bx = p.x + nx * (HALF + 20) * sd, bz = p.z + nz * (HALF + 20) * sd; t.dock = { x: p.x + nx * (HALF - 30) * sd, z: p.z + nz * (HALF - 30) * sd };
  // the town on the bank
  const winTex = canvasTex(64, 128, (x, w, h) => { x.fillStyle = '#5b6470'; x.fillRect(0, 0, w, h); for (let yy = 4; yy < h; yy += 10) for (let xx = 4; xx < w; xx += 10) { x.fillStyle = Math.random() < 0.35 ? '#f3d38a' : '#2a313a'; x.fillRect(xx, yy, 6, 7); } });
  const big = /Kansas City|St\. Louis/.test(name), n = big ? 26 : 8;
  for (let k = 0; k < n; k++) { const hh = big ? rnd(20, 180) : rnd(8, 22), o = HALF + 200 + rnd(0, big ? 700 : 260), along = rnd(-500, 500); const b = box(rnd(18, 40), hh, rnd(18, 40), new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.6 }), p.x + nx * o * sd + Math.sin(p.hdg) * along, hh / 2, p.z + nz * o * sd + Math.cos(p.hdg) * along); scene.add(b); t.plain.push(b); }
  if (name === 'Jefferson City') { const dome = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0xd8d4c8)); const cx = p.x + nx * (HALF + 260) * sd, cz = p.z + nz * (HALF + 260) * sd; dome.position.set(cx, 52, cz); scene.add(dome); const hall = box(110, 52, 60, M(0xd8d4c8), cx, 26, cz); scene.add(hall); t.plain.push(dome, hall); }
  if (name.startsWith('St. Louis')) { const pts2 = []; for (let k = 0; k <= 60; k++) { const u = k / 60 * 2 - 1; pts2.push(V3(u * 96, 192 - 192 * (Math.cosh(u * 1.6) - 1) / (Math.cosh(1.6) - 1), 0)); } const arch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 80, 4.5, 8), M(0xd9dde2, { metalness: 0.95, roughness: 0.18 })); arch.position.set(p.x + nx * (HALF + 160) * sd, 0, p.z + nz * (HALF + 160) * sd); arch.rotation.y = p.hdg; scene.add(arch); t.arch = arch; }
  if (marina) {
    const dock = box(10, 1, 120, teak, 0, 0.5, 0); dock.position.set(bx - nx * 8 * sd, 0.4, bz - nz * 8 * sd); dock.rotation.y = p.hdg; scene.add(dock); t.plain.push(dock);
    const hb = buildHouseboat(`${name.split(' ·')[0].toUpperCase()} · YOURS`); hb.position.set(t.dock.x + nx * 8 * sd, 0, t.dock.z + nz * 8 * sd); hb.rotation.y = p.hdg; scene.add(hb); t.houseboat = hb;
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(26, 7), new THREE.MeshBasicMaterial({ map: canvasTex(768, 206, (x, w, h) => { x.fillStyle = '#0f5132'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = 'bold 64px Arial'; x.fillText(name.toUpperCase(), w / 2, 92); x.font = 'bold 44px Arial'; x.fillText(mile > 0 ? `MISSOURI RIVER · MILE ${mile}` : name.startsWith('St.') ? 'MISSISSIPPI RIVER · MILE 180' : 'MILE 0 · THE CONFLUENCE', w / 2, 160); }), side: THREE.DoubleSide }));
  sign.position.set(bx, 10, bz); sign.rotation.y = p.hdg + Math.PI; scene.add(sign);
  { const b = campaignSign({ kind: idx % 3 === 1 ? 'screen' : 'board', w: 22, up: 7, k: idx, both: true, reach: 700 }); b.position.set(bx + Math.sin(p.hdg) * 110, 0, bz + Math.cos(p.hdg) * 110); b.rotation.y = p.hdg + Math.PI + sd * 0.35; scene.add(b); campaign.camera = camera; } // a campaign board on the bank by each town
  towns.push(t);
});

/* ---------------- traffic: barge tows, drift logs, and Howard ---------------- */
function buildTow() {
  const g = new THREE.Group(), rust = M(0x6b3a22, { roughness: 0.85 });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) g.add(box(10.6, 3.6, 59, rust, (c - 0.5) * 10.8, 1.2, 30 + r * 60));
  g.add(box(10, 3, 22, white, 0, 1.5, -12)); g.add(box(8, 4, 8, white, 0, 5, -16)); g.add(box(6, 3, 5, white, 0, 8.5, -16)); g.add(box(6.2, 0.9, 5.2, glass, 0, 9, -16));
  for (const sd of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 4, 10), M(0x222222)); st.position.set(sd * 2, 11, -19); g.add(st); }
  return g;
}
const tows = Array.from({ length: 10 }, (_, k) => { const m = buildTow(); scene.add(m); return { m, s: rnd(4000, LEN - 4000), dir: k % 2 ? 1 : -1, lat: k % 2 ? -55 : 55, v: rnd(2.2, 3.4) }; });
const logG = new THREE.CylinderGeometry(0.35, 0.45, 9, 7); logG.rotateZ(Math.PI / 2);
const logs = Array.from({ length: 200 }, () => { const m = new THREE.Mesh(logG, M(0x4a3a28, { roughness: 1 })); scene.add(m); return { m, s: rnd(1000, LEN - 1000), lat: rnd(-HALF + 30, HALF - 30), yaw: rnd(0, 6) }; });
function buildHoward() {
  const g = new THREE.Group(), black = M(0x0a0a0c, { roughness: 0.4, metalness: 0.5 });
  const hull = new THREE.Mesh(new THREE.ConeGeometry(3, 18, 4), black); hull.rotation.x = Math.PI / 2; hull.scale.set(1, 1, 0.5); hull.position.y = 1; g.add(hull);
  g.add(box(4, 2.6, 6, black, 0, 3, 2)); const lamp = new THREE.PointLight(0xff2020, 3, 80); lamp.position.set(0, 6, 0); g.add(lamp);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3020 })); lantern.position.set(0, 6, 0); g.add(lantern);
  const name = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.4), new THREE.MeshBasicMaterial({ map: canvasTex(512, 90, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#c21'; x.font = 'bold 60px Georgia'; x.textAlign = 'center'; x.fillText('THE LEDGER', w / 2, 66); }), side: THREE.DoubleSide })); name.position.set(0, 2.6, -5.1); name.rotation.y = Math.PI; g.add(name);
  g.visible = false; return g;
}
const howard = { m: buildHoward(), on: false, x: 0, z: 0, hdg: 0, v: 0, near: 0, next: 150, t: 0 }; scene.add(howard.m);

/* ---------------- your boat ---------------- */
function buildBoat() {
  const g = new THREE.Group();
  const gel = M(0x0d2140, { metalness: 0.35, roughness: 0.16 });       // deep-navy gelcoat
  const deckM = M(0xf4f4f0, { roughness: 0.35 });
  const darkM = M(0x111318, { metalness: 0.4, roughness: 0.3 });
  // Lofted V-hull: real stations from transom to stem — no boxes.
  const ST = [ // [z, halfBeam, keelY, sheerY]
    [-6.5, 1.85, 0.55, 1.78], [-4, 1.96, 0.34, 1.82], [-1, 2.0, 0.3, 1.88], [2, 1.9, 0.44, 2.02],
    [4.5, 1.55, 0.8, 2.32], [6.0, 0.95, 1.25, 2.62], [6.8, 0.1, 1.72, 2.86]];
  const sec = (w, k, s) => [[-w, s], [-w * 0.97, s - 0.52], [-w * 0.74, k + 0.3], [-w * 0.26, k], [w * 0.26, k], [w * 0.74, k + 0.3], [w * 0.97, s - 0.52], [w, s]];
  const rings = ST.map(([z, w, k, s]) => sec(w, k, s).map(([x, y]) => [x, y, z]));
  const pos = [];
  const quad = (a, b, c, d) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); };
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < 7; k++) quad(rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1]);
  const t0 = rings[0]; for (let k = 1; k < 7; k++) pos.push(...t0[0], ...t0[k], ...t0[k + 1]); // transom cap
  const hullGeo = new THREE.BufferGeometry();
  hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hullGeo.computeVertexNormals();
  g.add(new THREE.Mesh(hullGeo, gel));
  // Crowned deck following the sheer line
  const dp = [];
  for (let i = 0; i < ST.length - 1; i++) {
    const [z0, w0, , s0] = ST[i], [z1, w1, , s1] = ST[i + 1];
    quad([-w0, s0 + 0.03, z0], [0, s0 + 0.16, z0], [0, s1 + 0.16, z1], [-w1, s1 + 0.03, z1]);
    quad([0, s0 + 0.16, z0], [w0, s0 + 0.03, z0], [w1, s1 + 0.03, z1], [0, s1 + 0.16, z1]);
  }
  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); deckGeo.computeVertexNormals();
  const dk = new THREE.Mesh(deckGeo, deckM); dk.material = deckM; g.add(dk);
  // Center console, windshield, leaning post, T-top on round legs
  g.add(box(1.9, 1.3, 1.7, deckM, 0, 2.55, 0.7));
  const ws = box(2.0, 0.8, 0.07, glass, 0, 3.55, 1.35); ws.rotation.x = -0.38; g.add(ws);
  g.add(box(1.7, 0.95, 0.55, darkM, 0, 2.4, -0.85));
  g.add(box(3.0, 0.1, 3.3, deckM, 0, 4.75, 0.25));
  for (const [x, z] of [[-1.35, 1.7], [1.35, 1.7], [-1.35, -1.2], [1.35, -1.2]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), M(0xc9ced4, { metalness: 0.9, roughness: 0.25 })); leg.position.set(x, 3.6, z); g.add(leg); }
  // Twin outboards: rounded cowlings, shafts, fins
  for (const sd of [-0.78, 0.78]) {
    const ob = new THREE.Group();
    const cow = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), darkM); cow.scale.set(0.78, 1.15, 0.95); cow.position.y = 2.15; ob.add(cow);
    ob.add(box(0.2, 1.25, 0.34, darkM, 0, 1.15, -0.05));
    ob.add(box(0.06, 0.5, 0.85, darkM, 0, 0.35, -0.25));
    ob.position.set(sd, 0, -6.85); g.add(ob);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const boatMesh = buildBoat(); scene.add(boatMesh);
// wake and spray
const WAKE = 500, wakeGeo = new THREE.BufferGeometry(), wakePos = new Float32Array(WAKE * 3).fill(9999), wakeLife = new Float32Array(WAKE); wakeGeo.setAttribute('position', new THREE.BufferAttribute(wakePos, 3));
const wake = new THREE.Points(wakeGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, transparent: true, opacity: 0.55, depthWrite: false })); scene.add(wake); oldLook.push(wake); let wakeI = 0;

/* ---------------- state ---------------- */
let boat = new Boat();
const st = { phase: 'menu', cash: BUDGET, view: 'chase', rate: 1, auto: false, t: 0, look: 0, said: {}, docked: null, nightsAt: {}, zone: {}, log: [], musicAt: null, lastS: 0, crashCd: 0 };
const keys = new Set();
const ez = createCopilot({ name: () => loadSave().callsign || null });
let jukebox = null;
const say = (text) => { ez.show(true); ez.say(text, {}, 0, true); };
function charge(amount, why) { st.cash -= amount; st.log.push(`${why}: ${money(-amount)}`); toast(`${why}: ${money(-amount)} · budget ${money(st.cash)}`, 4200); }

function startRun() {
  if (!jukebox) jukebox = createJukebox(); jukebox.warmUp();
  boat = new Boat(); const p = at(markS[0] + 120); boat.x = p.x; boat.z = p.z; boat.hdg = p.hdg; boat.fuel = 300;
  Object.assign(st, { phase: 'run', cash: BUDGET, rate: 1, auto: false, said: {}, docked: null, nightsAt: {}, zone: { 'Kansas City': true }, apLat: 0, log: [], musicAt: null, crashCd: 0, startT: st.t });
  howard.on = false; howard.next = 150; howard.m.visible = false; hint = 0;
  $('rr-menu').hidden = true; $('rr-hud').hidden = false; $('rr-end').hidden = true;
  toast('Kansas City, river mile 367. Downstream to St. Louis — W throttle, S back off, A/D steer, J autopilot. Budget: ' + money(BUDGET) + '.', 8000);
  say(`${ez.name}, the Big Muddy. Your houseboats are at every marina — green signs. Watch the wing dikes on the banks, the logs, the barge tows. And Howard runs a black boat on this river. Don't let him near you.`);
}
$('rr-go').addEventListener('click', startRun);

/* ---------------- input ---------------- */
addEventListener('keydown', (e) => {
  if (/INPUT|SELECT/.test(e.target.tagName)) return; keys.add(e.code); if (st.phase !== 'run') return;
  if (e.code === 'KeyJ') { st.auto = !st.auto; toast(st.auto ? 'Autopilot: holding the channel at 45 mph. [ ] for time.' : 'Autopilot off.', 2200); if (!st.auto) st.rate = 1; }
  if (e.code === 'KeyV') st.view = st.view === 'chase' ? 'helm' : st.view === 'helm' ? 'high' : 'chase';
  if (e.code === 'BracketRight' || e.code === 'Equal') { if (!st.auto) toast('Time speeds up on autopilot (J).', 1800); else { st.rate = Math.min(16, st.rate * 2); toast(`Time ×${st.rate}`, 900); } }
  if (e.code === 'BracketLeft' || e.code === 'Minus') { st.rate = Math.max(1, st.rate / 2); toast(`Time ×${st.rate}`, 900); }
  if (e.code === 'KeyE') boardHouseboat();
  if (e.code === 'KeyH') document.body.classList.toggle('rr-help');
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const touch = {}; document.querySelectorAll('[data-t]').forEach((b) => { const k = b.dataset.t; b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); touch[k] = true; }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { touch[k] = false; }); });
document.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => dispatchEvent(new KeyboardEvent('keydown', { code: b.dataset.k }))));
let drag = null; renderer.domElement.addEventListener('pointerdown', (ev) => { drag = ev.clientX; }); addEventListener('pointerup', () => { drag = null; }); addEventListener('pointermove', (ev) => { if (drag === null) return; st.look -= (ev.clientX - drag) * 0.005; drag = ev.clientX; });

/* ---------------- the houseboats ---------------- */
function nearMarina() { return towns.find((t) => t.marina && Math.hypot(t.dock.x - boat.x, t.dock.z - boat.z) < 70); }
function boardHouseboat() {
  const t = nearMarina(); if (!t) return; if (boat.mph > 4) { toast('Ease it in — under 4 mph to tie up.', 2000); return; }
  st.docked = t; boat.v = 0; st.auto = false; st.rate = 1; const need = Math.max(0, 300 - boat.fuel), last = t.name.startsWith('St. Louis');
  $('rr-hb-title').textContent = `${t.name.toUpperCase()} · YOUR HOUSEBOAT`;
  $('rr-hb-text').textContent = last ? 'The Arch over the bow, the city lit up on the levee. You made it down the Missouri and onto the Mississippi.' : `Three decks of teak and glass: the salon with the river through floor-to-ceiling windows, the galley, the master stateroom, the hot tub on the sun deck. Your slip is ${money(SLIP_FEE)} a night. The fuel dock sells at ${money(FUEL_PRICE)}/gal; you need ${Math.ceil(need)} gal to top off (${money(need * FUEL_PRICE)}).`;
  $('rr-hb').hidden = false; $('rr-fuel-btn').hidden = last || need < 1; $('rr-night-btn').hidden = last; $('rr-finish-btn').hidden = !last;
  if (last) return; say(`Welcome aboard, ${ez.name}. The hot tub's warm. The budget's watching.`);
}
$('rr-fuel-btn').addEventListener('click', () => { const need = Math.max(0, 300 - boat.fuel); charge(need * FUEL_PRICE, `Fuel at ${st.docked.name}`); boat.fuel = 300; $('rr-fuel-btn').hidden = true; });
$('rr-night-btn').addEventListener('click', () => { charge(SLIP_FEE, `A night aboard at ${st.docked.name}`); st.nightsAt[st.docked.name] = true; patchSave((s) => { s.riverRun = s.riverRun || {}; s.riverRun.lastTown = st.docked.name; }); toast('Slept like a stone. Sunrise on the river.', 3000); });
$('rr-leave-btn').addEventListener('click', () => { $('rr-hb').hidden = true; st.docked = null; });
$('rr-finish-btn').addEventListener('click', () => { $('rr-hb').hidden = true; end('arrive'); });

/* ---------------- the run ---------------- */
function runFrame(dt) {
  const steps = st.rate, h = dt;
  for (let i = 0; i < steps && st.phase === 'run'; i++) runStep(h);
  boatMesh.position.set(boat.x, 0.15 + boat.plane * 0.4 + Math.sin(st.t * 2) * 0.08 * (1 - boat.plane), boat.z);
  boatMesh.rotation.set(-boat.pitch, boat.hdg, boat.roll, 'YXZ');
  hud();
}
function runStep(dt) {
  if (st.docked) return;
  const pr = project(boat.x, boat.z), d = depthAt(pr.s, pr.lat);
  // W throttle · S back off · A/D steer (A turns left) · T/G trim out/in
  let inp = { throttle: (keys.has('KeyW') || keys.has('ArrowUp') || touch.gas ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') || touch.back ? 0.3 : 0), steer: (keys.has('KeyA') || keys.has('ArrowLeft') || touch.left ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') || touch.right ? 1 : 0), trimUp: keys.has('KeyT'), trimDown: keys.has('KeyG') };
  if (st.auto) {
    // the autopilot reads the water: it holds mid-channel and swings wide of drift logs it sees ahead
    let tl = 0; for (const l of logs) { const ds = l.s - pr.s; if (ds > 0 && ds < 320 && Math.abs(l.lat - st.apLat) < 12) { tl = l.lat > 0 ? l.lat - 22 : l.lat + 22; break; } }
    st.apLat += clamp(tl - st.apLat, -dt * 12, dt * 12);
    const a0 = at(pr.s + 120), ahead = { x: a0.x + Math.cos(a0.hdg) * st.apLat, z: a0.z - Math.sin(a0.hdg) * st.apLat }, want = Math.atan2(ahead.x - boat.x, ahead.z - boat.z); inp = { throttle: clamp(0.35 + (45 - boat.mph) * 0.06, 0.05, 1), steer: clamp(wrap(want - boat.hdg) * 2.5, -1, 1), trimUp: boat.trim < 0.3, trimDown: false }; const tn = nextTown(pr.s); if (tn && tn.s - pr.s < 900 && tn.marina && !st.said['ap' + tn.name]) { st.said['ap' + tn.name] = true; st.auto = false; st.rate = 1; toast(`Autopilot off: ${tn.name} marina ahead (no-wake zone).`, 3500); } }
  const flow = { x: Math.sin(pr.hdg) * CURRENT, z: Math.cos(pr.hdg) * CURRENT };
  boat.step(dt, inp, flow, d);
  st.crashCd = Math.max(0, st.crashCd - dt);
  // hazards
  if (st.crashCd <= 0) {
    if (d < 0.6 && boat.mph > 8) { const dike = dikes.some((k) => Math.abs(k.s - pr.s) < 6 && pr.lat * k.sd > HALF - k.len); if (dike) { charge(COSTS.dike, 'Hit a wing dike — new props and a lower unit'); boat.v = 0; say('Wing dike! Those rocks eat propellers.'); } else { charge(COSTS.sandbar, 'Ran up on a sandbar — towed off'); boat.v = 0; } st.crashCd = 4; boat.x -= Math.sin(pr.hdg) * 0 + Math.cos(pr.hdg) * Math.sign(pr.lat) * 25; boat.z += Math.sin(pr.hdg) * Math.sign(pr.lat) * 25; }
    if (Math.abs(pr.lat) > HALF + 25) { boat.v = 0; boat.x -= Math.cos(pr.hdg) * Math.sign(pr.lat) * 10; boat.z += Math.sin(pr.hdg) * Math.sign(pr.lat) * 10; }
    for (const l of logs) if (Math.hypot(l.m.position.x - boat.x, l.m.position.z - boat.z) < 4.5 && boat.mph > 15) { charge(COSTS.log, 'Hit a drift log — bent prop'); st.crashCd = 3; boat.v *= 0.3; l.s += 400; break; }
    for (const t of tows) if (Math.abs(t.s - pr.s) < 70 && Math.abs(t.lat - pr.lat) < 14) { charge(COSTS.barge, 'Collided with a barge tow — hull repair'); st.crashCd = 5; boat.v = 0; say('A barge tow! They can\'t stop, they can\'t swerve. Give them the river.'); break; }
  }
  // no-wake zones at the marinas: the Water Patrol writes tickets
  for (const t of towns) if (t.marina) { const dd = Math.hypot(t.dock.x - boat.x, t.dock.z - boat.z); if (dd < 400 && boat.mph > 8 && !st.zone[t.name]) { st.zone[t.name] = true; charge(COSTS.wake, `Water Patrol: wake in the ${t.name} no-wake zone`); } if (dd > 900) st.zone[t.name] = st.zone[t.name] && dd < 1500; }
  howardStep(dt, pr);
  // wake behind the outboards
  if (boat.mph > 6) for (let k = 0; k < 2; k++) { const i = wakeI++ % WAKE; wakePos[i * 3] = boat.x - Math.sin(boat.hdg) * 7 + rnd(-1.5, 1.5); wakePos[i * 3 + 1] = 0.3; wakePos[i * 3 + 2] = boat.z - Math.cos(boat.hdg) * 7 + rnd(-1.5, 1.5); wakeLife[i] = 6; }
  if (boat.fuel <= 0 && boat.mph < 1 && !st.said.dry) { st.said.dry = true; const tn = nextTown(pr.s) || towns[towns.length - 1]; charge(900, 'Out of fuel — a towboat hauled you in'); const tp = tn.dock; boat.x = tp.x - Math.sin(pr.hdg) * 60; boat.z = tp.z - Math.cos(pr.hdg) * 60; boat.fuel = 40; st.said.dry = false; }
  if (st.cash < 0) end('broke');
  st.lastS = pr.s;
}
function nextTown(s) { return towns.find((t) => t.s > s + 50) || null; }
function howardStep(dt, pr) {
  howard.t += dt;
  if (!howard.on) { howard.next -= dt; if (howard.next <= 0 && pr.s > 6000) { howard.on = true; const behind = at(pr.s - 700); howard.x = behind.x; howard.z = behind.z; howard.hdg = behind.hdg; howard.v = 8; howard.near = 0; howard.life = 90; howard.m.visible = true; toast('A black boat is coming up behind you. Red lantern. That\'s Howard.', 5000); say(`${ez.name}, that's Howard's boat. Full throttle — he can't run with us flat out.`); if (jukebox && !jukebox.off) jukebox.play('devilsRejects', 55); } return; }
  const dx = boat.x - howard.x, dz = boat.z - howard.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
  howard.hdg += clamp(wrap(want - howard.hdg), -dt * 0.9, dt * 0.9); howard.v += (29 - howard.v) * Math.min(1, dt * 0.25);
  howard.x += Math.sin(howard.hdg) * howard.v * dt; howard.z += Math.cos(howard.hdg) * howard.v * dt; howard.life -= dt;
  howard.m.position.set(howard.x, 0.3, howard.z); howard.m.rotation.y = howard.hdg;
  scene.fog.far = d < 600 ? 900 + d * 6 : 9000; scene.fog.near = d < 600 ? 80 : 800;
  howard.near = d < 35 ? howard.near + dt : Math.max(0, howard.near - dt);
  if (howard.near > 2) { const toll = Math.round(st.cash * COSTS.howard); charge(toll, 'Howard took his toll'); boat.v = 0; boat.throttle = 0; say('He touched the boat. Everything went cold. Go — go now.'); vanish(); }
  else if (d > 1600 || howard.life <= 0) { toast('The black boat is gone. The fog lifts.', 3500); vanish(); }
}
function vanish() { howard.on = false; howard.m.visible = false; howard.next = rnd(180, 320); scene.fog.near = 800; scene.fog.far = 9000; st.musicAt = null; }
function end(kind) {
  if (st.phase !== 'run') return; record.end(kind); st.phase = 'end'; jukebox?.stop(); ez.show(false);
  const miles = (boat.odo / 1609).toFixed(0), left = Math.max(0, st.cash), pay = kind === 'arrive' ? 300 + Math.round(left / 20) : 0;
  const v = patchSave((s) => { s.afk = (s.afk ?? 250) + pay; s.riverRun = s.riverRun || {}; s.riverRun.runs = (s.riverRun.runs || 0) + 1; if (kind === 'arrive') { s.riverRun.done = (s.riverRun.done || 0) + 1; s.riverRun.best = Math.max(s.riverRun.best || 0, left); } });
  $('rr-end-title').textContent = kind === 'arrive' ? 'ST. LOUIS — UNDER BUDGET' : 'OVER BUDGET';
  $('rr-end-text').textContent = kind === 'arrive' ? `Kansas City to the Arch: ${miles} miles on the Missouri and the Mississippi with ${money(left)} of your ${money(BUDGET)} budget left. +${pay} AFK (${v.afk.toLocaleString()} AFK). Costs: ${st.log.join(' · ') || 'none — a clean run'}.` : `The money ran out at river mile ${Math.round(mileAt(st.lastS))}. Costs: ${st.log.join(' · ')}.`;
  if (kind === 'arrive') { const hj = heistJob('captain'); if (hj) $('rr-end-text').textContent += ' ' + hj; }
  $('rr-end').hidden = false; $('rr-hud').hidden = true;
}
$('rr-again').addEventListener('click', () => { $('rr-end').hidden = true; $('rr-menu').hidden = false; st.phase = 'menu'; });

/* ---------------- HUD ---------------- */
function hud() {
  st.hudT = (st.hudT || 0) - 0.016; if (st.hudT > 0) return; st.hudT = 0.12;
  const pr = project(boat.x, boat.z), g = toLonLat(boat.x, boat.z), mile = mileAt(pr.s), tn = nextTown(pr.s), d = depthAt(pr.s, pr.lat);
  $('rr-mph').textContent = Math.round(boat.mph); $('rr-rpm').textContent = `${Math.round(boat.rpm)} rpm · trim ${Math.round(boat.trim * 100)}%`;
  $('rr-fuel').textContent = `FUEL ${Math.round(boat.fuel)} gal · ~${Math.round(boat.fuel / Math.max(1, burnGph(boat.mph, boat.throttle)) * Math.max(5, boat.mph))} mi`; $('rr-fuel').classList.toggle('low', boat.fuel < 60);
  $('rr-cash').textContent = `BUDGET ${money(st.cash)}`; $('rr-cash').classList.toggle('low', st.cash < 1500);
  $('rr-depth').textContent = `DEPTH ${(d * FT).toFixed(0)} ft`; $('rr-depth').classList.toggle('low', d < 2);
  $('rr-mile').textContent = mile >= 0 ? `MISSOURI RIVER · MILE ${mile.toFixed(1)}` : `MISSISSIPPI · ${(195 + mile).toFixed(1)} above the Ohio`;
  $('rr-gps').textContent = `GPS ${fmtGPS(g.lon, g.lat)} · current ${Math.round(CURRENT * MPH)} mph downstream${st.rate > 1 ? ` · ×${st.rate}` : ''}${st.auto ? ' · AUTOPILOT' : ''}`;
  $('rr-next').textContent = tn ? `${tn.marina ? '🏠 ' : ''}${tn.name}: ${((tn.s - pr.s) / 1609).toFixed(1)} mi` : '';
  $('rr-howard').hidden = !howard.on; if (howard.on) $('rr-howard').textContent = `⚠ HOWARD · ${Math.round(Math.hypot(howard.x - boat.x, howard.z - boat.z) * FT)} ft`;
  const m = nearMarina(); $('rr-prompt').hidden = !m || !!st.docked; if (m) $('rr-prompt').textContent = `E — tie up at your ${m.name.split(' ·')[0]} houseboat`;
  if (st.phase === 'run' && !st.docked && jukebox && !jukebox.off && !howard.on) { const place = g.lon < -93.5 ? 'kc' : g.lon < -92.3 ? 'como' : g.lon < -91.5 ? 'jc' : 'stl'; if (place !== st.musicAt) { st.musicAt = place; const a = jukebox.play(pickFor(place), 45); if (a) ez.dj(a.name); } }
}

/* ---------------- render ---------------- */
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; record.frame(raw, dt); st.t += dt; rippleTex.offset.set(st.t * 0.012, -st.t * 0.03);
  if (st.phase === 'run') runFrame(dt);
  // traffic
  for (const t of tows) { t.s += t.v * t.dir * dt * st.rate; if (t.s < 2000 || t.s > LEN - 2000) t.dir *= -1; const p = at(t.s), nx = Math.cos(p.hdg), nz = -Math.sin(p.hdg); t.m.position.set(p.x + nx * t.lat, 0, p.z + nz * t.lat); t.m.rotation.y = p.hdg + (t.dir < 0 ? Math.PI : 0); t.lat = t.dir > 0 ? -55 : 55; }
  for (const l of logs) { l.s += CURRENT * dt * st.rate; if (l.s > LEN - 500) l.s = 1000; const p = at(l.s), nx = Math.cos(p.hdg), nz = -Math.sin(p.hdg); l.m.position.set(p.x + nx * l.lat, 0.15, p.z + nz * l.lat); l.m.rotation.y = l.yaw + st.t * 0.05; }
  for (let i = 0; i < WAKE; i++) { if (wakeLife[i] <= 0) continue; wakeLife[i] -= dt; if (wakeLife[i] <= 0) wakePos[i * 3] = 9999; } wakeGeo.attributes.position.needsUpdate = true;
  // camera
  if (st.phase === 'menu') { const p = at(markS[0] + 300 + st.t * 6), a = st.t * 0.05; camera.position.set(p.x + Math.sin(a) * 260, 90, p.z + Math.cos(a) * 260); camera.lookAt(p.x, 0, p.z); }
  else if (st.view === 'helm') { camera.position.set(boat.x + Math.sin(boat.hdg) * 0.2, 3.6 + boat.plane * 0.4 - (look?.helmDrop ?? 0), boat.z + Math.cos(boat.hdg) * 0.2); camera.rotation.set(-boat.pitch * 0.5, boat.hdg + Math.PI + st.look, boat.roll * 0.5, 'YXZ'); }
  else { const hgt = st.view === 'high' ? 60 : 9, back = st.view === 'high' ? 70 : 24, h = boat.hdg + st.look; const tgt = new THREE.Vector3(boat.x - Math.sin(h) * back, hgt, boat.z - Math.cos(h) * back); if (camera.position.distanceTo(tgt) > 300) camera.position.copy(tgt); else camera.position.lerp(tgt, Math.min(1, dt * 3)); camera.lookAt(boat.x + Math.sin(boat.hdg) * 20, 2, boat.z + Math.cos(boat.hdg) * 20); }
  ground.position.set(Math.round(camera.position.x / 500) * 500, -0.4, Math.round(camera.position.z / 500) * 500);
  sun.position.set(camera.position.x + 150, 320, camera.position.z + 100); sun.target.position.set(boat.x, 0, boat.z);
  look?.update(dt, st.t, boat, kcSky.state, sun, st.phase === 'run', st.view);
  renderer.render(scene, camera);
}
const kcSky = createKCSky(THREE, { scene, camera, selfTick: true, fogDistance: false }); // real Kansas City time and weather (kc-sky.js)
window.__kcSky = kcSky;
// the river, boat and banks as they look (river-look.js). ?kit=off, ?quality=low, or anything going wrong in there: the plain look above.
let look = null;
if (params.get('kit') !== 'off' && params.get('quality') !== 'low') try { look = createRiverLook({ THREE, scene, camera, renderer, at, LEN, HALF, path, spacing: LEN / N, towns, tows, logs, dikes, bars, bluffs: cliffs, old: { hide: oldLook, ground }, howard: howard.m, boatMesh, small: matchMedia('(pointer: coarse)').matches, date: kcSky.state.label }); } catch (err) { console.warn('river kit left out:', err); look = null; }
requestAnimationFrame(loop);
// the Great Loop planner (menu)
{
  const b = loopBudget(), ul = $('rr-loop'); for (const l of GREAT_LOOP) { const li = document.createElement('li'); li.textContent = `${l.leg} · ~${l.mi} mi${l.locks ? ` · ${l.locks} locks` : ''}`; ul.append(li); }
  $('rr-loop-total').textContent = `About ${b.miles.toLocaleString()} miles and ~${b.locks} locks. A season at 1.6 mpg: fuel ${money(b.fuelCost)}, ${180} marina nights ${money(b.marina)}, maintenance ${money(b.maint)}, food ${money(b.food)} = ${money(b.total)} (plus nights at anchor, free). The Missouri River run is your on-ramp: Kansas City to the Mississippi.`;
  const best = loadSave().riverRun; $('rr-best').textContent = best ? `Your runs: ${best.done || 0} finished · best budget left ${money(best.best || 0)}.` : '';
}
window.RiverRun = { st, get boat() { return boat; }, keys, towns, tows, logs, howard, project, at, mileAt, LEN, startRun, end, boardHouseboat, get look() { return look; }, simulate(sec) { for (let i = 0; i < sec * 30 && st.phase === 'run'; i++) runStep(1 / 30); }, depthAt };
