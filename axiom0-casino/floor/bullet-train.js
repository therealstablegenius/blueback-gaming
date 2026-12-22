/**
 * SHOW-ME BULLET — a 600 mph train beside I-70, Kansas City ⇄ St. Louis, on true GPS over USGS aerial photos.
 * I-70 runs next to you with its cars, semis and buses, exit signs, towns, billboards and the two Missouri River
 * crossings. Watch the speed (over 600 for 4 seconds and the train leaves the rails), the heat (100% and it's over),
 * the curves (posted speeds ahead), and cows on the track. All-Missouri music on board.
 * Trivia every 30 seconds — Black history and Kansas City. Wrong answers make the train faster and hotter.
 * Ride with friends on one device (2–6 riders take turns) and with everyone online on the same clock.
 * Play credits (AFK) only.
 */
import * as THREE from './three.module.js';
import { Train, MPH, FT, V_DESIGN, OVERSPEED_S, QUESTIONS, QUIZ_MS, ANSWER_S, curveLimit, curveFatal, cowOutcome, quizSlot, nextRideQuestion, shuffled, HORN_RANGE, brakingDistance } from './bullet-train-core.js';
import { TrainCab } from './bullet-cab.js';
import { geo, toLonLat, fmtGPS, CITIES } from './estates-data.js';
import { I70_GPS, EXITS, STOPS, RIVERS, BILLBOARDS } from './i70-exits.js';
import { ImageryGround, IMAGERY_CREDIT } from './geo-tiles.js';
import { createCopilot } from './ez-copilot.js';
import { createQuizVoice } from './bullet-quiz-voice.js';
import { createJukebox } from './bb-music.js';
import { heistJob } from './heist-hook.js';
import { createKCSky } from './kc-sky.js';
import { buildAero, AERO_IDS } from './aero-vehicles.js';
import { createRecord } from './run-record.js';
const record = createRecord({ game: 'Show Me Bullet', state: () => [{ phase: st.phase, dir: st.dir, s: st.s, rate: st.rate, turn: st.turn, notch: st.notch, horned: st.horned, riders: st.riders.length }, tr], playing: () => st.phase === 'run' }); // counted time, full-state hash, SHA-256 seals

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SAVE_KEY = 'bb-truth-ave-v1';
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } };
const patchSave = (fn) => { const v = loadSave(); fn(v); try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* */ } return v; };
const clamp = THREE.MathUtils.clamp, rnd = (a, b) => a + Math.random() * (b - a), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const toast = (msg, ms = 3800) => { const el = $('bt-toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms); };

/* ---------------- renderer ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.shadowMap.enabled = true; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('stage').append(renderer.domElement);
const scene = new THREE.Scene(), SKY = new THREE.Color(0x9cc4e4); scene.background = SKY; scene.fog = new THREE.Fog(SKY, 1500, 22000);
const camera = new THREE.PerspectiveCamera(64, innerWidth / innerHeight, 0.1, 120000);
const cab = new TrainCab(); camera.add(cab.group);
scene.add(camera); scene.add(new THREE.HemisphereLight(0xdfeeff, 0x4a5a3a, 1.1));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 900 }); scene.add(sun, sun.target);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
{ // a sky to reflect off the glass and the steel
  const sk = new THREE.Scene(), g = new THREE.SphereGeometry(100, 32, 16), cols = [], top = new THREE.Color(0x5f8fc8), hor = new THREE.Color(0xdbe8f3), bot = new THREE.Color(0x6a6a52);
  for (let k = 0; k < g.attributes.position.count; k++) { const y = g.attributes.position.getY(k) / 100; const c = y > 0 ? hor.clone().lerp(top, Math.pow(y, 0.6)) : hor.clone().lerp(bot, Math.min(1, -y * 4)); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); sk.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(sk, 0.02).texture; pm.dispose();
}
function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; }
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();

/* ---------------- the ground: farmland under USGS aerial photos (flat, so the photos line up) ---------------- */
const farmTex = canvasTex(1024, 1024, (x, w, h) => { const C = ['#6f8f3a', '#8a7a3a', '#5d7a32', '#9a8a5a', '#4e6b2a', '#7f9a46']; x.fillStyle = '#6a8538'; x.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { x.fillStyle = C[i % C.length]; x.fillRect(Math.random() * w, Math.random() * h, 120 + Math.random() * 260, 120 + Math.random() * 260); } for (let i = 0; i < 20000; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [40, 40]);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), new THREE.MeshStandardMaterial({ map: farmTex, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.6; ground.receiveShadow = true; scene.add(ground);
const imagery = new ImageryGround(scene, { enabled: !params.has('noimagery'), terrain: null, fallback: null, anisotropy: renderer.capabilities.getMaxAnisotropy() });

/* ---------------- I-70 and the line beside it ---------------- */
// I-70 through its real anchor points (state line → downtown St. Louis), as a smooth centripetal spline
const ANCH = I70_GPS.slice(0, -1).map(([mile, lon, lat]) => ({ mile, ...geo(lon, lat) }));
const SUB = 240, road = [];
function cr(p0, p1, p2, p3, t) { const d = (p, r) => Math.pow(Math.hypot(r.x - p.x, r.z - p.z), 0.5) || 1e-6; const t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), tt = t1 + (t2 - t1) * t; const L = (A, B, ta, tb) => ({ x: ((tb - tt) * A.x + (tt - ta) * B.x) / (tb - ta), z: ((tb - tt) * A.z + (tt - ta) * B.z) / (tb - ta) }); const A1 = L(p0, p1, 0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3); return L(L(A1, A2, 0, t2), L(A2, A3, t1, t3), t1, t2); }
for (let i = 0; i < ANCH.length - 1; i++) { const p1 = ANCH[i], p2 = ANCH[i + 1], p0 = ANCH[i - 1] || { x: 2 * p1.x - p2.x, z: 2 * p1.z - p2.z }, p3 = ANCH[i + 2] || { x: 2 * p2.x - p1.x, z: 2 * p2.z - p1.z }; for (let k = 0; k < SUB; k++) road.push(cr(p0, p1, p2, p3, k / SUB)); }
road.push({ x: ANCH[ANCH.length - 1].x, z: ANCH[ANCH.length - 1].z });
const N = road.length, rcum = new Float64Array(N), hdg = new Float64Array(N), nx = new Float64Array(N), nz = new Float64Array(N);
for (let i = 1; i < N; i++) rcum[i] = rcum[i - 1] + Math.hypot(road[i].x - road[i - 1].x, road[i].z - road[i - 1].z);
for (let i = 0; i < N; i++) { const a = road[Math.max(0, i - 1)], b = road[Math.min(N - 1, i + 1)]; hdg[i] = Math.atan2(b.x - a.x, b.z - a.z); nx[i] = Math.cos(hdg[i]); nz[i] = -Math.sin(hdg[i]); } // n = left of eastbound = the north side
const OFF = 95; // the line runs 95 m north of the interstate
const track = road.map((p, i) => ({ x: p.x + nx[i] * OFF, z: p.z + nz[i] * OFF }));
const cum = new Float64Array(N); for (let i = 1; i < N; i++) cum[i] = cum[i - 1] + Math.hypot(track[i].x - track[i - 1].x, track[i].z - track[i - 1].z);
const LEN = cum[N - 1];
function idxAt(s, arr = cum) { s = clamp(s, 0, arr[N - 1]); let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (arr[m] <= s) lo = m; else hi = m - 1; } return lo; }
function trackAt(s) { const i = Math.min(N - 2, idxAt(s)), t = (s - cum[i]) / ((cum[i + 1] - cum[i]) || 1), a = track[i], b = track[i + 1]; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, h: Math.atan2(b.x - a.x, b.z - a.z), i }; }
function roadAt(s) { const i = Math.min(N - 2, idxAt(s, rcum)), t = (s - rcum[i]) / ((rcum[i + 1] - rcum[i]) || 1), a = road[i], b = road[i + 1]; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, h: Math.atan2(b.x - a.x, b.z - a.z), i }; }
// mile markers: the anchors carry the real I-70 mile, so any point along the line knows its mile
const mileAtIdx = (i) => { const k = Math.min(ANCH.length - 2, Math.floor(i / SUB)), f = (i - k * SUB) / SUB; return ANCH[k].mile + (ANCH[k + 1].mile - ANCH[k].mile) * f; };
const idxOfMile = (mile) => { for (let k = 0; k < ANCH.length - 1; k++) if (mile <= ANCH[k + 1].mile) return Math.round((k + (mile - ANCH[k].mile) / (ANCH[k + 1].mile - ANCH[k].mile)) * SUB); return N - 1; };
// curves: curvature over 600 m, the posted speed (the slowest within the next 1.5 km), and the speed that throws it off
const kapS = new Float32Array(N), kap = new Float32Array(N), limit = new Float32Array(N), fatal = new Float32Array(N);
for (let i = 0; i < N; i++) { let j = i; while (j < N - 1 && cum[j] - cum[i] < 600) j++; const dh = wrap(hdg[j] - hdg[i]); kapS[i] = dh / Math.max(1, cum[j] - cum[i]); kap[i] = Math.abs(kapS[i]); }
for (let i = 0; i < N; i++) { const k = Math.max(kap[i], kap[Math.max(0, i - 6)] || 0); fatal[i] = curveFatal(k); limit[i] = Math.min(V_DESIGN, Math.floor(curveLimit(k) * MPH / 10 + 1e-6) * 10 / MPH); }
const STATION = { kc: 900, stl: LEN - 900 }; // platform centres
function postedAt(s, dir) { let v = V_DESIGN; const i0 = idxAt(s); for (let i = i0; i >= 0 && i < N && Math.abs(cum[i] - s) < 1500; i += dir) v = Math.min(v, limit[i]); return v; }
function nextCurve(s, dir, range = 16000) { const i0 = idxAt(s); for (let i = i0; i >= 0 && i < N && Math.abs(cum[i] - s) < range; i += dir * 4) if (limit[i] < V_DESIGN - 1) { let lo = limit[i], j = i; while (j >= 0 && j < N && limit[j] < V_DESIGN - 1) { lo = Math.min(lo, limit[j]); j += dir * 4; } return { d: Math.abs(cum[i] - s), v: lo }; } return null; }

// ribbons
function ribbon(pts, left, right, y, mat, step = 2, vScale = 1, arr = cum) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i < N; i += step) { const p = pts[i]; pos.push(p.x + nx[i] * left, y, p.z + nz[i] * left, p.x + nx[i] * right, y, p.z + nz[i] * right); uv.push(0, arr[i] / vScale, 1, arr[i] / vScale); }
  for (let k = 0; k < pos.length / 6 - 1; k++) { const a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
}
// I-70: two carriageways of two lanes, shoulders and a grass median
const laneTex = canvasTex(256, 512, (x, w, h) => { x.fillStyle = '#3a3c3f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } x.fillStyle = '#f2f2ee'; x.fillRect(8, 0, 6, h); x.fillRect(w - 14, 0, 6, h); x.fillStyle = '#f5c518'; x.fillRect(w - 14, 0, 6, h); x.fillStyle = '#f2f2ee'; x.fillRect(w / 2 - 3, 0, 6, h * 0.35); });
const laneTexR = laneTex.clone(); laneTexR.needsUpdate = true; laneTexR.repeat.set(-1, 1);
ribbon(road, -6, -18, 0.06, new THREE.MeshStandardMaterial({ map: laneTex, roughness: 0.9 }), 2, 24, rcum);
ribbon(road, 6, 18, 0.06, new THREE.MeshStandardMaterial({ map: laneTexR, roughness: 0.9 }), 2, 24, rcum);
ribbon(road, -6, 6, 0.03, new THREE.MeshStandardMaterial({ color: 0x5d7136, roughness: 1 }), 4, 30, rcum);
// the line: a ballast embankment with a concrete slab track
const slabTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#9a958a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); } x.fillStyle = '#b8b2a6'; x.fillRect(40, 0, 176, h); for (let y = 0; y < h; y += 32) { x.fillStyle = '#8f8a80'; x.fillRect(40, y, 176, 4); } x.fillStyle = '#5d6166'; x.fillRect(78, 0, 10, h); x.fillRect(168, 0, 10, h); x.fillStyle = '#d8dde2'; x.fillRect(80, 0, 5, h); x.fillRect(170, 0, 5, h); });
ribbon(track, -5, 5, 1.6, new THREE.MeshStandardMaterial({ map: slabTex, roughness: 0.6, metalness: 0.15 }), 1, 8);
ribbon(track, -10, 10, 0.25, new THREE.MeshStandardMaterial({ color: 0x8a7f6c, roughness: 1 }), 2, 10);
{ // embankment sides
  for (const [a, b] of [[-5, -10], [5, 10]]) { const pos = [], idx = []; for (let i = 0; i < N; i += 2) { const p = track[i]; pos.push(p.x + nx[i] * a, 1.6, p.z + nz[i] * a, p.x + nx[i] * b, 0.25, p.z + nz[i] * b); } for (let k = 0; k < pos.length / 6 - 1; k++) { const o = k * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x7d7262, roughness: 1, side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m); }
}
// rivers: the two Missouri River crossings (water and a truss bridge)
for (const r of RIVERS) { const i = idxOfMile(r.mile), p = track[i], h = hdg[i], w = r.width * 1609; const water = new THREE.Mesh(new THREE.PlaneGeometry(w, 9000), new THREE.MeshStandardMaterial({ color: 0x5e4a30, roughness: 0.25, envMapIntensity: 0.6 })); water.rotation.set(-Math.PI / 2, 0, h + Math.PI / 2, 'YXZ'); water.rotation.order = 'YXZ'; water.rotation.set(-Math.PI / 2, h, 0); water.position.set((p.x + road[i].x) / 2, 0.02, (p.z + road[i].z) / 2); scene.add(water);
  const g = new THREE.Group(), steel = M(0x5a6e7c, { metalness: 0.7, roughness: 0.35 }); for (const sd of [-1, 1]) { g.add(box(0.6, 0.6, w, steel, sd * 5.5, 8, 0)); g.add(box(0.6, 0.6, w, steel, sd * 5.5, 1.4, 0)); for (let z = -w / 2; z <= w / 2; z += 30) { const d = box(0.4, 9, 0.4, steel, sd * 5.5, 4.7, z); d.rotation.x = (Math.floor(z / 30) % 2 ? 0.6 : -0.6); g.add(d); } } g.position.set(p.x, 0, p.z); g.rotation.y = h; scene.add(g); }
// exit signs, mile markers, billboards
const signTex = (lines, bg = '#0f5132') => canvasTex(512, 200, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#fff'; x.textAlign = 'center'; lines.forEach((l, k) => { x.font = `bold ${k ? 40 : 52}px Arial`; x.fillText(l, w / 2, 70 + k * 64); }); });
const signs = [];
function addSign(i, side, lines, opts = {}) { const p = road[i], h = hdg[i], o = side * (opts.off || 24); const m = new THREE.Mesh(new THREE.PlaneGeometry(opts.w || 12, opts.h || 4.7), new THREE.MeshStandardMaterial({ map: signTex(lines, opts.bg), roughness: 0.6, side: THREE.DoubleSide })); m.position.set(p.x + nx[i] * o, opts.y || 7, p.z + nz[i] * o); m.rotation.y = h + Math.PI; const post = box(0.4, opts.y || 7, 0.4, M(0x777777), m.position.x, (opts.y || 7) / 2, m.position.z); scene.add(m, post); signs.push(m); }
for (const [mile, ex, dest] of EXITS) { const i = idxOfMile(mile); if (i > 0 && i < N - 1) addSign(Math.max(0, i - 18), 1, [`EXIT ${ex}`, String(dest).toUpperCase().slice(0, 22)]); }
for (let mi = 10; mi < 250; mi += 10) addSign(idxOfMile(mi), 1, [`MILE ${mi}`], { w: 3, h: 2.4, y: 2.6, off: 20, bg: '#14532d' });
BILLBOARDS.forEach((b, k) => { const i = idxOfMile(9 + k * 20); const words = b.split(' · '); addSign(i, -1, [words[0], words.slice(1).join(' · ')].filter(Boolean), { w: 28, h: 9, y: 11, off: 40, bg: k % 2 ? '#1e293b' : '#7c2d12' }); });
// towns along the interstate, the Kansas City and St. Louis skylines, and the Arch
const winTex = canvasTex(64, 128, (x, w, h) => { x.fillStyle = '#5b6470'; x.fillRect(0, 0, w, h); for (let yy = 4; yy < h; yy += 10) for (let xx = 4; xx < w; xx += 10) { x.fillStyle = Math.random() < 0.35 ? '#f3d38a' : '#2a313a'; x.fillRect(xx, yy, 6, 7); } });
const bldM = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.6 });
function town(i, n, tall, spread) { for (let k = 0; k < n; k++) { const side = Math.random() < 0.5 ? -1 : 1, o = side * rnd(220, 220 + spread), along = rnd(-spread, spread), j = clamp(i + Math.round(along / 25), 0, N - 1), p = road[j], hh = rnd(8, tall); scene.add(box(rnd(16, 40), hh, rnd(16, 40), bldM, p.x + nx[j] * o, hh / 2, p.z + nz[j] * o)); } }
for (const st of STOPS) { const big = st.city === 'kc' || st.city === 'stl'; town(idxOfMile(st.mile), big ? 14 : 7, big ? 140 : 18, big ? 900 : 350); }
town(idxOfMile(2), 30, 190, 1400); town(idxOfMile(248), 30, 180, 1400);
{ const a = geo(-90.1848, 38.6247), pts = []; for (let k = 0; k <= 60; k++) { const u = k / 60 * 2 - 1; pts.push(V3(u * 96, 192 - 192 * (Math.cosh(u * 1.6) - 1) / (Math.cosh(1.6) - 1), 0)); } const arch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 4.5, 8), M(0xd9dde2, { metalness: 0.95, roughness: 0.18 })); arch.position.set(a.x, 0, a.z); arch.rotation.y = 0.35; scene.add(arch); }
// stations at both ends
function station(s, name) { const p = trackAt(s), g = new THREE.Group(), conc = M(0xcfcac0), glass = M(0x9fc3d6, { metalness: 0.6, roughness: 0.1, transparent: true, opacity: 0.5 });
  for (const sd of [-1, 1]) { g.add(box(5, 1.4, 420, conc, sd * 8, 1.3, 0)); g.add(box(0.4, 6, 420, M(0x3a4a5a, { metalness: 0.6 }), sd * 10.5, 4.6, 0)); }
  g.add(box(26, 0.5, 440, glass, 0, 9, 0)); for (let z = -200; z <= 200; z += 40) for (const sd of [-1, 1]) g.add(box(0.5, 8, 0.5, M(0x3a4a5a, { metalness: 0.6 }), sd * 12, 5, z));
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(22, 3), new THREE.MeshBasicMaterial({ map: signTex([name], '#0b1a2e'), side: THREE.DoubleSide })); sg.position.set(0, 11, 0); sg.rotation.y = Math.PI / 2; g.add(sg);
  g.position.set(p.x, 0, p.z); g.rotation.y = p.h; scene.add(g); }
station(STATION.kc, 'KANSAS CITY · UNION STATION'); station(STATION.stl, 'ST. LOUIS · GATEWAY STATION');
// buffer stops at the ends of the line
for (const s of [40, LEN - 40]) { const p = trackAt(s); const b = box(6, 2.4, 2, M(0xd12f2f), p.x, 2.6, p.z); b.rotation.y = p.h; scene.add(b); }

/* ---------------- things that stream past: poles, fence, trees, cows, traffic ---------------- */
const POLES = 220, poleM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 9, 0.35), M(0x8a8f96, { metalness: 0.6 }), POLES), armM = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 0.25, 0.25), M(0x8a8f96, { metalness: 0.6 }), POLES);
const wireM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 1), M(0x222222), POLES);
const TREES = 1400, treeM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), M(0x3f5a2c, { roughness: 1 }), TREES), trunkM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.45, 1, 5), M(0x4a3a28), TREES);
const FENCE = 400, fenceM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 1.4, 0.15), M(0x6b5a44), FENCE);
treeM.castShadow = true; scene.add(poleM, armM, wireM, treeM, trunkM, fenceM);
const treeSeed = Array.from({ length: TREES }, () => ({ o: (Math.random() < 0.5 ? -1 : 1) * rnd(140, 900), h: rnd(8, 20), r: rnd(3.5, 7), k: Math.random() }));
function streamDecor(s) {
  const base = Math.floor(s / 50) * 50;
  for (let k = 0; k < POLES; k++) { const ss = base + (k - 40) * 50, p = trackAt(ss), i = p.i; const x = p.x + nx[i] * 6.5, z = p.z + nz[i] * 6.5; m4.compose(V3(x, 5.5, z), q.setFromEuler(eu.set(0, p.h, 0)), V3(1, 1, 1)); poleM.setMatrixAt(k, m4); m4.compose(V3(p.x + nx[i] * 4, 9.6, p.z + nz[i] * 4), q, V3(1, 1, 1)); armM.setMatrixAt(k, m4); m4.compose(V3(p.x, 9.4, p.z + 0), q, V3(1, 1, 50)); wireM.setMatrixAt(k, m4); }
  for (let k = 0; k < FENCE; k++) { const ss = base + (k / 2 - 40) * 25, p = trackAt(ss), sd = k % 2 ? 1 : -1; m4.compose(V3(p.x + nx[p.i] * 14 * sd, 0.7, p.z + nz[p.i] * 14 * sd), q.identity(), V3(1, 1, 1)); fenceM.setMatrixAt(k, m4); }
  const tb = Math.floor(s / 40) * 40;
  for (let k = 0; k < TREES; k++) { const t = treeSeed[k], ss = tb + ((k * 37) % TREES - 300) * 6 + t.k * 30, p = trackAt(ss), i = p.i, x = p.x + nx[i] * t.o, z = p.z + nz[i] * t.o; const rd = (x - road[i].x) * nx[i] + (z - road[i].z) * nz[i]; const hide = Math.abs(rd) < 30; m4.compose(V3(x, hide ? -50 : t.h, z), q.identity(), V3(t.r, t.h * 0.45, t.r)); treeM.setMatrixAt(k, m4); m4.compose(V3(x, hide ? -50 : t.h * 0.35, z), q.identity(), V3(1, t.h * 0.7, 1)); trunkM.setMatrixAt(k, m4); }
  for (const im of [poleM, armM, wireM, fenceM, treeM, trunkM]) im.instanceMatrix.needsUpdate = true;
}
// cows: Black Angus and Herefords in the pastures, and now and then one on the track
function buildCow(color = 0x1a1a1a) { const g = new THREE.Group(), hide = M(color, { roughness: 0.9 }); g.add(box(0.9, 0.9, 2.1, hide, 0, 1.15, 0)); g.add(box(0.5, 0.5, 0.65, hide, 0, 1.45, 1.3)); g.add(box(0.5, 0.2, 0.3, M(0xd9b8a0), 0, 1.3, 1.62)); for (const [x, z] of [[-0.3, 0.75], [0.3, 0.75], [-0.3, -0.75], [0.3, -0.75]]) g.add(box(0.2, 0.75, 0.2, hide, x, 0.37, z)); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g; }
const herd = Array.from({ length: 60 }, (_, k) => { const c = buildCow(k % 3 ? 0x1a1a1a : 0x7a3a1c); scene.add(c); return { m: c, o: (Math.random() < 0.5 ? -1 : 1) * rnd(60, 400), ds: rnd(-3000, 6000), yaw: rnd(0, 6.3) }; });
const trackCow = buildCow(0x1a1a1a); trackCow.visible = false; scene.add(trackCow);
// I-70 traffic: cars, semis and buses in both directions
const CAR_COLORS = [0xb91c1c, 0xf5f5f4, 0x1e293b, 0x64748b, 0x0f766e, 0x1d4ed8, 0x111111, 0xa16207, 0x9ca3af];
function buildVehicle(type) {
  const g = new THREE.Group(), glass = M(0x14202c, { metalness: 0.8, roughness: 0.1 }), tire = M(0x111111);
  if (type === 'car') { const c = M(CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)], { metalness: 0.6, roughness: 0.3 }); g.add(box(1.8, 0.8, 4.5, c, 0, 0.75, 0)); g.add(box(1.6, 0.6, 2.4, glass, 0, 1.45, -0.2)); }
  else if (type === 'semi') { const c = M(CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)], { metalness: 0.5, roughness: 0.35 }); g.add(box(2.5, 2.9, 3, c, 0, 1.9, 7.2)); g.add(box(2.4, 1, 0.1, glass, 0, 2.6, 8.72)); g.add(box(2.6, 3.4, 14.6, M(0xe5e7eb, { roughness: 0.5 }), 0, 2.25, -2)); }
  else { const c = M(Math.random() < 0.5 ? 0x1d4ed8 : 0xf8fafc, { metalness: 0.4, roughness: 0.35 }); g.add(box(2.55, 3.3, 13.5, c, 0, 2.05, 0)); g.add(box(2.58, 1, 12, glass, 0, 2.6, 0)); }
  const L = type === 'car' ? 1.4 : type === 'semi' ? 7 : 5.5; for (const z of [-L, L]) for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), tire); w.rotation.z = Math.PI / 2; w.position.set(sd * 1.1, 0.45, z); g.add(w); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}
const traffic = Array.from({ length: 70 }, (_, k) => { const type = k % 7 === 0 ? 'bus' : k % 3 === 0 ? 'semi' : 'car', m = k % 14 === 1 ? buildAero(AERO_IDS[(k - 1) / 14]) : buildVehicle(type); scene.add(m); const dir = k % 2 ? 1 : -1; return { m, type, dir, lane: rnd(0, 1) < 0.5 ? 0 : 1, s: 0, v: (type === 'car' ? rnd(68, 80) : rnd(62, 70)) / MPH, init: false }; });
function streamTraffic(dt, rs) {
  for (const c of traffic) {
    if (!c.init || Math.abs(c.s - rs) > 5000) { c.s = rs + rnd(-1500, 5000); c.init = true; }
    c.s = clamp(c.s + c.v * c.dir * dt, 10, LEN - 10); const p = roadAt(c.s), i = p.i, off = c.dir > 0 ? -(9 + c.lane * 4.5) : 9 + c.lane * 4.5;
    c.m.position.set(p.x + nx[i] * off, 0.06, p.z + nz[i] * off); c.m.rotation.y = c.dir > 0 ? p.h : p.h + Math.PI;
  }
}

/* ---------------- the train ---------------- */
const CARS = 8, CAR_L = 25.5, train = new THREE.Group(), cars = [];
{
  const body = M(0xf4f4f2, { metalness: 0.35, roughness: 0.22 }), navy = M(0x0b1a2e, { metalness: 0.5, roughness: 0.25 }), gold = M(0xd4a54a, { metalness: 0.9, roughness: 0.25 }), glass = M(0x0c1620, { metalness: 0.9, roughness: 0.06 });
  for (let c = 0; c < CARS; c++) {
    const g = new THREE.Group(), lead = c === 0, tail = c === CARS - 1;
    const shell = new THREE.Mesh(new THREE.CapsuleGeometry(1.75, CAR_L - 3.6, 6, 16), body); shell.rotation.x = Math.PI / 2; shell.scale.set(1, 1, 1.05); shell.position.y = 2.75; g.add(shell);
    g.add(box(3.52, 0.85, CAR_L - 3, navy, 0, 2.9, 0)); g.add(box(3.54, 0.55, CAR_L - 3.4, glass, 0, 3.05, 0)); g.add(box(3.56, 0.14, CAR_L - 2.5, gold, 0, 2.35, 0)); g.add(box(3.3, 0.7, CAR_L - 2, M(0x2b2f35, { roughness: 0.6 }), 0, 1.25, 0));
    if (lead || tail) { const nose = new THREE.Mesh(new THREE.ConeGeometry(1.75, 13, 20, 1), body); nose.rotation.x = lead ? Math.PI / 2 : -Math.PI / 2; nose.scale.set(1, 1, 0.62); nose.position.set(0, 2.45, (lead ? 1 : -1) * (CAR_L / 2 + 5)); g.add(nose);
      const wind = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5, 20, 1, true, 0, Math.PI), glass); wind.rotation.set(lead ? Math.PI / 2 : -Math.PI / 2, 0, Math.PI); wind.position.set(0, 3.2, (lead ? 1 : -1) * (CAR_L / 2 + 1.2)); g.add(wind);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshBasicMaterial({ color: lead ? 0xfff6d8 : 0xff2020 })); lamp.position.set(0, 1.9, (lead ? 1 : -1) * (CAR_L / 2 + 9.5)); g.add(lamp); }
    if (c === 1) { const tag = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.9), new THREE.MeshBasicMaterial({ map: signTex(['SHOW-ME BULLET · BLUEBACK'], '#0b1a2e'), transparent: true })); for (const sd of [-1, 1]) { const t = tag.clone(); t.position.set(sd * 1.82, 2.0, 0); t.rotation.y = sd * Math.PI / 2; g.add(t); } }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(g); cars.push(g);
  }
  const head = new THREE.PointLight(0xfff0c0, 0, 300); scene.add(head); train.userData.head = head;
}
function placeTrain(s, dir, t = 0) {
  for (let c = 0; c < CARS; c++) { const cs = s - dir * c * (CAR_L + 0.8), p = trackAt(cs); const car = cars[c]; if (st.derail) continue; car.position.set(p.x, 0.15 + Math.sin(t * 9 + c) * 0.012, p.z); car.rotation.set(0, dir > 0 ? p.h : p.h + Math.PI, Math.sin(t * 3 + c) * 0.004); }
}

/* ---------------- sound: motors whine with speed, the wind roars, the horn ---------------- */
const audio = { ac: null };
function audioOn() {
  if (audio.ac) return; try {
    const ac = new AudioContext(), master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
    const whine = ac.createOscillator(); whine.type = 'sawtooth'; const wg = ac.createGain(); wg.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; whine.connect(lp).connect(wg).connect(master); whine.start();
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const wind = ac.createBufferSource(); wind.buffer = buf; wind.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.6; const ng = ac.createGain(); ng.gain.value = 0; wind.connect(bp).connect(ng).connect(master); wind.start();
    // sleeper-pass rhythm: a soft pulse at v / 0.60 m
    const tick = ac.createOscillator(); tick.type = 'square'; const tlp = ac.createBiquadFilter(); tlp.type = 'lowpass'; tlp.frequency.value = 220; const tg = ac.createGain(); tg.gain.value = 0; tick.connect(tlp).connect(tg).connect(master); tick.start();
    Object.assign(audio, { ac, master, whine, wg, wind: ng, bp, tick, tg });
  } catch { audio.ac = null; }
}
function audioFrame() { if (!audio.ac) return; const r = tr.v / V_DESIGN, now = audio.ac.currentTime, kmh = tr.v * 3.6, bed = quizVoice.active ? .22 : 1;
  // traction inverter: asynchronous PWM steps through gears up to 90 km/h, then rises smoothly with speed
  const fw = kmh < 90 ? 260 + Math.floor(kmh / 15) * 110 + (kmh % 15) * 9 : 90 + 900 * r * (0.6 + 0.4 * tr.throttle); audio.whine.frequency.setTargetAtTime(fw, now, kmh < 90 ? 0.03 : 0.2);
  if (audio.tick) { audio.tick.frequency.setTargetAtTime(Math.max(1, tr.v / 0.6), now, 0.1); audio.tg.gain.setTargetAtTime(st.phase === 'run' && tr.v > 1 ? 0.025 * Math.min(1, r * 3) * bed : 0, now, 0.3); } audio.wg.gain.setTargetAtTime(st.phase === 'run' ? (0.03 + 0.05 * tr.throttle) * bed : 0, now, 0.3); audio.wind.gain.setTargetAtTime(st.phase === 'run' ? 0.25 * r * r * (st.view === 'cab' ? 0.5 : 1) * bed : 0, now, 0.4); audio.bp.frequency.setTargetAtTime(300 + 900 * r, now, 0.3); }
function horn() { if (!audio.ac) return; const ac = audio.ac, t = ac.currentTime, g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.05); g.gain.setValueAtTime(0.22, t + 1.1); g.gain.linearRampToValueAtTime(0, t + 1.3); g.connect(audio.master); for (const f of [311, 370, 466]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + 1.35); } }
function chime(ok) { if (!audio.ac) return; const ac = audio.ac, t = ac.currentTime; (ok ? [660, 880] : [330, 247]).forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.15, t + k * 0.14); g.gain.exponentialRampToValueAtTime(0.001, t + k * 0.14 + 0.35); o.connect(g).connect(audio.master); o.start(t + k * 0.14); o.stop(t + k * 0.14 + 0.4); }); }

/* ---------------- state ---------------- */
let tr = new Train();
const st = { phase: 'menu', dir: 1, s: STATION.kc, view: 'cab', rate: 1, t: 0, riders: [], turn: 0, quiz: null, seenQuestions: new Set(), lastSlot: -1, derail: null, cow: null, cowNext: 120, horned: -1e9, said: {}, place: null, notch: 0, look: 0, online: { ws: null, id: null, names: new Map(), feed: [] }, scores: new Map() };
const keys = new Set();
const VOICE_KEY = 'bb-bullet-quiz-voice';
let autoVoice = true;
try { autoVoice = localStorage.getItem(VOICE_KEY) !== '0'; } catch { /* storage unavailable */ }
let jukebox = null, ducked = false;
const ez = createCopilot({ name: () => loadSave().callsign || null, onMute: (muted) => {
  if (muted) quizVoice.stop('muted');
  paintQuizVoice();
} });
const quizVoice = createQuizVoice({ synth: window.speechSynthesis, Utterance: window.SpeechSynthesisUtterance,
  voice: () => ez.voice, allowed: () => autoVoice && !ez.muted && !document.hidden,
  onState: ({active}) => {
    if (active !== ducked) { ducked = active; if (jukebox?.artist) jukebox.volume(active ? 12 : 45); }
    paintQuizVoice();
  }
});
function paintQuizVoice() {
  const available = quizVoice.available, open = st.phase === 'run' && !!st.quiz && !st.quiz.done;
  $('bt-quiz-auto').checked = autoVoice;
  $('bt-quiz-auto').disabled = !available;
  $('bt-q-replay').disabled = !available || !open;
  $('bt-q-voice').disabled = !available;
  $('bt-q-voice').textContent = `Trivia voice: ${autoVoice && !ez.muted ? 'On' : 'Off'}`;
  $('bt-q-voice').setAttribute('aria-pressed', String(available && autoVoice && !ez.muted));
  $('bt-voice-help').hidden = available;
  $('bt-voice-help').textContent = available ? '' : 'This browser has no speech synthesis. Questions remain readable.';
  $('bt-q-voice-status').textContent = !available ? 'Speech unavailable on this browser.' : !autoVoice || ez.muted ? 'Voice off. Tap Read aloud to enable.' :
    quizVoice.status === 'reading' ? 'Ezmerelda is reading.' : quizVoice.status === 'requested' ? 'Voice requested…' :
    quizVoice.status === 'error' ? 'Voice could not play. Tap Read aloud to retry.' :
    quizVoice.status === 'interrupted' ? 'Announcement interrupted. Tap Read aloud to replay.' : '';
}
function setAutoVoice(value) {
  autoVoice = !!value; try { localStorage.setItem(VOICE_KEY, autoVoice ? '1' : '0'); } catch { /* storage unavailable */ }
  if (!autoVoice) quizVoice.stop('muted');
  paintQuizVoice();
}
function readCurrentQuiz({ explicit = false } = {}) {
  if (st.phase !== 'run' || !st.quiz || st.quiz.done) return false;
  if (explicit) { setAutoVoice(true); if (ez.muted) ez.setMuted(false); }
  return quizVoice.read(st.quiz);
}
$('bt-quiz-auto').addEventListener('change', () => setAutoVoice($('bt-quiz-auto').checked));
$('bt-q-replay').addEventListener('click', () => readCurrentQuiz({ explicit: true }));
$('bt-q-voice').addEventListener('click', () => {
  if (autoVoice && !ez.muted) setAutoVoice(false);
  else { setAutoVoice(true); if (ez.muted) ez.setMuted(false); readCurrentQuiz(); }
});
addEventListener('pagehide', () => quizVoice.stop());
document.addEventListener('visibilitychange', () => { if (document.hidden) quizVoice.stop('interrupted'); });
paintQuizVoice();
// Operational train warnings take precedence over the optional question narration.
const say = (text) => { if (quizVoice.active) quizVoice.stop('interrupted'); ez.show(true); ez.say(text, {}, 0, true); };
const MISSOURI = { kc: ['techN9ne', 'rich', 'fatTone', 'popper'], mid: ['techN9ne', 'nelly', 'rich', 'zeus', 'fatTone', 'popper'], stl: ['nelly', 'zeus'] };

/* ---------------- menu ---------------- */
{
  const list = $('bt-riders'), add = (name) => { if (list.children.length >= 6) return; const row = document.createElement('div'); row.className = 'bt-rider'; const inp = document.createElement('input'); inp.maxLength = 18; inp.value = name; inp.setAttribute('aria-label', 'Rider name'); const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.title = 'Remove rider'; x.addEventListener('click', () => { if (list.children.length > 1) row.remove(); }); row.append(inp, x); list.append(row); };
  add(loadSave().callsign || 'Rider 1'); $('bt-add').addEventListener('click', () => add(`Rider ${list.children.length + 1}`));
  const best = loadSave().bulletTrain; if (best) $('bt-best').textContent = `Your runs: ${best.runs || 0} · arrived ${best.done || 0} · best ${best.best || 0} right.`;
}
document.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => start(+b.dataset.dir)));
function start(dir) {
  quizVoice.stop(); $('bt-quiz').hidden = true;
  audioOn(); if (!jukebox) jukebox = createJukebox(); jukebox.warmUp();
  st.riders = [...document.querySelectorAll('.bt-rider input')].map((i, k) => ({ name: (i.value || `Rider ${k + 1}`).trim().slice(0, 18), right: 0, wrong: 0 }));
  tr = new Train(); Object.assign(st, { top: 0, phase: 'run', dir, s: dir > 0 ? STATION.kc : STATION.stl, rate: 1, turn: 0, quiz: null, seenQuestions: new Set(), lastSlot: quizSlot(), derail: null, cow: null, cowNext: rnd(150, 300), horned: -1e9, said: {}, place: null, notch: 0 });
  cars.forEach((c) => { c.visible = true; }); trackCow.visible = false;
  $('bt-menu').hidden = true; $('bt-end').hidden = true; $('bt-hud').hidden = false;
  if ($('bt-online').checked) connect(); else disconnect();
  toast(`${dir > 0 ? 'Kansas City → St. Louis' : 'St. Louis → Kansas City'}: W/S throttle notches · Space brake · X emergency · H horn · 1–4 answer · V camera`, 8000);
  say(`${ez.name}, she's rated for six hundred. Not one mile an hour more. Watch the curve boards, watch the heat — and get the questions right, or this train gets faster and hotter.`);
}

/* ---------------- online riders: same clock, same question, everyone sees who got it ---------------- */
function connect() {
  const o = st.online; if (o.ws && o.ws.readyState <= 1) return;
  try { o.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/truth-ave/ws?city=train'); } catch { o.ws = null; return onlineUI(); }
  o.ws.onopen = () => { o.ws.send(JSON.stringify({ t: 'hello', name: st.riders[0]?.name || 'Rider' })); onlineUI(); };
  o.ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'welcome') { o.id = m.id; o.names = new Map((m.runners || []).map((r) => [r.id, r.name])); }
    else if (m.t === 'join' && m.r) o.names.set(m.r.id, m.r.name); else if (m.t === 'leave') o.names.delete(m.id); else if (m.t === 'name') o.names.set(m.id, m.name);
    else if (m.t === 'quiz') { o.names.set(m.id, m.name); st.scores.set(m.name, m.score); o.feed.unshift(`${m.ok ? '✓' : '✗'} ${m.name}`); o.feed.length = Math.min(o.feed.length, 5); }
    onlineUI(); };
  o.ws.onclose = () => { o.ws = null; o.names.clear(); onlineUI(); };
}
function disconnect() { try { st.online.ws?.close(); } catch { /* */ } st.online.ws = null; onlineUI(); }
function onlineUI() { const o = st.online, on = !!o.ws && o.ws.readyState === 1; $('bt-net').textContent = on ? `🌐 ${o.names.size + 1} riding now` : $('bt-online').checked ? '🌐 offline — riding solo' : '🌐 off'; $('bt-feed').textContent = o.feed.join('   '); }
function sendQuiz(slot, ok) { const o = st.online; if (o.ws && o.ws.readyState === 1) try { o.ws.send(JSON.stringify({ t: 'quiz', slot, ok })); } catch { /* */ } }

/* ---------------- trivia ---------------- */
function quizFrame() {
  const slot = quizSlot();
  if (!st.quiz && slot !== st.lastSlot && st.phase === 'run') {
    st.lastSlot = slot;
    const id = nextRideQuestion(slot, st.seenQuestions);
    if (id === null) {
      if (st.seenQuestions.size === QUESTIONS.length && !st.said.quizExhausted) {
        st.said.quizExhausted = true; toast('All 1,000 questions have been used on this ride. Keep driving!', 6000);
      }
      return;
    }
    const rider = st.riders[st.turn % st.riders.length], qq = shuffled(QUESTIONS[id]);
    st.quiz = { ...qq, id, slot, rider, t0: performance.now() };
    $('bt-q-who').textContent = `${rider.name.toUpperCase()} · ${qq.cat === 'kc' ? 'KANSAS CITY' : 'BLACK HISTORY'}`; $('bt-q-text').textContent = qq.text; $('bt-q-fact').textContent = '';
    const box = $('bt-q-choices'); box.textContent = ''; qq.choices.forEach((c, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${k + 1}  ${c}`; b.addEventListener('click', () => answer(k)); box.append(b); });
    $('bt-quiz').hidden = false; $('bt-quiz').classList.remove('done');
    paintQuizVoice(); readCurrentQuiz();
  }
  if (st.quiz && !st.quiz.done) { const left = ANSWER_S - (performance.now() - st.quiz.t0) / 1000; $('bt-q-time').textContent = `${Math.max(0, Math.ceil(left))}s`; if (left <= 0) answer(-1); }
}
function answer(k) {
  const Q = st.quiz; if (!Q || Q.done) return; Q.done = true; quizVoice.stop(); const ok = k === Q.answer, r = Q.rider;
  [...$('bt-q-choices').children].forEach((b, i) => { b.disabled = true; b.classList.toggle('right', i === Q.answer); b.classList.toggle('wrong', i === k && !ok); });
  $('bt-q-fact').textContent = (ok ? 'Right! ' : k < 0 ? 'Time! ' : 'Wrong. ') + Q.fact; $('bt-quiz').classList.add('done'); chime(ok);
  if (ok) { r.right++; tr.rightAnswer(); patchSave((s) => { s.afk = (s.afk ?? 250) + 2; }); }
  else { r.wrong++; tr.wrongAnswer(); toast(`${r.name}: wrong — the train surges +35 mph and heats up. Throttle floor ${Math.round(tr.floor * 100)}%.`, 3500); if (tr.floor >= 0.4 && !st.said.floor) { st.said.floor = true; say('The throttle won\'t come down past the floor anymore. Every wrong answer pushes it up. Ride the brake if you have to.'); } }
  sendQuiz(Q.slot, ok); st.turn++;
  setTimeout(() => { if (st.quiz === Q) { st.quiz = null; $('bt-quiz').hidden = true; } }, 4500);
}

/* ---------------- input ---------------- */
addEventListener('keydown', (e) => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; keys.add(e.code); if (st.phase !== 'run') return;
  if (e.code === 'KeyW' || e.code === 'ArrowUp') st.notch = Math.min(10, st.notch + 1);
  if (e.code === 'KeyS' || e.code === 'ArrowDown') st.notch = Math.max(0, st.notch - 1);
  if (e.code === 'KeyH') { horn(); st.horned = st.t; if (st.cow && (st.cow.s - st.s) * st.dir < HORN_RANGE) { st.cow.horned = true; toast('🐄 She heard the horn — she\'s moving. Stay under 300.', 2500); } }
  if (e.code === 'KeyV') st.view = { cab: 'chase', chase: 'side', side: 'sky', sky: 'cab' }[st.view];
  if (/^Digit[1-4]$/.test(e.code)) answer(+e.code.slice(5) - 1);
  if (e.code === 'BracketRight') { st.rate = Math.min(4, st.rate * 2); toast(`Time ×${st.rate}`, 1000); }
  if (e.code === 'BracketLeft') { st.rate = Math.max(1, st.rate / 2); toast(`Time ×${st.rate}`, 1000); }
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const touch = {}; document.querySelectorAll('[data-t]').forEach((b) => { const k = b.dataset.t; b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); touch[k] = true; }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { touch[k] = false; }); });
document.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => dispatchEvent(new KeyboardEvent('keydown', { code: b.dataset.k }))));
let drag = null; renderer.domElement.addEventListener('pointerdown', (ev) => { drag = ev.clientX; }); addEventListener('pointerup', () => { drag = null; }); addEventListener('pointermove', (ev) => { if (drag === null) return; st.look -= (ev.clientX - drag) * 0.005; drag = ev.clientX; });

/* ---------------- the run ---------------- */
function step(dt) {
  if (st.phase !== 'run') return;
  const emergency = keys.has('KeyX') || touch.emerg, brake = keys.has('Space') || touch.brake ? 1 : 0;
  tr.step(dt, { throttle: st.notch / 10, brake, emergency, curveK: kapS[idxAt(st.s)] * st.dir });
  const was = st.s; st.s += tr.v * dt * st.dir; st.top = Math.max(st.top || 0, tr.mph);
  const i = idxAt(st.s);
  // the curve throws it?
  if (tr.v > fatal[i]) return derail('curve');
  const f = tr.fault(); if (f) return derail(f);
  // the ends of the line
  const target = st.dir > 0 ? STATION.stl : STATION.kc, toGo = (target - st.s) * st.dir;
  if (toGo < -380 || st.s < 30 || st.s > LEN - 30) { if (tr.mph > 12) return derail('buffer'); return arrive(); }
  if (Math.abs(toGo) < 220 && tr.mph < 2 && tr.odo > 5000) return arrive();
  // the cow
  if (!st.cow) { st.cowNext -= dt; if (st.cowNext <= 0 && toGo > 30000) { const cs = st.s + st.dir * rnd(19000, 24000); st.cow = { s: cs }; const p = trackAt(cs); trackCow.position.set(p.x, 1.6, p.z); trackCow.rotation.y = p.h + Math.PI / 2; trackCow.visible = true; say('Cow on the track ahead! Get it under a hundred — or under three hundred and lean on the horn when you\'re close.'); } }
  else { const d = (st.cow.s - st.s) * st.dir; if (d <= 0) { const r = cowOutcome(tr.mph, !!st.cow.horned); trackCow.visible = false; st.cow = null; st.cowNext = rnd(240, 420); if (r === 'hit') return derail('cow'); toast(r === 'scared' ? 'The horn sent her running. Close one.' : 'She ambled off the rails. Moo.', 3000); } }
  void was;
}
function derail(why) {
  if (st.phase !== 'run') return; record.end('derailed'); st.phase = 'derail'; quizVoice.stop(); st.derail = { why, t: 0, v: tr.v, parts: cars.map((c, k) => ({ vx: rnd(-1, 1) * (8 + k), vy: rnd(4, 10), vz: rnd(-3, 3), spin: V3(rnd(-1, 1), rnd(-2, 2), rnd(-1, 1)) })) };
  if (st.cow) { trackCow.visible = false; st.cow = null; }
  const R = { curve: `Too fast for the curve: ${Math.round(tr.mph)} mph where the line was posted ${Math.round(limit[idxAt(st.s)] * MPH)}.`, overspeed: `Over 600 mph too long: ${Math.round(tr.mph)} mph.`, heat: 'The motors overheated at 100% and the train came apart.', cow: `Hit a cow at ${Math.round(tr.mph)} mph.`, buffer: `Ran out of track at ${Math.round(tr.mph)} mph.` }[why];
  jukebox?.stop(); say('Oh no. No, no, no—'); st.view = 'side';
  patchSave((s) => { s.bulletTrain = s.bulletTrain || {}; s.bulletTrain.runs = (s.bulletTrain.runs || 0) + 1; });
  setTimeout(() => { $('bt-end-title').textContent = 'DERAILED'; $('bt-end-text').textContent = `${R} The Show-Me Bullet left the rails at mile ${Math.round(mileAtIdx(idxAt(st.s)))} near ${nearTown()}. Everybody aboard died. ${scoreLine()}`; $('bt-end').hidden = false; $('bt-hud').hidden = true; $('bt-quiz').hidden = true; ez.show(false); }, 3500);
}
function arrive() {
  if (st.phase !== 'run') return; record.end('arrived'); st.phase = 'end'; quizVoice.stop(); jukebox?.stop();
  const right = st.riders.reduce((a, r) => a + r.right, 0), pay = 400 + right * 10;
  const v = patchSave((s) => { s.afk = (s.afk ?? 250) + pay; s.bulletTrain = s.bulletTrain || {}; s.bulletTrain.runs = (s.bulletTrain.runs || 0) + 1; s.bulletTrain.done = (s.bulletTrain.done || 0) + 1; s.bulletTrain.best = Math.max(s.bulletTrain.best || 0, right); });
  $('bt-end-title').textContent = st.dir > 0 ? 'ST. LOUIS · GATEWAY STATION' : 'KANSAS CITY · UNION STATION';
  $('bt-end-text').textContent = `Everybody made it. ${(tr.odo / 1609).toFixed(0)} miles at up to ${Math.round(st.top || 0)} mph. +${pay} AFK (${v.afk.toLocaleString()} AFK). ${scoreLine()}`;
  { const hj = heistJob('courier'); if (hj) $('bt-end-text').textContent += ' ' + hj; }
  $('bt-end').hidden = false; $('bt-hud').hidden = true; $('bt-quiz').hidden = true; say('Station stop. Everybody off — everybody alive.');
}
function scoreLine() { return 'Trivia: ' + st.riders.map((r) => `${r.name} ${r.right} right, ${r.wrong} wrong`).join(' · ') + '.'; }
function nearTown() { const m = mileAtIdx(idxAt(st.s)); let best = STOPS[0]; for (const s of STOPS) if (Math.abs(s.mile - m) < Math.abs(best.mile - m)) best = s; return best.town.split(' ·')[0].replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase()); }
$('bt-again').addEventListener('click', () => { $('bt-end').hidden = true; $('bt-menu').hidden = false; st.phase = 'menu'; st.derail = null; cars.forEach((c) => { c.visible = true; }); st.view = 'cab'; });

/* ---------------- HUD ---------------- */
function hud() {
  st.hudT = (st.hudT || 0) - 1; if (st.hudT > 0) return; st.hudT = 6;
  const i = idxAt(st.s), p = trackAt(st.s), g = toLonLat(p.x, p.z), mile = mileAtIdx(i), posted = postedAt(st.s, st.dir) * MPH, nc = nextCurve(st.s, st.dir);
  st.top = Math.max(st.top || 0, tr.mph);
  $('bt-mph').textContent = Math.round(tr.mph); $('bt-mph').classList.toggle('over', tr.mph > Math.min(600, posted) + 1);
  $('bt-limit').textContent = `LIMIT ${Math.round(Math.min(600, posted))}`;
  $('bt-thr').textContent = `THROTTLE ${st.notch * 10}%${tr.floor > 0 ? ` · FLOOR ${Math.round(tr.floor * 100)}%` : ''}${keys.has('Space') || touch.brake ? ' · BRAKE' : ''}${keys.has('KeyX') || touch.emerg ? ' · EMERGENCY' : ''}`;
  const h = clamp((tr.heat - 22) / 78, 0, 1); $('bt-heat-bar').value = Math.round(h * 100); $('bt-heat-txt').textContent = `HEAT ${Math.round(tr.heat)}%`; $('bt-heat').classList.toggle('hot', tr.heat > 80);
  $('bt-over').hidden = tr.over <= 0; if (tr.over > 0) $('bt-over').textContent = `⚠ OVERSPEED · ${Math.max(0, OVERSPEED_S - tr.over).toFixed(1)}s`;
  $('bt-mile').textContent = `I-70 MILE ${mile.toFixed(1)} · ${st.dir > 0 ? 'EASTBOUND' : 'WESTBOUND'}`;
  $('bt-gps').textContent = `GPS ${fmtGPS(g.lon, g.lat)}${st.rate > 1 ? ` · ×${st.rate}` : ''}`;
  const target = st.dir > 0 ? STATION.stl : STATION.kc, toGo = Math.max(0, (target - st.s) * st.dir) / 1609;
  $('bt-next').textContent = nc ? `CURVE ${Math.round(nc.v * MPH)} mph in ${(nc.d / 1609).toFixed(1)} mi · ${st.dir > 0 ? 'St. Louis' : 'Kansas City'} ${toGo.toFixed(0)} mi` : `${st.dir > 0 ? 'St. Louis' : 'Kansas City'} ${toGo.toFixed(1)} mi${toGo < 12 ? ' — brake for the platform' : ''}`;
  const dCurve = nc ? nc.d : Infinity, need = nc ? brakingDistance(tr.v, nc.v) : 0; st.brakeNow = !!nc && tr.v > nc.v + 2 && dCurve < need * 1.15 + tr.v * 2;
  const stopD = Math.max(0, (target - st.s) * st.dir - 0), stopNow = brakingDistance(tr.v, 0) * 1.1 + tr.v * 2 > stopD;
  st.signal = st.cow ? { text: `COW ON TRACK\n${((st.cow.s - st.s) * st.dir / 1609).toFixed(1)} mi`, color: '#ffaa00' } : stopNow ? { text: `STATION STOP\n${(stopD / 1609).toFixed(1)} mi`, color: '#ffaa00' } : nc ? { text: `CURVE ${Math.round(nc.v * MPH)}\nIN ${(nc.d / 1609).toFixed(1)} mi`, color: st.brakeNow ? '#ff2a55' : '#ffd166' } : { text: 'CLEAR 600', color: '#00ff9d' };
  if (stopNow && tr.v > 5) st.brakeNow = true;
  $('bt-atp').hidden = !st.brakeNow;
  $('bt-cow').hidden = !st.cow; if (st.cow) $('bt-cow').textContent = `🐄 COW ON THE TRACK · ${((st.cow.s - st.s) * st.dir / 1609).toFixed(1)} mi`;
  $('bt-board').textContent = st.riders.map((r) => `${r.name} ${r.right}✓ ${r.wrong}✗`).join(' · ');
  // Ezmerelda's calls
  if (nc && nc.d < 9000 && tr.v > nc.v + 5 && !st.said['c' + Math.round(nc.v)]) { st.said['c' + Math.round(nc.v)] = true; say(`Curve board: ${Math.round(nc.v * MPH)} in ${(nc.d / 1609).toFixed(0)} miles. Start slowing down now.`); }
  if (tr.heat > 82 && !st.said.hot) { st.said.hot = true; say('Heat\'s past eighty. Back it off and let her cool, or we burn.'); } if (tr.heat < 60) st.said.hot = false;
  if (tr.mph > 590 && !st.said.fast) { st.said.fast = true; say('Five-ninety. Six hundred is the line. Over it for four seconds and we\'re done.'); } if (tr.mph < 560) st.said.fast = false;
  if (st.phase === 'run' && jukebox && !jukebox.off) { const place = mile < 50 ? 'kc' : mile > 200 ? 'stl' : 'mid'; if (place !== st.place) { st.place = place; const list = MISSOURI[place], pick = list[Math.floor(Math.random() * list.length)], a = jukebox.play(pick, quizVoice.active ? 12 : 45); if (a && !quizVoice.active) ez.dj(a.name); } }
}

/* ---------------- render ---------------- */
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; record.frame(raw, dt); st.t += dt;
  if (st.phase === 'run') { for (let k = 0; k < st.rate; k++) step(dt); quizFrame(); hud(); }
  if (st.derail) { const D = st.derail; D.t += dt; cars.forEach((c, k) => { const P = D.parts[k], fwd = Math.max(0, D.v - D.t * 30) * dt * Math.max(0, 1 - k * 0.05); c.position.x += Math.sin(c.rotation.y) * fwd + P.vx * dt; c.position.z += Math.cos(c.rotation.y) * fwd + P.vz * dt; c.position.y = Math.max(1.6, c.position.y + P.vy * dt); P.vy -= 9.8 * dt; if (c.position.y <= 1.61) { P.vx *= 0.9; P.vz *= 0.9; P.spin.multiplyScalar(0.9); } c.rotation.x += P.spin.x * dt; c.rotation.y += P.spin.y * dt * 0.3; c.rotation.z += P.spin.z * dt * 1.5; }); }
  else placeTrain(st.s, st.dir, st.t);
  const lead = cars[0], h = lead.rotation.y;
  const rs = rcum[idxAt(st.phase === 'menu' ? STATION.kc + st.t * 40 : st.s)];
  streamTraffic(dt, rs); if ((st.decoT = (st.decoT || 0) - 1) <= 0) { st.decoT = 3; streamDecor(st.phase === 'menu' ? STATION.kc + st.t * 40 : st.s); for (const c of herd) { const p = trackAt(st.s + c.ds), x = p.x + nx[p.i] * c.o, z = p.z + nz[p.i] * c.o; if (Math.abs(c.m.position.x - x) + Math.abs(c.m.position.z - z) > 4000 || !c.set) { c.set = 1; c.m.position.set(x, 0, z); c.m.rotation.y = c.yaw; } if ((c.m.position.x - lead.position.x) ** 2 + (c.m.position.z - lead.position.z) ** 2 > 5000 ** 2) { c.ds = rnd(2000, 7000) * st.dir; c.set = 0; } } }
  // cameras
  if (st.phase === 'menu') { const p = trackAt(STATION.kc + 600 + st.t * 40), a = st.t * 0.06; camera.position.set(p.x + Math.sin(a) * 160, 60, p.z + Math.cos(a) * 160); camera.lookAt(p.x, 5, p.z); }
  else if (st.view === 'cab' && !st.derail) { camera.position.set(lead.position.x + Math.sin(h) * (CAR_L / 2 + 3), 3.7, lead.position.z + Math.cos(h) * (CAR_L / 2 + 4)); camera.rotation.set(-0.1, h + Math.PI + st.look, THREE.MathUtils.degToRad(tr.tilt) * 0.5, 'YXZ'); }
  else if (st.view === 'chase') { const hh = h + st.look, tgt = V3(lead.position.x - Math.sin(hh) * 70, 22, lead.position.z - Math.cos(hh) * 70); camera.position.copy(tgt); camera.lookAt(lead.position.x + Math.sin(h) * 60, 3, lead.position.z + Math.cos(h) * 60); }
  else if (st.view === 'sky') { camera.position.set(lead.position.x - Math.sin(h) * 260, 180, lead.position.z - Math.cos(h) * 260); camera.lookAt(lead.position.x + Math.sin(h) * 200, 0, lead.position.z + Math.cos(h) * 200); }
  else { if (!st.sideAt || Math.hypot(st.sideAt.x - lead.position.x, st.sideAt.z - lead.position.z) > 900) { const p = trackAt(st.s + st.dir * Math.min(700, 40 + tr.v * 2.5)); st.sideAt = V3(p.x + nx[p.i] * 45, 6, p.z + nz[p.i] * 45); } camera.position.copy(st.sideAt); camera.lookAt(lead.position.x, 3, lead.position.z); }
  ground.position.set(Math.round(camera.position.x / 1000) * 1000, -0.6, Math.round(camera.position.z / 1000) * 1000);
  sun.position.set(lead.position.x + 150, 320, lead.position.z + 100); sun.target.position.copy(lead.position);
  imagery.update(dt, camera.position.x, camera.position.z, Math.max(30, camera.position.y));
  cab.group.visible = st.view === 'cab' && !st.derail && st.phase !== 'menu';
  cars[0].visible = !cab.group.visible;
  if (cab.group.visible) { const ii = idxAt(st.s); cab.update(dt, { mph: tr.mph, limitMph: Math.min(600, postedAt(st.s, st.dir) * MPH), notch: st.notch / 10, brake: keys.has('KeyX') || touch.emerg ? 1 : keys.has('Space') || touch.brake ? 0.7 : 0, tilt: tr.tilt, accelG: tr.accelG, pipe: tr.pipe, amps: tr.amps, slip: tr.slip, cabPa: tr.cabPa, heat: tr.heat, odo: tr.odo, signal: st.signal || { text: 'CLEAR 600', color: '#00ff9d' }, brakeNow: st.brakeNow }); void ii; }
  audioFrame(); renderer.render(scene, camera);
}
const kcSky = createKCSky(THREE, { scene, camera, selfTick: true }); // real Kansas City time and weather (kc-sky.js)
window.__kcSky = kcSky;
requestAnimationFrame(loop);
$('bt-credit').textContent = `${IMAGERY_CREDIT}. The line runs beside I-70 on its real mile markers and GPS; the train, the cows and the questions are the game.`;
window.BulletTrain = { st, scene, imagery, ground, get tr() { return tr; }, keys, start, answer, derail, LEN, STATION, limit, fatal, idxAt, mileAtIdx, nextCurve, postedAt, trackAt, simulate(sec, inp) { for (let k = 0; k < sec * 20 && st.phase === 'run'; k++) step(0.05); }, setNotch(n) { st.notch = n; } };
