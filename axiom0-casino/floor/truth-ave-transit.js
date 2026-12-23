/**
 * Truth Ave Relay — moving platforms: KC Streetcar and RideKC buses.
 * Vehicles run scheduled out-and-back loops with station dwells. Each is a
 * dynamic AABB the runner core can stand on (and ride), and that blocks
 * Howard's line of sight. The real KC Streetcar runs on Main St; this game's
 * line on Independence Ave is a game route, labelled as such.
 */
import { solo } from './motor-pool.js';
import { dress } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { CITY } from './truth-ave-city.js';

// Routes in local metres (legacy game origin). Lanes sit inside the paved arterials.
const KC_TRANSIT_ROUTES = [
  { id: 'max-n', label: 'RIDEKC PROSPECT MAX', kind: 'bus', axis: 'z', lane: 428.5, from: 68, to: 1730, speed: 9, phase: 0.0, stops: [68, 480, 870, 1340, 1730] },
  { id: 'max-s', label: 'RIDEKC PROSPECT MAX', kind: 'bus', axis: 'z', lane: 436.5, from: 1730, to: 68, speed: 9, phase: 0.45, stops: [68, 480, 870, 1340, 1730] },
  { id: 'truman', label: 'RIDEKC 25 TRUMAN', kind: 'bus', axis: 'x', lane: 1247, from: -200, to: 560, speed: 8, phase: 0.2, stops: [0, 300, 441] },
  { id: 'streetcar', label: 'KC STREETCAR · GAME LINE', kind: 'streetcar', axis: 'x', lane: -4, from: -180, to: 520, speed: 7.5, phase: 0.6, stops: [0, 160, 330] },
];
export const TRANSIT_ROUTES = CITY.transit || KC_TRANSIT_ROUTES;
const DIMS = { bus: { w: 2.6, h: 3.2, l: 12.3 }, streetcar: { w: 2.7, h: 3.7, l: 20 } };
const DWELL = 6;

function vehicleMesh(r) {
  const rail = r.kind === 'streetcar', g = new THREE.Group(), v = solo(rail ? 'streetcar' : 'bus', rail ? 0x1d4ed8 : 0x0f766e, { detail: true }), along = r.axis === 'z';
  v.rotation.y = (along ? 0 : Math.PI / 2) + (r.to > r.from || rail ? 0 : Math.PI); g.add(v); g.userData.v = v;
  dress(g, { w: rail ? 2.4 : 2.9, half: rail ? 1.335 : 1.285, y: rail ? 0.74 : 0.86, axis: r.axis, k: TRANSIT_ROUTES.indexOf(r) });
  return g;
}

export class TransitSystem {
  constructor(scene, lanes) {
    this.scene = scene; this.vehicles = []; this.colliders = [];
    for (const r of TRANSIT_ROUTES) {
      const name = r.id === 'truman' ? 'E TRUMAN RD' : r.id === 'streetcar' ? 'INDEPENDENCE AVE' : 'PROSPECT AVE';
      const lane = lanes?.find(l => l.name === name && l.dir === Math.sign(r.to - r.from));
      const mesh = vehicleMesh(r); scene.add(mesh);
      const d = DIMS[r.kind];
      const c = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, maxY: d.h, vx: 0, vz: 0, tag: r.label, transit: true };
      this.colliders.push(c);
      const len = Math.abs(r.to - r.from);
      this.vehicles.push({ r, lane, mesh, c, d, pos: r.from + Math.sign(r.to - r.from) * len * r.phase, dir: Math.sign(r.to - r.from), dwell: 0, lastStop: null });
    }
  }
  update(dt) {
    for (const v of this.vehicles) {
      const { r, d, c } = v;
      let speed = r.speed;
      if (v.dwell > 0) { v.dwell -= dt; speed = 0; }
      else {
        for (const s of r.stops) {
          if (s !== v.lastStop && Math.abs(v.pos - s) < 1.0) { v.dwell = DWELL; v.lastStop = s; speed = 0; break; }
        }
      }
      const lo = Math.min(r.from, r.to), hi = Math.max(r.from, r.to);
      v.pos += v.dir * speed * dt;
      if (v.pos > hi) { v.pos = hi; v.dir = -1; v.lastStop = null; }
      if (v.pos < lo) { v.pos = lo; v.dir = 1; v.lastStop = null; }
      const along = r.axis === 'z';
      const pt = v.lane?.sample(v.pos);
      const x = pt?.x ?? (along ? r.lane : v.pos), z = pt?.z ?? (along ? v.pos : r.lane);
      if (pt) v.mesh.rotation.y = Math.atan2(pt.dx, pt.dz) - (along ? 0 : Math.PI / 2);
      v.mesh.position.set(x, 0, z); if (r.kind === 'bus') v.mesh.userData.v.rotation.y = (along ? 0 : Math.PI / 2) + (v.dir > 0 ? 0 : Math.PI); // turned around at the end of the line
      const dx = pt?.dx ?? +!along, dz = pt?.dz ?? +along;
      const hw = (Math.abs(dx)*d.l + Math.abs(dz)*d.w)/2, hl = (Math.abs(dz)*d.l + Math.abs(dx)*d.w)/2;
      c.minX = x - hw; c.maxX = x + hw; c.minZ = z - hl; c.maxZ = z + hl;
      c.vx = dx * v.dir * speed; c.vz = dz * v.dir * speed;
    }
  }
}
