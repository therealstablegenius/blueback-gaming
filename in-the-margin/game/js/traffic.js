// ============================================================================
// IN THE MARGIN — Freeway traffic (game code).
// The Mandingo Freeway carries the fleet: Howard's Blueback Gaming vehicles
// from the I-70 Run aero garage (js/fleet/) — Orbiter GT cars, Crew Cab and
// Dually trucks, Valkyrie and Interceptor motorcycles — running the figure-8
// on the route graph (roads.js): each vehicle holds an arc position s, a
// direction, and a lane offset on the correct side of the median (traffic
// keeps right: the offset flips with direction). Trucks run slow, bikes run
// quick, everyone slows for the vehicle ahead — and for the player's jeep.
// Overhead, paragliders circle the paraglider module's thermals on the same
// energy logic the player flies (ambient dressing, simple canopy rigs).
//
// STATUS: game code. NOT run-tested — pending Howard's run approval.
// ============================================================================
import * as THREE from "./three.module.js";
import { buildAero } from "./fleet/aero-vehicles.js";

const FLEET_MIX = [
  // model, count, cruise speed (units/s), character
  { id: "dually",      count: 3, cruise: 17 },
  { id: "crewcab",     count: 4, cruise: 21 },
  { id: "orbiter",     count: 4, cruise: 27 },
  { id: "valkyrie",    count: 2, cruise: 31 },
  { id: "interceptor", count: 2, cruise: 33 },
];
const LANE = 5.4; // lane offset from centerline (each carriageway's middle)

export class FreewayTraffic {
  constructor(scene, roads) {
    this.roads = roads;
    this.group = new THREE.Group();
    this.group.name = "FreewayTraffic";
    scene.add(this.group);
    this.vehicles = [];
    let k = 0;
    for (const mix of FLEET_MIX) {
      for (let i = 0; i < mix.count; i++) {
        const mesh = buildAero(mix.id);
        this.group.add(mesh);
        const dir = k % 2 === 0 ? 1 : -1;
        this.vehicles.push({
          mesh, model: mix.id, dir,
          s: (k / 15) * roads.totalLength + i * 173,
          speed: mix.cruise, cruise: mix.cruise,
          lane: -dir * LANE, // keep-right: offset side flips with direction
          phase: k * 1.37,
        });
        k++;
      }
    }
    // ambient paragliders (canopy + pilot silhouette) over the thermals
    this.gliders = [];
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xc9403d, roughness: 0.6, side: THREE.DoubleSide });
    const canopyMat2 = new THREE.MeshStandardMaterial({ color: 0xe89b54, roughness: 0.6, side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) {
      const grp = new THREE.Group();
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(4.4, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2.6), i % 2 ? canopyMat : canopyMat2);
      canopy.scale.set(1.5, 0.42, 0.55);
      const pilot = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.0, 3, 6), new THREE.MeshStandardMaterial({ color: 0x22242a, roughness: 0.9 }));
      pilot.position.y = -3.1;
      grp.add(canopy, pilot);
      this.group.add(grp);
      this.gliders.push({ grp, phase: i * 2.1, thermal: i });
    }
  }

  // Speed cap imposed on whoever is behind: used by the player jeep so it
  // can't ghost through traffic. Returns null when the road ahead is clear.
  trafficAhead(x, z, heading, dist) {
    let cap = null;
    const fx = Math.sin(heading), fz = Math.cos(heading);
    for (const v of this.vehicles) {
      const dx = v.mesh.position.x - x, dz = v.mesh.position.z - z;
      const ahead = dx * fx + dz * fz;
      const side = Math.abs(dx * fz - dz * fx);
      if (ahead > 0 && ahead < dist && side < 3.4) {
        if (cap === null || v.speed < cap) cap = v.speed;
      }
    }
    return cap;
  }

  update(dt, elapsed, playerPos, thermals) {
    const total = this.roads.totalLength;
    for (const v of this.vehicles) {
      // follow-the-leader: ease off when closing on a slower vehicle ahead
      let target = v.cruise;
      for (const o of this.vehicles) {
        if (o === v || o.dir !== v.dir) continue;
        let gap = (o.s - v.s) * v.dir;
        gap = ((gap % total) + total) % total;
        if (gap > 0 && gap < 30 && Math.abs(o.lane - v.lane) < 3) target = Math.min(target, o.cruise * (gap < 14 ? 0.55 : 0.85));
      }
      // and for the player's jeep when it's on the loop ahead
      if (playerPos) {
        const dx = playerPos.x - v.mesh.position.x, dz = playerPos.z - v.mesh.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 16) target = Math.min(target, v.cruise * 0.5);
      }
      v.speed += THREE.MathUtils.clamp(target - v.speed, -14 * dt, 6 * dt);
      v.s = ((v.s + v.dir * v.speed * dt) % total + total) % total;
      const p = this.roads.pointAtS(v.s, v.lane);
      v.mesh.position.set(p.x, p.y + 0.06, p.z);
      // heading: pointAtS heading follows increasing s; flip for reverse dir
      const h = v.dir > 0 ? p.heading : p.heading + Math.PI;
      v.mesh.rotation.set(0, h, 0);
      if (v.mesh.userData.aero) {
        v.mesh.userData.aero.update(dt, { v: v.speed * v.dir, steer: 0, brake: v.speed < v.cruise - 2 ? 1 : 0, ridden: true, turn: 0 });
      }
    }
    // paragliders circle the thermals (same columns the player flies)
    if (thermals && thermals.length) {
      for (const g of this.gliders) {
        const th = thermals[g.thermal % thermals.length];
        const ang = elapsed * 0.16 + g.phase;
        const r = (th.radius || 26) * 0.7;
        g.grp.position.set(
          th.x + Math.cos(ang) * r,
          300 + g.thermal * 35 + Math.sin(elapsed * 0.3 + g.phase) * 3,
          th.z + Math.sin(ang) * r
        );
        g.grp.rotation.y = -ang;
        g.grp.rotation.z = 0.28;
      }
    }
  }

  // positions for the minimap track view
  minimapDots() {
    return this.vehicles.map(v => ({ x: v.mesh.position.x, z: v.mesh.position.z, model: v.model }));
  }
}
