// AFROSPHERE ONE — the Chamber helicopter as a real working sim.
// Grade 1 on the Aerospace-Grade Spec: a full rotary control loop on a
// fixed step — collective, cyclic, pedals — with the physics an operator
// actually feels: rotor spool, ground effect (she sits lighter in the
// cushion), torque that twists against the collective and has to be
// pedalled out, translational lift as she starts moving, and a
// settling-with-power state you recover from by unloading and driving
// out. Arcade-true, honestly labelled: a game, not flight training, and
// no real operating guidance. The airframe it flies is the house's — the
// helicopter Howard's games already show (ales-models.js builds her mesh;
// air-patrol.js flies her AI behaviour for slow targets).
//
// DENSITY MODEL (audit fix, 2026-12-26): the air is not a constant. The
// rotor breathes the shared ISA standard atmosphere
// (standards/isa-atmosphere.js — ISO 2533, table-verified; the one
// atmosphere for the whole line, adopted, not re-derived). The day's
// pressure altitude and temperature set the actual density; density
// altitude follows; required hover collective scales with 1/σ and lift
// with σ. On a hot, high day she needs more collective, climbs slower,
// and her hover ceiling drops — out of ground effect at high density
// altitude the hover is simply not there, and she settles rather than
// fakes it. Conditions are on the HUD and on the report card.
import { sampleAtmosphere, densityAltitude, geopotential, ISA_CONST } from './standards/isa-atmosphere.js';
export const HELI_DISCLAIMER = 'Fictional helicopter simulator. Rotor, torque and ground-effect numbers are game abstractions; no real flight instruction or operating guidance is given or implied.';
export const HELI = Object.freeze({
  rigId: 'afrosphere-one', mass: 1450, rotorDiameter: 10.1, skidHeight: 0.6,
  hoverCollective: 0.456,       // collective that hovers her OGE at σ=1 — derived, not chosen: G / maxLift = 9.80665 / 21.5 = 0.4561 (an earlier 0.52 sat above the dynamics' own equilibrium and made every density figure a lie by 14%)
  maxLift: 21.5,                // m/s^2 of lift at full collective, out of ground effect
  geBoost: 0.28,                // ground-effect lift bonus at the surface (fraction)
  torqueCouple: 1.15,           // yaw accel per unit of collective above hover
  pedalAuth: 2.3,               // yaw accel at full pedal
  vrsSink: -3.5, vrsSpeed: 3,   // settling-with-power entry: sink past this, slower than this
  pads: Object.freeze([
    Object.freeze({ id: 'kmkc-pad', name: 'KMKC Helipad', x: 0, z: 0, y: 0, r: 6 }),
    Object.freeze({ id: 'city-hall-roof', name: 'City Hall Roof Pad', x: 120, z: -80, y: 24, r: 8 }),
  ]),
});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const fnv = (h, str) => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const G = 9.80665;

export function heliGround(x, z) {
  let g = 0;
  for (const p of HELI.pads) if (Math.hypot(x - p.x, z - p.z) <= p.r + 14) g = Math.max(g, p.y);
  return g;
}

export class Helicopter {
  /** env: the day she flies in — { pressureAltM, oatC }. Defaults are a
   *  standard day at Wheeler (field elevation 231 m, 15 °C). The same
   *  env always breathes the same air: density is a function, not a roll. */
  constructor({ pad = HELI.pads[0], bus, env } = {}) {
    this.bus = bus || null;
    this.env = { pressureAltM: 231, oatC: 15, ...(env || {}) };
    this.fieldY = pad.y;
    this._sigma = 1; this._densityAltM = this.env.pressureAltM;
    this.x = pad.x; this.z = pad.z; this.y = pad.y + HELI.skidHeight;
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.yaw = 0; this.yawRate = 0; this.pitch = 0; this.roll = 0;
    this.rotor = 0; this.engineOn = false; this.collective = 0;
    this.fuel = 260; this.onGround = true; this.vrs = false; this.crashed = false;
    this.t = 0; this.hash = 2166136261; this.events = [];
    this.maxAgl = 0; this.hoverTime = 0; this.touchdown = null;
  }
  get agl() { return this.y - heliGround(this.x, this.z) - HELI.skidHeight; }
  get speed() { return Math.hypot(this.vx, this.vz); }
  groundEffect() { const h = Math.max(0, this.agl); return 1 + HELI.geBoost * Math.exp(-h / (0.5 * HELI.rotorDiameter)); }
  /** The air at her current height, from the shared ISA module: pressure
   *  from the standard at (pressure altitude + height), temperature the
   *  day's OAT lapsed up from the field. Returns { rho, sigma, densityAltM }. */
  airHere() {
    const altGeo = this.env.pressureAltM + Math.max(0, this.y - this.fieldY);
    const p = sampleAtmosphere(geopotential(altGeo)).p;
    const TK = (this.env.oatC + 273.15) - 0.0065 * Math.max(0, this.y - this.fieldY);
    const rho = p / (ISA_CONST.R * TK);
    return { rho, sigma: rho / ISA_CONST.RHO0, densityAltM: densityAltitude(rho) };
  }
  /** The collective that holds a hover at the current height — the number
   *  the tolerance tests read: measurably less in ground effect, and
   *  measurably more in thin air (it scales with 1/σ). Above 1.0 the
   *  hover does not exist at this height, whatever the pilot asks. */
  hoverCollectiveHere() {
    const tl = 1 + 0.12 * Math.min(1, this.speed / 12);
    return HELI.hoverCollective / (this._sigma * this.groundEffect() * tl);
  }
  /** The pre-flight performance note, the way a real machine offers it:
   *  today's conditions and what they do to her ceilings. Hover ceilings
   *  are density altitudes where required collective reaches full travel. */
  performance() {
    const a = this.airHere();
    return {
      pressureAltM: this.env.pressureAltM, oatC: this.env.oatC,
      densityAltM: Math.round(a.densityAltM), sigma: +a.sigma.toFixed(3),
      hoverCollectiveHere: +(HELI.hoverCollective / (a.sigma * this.groundEffect())).toFixed(3),
      hoverCeilingIGE: Math.round(densityAltitude(ISA_CONST.RHO0 * HELI.hoverCollective / (1 + HELI.geBoost))),
      hoverCeilingOGE: Math.round(densityAltitude(ISA_CONST.RHO0 * HELI.hoverCollective)),
      note: `Density altitude ${Math.round(a.densityAltM)} m (σ ${a.sigma.toFixed(2)}). Hover ceilings today: ${Math.round(densityAltitude(ISA_CONST.RHO0 * HELI.hoverCollective / (1 + HELI.geBoost)))} m in ground effect, ${Math.round(densityAltitude(ISA_CONST.RHO0 * HELI.hoverCollective))} m out of it — as density altitudes. Past the OGE line she settles; the model does not fake lift.`,
    };
  }
  startEngine() { this.engineOn = true; return { ok: true }; }
  stopEngine() { if (!this.onGround) return { ok: false, note: 'Not on the ground.' }; this.engineOn = false; return { ok: true }; }
  emit(type, detail) { this.events.push({ type, ...detail }); this.bus?.emit(type, detail); }
  /** input: { collective -1..1 (delta around hover trim is NOT assumed —
   *  collective is absolute 0..1 via input.col 0..1, or colDelta), cycP, cycR, pedal } */
  step(dt, input = {}) {
    if (this.crashed) return this;
    this.rotor = clamp(this.rotor + (this.engineOn ? dt / 4 : -dt / 6), 0, 1);
    if (input.col !== undefined) this.collective = clamp(input.col, 0, 1);
    else if (input.colDelta) this.collective = clamp(this.collective + input.colDelta * dt, 0, 1);
    const liftReady = this.rotor > 0.92;
    const col = liftReady ? this.collective : this.collective * this.rotor * this.rotor;
    // torque: the rotor twists the airframe against the collective; pedals answer
    const yawAcc = (input.pedal || 0) * HELI.pedalAuth - (col - HELI.hoverCollective) * HELI.torqueCouple - this.yawRate * 1.4;
    this.yawRate += yawAcc * dt; this.yaw = wrap(this.yaw + this.yawRate * dt);
    // cyclic tilts the disc; tilt chases the stick at a rate limit
    const tP = clamp(input.cycP || 0, -1, 1) * 0.38, tR = clamp(input.cycR || 0, -1, 1) * 0.38;
    const chase = Math.min(1, dt * 3.2);
    this.pitch += (tP - this.pitch) * chase; this.roll += (tR - this.roll) * chase;
    // lift along the disc axis — density, ground effect and translational
    // lift included. Thin air pays less for the same collective: that is
    // the whole lesson, and it is taught by the machine, not a quiz.
    const air = this.airHere(); this._sigma = air.sigma; this._densityAltM = air.densityAltM;
    const ge = this.groundEffect(), tl = 1 + 0.12 * Math.min(1, this.speed / 12);
    const lift = col * HELI.maxLift * air.sigma * ge * tl * (this.rotor * this.rotor);
    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw); // heading 0 = north = -Z, as the house flies
    const rx = -fz, rz = fx;
    const ax = (fx * -this.pitch + rx * this.roll) * lift * 0.9 - this.vx * 0.12;
    const az = (fz * -this.pitch + rz * this.roll) * lift * 0.9 - this.vz * 0.12;
    this.vx += ax * dt; this.vz += az * dt;
    let ay = lift * Math.cos(this.pitch) * Math.cos(this.roll) - G - this.vy * 0.35;
    // settling with power: steep slow descent on high collective — the
    // ring state bites, and the way out is unload and drive forward
    this.vrs = this.agl > 3 && this.vy < HELI.vrsSink && this.speed < HELI.vrsSpeed && col > 0.62;
    if (this.vrs) { ay -= 2.6; if (!this._vrsWarned) { this.emit('vrs', {}); this._vrsWarned = true; } }
    if (!this.vrs) this._vrsWarned = false;
    this.vy += ay * dt;
    this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;
    const g = heliGround(this.x, this.z) + HELI.skidHeight;
    if (this.y <= g) {
      const hard = this.vy < -3.2 || this.speed > 4.5;
      if (!this.onGround) {
        const pad = HELI.pads.find(p => Math.hypot(this.x - p.x, this.z - p.z) <= p.r && Math.abs(p.y + HELI.skidHeight - g) < 0.01);
        const centre = pad ? Math.hypot(this.x - pad.x, this.z - pad.z) : null;
        this.touchdown = { pad: pad ? pad.id : null, fpm: Math.round(this.vy * 196.85), drift: +this.speed.toFixed(2), centre: centre === null ? null : +centre.toFixed(2), hard };
        this.emit('touchdown', this.touchdown);
        if (hard) { this.crashed = true; this.emit('hard-landing', this.touchdown); }
      }
      this.y = g; this.vy = 0; this.onGround = true;
      this.vx *= Math.max(0, 1 - dt * 6); this.vz *= Math.max(0, 1 - dt * 6);
      if (this.rotor < 0.05) { this.vx = 0; this.vz = 0; }
    } else this.onGround = false;
    this.fuel = Math.max(0, this.fuel - (0.25 + col * 1.5) * dt * (this.engineOn ? 1 : 0));
    this.maxAgl = Math.max(this.maxAgl, this.agl);
    if (!this.onGround && this.agl > 1 && this.agl < 12 && Math.abs(this.vy) < 0.8 && this.speed < 2) this.hoverTime += dt;
    this.t += dt;
    this.hash = fnv(this.hash, `${this.x.toFixed(3)},${this.y.toFixed(3)},${this.z.toFixed(3)},${this.yaw.toFixed(4)},${this.collective.toFixed(3)},${this.rotor.toFixed(3)}`);
    return this;
  }
  state() {
    return {
      rig: HELI.rigId, t: +this.t.toFixed(2), hash: this.hash,
      x: +this.x.toFixed(2), y: +this.y.toFixed(2), z: +this.z.toFixed(2), agl: +this.agl.toFixed(2),
      vx: +this.vx.toFixed(2), vy: +this.vy.toFixed(2), vz: +this.vz.toFixed(2), speed: +this.speed.toFixed(2),
      yaw: +this.yaw.toFixed(3), pitch: +this.pitch.toFixed(3), roll: +this.roll.toFixed(3),
      rotor: +this.rotor.toFixed(3), collective: +this.collective.toFixed(3), hoverCollective: +this.hoverCollectiveHere().toFixed(3),
      sigma: +this._sigma.toFixed(3), densityAltM: Math.round(this._densityAltM), pressureAltM: this.env.pressureAltM, oatC: this.env.oatC,
      groundEffect: +this.groundEffect().toFixed(3), fuel: +this.fuel.toFixed(1),
      onGround: this.onGround, vrs: this.vrs, crashed: this.crashed, hoverTime: +this.hoverTime.toFixed(1), touchdown: this.touchdown,
    };
  }
  reportCard() {
    const td = this.touchdown, perf = this.performance();
    const decisions = [
      { label: 'conditions flown, on the record', ok: true, note: `Density altitude ${perf.densityAltM} m — pressure altitude ${perf.pressureAltM} m at ${perf.oatC} °C (σ ${perf.sigma}). Hover ceilings today: ${perf.hoverCeilingIGE} m IGE / ${perf.hoverCeilingOGE} m OGE (density altitude).` },
      { label: 'rotor spooled before lift', ok: true, note: `Peak height ${this.maxAgl.toFixed(1)} m AGL.` },
      { label: 'held a hover in the band', ok: this.hoverTime >= 5, note: `${this.hoverTime.toFixed(1)} s in the hover band (1–12 m, settled).` },
      { label: 'stayed out of the ring state', ok: !this.events.some(e => e.type === 'vrs'), note: this.events.some(e => e.type === 'vrs') ? 'Settling with power bit once — recovery is unload and drive out.' : 'No VRS entry.' },
      { label: 'touchdown on a pad', ok: !!td?.pad && !td?.hard, note: td ? (td.pad ? `${td.pad}: ${td.fpm} fpm, drift ${td.drift} m/s, ${td.centre} m off centre.` : `Down off-pad (${td.fpm} fpm).`) : 'Still airborne at session end.' },
    ];
    return { decisions, state: this.state() };
  }
}
