/**
 * Railroad core: the real track network under the living map, routes through its junctions, and train physics. No drawing here (tested in Node).
 * Track and crossings come from /api/kc-railroad (src/kc-railroad.ts): the Federal Railroad Administration's North American Rail Network.
 * Speed limits use the crossing inventory's timetable speed where there is one; otherwise they are this game's own estimates, and are labelled so.
 */
export const CELL = 10, STEP = 10, SPACING = 4.3, MPH = 2.23694, G = 9.81; // tiles in a cell; metres between stations; metres between tracks
const MAX_GRADE = 0.015, TAPER = 90;
const DEFAULT_MPH = { M: 40, S: 20, Y: 10, I: 10, O: 15, T: 25 };
export const NET_NAME = { M: 'Main line', S: 'Siding', Y: 'Yard', I: 'Industrial lead', O: 'Branch or other track', T: 'Trail or transit' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (t) => t * t * (3 - 2 * t);
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/** Centripetal Catmull-Rom through the surveyed points, read off every STEP metres. */
export function stations(pts) {
  const P = [{ x: 2 * pts[0].x - pts[1].x, z: 2 * pts[0].z - pts[1].z }, ...pts, { x: 2 * pts.at(-1).x - pts.at(-2).x, z: 2 * pts.at(-1).z - pts.at(-2).z }], fine = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]], gap = (p, q) => Math.max(1e-3, Math.sqrt(Math.hypot(p.x - q.x, p.z - q.z))), t1 = gap(a, b), t2 = t1 + gap(b, c), t3 = t2 + gap(c, d), n = Math.max(1, Math.ceil(Math.hypot(b.x - c.x, b.z - c.z) / 4));
    for (let j = 0; j < n; j++) {
      const t = t1 + (t2 - t1) * j / n, mix = (p, q, u, v) => ({ x: p.x * (v - t) / (v - u) + q.x * (t - u) / (v - u), z: p.z * (v - t) / (v - u) + q.z * (t - u) / (v - u) });
      const A = mix(a, b, 0, t1), B = mix(b, c, t1, t2), C = mix(c, d, t2, t3); fine.push(mix(mix(A, B, 0, t2), mix(B, C, t1, t3), t1, t2));
    }
  }
  fine.push({ ...pts.at(-1) });
  const run = [0]; for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i].x - fine[i - 1].x, fine[i].z - fine[i - 1].z));
  const L = run.at(-1), n = Math.max(1, Math.round(L / STEP)), X = new Float64Array(n + 1), Z = new Float64Array(n + 1);
  for (let i = 0, k = 1; i <= n; i++) { const s = L * i / n; while (k < run.length - 1 && run[k] < s) k++; const u = clamp((s - run[k - 1]) / (run[k] - run[k - 1] || 1), 0, 1); X[i] = fine[k - 1].x + (fine[k].x - fine[k - 1].x) * u; Z[i] = fine[k - 1].z + (fine[k].z - fine[k - 1].z) * u; }
  return { L, n, ds: L / n, X, Z };
}
/** Mean of the highest ground within w on either side: always at or above the ground at that spot, so track bridges small gaps and never sinks. */
export function envelope(H, ds, w = 75) {
  const r = Math.max(1, Math.round(w / ds)), n = H.length, top = new Float64Array(n), out = new Float64Array(n);
  for (let i = 0; i < n; i++) { let m = -Infinity; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) m = Math.max(m, H[j]); top[i] = m; }
  for (let i = 0; i < n; i++) { let t = 0, c = 0; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) { t += top[j]; c++; } out[i] = t / c; }
  return out;
}

export class RailNet {
  constructor(toMeters, ready = () => true) { this.toMeters = toMeters; this.ready = ready; this.cells = new Set(); this.arcs = new Map(); this.nodes = new Map(); this.crossings = new Map(); this.version = 0; }
  addCell(raw) {
    const key = raw.x + ',' + raw.y; if (this.cells.has(key)) return []; this.cells.add(key); const fresh = [];
    for (const [id, a, b, owner, sub, tracks, net, passenger, yard, d] of raw.t) {
      const had = this.arcs.get(id); if (had) { had.cells.add(key); continue; }
      const pts = []; for (let i = 0, lon = 0, lat = 0; i < d.length; i += 2) { lon += d[i]; lat += d[i + 1]; pts.push(this.toMeters(lat / 1e5, lon / 1e5)); }
      const st = stations(pts); if (!(st.L > 2)) continue;
      const arc = { id, a, b, owner, sub, tracks: Math.max(1, tracks), net, passenger: !!passenger, yard, ...st, Y: null, cells: new Set([key]), crossings: [], listed: 0 };
      this.arcs.set(id, arc); fresh.push(arc);
      for (const [node, end] of [[a, 0], [b, 1]]) { if (!this.nodes.has(node)) this.nodes.set(node, { id: node, ends: [], h: -Infinity }); this.nodes.get(node).ends.push({ arc, end }); }
    }
    for (const arc of fresh) arc.curve = curvature(arc);
    for (const [id, lon, lat, street, mph, device, quiet, priv] of raw.g || []) {
      if (this.crossings.has(id)) continue; const p = this.toMeters(lat / 1e5, lon / 1e5), on = this.nearest(p.x, p.z, 60); if (!on) continue;
      const c = { id, street, mph, device, quiet: !!quiet, priv: !!priv, arc: on.arc, s: on.s, x: on.x, z: on.z, key }; this.crossings.set(id, c); on.arc.crossings.push(c); if (mph > on.arc.listed) on.arc.listed = mph;
    }
    this.version++; return fresh;
  }
  /** Forget a cell. Arcs still touching a remembered cell, or under a train, stay. */
  dropCell(key, busy = new Set()) {
    this.cells.delete(key);
    for (const arc of [...this.arcs.values()]) { if (!arc.cells.delete(key) || arc.cells.size) continue; if (busy.has(arc.id)) { arc.cells.add('held'); continue; }
      this.arcs.delete(arc.id); for (const c of arc.crossings) this.crossings.delete(c.id);
      for (const id of [arc.a, arc.b]) { const n = this.nodes.get(id); if (n) { n.ends = n.ends.filter((e) => e.arc !== arc); if (!n.ends.length) this.nodes.delete(id); } } }
    this.version++;
  }
  nearest(x, z, r = 3000, ok = () => true) {
    let best = null, bd = r;
    for (const arc of this.arcs.values()) { if (!ok(arc)) continue; const jump = Math.max(1, Math.floor(120 / arc.ds)); let ci = -1, cd = Infinity;
      for (let i = 0; i <= arc.n; i += jump) { const d = Math.hypot(arc.X[i] - x, arc.Z[i] - z); if (d < cd) { cd = d; ci = i; } } const dn = Math.hypot(arc.X[arc.n] - x, arc.Z[arc.n] - z); if (dn < cd) { cd = dn; ci = arc.n; }
      if (cd > bd + 130) continue;
      for (let i = Math.max(0, ci - jump); i < Math.min(arc.n, ci + jump); i++) { const dx = arc.X[i + 1] - arc.X[i], dz = arc.Z[i + 1] - arc.Z[i], t = clamp(((x - arc.X[i]) * dx + (z - arc.Z[i]) * dz) / (dx * dx + dz * dz || 1), 0, 1), qx = arc.X[i] + dx * t, qz = arc.Z[i] + dz * t, d = Math.hypot(qx - x, qz - z); if (d < bd) { bd = d; best = { arc, s: (i + t) * arc.ds, x: qx, z: qz, d }; } } }
    return best;
  }
  /** Ground heights for an arc's stations arrive; settle the track on them at a railroad grade, agreeing at every junction. */
  setGround(arc, H) { arc.Y = envelope(H, arc.ds); for (let i = 0; i < arc.Y.length; i++) arc.Y[i] += 0.45; this.settle([arc]); }
  settle(list) {
    const queue = new Set(list); let guard = 20000;
    while (queue.size && guard--) {
      const arc = queue.values().next().value; queue.delete(arc); if (!arc.Y) continue; const Y = arc.Y, n = arc.n, A = this.nodes.get(arc.a), B = this.nodes.get(arc.b), fall = MAX_GRADE * arc.ds; if (!A || !B) continue;
      Y[0] = Math.max(Y[0], A.h); Y[n] = Math.max(Y[n], B.h);
      for (let i = 1; i <= n; i++) Y[i] = Math.max(Y[i], Y[i - 1] - fall); for (let i = n - 1; i >= 0; i--) Y[i] = Math.max(Y[i], Y[i + 1] - fall);
      for (const [node, h] of [[A, Y[0]], [B, Y[n]]]) if (h > node.h + 0.01) { node.h = h; for (const e of node.ends) queue.add(e.arc); }
      arc.stamp = (arc.stamp || 0) + 1;
    }
  }
  /** A point on an arc: place, height, unit direction from a to b, rise per metre. */
  at(arc, s) {
    const t = clamp(s / arc.ds, 0, arc.n), i = Math.min(arc.n - 1, Math.floor(t)), u = t - i, x0 = arc.X[i], z0 = arc.Z[i], dx = arc.X[i + 1] - x0, dz = arc.Z[i + 1] - z0, L = Math.hypot(dx, dz) || 1, Y = arc.Y, y0 = Y ? Y[i] : 0, y1 = Y ? Y[i + 1] : 0;
    return { x: x0 + dx * u, z: z0 + dz * u, y: y0 + (y1 - y0) * u, dx: dx / L, dz: dz / L, rise: (y1 - y0) / arc.ds };
  }
  /** Heading leaving a node along an arc, over its first 40 m. */
  heading(arc, end) { const far = Math.min(40, arc.L), p = this.at(arc, end ? arc.L : 0), q = this.at(arc, end ? arc.L - far : far); return Math.atan2(q.x - p.x, q.z - p.z); }
  /** Tracks keep their spacing through a node when the same number carries straight on; everywhere else they draw together like a turnout. */
  straight(arc, end) { const node = this.nodes.get(end ? arc.b : arc.a); if (!node || arc.tracks < 2) return false; const h = this.heading(arc, end); return node.ends.some((e) => e.arc !== arc && e.arc.tracks === arc.tracks && Math.abs(wrap(this.heading(e.arc, e.end) - h - Math.PI)) < 0.35); }
  spread(arc, s) { const len = Math.min(TAPER, arc.L / 2); let k = 1; if (s < len && !this.straight(arc, 0)) k = Math.min(k, smooth(clamp(s / len, 0, 1))); if (arc.L - s < len && !this.straight(arc, 1)) k = Math.min(k, smooth(clamp((arc.L - s) / len, 0, 1))); return k; }
  /** Posted limit in mph, and whether it is the inventory's timetable speed or our estimate. */
  limit(arc, s) {
    const base = DEFAULT_MPH[arc.net] ?? 15, listed = arc.net === 'M' ? arc.listed >= 20 && arc.listed : arc.listed, i = clamp(Math.round(s / arc.ds), 0, arc.n), bend = arc.curve[i];
    const curve = bend > 0.25 ? Math.max(10, Math.floor(Math.sqrt(6 / (0.0007 * bend)) / 5) * 5) : 999, line = listed || base;
    return { mph: Math.min(line, curve), listed: !!listed && line <= curve, curve: curve < line };
  }
  /** Ways on from a node for a train arriving on arc, left to right. A train cannot turn sharper than about 50 degrees. */
  ways(arc, end) {
    const node = this.nodes.get(end ? arc.b : arc.a); if (!node) return []; const h = this.heading(arc, end) + Math.PI;
    return node.ends.filter((e) => !(e.arc === arc && e.end === end)).map((e) => ({ arc: e.arc, dir: e.end ? -1 : 1, turn: wrap(h - this.heading(e.arc, e.end)) })).filter((w) => Math.abs(w.turn) < 0.87).sort((p, q) => p.turn - q.turn);
  }
  best(ways, from) { let b = 0, bs = Infinity; ways.forEach((w, i) => { const cost = Math.abs(w.turn) + (from.net === 'M' && w.arc.net !== 'M' ? 0.5 : 0) + (w.arc.owner !== from.owner ? 0.08 : 0) + (w.arc.sub !== from.sub ? 0.06 : 0) + (w.arc.L < 60 ? 0.03 : 0); if (cost < bs) { bs = cost; b = i; } }); return b; }
}
/** Degrees of curve at every station, from the headings 60 m either side. */
export function curvature(arc) {
  const r = Math.max(1, Math.round(60 / arc.ds)), out = new Float32Array(arc.n + 1), head = (i) => { const j = Math.min(arc.n - 1, Math.max(0, i)); return Math.atan2(arc.X[j + 1] - arc.X[j], arc.Z[j + 1] - arc.Z[j]); };
  if (arc.L < 80) return out;
  for (let i = 0; i <= arc.n; i++) { const a = Math.max(0, i - r), b = Math.min(arc.n - 1, i + r); let sum = 0; for (let j = a; j < b; j++) sum += wrap(head(j + 1) - head(j)); out[i] = Math.abs(sum) / Math.max(40, (b - a) * arc.ds) * 1746.4; }
  return out;
}

/** The track a train has used and will use: arcs laid end to end. Distances grow forward; behind the start they are negative. */
export class RailPath {
  constructor(net, arc, s, dir = 1) { this.net = net; const from = dir > 0 ? s : arc.L - s; this.segs = [{ arc, dir, s0: -from }]; this.thrown = new Map(); }
  get end() { const g = this.segs.at(-1); return g.s0 + g.arc.L; } get start() { return this.segs[0].s0; }
  seg(s) { const a = this.segs; let i = a.length - 1; while (i > 0 && a[i].s0 > s) i--; return a[i]; }
  /** Lay route out to s. Returns false at the end of known track; `edge` then says whether more may still load. */
  extend(s) {
    while (this.end < s) { const g = this.segs.at(-1), end = g.dir > 0 ? 1 : 0; if (!this.net.ready(g.arc, end)) { this.edge = 'loading'; return false; } const ways = this.net.ways(g.arc, end); if (!ways.length) { this.edge = 'end'; return false; }
      const k = clamp(this.thrown.get(g.arc.id + ':' + end) ?? this.net.best(ways, g.arc), 0, ways.length - 1); this.segs.push({ arc: ways[k].arc, dir: ways[k].dir, s0: this.end, ways: ways.length }); if (this.segs.length > 4000) break; }
    this.edge = null; return true;
  }
  extendBack(s) {
    while (this.start > s) { const g = this.segs[0], end = g.dir > 0 ? 0 : 1; if (!this.net.ready(g.arc, end)) return false; const ways = this.net.ways(g.arc, end); if (!ways.length) return false; const w = ways[this.net.best(ways, g.arc)]; this.segs.unshift({ arc: w.arc, dir: -w.dir, s0: g.s0 - w.arc.L }); }
    return true;
  }
  /** Junctions ahead of s: where, which ways, and which one is lined. */
  junctions(s, reach = 6000) {
    const out = []; for (let i = 0; i < this.segs.length; i++) { const g = this.segs[i], at = g.s0 + g.arc.L; if (at <= s || at > s + reach) continue; const end = g.dir > 0 ? 1 : 0, ways = this.net.ways(g.arc, end); if (ways.length < 2) continue; const next = this.segs[i + 1]; out.push({ at, ways, key: g.arc.id + ':' + end, index: i, on: next ? ways.findIndex((w) => w.arc === next.arc && w.dir === next.dir) : this.net.best(ways, g.arc) }); }
    return out;
  }
  /** Throw a switch: -1 left, +1 right. The route past it is laid again. */
  throwSwitch(j, by) { const k = clamp(j.on + by, 0, j.ways.length - 1); if (k === j.on) return false; this.thrown.set(j.key, k); this.segs.length = j.index + 1; this.extend(j.at + 4000); return true; }
  trim(s) { while (this.segs.length > 1 && this.segs[1].s0 < s) this.segs.shift(); }
  /** Right-hand track, in metres right of the centre line; eased across joints so cars never jump sideways. */
  side(g, s) { const along = s - g.s0; return (g.arc.tracks - 1) / 2 * SPACING * this.net.spread(g.arc, g.dir > 0 ? along : g.arc.L - along); }
  at(s) {
    const g = this.seg(s), along = s - g.s0, a = g.dir > 0 ? along : g.arc.L - along, p = this.net.at(g.arc, a), i = this.segs.indexOf(g); let side = this.side(g, clamp(s, g.s0, g.s0 + g.arc.L));
    for (const [n, edge] of [[this.segs[i - 1], g.s0], [this.segs[i + 1], g.s0 + g.arc.L]]) { const d = Math.abs(s - edge); if (!n || d > 45) continue; const here = this.side(g, edge), there = this.side(n, edge); if (Math.abs(here - there) > 0.02) side += ((here + there) / 2 - here) * (1 - smooth(d / 45)); }
    const dx = p.dx * g.dir, dz = p.dz * g.dir, over = along < 0 ? along : along > g.arc.L ? along - g.arc.L : 0;
    return { x: p.x - dz * side + dx * over, z: p.z + dx * side + dz * over, y: p.y, dx, dz, rise: p.rise * g.dir, arc: g.arc, s: a, dir: g.dir, curve: g.arc.curve[clamp(Math.round(a / g.arc.ds), 0, g.arc.n)] };
  }
  limit(s) { const g = this.seg(s), along = s - g.s0; return this.net.limit(g.arc, g.dir > 0 ? along : g.arc.L - along); }
}

/* ---------- signals ---------- */
const BLOCK = 1600;
/** Signals governing a path between two points. Real signal places are not public; these stand at the ends of main-line arcs and every mile. */
export function signalsOn(path, from, to) {
  const out = []; let last = -Infinity;
  for (const g of path.segs) { if (g.s0 + g.arc.L < from || g.s0 > to || g.arc.net !== 'M' || g.arc.L < 250) continue; const n = Math.max(1, Math.round(g.arc.L / BLOCK)); for (let k = 0; k < n; k++) { const s = g.s0 + 40 + k * (g.arc.L / n); if (s - last < 600 || s < from || s > to) continue; last = s; out.push({ s, id: g.arc.id + ':' + g.dir + ':' + k }); } }
  return out;
}
/** 2 clear, 1 approach, 0 stop, from how far the line is clear past each signal. blockedAt is where the next train or the end of track is. */
export function aspects(list, blockedAt) { return list.map((g, i) => { const next = list[i + 1]?.s ?? g.s + BLOCK, after = list[i + 2]?.s ?? next + BLOCK; return { ...g, aspect: g.s > blockedAt ? 2 : blockedAt < next ? 0 : blockedAt < after ? 1 : 2 }; }); }

/* ---------- rolling stock: length over couplers (m), tonnes, axles, drag area factor, braking force as a share of weight ---------- */
export const STOCK = {
  diesel: { name: 'GE ES44AC', L: 22.6, t: 190, axles: 6, k: 0.07, brake: 0.09, hp: 4400, pull: 814e3, pullCont: 738e3, dyn: 440e3 },
  express: { name: 'Siemens Charger SC-44', L: 21.2, t: 122, axles: 4, k: 0.045, brake: 0.13, hp: 4400, pull: 289e3, dyn: 180e3 },
  p42: { name: 'GE P42DC', L: 21.2, t: 122, axles: 4, k: 0.045, brake: 0.13, hp: 4250, pull: 280e3, dyn: 180e3 },
  streetcar: { name: 'CAF Urbos 3 streetcar', L: 29, t: 42, axles: 8, k: 0.02, brake: 0.16, hp: 800, pull: 120e3, dyn: 120e3 },
  coach: { name: 'Coach', L: 26, t: 62, axles: 4, k: 0.03, brake: 0.135 },
  parlor: { name: 'Parlor car', L: 26, t: 66, axles: 4, k: 0.03, brake: 0.135 },
  suite: { name: 'Sleeping suites', L: 26, t: 70, axles: 4, k: 0.03, brake: 0.135 },
  diner: { name: 'Dining car', L: 26, t: 72, axles: 4, k: 0.03, brake: 0.135 },
  cafe: { name: 'Cafe car', L: 26, t: 64, axles: 4, k: 0.03, brake: 0.135 },
  party: { name: 'Party car', L: 26, t: 66, axles: 4, k: 0.03, brake: 0.135 },
  lounge: { name: 'Glass-roof lounge', L: 26, t: 68, axles: 4, k: 0.03, brake: 0.135 },
  wellness: { name: 'Spa, gym and cinema', L: 26, t: 70, axles: 4, k: 0.03, brake: 0.135 },
  crew: { name: 'Crew and baggage car', L: 26, t: 62, axles: 4, k: 0.03, brake: 0.135 },
  boxcar: { name: 'Boxcar', L: 17.4, t: 92, axles: 4, k: 0.07, brake: 0.075 },
  hopper: { name: 'Covered hopper', L: 17.4, t: 129, axles: 4, k: 0.07, brake: 0.068 },
  tankcar: { name: 'Tank car', L: 17.4, t: 119, axles: 4, k: 0.07, brake: 0.07 },
  well: { name: 'Container car', L: 21.5, t: 78, axles: 4, k: 0.09, brake: 0.085 },
};
const many = (k, n) => Array(n).fill(k);
export const TRAINS = {
  grand: { name: 'The Blueback Grand', sub: 'Luxury train behind two GE P42DC diesels: 100 passengers, 17 crew. Suites, dining car, cafe car, party car, glass-roof lounge, spa and cinema. Walk through it.', top: 110, stops: true, cars: ['p42', 'p42', 'crew', 'parlor', 'parlor', 'diner', 'cafe', 'party', 'lounge', 'wellness', 'suite', 'suite'] },
  passenger: { name: 'Blueback Limited', sub: 'Siemens Charger SC-44, five coaches, a cafe car and a sleeper (the sleeper rides the Kansas City\u2013Chicago run). Stop at every platform.', top: 125, stops: true, cars: ['express', ...many('coach', 5), 'cafe', 'suite'] },
  streetcar: { name: 'KC Streetcar', sub: 'RideKC route 601 \u00b7 CAF Urbos 3 \u00b7 fare-free, hop on at any of the 19 Main Street stops. No booking, and it never counts against the 100-member train cap.', top: 35, stops: true, streetcar: true, cars: ['streetcar'] },
  intermodal: { name: 'Blueback Logistics intermodal', sub: 'Two diesels, 16 container cars. Fast freight.', top: 70, cars: ['diesel', 'diesel', ...many('well', 16)] },
  manifest: { name: 'Mixed freight', sub: 'Two diesels, 20 mixed cars. Slow to start, slower to stop.', top: 50, cars: ['diesel', 'diesel', ...Array.from({ length: 20 }, (_, i) => ['boxcar', 'hopper', 'tankcar', 'boxcar', 'hopper'][i % 5])] },
  grain: { name: 'Grain train', sub: 'Two diesels, 28 loaded hoppers, about 4,000 tonnes. The hard one.', top: 45, cars: ['diesel', 'diesel', ...many('hopper', 28)] },
  light: { name: 'Single diesel', sub: 'Just the locomotive. Good for learning.', top: 60, cars: ['diesel'] },
};
const POWER = [0, 0.05, 0.12, 0.24, 0.36, 0.5, 0.66, 0.84, 1];
export const ADHESION = { clear: 0.3, partly: 0.3, cloudy: 0.28, fog: 0.22, rain: 0.19, storm: 0.17, snow: 0.16 };

/** One train's controls and motion. v is along its path, in metres a second; negative is backing up. */
export class TrainSim {
  constructor(cars) {
    this.cars = cars.map((kind) => ({ kind, ...STOCK[kind] })); this.length = this.cars.reduce((a, c) => a + c.L, 0); this.mass = this.cars.reduce((a, c) => a + c.t, 0) * 1000; this.engines = this.cars.filter((c) => c.hp);
    this.weight = this.engines.reduce((a, c) => a + c.t, 0) * 1000; this.hp = this.engines.reduce((a, c) => a + c.hp, 0); this.pull = this.engines.reduce((a, c) => a + c.pull, 0); this.dynMax = this.engines.reduce((a, c) => a + c.dyn, 0); this.hold = this.cars.reduce((a, c) => a + c.t * 1000 * G * c.brake, 0);
    Object.assign(this, { v: 0, notch: 0, reverser: 1, air: 0, independent: 1, emergency: false, sand: false, pipe: 90, cylinder: 0, load: 0, slip: false, accel: 0 });
  }
  /** lever: -8 (full dynamic brake) through 0 (idle) to 8 (run 8). */
  lever(by) { this.notch = clamp(Math.round(this.notch + by), -8, 8); if (this.notch > 0) this.independent = 0; }
  dump() { this.emergency = true; this.air = 26; this.notch = 0; }
  /** The train brake can be recovered from emergency only at a stand. */
  setAir(psi) { if (this.emergency) { if (Math.abs(this.v) > 0.05 || psi > 0) return false; this.emergency = false; } this.air = clamp(psi, 0, 26); return true; }
  /** grade: rise per metre along the path, averaged over the train; curve: average degrees. */
  step(dt, { grade = 0, curve = 0, adhesion = 0.3 } = {}) {
    const V = Math.abs(this.v), mph = V * MPH, want = this.notch > 0 ? POWER[this.notch] : this.notch / 8; this.load += clamp(want - this.load, -dt / 3, dt / 5);
    // Brake pipe: 90 psi charged. It drops, and recharges, at a finite rate, slower for a long train; cylinders follow.
    const target = this.emergency ? 0 : 90 - (this.air > 0 ? Math.max(6, this.air) : 0), rate = target < this.pipe ? (this.emergency ? 70 : 7 / (1 + this.length / 900)) : 3.2 / (1 + this.length / 900); this.pipe += clamp(target - this.pipe, -rate * dt, rate * dt);
    const cyl = this.emergency ? 77 : Math.min(64, 2.5 * Math.max(0, 90 - this.pipe)), lag = (cyl > this.cylinder ? 1.2 + this.length / 500 : 2.5 + this.length / 300); this.cylinder += (cyl - this.cylinder) * Math.min(1, dt / lag);
    const grip = adhesion * (this.sand ? 1.35 : 1), most = grip * this.weight * G; let tractive = 0, dyn = 0; this.slip = false;
    if (this.load > 0 && this.reverser) { tractive = Math.min(this.load * this.hp * 745.7 * 0.82 / Math.max(V, 0.8), this.pull * Math.min(1, this.load * 2.2 + 0.05)); if (tractive > most) { this.slip = true; tractive = most * 0.72; } tractive *= this.reverser; }
    else if (this.load < 0) dyn = Math.min(-this.load * this.dynMax * clamp(mph / 10, 0, 1) * Math.min(1, 30 / Math.max(mph, 1) + 0.25), most * 0.8);
    let drag = 0; for (const c of this.cars) { const tons = c.t * 1.1023; drag += (0.6 * tons + 20 * c.axles + 0.01 * mph * tons + c.k * mph * mph + 0.8 * tons * curve) * 4.448; } // modified Davis, pounds to newtons
    const resist = drag + dyn + this.hold * this.cylinder / 64 * Math.min(1, adhesion / 0.16) + this.independent * this.weight * G * 0.16, push = tractive - this.mass * G * grade, M = this.mass * 1.06, was = this.v;
    if (V < 0.02 && Math.abs(push) <= resist) this.v = 0;
    else { const way = V >= 0.02 ? Math.sign(this.v) : Math.sign(push), next = this.v + (push - way * resist) / M * dt; this.v = V >= 0.02 && Math.sign(next) !== way && Math.abs(push) <= resist ? 0 : next; }
    this.accel = (this.v - was) / dt; return this.v;
  }
  /** Metres to get from v down to `to` with a full service brake, including the time the air takes. */
  stopping(grade = 0, to = 0, v = Math.abs(this.v)) { if (v <= to) return 0; const a = Math.max(0.05, this.hold * 0.85 / (this.mass * 1.06) + G * grade); return v * (4 + this.length / 110) + (v * v - to * to) / (2 * a); }
}

/** Passenger stops inside the living map. Places are approximate; the simulator puts each platform on the nearest real track. */
export const STATIONS = [
  ['kc', 'Kansas City Union Station', 39.0852, -94.5853], ['ind', 'Independence', 39.0868, -94.4297], ['lees', 'Lee\u2019s Summit', 38.9126, -94.3781],
  ['jc', 'Jefferson City', 38.5789, -92.1699], ['hermann', 'Hermann', 38.7071, -91.4327], ['wash', 'Washington', 38.5617, -91.0127], ['kirk', 'Kirkwood', 38.5811, -90.4068], ['stl', 'St. Louis Gateway', 38.6242, -90.2039],
  ['chi', 'Chicago Union Station', 41.8786, -87.6393], ['okc', 'Oklahoma City Santa Fe Depot', 35.4654, -97.5128], ['tulsa', 'Tulsa Union Station', 36.1527, -95.9889],
].map(([id, name, lat, lon]) => ({ id, name, lat, lon }));

/** The launch corridor's main stations (Howard's station rule, 2027-01-01): a designed main station in every city served, never a flag stop. */
export const MAIN_STATIONS = ['kc', 'stl', 'chi', 'okc', 'tulsa'];

/** Which trains stop at a station. The stopping passenger trains serve every station on their runs (that is how
 * findStation in the mode finds them); the streetcar serves only Kansas City, at its Union Station interchange;
 * freight never takes a platform. No times are listed anywhere: the code runs no timetable, so none is printed. */
export const trainsServing = (id) => Object.keys(TRAINS).filter((k) => TRAINS[k].stops && (TRAINS[k].streetcar ? id === 'kc' : true));

/** Every depot, fully built (Howard, 2027-01-02): each station in STATIONS gets a complete depot in the scenery
 * builder — an enterable hall with a waiting room, a ticket and member desk (the in-world face of the MEMBERS-tab
 * booking, same store and rules), a departures board listing the trains above, benches and a platform canopy.
 * The five main stations get the fullest treatment: a grand hall with wings and a trainshed over the platform.
 * hall is length (along the track) x depth (back from the platform) x height, in metres. Form only — no
 * architectural claims are made for any real depot. */
export const DEPOTS = Object.fromEntries(STATIONS.map((s) => {
  const main = MAIN_STATIONS.includes(s.id);
  return [s.id, { station: s.id, name: s.name, tier: main ? 'main' : 'depot', main,
    hall: main ? { l: 34, d: 15, h: s.id === 'kc' ? 12 : 10 } : { l: 18, d: 9, h: 6 },
    trainshed: main, wings: main,
    parts: main ? ['waiting hall', 'ticket and member desk', 'departures board', 'bench rows', 'restroom signs', 'trainshed canopy', 'platform lamps', 'name boards', 'wings']
                : ['waiting room', 'ticket and member desk', 'departures board', 'benches', 'platform canopy', 'platform lamps', 'name board'] }];
}));

/** KC Streetcar (RideKC route 601, KC Streetcar Authority): fare-free, 6.4 miles, 19 stops, Berkley Riverfront to UMKC, mostly along Main Street. Vehicles are CAF Urbos 3 cars. Stop coordinates sit at each stop's real cross-streets on the Main Street alignment. The Union Station stop is the interchange with the HRM main station at Kansas City Union Station. */
export const STREETCAR = { route: '601', name: 'KC Streetcar', operator: 'KC Streetcar Authority', fareFree: true, miles: 6.4, vehicle: 'CAF Urbos 3' };
export const STREETCAR_STOPS = [
  ['riverfront', 'Riverfront', 'Berkley Riverfront', 39.1135, -94.5817], ['rivermarket', 'River Market', '3rd & Grand', 39.1085, -94.5810], ['delaware', 'Delaware', '4th & Delaware', 39.1068, -94.5845],
  ['citymarket', 'City Market', '5th & Walnut', 39.1055, -94.5835], ['northloop', 'North Loop', '7th & Main', 39.1035, -94.5857], ['library', 'Library', '9th & Main', 39.1012, -94.5855],
  ['metrocenter', 'Metro Center', '12th & Main', 39.0977, -94.5853], ['powerlight', 'Power & Light', '14th & Main', 39.0950, -94.5852], ['kauffman', 'Kauffman Center', '16th & Main', 39.0926, -94.5850],
  ['crossroads', 'Crossroads', '19th & Main', 39.0889, -94.5848], ['unionstation', 'Union Station', 'Pershing & Main', 39.0852, -94.5853, 'kc'], ['wwi', 'WWI Museum & Memorial', '27th & Main', 39.0773, -94.5840],
  ['unionhill', 'Union Hill', '31st & Main', 39.0688, -94.5833], ['armour', 'Armour', 'Armour & Main', 39.0605, -94.5826], ['westport', 'Westport', '39th & Main', 39.0535, -94.5818],
  ['southmoreland', 'Southmoreland', '43rd & Main', 39.0452, -94.5825], ['artmuseums', 'Art Museums', '45th & Main', 39.0418, -94.5836], ['plaza', 'Plaza', 'Cleaver II & Main', 39.0385, -94.5845],
  ['umkc', 'UMKC', '51st & Brookside', 39.0320, -94.5870],
].map(([id, name, street, lat, lon, interchange]) => ({ id, name, street, lat, lon, interchange: interchange || null }));

/* ---------- member bookings (the MEMBERS tab writes these; the railroad panel reads them) ----------
 * Howard's capacity rule (2027-01-01): up to 100 members booked at a time on a train run, counted
 * across every passenger car. The cap lives HERE, in the booking layer: at 100 a run is full and
 * closed to further bookings. Booking only — no money, no pricing. The streetcar is fare-free and
 * hop-on: it takes no bookings and never counts against the cap. */
export const MEMBER_CAPACITY = 100, BOOKING_KEY = 'kc-railroad-bookings-v1';
export const BOOKABLE_TRAINS = Object.keys(TRAINS).filter((k) => TRAINS[k].stops && !TRAINS[k].streetcar);
export const bookedMembers = (bookings, train) => (bookings || []).filter((b) => b && b.train === train).reduce((n, b) => n + Math.max(1, b.members || 1), 0);
export const runFull = (bookings, train) => bookedMembers(bookings, train) >= MEMBER_CAPACITY;
/** Validate and add one booking. Returns { ok, bookings } or { ok: false, reason }. Never mutates the input list. */
export function addBooking(bookings, booking) {
  const list = [...(bookings || [])], b = { ...booking, members: Math.max(1, Math.floor(booking?.members || 1)) };
  const train = TRAINS[b.train]; if (!train || !BOOKABLE_TRAINS.includes(b.train)) return { ok: false, reason: 'not-bookable' };
  const from = STATIONS.find((s) => s.id === b.from), to = STATIONS.find((s) => s.id === b.to); if (!from || !to) return { ok: false, reason: 'no-station' };
  if (from.id === to.id) return { ok: false, reason: 'same-station' };
  if (!['ride', 'sleeper', 'party'].includes(b.kind)) return { ok: false, reason: 'bad-kind' };
  if (b.kind === 'sleeper' && !train.cars.includes('suite')) return { ok: false, reason: 'no-sleeper' };
  if (b.kind === 'party' && !train.cars.includes('party')) return { ok: false, reason: 'no-party-car' };
  if (bookedMembers(list, b.train) + b.members > MEMBER_CAPACITY) return { ok: false, reason: 'full' };
  b.id = 'bk' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  list.push(b); return { ok: true, bookings: list, booking: b };
}
export const cancelBooking = (bookings, id) => (bookings || []).filter((b) => b && b.id !== id);
