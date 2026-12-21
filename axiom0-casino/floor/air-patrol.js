/**
 * MISSOURI AIR PATROL — the police airplane that comes after you in the sky.
 * A twin-tailed patrol turboprop launches behind you and flies lead pursuit (aims where you're going).
 * It can't turn or climb like a fighter, and its radar loses you down in the hills.
 *
 *  Shake it:  get 9 km (≈5 NM) clear for 6 seconds, or stay under 500 ft above the ground with it more
 *             than 1.5 km back for 15 seconds (radar loses you low), or land while it's out of sight.
 *  Busted:    if it holds within 300 m of you for 10 seconds, it's "follow us down" — the run is over.
 * Fiction: a game police unit; its radio calls are simulated.
 */
import * as THREE from './three.module.js';

const KT = 1.94384;
export const AIR_PATROL = Object.freeze({ intercept: 300, holdS: 10, lostM: 9000, lostS: 6, lowAgl: 152, lowGap: 1500, lowS: 15, spawnBack: 5200 });

/** Patrol top speed for the aircraft it is chasing (m/s): about your cruise, never slower than 245 kt. */
export function patrolSpeed(vcruise) { return Math.max(245 / KT, vcruise * 0.97); }

export class AirPatrol {
  constructor(scene, buildMesh) { this.scene = scene; this.buildMesh = buildMesh; this.mesh = null; this.on = false; this.state = 'off'; }
  /** o.vmax / o.turn (rad/s) / o.back / o.mesh override the defaults (e.g. a helicopter for slow targets). */
  launch(jet, o = {}) {
    this.stop();
    const back = o.back ?? AIR_PATROL.spawnBack, h = jet.heading;
    this.p = new THREE.Vector3(jet.pos.x - Math.sin(h) * back, Math.max(jet.pos.y, 300), jet.pos.z + Math.cos(h) * back);
    this.hdg = h; this.v = Math.min(70, o.vmax ?? 70); this.vmax = o.vmax ?? patrolSpeed(jet.ac.vcruise); this.turnRate = o.turn ?? 0.16; this.vs = 0;
    this.hold = 0; this.lostT = 0; this.lowT = 0; this.on = true; this.state = 'chasing'; this.t = 0;
    const bm = o.mesh || this.buildMesh; if (bm) { this.mesh = bm(); this.scene.add(this.mesh); }
    return this;
  }
  stop() { if (this.mesh) this.scene.remove(this.mesh); this.mesh = null; this.on = false; this.state = 'off'; }
  /** Heading convention matches JetCore: forward = (sin h, -cos h). Returns { state, dist, hold } */
  update(dt, jet, agl) {
    if (!this.on) return { state: this.state, dist: Infinity, hold: 0 };
    this.t += dt;
    const lead = Math.min(25, this.p.distanceTo(jet.pos) / Math.max(60, this.v));
    const aim = jet.pos.clone().addScaledVector(jet.vel, lead);
    const want = Math.atan2(aim.x - this.p.x, -(aim.z - this.p.z));
    const turn = Math.atan2(Math.sin(want - this.hdg), Math.cos(want - this.hdg));
    this.hdg += Math.max(-this.turnRate * dt, Math.min(this.turnRate * dt, turn)); // ~9°/s for the airplane, faster for a helicopter
    const dist = this.p.distanceTo(jet.pos);
    this.v += Math.max(-4 * dt, Math.min(3 * dt, (dist < 400 ? Math.min(this.vmax, jet.gs + 4) : this.vmax) - this.v)); if (this.v < 0) this.v = 0;
    const wantVs = Math.max(-25, Math.min(18, (aim.y - this.p.y) * 0.25)); this.vs += (wantVs - this.vs) * Math.min(1, dt * 0.8);
    this.p.x += Math.sin(this.hdg) * this.v * dt; this.p.z -= Math.cos(this.hdg) * this.v * dt; this.p.y = Math.max(120, this.p.y + this.vs * dt);
    if (this.mesh) { this.mesh.position.copy(this.p); this.mesh.rotation.set(Math.max(-0.3, Math.min(0.3, this.vs / Math.max(40, this.v))), -this.hdg, -Math.max(-0.6, Math.min(0.6, turn * 2)), 'YXZ'); if (this.mesh.userData.strobe) this.mesh.userData.strobe.visible = Math.floor(this.t * 3) % 2 === 0; }
    // outcomes
    this.hold = dist < AIR_PATROL.intercept ? this.hold + dt : Math.max(0, this.hold - dt * 0.5);
    this.lostT = dist > AIR_PATROL.lostM ? this.lostT + dt : 0;
    this.lowT = agl < AIR_PATROL.lowAgl && dist > AIR_PATROL.lowGap ? this.lowT + dt : Math.max(0, this.lowT - dt);
    if (this.hold >= AIR_PATROL.holdS) this.state = 'busted';
    else if (this.lostT >= AIR_PATROL.lostS || this.lowT >= AIR_PATROL.lowS) this.state = 'lost';
    return { state: this.state, dist, hold: this.hold, low: this.lowT };
  }
}

/** Radio calls (simulated). */
export const PATROL_CALLS = Object.freeze({
  launch: ['{cs}, Missouri Air Patrol. We have you on radar. Reduce speed and follow us.', '{cs}, Missouri Air Patrol is airborne behind you. Comply with instructions.'],
  close: ['{cs}, Air Patrol, we are off your left wing. Follow us down.', '{cs}, this is your last warning. Follow us to the field.'],
  lost: ['Air Patrol, we lost {cs} down in the hills. Returning to base.', 'Air Patrol, contact lost. Ground units, he\u2019s yours.'],
  busted: ['{cs}, follow us down. Your run is over.'],
});
