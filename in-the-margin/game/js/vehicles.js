// ============================================================================
// IN THE MARGIN — ground vehicles: the expedition jeep (game code).
// Howard's directive (2026-12-23): "Add roads for vehicles make it functional"
// — with the fleet pulled from his own Blueback Gaming I-70 Run build: the
// player vehicle IS the fleet's OV-250 Crew Cab 4X4 (js/fleet/aero-vehicles.js,
// copied with provenance), and its road physics numbers (accel / top / brake /
// grip) come from the fleet data in js/fleet/aero-models.js.
//
// Driving model: enter/exit at parked jeeps (the Mansion garage + every
// village interchange). On the Mandingo Freeway the jeep runs the graded road
// profile with full grip; off-road it answers to the terrain — slope
// resistance, sector friction (Nimba's μ=0.22 scree slips), and a hard slope
// limit. THE GUARDRAIL (Build 2 spec §6.5): vehicles move the player BETWEEN
// mountains, never UP them — above ~26° the jeep strains and stops; above
// 34° it slides like everything else on scree. Summits are stamped on foot.
//
// While driving, this controller owns the player transform (the expedition
// syncs player.pos / player.yaw from the jeep, exactly as the paraglider
// branch stands ground physics down). Collisions reuse the ecosystem's
// collider list with the same depenetration pattern, at vehicle radius.
//
// STATUS: game code. NOT run-tested — pending Howard's run approval.
// ============================================================================
import * as THREE from "./three.module.js";
import { buildAero, aeroModel } from "./fleet/aero-vehicles.js";
import { speedToMph } from "./roads.js";

export const JEEP_MODEL_ID = "crewcab"; // OV-250 Crew Cab 4X4 — the expedition jeep
const SURFACES = {
  freeway: { top: 46, grip: 1.0, label: "MANDINGO FREEWAY" },
  ramp:    { top: 24, grip: 0.85, label: "EXIT RAMP" },
  spur:    { top: 22, grip: 0.8, label: "SPUR ROAD" },
  offroad: { top: 12, grip: 0.45, label: "OFF-ROAD" },
};

export class JeepController {
  // spots: [{id, name, x, z, heading}] — one jeep parked at each.
  constructor(scene, field, roads, ecosystem, spots) {
    this.scene = scene;
    this.field = field;
    this.roads = roads;
    this.ecosystem = ecosystem;
    this.spec = aeroModel(JEEP_MODEL_ID);
    this.jeeps = spots.map((s) => {
      const mesh = buildAero(JEEP_MODEL_ID);
      const y = field.sample(s.x, s.z);
      mesh.position.set(s.x, y, s.z);
      mesh.rotation.y = s.heading || 0;
      scene.add(mesh);
      return { ...s, mesh, heading: s.heading || 0, speed: 0 };
    });
    this.active = null; // jeep object while driving
    this.playerNearJeep = null;
  }

  nearestJeep(pos, maxDist = 7) {
    let best = null;
    for (const j of this.jeeps) {
      const d = Math.hypot(j.mesh.position.x - pos.x, j.mesh.position.z - pos.z);
      if (d <= maxDist && (!best || d < best.d)) best = { jeep: j, d };
    }
    return best;
  }

  get driving() { return !!this.active; }

  enter(player) {
    const near = this.nearestJeep(player.pos);
    if (!near) return null;
    this.active = near.jeep;
    this.active.speed = 0;
    return this.active;
  }

  exit(player) {
    if (!this.active) return;
    const j = this.active;
    // step out on the left side of the jeep
    const px = Math.cos(j.heading), pz = -Math.sin(j.heading);
    player.pos.set(j.mesh.position.x + px * 3.2, 0, j.mesh.position.z + pz * 3.2);
    player.pos.y = this.field.sample(player.pos.x, player.pos.z) + player.height;
    player.vel.set(0, 0, 0);
    player.yaw = j.heading;
    this.active = null;
  }

  // input: {throttle -1..1, steer -1..1, brake bool}
  // opts: {mods (skills modifiers — unused by the jeep today, accepted for
  //        signature parity with the other traversal modes),
  //        trafficAhead: fn(x, z, heading, dist) -> speedCap | null}
  update(dt, input, player, opts = {}) {
    const j = this.active;
    if (!j) return null;
    const road = this.roads.nearestRoad(j.mesh.position.x, j.mesh.position.z);
    const surface = road.onRoad ? (SURFACES[road.kind] || SURFACES.offroad) : SURFACES.offroad;
    const onRoad = road.onRoad;

    const phys = this.spec.road; // fleet road numbers: accel / top / brake / grip
    const { slopeDeg, normal } = this.field.getNormalAndSlope(j.mesh.position.x, j.mesh.position.z);
    const fwdX = Math.sin(j.heading), fwdZ = Math.cos(j.heading);
    // slope along travel direction (positive = climbing)
    const aheadY = onRoad ? road.y : this.field.sample(j.mesh.position.x + fwdX * 4, j.mesh.position.z + fwdZ * 4);
    const hereY = onRoad ? road.y : this.field.sample(j.mesh.position.x, j.mesh.position.z);
    const grade = (aheadY - hereY) / 4;

    // steering: speed-sensitive, bikes-it-isn't — a jeep turns wide and slower
    const steerTarget = -(input.steer || 0) // right is right: +heading turns the nose left
       * 0.55 * (1 / (1 + Math.abs(j.speed) * 0.045));
    j.steer = THREE.MathUtils.lerp(j.steer || 0, steerTarget, Math.min(1, dt * 7));
    if (Math.abs(j.speed) > 0.4) {
      j.heading += j.steer * (j.speed / this.spec.L) * dt;
    }

    // throttle / brake / drag / slope resistance
    let v = j.speed;
    const throttle = input.throttle || 0;
    if (input.brake) {
      v -= Math.sign(v) * Math.min(Math.abs(v), phys.brake * dt);
    } else if (throttle !== 0) {
      v += throttle * phys.accel * surface.grip * dt;
    }
    v -= v * 0.22 * dt;                       // rolling drag
    v -= grade * 26 * surface.grip * dt;      // gravity along the slope
    // surface speed cap (fleet top, scaled by surface)
    const cap = Math.min(phys.top, surface.top);
    v = THREE.MathUtils.clamp(v, -10, cap);

    // THE GUARDRAIL: too steep is too steep. On foot you climb; in a jeep
    // you turn around. Scree slide above 34° off-road, as the kit rules it.
    let stalled = false;
    if (!onRoad && slopeDeg > 26 && grade > 0.05) {
      v = Math.min(v, Math.max(0, v - (slopeDeg - 26) * 2.2 * dt));
      if (v <= 0.01 && throttle > 0) stalled = true;
    }
    if (!onRoad && slopeDeg > 34) {
      j.mesh.position.x += normal.x * (slopeDeg - 34) * 0.5 * dt;
      j.mesh.position.z += normal.z * (slopeDeg - 34) * 0.5 * dt;
    }

    // traffic: don't rear-end the fleet
    if (opts.trafficAhead) {
      const capAhead = opts.trafficAhead(j.mesh.position.x, j.mesh.position.z, j.heading, 16);
      if (capAhead !== null && capAhead !== undefined && v > capAhead) v = Math.max(capAhead, v - phys.brake * dt);
    }

    j.speed = v;
    const nfx = Math.sin(j.heading), nfz = Math.cos(j.heading);
    j.mesh.position.x += nfx * v * dt;
    j.mesh.position.z += nfz * v * dt;
    j.mesh.position.x = THREE.MathUtils.clamp(j.mesh.position.x, -1150, 1150);
    j.mesh.position.z = THREE.MathUtils.clamp(j.mesh.position.z, -1750, 1750);

    // ground: road profile on-road, terrain off it
    const roadNow = this.roads.nearestRoad(j.mesh.position.x, j.mesh.position.z);
    const groundY = roadNow.onRoad ? roadNow.y : this.field.sample(j.mesh.position.x, j.mesh.position.z);
    j.mesh.position.y = groundY + 0.06;
    // pitch/roll the body to the ground (visual)
    const pitch = THREE.MathUtils.clamp(-grade * 0.7, -0.3, 0.3);
    j.mesh.rotation.set(0, j.heading, 0);
    j.mesh.rotateX(pitch);

    // ecosystem collisions at vehicle radius (same depenetration pattern)
    const radius = 1.8;
    for (const c of this.ecosystem.colliders) {
      if (j.mesh.position.y > c.maxY + 2.0 || groundY + 2.2 < c.minY) continue;
      const dx = j.mesh.position.x - c.x, dz = j.mesh.position.z - c.z;
      const minD = c.radius + radius, dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq), push = (minD - d) / d;
        j.mesh.position.x += dx * push;
        j.mesh.position.z += dz * push;
        j.speed *= 0.35;
      }
    }

    // fleet model animation (wheels, steering) from the pulled asset
    if (j.mesh.userData.aero) {
      j.mesh.userData.aero.update(dt, { v: j.speed, steer: j.steer || 0, brake: input.brake ? 1 : 0, ridden: true });
    }

    // sync the player transform (minimap, audio, beacons all read the player)
    player.pos.set(j.mesh.position.x, j.mesh.position.y + player.height + 0.9, j.mesh.position.z);
    player.vel.set(nfx * v, 0, nfz * v);
    player.yaw = Math.atan2(-nfx, -nfz);
    player.grounded = true;

    const mph = speedToMph(Math.abs(v));
    const gear = v < -0.5 ? "R" : Math.abs(v) < 0.5 ? "N"
      : mph < 12 ? "1" : mph < 24 ? "2" : mph < 38 ? "3" : mph < 55 ? "4" : "5";
    return {
      speed: v, mph, gear, surface: road.onRoad ? road.kind : "offroad",
      surfaceLabel: surface.label, stalled, onRoad,
      roadS: roadNow.s || 0, heading: j.heading,
      bridge: roadNow.bridge || null,
    };
  }
}
