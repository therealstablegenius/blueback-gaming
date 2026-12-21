/**
 * BLUEBACK ESTATES — inside the house. Walk in the front door of any estate and the whole mansion is yours,
 * four floors connected by the grand staircase:
 *   BASEMENT  the theater (a wall-size screen), the game room with the billiards table, the wine cellar
 *   GROUND    the foyer, the great room (fireplace, TV), the kitchen and the dining room
 *   SECOND    the master suite (TV), two bedrooms
 *   THIRD     THE VAULT studio (monitors, mixing desk, TV) and the library lounge (TV)
 * Every TV plays MF DOOM: official uploads (MF DOOM's own YouTube "Topic" channel and Stones Throw Records),
 * one live player at a time, fitted over the screen you're looking at. First person: WASD, mouse to look.
 */
import * as THREE from './three.module.js';

export const FLOOR_H = 5.3, LEVELS = 4, GROUND_LEVEL = 1; // levels: 0 basement, 1 ground, 2 second, 3 third
export const LEVEL_NAMES = ['BASEMENT', 'GROUND FLOOR', 'SECOND FLOOR', 'THIRD FLOOR'];
/** MF DOOM on every TV — each id checked against its uploader (YouTube oEmbed): MF Doom - Topic, Stones Throw. */
export const DOOM_VIDEOS = Object.freeze([
  { id: 'gQtKJbptcns', title: 'MF DOOM — Rapp Snitch Knishes', by: 'MF Doom - Topic' },
  { id: 'okYZpiuvQi4', title: 'Madvillain — Money Folder', by: 'Stones Throw' },
  { id: 'x8Ru8d0l_fU', title: 'Madvillain — Meat Grinder', by: 'Stones Throw' },
  { id: 'jytxkJUM_7U', title: "Madvillain — America's Most Blunted", by: 'Stones Throw' },
]);
// the house is 36 × 18 m (x −18…18, z −9…9); the front door is on the +z side at x = 0
const W = 18, D = 9, T = 0.25;
/** The grand staircase: a switchback up the middle of the house (x −2.4…2.4, z −7…+1), two half-width flights per
 *  floor side by side so nobody walks under the flight above. Run L (level L up to L + 1) is on the west half going
 *  north (z +1 → −7) when L is even, on the east half going south (z −7 → +1) when L is odd. */
export const STAIR = Object.freeze({ x0: -2.4, x1: 2.4, zBottom: 1, zTop: -7 });
export function run(L) { if (L < 0 || L >= LEVELS - 1) return null; const even = L % 2 === 0; return { L, x0: even ? STAIR.x0 : 0, x1: even ? 0 : STAIR.x1, zStart: even ? STAIR.zBottom : STAIR.zTop, zEnd: even ? STAIR.zTop : STAIR.zBottom }; }
const inRun = (R, x, z) => R && x > R.x0 && x < R.x1 && z > Math.min(R.zStart, R.zEnd) && z < Math.max(R.zStart, R.zEnd);
const along = (R, z) => Math.min(1, Math.max(0, (z - R.zStart) / (R.zEnd - R.zStart)));
/**
 * One step of walking in the house. p: { x, z, level, on (run index or null) } → the new p plus y (feet height above
 * the ground floor). Walls block; walking into the bottom of a flight climbs it, into the top of the one below goes down.
 */
export function houseStep(p, nx, nz, r = 0.3) {
  if (p.on !== null && p.on !== undefined) {
    const R = run(p.on); nx = Math.min(R.x1 - r, Math.max(R.x0 + r, nx));
    const t = (nz - R.zStart) / (R.zEnd - R.zStart);
    if (t <= 0) return { x: nx, z: R.zStart + Math.sign(R.zStart - R.zEnd) * 0.05, level: R.L, on: null, y: (R.L - GROUND_LEVEL) * FLOOR_H };
    if (t >= 1) return { x: nx, z: R.zEnd + Math.sign(R.zEnd - R.zStart) * 0.05, level: R.L + 1, on: null, y: (R.L + 1 - GROUND_LEVEL) * FLOOR_H };
    return { x: nx, z: nz, level: p.level, on: p.on, y: (R.L - GROUND_LEVEL + t) * FLOOR_H };
  }
  const L = p.level, up = run(L), down = run(L - 1), y = (L - GROUND_LEVEL) * FLOOR_H;
  if (up && inRun(up, nx, nz) && !inRun(up, p.x, p.z)) { if (Math.abs(p.z - up.zStart) < 0.8 && nx > up.x0 + r * 0.5 && nx < up.x1 - r * 0.5) return { x: nx, z: nz, level: L, on: L, y: (L - GROUND_LEVEL + along(up, nz)) * FLOOR_H }; return { ...p, y }; }
  if (down && inRun(down, nx, nz) && !inRun(down, p.x, p.z)) { if (Math.abs(p.z - down.zEnd) < 0.8 && nx > down.x0 + r * 0.5 && nx < down.x1 - r * 0.5) return { x: nx, z: nz, level: L, on: L - 1, y: (L - 1 - GROUND_LEVEL + along(down, nz)) * FLOOR_H }; return { ...p, y }; }
  if (!canStand(L, nx, nz, r)) { if (canStand(L, nx, p.z, r) && !inRun(up, nx, p.z) && !inRun(down, nx, p.z)) return { x: nx, z: p.z, level: L, on: null, y }; if (canStand(L, p.x, nz, r) && !inRun(up, p.x, nz) && !inRun(down, p.x, nz)) return { x: p.x, z: nz, level: L, on: null, y }; return { ...p, y }; }
  return { x: nx, z: nz, level: L, on: null, y };
}
/** Interior walls per level: [x0, z0, x1, z1] (axis-aligned). Gaps are doorways. */
export const WALLS = Object.freeze([
  // basement: theater (west), game room (east, south) and wine cellar (east, north)
  [[-6, -9, -6, 2.5], [-6, 5, -6, 9], [6, -9, 6, 2.5], [6, 5, 6, 9], [6, 0, 10.5, 0], [13, 0, 18, 0]],
  // ground: great room (west), kitchen (east, north), dining (east, south)
  [[-6, -9, -6, 2.5], [-6, 5, -6, 9], [6, -9, 6, 2.5], [6, 5, 6, 9], [6, 0, 10.5, 0], [13, 0, 18, 0]],
  // second: master suite (west), two bedrooms (east)
  [[-6, -9, -6, 2.5], [-6, 5, -6, 9], [6, -9, 6, 2.5], [6, 5, 6, 9], [6, 0, 10.5, 0], [13, 0, 18, 0]],
  // third: the Vault studio (west), the library lounge (east)
  [[-6, -9, -6, 2.5], [-6, 5, -6, 9], [6, -9, 6, 2.5], [6, 5, 6, 9]],
]);
export const ROOMS = Object.freeze([
  [{ name: 'THE THEATER', x0: -18, x1: -6, z0: -9, z1: 9 }, { name: 'THE STAIR HALL', x0: -6, x1: 6, z0: -9, z1: 9 }, { name: 'THE WINE CELLAR', x0: 6, x1: 18, z0: -9, z1: 0 }, { name: 'THE GAME ROOM', x0: 6, x1: 18, z0: 0, z1: 9 }],
  [{ name: 'THE GREAT ROOM', x0: -18, x1: -6, z0: -9, z1: 9 }, { name: 'THE FOYER', x0: -6, x1: 6, z0: -9, z1: 9 }, { name: 'THE KITCHEN', x0: 6, x1: 18, z0: -9, z1: 0 }, { name: 'THE DINING ROOM', x0: 6, x1: 18, z0: 0, z1: 9 }],
  [{ name: 'THE MASTER SUITE', x0: -18, x1: -6, z0: -9, z1: 9 }, { name: 'THE LANDING', x0: -6, x1: 6, z0: -9, z1: 9 }, { name: 'THE BLUE BEDROOM', x0: 6, x1: 18, z0: -9, z1: 0 }, { name: 'THE GOLD BEDROOM', x0: 6, x1: 18, z0: 0, z1: 9 }],
  [{ name: 'THE VAULT · STUDIO', x0: -18, x1: -6, z0: -9, z1: 9 }, { name: 'THE GALLERY', x0: -6, x1: 6, z0: -9, z1: 9 }, { name: 'THE LIBRARY LOUNGE', x0: 6, x1: 18, z0: -9, z1: 9 }],
]);
/** TVs: level, centre (x, y above the floor, z), facing (yaw of the screen's normal), size (w, h), video index. */
export const TVS = Object.freeze([
  { level: 0, x: -17.8, y: 2.6, z: 0, yaw: Math.PI / 2, w: 9, h: 3.9, v: 0, name: 'THE THEATER SCREEN' },
  { level: 0, x: 17.8, y: 2.1, z: 4.5, yaw: -Math.PI / 2, w: 2.6, h: 1.5, v: 3, name: 'GAME ROOM TV' },
  { level: 1, x: -17.8, y: 2.3, z: 0, yaw: Math.PI / 2, w: 3.6, h: 2.0, v: 1, name: 'GREAT ROOM TV' },
  { level: 1, x: 17.8, y: 2.2, z: -4.5, yaw: -Math.PI / 2, w: 2.2, h: 1.25, v: 2, name: 'KITCHEN TV' },
  { level: 2, x: -17.8, y: 2.2, z: 0, yaw: Math.PI / 2, w: 3.2, h: 1.8, v: 3, name: 'MASTER SUITE TV' },
  { level: 2, x: 17.8, y: 2.0, z: -4.5, yaw: -Math.PI / 2, w: 2.2, h: 1.25, v: 0, name: 'BLUE BEDROOM TV' },
  { level: 3, x: -17.8, y: 2.6, z: 0, yaw: Math.PI / 2, w: 3.6, h: 2.0, v: 2, name: 'THE VAULT · MAIN MONITOR' },
  { level: 3, x: 17.8, y: 2.3, z: 0, yaw: -Math.PI / 2, w: 3.2, h: 1.8, v: 1, name: 'LIBRARY TV' },
]);
export const DOOR = Object.freeze({ x: 0, z: 8.4, r: 2.2 }); // inside the front door (ground floor)

/** Can you stand at (x, z) on a level? (walls, the outer shell, and the stairwell opening) */
export function canStand(level, x, z, r = 0.35) {
  if (Math.abs(x) > W - r - T || Math.abs(z) > D - r - T) return false;
  for (const [x0, z0, x1, z1] of WALLS[level]) {
    const lx = Math.min(x0, x1) - T - r, hx = Math.max(x0, x1) + T + r, lz = Math.min(z0, z1) - T - r, hz = Math.max(z0, z1) + T + r;
    if (x > lx && x < hx && z > lz && z < hz) return false;
  }
  // the stairwell: its outer sides, and the rail between the two flights
  if (z < STAIR.zBottom && z > STAIR.zTop && (Math.abs(Math.abs(x) - STAIR.x1) < r + 0.1 || Math.abs(x) < r + 0.05)) return false;
  return true;
}
/** Where the stairs put you: on the run between `from` and `from + 1`, t = 0 at the bottom, 1 at the top. */
export function stairT(z) { return Math.min(1, Math.max(0, (STAIR.zBottom - z) / (STAIR.zBottom - STAIR.zTop))); }
export function inStair(x, z) { return Math.abs(x) < STAIR.x1 && z < STAIR.zBottom && z > STAIR.zTop; }
export function roomAt(level, x, z) { return ROOMS[level].find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) || null; }

/* ---------------- drawing ---------------- */
function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; }
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });

/** Build the interior. Returns { root, levels: [Group], tvs: [{...TV, screen, corners(world)}], doorLight }. */
export function buildHouse(e) {
  const root = new THREE.Group(), levels = [], tvs = [], accent = new THREE.Color(e.accent || '#d4a54a');
  const box = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; g.add(b); return b; };
  const oak = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#6b4526'; x.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#5d3b1f' : '#74502d'; x.fillRect(0, i * 16, w, 15); } for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.1})`; x.fillRect(Math.random() * w, Math.random() * h, 12, 1); } }, [10, 5]), roughness: 0.45 });
  const marble = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#ece8df'; x.fillRect(0, 0, w, h); for (let k = 0; k < 50; k++) { x.strokeStyle = `rgba(120,110,95,${0.08 + Math.random() * 0.12})`; x.lineWidth = 1 + Math.random() * 1.5; x.beginPath(); x.moveTo(Math.random() * w, 0); for (let y = 0; y < h; y += 40) x.lineTo(Math.random() * w, y); x.stroke(); } }, [6, 3]), roughness: 0.15, metalness: 0.05 });
  const carpet = M(0x2b1d3a, { roughness: 1 }), concrete = M(0x3a3a40, { roughness: 0.9 });
  const wallM = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#e7e1d4'; x.fillRect(0, 0, w, h); x.fillStyle = '#d8d0bf'; for (let i = 0; i < w; i += 32) x.fillRect(i, 0, 2, h); }, [8, 1]), roughness: 0.85 });
  const darkWall = M(0x1c1c22, { roughness: 0.95 }), gold = M(accent, { metalness: 0.9, roughness: 0.25 }), black = M(0x0c0c0f, { roughness: 0.4 }), leather = M(0x3a2418, { roughness: 0.55 }), white = M(0xf4f1ea, { roughness: 0.5 });
  const win = new THREE.MeshStandardMaterial({ color: 0x9cc4e4, emissive: 0x9cc4e4, emissiveIntensity: 0.9, roughness: 0.1 });
  const floors = [concrete, marble, oak, oak];
  for (let L = 0; L < LEVELS; L++) {
    const g = new THREE.Group(); g.position.y = (L - GROUND_LEVEL) * FLOOR_H; root.add(g); levels.push(g);
    const wm = L === 0 ? darkWall : wallM;
    // the floor, with the opening over the flight that comes up from below
    const f = floors[L], hole = run(L - 1);
    if (!hole) box(g, 2 * W, 0.3, 2 * D, f, 0, -0.15, 0);
    else { const hx0 = hole.x0, hx1 = hole.x1, hz0 = STAIR.zTop, hz1 = STAIR.zBottom;
      box(g, hx0 + W, 0.3, 2 * D, f, (-W + hx0) / 2, -0.15, 0); box(g, W - hx1, 0.3, 2 * D, f, (W + hx1) / 2, -0.15, 0);
      box(g, hx1 - hx0, 0.3, D - hz1, f, (hx0 + hx1) / 2, -0.15, (D + hz1) / 2); box(g, hx1 - hx0, 0.3, D + hz0, f, (hx0 + hx1) / 2, -0.15, (-D + hz0) / 2); }
    // ceiling (the next floor's underside)
    box(g, 2 * W, 0.2, 2 * D, M(0xf2efe8, { roughness: 0.9 }), 0, FLOOR_H - 0.45, 0).visible = L === LEVELS - 1;
    // outer walls with windows (none in the basement), the front door on the ground floor
    for (const s of [-1, 1]) { box(g, 2 * W, FLOOR_H, T, wm, 0, FLOOR_H / 2 - 0.15, s * D); box(g, T, FLOOR_H, 2 * D, wm, s * W, FLOOR_H / 2 - 0.15, 0); }
    if (L > 0) for (const s of [-1, 1]) for (let x = -15; x <= 15; x += 3.75) { if (L === 1 && s > 0 && Math.abs(x) < 4) continue; box(g, 1.6, 2.5, 0.08, win, x, 2.6, s * (D - 0.16)); }
    if (L === 1) { box(g, 3.2, 3.8, 0.12, M(0x2a1a10, { roughness: 0.4 }), 0, 1.9, D - 0.2); box(g, 0.2, 0.2, 0.2, gold, 1.2, 1.9, D - 0.32); }
    // interior walls
    for (const [x0, z0, x1, z1] of WALLS[L]) { const len = Math.hypot(x1 - x0, z1 - z0), b = box(g, x0 === x1 ? T : len, FLOOR_H, x0 === x1 ? len : T, wm, (x0 + x1) / 2, FLOOR_H / 2 - 0.15, (z0 + z1) / 2); void b; }
    // the flight up from this floor: treads, a gold rail on its open side
    const R = run(L);
    if (R) { const n = 20, cx = (R.x0 + R.x1) / 2, wd = R.x1 - R.x0 - 0.15; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, z = R.zStart + (R.zEnd - R.zStart) * t; box(g, wd, 0.18, 0.42, L === 0 ? concrete : marble, cx, t * FLOOR_H - 0.09, z); }
      const len = Math.hypot(STAIR.zBottom - STAIR.zTop, FLOOR_H), rail = box(g, 0.07, 0.07, len, gold, R.x0 === 0 ? 0.05 : -0.05, FLOOR_H / 2 + 0.95, (STAIR.zBottom + STAIR.zTop) / 2); rail.rotation.x = Math.sign(R.zStart - R.zEnd) * Math.atan2(FLOOR_H, STAIR.zBottom - STAIR.zTop); }
    // the balustrade around the opening (its sides and far end) and the stairwell's outer walls
    if (hole) { const bx = (hole.x0 + hole.x1) / 2; for (const x of [hole.x0, hole.x1]) box(g, 0.08, 1.0, STAIR.zBottom - STAIR.zTop, gold, x === 0 ? 0 : x, 0.5, (STAIR.zBottom + STAIR.zTop) / 2); box(g, hole.x1 - hole.x0, 1.0, 0.08, gold, bx, 0.5, hole.zStart); }
    for (const sx of [-1, 1]) box(g, 0.12, FLOOR_H, STAIR.zBottom - STAIR.zTop, wm, sx * (STAIR.x1 + 0.06), FLOOR_H / 2 - 0.15, (STAIR.zBottom + STAIR.zTop) / 2);
    // lights: a chandelier per room
    for (const r of ROOMS[L]) { const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2; const l = new THREE.PointLight(L === 0 ? 0xffb35a : 0xfff1d6, L === 0 ? 5 : 8, 16, 1.6); l.position.set(cx, FLOOR_H - 1.2, cz); g.add(l); const c = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1d6 })); c.position.copy(l.position); g.add(c); }
    levels[L].userData.furnish = (fn) => fn(g);
  }
  // ---- furniture, room by room ----
  const sofa = (g, x, z, yaw, w = 3.6) => { const s = new THREE.Group(); box(s, w, 0.5, 1.1, leather, 0, 0.45, 0); box(s, w, 0.8, 0.3, leather, 0, 0.9, -0.45); for (const sd of [-1, 1]) box(s, 0.3, 0.7, 1.1, leather, sd * (w / 2 - 0.15), 0.6, 0); s.position.set(x, 0, z); s.rotation.y = yaw; g.add(s); };
  const rug = (g, x, z, w, d, color) => { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(color, { roughness: 1 })); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.02, z); g.add(r); };
  const bed = (g, x, z, yaw, color) => { const b = new THREE.Group(); box(b, 2.2, 0.5, 2.4, M(0x2a1a10), 0, 0.25, 0); box(b, 2.1, 0.3, 2.3, white, 0, 0.62, 0); box(b, 2.1, 0.12, 1.5, M(color), 0, 0.8, 0.35); box(b, 2.3, 1.4, 0.2, M(0x2a1a10), 0, 1.0, -1.25); for (const sd of [-1, 1]) box(b, 0.6, 0.18, 0.35, white, sd * 0.5, 0.85, -0.9); b.position.set(x, 0, z); b.rotation.y = yaw; g.add(b); };
  const shelves = (g, x, z, yaw, w = 4) => { const s = new THREE.Group(); box(s, w, 3.6, 0.4, M(0x4a2f1a), 0, 1.8, 0); const cols = [0x7c2d12, 0x1d4ed8, 0x15803d, 0xa16207, 0x6b21a8, 0xb91c1c]; for (let r = 0; r < 5; r++) for (let i = 0; i < w * 5; i++) { const bk = box(s, 0.16, 0.45 + Math.random() * 0.15, 0.3, M(cols[(i + r) % cols.length]), -w / 2 + 0.15 + i * 0.19, 0.35 + r * 0.7, 0.05); void bk; } s.position.set(x, 0, z); s.rotation.y = yaw; g.add(s); };
  const L0 = levels[0], L1 = levels[1], L2 = levels[2], L3 = levels[3];
  // basement: theater rows, the billiards table, wine racks
  for (let r = 0; r < 3; r++) sofa(L0, -10 + r * 2.4, -1, -Math.PI / 2, 5); for (let r = 0; r < 3; r++) sofa(L0, -10 + r * 2.4, 4.6, -Math.PI / 2, 3);
  rug(L0, -11, 1.5, 9, 14, 0x3b0d0d);
  const pt = new THREE.Group(); box(pt, 2.6, 0.25, 1.5, M(0x14532d, { roughness: 1 }), 0, 0.85, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(pt, 0.15, 0.8, 0.15, M(0x3b2412), sx * 1.15, 0.4, sz * 0.6); box(pt, 2.8, 0.12, 0.12, M(0x3b2412), 0, 1.0, 0.75); box(pt, 2.8, 0.12, 0.12, M(0x3b2412), 0, 1.0, -0.75); pt.position.set(12, 0, 4.5); L0.add(pt);
  for (let i = 0; i < 5; i++) { const rack = new THREE.Group(); box(rack, 0.5, 3.4, 4, M(0x3b2412), 0, 1.7, 0); for (let r = 0; r < 8; r++) for (let k = 0; k < 9; k++) { const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 8), M(0x1a2e1a, { metalness: 0.4, roughness: 0.2 })); bt.rotation.z = Math.PI / 2; bt.position.set(0.15, 0.3 + r * 0.4, -1.8 + k * 0.45); rack.add(bt); } rack.position.set(8 + i * 2.2, 0, -4.5); rack.rotation.y = Math.PI / 2; L0.add(rack); }
  // ground: fireplace and sofas in the great room, the kitchen island, the dining table, the foyer's round table
  box(L1, 0.6, 2.2, 3.2, white, -17.5, 1.1, -5.5); box(L1, 0.2, 1.1, 1.8, black, -17.25, 0.75, -5.5); const fire = new THREE.PointLight(0xff8a3a, 4, 8); fire.position.set(-16.8, 0.9, -5.5); L1.add(fire);
  sofa(L1, -12, 0, -Math.PI / 2); sofa(L1, -14, 4.5, Math.PI); rug(L1, -13, 0, 7, 8, 0x1d3f8f);
  box(L1, 4.5, 1.0, 1.6, marble, 12, 0.5, -4.5); for (let i = 0; i < 4; i++) box(L1, 0.4, 0.8, 0.4, black, 10.5 + i, 0.4, -3.2);
  box(L1, 5, 0.18, 0.7, M(0x9ca3af, { metalness: 0.8, roughness: 0.3 }), 12, 2.6, -8.6); box(L1, 6, 1.0, 0.7, white, 12, 0.5, -8.6);
  box(L1, 6, 0.12, 2.2, M(0x3b2412, { roughness: 0.3 }), 12, 0.85, 4.5); for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) box(L1, 0.5, 1.0, 0.5, leather, 9.6 + i * 0.95, 0.5, 4.5 + sd * 1.4);
  const ft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.1, 32), marble); ft.position.set(0, 0.95, 5.2); L1.add(ft); box(L1, 0.3, 0.9, 0.3, gold, 0, 0.45, 5.2);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.15, 0.7, 16), gold); vase.position.set(0, 1.35, 5.2); L1.add(vase);
  // second: the master bed and lounge, two bedrooms
  bed(L2, -14, -5.5, 0, 0x7c1d1d); sofa(L2, -11, 3, -Math.PI / 2, 3); rug(L2, -13, 0, 8, 12, 0x2b1d3a);
  bed(L2, 12, -5.5, 0, 0x1d3f8f); bed(L2, 12, 6.5, Math.PI, accent.getHex());
  // third: THE VAULT studio (desk, speakers, records) and the library lounge
  box(L3, 4.5, 0.9, 1.6, black, -14.5, 0.45, 0); box(L3, 4.2, 0.12, 1.4, M(0x2b2b30, { metalness: 0.6 }), -14.5, 0.95, 0);
  for (const sz of [-2.6, 2.6]) { box(L3, 0.8, 1.6, 0.8, black, -16.5, 0.8, sz); const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 20), M(0x3a3a40)); cone.rotation.z = Math.PI / 2; cone.position.set(-16.08, 1.1, sz); L3.add(cone); }
  for (let i = 0; i < 4; i++) { const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 24), black); rec.rotation.x = Math.PI / 2; rec.position.set(-9 + i * 0.4, 2.6, -8.85); L3.add(rec); }
  shelves(L3, 12, -8.6, 0); shelves(L3, 12, 8.6, Math.PI); sofa(L3, 12, 0, Math.PI / 2, 4); rug(L3, 12, 0, 7, 9, 0x3b2a12);
  // ---- the TVs ----
  for (const tv of TVS) {
    const g = levels[tv.level], set = new THREE.Group(); set.position.set(tv.x, tv.y, tv.z); set.rotation.y = tv.yaw; g.add(set);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(tv.w + 0.16, tv.h + 0.16, 0.1), black); set.add(frame);
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * tv.h / tv.w); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(tv.w, tv.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.z = 0.06; set.add(screen);
    tvs.push({ ...tv, set, screen, canvas: c, tex, glow: null });
  }
  root.userData = { levels, tvs };
  return { root, levels, tvs };
}

/** The idle picture on a TV: the mask, the title, an equalizer that moves. */
export function paintTV(tv, t, on) {
  const c = tv.canvas, x = c.getContext('2d'), w = c.width, h = c.height, v = DOOM_VIDEOS[tv.v % DOOM_VIDEOS.length];
  const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b0b10'); gr.addColorStop(1, '#1b1206'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  x.fillStyle = '#9ca3af'; const cx = w / 2, cy = h * 0.38, r = h * 0.2; // the metal face: a dome with eye slits
  x.beginPath(); x.ellipse(cx, cy, r * 0.8, r, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#111'; x.fillRect(cx - r * 0.55, cy - r * 0.25, r * 0.42, r * 0.14); x.fillRect(cx + r * 0.13, cy - r * 0.25, r * 0.42, r * 0.14); x.fillRect(cx - r * 0.35, cy + r * 0.35, r * 0.7, r * 0.1);
  x.fillStyle = '#d4a54a'; x.font = `900 ${Math.round(h * 0.11)}px Georgia`; x.textAlign = 'center'; x.fillText('MF DOOM', cx, h * 0.75);
  x.fillStyle = '#e5e7eb'; x.font = `700 ${Math.round(h * 0.06)}px system-ui`; x.fillText(on ? v.title : `${v.title} — E to turn it on`, cx, h * 0.86);
  for (let i = 0; i < 24; i++) { const bh = (Math.sin(t * 6 + i * 0.7) * 0.5 + 0.5) * (Math.sin(t * 2.3 + i) * 0.5 + 0.5) * h * 0.1; x.fillStyle = i % 2 ? '#d4a54a' : '#7c5a1e'; x.fillRect(w * 0.1 + i * w * 0.8 / 24, h * 0.97 - bh, w * 0.8 / 24 - 2, bh); }
  tv.tex.needsUpdate = true;
}

/** CSS matrix3d that maps a w × h element onto four screen points (top-left, top-right, bottom-right, bottom-left). */
export function homography(w, h, p) {
  const [p0, p1, p2, p3] = p;
  // solve for the projective map from the unit square to the quad, then scale by the element size
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x, dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y;
  const den = dx1 * dy2 - dx2 * dy1; if (Math.abs(den) < 1e-9) return null;
  const g = (dx3 * dy2 - dx2 * dy3) / den, hh = (dx1 * dy3 - dx3 * dy1) / den;
  const a = p1.x - p0.x + g * p1.x, b = p3.x - p0.x + hh * p3.x, c = p0.x, d = p1.y - p0.y + g * p1.y, e = p3.y - p0.y + hh * p3.y, f = p0.y;
  // column-major matrix3d with x scaled by 1/w and y by 1/h
  return [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, c, f, 0, 1];
}
