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

/* ---- towns: what stands at each stop. Sizes are whole plots, metres along the road x metres deep: building, canopy, signs, parked
 * cars and paving all stay inside, so the plot is what has to be clear. */
export const PLOTS = Object.freeze({ store: [26, 19], loft: [24, 17], ware: [28, 21], gas: [27, 23], motel: [33, 17], diner: [22, 17], elev: [25, 17] });
const SUBURB = new Set(['12', '20', '126', '128A', '208', '217', '222', '228', '235C']);
/** Four plots along the road, then two behind them beside the water tower. */
export function townPlan(stop, i) {
  if (stop.city === 'kc' || stop.city === 'stl') return i % 2 ? ['gas', 'store', 'diner', 'store', 'loft', 'loft'] : ['store', 'diner', 'store', 'gas', 'loft', 'loft'];
  const front = [['gas', 'diner', 'store', 'motel'], ['motel', 'gas', 'store', 'diner'], ['store', 'motel', 'gas', 'diner'], ['diner', 'store', 'motel', 'gas']][i % 4];
  return [...front, ...(SUBURB.has(stop.exit) ? ['ware', 'store'] : i % 2 ? ['elev', 'ware'] : ['ware', 'elev'])];
}
/** Water the towns keep out of: `half` metres either side of the crossing at road metre s, in strips along the river. */
export function riverStrips(s, half) {
  const out = [], yaw = yawAt(s, 1); for (let d = -300; d <= 300; d += 40) out.push({ ...at(s, d), yaw, w: 40, d: half * 2 }); return out;
}

/** Water tower and six plots per town, fronts to the road. A plot that would come too close to any stretch of road, or to something
 *  already standing, takes the shortest move that clears it. `taken` = footprints to stay out of. */
export function layoutTowns(stops, taken = []) {
  const towns = stops.map((t) => {
    const s = t.mile * S, side = t.city === 'kc' || t.city === 'stl' ? 1 : (Math.round(t.mile) % 2 ? 1 : -1), yaw = yawAt(s, side); let off = 70, tower;
    for (; off < 130; off += 1) { tower = { ...at(s, side * off), yaw, w: 10, d: 10 }; if (footprintGap(tower) >= CLEAR) break; }
    return { s, side, off, yaw, tower, buildings: [] };
  });
  const standing = [...taken, ...towns.map((t) => t.tower)], moves = [], size = (f) => Math.hypot(f.w, f.d) / 2;
  for (let x = -100; x <= 100; x += 2) for (let z = -100; z <= 100; z += 2) moves.push([x, z, Math.hypot(x, z)]);
  moves.sort((a, b) => a[2] - b[2]);
  // in the town's own frame +x points at the road and +z along it; the front of a plot (its +z) is turned to face the road
  const NEAREST = CLEAR + 0.05; // the chords above cut a tight bend by up to 4 cm
  const clear = (f) => roadGap(f.x, f.z) >= NEAREST + f.d / 2 && !standing.some((o) => Math.hypot(o.x - f.x, o.z - f.z) < size(o) + size(f) + 3 && touching(f, o, 3)) && footprintGap(f) >= NEAREST;
  const place = (t, x, z, w, d) => { const [dx, dz] = spin(t.yaw, x, z); return { x: t.tower.x + dx, z: t.tower.z + dz, yaw: t.yaw + Math.PI / 2, w, d }; };
  towns.forEach((t, i) => {
    const plan = townPlan(stops[i], i), front = plan.slice(0, 4), run = front.reduce((n, k) => n + PLOTS[k][0] + 5, -5); let along = -run / 2;
    const slots = plan.map((type, k) => { const [w, d] = PLOTS[type]; if (k > 3) return { type, w, d, x: 0, z: (k === 4 ? -1 : 1) * (w / 2 + 10) }; const z = along + w / 2; along += w + 5; return { type, w, d, x: t.off - 31 - d / 2, z }; });
    // slide the whole street along the road if that leaves more of it standing where it was planned (rivers, bends, boards)
    let shift = 0, best = -1; for (let n = 0; n <= 90 && best < slots.length; n += 5) for (const z of n ? [n, -n] : [0]) { const ok = slots.filter((q) => clear(place(t, q.x, q.z + z, q.w, q.d))).length; if (ok > best) { best = ok; shift = z; } }
    for (const q of slots) for (const [mx, mz, moved] of moves) {
      const x = q.x + mx, z = q.z + shift + mz, f = place(t, x, z, q.w, q.d); if (!clear(f)) continue;
      standing.push(f); t.buildings.push({ type: q.type, x, z, w: q.w, d: q.d, moved, footprint: f }); break; // nowhere to stand: better missing than on the road
    }
  });
  return towns;
}
/** Is a tree clear of every town plot and water tower, and of whatever else is `taken`: boards, rivers, the kit's sign? */
export function treeStands(tree, towns, taken = []) {
  const r = 2.4 * tree.size, reaches = (f) => { const [x, z] = spin(-f.yaw, tree.x - f.x, tree.z - f.z); return Math.abs(x) < f.w / 2 + r && Math.abs(z) < f.d / 2 + r; };
  return !taken.some(reaches) && !towns.some((t) => Math.hypot(t.tower.x - tree.x, t.tower.z - tree.z) < 220 && (reaches(t.tower) || t.buildings.some((b) => reaches(b.footprint))));
}

/** Trees that stood in front of something worth seeing (the Kansas City shops, the Columbia gas station, a St. Louis billboard) grow near by instead: 'stretch:tree' -> [road metre, metres right]. */
export const MOVED_TREES = Object.freeze({ '2:7': [125, 92], '173:2': [6892, 54], '341:3': [13625, -50] });
/** The ten trees of one 40 m stretch, minus any that would reach the guardrail. */
export function treesAt(k) {
  const out = [];
  for (let j = 0; j < 10; j++) {
    const h = Math.abs(Math.sin(k * 12.9898 + j * 78.233) * 43758.5453) % 1, h2 = Math.abs(Math.sin(k * 3.7 + j * 9.1) * 1234.5) % 1, size = 0.7 + h * 0.9;
    const p = at(...(MOVED_TREES[k + ':' + j] ?? [k * 40 + h2 * 40, (h < 0.5 ? -1 : 1) * (28 + h2 * 160)])); if (roadGap(p.x, p.z) >= RAIL_BACK + 1 + 2.4 * size) out.push({ ...p, size });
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
