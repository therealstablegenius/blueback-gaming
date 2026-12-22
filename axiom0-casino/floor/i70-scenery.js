/**
 * I-70 SCENERY — where roadside things stand, measured against the whole route rather than one point of it.
 * At 55 m to the mile even the eased bends are tight and the road can come back past its own scenery, so "70 m to the right
 * at this milepost" says little about the nearest lane. Pure layout: no three.js, no drive state, used at every quality level.
 */
import { I70_ROUTE, gamePointAtMile, gameTangentAtMile } from './i70-route.js';

const S = 55; // metres to the mile, as in i70.js
export const LANES = [7.5, 14.9], PAVEMENT = [6.5, 17.5]; // each carriageway, metres either side of the centreline
export const RAIL_BACK = 22.4, CLEAR = 26.5;             // back of the guardrail; nearest a building or board may come

/* ---- distance to the drawn centreline: 2.75 m chords in 60 m cells */
const CELL = 60, cells = new Map(), key = (i, j) => i * 100003 + j;
{
  const first = I70_ROUTE[0][0], last = I70_ROUTE[I70_ROUTE.length - 1][0]; // the road is drawn a little past both ends
  const v = [first - 12]; for (let m = first; m < last; m += 0.05) v.push(m); v.push(last, last + 12); v.forEach((m, i) => { v[i] = gamePointAtMile(m, S); });
  for (let i = 0; i + 1 < v.length; i++) {
    const a = v[i], b = v[i + 1], seg = [a.x, a.z, b.x, b.z], c = (n) => Math.floor(n / CELL);
    for (let x = c(Math.min(a.x, b.x)); x <= c(Math.max(a.x, b.x)); x++) for (let z = c(Math.min(a.z, b.z)); z <= c(Math.max(a.z, b.z)); z++) { const k = key(x, z); cells.has(k) ? cells.get(k).push(seg) : cells.set(k, [seg]); }
  }
}
function nearby(x, z) {
  const i = Math.floor(x / CELL), j = Math.floor(z / CELL), out = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const list = cells.get(key(i + a, j + b)); if (list) out.push(...list); }
  return out;
}
function toSegment(px, pz, [ax, az, bx, bz]) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
/** Metres from a point to the nearest bit of centreline anywhere on the route; 60 means 60 or more. */
export function roadGap(x, z) { let m = CELL; for (const seg of nearby(x, z)) m = Math.min(m, toSegment(x, z, seg)); return m; }

/* ---- footprints: { x, z, yaw, w, d } — centre, three.js y rotation, size along local x and local z */
const spin = (yaw, lx, lz) => { const c = Math.cos(yaw), n = Math.sin(yaw); return [lx * c + lz * n, lz * c - lx * n]; };
export const corners = (f) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const [x, z] = spin(f.yaw, i * f.w / 2, j * f.d / 2); return [f.x + x, f.z + z]; });
/** Metres from the whole footprint to the centreline (0 if the road runs through it; 40 or more is only a lower bound). */
export function footprintGap(f) {
  const cs = corners(f); let m = Infinity;
  for (const [x, z] of cs) m = Math.min(m, roadGap(x, z));
  for (const [ax, az, bx, bz] of nearby(f.x, f.z)) {
    const [px, pz] = spin(-f.yaw, ax - f.x, az - f.z), [qx, qz] = spin(-f.yaw, bx - f.x, bz - f.z);
    for (const [x, z] of [[px, pz], [qx, qz]]) m = Math.min(m, Math.hypot(Math.max(0, Math.abs(x) - f.w / 2), Math.max(0, Math.abs(z) - f.d / 2)));
    let t0 = 0, t1 = 1; // does the segment cross the box?
    for (const [p, q, h] of [[px, qx, f.w / 2], [pz, qz, f.d / 2]]) { const d = q - p; if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) t1 = -1; } else { const a = (-h - p) / d, b = (h - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } }
    if (t0 <= t1) return 0;
  }
  return m;
}
/** Do two footprints come within `gap` of each other? (separating axes) */
export function touching(a, b, gap = 0) {
  for (const yaw of [a.yaw, b.yaw]) for (const axis of [spin(yaw, 1, 0), spin(yaw, 0, 1)]) {
    const span = (f) => { const p = corners(f).map(([x, z]) => x * axis[0] + z * axis[1]); return [Math.min(...p), Math.max(...p)]; }, [a0, a1] = span(a), [b0, b1] = span(b);
    if (a1 + gap <= b0 || b1 + gap <= a0) return false;
  }
  return true;
}

/* ---- the same road frame i70.js draws with */
const at = (s, d) => { const c = gamePointAtMile(s / S, S), t = gameTangentAtMile(s / S, S); return { x: c.x - t.z * d, z: c.z + t.x * d }; };
const yawAt = (s, dir) => { const t = gameTangentAtMile(s / S, S); return Math.atan2(t.x * dir, t.z * dir); };

/** A board `d` metres off the road at `mile`, angled to oncoming traffic; it steps outward until it is clear. */
export function boardAt(mile, side, d, w) {
  const s = mile * S, yaw = yawAt(s, -side) + side * 0.5; let f;
  for (const from = d; d < from + 60; d += 0.5) { f = { ...at(s, side * d), yaw, w, d: 0.6 }; if (footprintGap(f) >= CLEAR) break; }
  return { s, side, off: d, footprint: f };
}

/** Water tower and six buildings per town. A building that would come too close to any stretch of road, or to something
 *  already standing, takes the shortest move that clears it. `taken` = footprints to stay out of. */
export function layoutTowns(stops, taken = []) {
  const towns = stops.map((t) => {
    const s = t.mile * S, side = t.city === 'kc' || t.city === 'stl' ? 1 : (Math.round(t.mile) % 2 ? 1 : -1), yaw = yawAt(s, side); let off = 70, tower;
    for (; off < 130; off += 1) { tower = { ...at(s, side * off), yaw, w: 10, d: 10 }; if (footprintGap(tower) >= CLEAR) break; }
    return { s, side, off, yaw, tower, buildings: [] };
  });
  const standing = [...taken, ...towns.map((t) => t.tower)], moves = [];
  for (let x = -100; x <= 100; x += 2) for (let z = -100; z <= 100; z += 2) moves.push([x, z, Math.hypot(x, z)]);
  moves.sort((a, b) => a[2] - b[2]);
  for (const t of towns) for (let k = 0; k < 6; k++) {
    const w = 10 + (k * 7) % 12, h = 5 + (k * 5) % 9, lx = -40 + k * 18, lz = 26 + (k % 2) * 16;
    let spot = null;
    for (const [mx, mz, moved] of moves) {
      const [x, z] = spin(t.yaw, lx + mx, lz + mz), f = { x: t.tower.x + x, z: t.tower.z + z, yaw: t.yaw, w, d: 12 };
      if (roadGap(f.x, f.z) < CLEAR + 6 || standing.some((o) => Math.hypot(o.x - f.x, o.z - f.z) < 60 && touching(f, o, 2)) || footprintGap(f) < CLEAR) continue;
      spot = { x: lx + mx, z: lz + mz, moved, f }; break;
    }
    if (!spot) continue; // nowhere to stand: better missing than on the road
    standing.push(spot.f); t.buildings.push({ x: spot.x, z: spot.z, w, h, moved: spot.moved, footprint: spot.f });
  }
  return towns;
}

/** The ten trees of one 40 m stretch, minus any that would reach the guardrail. */
export function treesAt(k) {
  const out = [];
  for (let j = 0; j < 10; j++) {
    const h = Math.abs(Math.sin(k * 12.9898 + j * 78.233) * 43758.5453) % 1, h2 = Math.abs(Math.sin(k * 3.7 + j * 9.1) * 1234.5) % 1, size = 0.7 + h * 0.9;
    const p = at(k * 40 + h2 * 40, (h < 0.5 ? -1 : 1) * (28 + h2 * 160)); if (roadGap(p.x, p.z) >= RAIL_BACK + 1 + 2.4 * size) out.push({ ...p, size });
  }
  return out;
}

const inLane = (p, pad = 0) => { const g = roadGap(p.x, p.z); return g > LANES[0] - pad && g < LANES[1] + pad; };
/** Exit gantry posts stay put unless a bend brings one down in a lane; then the gantry slides along the road. */
export const gantryPosts = (s, dir) => [6.4, 17.6].map((d) => at(s, dir * d));
export function gantryAt(mile, dir) {
  const s = mile * S - dir * 0.35 * S; if (!gantryPosts(s, dir).some((p) => inLane(p))) return s;
  const off = (n) => gantryPosts(n, dir).every((p) => { const g = roadGap(p.x, p.z); return g <= 6.6 || g >= PAVEMENT[1] - 0.1; }), aside = (n) => !gantryPosts(n, dir).some((p) => inLane(p, 0.4));
  for (const [good, far] of [[off, 9], [aside, 30]]) for (let m = 0.5; m < far; m += 0.5) for (const n of [s - dir * m, s + dir * m]) if (good(n)) return n; // off the pavement if that is close by, else out of the lanes
  return s;
}
/** Mile markers likewise: same milepost, further from the road only if it would stand in a lane. */
export function markerAt(m, dir) {
  if (!inLane(at(m * S, dir * 18.6))) return 18.6;
  for (let d = 19; d < 60; d += 0.5) { const p = at(m * S, dir * d); if (roadGap(p.x, p.z) >= 18.4) return d; }
  return 18.6;
}
