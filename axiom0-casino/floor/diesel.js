/**
 * START YO DIESEL — the online 3D version of Truck It Up! (PTX Howard Rice Media).
 * The board is a real highway loop: 24 stops clockwise from Kansas City GO, each a city depot with dock doors,
 * a tire shop, a storm, a jail. Roll, take the broker's call, then drive your 18-wheeler there, back it into
 * the door, and answer the Freight Math card. The board game's rules settle every dollar; first to end a turn
 * with $1,000,000 wins. 2–6 drivers on one device (you and friends, or AI drivers). Play credits (AFK) only.
 */
import { campaign, sign as campaignSign } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { ROUTE, Table, Truck, RIG, brokerLine, START_CASH, WIN_CASH, JAIL } from './diesel-core.js';
import { pbr } from './kc-kit.js';
import { createKCSky } from './kc-sky.js';
import { createRecord } from './run-record.js';
const record = createRecord({ game: 'Start Yo Diesel', state: () => [{ phase: st.phase, reverse: st.reverse }, table && { turn: table.turn, phase: table.phase, drivers: table.drivers }, trucks.map((t) => [t.x, t.z, t.hdg, t.v, t.trailerHdg])], playing: () => st.phase !== 'setup' && st.phase !== 'over' }); // counted time, full-state hash, SHA-256 seals

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SAVE_KEY = 'bb-truth-ave-v1';
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } };
const patchSave = (fn) => { const v = loadSave(); fn(v); try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* */ } return v; };
const clamp = THREE.MathUtils.clamp, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a);
const money = (v) => (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-US');
const toast = (msg, ms = 3800) => { const el = $('sd-toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms); };
const COLORS = [0xd62828, 0x1d4ed8, 0xf5b942, 0x16a34a, 0xf5f5f7, 0x7c3aed];

/* ---------------- renderer ---------------- */
const coarse = matchMedia('(pointer: coarse)').matches, reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const requested = params.get('quality');
const renderer = new THREE.WebGLRenderer({ antialias: requested === 'high' || (!coarse && requested !== 'low'), powerPreference: 'high-performance' });
const gl = renderer.getContext(), debugGpu = gl.getExtension('WEBGL_debug_renderer_info');
const software = !!debugGpu && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debugGpu.UNMASKED_RENDERER_WEBGL));
const detail = requested === 'high' || (requested !== 'low' && !coarse && !software);
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, detail ? 1.75 : software ? .75 : 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
$('stage').append(renderer.domElement);
const scene = new THREE.Scene(), SKY = new THREE.Color(0xa9c8e4); scene.background = SKY; scene.fog = new THREE.Fog(SKY, 400, 5200);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 20000); campaign.camera = camera;
const hemi = new THREE.HemisphereLight(0xe0eeff, 0x4a5a3a, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d6, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(detail ? 2048 : 512, detail ? 2048 : 512);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 600 }); sun.shadow.bias = -0.0004; scene.add(sun, sun.target);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
function canvasTex(w, h, draw, rep = [1, 1], srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; }
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };

/* ---------------- the land: the board as country, the loop as interstate ---------------- */
const grassTex = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#5d7a3a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 30000; i++) { const g = 90 + Math.random() * 60; x.fillStyle = `rgba(${g - 40},${g + 20},${g - 60},${Math.random() * 0.35})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [300, 300]);
const groundM = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 });
const land = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), groundM); land.rotation.x = -Math.PI / 2; land.receiveShadow = true; scene.add(land);
// farm fields in strips around the loop
for (let i = 0; i < 90; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(rnd(200, 500), rnd(200, 500)), M([0x8a7a3a, 0x6f8f3a, 0x9a8a5a, 0x4e6b2a][i % 4], { roughness: 1 })); f.rotation.x = -Math.PI / 2; const a = rnd(0, 6.28), r = rnd(2300, 5000); f.position.set(Math.cos(a) * r, 0.12, Math.sin(a) * r); f.rotation.z = rnd(0, 1); f.receiveShadow = true; scene.add(f); }
// the board itself lies in the middle of the loop, big enough to read from the sky
const boardTex = new THREE.TextureLoader().load('truck-it-up-board.webp'); boardTex.colorSpace = THREE.SRGBColorSpace; boardTex.anisotropy = 8;
const boardDecal = new THREE.Mesh(new THREE.PlaneGeometry(2700, 2700), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 })); boardDecal.rotation.x = -Math.PI / 2; boardDecal.position.y = 0.6; boardDecal.receiveShadow = true; scene.add(boardDecal);

// the loop: 24 stops, 600 m apart, clockwise from Kansas City GO in the north-west corner
const S = 600, H = 1800;
export function stopXZ(i) { i = ((i % 24) + 24) % 24; if (i <= 6) return [-H + i * S, -H]; if (i <= 12) return [H, -H + (i - 6) * S]; if (i <= 18) return [H - (i - 12) * S, H]; return [-H, H - (i - 18) * S]; }
/** Outward normal at a stop (corners point diagonally out). */
function outward(i) { const [x, z] = stopXZ(i); const nx = Math.abs(x) >= H - 1 ? Math.sign(x) : 0, nz = Math.abs(z) >= H - 1 ? Math.sign(z) : 0, l = Math.hypot(nx, nz) || 1; return [nx / l, nz / l]; }
// road path: corners rounded (radius 140 m), sampled every 4 m
const CR = 140, path = [];
{
  const corners = [[-H, -H], [H, -H], [H, H], [-H, H]];
  for (let c = 0; c < 4; c++) {
    const [ax, az] = corners[c], [bx, bz] = corners[(c + 1) % 4], dx = Math.sign(bx - ax), dz = Math.sign(bz - az);
    const sx = ax + dx * CR, sz = az + dz * CR, ex = bx - dx * CR, ez = bz - dz * CR, n = Math.round(Math.hypot(ex - sx, ez - sz) / 4);
    for (let k = 0; k < n; k++) path.push([sx + (ex - sx) * k / n, sz + (ez - sz) * k / n]);
    const [nx2, nz2] = [Math.sign(corners[(c + 2) % 4][0] - bx), Math.sign(corners[(c + 2) % 4][1] - bz)], cx = bx - dx * CR + nx2 * CR, cz = bz - dz * CR + nz2 * CR;
    const a0 = Math.atan2((bz - dz * CR) - cz, (bx - dx * CR) - cx), a1 = Math.atan2((bz + nz2 * CR) - cz, (bx + nx2 * CR) - cx); let da = wrap(a1 - a0); const m = Math.round(Math.abs(da) * CR / 4);
    for (let k = 0; k < m; k++) { const a = a0 + da * k / m; path.push([cx + Math.cos(a) * CR, cz + Math.sin(a) * CR]); }
  }
}
const segLen = [], cum = [0]; for (let i = 0; i < path.length; i++) { const a = path[i], b = path[(i + 1) % path.length]; segLen.push(Math.hypot(b[0] - a[0], b[1] - a[1])); cum.push(cum[i] + segLen[i]); }
const LOOP = cum[path.length];
/** Arc length along the loop nearest (x, z), plus the lateral distance. */
function project(x, z) { let best = 1e12, s = 0, lat = 0; for (let i = 0; i < path.length; i += 2) { const a = path[i], b = path[(i + 2) % path.length], abx = b[0] - a[0], abz = b[1] - a[1], L2 = abx * abx + abz * abz, t = clamp(((x - a[0]) * abx + (z - a[1]) * abz) / L2, 0, 1), px = a[0] + abx * t, pz = a[1] + abz * t, d = (x - px) ** 2 + (z - pz) ** 2; if (d < best) { best = d; s = cum[i] + Math.sqrt(L2) * t; lat = (x - px) * abz / Math.sqrt(L2) - (z - pz) * abx / Math.sqrt(L2); } } return { s, d: Math.sqrt(best), lat }; }
function pointAt(s) { s = ((s % LOOP) + LOOP) % LOOP; let lo = 0, hi = path.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cum[m] <= s) lo = m; else hi = m - 1; } const a = path[lo], b = path[(lo + 1) % path.length], t = (s - cum[lo]) / segLen[lo]; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, hdg: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
const STOP_S = Array.from({ length: 24 }, (_, i) => project(...stopXZ(i)).s);
// the road surface: 4 lanes, shoulders, a grass median line
const asphalt = new THREE.MeshStandardMaterial({ color: 0x55565a, roughness: 0.85 }); pbr(asphalt, 'wet_asphalt', [1, 1], { metalness: 0, tint: 0x8a8a8a });
const laneTex = canvasTex(64, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, 3, h); x.fillRect(w - 3, 0, 3, h); x.fillStyle = '#f5c400'; x.fillRect(w / 2 - 2, 0, 4, h); x.fillStyle = '#f2f2f2'; for (let y = 0; y < h; y += 64) { x.fillRect(w / 4 - 1, y, 2, 32); x.fillRect(3 * w / 4 - 1, y, 2, 32); } }, [1, 1]);
{
  const W = 16, pos = [], uv = [], idx = []; let v = 0;
  for (let i = 0; i <= path.length; i++) { const p = path[i % path.length], q = path[(i + 1) % path.length], hx = q[0] - p[0], hz = q[1] - p[1], l = Math.hypot(hx, hz) || 1, nx = -hz / l, nz = hx / l; pos.push(p[0] + nx * W, 0.3, p[1] + nz * W, p[0] - nx * W, 0.3, p[1] - nz * W); uv.push(0, v, 1, v); v += segLen[i % path.length] / 24; if (i < path.length) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  asphalt.side = THREE.DoubleSide; const road = new THREE.Mesh(g, asphalt); road.receiveShadow = true; scene.add(road);
  const lines = new THREE.Mesh(g.clone(), new THREE.MeshStandardMaterial({ map: laneTex, transparent: true, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); lines.position.y = 0.05; scene.add(lines);
}
// light poles and guardrail posts along the loop
{
  const poleG = new THREE.CylinderGeometry(0.12, 0.16, 11, 6); poleG.translate(0, 5.5, 0); const poles = new THREE.InstancedMesh(poleG, M(0x8a8f96, { metalness: 0.7, roughness: 0.35 }), Math.ceil(LOOP / 80) * 2), m4 = new THREE.Matrix4(); let k = 0;
  for (let s = 0; s < LOOP; s += 80) { const p = pointAt(s), nx = Math.cos(p.hdg), nz = -Math.sin(p.hdg); for (const side of [-1, 1]) { m4.makeTranslation(p.x + nx * 19 * side, 0, p.z + nz * 19 * side); poles.setMatrixAt(k++, m4); } }
  poles.count = k; scene.add(poles);
  const treeG = new THREE.ConeGeometry(3.2, 11, 7); treeG.translate(0, 5.5, 0); const trees = new THREE.InstancedMesh(treeG, M(0x2f4a26, { roughness: 1 }), 2400);
  for (let i = 0; i < 2400; i++) { let x, z; do { x = rnd(-5000, 5000); z = rnd(-5000, 5000); } while (project(x, z).d < 160 || (Math.abs(x) < 1400 && Math.abs(z) < 1400)); const s = rnd(0.7, 1.6); m4.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)); trees.setMatrixAt(i, m4); }
  trees.castShadow = detail; scene.add(trees);
}

/* ---------------- the stops: depots, the tire shop, the storm, the jail ---------------- */
const concrete = new THREE.MeshStandardMaterial({ color: 0x9a9894, roughness: 0.95 }); pbr(concrete, 'industrial_concrete', [8, 8], { metalness: 0, tint: 0xb0aea8 });
const brick = new THREE.MeshStandardMaterial({ color: 0x8a5040, roughness: 0.9 }); pbr(brick, 'brick_red', [6, 2], { metalness: 0, tint: 0xa08070 });
const metalM = M(0x6f7780, { metalness: 0.6, roughness: 0.4 });
function signTex(lines, bg = '#0f5132', fg = '#ffffff') { return canvasTex(1024, 384, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, h - 28); x.fillStyle = fg; x.textAlign = 'center'; lines.forEach((l, i) => { x.font = `bold ${i ? 56 : 92}px Arial`; x.fillText(l, w / 2, 120 + i * 92); }); }); }
const depots = [];
for (let i = 0; i < 24; i++) {
  const [x, z] = stopXZ(i), [nx, nz] = outward(i), [name, pay, cargo] = ROUTE[i], g = new THREE.Group();
  const lotC = { x: x + nx * 95, z: z + nz * 95 }, face = Math.atan2(-nx, -nz); // the building faces the road
  g.position.set(lotC.x, 0, lotC.z); g.rotation.y = face; scene.add(g);
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(150, 110), concrete); lot.rotation.x = -Math.PI / 2; lot.position.set(0, 0.3, 0); lot.receiveShadow = true; g.add(lot);
  // access lanes from the highway shoulder
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(14, 60), asphalt); lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.32, 80); g.add(lane);
  const d = { i, name, pay, cargo, g, lotC, face, doors: [] };
  if (pay || name === 'Kansas City GO') {
    // a warehouse with four dock doors facing the yard
    g.add(box(110, 12, 34, brick, 0, 6, -40)); g.add(box(112, 0.6, 36, M(0x2b2d31), 0, 12.3, -40));
    for (let k = 0; k < 4; k++) {
      const dx = -36 + k * 24; g.add(box(4.2, 4.6, 0.3, M(0xd9dde2, { metalness: 0.4 }), dx, 3.1, -22.9)); g.add(box(5.4, 1.4, 1.6, M(0x222428), dx, 1.2, -22.2));
      const door = new THREE.Vector3(dx, 0, -21.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), face).add(new THREE.Vector3(lotC.x, 0, lotC.z)); d.doors.push({ x: door.x, z: door.z, hdg: wrap(face) });
      const num = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: signTex([String(k + 1)], '#f5b942', '#111') })); num.position.set(dx, 6.6, -22.7); g.add(num);
    }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(26, 9.75), new THREE.MeshBasicMaterial({ map: signTex(name === 'Kansas City GO' ? ['KANSAS CITY GO', 'COLLECT $20,000', 'PASSING OR LANDING'] : [name.toUpperCase(), cargo.toUpperCase(), money(pay)]) }));
    sign.position.set(0, 18, -22.6); g.add(sign); if (i % 2 === 0) { const ad = campaignSign({ kind: i % 4 === 0 ? 'screen' : 'board', w: 13, up: 6, k: i / 2, both: true, reach: 260 }); ad.position.set(-50, 0, 34); ad.rotation.y = 0.35; g.add(ad); } g.add(box(0.5, 6, 0.5, metalM, -12, 15, -23)); g.add(box(0.5, 6, 0.5, metalM, 12, 15, -23));
    // the city behind the depot: a skyline with lit windows
    const winTex = canvasTex(64, 128, (x, w, h) => { x.fillStyle = '#3a4048'; x.fillRect(0, 0, w, h); for (let yy = 4; yy < h; yy += 10) for (let xx = 4; xx < w; xx += 10) { x.fillStyle = Math.random() < 0.4 ? '#f3d38a' : '#20252c'; x.fillRect(xx, yy, 6, 7); } });
    for (let k = 0; k < (pay >= 70000 ? 9 : 5); k++) { const hgt = rnd(30, pay >= 75000 ? 160 : 80), b = box(rnd(18, 34), hgt, rnd(18, 34), new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.6, metalness: 0.2 }), rnd(-90, 90), hgt / 2, rnd(-170, -110)); g.add(b); }
  } else if (name === 'Flat Tire') {
    g.add(box(40, 9, 24, M(0xe8e4da), 0, 4.5, -30)); for (let k = 0; k < 3; k++) g.add(box(7, 6, 0.3, M(0x2b2d31), -12 + k * 12, 3, -17.9));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(22, 8.25), new THREE.MeshBasicMaterial({ map: signTex(['TRUCK TIRE & SERVICE', 'ROAD SERVICE $10,000', 'END YOUR TURN'], '#b91c1c') })); s.position.set(0, 13, -17.8); g.add(s);
    for (let k = 0; k < 14; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.25, 8, 16), M(0x111111, { roughness: 0.9 })); t.rotation.x = Math.PI / 2; t.position.set(16 + (k % 3) * 1.3, 0.3 + Math.floor(k / 3) * 0.5, -14); g.add(t); }
  } else if (name === 'Storm') {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(22, 8.25), new THREE.MeshBasicMaterial({ map: signTex(['ROAD CLOSED', 'STORM — MISS YOUR', 'NEXT TURN'], '#b91c1c') })); s.position.set(0, 7, 10); g.add(s);
    for (let k = -2; k <= 2; k++) g.add(box(3, 1, 0.4, M(0xff7a00), k * 4, 0.9, 18));
    const cloud = new THREE.Group(); for (let k = 0; k < 14; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(rnd(40, 80), 10, 8), new THREE.MeshLambertMaterial({ color: 0x3a3f48, transparent: true, opacity: 0.9 })); c.position.set(rnd(-150, 150), rnd(0, 30), rnd(-150, 150)); c.scale.y = 0.45; cloud.add(c); }
    cloud.position.set(-nx * 95, 160, -nz * 95); cloud.rotation.y = -face; g.add(cloud); d.storm = true;
  } else if (name === 'Go to Jail') {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(22, 8.25), new THREE.MeshBasicMaterial({ map: signTex(['DETOUR', 'GO DIRECTLY TO JAIL', 'NO GO PAYDAY'], '#1d3f8f') })); s.position.set(0, 7, 10); g.add(s);
    for (const k of [-8, 8]) { const car = new THREE.Group(); car.add(box(2, 1.2, 4.8, M(0x111111, { metalness: 0.5 }), 0, 0.9, 0)); car.add(box(1.8, 0.8, 2.4, M(0xf2f2f2), 0, 1.8, 0.2)); const bar = box(1.4, 0.2, 0.3, new THREE.MeshBasicMaterial({ color: 0xff2a2a }), 0, 2.3, 0.2); car.add(bar); car.userData.bar = bar; car.position.set(k, 0, 0); g.add(car); d.lights = (d.lights || []).concat(bar); }
  } else if (name === 'Jail') {
    const fence = M(0x9aa1a9, { metalness: 0.7, wireframe: true });
    g.add(box(120, 6, 0.3, fence, 0, 3, -50)); g.add(box(0.3, 6, 100, fence, -60, 3, 0)); g.add(box(0.3, 6, 100, fence, 60, 3, 0));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(22, 8.25), new THREE.MeshBasicMaterial({ map: signTex(['IMPOUND LOT', 'JAIL — HOLDING LOT', 'LANDING HERE? JUST VISITING'], '#374151') })); s.position.set(0, 9, -49); g.add(s);
  }
  // a big green interstate sign on the highway before every stop
  const sp = pointAt(STOP_S[i] - 260), sx = Math.cos(sp.hdg), sz = -Math.sin(sp.hdg);
  const gantry = new THREE.Group(); gantry.position.set(sp.x, 0, sp.z); gantry.rotation.y = sp.hdg + Math.PI; scene.add(gantry);
  gantry.add(box(0.4, 9, 0.4, metalM, -17, 4.5, 0)); gantry.add(box(0.4, 9, 0.4, metalM, 17, 4.5, 0)); gantry.add(box(34.4, 0.4, 0.4, metalM, 0, 9, 0));
  const gs = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.25), new THREE.MeshBasicMaterial({ map: signTex([`EXIT ${i + 1} · ${name.toUpperCase()}`, pay ? `${cargo.toUpperCase()} · ${money(pay)}` : name === 'Kansas City GO' ? 'GO · $20,000' : 'ROAD RULE', '1/4 MILE'], pay ? '#0f5132' : '#7f1d1d') }));
  gs.position.set(8, 9.5, 0.3); gantry.add(gs); void sx; void sz;
  depots.push(d);
}

// Original painted loading-bay guide geometry, aligned to the existing door
// coordinates; purely visual, no changes to the docking acceptance envelope.
const bayGuides = [];
for (const dep of depots) for (const door of dep.doors) {
  const rightX=Math.cos(door.hdg),rightZ=-Math.sin(door.hdg);
  const forwardX=Math.sin(door.hdg),forwardZ=Math.cos(door.hdg);
  for (const side of [-1,1]) bayGuides.push({x:door.x+rightX*side*2.15+forwardX*8.5,z:door.z+rightZ*side*2.15+forwardZ*8.5,hdg:door.hdg,w:.13,d:16});
  bayGuides.push({x:door.x+forwardX*.6,z:door.z+forwardZ*.6,hdg:door.hdg,w:4.43,d:.16});
}
if (bayGuides.length) {
  const marks=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),M(0xd6ba71,{roughness:.93}),bayGuides.length);
  marks.name='Original loading bay guide paint';const matrix=new THREE.Matrix4(),rotation=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
  bayGuides.forEach((mark,i)=>marks.setMatrixAt(i,matrix.compose(new THREE.Vector3(mark.x,.34,mark.z),rotation.setFromAxisAngle(up,mark.hdg),new THREE.Vector3(mark.w,1,mark.d))));
  marks.computeBoundingSphere();marks.receiveShadow=true;scene.add(marks);
}

/* ---------------- the rigs ---------------- */
function liveryTex(color, name) {
  return canvasTex(1024, 256, (x, w, h) => {
    x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, w, h); x.fillStyle = '#' + color.toString(16).padStart(6, '0'); x.fillRect(0, h - 46, w, 30); x.fillRect(0, 16, w, 10);
    x.fillStyle = '#12202c'; x.font = 'bold 92px Arial Black, Arial'; x.fillText('TRUCK IT UP!', 40, 128); x.font = 'bold 40px Arial'; x.fillStyle = '#b8860b'; x.fillText('START YO DIESEL · ' + name.toUpperCase(), 44, 182);
  });
}
// Original vehicle kit. +Z forward, dimensions in metres. Static parts are
// grouped by material, and running gear uses separate steer and axle pivots.
// This is presentation only: physics, collision/docking and Truck state remain authoritative.
let rigEnv;
function metalProbe() {
  if (!detail) return null;
  if (!rigEnv) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#84a8ce'); g.addColorStop(.44, '#dce8ed'); g.addColorStop(.51, '#a6b1b0'); g.addColorStop(.62, '#676e6b'); g.addColorStop(1, '#313731');
    x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    const sun = x.createRadialGradient(64, 36, 0, 64, 36, 24);
    sun.addColorStop(0, '#fff7df'); sun.addColorStop(1, 'rgba(255,247,223,0)'); x.fillStyle = sun; x.fillRect(32, 10, 64, 52);
    rigEnv = new THREE.CanvasTexture(c); rigEnv.mapping = THREE.EquirectangularReflectionMapping; rigEnv.colorSpace = THREE.SRGBColorSpace;
  }
  return rigEnv;
}
// Chamfered sectional loft, with actual slopes instead of stacked cubes.
function loft(sections) {
  const pos = [], idx = [], n = 8;
  for (const [z, w, bottom, top, b] of sections) {
    for (const [x,y] of [[-w/2+b,bottom],[w/2-b,bottom],[w/2,bottom+b],[w/2,top-b],[w/2-b,top],[-w/2+b,top],[-w/2,top-b],[-w/2,bottom+b]]) pos.push(x,y,z);
  }
  for (let j=0;j<sections.length-1;j++) for(let k=0;k<n;k++) { const a=j*n+k,b=j*n+(k+1)%n; idx.push(a,b,a+n,b,b+n,a+n); }
  const end=(sections.length-1)*n;for(let k=1;k<n-1;k++)idx.push(0,k+1,k,end,end+k,end+k+1);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
function batchParts(parent) {
  // Combine opaque, untextured stationary parts only. Textured surfaces and
  // independently moving groups stay separate. No effect on game interaction.
  const batches=new Map();
  for(const o of [...parent.children]) if(o.isMesh && !Array.isArray(o.material) && !o.material.map && !o.material.transparent) {
    const key=o.material; if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);
  }
  for(const [mat,parts] of batches) {
    if(parts.length<2)continue;
    const positions=[],normals=[];
    for(const o of parts){o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);
      positions.push(g.getAttribute('position').array);normals.push(g.getAttribute('normal').array);g.dispose();o.geometry.dispose();parent.remove(o);}
    const concat=arrays=>{const a=new Float32Array(arrays.reduce((n,v)=>n+v.length,0));let at=0;for(const v of arrays){a.set(v,at);at+=v.length;}return a;};
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(concat(positions),3));g.setAttribute('normal',new THREE.BufferAttribute(concat(normals),3));g.computeBoundingSphere();
    const mesh=new THREE.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
  }
}
let doorAds = 0;
// Original interior-only options: livery / table driver identity stays fixed.
const CAB_TRIMS=Object.freeze({slate:0x444743,saddle:0x76523b,graphite:0x292d33});
const CAB_SEATS=Object.freeze({standard:[3.45,.28],raised:[3.60,.20],close:[3.34,.46]});
function buildRig(color, name, cabTrim='slate') {
  const rig = new THREE.Group(), tractor = new THREE.Group(), trailer = new THREE.Group(); rig.add(tractor, trailer);
  const envMap=metalProbe();
  const paint=M(color,{metalness:detail?.26:.09,roughness:.34,envMap,envMapIntensity:.65}), chrome=M(0xc7ced4,{metalness:detail?.83:.27,roughness:.29,envMap,envMapIntensity:.85}), black=M(0x202125,{roughness:.83}), rubber=M(0x1a1a1a,{roughness:.94}), interior=M(CAB_TRIMS[cabTrim]??CAB_TRIMS.slate,{roughness:.86}), lamps=M(0xeae5cb,{emissive:0x292617,roughness:.25});
  const trim=M(0x8b9299,{metalness:.35,roughness:.45,envMap}), glass=new THREE.MeshStandardMaterial({color:0xa6c2d3,metalness:.05,roughness:.2,transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide,envMap,envMapIntensity:.35});
  const mesh=(p,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;};
  const add=(p,w,h,d,m,x,y,z)=>{const o=box(w,h,d,m,x,y,z);p.add(o);return o;};
  const cyl=(p,r1,r2,l,m,x,y,z,axis='y',seg=detail?20:12)=>{const o=mesh(p,new THREE.CylinderGeometry(r1,r2,l,seg),m,x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o;};
  const t=tractor;
  // Ladder frame and actual hitch support under the kingpin.
  add(t,.23,.32,9.4,black,-.72,.97,-.83);add(t,.23,.32,9.4,black,.72,.97,-.83);
  for(const z of [-5.35,-3.5,-1,2.7])add(t,1.65,.23,.21,trim,0,.98,z);
  mesh(t,loft([[1.35,2.34,1.36,2.7,.16],[2.0,2.13,1.38,2.75,.14],[3.6,1.9,1.35,2.55,.15],[3.91,1.74,1.39,2.45,.12]]),paint);
  add(t,1.61,1.02,.095,chrome,0,1.96,3.98);
  add(t,1.43,.87,.07,black,0,1.96,4.04);
  for(let k=0;k<9;k++)add(t,1.39,.028,.025,trim,0,1.59+k*.093,4.08);
  mesh(t,loft([[3.83,2.35,.79,1.17,.1],[4.12,2.46,.79,1.17,.10],[4.22,2.32,.82,1.14,.06]]),chrome);
  // Cab bulkhead, sill, real open windshield and side-window apertures.
  mesh(t,loft([[-.72,2.44,1.50,2.73,.12],[1.48,2.40,1.50,2.73,.12],[1.63,2.25,1.50,2.66,.12]]),paint);
  mesh(t,loft([[-.9,2.48,3.78,4.06,.10],[1.05,2.43,3.77,4.06,.10],[1.45,2.32,3.78,4.0,.10]]),paint);
  for(const side of [-1,1]){
    // Sloped pillar aligned with the front glazing, not a solid face.
    const pillar=add(t,.115,1.18,.13,paint,side*1.12,3.23,1.42);pillar.rotation.x=-.18;
    add(t,.13,1.1,.15,paint,side*1.15,3.23,-.66);
    add(t,.09,.11,1.88,black,side*1.155,2.76,.37);
    const sidePane=mesh(t,new THREE.PlaneGeometry(1.8,.94),glass,side*1.19,3.26,.34);sidePane.rotation.y=Math.PI/2;sidePane.castShadow=false;
    add(t,.065,.075,.3,trim,side*1.22,2.49,.15);
    // Wheel arch as a curved surface, above existing rolling radius.
    const f=new THREE.Mesh(new THREE.TorusGeometry(.66,.085,detail?8:5,detail?22:12,Math.PI),paint);f.rotation.y=Math.PI/2;f.position.set(side*1.13,.65,3.0);f.castShadow=true;t.add(f);
    add(t,.52,.32,.44,paint,side*1.13,1.88,3.76);
    add(t,.44,.21,.055,lamps,side*1.13,1.9,4.01);
    add(t,.18,.09,.06,M(0xc57b1f,{emissive:0x362000}),side*1.16,1.47,3.99);
    add(t,.48,.09,1.12,trim,side*1.23,.72,.32);add(t,.40,.085,.91,trim,side*1.23,1.03,.34);
    cyl(t,.40,.40,1.56,chrome,side*1.17,1.15,-1.46,'z');
    for(const z of [-2.13,-.79])cyl(t,.415,.415,.065,black,side*1.17,1.15,z,'z');
    cyl(t,.12,.12,3.38,chrome,side*1.26,2.85,-2.38);cyl(t,.16,.16,1.56,trim,side*1.26,2.45,-2.38);
    cyl(t,.125,.125,.07,black,side*1.26,4.56,-2.38);
    add(t,.43,.055,.055,trim,side*1.37,3.1,1.25);
    add(t,.105,.57,.29,black,side*1.57,3.07,1.25);
    add(t,.09,.47,.25,chrome,side*1.57,3.07,1.08);
    add(t,.18,.16,.045,black,side*1.1,1.1,-4.55);
  }
  const windshield=mesh(t,new THREE.PlaneGeometry(2.12,.97),glass,0,3.25,1.413);windshield.rotation.x=-.18;windshield.castShadow=false;
  const centerPillar=add(t,.07,1.03,.08,black,0,3.25,1.43);centerPillar.rotation.x=-.18;
  mesh(t,loft([[-2.69,2.43,1.62,4.14,.18],[-2.48,2.54,1.62,4.36,.18],[-.85,2.54,1.62,4.36,.18],[-.64,2.42,1.62,4.1,.14]]),paint);
  add(t,2.28,.16,2.0,black,0,1.64,-1.65);
  add(t,2.15,.25,.58,interior,0,2.59,1.06);add(t,1.98,.10,.35,black,0,2.75,1.17);
  // Dashboard and a visible, separately animated steering wheel.
  const panel=add(t,.80,.30,.14,black,-.51,2.65,.82);panel.rotation.x=-.31;
  const gaugeFace=detail?M(0xb2ae93,{roughness:.7}):M(0x938f7b,{roughness:.8});
  for(const x of [-.78,-.48,-.18]){const dial=cyl(t,.106,.106,.04,gaugeFace,x,2.72,.72,'z');dial.rotation.x=Math.PI/2-.31;}
  const steering=new THREE.Group();steering.position.set(-.58,2.80,.64);steering.rotation.x=-.43;t.add(steering);
  const steerWheel=mesh(steering,new THREE.TorusGeometry(.205,.026,detail?8:5,detail?28:16),black);
  add(steering,.34,.035,.045,trim,0,0,0);add(steering,.035,.19,.045,trim,0,-.09,0);add(steering,.14,.12,.05,black,0,0,0);
  const wheelFrame=new THREE.Group();steering.add(wheelFrame);steering.remove(steerWheel);wheelFrame.add(steerWheel);
  // The wheel rim and spokes rotate together; each wheel steering joint stays separate.
  for(const o of [...steering.children])if(o!==wheelFrame){steering.remove(o);wheelFrame.add(o);}
  add(t,.62,.17,.58,interior,-.58,2.04,.08);add(t,.62,.67,.18,interior,-.58,2.36,-.31);
  add(t,.62,.17,.58,interior,.58,2.04,.08);add(t,.62,.67,.18,interior,.58,2.36,-.31);
  add(t,2.4,.12,1.1,trim,0,1.31,-4.88);cyl(t,.65,.65,.13,black,0,1.41,-5.4);
  // Rounded industrial tyre shoulders, inset rim and hub. Pivot order is yaw
  // then local axle rotation; axle is X, never vehicle pitch.
  const wheels=[],wheelG=new THREE.LatheGeometry([new THREE.Vector2(.29,-.16),new THREE.Vector2(.44,-.17),new THREE.Vector2(.505,-.13),new THREE.Vector2(.52,-.075),new THREE.Vector2(.52,.075),new THREE.Vector2(.505,.13),new THREE.Vector2(.44,.17),new THREE.Vector2(.29,.16),new THREE.Vector2(.29,-.16)],detail?24:12);wheelG.rotateZ(Math.PI/2);
  const wheel=(parent,x,z,dual)=>{const w=new THREE.Group(),roll=new THREE.Group();w.name='steer pivot';roll.name='axle roll';w.add(roll);
    mesh(roll,wheelG,rubber);if(dual)mesh(roll,wheelG,rubber,-.345*Math.sign(x));
    cyl(roll,.335,.335,.32,trim,0,0,0,'x');cyl(roll,.24,.24,.10,chrome,.165*Math.sign(x),0,0,'x');cyl(roll,.105,.105,.09,black,.22*Math.sign(x),0,0,'x');
    if(detail)for(let k=0;k<6;k++){const a=k*Math.PI/3;cyl(roll,.023,.023,.035,black,.23*Math.sign(x),Math.sin(a)*.19,Math.cos(a)*.19,'x',6);}
    w.position.set(x,.52,z);parent.add(w);wheels.push(w);return w;};
  const steerL=wheel(t,-1.17,3.0,false),steerR=wheel(t,1.17,3.0,false);
  for(const z of [-2.75,-4.05])for(const side of [-1,1])wheel(t,side*1.16,z,true);
  // 53-foot dry van: livery preserved exactly in content, with aluminium
  // rails, chassis, hinge stanchions, rear impact guard and reflective strips.
  const sideM=new THREE.MeshStandardMaterial({map:liveryTex(color,name),roughness:.72,metalness:.04}), white=M(0xe2e4e4,{roughness:.65}), rear=M(0xb6bec4,{metalness:.24,roughness:.55,envMap});
  mesh(trailer,new THREE.BoxGeometry(2.6,3.0,16.0),[sideM,sideM,white,white,white,rear],0,2.85,-8);
  { const ad=campaignSign({kind:'poster',w:1.9,k:doorAds++});ad.position.set(0,2.9,-16.13);ad.rotation.y=Math.PI;trailer.add(ad); } // the livery stays on the sides; the campaign sign rides on the doors
  for(const side of [-1,1]){
    add(trailer,.08,.12,16.08,trim,side*1.3,1.37,-8);add(trailer,.08,.10,16.08,trim,side*1.3,4.32,-8);
    add(trailer,.06,3.05,.105,trim,side*1.30,2.85,-15.96);add(trailer,.06,3.05,.105,trim,side*1.30,2.85,-.02);
    add(trailer,.20,.97,.21,trim,side*.90,.82,-3);add(trailer,.35,.10,.42,black,side*.90,.36,-3);
    add(trailer,.23,1.38,.14,black,side*1.10,1.01,-15.48);
    for(let k=0;k<8;k++)add(trailer,.025,.075,.76,k%2?white:lamps,side*1.35,1.38,-1.2-k*1.95);
    for(const z of [-11.85,-13.15])wheel(trailer,side*1.16,z,true);
    for(const x of [side*.32,side*.91])cyl(trailer,.028,.028,2.77,trim,x,2.85,-16.04);
    for(const y of [1.65,2.83,4.05])add(trailer,.23,.075,.10,chrome,side*1.02,y,-16.03);
  }
  add(trailer,2.45,.26,15.7,black,0,1.22,-8.0);add(trailer,.04,3,.04,black,0,2.85,-16.025);
  add(trailer,2.53,.18,.18,trim,0,.68,-16.05);for(const side of [-1,1])add(trailer,.13,.66,.18,trim,side*.95,.98,-15.98);
  const tail=[-1,1].map(side=>add(trailer,.23,.12,.055,new THREE.MeshBasicMaterial({color:0x801010}),side*1.05,1.4,-16.065));
  // Batching only stationary opaque parts. Tail lights stay separately addressable.
  batchParts(t);batchParts(trailer);
  rig.userData={tractor,trailer,wheels,steerL,steerR,tail,wheelFrame,cabTrim:interior,spin:0};return rig;
}
function poseRig(rig,t) {
  const u=rig.userData;u.tractor.position.set(t.x,.3,t.z);u.tractor.rotation.y=t.hdg;
  const r=t.trailerRear();u.trailer.position.set(r.kx,.3,r.kz);u.trailer.rotation.y=t.trailerHdg;
  // Integrate actual signed planar displacement; teleports/yard placement
  // must not manufacture wheel spin while stationary.
  if(u.previous && Math.abs(t.v)>.02){const dx=t.x-u.previous.x,dz=t.z-u.previous.z,ds=Math.hypot(dx,dz);if(ds<25||st.phase==='auto')u.spin=(u.spin+Math.sign(t.v)*ds/RIG.tireR)%(Math.PI*2);}
  u.previous={x:t.x,z:t.z};for(const w of u.wheels)w.children[0].rotation.x=u.spin;
  u.steerL.rotation.y=u.steerR.rotation.y=t.steer;u.wheelFrame.rotation.z=-t.steer*3;
  u.tail.forEach(m=>m.material.color.set(t.brake>.1?0xff3030:0x801010));
}

/* ---------------- dice ---------------- */
function pipTex(n) { return canvasTex(128, 128, (x) => { x.fillStyle = '#f7f3ea'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#b91c1c'; const P = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[30, 30], [98, 30], [64, 64], [30, 98], [98, 98]], 6: [[34, 28], [94, 28], [34, 64], [94, 64], [34, 100], [94, 100]] }[n]; for (const [a, b] of P) { x.beginPath(); x.arc(a, b, 12, 0, 7); x.fill(); } }); }
const diceMats = [1, 6, 2, 5, 3, 4].map((n) => new THREE.MeshStandardMaterial({ map: pipTex(n), roughness: 0.35 })); // +x −x +y −y +z −z
const FACE_UP = { 1: new THREE.Euler(0, 0, Math.PI / 2), 6: new THREE.Euler(0, 0, -Math.PI / 2), 2: new THREE.Euler(0, 0, 0), 5: new THREE.Euler(Math.PI, 0, 0), 3: new THREE.Euler(-Math.PI / 2, 0, 0), 4: new THREE.Euler(Math.PI / 2, 0, 0) };
const dice = [0, 1].map((k) => { const d = new THREE.Mesh(new THREE.BoxGeometry(60, 60, 60), diceMats); d.position.set(-80 + k * 160, 32, 300); d.castShadow = true; scene.add(d); return d; });
let diceAnim = null;
function rollDice(vals, done) { diceAnim = { t: 0, vals, done, spin: dice.map(() => new THREE.Vector3(rnd(6, 12), rnd(6, 12), rnd(6, 12))) }; }
function diceFrame(dt) {
  if (!diceAnim) return; const a = diceAnim; a.t += dt; const f = Math.min(1, a.t / 1.5);
  dice.forEach((d, k) => { d.position.y = 32 + (reduceMotion.matches ? 0 : Math.abs(Math.sin(f * Math.PI * 3)) * 140 * (1 - f)); if (f < 1 && !reduceMotion.matches) d.rotation.set(d.rotation.x + a.spin[k].x * dt * (1 - f), d.rotation.y + a.spin[k].y * dt * (1 - f), d.rotation.z + a.spin[k].z * dt * (1 - f)); else if(f >= 1) { d.rotation.copy(FACE_UP[a.vals[k]]); d.rotation.y += k * 0.4; } });
  if (f >= 1) { diceAnim = null; setTimeout(a.done, 350); }
}

/* ---------------- sound: the diesel, the jake, air brakes, the backup alarm ---------------- */
const snd = { ctx: null };
function soundOn() {
  if (snd.ctx) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = snd.ctx = new C();
  snd.master = c.createGain(); snd.master.gain.value = 0.5; snd.master.connect(c.destination);
  const o1 = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); o1.type = 'sawtooth'; o2.type = 'square'; lp.type = 'lowpass'; lp.frequency.value = 420; g.gain.value = 0;
  o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(snd.master); o1.start(); o2.start(); Object.assign(snd, { o1, o2, lp, g });
  const len = c.sampleRate, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; snd.noise = buf;
  const beep = c.createOscillator(), bg = c.createGain(); beep.frequency.value = 1150; beep.type = 'square'; bg.gain.value = 0; beep.connect(bg); bg.connect(snd.master); beep.start(); Object.assign(snd, { bg });
}
function hiss(dur = 0.6, vol = 0.25) { const c = snd.ctx; if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = snd.noise; f.type = 'highpass'; f.frequency.value = 2500; g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur); s.connect(f); f.connect(g); g.connect(snd.master); s.start(); s.stop(c.currentTime + dur); }
function soundFrame(t) {
  if (!snd.ctx || !t) return; const fire = t.rpm / 60 * 3, now = snd.ctx.currentTime, jakeOn = t.throttle < 0.05 && t.rpm > 1100 && t.jake > 0;
  snd.o1.frequency.setTargetAtTime(fire, now, 0.05); snd.o2.frequency.setTargetAtTime(fire / 2, now, 0.05);
  snd.lp.frequency.setTargetAtTime(jakeOn ? 1400 : 260 + t.throttle * 600, now, 0.05);
  snd.g.gain.setTargetAtTime(st.phase === 'drive' ? 0.05 + t.throttle * 0.12 + (jakeOn ? 0.08 * t.jake : 0) : 0, now, 0.08);
  snd.bg.gain.setTargetAtTime(st.phase === 'drive' && st.reverse && Math.floor(now * 2) % 2 === 0 ? 0.04 : 0, now, 0.01);
  if (st.lastBrake > 0.3 && t.brake < 0.05) hiss(0.5, 0.15); st.lastBrake = t.brake;
}
function speak(text) { if (!window.speechSynthesis || st.mute) return; try { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 1.05; window.speechSynthesis.speak(u); } catch { /* */ } }

/* ---------------- game state ---------------- */
let table = null; const rigs = [], trucks = [];
const st = { phase: 'setup', cam: 'table', reverse: false, drive: null, mute: false, t: 0, look: 0, cabSeat:'standard', cabTrim:'slate', padEnabled:false };
const keys = new Set();
function setupMenu() {
  const box = $('sd-seats'); box.textContent = ''; const def = [['You', false], ['Big Mike', true], ['Lady Diesel', true], ['Smokey', true]];
  for (let k = 0; k < 6; k++) {
    const row = document.createElement('div'); row.className = 'sd-seat';
    const on = document.createElement('input'); on.type = 'checkbox'; on.checked = k < 4; on.setAttribute('aria-label', `Seat ${k + 1}`);
    const name = document.createElement('input'); name.type = 'text'; name.value = (def[k] || [`Driver ${k + 1}`])[0]; name.maxLength = 18; name.setAttribute('aria-label', `Seat ${k + 1} name`);
    const ai = document.createElement('select'); ai.innerHTML = '<option value="h">Human</option><option value="ai">AI driver</option>'; ai.value = (def[k] || [0, true])[1] ? 'ai' : 'h'; ai.setAttribute('aria-label', `Seat ${k + 1} driver`);
    const sw = document.createElement('span'); sw.className = 'sd-swatch sd-c' + k;
    row.append(on, sw, name, ai); box.append(row);
  }
  const s = loadSave().diesel; $('sd-record').textContent = s ? `Your record: ${s.wins || 0} win${s.wins === 1 ? '' : 's'} in ${s.games || 0} game${s.games === 1 ? '' : 's'}, ${s.deliveries || 0} loads delivered.` : '';
}
$('sd-start').addEventListener('click', () => {
  const seats = [...document.querySelectorAll('.sd-seat')].map((r, k) => ({ on: r.children[0].checked, name: r.children[2].value.trim() || `Driver ${k + 1}`, ai: r.children[3].value === 'ai', color: COLORS[k] })).filter((x) => x.on);
  if (seats.length < 2) { toast('Truck It Up needs 2 to 6 drivers.'); return; }
  if (!seats.some((x) => !x.ai)) { toast('Seat at least one human driver.'); return; }
  st.dockMode = $('sd-dock').value; st.drivePolicy = $('sd-drive').value; soundOn();
  st.cabSeat=Object.hasOwn(CAB_SEATS,$('sd-seat-view')?.value)?$('sd-seat-view').value:'standard';
  st.cabTrim=Object.hasOwn(CAB_TRIMS,$('sd-cab-trim')?.value)?$('sd-cab-trim').value:'slate';
  st.padEnabled=!!$('sd-gamepad')?.checked; resetDrivePad();
  table = new Table(seats); for (const r of rigs) scene.remove(r); rigs.length = 0; trucks.length = 0;
  table.drivers.forEach((d, k) => { const rig = buildRig(d.color, d.name, d.ai?'slate':st.cabTrim); scene.add(rig); rigs.push(rig); const t = new Truck(16000); parkAt(t, 0, k); trucks.push(t); poseRig(rig, t); });
  $('sd-setup').hidden = true; $('sd-hud').hidden = false; patchSave((s) => { s.diesel = s.diesel || {}; s.diesel.games = (s.diesel.games || 0) + 1; });
  speak('Dispatch to all drivers. Everybody starts at Kansas City GO with fifty thousand dollars. First to a million wins.');
  nextTurn();
});
/** Park a truck in a stop's yard, nose to the road (slot k spreads the trucks out). */
function parkAt(t, i, k = 0) { const d = depots[i], [nx, nz] = outward(i), side = new THREE.Vector3(Math.cos(d.face), 0, -Math.sin(d.face)); t.place(d.lotC.x + side.x * (-40 + k * 16) + nx * 10, d.lotC.z + side.z * (-40 + k * 16) + nz * 10, Math.atan2(-nx, -nz)); t.v = 0; }

/* ---------------- turns ---------------- */
function nextTurn() {
  renderBoardPanel();
  if (table.phase === 'win') return gameOver();
  const d = table.cur; st.phase = 'table'; st.cam = 'table'; $('sd-broker').hidden = true; $('sd-card').hidden = true; $('sd-drivehud').hidden = true;
  $('sd-turn').textContent = `${d.name === 'You' ? 'Your' : d.name + '\u2019s'} turn — ${money(d.cash)} · at ${ROUTE[d.pos][0]}`;
  if (d.ai) { $('sd-roll').hidden = true; setTimeout(() => doRoll(), 900); } else { $('sd-roll').hidden = false; $('sd-roll').focus(); }
}
function doRoll() { if (table.phase !== 'roll') return; $('sd-roll').hidden = true; const v = table.roll(); rollDice(v, () => showBroker(v)); hiss(0.2, 0.05); }
$('sd-roll').addEventListener('click', doRoll);
function showBroker(v) {
  if (table.phase !== 'move') return;
  const d = table.cur, opts = table.options(), box = $('sd-options'); box.textContent = '';
  $('sd-dice').textContent = `${d.name} rolled ${v[0]} and ${v[1]}.`;
  const lines = [`Dispatch to ${d.name}. You rolled ${v[0]} and ${v[1]}.`];
  for (const o of opts) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sd-opt' + (o.freight ? ' pay' : o.skip || o.repair ? ' bad' : ''); b.textContent = brokerLine(o); lines.push(b.textContent);
    b.addEventListener('click', () => choose(o.steps)); box.append(b);
  }
  $('sd-broker').hidden = false; if (!d.ai) speak(lines.join(' '));
  if (d.ai) setTimeout(() => choose(table.aiChoose()), 1600);
}
function choose(steps) {
  if (table.phase !== 'move') return; $('sd-broker').hidden = true;
  const d = table.cur, from = d.pos, k = table.turn, s = settleOnly(from, steps);
  const human = !d.ai && st.drivePolicy !== 'auto';
  if (human && (s.freight || s.go || s.name === 'Flat Tire' || s.name === 'Storm' || s.name === 'Jail')) startDrive(k, from, steps, s);
  else autoMove(k, from, steps, s);
}
const settleOnly = (pos, steps) => { const o = table.options().find((x) => x.steps === steps); return o; };

/** AI turns (and "let dispatch drive it"): the rig rolls around the loop at speed to its new yard. */
function autoMove(k, from, steps, s) {
  st.phase = 'auto'; st.cam = 'follow'; const t = trucks[k];
  const s0 = STOP_S[from], s1 = s0 + steps * (LOOP / 24) - (STOP_S[from] - s0), dist = ((STOP_S[(from + steps) % 24] - s0 + LOOP) % LOOP) || LOOP;
  st.auto = { k, t: 0, dur: clamp(dist / 900, 2.5, 7), s0, dist, steps, s }; void s1;
  st.follow = k;
}
function autoFrame(dt) {
  const a = st.auto; if (!a) return; a.t += dt; const f = Math.min(1, a.t / a.dur), e = f * f * (3 - 2 * f), p = pointAt(a.s0 + a.dist * e), t = trucks[a.k];
  t.x = p.x + Math.cos(p.hdg) * -5.5; t.z = p.z - Math.sin(p.hdg) * -5.5; t.hdg = p.hdg; t.trailerHdg = p.hdg; t.v = 30 * Math.sin(Math.PI * f); poseRig(rigs[a.k], t);
  if (f >= 1) { st.auto = null; finishMove(a.k, a.steps, a.s); }
}
function finishMove(k, steps, s) {
  const d = table.drivers[k], before = d.cash; table.move(steps);
  parkAt(trucks[k], d.pos, k); poseRig(rigs[k], trucks[k]);
  const msg = s.name === 'Go to Jail' ? `${d.name}: detour! Straight to Jail — miss your next turn, no GO payday.` : s.name === 'Storm' ? `${d.name}: storm — road closed. Miss your next turn.` : s.name === 'Flat Tire' ? `${d.name}: flat tire. Road service ${money(10000)}, end your turn.` : s.freight ? `${d.name} delivered ${ROUTE[s.stop][2].toLowerCase()} in ${ROUTE[s.stop][0]}: ${money(s.freight)}${s.go ? ` + GO ${money(s.go)}` : ''}.` : s.go ? `${d.name}: Kansas City payday, ${money(s.go)}.` : `${d.name}: just visiting the Jail lot.`;
  toast(msg, 4500); if (!d.ai) { speak(msg); if (s.freight) patchSave((sv) => { sv.afk = (sv.afk ?? 250) + 5; sv.diesel = sv.diesel || {}; sv.diesel.deliveries = (sv.diesel.deliveries || 0) + 1; }); }
  void before;
  if (table.phase === 'quiz') return showCard();
  setTimeout(nextTurn, 1800);
}
function showCard() {
  const d = table.cur, c = table.card; $('sd-q').textContent = c.q; const box = $('sd-answers'); box.textContent = '';
  for (const a of c.answers) { const b = document.createElement('button'); b.type = 'button'; b.className = 'sd-opt'; b.textContent = a; b.addEventListener('click', () => answer(a)); box.append(b); }
  $('sd-card-who').textContent = `FREIGHT MATH · ${d.name} · answer right for $10,000`; $('sd-card').hidden = false; st.phase = 'card'; st.cam = 'table';
  if (d.ai) setTimeout(() => answer(table.aiAnswer()), 1800); else speak(c.q);
}
function answer(a) {
  if (table.phase !== 'quiz') return; const d = table.cur, human = !d.ai, ok = table.answer(a); $('sd-card').hidden = true;
  toast(ok ? `${d.name}: correct — Freight Math pays $10,000.` : `${d.name}: the answer was ${table.lastAnswer.correct}. You keep your freight payout.`, 3500);
  if (human && ok) patchSave((sv) => { sv.afk = (sv.afk ?? 250) + 2; });
  setTimeout(nextTurn, 1500);
}
function gameOver() {
  record.end(`${table.winner.name} wins`);
  const w = table.winner; st.phase = 'over'; renderBoardPanel(); $('sd-turn').textContent = `${w.name} WINS`;
  const human = !w.ai; if (human) patchSave((sv) => { sv.afk = (sv.afk ?? 250) + 500; sv.diesel = sv.diesel || {}; sv.diesel.wins = (sv.diesel.wins || 0) + 1; });
  $('sd-over-title').textContent = `${w.name.toUpperCase()} WINS THE MILLION-DOLLAR FREIGHT RUN`;
  $('sd-over-text').textContent = `${w.name} ended a turn with ${money(w.cash)}.${human ? ' +500 play credits.' : ''} Final: ${table.drivers.map((d) => `${d.name} ${money(d.cash)}`).join(' · ')}.`;
  $('sd-over').hidden = false; speak(`${w.name} wins the million dollar freight run.`);
}
$('sd-again').addEventListener('click', () => { $('sd-over').hidden = true; $('sd-hud').hidden = true; $('sd-setup').hidden = false; st.phase = 'setup'; setupMenu(); });

/* ---------------- you drive ---------------- */
function startDrive(k, from, steps, s) {
  st.phase = 'drive'; st.cam = 'chase'; st.reverse = false; resetDrivePad(); const t = trucks[k]; t.load = s.freight ? 9000 + s.freight / 8 : 6000; // gross stays under the 80,000-lb limit
  const target = (from + steps) % 24, dist = ((STOP_S[target] - STOP_S[from] + LOOP) % LOOP) || LOOP;
  st.drive = { k, from, steps, s, target, dist, startS: STOP_S[from], prog: 0, stage: 'road', door: s.freight || s.go ? depots[target].doors[Math.min(3, k % 4)] : null, t0: st.t, jackT: 0 };
  // roll out of the yard onto the highway shoulder, heading clockwise
  const p = pointAt(STOP_S[from] + 40); t.place(p.x + Math.cos(p.hdg) * -10, p.z - Math.sin(p.hdg) * -10, p.hdg); t.gear = 1; t.park = false;
  $('sd-drivehud').hidden = false; renderBoardPanel();
  const where = ROUTE[target][0]; toast(`Haul it to ${where} — ${(dist / 1609).toFixed(1)} miles clockwise. ${coarse?'GAS / BRAKE, arrows to steer; AUTO lets dispatch take the highway.':"W/S throttle & brake, A/D steer, J lets dispatch's autopilot take the highway."}`, 7000);
  speak(`Load's on. ${where}, ${(dist / 1609).toFixed(1)} miles. Keep it under sixty-five.`);
}
// Standard gamepad opt-in. A newly connected/re-focused pad must first be
// neutral; a held trigger never starts a vehicle accidentally. No new physics.
const neutralPad=()=>({index:null,armed:false,y:false});
let padState=neutralPad();
function resetDrivePad(){padState=neutralPad();}
function sampleDrivePad(pads, previous, enabled) {
  const empty={throttle:0,brake:0,steer:0,camera:false,connected:false};
  if(!enabled)return {state:neutralPad(),input:empty};
  const valid=p=>p?.connected&&p.mapping==='standard'&&p.axes?.length>=1&&p.buttons?.length>=8;
  const pad=Array.from(pads||[]).find(p=>valid(p)&&p.index===previous.index)||Array.from(pads||[]).find(valid);
  if(!pad)return {state:neutralPad(),input:empty};
  const state=previous.index===pad.index?{...previous}:{...neutralPad(),index:pad.index};
  const raw=(v,min,max)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):0;
  const dead=(v,d)=>Math.abs(v)<=d?0:Math.sign(v)*(Math.abs(v)-d)/(1-d);
  const steer=-dead(raw(pad.axes[0],-1,1),.12);
  const throttle=dead(raw(pad.buttons[7]?.value,0,1),.05),brake=dead(raw(pad.buttons[6]?.value,0,1),.05);
  const y=!!pad.buttons[3]?.pressed;
  if(!state.armed){state.armed=!steer&&!throttle&&!brake&&!y;state.y=y;return {state,input:{...empty,connected:true}};}
  const camera=y&&!state.y;state.y=y;
  return {state,input:{throttle:brake>0?0:throttle,brake,steer,camera,connected:true}};
}
function readDrivePad(){
  const enabled=st.padEnabled&&st.phase==='drive'&&!document.hidden&&document.hasFocus();
  let pads=[];if(enabled)try{pads=navigator.getGamepads?.()||[];}catch{}
  const result=sampleDrivePad(pads,padState,enabled);
  padState=result.state;if(result.input.camera)cycleCamera();return result.input;
}
function cycleCamera(){st.cam=st.cam==='chase'?'cab':st.cam==='cab'?'dock':'chase';}
function driveInput() {
  const touch = st.touch || {};
  const thr = keys.has('KeyW') || keys.has('ArrowUp') || touch.gas ? 1 : 0, brk = keys.has('KeyS') || keys.has('ArrowDown') || keys.has('Space') || touch.brake ? 1 : 0;
  const steer = ((keys.has('KeyA') || keys.has('ArrowLeft') || touch.left ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') || touch.right ? 1 : 0));
  const pad=readDrivePad();
  // Existing digital controls retain priority; do not mix opposing inputs.
  const digitalActive=thr||brk||steer||keys.has('KeyA')||keys.has('KeyD')||keys.has('ArrowLeft')||keys.has('ArrowRight')||touch.left||touch.right;
  return digitalActive ? { throttle:thr,brake:brk,steer,reverse:st.reverse } :
    { throttle:pad.throttle,brake:pad.brake,steer:pad.steer,reverse:st.reverse };
}
function driveFrame(dt) {
  const D = st.drive, t = trucks[D.k]; if (!D) return;
  let inp = driveInput();
  // dispatch autopilot: holds the right lane at 62 mph and stops at your exit
  if (D.stage === 'auto') {
    const pr = project(t.x, t.z), ahead = pointAt(pr.s + 30), want = Math.atan2(ahead.x - Math.cos(ahead.hdg) * 5.5 - t.x, ahead.z + Math.sin(ahead.hdg) * 5.5 - t.z);
    const rem = (D.startS + D.dist - pr.s + LOOP * 2) % LOOP, vWant = rem < 700 ? Math.max(5, rem / 700 * 27) : 27.7;
    inp = { throttle: t.v < vWant - 1 ? 0.8 : 0, brake: t.v > vWant + 1 ? 0.5 : 0, steer: clamp(wrap(want - t.hdg) * 3, -1, 1), reverse: false };
    if (rem < 140 || rem > LOOP - 50) { D.stage = 'road'; toast('Autopilot off — take your exit and pull into the lot.', 3000); }
  }
  const sub = D.stage === 'auto' ? 6 : 1;
  for (let i = 0; i < sub; i++) {
    const pr = project(t.x, t.z), lot = depots.find((d) => Math.hypot(d.lotC.x - t.x, d.lotC.z - t.z) < 85);
    t.offroad = pr.d > 18 && !lot ? 1 : 0;
    t.step(dt, inp);
  }
  poseRig(rigs[D.k], t);
  if (t.jackknifed) { D.jackT += dt; if (D.jackT > 2) { toast('Jackknifed! The wrecker straightened you out. Easy on the brakes in the turns.', 4000); t.jackknifed = false; t.trailerHdg = t.hdg; t.v = 0; D.jackT = 0; } }
  const pr = project(t.x, t.z); D.prog = (pr.s - D.startS + LOOP) % LOOP; if (D.prog > LOOP - 200) D.prog = 0;
  const dep = depots[D.target], toLot = Math.hypot(dep.lotC.x - t.x, dep.lotC.z - t.z);
  // arrival
  if (D.stage !== 'dock' && toLot < 80 && D.prog > D.dist - 400) {
    if (!D.door) { if (Math.abs(t.v) < 1) { endDrive(); } else if (!D.saidStop) { D.saidStop = true; toast(`Pull into the ${ROUTE[D.target][0]} lot and stop.`, 3000); } }
    else { D.stage = 'dock'; st.cam = 'dock'; toast(`Back it into door ${depots[D.target].doors.indexOf(D.door) + 1} — R for reverse, watch the trailer swing. Y lets the yard dog do it.`, 7000); doorMarker.visible = true; doorMarker.position.set(D.door.x, 0.1, D.door.z); doorMarker.rotation.y = D.door.hdg; }
  }
  if (D.stage === 'dock' && D.door) {
    const r = t.trailerRear(), dd = Math.hypot(r.x - D.door.x, r.z - D.door.z), ang = Math.abs(wrap(t.trailerHdg - D.door.hdg));
    $('sd-dockinfo').textContent = `DOOR: ${dd.toFixed(1)} m · trailer ${(ang * 57.3).toFixed(0)}° off`;
    if (dd < 1.6 && ang < 0.14 && Math.abs(t.v) < 0.4) { toast(`Docked at door ${depots[D.target].doors.indexOf(D.door) + 1}. Clean.`, 2500); hiss(0.8, 0.2); endDrive(true); }
  } else $('sd-dockinfo').textContent = '';
  hudDrive(t, D, toLot);
}
function yardDog() { const D = st.drive; if (!D || D.stage !== 'dock') return; const t = trucks[D.k], h = D.door.hdg; const kx = D.door.x + Math.sin(h) * RIG.trailerLen, kz = D.door.z + Math.cos(h) * RIG.trailerLen; t.place(kx + Math.sin(h) * RIG.kingpinBack, kz + Math.cos(h) * RIG.kingpinBack, h); poseRig(rigs[D.k], t); toast('The yard dog backed it in for you.', 2500); endDrive(false); }
function endDrive(clean) {
  const D = st.drive; st.drive = null; doorMarker.visible = false; $('sd-drivehud').hidden = true; trucks[D.k].v = 0;
  if (clean) patchSave((sv) => { sv.afk = (sv.afk ?? 250) + 3; });
  finishMove(D.k, D.steps, D.s);
}
const doorMarker = new THREE.Group(); { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 18), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.35, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.z = 9; doorMarker.add(m); doorMarker.visible = false; scene.add(doorMarker); }
function hudDrive(t, D, toLot) {
  st.hudT = (st.hudT || 0) - 0.016; if (st.hudT > 0) return; st.hudT = 0.1;
  $('sd-mph').textContent = Math.round(Math.abs(t.mph)); $('sd-rpm').value = t.rpm / 2200; $('sd-rpm-t').textContent = `${Math.round(t.rpm)} rpm`;
  $('sd-gear').textContent = st.reverse ? 'R' : `${t.auto ? 'A' : 'M'}${t.gear}`;
  $('sd-air').textContent = `AIR ${t.psi} psi`; $('sd-air').classList.toggle('low', t.psi < 70);
  $('sd-fuel').textContent = `FUEL ${Math.round(t.fuelGal)} gal`; $('sd-jake').textContent = `JAKE ${['OFF', 'LOW', 'MED', 'HIGH'][t.jake]}`;
  $('sd-load').textContent = `${Math.round(t.mass * 2.2046).toLocaleString()} lb gross${t.offroad ? ' · OFF THE ROAD' : ''}`;
  const rem = Math.max(0, D.dist - D.prog); $('sd-nav').textContent = D.stage === 'dock' ? `${ROUTE[D.target][0].toUpperCase()} · back into the green door` : `${ROUTE[D.target][0].toUpperCase()} · ${(rem / 1609).toFixed(2)} mi${rem < 500 ? ' · EXIT NOW — pull into the lot' : ''}${D.stage === 'auto' ? ' · AUTOPILOT' : ''}`;
  $('sd-speedwarn').hidden = !(t.mph > 70); void toLot;
}

/* ---------------- input ---------------- */
addEventListener('keydown', (e) => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; keys.add(e.code);
  if (st.phase === 'table' && (e.code === 'Space' || e.code === 'Enter') && !$('sd-roll').hidden) { e.preventDefault(); doRoll(); }
  if (st.phase !== 'drive' || !st.drive) return; const t = trucks[st.drive.k];
  if (e.code === 'KeyR') { if (Math.abs(t.v) > 0.5) toast('Stop before you shift into reverse.', 1500); else { st.reverse = !st.reverse; toast(st.reverse ? 'REVERSE (beep beep beep)' : 'DRIVE', 1200); } }
  if (e.code === 'KeyE') { t.jake = (t.jake + 1) % 4; toast(`Engine brake ${['OFF', 'LOW', 'MED', 'HIGH'][t.jake]}`, 1000); }
  if (e.code === 'KeyQ') { t.auto = !t.auto; toast(t.auto ? 'Automated shifting' : 'Manual: Shift up / Ctrl down', 1600); }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') t.shift(1); if (e.code === 'ControlLeft' || e.code === 'ControlRight') t.shift(-1);
  if (e.code === 'KeyV' && !e.repeat) cycleCamera();
  if (e.code === 'KeyJ' && st.drive.stage === 'road') { st.drive.stage = 'auto'; toast('Dispatch autopilot has the highway (6×). It hands back before your exit.', 3000); }
  if (e.code === 'KeyY') yardDog();
  if (e.code === 'KeyP') t.park = !t.park;
  if (e.code === 'KeyH') document.body.classList.toggle('sd-help');
});
addEventListener('keyup', (e) => keys.delete(e.code));
st.touch = {}; const touchPointers = new Map();
function releaseInputs(){keys.clear();touchPointers.clear();resetDrivePad();for(const k of Object.keys(st.touch))st.touch[k]=false;}
addEventListener('gamepaddisconnected',resetDrivePad);
addEventListener('blur',releaseInputs);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseInputs();});
document.querySelectorAll('[data-t]').forEach(b=>{const k=b.dataset.t;
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);touchPointers.set(e.pointerId,k);st.touch[k]=true;});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{touchPointers.delete(e.pointerId);st.touch[k]=[...touchPointers.values()].includes(k);});
});
document.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => dispatchEvent(new KeyboardEvent('keydown', { code: b.dataset.k }))));
let drag=null; const stageCanvas=renderer.domElement; stageCanvas.addEventListener('pointerdown',e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX};stageCanvas.setPointerCapture?.(e.pointerId);});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stageCanvas.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null;});
addEventListener('blur',()=>drag=null);stageCanvas.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;st.look-=(e.clientX-drag.x)*.005;drag.x=e.clientX;});

/* ---------------- the board panel: tokens on the real board art ---------------- */
const bp = $('sd-board'), bx = bp.getContext('2d'), boardImg = new Image(); boardImg.src = 'truck-it-up-board.webp'; boardImg.onload = () => renderBoardPanel();
function cellOf(i) { if (i <= 6) return [i, 0]; if (i <= 12) return [6, i - 6]; if (i <= 18) return [6 - (i - 12), 6]; return [0, 6 - (i - 18)]; }
function renderBoardPanel() {
  const W = bp.width; bx.clearRect(0, 0, W, W); if (boardImg.complete) bx.drawImage(boardImg, 0, 0, W, W);
  if (!table) return; const cell = W / 7;
  table.drivers.forEach((d, k) => { const [c, r] = cellOf(d.pos); bx.fillStyle = '#' + d.color.toString(16).padStart(6, '0'); bx.strokeStyle = '#111'; bx.lineWidth = 2; bx.beginPath(); bx.arc(c * cell + cell * (0.25 + (k % 3) * 0.25), r * cell + cell * (0.7 + Math.floor(k / 3) * 0.18), cell * 0.1, 0, 7); bx.fill(); bx.stroke(); });
  const list = $('sd-drivers'); list.textContent = '';
  table.drivers.forEach((d, k) => { const li = document.createElement('li'); li.className = (k === table.turn ? 'cur ' : '') + 'sd-c' + k; li.textContent = `${d.name}${d.ai ? ' (AI)' : ''} · ${money(d.cash)} · ${ROUTE[d.pos][0]}${d.skip ? ' · misses next turn' : ''}`; const bar = document.createElement('i'); bar.style.width = `${Math.min(100, d.cash / WIN_CASH * 100)}%`; li.append(bar); list.append(li); });
}

/* ---------------- cameras + loop ---------------- */
let last = performance.now();
const rain = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3000 * 3).map(() => rnd(-40, 40)), 3)), new THREE.PointsMaterial({ color: 0xaab4c0, size: 0.12, transparent: true, opacity: 0.7 })); rain.visible = false; scene.add(rain);
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; record.frame(raw, dt); st.t += dt;
  diceFrame(dt); if (st.phase === 'auto') autoFrame(dt); if (st.phase === 'drive') driveFrame(dt);
  for (const d of depots) for (const l of d.lights || []) l.material.color.set(reduceMotion.matches || Math.floor(st.t * 4) % 2 ? 0xff2a2a : 0x2a5aff);
  const D = st.drive, k = D ? D.k : st.follow ?? 0, t = trucks[k];
  if (st.cam === 'table' || !t) { const a = (reduceMotion.matches ? 0 : st.t * 0.05) + st.look; camera.position.set(Math.sin(a) * 2600, 2300, Math.cos(a) * 2600); camera.lookAt(0, 0, 0); }
  else if (st.cam === 'cab') { const [height,forward]=CAB_SEATS[st.cabSeat]||CAB_SEATS.standard; camera.position.set(t.x + Math.sin(t.hdg) * forward - Math.cos(t.hdg) * .57, height, t.z + Math.cos(t.hdg) * forward + Math.sin(t.hdg) * .57); camera.rotation.set(-.035, t.hdg + Math.PI + st.look, 0, 'YXZ'); }
  else if (st.cam === 'dock') { const r = t.trailerRear(); camera.position.set((t.x + r.x) / 2 + Math.sin(t.hdg) * 6, 36, (t.z + r.z) / 2 + Math.cos(t.hdg) * 6); camera.lookAt((t.x + r.x) / 2, 0, (t.z + r.z) / 2); }
  else { const h = t.trailerHdg + st.look, narrow=camera.aspect<.75, short=coarse&&camera.aspect>1.4, distance=narrow?43:short?36:32, offset=narrow?2.5:short?4:7, target=new THREE.Vector3(t.x-Math.sin(h)*distance+Math.cos(h)*offset,narrow||short?13:11,t.z-Math.cos(h)*distance-Math.sin(h)*offset); if (reduceMotion.matches || camera.position.distanceTo(target) > 200) camera.position.copy(target); else camera.position.lerp(target, Math.min(1, dt * 3)); camera.lookAt(t.x+Math.sin(t.hdg)*(narrow?1:short?2:8),2.5,t.z+Math.cos(t.hdg)*(narrow?1:short?2:8)); }
  renderer.shadowMap.enabled = detail || st.cam !== 'table';
  if (st.cam === 'table') { scene.fog.near = 3000; scene.fog.far = 14000; if (camera.near !== 20) { camera.near = 20; camera.updateProjectionMatrix(); } } else { scene.fog.near = 400; scene.fog.far = 5200; const near=st.cam==='cab'?.08:.3; if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); } }
  // storm weather near the storm stops
  const storm = t && st.cam !== 'table' && depots.some((d) => d.storm && Math.hypot(d.lotC.x - t.x, d.lotC.z - t.z) < 500);
  rain.visible = !!storm && !reduceMotion.matches; if (rain.visible) { rain.position.copy(camera.position); const p = rain.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * 30; if (y < -20) y = 30; p.setY(i, y); } p.needsUpdate = true; }
  if (storm) { scene.background.set(0x5a6470); hemi.intensity = 0.55; sun.intensity = 0.6; } else if (st.wasStorm) kcSky.refresh(); st.wasStorm = !!storm; // a stop's storm, else the real KC sky
  const fx = t && st.cam !== 'table' ? t : { x: 0, z: 0 }; sun.position.set(fx.x + 120, 300, fx.z + 80); sun.target.position.set(fx.x, 0, fx.z);
  soundFrame(D ? t : null);
  renderer.render(scene, camera);
}
const kcSky = createKCSky(THREE, { scene, camera, selfTick: true }); // real Kansas City time and weather (kc-sky.js)
window.__kcSky = kcSky;
setupMenu(); requestAnimationFrame(loop);
window.StartYoDiesel = { get table() { return table; }, st, trucks, rigs, depots, keys, project, pointAt, STOP_S, LOOP, doRoll, choose, answer, yardDog, nextTurn, stopXZ, simulate(sec) { for (let i = 0; i < sec * 30; i++) { if (st.phase === 'drive') driveFrame(1 / 30); else if (st.phase === 'auto') autoFrame(1 / 30); } } };
void START_CASH; void JAIL;
