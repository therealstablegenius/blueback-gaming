/**
 * Truth Ave Relay — moving platforms: KC Streetcar and RideKC buses.
 * Vehicles run scheduled out-and-back loops with station dwells. Each is a
 * dynamic AABB the runner core can stand on (and ride), and that blocks
 * Howard's line of sight. The real KC Streetcar runs on Main St; this game's
 * line on Independence Ave is a game route, labelled as such.
 */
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
const DIMS = { bus: { w: 2.6, h: 3.2, l: 12.5 }, streetcar: { w: 2.7, h: 3.7, l: 20 } };
const DWELL = 6;

function vehicleMesh(r) {
  const d = DIMS[r.kind], g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: r.kind === 'streetcar' ? 0x1d4ed8 : 0x0f766e, roughness: 0.45, metalness: 0.35 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.1, metalness: 0.6, emissive: 0xffd7a0, emissiveIntensity: 0.25 });
  const along = r.axis === 'z';
  const body = new THREE.Mesh(new THREE.BoxGeometry(along ? d.w : d.l, d.h - 0.5, along ? d.l : d.w), paint); body.position.y = 0.5 + (d.h - 0.5) / 2;
  const win = new THREE.Mesh(new THREE.BoxGeometry(along ? d.w + 0.04 : d.l * 0.92, 1.0, along ? d.l * 0.92 : d.w + 0.04), glass); win.position.y = d.h - 1.2;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(along ? d.w * 0.9 : d.l * 0.96, 0.08, along ? d.l * 0.96 : d.w * 0.9), new THREE.MeshStandardMaterial({ color: 0xc9cdd4, roughness: 0.7 })); roof.position.y = d.h;
  g.add(body, win, roof);
  for (const s of [-1, 1]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1c4 }));
    lamp.position.set(along ? s * 0.8 : s * d.l / 2, 1.1, along ? s * d.l / 2 : s * 0.8); g.add(lamp);
  }
  if (r.kind === 'streetcar') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x222222 }));
    pole.position.y = d.h + 1; pole.rotation[along ? 'x' : 'z'] = 0.4; g.add(pole);
  }
  dress(g, { w: r.kind === 'streetcar' ? 6.4 : 4.6, half: d.w / 2 + 0.03, y: r.kind === 'streetcar' ? 1.4 : 1.15, axis: r.axis, k: TRANSIT_ROUTES.indexOf(r) });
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
      v.mesh.position.set(x, 0, z);
      const dx = pt?.dx ?? +!along, dz = pt?.dz ?? +along;
      const hw = (Math.abs(dx)*d.l + Math.abs(dz)*d.w)/2, hl = (Math.abs(dz)*d.l + Math.abs(dx)*d.w)/2;
      c.minX = x - hw; c.maxX = x + hw; c.minZ = z - hl; c.maxZ = z + hl;
      c.vx = dx * v.dir * speed; c.vz = dz * v.dir * speed;
    }
  }
}
