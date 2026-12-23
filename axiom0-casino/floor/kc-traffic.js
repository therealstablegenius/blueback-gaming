/**
 * Traffic on the real Kansas City streets: cars follow the Census TIGER street lines on the right-hand side, turn onto
 * whatever street meets them at a corner, keep their distance, stop for you, and switch their headlights on after dark.
 * Your hired Dash drivers show up as white vans in the same traffic while they're out on a route. Corners where a main
 * street meets another have traffic lights (the two streets take turns, with an all-red gap), and gold Blueback Transit
 * buses run the main streets, pausing at a stop every few blocks.
 * Box trucks and motorcycles ride along; the trucks and buses carry the campaign banners (bb-campaign.js).
 * Made-up cars only: no real plates, no real drivers, nothing tracked.
 */
import * as THREE from './three.module.js';
import { streetCorners } from './kc-grid.js';
import { bannerSkin } from './bb-campaign.js';

const PAINT = [0x8c2f39, 0x23395b, 0xd9d4c7, 0x2b2b2b, 0x5d6a72, 0x2f5d50, 0xb08a3e, 0x6e2a5a, 0x9aa3ab, 0x1f6f8b];
const VAN = 0xf2efe6, BUS = 0xd9a441;

/** One geometry from several boxes, each [w, h, d, x, y, z]. */
function boxes(list) {
  const pos = [], nor = [];
  for (const [w, h, d, x, y, z] of list) { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}

/** Streets cars may use: everything but footpaths and service tracks (cls 5+). */
export const drivable = (s) => s.cls <= 4 && s.pts.length > 1;
export const speedOf = (s) => (s.cls === 1 ? 22 : s.arterial ? 13 : 8.5);

/** Where you can turn at point p: every other street with a point within 3 m, in either direction from there. */
export function nextStreets(streets, p, from) {
  const out = [];
  for (const s of streets) { if (s === from) continue;
    s.pts.forEach((q, k) => { if (Math.hypot(q.x - p.x, q.z - p.z) >= 3) return;
      if (k < s.pts.length - 1) out.push({ pts: s.pts.slice(k), street: s }); if (k > 0) out.push({ pts: s.pts.slice(0, k + 1).reverse(), street: s }); }); }
  return out;
}

/** Traffic lights: on a 30 s cycle the corner's first street (by name) has green for 13 s, then all red for 2 s, then the other street. */
export const CYCLE = 30;
export function green(corner, street, t) { const ph = ((t % CYCLE) + CYCLE) % CYCLE, names = corner.names; if (!names.includes(street)) return true; return names.indexOf(street) === 0 ? ph < 13 : ph >= 15 && ph < 28; }
export function signals(streets) { return streetCorners(streets).filter((c) => c.arms.some((a) => a.arterial)).map((c) => ({ x: c.x, z: c.z, names: [...new Set(c.arms.map((a) => a.name))].sort().slice(0, 2), arms: c.arms })); }

export class Traffic {
  /** height(x,z) → ground or null; night: { value }; fleet() → how many hired drivers are out right now. */
  constructor(scene, city, { max = 40, reach = 260, height, night, fleet = () => 0 }) {
    Object.assign(this, { scene, city, max, reach, height, night, fleet }); this.cars = []; this.streets = []; this.age = 9;
    const body = boxes([[1.8, 0.75, 4.4, 0, 0.62, 0]]), cab = boxes([[1.62, 0.6, 2.2, 0, 1.28, -0.25]]), wheel = boxes([[1.92, 0.62, 0.62, 0, 0.31, 1.35], [1.92, 0.62, 0.62, 0, 0.31, -1.35]]);
    const heads = boxes([[0.42, 0.18, 0.06, 0.62, 0.78, 2.21], [0.42, 0.18, 0.06, -0.62, 0.78, 2.21]]), tails = boxes([[0.36, 0.16, 0.06, 0.66, 0.8, -2.21], [0.36, 0.16, 0.06, -0.66, 0.8, -2.21]]);
    const beam = new THREE.BufferGeometry(); beam.setAttribute('position', new THREE.Float32BufferAttribute([-0.9, 0.06, 2.3, 0.9, 0.06, 2.3, 3.2, 0.06, 15, -0.9, 0.06, 2.3, 3.2, 0.06, 15, -3.2, 0.06, 15], 3));
    this.headMat = new THREE.MeshBasicMaterial({ color: 0x6d6a5f }); this.tailMat = new THREE.MeshBasicMaterial({ color: 0x4a1414 });
    this.beamMat = new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const im = (g, m) => { const k = new THREE.InstancedMesh(g, m, max); k.count = 0; k.frustumCulled = false; k.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return k; };
    this.body = im(body, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.45 })); this.cab = im(cab, new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.15, metalness: 0.6 }));
    this.wheel = im(wheel, new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.9 })); this.heads = im(heads, this.headMat); this.tails = im(tails, this.tailMat); this.beams = im(beam, this.beamMat);
    for (let i = 0; i < max; i++) this.body.setColorAt(i, new THREE.Color(PAINT[i % PAINT.length]));
    // Box trucks and motorcycles have their own shapes; a banner is two panels, one on each side of a truck or bus.
    this.truck = im(boxes([[2.35, 2.5, 5.4, 0, 2.05, -0.9], [2.2, 1.9, 1.7, 0, 1.45, 2.75], [2.2, 0.35, 7.2, 0, 0.62, 0]]), new THREE.MeshStandardMaterial({ color: 0xe9e7e0, roughness: 0.55 }));
    this.truckDark = im(boxes([[2.24, 0.75, 1.2, 0, 1.85, 3.05], [2.3, 0.86, 0.86, 0, 0.43, 2.5], [2.3, 0.86, 0.86, 0, 0.43, -2.4]]), new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.6 }));
    this.bike = im(boxes([[0.32, 0.4, 0.95, 0, 0.78, 0.12], [0.3, 0.16, 0.75, 0, 0.9, -0.62], [0.78, 0.05, 0.05, 0, 1.12, 0.55], [0.1, 0.5, 0.1, 0, 0.75, 0.68], [0.24, 0.5, 0.7, 0, 0.45, 0]]), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.6 }));
    this.biker = im(boxes([[0.13, 0.64, 0.64, 0, 0.33, 0.8], [0.15, 0.64, 0.64, 0, 0.33, -0.78], [0.44, 0.62, 0.32, 0, 1.3, -0.3], [0.62, 0.13, 0.62, 0, 1.32, 0.18], [0.5, 0.17, 0.6, 0, 0.96, -0.02], [0.52, 0.5, 0.15, 0, 0.68, 0.12], [0.28, 0.3, 0.32, 0, 1.78, -0.16]]), new THREE.MeshStandardMaterial({ color: 0x17191e, roughness: 0.7 }));
    for (let i = 0; i < max; i++) this.bike.setColorAt(i, new THREE.Color([0xb02222, 0x1e3a8a, 0x111111, 0xd9a441, 0x2f5d50][i % 5]));
    const ad = new THREE.PlaneGeometry(1, 0.25).toNonIndexed(), pos = [], uv = [], nor = []; for (const e of [-1, 1]) { const g = ad.clone().rotateY(e * Math.PI / 2).translate(e, 0, 0); pos.push(...g.attributes.position.array); uv.push(...g.attributes.uv.array); nor.push(...g.attributes.normal.array); }
    const ads = new THREE.BufferGeometry(); ads.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ads.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ads.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); this.ads = [0, 1].map((k) => im(ads, bannerSkin(k)));
    this.group = new THREE.Group(); this.group.add(this.body, this.cab, this.wheel, this.heads, this.tails, this.beams, this.truck, this.truckDark, this.bike, this.biker, ...this.ads); scene.add(this.group);
    this.vans = 0; this.time = 0; this.lights = []; this.buses = 3;
    const pole = new THREE.CylinderGeometry(0.11, 0.13, 5.6, 6); pole.translate(0, 2.8, 0); const head = new THREE.BoxGeometry(0.45, 1.1, 0.45); head.translate(0, 5.1, 0);
    this.poles = new THREE.InstancedMesh(pole, new THREE.MeshStandardMaterial({ color: 0x2c3138, metalness: 0.5, roughness: 0.5 }), 160); this.signal = new THREE.InstancedMesh(head, new THREE.MeshBasicMaterial({ color: 0xffffff }), 160);
    for (const k of [this.poles, this.signal]) { k.count = 0; k.frustumCulled = false; } for (let i = 0; i < 160; i++) this.signal.setColorAt(i, new THREE.Color(0xff3030));
    this.group.add(this.poles, this.signal);
  }
  /** Streets of the tiles that are loaded right now. */
  gather() { const out = [], sig = []; let len = 0; for (const e of this.city.live.values()) { const t = e.tile; if (!t) continue; t.signals ||= signals(t.streets); sig.push(...t.signals); } this.lights = sig; for (const e of this.city.live.values()) for (const s of e.tile?.streets || []) if (drivable(s)) { out.push(s); for (let i = 1; i < s.pts.length; i++) len += Math.hypot(s.pts[i].x - s.pts[i - 1].x, s.pts[i].z - s.pts[i - 1].z); } this.streets = out; this.len = len; }
  /** A car somewhere on a street near (x, z), facing either way, on its right-hand side. */
  spawn(x, z, far, bus = false) {
    const near = this.streets.filter((s) => !bus || s.arterial).filter((s) => s.pts.some((p) => { const d = Math.hypot(p.x - x, p.z - z); return d < this.reach && (!far || d > 60); }));
    if (!near.length) return null; const s = near[Math.floor(Math.random() * near.length)], pts = Math.random() < 0.5 ? s.pts : [...s.pts].reverse();
    const i = Math.floor(Math.random() * (pts.length - 1)), L = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z), t = Math.random() * L, px = pts[i].x + (pts[i + 1].x - pts[i].x) * t / (L || 1), pz = pts[i].z + (pts[i + 1].z - pts[i].z) * t / (L || 1);
    if (this.cars.some((o) => Math.hypot(o.x - px, o.z - pz) < 14)) return null; return { pts, i, t, street: s, v: speedOf(s) * 0.6, x: px, z: pz, yaw: Math.atan2(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z), bus, run: 0, dwell: 0, kind: bus ? 'bus' : ((k) => (k < 0.12 ? 'truck' : k < 0.3 ? 'bike' : 'car'))(Math.random()) };
  }
  /** At a street's end: carry on along a street that meets it, or turn around at a dead end. */
  turn(c, end) {
    const p = c.pts[c.i], clear = (o) => !this.cars.some((q) => q !== c && Math.hypot(q.x - o.pts[0].x, q.z - o.pts[0].z) < 9), all = nextStreets(this.streets, p, c.street).filter((o) => !c.bus || o.street.arterial), opts = all.filter(clear);
    if (end && all.length && !opts.length) { c.i = c.pts.length - 2; const a = c.pts[c.i], b = c.pts[c.i + 1]; c.t = Math.hypot(b.x - a.x, b.z - a.z) - 0.01; c.v = 0; return false; } // wait for the corner to clear
    if (c.bus) { if (!opts.length) { if (!end) return false; c.pts = [...c.pts].reverse(); c.i = 0; c.t = 0; return true; } if (!end && opts.every((o) => o.street.name === c.street.name) && Math.random() > 0.2) return false; const o = opts[Math.floor(Math.random() * opts.length)]; c.pts = o.pts; c.street = o.street; c.i = 0; c.t = 0; return true; } // buses keep to the main streets
    if (!end && (!opts.length || Math.random() > 0.35)) return false;
    if (opts.length) { const o = opts[Math.floor(Math.random() * opts.length)]; c.pts = o.pts; c.street = o.street; } else c.pts = [...c.pts].reverse();
    c.i = 0; c.t = 0; return true;
  }
  /** me: { x, z, low } — where you are. */
  update(dt, me) {
    if (!me) return; this.age += dt; if (this.age > 2 || !this.streets.length) { this.age = 0; this.gather(); }
    const want = Math.min(this.max, Math.floor((this.len || 0) / 45)); // about one car per 45 m of street
    while (this.cars.length < want) { const nb = this.cars.filter((c) => c.bus).length, c = this.spawn(me.x, me.z, this.cars.length > 4, nb < this.buses) || this.spawn(me.x, me.z, this.cars.length > 4); if (!c) break; this.cars.push(c); }
    this.time += dt;
    this.cars = this.cars.filter((c) => Math.hypot(c.x - me.x, c.z - me.z) < this.reach * 1.35 && this.streets.includes(c.street));
    const vans = Math.min(this.fleet(), 4, this.cars.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), VS = new THREE.Vector3(1.08, 1.45, 1.12), BS = new THREE.Vector3(1.38, 2.2, 2.6), NONE = new THREE.Vector3(0, 0, 0), BIKE = new THREE.Vector3(0.18, 1.1, 0.42), TRUCK = new THREE.Vector3(1.25, 1, 1.63), AD = new THREE.Vector3(), H = new THREE.Matrix4(), many = { truck: 0, bike: 0, ad: [0, 0] };
    let n = 0;
    for (const c of this.cars) {
      // speed: cruise, but keep a gap behind the car ahead and stop for you on the road in front
      let limit = speedOf(c.street), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      for (const o of this.cars) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (ahead > 0 && ahead < 30 && side < 2.6) limit = Math.min(limit, Math.sqrt(2 * 6 * Math.max(0, ahead - 6.5))); }
      for (const L of this.lights) { const dx = L.x - c.x, dz = L.z - c.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (ahead > c.street.width / 2 + 2 && ahead < 26 && side < c.street.width && !green(L, c.street.name, this.time)) { limit = Math.min(limit, Math.max(0, (ahead - c.street.width / 2 - 3) * 1.3)); c.red = true; } }
      if (c.bus) { if (c.dwell > 0) { c.dwell -= dt; limit = 0; } else if (c.run > 260 && c.v < 9) { c.run = 0; c.dwell = 7; c.stops = (c.stops || 0) + 1; } }
      for (const o of this.cars) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d < 4 && dx * fx + dz * fz > 0.5) limit = 0; }
      if (me.low) { const dx = me.x - c.x, dz = me.z - c.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (ahead > 0 && ahead < 12 && side < 2.4) limit = 0; }
      c.v += Math.max(-9 * dt, Math.min(3 * dt, limit - c.v));
      let go = c.v * dt; c.run += go;
      for (let guard = 0; go > 0 && guard < 8; guard++) { const a = c.pts[c.i], b = c.pts[c.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); if (c.t + go < L) { c.t += go; go = 0; } else { go -= L - c.t; c.i++; c.t = 0; this.turn(c, c.i >= c.pts.length - 1); } }
      const a = c.pts[c.i], b = c.pts[c.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, lane = c.street.width / 4;
      const x = a.x + ux * c.t - uz * lane, z = a.z + uz * c.t + ux * lane, g = this.height(x, z); if (g === null) continue;
      const yaw = Math.atan2(ux, uz); let d = yaw - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, dt * 6); c.x = x; c.z = z;
      const van = c.kind === 'car' && this.cars.filter((q) => q.kind === 'car').indexOf(c) < vans, own = c.kind === 'truck' || c.kind === 'bike'; Q.setFromAxisAngle(Y, c.yaw); M.compose(P.set(x, g, z), Q, own ? NONE : c.bus ? BS : van ? VS : S); H.compose(P, Q, c.kind === 'bike' ? BIKE : c.kind === 'truck' ? TRUCK : c.bus ? BS : van ? VS : S);
      for (const k of [this.body, this.cab, this.wheel]) k.setMatrixAt(n, M); for (const k of [this.heads, this.tails, this.beams]) k.setMatrixAt(n, H);
      if (own) { const i = many[c.kind]++; M.compose(P, Q, S); for (const k of c.kind === 'truck' ? [this.truck, this.truckDark] : [this.bike, this.biker]) k.setMatrixAt(i, M); }
      if (c.bus || c.kind === 'truck') { const w = c.bus ? 5.6 : 4.8, e = c.skin ??= Math.random() < 0.5 ? 0 : 1; P.set(0, c.bus ? 1.42 : 2.1, c.bus ? 0 : -0.9).applyQuaternion(Q).add(AD.set(x, g, z)); M.compose(P, Q, AD.set(c.bus ? 1.27 : 1.2, w, w)); this.ads[e].setMatrixAt(many.ad[e]++, M); }
      if (van !== (c.van ?? false) || c.painted !== n) { this.body.setColorAt(n, new THREE.Color(c.bus ? BUS : van ? VAN : PAINT[(this.cars.indexOf(c) * 7) % PAINT.length])); c.van = van; c.painted = n; this.body.instanceColor.needsUpdate = true; }
      n++;
    }
    for (const k of [this.body, this.cab, this.wheel, this.heads, this.tails, this.beams]) { k.count = n; k.instanceMatrix.needsUpdate = true; }
    for (const [k, c] of [[this.truck, many.truck], [this.truckDark, many.truck], [this.bike, many.bike], [this.biker, many.bike], [this.ads[0], many.ad[0]], [this.ads[1], many.ad[1]]]) { k.count = c; k.instanceMatrix.needsUpdate = true; }
    let m = 0; const RED = new THREE.Color(0xff2a2a), GRN = new THREE.Color(0x2bff7a), AMB = new THREE.Color(0xffb020);
    for (const L of this.lights) { if (m >= 158 || Math.hypot(L.x - me.x, L.z - me.z) > this.reach) continue;
      for (const name of L.names) { const arm = L.arms.find((a) => a.name === name); if (!arm) continue; const off = arm.width / 2 + 1.2, px = L.x + arm.dx * off - arm.dz * off, pz = L.z + arm.dz * off + arm.dx * off, g = this.height(px, pz); if (g === null) continue;
        M.compose(P.set(px, g, pz), Q.identity(), S); this.poles.setMatrixAt(m, M); this.signal.setMatrixAt(m, M); const ph = ((this.time % CYCLE) + CYCLE) % CYCLE, on = green(L, name, this.time), amber = !on && (L.names.indexOf(name) === 0 ? ph >= 13 && ph < 15 : ph >= 28);
        this.signal.setColorAt(m, on ? GRN : amber ? AMB : RED); m++; } }
    this.poles.count = this.signal.count = m; this.poles.instanceMatrix.needsUpdate = this.signal.instanceMatrix.needsUpdate = true; if (this.signal.instanceColor) this.signal.instanceColor.needsUpdate = true;
    const night = this.night.value; this.headMat.color.setHex(0x6d6a5f).lerp(new THREE.Color(0xfff3d6), night); this.tailMat.color.setHex(0x4a1414).lerp(new THREE.Color(0xff2a2a), night);
    this.beamMat.opacity = night * 0.22; this.beams.visible = night > 0.05; this.vans = vans;
  }
}
