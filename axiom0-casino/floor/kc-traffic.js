/**
 * Traffic on the real Kansas City streets: cars follow the Census TIGER street lines on the right-hand side, turn onto
 * whatever street meets them at a corner, keep their distance, stop for you, and switch their headlights on after dark.
 * Your hired Dash drivers show up as white vans in the same traffic while they're out on a route.
 * Made-up cars only: no real plates, no real drivers, nothing tracked.
 */
import * as THREE from './three.module.js';

const PAINT = [0x8c2f39, 0x23395b, 0xd9d4c7, 0x2b2b2b, 0x5d6a72, 0x2f5d50, 0xb08a3e, 0x6e2a5a, 0x9aa3ab, 0x1f6f8b];
const VAN = 0xf2efe6;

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
    this.group = new THREE.Group(); this.group.add(this.body, this.cab, this.wheel, this.heads, this.tails, this.beams); scene.add(this.group);
    this.vans = 0;
  }
  /** Streets of the tiles that are loaded right now. */
  gather() { const out = []; let len = 0; for (const e of this.city.live.values()) for (const s of e.tile?.streets || []) if (drivable(s)) { out.push(s); for (let i = 1; i < s.pts.length; i++) len += Math.hypot(s.pts[i].x - s.pts[i - 1].x, s.pts[i].z - s.pts[i - 1].z); } this.streets = out; this.len = len; }
  /** A car somewhere on a street near (x, z), facing either way, on its right-hand side. */
  spawn(x, z, far) {
    const near = this.streets.filter((s) => s.pts.some((p) => { const d = Math.hypot(p.x - x, p.z - z); return d < this.reach && (!far || d > 60); }));
    if (!near.length) return null; const s = near[Math.floor(Math.random() * near.length)], pts = Math.random() < 0.5 ? s.pts : [...s.pts].reverse();
    const i = Math.floor(Math.random() * (pts.length - 1)); return { pts, i, t: Math.random() * Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z), street: s, v: speedOf(s) * 0.6, x: pts[i].x, z: pts[i].z, yaw: 0 };
  }
  /** At a street's end: carry on along a street that meets it, or turn around at a dead end. */
  turn(c, end) {
    const p = c.pts[c.i], opts = nextStreets(this.streets, p, c.street);
    if (!end && (!opts.length || Math.random() > 0.35)) return false;
    if (opts.length) { const o = opts[Math.floor(Math.random() * opts.length)]; c.pts = o.pts; c.street = o.street; } else c.pts = [...c.pts].reverse();
    c.i = 0; c.t = 0; return true;
  }
  /** me: { x, z, low } — where you are. */
  update(dt, me) {
    if (!me) return; this.age += dt; if (this.age > 2 || !this.streets.length) { this.age = 0; this.gather(); }
    const want = Math.min(this.max, Math.floor((this.len || 0) / 45)); // about one car per 45 m of street
    while (this.cars.length < want) { const c = this.spawn(me.x, me.z, this.cars.length > 4); if (!c) break; this.cars.push(c); }
    this.cars = this.cars.filter((c) => Math.hypot(c.x - me.x, c.z - me.z) < this.reach * 1.35 && this.streets.includes(c.street));
    const vans = Math.min(this.fleet(), 4, this.cars.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), VS = new THREE.Vector3(1.08, 1.45, 1.12);
    let n = 0;
    for (const c of this.cars) {
      // speed: cruise, but keep a gap behind the car ahead and stop for you on the road in front
      let limit = speedOf(c.street), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      for (const o of this.cars) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (ahead > 0 && ahead < 11 && side < 2.6) limit = Math.min(limit, Math.max(0, (ahead - 6) * 1.4)); }
      if (me.low) { const dx = me.x - c.x, dz = me.z - c.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (ahead > 0 && ahead < 12 && side < 2.4) limit = 0; }
      c.v += Math.max(-9 * dt, Math.min(3 * dt, limit - c.v));
      let go = c.v * dt;
      for (let guard = 0; go > 0 && guard < 8; guard++) { const a = c.pts[c.i], b = c.pts[c.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); if (c.t + go < L) { c.t += go; go = 0; } else { go -= L - c.t; c.i++; c.t = 0; this.turn(c, c.i >= c.pts.length - 1); } }
      const a = c.pts[c.i], b = c.pts[c.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, lane = c.street.width / 4;
      const x = a.x + ux * c.t - uz * lane, z = a.z + uz * c.t + ux * lane, g = this.height(x, z); if (g === null) continue;
      const yaw = Math.atan2(ux, uz); let d = yaw - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, dt * 6); c.x = x; c.z = z;
      const van = n < vans; Q.setFromAxisAngle(Y, c.yaw); M.compose(P.set(x, g, z), Q, van ? VS : S);
      for (const k of [this.body, this.cab, this.wheel, this.heads, this.tails, this.beams]) k.setMatrixAt(n, M);
      if (van !== (c.van ?? false) || c.painted !== n) { this.body.setColorAt(n, new THREE.Color(van ? VAN : PAINT[(this.cars.indexOf(c) * 7) % PAINT.length])); c.van = van; c.painted = n; this.body.instanceColor.needsUpdate = true; }
      n++;
    }
    for (const k of [this.body, this.cab, this.wheel, this.heads, this.tails, this.beams]) { k.count = n; k.instanceMatrix.needsUpdate = true; }
    const night = this.night.value; this.headMat.color.setHex(0x6d6a5f).lerp(new THREE.Color(0xfff3d6), night); this.tailMat.color.setHex(0x4a1414).lerp(new THREE.Color(0xff2a2a), night);
    this.beamMat.opacity = night * 0.22; this.beams.visible = night > 0.05; this.vans = vans;
  }
}
