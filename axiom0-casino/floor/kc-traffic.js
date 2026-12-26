/**
 * Traffic on the real Kansas City streets: cars follow the Census TIGER street lines on the right-hand side, turn onto
 * whatever street meets them at a corner, keep their distance, stop for you, and switch their headlights on after dark.
 * Your hired Dash drivers show up as white vans in the same traffic while they're out on a route. Corners where a main
 * street meets another have traffic lights (the two streets take turns, with an all-red gap), and gold Blueback Transit
 * buses run the main streets, pausing at a stop every few blocks.
 * Box trucks and motorcycles ride along; the trucks and buses carry the campaign banners (bb-campaign.js).
 * Every vehicle is a true-size shape from motor-pool.js, with an ambulance, a fire engine or a school bus now and then.
 * Made-up cars only: no real plates, no real drivers, nothing tracked.
 */
import * as THREE from './three.module.js';
import { streetCorners } from './kc-grid.js';
import { bannerSkin } from './bb-campaign.js';
import { PAINTS, Pool, dusk, pickEveryday, sizeOf } from './motor-pool.js';

const BIKES = [0xb02222, 0x1e3a8a, 0x111111, 0xd9a441, 0x2f5d50], VAN = 0xf2efe6, BUS = 0xd9a441;
const RARE = [['police', 0.03], ['ambulance', 0.012], ['fire', 0.008], ['schoolbus', 0.02]];
/** What a vehicle in the traffic looks like (motor-pool.js) and its paint. Emergency vehicles here are just driving by. */
export function lookOf(kind, street, r = Math.random) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  if (kind === 'bus') return ['bus', BUS]; if (kind === 'bike') return ['bike', pick(BIKES)];
  if (kind === 'truck') return street?.cls === 1 && r() < 0.6 ? [pick(['semishort', 'tanker']), pick(PAINTS)] : ['boxtruck', 0xe9e7e0];
  let q = r(); if (street?.arterial) for (const [k, share] of RARE) if ((q -= share) < 0) return [k, { police: 0x0d0f14, ambulance: 0xf4f4f2, fire: 0xa8141a, schoolbus: 0xe0a010 }[k]];
  const k = pickEveryday(r()); return [k, k === 'taxi' ? 0xe0a010 : pick(PAINTS)];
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

/** Where the campaign banner hangs: half the vehicle's width, height, how far along, how wide. */
const AD_AT = { bus: { half: 1.3, y: 0.86, z: 0, w: 2.9 }, boxtruck: { half: 1.25, y: 2.2, z: -1, w: 4.4 }, semishort: { half: 1.305, y: 2.7, z: -2.6, w: 9.6 } };

export class Traffic {
  /** height(x,z) → ground or null; night: { value }; fleet() → how many hired drivers are out right now. */
  constructor(scene, city, { max = 40, reach = 260, height, night, fleet = () => 0 }) {
    Object.assign(this, { scene, city, max, reach, height, night, fleet }); this.cars = []; this.streets = []; this.age = 9;
    const beam = new THREE.BufferGeometry(); beam.setAttribute('position', new THREE.Float32BufferAttribute([-0.9, 0.06, 2.3, 0.9, 0.06, 2.3, 3.2, 0.06, 15, -0.9, 0.06, 2.3, 3.2, 0.06, 15, -3.2, 0.06, 15], 3));
    this.beamMat = new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const im = (g, m) => { const k = new THREE.InstancedMesh(g, m, max); k.count = 0; k.frustumCulled = false; k.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return k; };
    this.beams = im(beam, this.beamMat); this.pools = new Map();
    const ad = new THREE.PlaneGeometry(1, 0.25).toNonIndexed(), pos = [], uv = [], nor = []; for (const e of [-1, 1]) { const g = ad.clone().rotateY(e * Math.PI / 2).translate(e, 0, 0); pos.push(...g.attributes.position.array); uv.push(...g.attributes.uv.array); nor.push(...g.attributes.normal.array); }
    const ads = new THREE.BufferGeometry(); ads.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ads.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ads.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); this.ads = [0, 1].map((k) => im(ads, bannerSkin(k)));
    this.group = new THREE.Group(); this.group.add(this.beams, ...this.ads); scene.add(this.group);
    this.vans = 0; this.time = 0; this.lights = []; this.buses = 3;
    const pole = new THREE.CylinderGeometry(0.11, 0.13, 5.6, 6); pole.translate(0, 2.8, 0); const head = new THREE.BoxGeometry(0.45, 1.1, 0.45); head.translate(0, 5.1, 0);
    this.poles = new THREE.InstancedMesh(pole, new THREE.MeshStandardMaterial({ color: 0x2c3138, metalness: 0.5, roughness: 0.5 }), 160); this.signal = new THREE.InstancedMesh(head, new THREE.MeshBasicMaterial({ color: 0xffffff }), 160);
    for (const k of [this.poles, this.signal]) { k.count = 0; k.frustumCulled = false; } for (let i = 0; i < 160; i++) this.signal.setColorAt(i, new THREE.Color(0xff3030));
    this.group.add(this.poles, this.signal);
  }
  /** One draw per kind of vehicle, made the first time that kind turns up. */
  pool(kind) { let p = this.pools.get(kind); if (!p) { p = new Pool(this.group, kind, this.max, { detail: this.max > 20, shadows: this.max > 20 }); p.used = 0; p.who = []; this.pools.set(kind, p); } return p; }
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
  setSafetyAssignments(assignments) { this.safetyAssignments=assignments.slice(0,this.max<=16?3:8); }
  /** me: { x, z, low } — where you are. */
  update(dt, me) {
    if (!me) return; this.age += dt; if (this.age > 2 || !this.streets.length) { this.age = 0; this.gather(); }
    const want = Math.min(this.max, Math.floor((this.len || 0) / 45)); // about one car per 45 m of street
    const assigned=this.safetyAssignments||[], ids=new Set(assigned.map(a=>a.id));
    this.cars=this.cars.filter(c=>!c.safetyCallId||ids.has(c.safetyCallId));
    for(const a of assigned){if(this.cars.some(c=>c.safetyCallId===a.id))continue;const c=this.spawn(me.x,me.z,false);if(!c)continue;if(this.cars.length>=this.max){const i=this.cars.findIndex(c=>!c.safetyCallId&&!c.bus);if(i<0)continue;this.cars.splice(i,1);}Object.assign(c,{safetyCallId:a.id,kind:'safety',look:a.asset,paint:{police:0x0d0f14,ambulance:0xf4f4f2,fire:0xa8141a}[a.asset],half:sizeOf(a.asset).L/2});this.cars.push(c);}
    while (this.cars.length < want) { const nb = this.cars.filter((c) => c.bus).length, c = this.spawn(me.x, me.z, this.cars.length > 4, nb < this.buses) || this.spawn(me.x, me.z, this.cars.length > 4); if (!c) break; this.cars.push(c); }
    this.time += dt;
    this.cars = this.cars.filter((c) => Math.hypot(c.x - me.x, c.z - me.z) < this.reach * 1.35 && this.streets.includes(c.street));
    const vans = Math.min(this.fleet(), 4, this.cars.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), AD = new THREE.Vector3(), many = [0, 0]; for (const p of this.pools.values()) p.used = 0;
    for (const c of this.cars) if (!c.look) { [c.look, c.paint] = lookOf(c.kind, c.street); c.half = sizeOf(c.look).L / 2; }
    let n = 0;
    for (const c of this.cars) {
      // speed: cruise, but keep a gap behind the car ahead and stop for you on the road in front
      let limit = speedOf(c.street), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      for (const o of this.cars) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (ahead > 0 && ahead < 30 && side < 2.6) limit = Math.min(limit, Math.sqrt(2 * 6 * Math.max(0, ahead - o.half - c.half - 2))); }
      for (const L of this.lights) { const dx = L.x - c.x, dz = L.z - c.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (ahead > c.street.width / 2 + 2 && ahead < 26 + c.half && side < c.street.width && !green(L, c.street.name, this.time)) { limit = Math.min(limit, Math.max(0, (ahead - c.street.width / 2 - c.half - 0.8) * 1.3)); c.red = true; } }
      if (c.bus) { if (c.dwell > 0) { c.dwell -= dt; limit = 0; } else if (c.run > 260 && c.v < 9) { c.run = 0; c.dwell = 7; c.stops = (c.stops || 0) + 1; } }
      for (const o of this.cars) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d < Math.max(4, o.half + c.half - 0.5) && dx * fx + dz * fz > 0.5 && Math.abs(dx * fz - dz * fx) < 2) limit = 0; }
      if (me.low) { const dx = me.x - c.x, dz = me.z - c.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (ahead > 0 && ahead < 10 + c.half && side < 2.4) limit = 0; }
      const was = c.v; c.v += Math.max(-9 * dt, Math.min(3 * dt, limit - c.v));
      let go = c.v * dt; const rolled = go; c.run += go;
      for (let guard = 0; go > 0 && guard < 8; guard++) { const a = c.pts[c.i], b = c.pts[c.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); if (c.t + go < L) { c.t += go; go = 0; } else { go -= L - c.t; c.i++; c.t = 0; this.turn(c, c.i >= c.pts.length - 1); } }
      const a = c.pts[c.i], b = c.pts[c.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, lane = c.street.width / 4;
      const x = a.x + ux * c.t - uz * lane, z = a.z + uz * c.t + ux * lane, g = this.height(x, z); if (g === null) continue;
      const yaw = Math.atan2(ux, uz); let d = yaw - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, dt * 6); c.x = x; c.z = z;
      const van = c.kind === 'car' && this.cars.filter((q) => q.kind === 'car').indexOf(c) < vans, look = van ? 'cargo' : c.look, p = this.pool(look), i = p.used++; Q.setFromAxisAngle(Y, c.yaw); M.compose(P.set(x, g, z), Q, S);
      p.put(i, M, { go: rolled, brake: c.v < was - 0.01 || c.v < 0.3 ? 1.4 : 0 }); if (p.who[i] !== c || c.van !== van) { p.paint(i, van ? VAN : c.paint); p.who[i] = c; c.van = van; }
      const front = van ? sizeOf('cargo').L / 2 : c.half; P.set(0, 0, front - 2.2).applyQuaternion(Q).add(AD.set(x, g, z)); M.compose(P, Q, AD.set(c.kind === 'bike' ? 0.3 : 1, 1, 1)); this.beams.setMatrixAt(n, M);
      const ad = AD_AT[look]; if (ad) { const e = c.skin ??= Math.random() < 0.5 ? 0 : 1; P.set(0, ad.y, ad.z).applyQuaternion(Q).add(AD.set(x, g, z)); M.compose(P, Q, AD.set(ad.half, ad.w, ad.w)); this.ads[e].setMatrixAt(many[e]++, M); }
      n++;
    }
    for (const p of this.pools.values()) p.done(p.used);
    this.beams.count = n; this.beams.instanceMatrix.needsUpdate = true; this.ads.forEach((k, e) => { k.count = many[e]; k.instanceMatrix.needsUpdate = true; });
    let m = 0; const RED = new THREE.Color(0xff2a2a), GRN = new THREE.Color(0x2bff7a), AMB = new THREE.Color(0xffb020);
    for (const L of this.lights) { if (m >= 158 || Math.hypot(L.x - me.x, L.z - me.z) > this.reach) continue;
      for (const name of L.names) { const arm = L.arms.find((a) => a.name === name); if (!arm) continue; const off = arm.width / 2 + 1.2, px = L.x + arm.dx * off - arm.dz * off, pz = L.z + arm.dz * off + arm.dx * off, g = this.height(px, pz); if (g === null) continue;
        M.compose(P.set(px, g, pz), Q.identity(), S); this.poles.setMatrixAt(m, M); this.signal.setMatrixAt(m, M); const ph = ((this.time % CYCLE) + CYCLE) % CYCLE, on = green(L, name, this.time), amber = !on && (L.names.indexOf(name) === 0 ? ph >= 13 && ph < 15 : ph >= 28);
        this.signal.setColorAt(m, on ? GRN : amber ? AMB : RED); m++; } }
    this.poles.count = this.signal.count = m; this.poles.instanceMatrix.needsUpdate = this.signal.instanceMatrix.needsUpdate = true; if (this.signal.instanceColor) this.signal.instanceColor.needsUpdate = true;
    const night = this.night.value; dusk(night);
    this.beamMat.opacity = night * 0.22; this.beams.visible = night > 0.05; this.vans = vans;
  }
}
