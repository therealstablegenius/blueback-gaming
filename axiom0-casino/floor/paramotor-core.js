/**
 * SKY RUN · powered-paraglider (paramotor) flight model and trick system.
 *  Wing: trims at 24 mph (10.8 m/s); speed bar to ~32 mph; brakes slow it to ~16 mph and stall it if you hold
 *        them deep. Bank comes from brake differential plus weight shift; turn rate from bank and speed.
 *  Polar: about 9:1 glide at trim, worse on the bar and in turns. Motor: 2-stroke, ~2.6 m/s climb at full power.
 *  Fuel: 14 L tank, 1.2 L/h idle to 4.5 L/h full — about 3 hours, so plan your stops.
 *  Air:   wind from the west with gusts; thermals over sunny fields lift you (the vario sings).
 *  Ground: foot launch (run, inflate, power up), flare to land, reserve parachute when it all goes wrong.
 * Heading convention matches the Estates jets: forward = (sin h, −cos h).
 * Aerospace kernel (Howard's HyperAerospaceCore): the airborne track is integrated by the core's RK4 solver, the
 *        1976 standard atmosphere gives the real air density and speed of sound for your height above sea level
 *        (the wing flies faster through thinner air, the motor makes less push), and the core's GNC points the
 *        route autopilot at your next stop. Built on public aerospace models; a game, not flight training.
 */
import { HyperAerospaceCore, ISA } from './aerospace-core.js';
export const KT = 1.94384, MPH = 2.23694, FT = 3.28084;
export const WING = Object.freeze({ vTrim: 10.8, vBar: 14.2, vSlow: 7.2, vStall: 6.3, sinkTrim: 1.15, climbFull: 2.6, maxBank: 0.95, tank: 14, burnIdle: 1.2, burnFull: 4.5, run: 4.6, liftOff: 8.2 });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Thermal lift (m/s) at world x, z: sun-warmed fields on a 1.6 km grid, each with its own strength and drift. */
export function thermalAt(x, z, t = 0) {
  const G = 1600, gx = Math.floor(x / G), gz = Math.floor(z / G);
  let best = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const cx = gx + i, cz = gz + j, h = Math.abs(Math.sin(cx * 12.9898 + cz * 78.233) * 43758.5453) % 1;
    if (h < 0.55) continue;
    const ox = (cx + 0.5) * G + Math.sin(h * 40 + t * 0.002) * 300, oz = (cz + 0.5) * G + Math.cos(h * 33) * 300;
    const d = Math.hypot(x - ox, z - oz), r = 140 + h * 160;
    if (d < r) best = Math.max(best, (0.8 + (h - 0.55) * 5) * (1 - (d / r) ** 2));
  }
  return best;
}

export class Paramotor {
  constructor(ground = () => 0, { msl0 = 244 } = {}) {
    this.ground = ground; this.msl0 = msl0;
    // the kernel: kept off the run record's walk (its scratch arrays would crowd out the mission), its Q32.32 hash goes in instead
    const aero = new HyperAerospaceCore(1 / 20); aero.mass = 115; aero.cd0 = 0; // pilot, motor and wing; the wing's own polar carries the drag
    Object.defineProperty(this, 'aero', { value: aero, enumerable: false });
    this.aeroHash = 0; this.autopilot = false; this.rho = ISA.RHO0; this.sigma = 1; this.sos = 340.3; this.tempK = ISA.T0; this.mach = 0; this.qBar = 0; this.wind = { dir: Math.PI * 1.5, ms: 3.5, gust: 0.8 }; // from the west
    this.pos = { x: 0, y: 0, z: 0 }; this.hdg = 0; this.v = 0; this.vy = 0; this.bank = 0; this.swing = 0; this.swingV = 0;
    this.throttle = 0; this.motor = true; this.rpm = 0; this.fuel = WING.tank; this.onGround = true; this.inflate = 0; this.runV = 0;
    this.trim = 0; this.crashed = false; this.landed = null; this.reserve = false; this.stall = 0; this.flareT = 0; this.t = 0; this.lift = 0;
    this.trick = null; this.collapse = 0; this.score = 0; this.combo = 1; this.lastTrickEnd = -99; this.tricksDone = [];
    this.symHeld = 0; this.surge = 0; this.wingRoll = 0; this.wingRollV = 0; this.gLoad = 1; this.glide = 9; this.aoa = 0.14; this.groundEffect = false;
    this.airData(); this.syncAero();
  }
  place(x, z, hdg) { this.pos = { x, y: this.ground(x, z), z }; this.hdg = hdg; Object.assign(this, { v: 0, vy: 0, bank: 0, onGround: true, inflate: 0, runV: 0, crashed: false, landed: null, reserve: false, stall: 0, trick: null, autopilot: false }); this.syncAero(); }
  /** Air at your height above sea level from the 1976 standard atmosphere (kernel): density, speed of sound, temperature. */
  airData() { const e = this.aero.atmo.sampleAtmosphere(this.pos.y + this.msl0); this.tempK = e[0]; this.rho = e[2]; this.sos = e[3]; this.sigma = this.rho / ISA.RHO0; this.mach = this.v / this.sos; this.qBar = 0.5 * this.rho * this.v * this.v; return this; }
  /** Indicated airspeed: what the wing feels. The trick rules are written in it, so thin air never changes them. */
  get ias() { return this.v * Math.sqrt(this.sigma); }
  /** Moves the pilot to the given velocity over the ground (x east, y up, z south) on the kernel's RK4 solver. */
  integrate(dt, vx, vy, vz) {
    const c = this.aero, s = c.state, m = c.mass, inv = 1 / dt;
    s[0] = this.pos.x; s[1] = this.pos.y + this.msl0; s[2] = this.pos.z; this.attitude(s);
    c.externalForce[0] = m * (vx - s[3]) * inv; c.externalForce[1] = m * ((vy - s[4]) * inv + ISA.G0); c.externalForce[2] = m * (vz - s[5]) * inv; // externalForce channel (2026-12-26): c.force is overwritten by the kernel's own aero total inside _evalDerivative — writing it never moved the wing
    c.torque[0] = c.torque[1] = c.torque[2] = 0; c.dt = dt; c.step();
    this.pos.x = s[0]; this.pos.y = s[1] - this.msl0; this.pos.z = s[2];
    // Preserve the legacy unsigned Q32.32 state hash without relying on the removed telemetry buffer.
    let hash = 0;
    for (let i = 0; i < c.fixedState.length; i++) hash = (hash * 31 + Number(c.fixedState[i] & 0xffffffffn)) | 0;
    this.aeroHash = hash >>> 0;
  }
  /** Keeps the kernel's state on the pilot when the game moves him directly (on the ground, placed, relaunched). */
  syncAero() { const s = this.aero.state, v = this.vel; s[0] = this.pos.x; s[1] = this.pos.y + this.msl0; s[2] = this.pos.z; s[3] = v.x; s[4] = v.y; s[5] = v.z; s[10] = s[11] = s[12] = 0; this.attitude(s); }
  /** Pilot attitude as a unit quaternion (yaw −hdg, pitch from the swing, roll from the bank; YXZ like the camera). */
  attitude(s) {
    const x = -((this.swing || 0) + (this.pitch2 || 0)) / 2, y = (-this.hdg + (this.yaw2 || 0)) / 2, z = -(this.bank + (this.roll2 || 0)) / 2;
    const c1 = Math.cos(x), s1 = Math.sin(x), c2 = Math.cos(y), s2 = Math.sin(y), c3 = Math.cos(z), s3 = Math.sin(z);
    s[6] = c1 * c2 * c3 + s1 * s2 * s3; s[7] = s1 * c2 * c3 + c1 * s2 * s3; s[8] = c1 * s2 * c3 - s1 * c2 * s3; s[9] = c1 * c2 * s3 - s1 * s2 * c3;
  }
  /** Route autopilot: the kernel's GNC steers for a waypoint (x, z); the pilot keeps the throttle and lands it himself. */
  setRoute(x, z) { this.aero.gnc.setTargetWaypoint(x, this.pos.y + this.msl0, z); this.route = { x, z }; }
  guidance() {
    const c = this.aero; c.gnc.targetPos[1] = c.state[1]; c.gnc.computeGuidance(c.state, c.mass, c.maxThrust);
    return Math.atan2(c.gnc.cmdForce[0], -c.gnc.cmdForce[2]);
  }
  get agl() { return this.pos.y - this.ground(this.pos.x, this.pos.z); }
  get gs() { const w = this.windV(); return Math.hypot(Math.sin(this.hdg) * this.v + w.x, -Math.cos(this.hdg) * this.v + w.z); }
  windV() { const g = Math.sin(this.t * 0.7) * Math.sin(this.t * 0.23 + 1) * this.wind.gust; const to = this.wind.dir + Math.PI; return { x: Math.sin(to) * (this.wind.ms + g), z: -Math.cos(to) * (this.wind.ms + g) }; }
  /** Velocity over the ground (for the Air Patrol and the camera). */
  get vel() { const w = this.windV(); return { x: Math.sin(this.hdg) * this.v + (this.onGround ? 0 : w.x), y: this.vy, z: -Math.cos(this.hdg) * this.v + (this.onGround ? 0 : w.z) }; }
  /**
   * inp: { bl, br (0..1 brakes), bar (0..1), ws (−1..1 weight shift), run (bool), thrUp, thrDown (bool) }
   */
  step(dt, inp) {
    this.t += dt;
    if (inp.thrUp) this.throttle = clamp(this.throttle + dt * 0.8, 0, 1); if (inp.thrDown) this.throttle = clamp(this.throttle - dt * 1.2, 0, 1);
    const power = this.motor && this.fuel > 0 ? this.throttle : 0;
    this.rpm += ((this.motor && this.fuel > 0 ? 2200 + power * 6200 : 0) - this.rpm) * Math.min(1, dt * 3);
    this.fuel = Math.max(0, this.fuel - (this.motor && this.rpm > 500 ? WING.burnIdle + (WING.burnFull - WING.burnIdle) * power : 0) * dt / 3600);
    if (this.crashed || this.landed) return;
    this.airData(); const k = 1 / Math.sqrt(this.sigma); // true airspeed over indicated in this air
    if (this.reserve) { const w = this.windV(); this.vy = -5.4 * k; this.v *= Math.pow(0.2, dt); this.integrate(dt, w.x * 0.6, this.vy, w.z * 0.6); this.bank *= 0.95; if (this.agl <= 0) { this.pos.y = this.ground(this.pos.x, this.pos.z); this.landed = { grade: 'UNDER THE RESERVE', fpm: 5.4 * 196.85, ok: true }; } return; }
    if (this.onGround) { const r = this.groundStep(dt, inp, power); this.syncAero(); return r; }
    // ---- flying ----
    if (this.trick) return this.trickStep(dt, inp, power);
    const sym = Math.min(inp.bl, inp.br); let diff = inp.br - inp.bl;
    // route autopilot: hands off the brakes and it banks for the kernel's waypoint; any brake or weight shift and you have it back
    if (this.autopilot && this.route && Math.abs(diff) < 0.05 && sym < 0.05 && !inp.ws) diff = clamp(wrap(this.guidance() - this.hdg) * 1.2, -0.6, 0.6);
    let vt = WING.vTrim + (WING.vBar - WING.vTrim) * inp.bar * (1 - sym) + this.trim * 1.2 - (WING.vTrim - WING.vSlow) * sym;
    if (sym > 0.9) this.stall += dt; else this.stall = Math.max(0, this.stall - dt * 2);
    if (this.collapse > 0) { this.collapse -= dt; this.stall = Math.max(this.stall, 1.3); this.bank = Math.sin(this.t * 3) * 0.6; } // a collapsed wing: falling and twisting until it reopens
    if (this.stall > 1.2) vt = 3;                                                             // full stall: the wing falls back
    // brake surge: hold the brakes past 60% for a second and let them go fast, and the wing dives ahead of you for a moment
    if (sym > 0.6) this.symHeld += dt; else { if (this.symHeld > 1 && sym < 0.2 && this.stall < 1.2) { this.surge = 1.6; this.swingV -= 0.9; } this.symHeld = sym > 0.3 ? this.symHeld : 0; }
    if (this.surge > 0) { this.surge = Math.max(0, this.surge - dt); vt += 3.2 * this.surge / 1.6; }
    this.v += (vt * k - this.v) * Math.min(1, dt * 1.4);
    const bankT = clamp(diff * 0.85 + inp.ws * 0.35, -1, 1) * WING.maxBank;
    this.bank += (bankT - this.bank) * Math.min(1, dt * 1.8);
    // two bodies on 7 m of line: the wing rolls first and the pilot swings under it, then settles
    this.wingRollV += ((bankT - this.wingRoll) * 30 - this.wingRollV * 7) * dt; this.wingRoll += this.wingRollV * dt;
    this.hdg = wrap(this.hdg + 9.81 * Math.tan(this.bank) / Math.max(4, this.v) * dt);
    // polar: worse on the bar, worse in turns; motor adds climb; thermals lift
    const sinkV = k * (WING.sinkTrim * (1 + 0.6 * ((this.v / k - WING.vTrim) / 4) ** 2) / Math.pow(Math.cos(this.bank), 1.6) + (this.stall > 1.2 ? 6 : 0));
    this.lift = thermalAt(this.pos.x, this.pos.z, this.t);
    // ground effect: under 3.5 m the wing gets about 12% more lift and 18% less induced drag
    const agl0 = this.pos.y - this.ground(this.pos.x, this.pos.z); this.groundEffect = agl0 < 3.5;
    let vyT = -sinkV * (this.groundEffect ? 0.82 : 1) + power * WING.climbFull * this.sigma * (this.v / k / WING.vTrim) + this.lift - (this.surge > 0 ? 1.4 * this.surge / 1.6 : 0);
    // the flare: full brakes close to the ground trade speed for lift and level the descent to about 0.2 m/s
    if (this.groundEffect && sym > 0.6 && this.v > WING.vSlow * 0.7 && this.stall < 1.2) vyT = Math.max(vyT, -0.2);
    this.gLoad = 1 / Math.max(0.2, Math.cos(this.bank)); this.aoa = 0.145 - inp.bar * 0.065 + sym * 0.11;
    this.vy += (vyT - this.vy) * Math.min(1, dt * 1.6);
    // pendulum: the pilot swings under the wing when the speed or power changes
    this.swingV += (-(this.swing) * 3.2 - this.swingV * 0.9 + (vt - this.v) * 0.04 + (power - 0.5) * 0.0) * dt; this.swing += this.swingV * dt;
    if (sym > 0.6) this.flareT = 1.2; else this.flareT = Math.max(0, this.flareT - dt);
    const w = this.windV();
    this.integrate(dt, Math.sin(this.hdg) * this.v + w.x, this.vy, -Math.cos(this.hdg) * this.v + w.z);
    this.glide = this.vy < -0.05 ? Math.min(99.9, this.gs / -this.vy) : 99.9;
    const gy = this.ground(this.pos.x, this.pos.z);
    if (this.pos.y <= gy) this.touchdown(gy);
  }
  groundStep(dt, inp, power) {
    // foot launch: run into the wind, the wing comes up overhead, power on, lift off
    if (inp.run) { this.runV = Math.min(WING.run + power * 3.8, this.runV + dt * 2.2); this.inflate = Math.min(1, this.inflate + dt * 0.55); }
    else { this.runV = Math.max(0, this.runV - dt * 4); this.inflate = Math.max(0, this.inflate - dt * 0.4); }
    const w = this.windV(), head = -(Math.sin(this.hdg) * w.x + -Math.cos(this.hdg) * w.z); // headwind component
    this.v = this.runV + Math.max(0, head) * this.inflate;
    const diff = inp.br - inp.bl; this.hdg = wrap(this.hdg + diff * dt * 0.8);
    this.pos.x += Math.sin(this.hdg) * this.runV * dt; this.pos.z += -Math.cos(this.hdg) * this.runV * dt; this.pos.y = this.ground(this.pos.x, this.pos.z);
    if (this.inflate >= 1 && this.v >= WING.liftOff && power > 0.35) { this.onGround = false; this.vy = 0.6; this.v = Math.max(this.v, WING.liftOff); this.pos.y += 0.3; this.landed = null; }
  }
  touchdown(gy) {
    const sink = -this.vy, gs = this.gs, flared = this.flareT > 0;
    this.pos.y = gy;
    const eff = sink * (flared ? 0.55 : 1), effGs = gs * (flared ? 0.7 : 1);
    if (this.trick) { this.crashed = true; this.landed = { grade: `CRASHED IN THE ${this.trick.def.name}`, ok: false }; this.trick = null; return; }
    if (eff < 2.2 && effGs < 9.5) this.landed = { grade: flared ? 'GREASED IT' : 'GOOD LANDING', fpm: sink * 196.85, ok: true, gs };
    else if (eff < 4.2 && effGs < 13) this.landed = { grade: 'HARD LANDING — knees hurt', fpm: sink * 196.85, ok: true, gs };
    else { this.crashed = true; this.landed = { grade: 'CRASHED', fpm: sink * 196.85, ok: false, gs }; }
    this.onGround = true; this.v = 0; this.vy = 0; this.runV = 0; this.inflate = this.landed.ok ? 1 : 0; this.bank = 0; this.autopilot = false; this.syncAero();
  }
  /** Take off again after a landing (touch-and-go or a fuel stop). */
  relaunch() { this.landed = null; this.onGround = true; this.inflate = 0; this.runV = 0; this.syncAero(); }
  deployReserve() { if (this.onGround || this.reserve || this.agl < 25) return false; this.reserve = true; this.trick = null; this.throttle = 0; return true; }

  /* ---------------- tricks ---------------- */
  startTrick(id) {
    const def = TRICKS.find((t) => t.id === id); if (!def || this.onGround || this.reserve || this.trick) return { ok: false, why: 'busy' };
    if (def.special) return { ok: false, why: 'special' };
    if (this.agl * FT < def.minFt) return { ok: false, why: `Need ${def.minFt} ft above the ground for the ${def.name}.` };
    if (this.ias < def.minV) return { ok: false, why: `Need more speed for the ${def.name} — get on the bar.` };
    this.trick = { def, t: 0, entryV: this.v, hdg0: this.hdg, risky: def.risk && (this.ias < WING.vTrim || this.throttle > 0.3) };
    return { ok: true };
  }
  trickStep(dt, inp, power) {
    const k = this.trick, d = k.def; k.t += dt; const f = Math.min(1, k.t / d.dur);
    const m = d.motion(f, k);
    this.bank = m.bank; this.roll2 = m.roll || 0; this.pitch2 = m.pitch || 0; this.yaw2 = m.yaw || 0;
    this.hdg = wrap(this.hdg + (m.turn || 0) * dt);
    this.v = k.entryV * (m.speed ?? 1); this.vy = -(d.altLoss / d.dur) * (m.sinkShape ?? 1) + power * 0.5;
    const w = this.windV();
    this.integrate(dt, Math.sin(this.hdg) * this.v + w.x, this.vy, -Math.cos(this.hdg) * this.v + w.z);
    const gy = this.ground(this.pos.x, this.pos.z);
    if (this.pos.y <= gy) { this.touchdown(gy); return; }
    if (k.risky && f > 0.5 && !k.collapsed) { k.collapsed = true; this.trick = null; this.collapse = 4; this.stall = 2; this.roll2 = this.pitch2 = this.yaw2 = 0; return { collapse: true }; }
    if (f >= 1) {
      const chain = this.t - this.lastTrickEnd < 3 ? Math.min(4, this.combo + 0.5) : 1; this.combo = chain;
      const pts = Math.round(d.points * chain); this.score += pts; this.lastTrickEnd = this.t; this.tricksDone.push(d.id);
      this.trick = null; this.roll2 = this.pitch2 = this.yaw2 = 0; this.bank *= 0.3; this.v = WING.vTrim / Math.sqrt(this.sigma); this.vy = -1;
      this.lastTrick = { name: d.name, pts, combo: chain };
    }
  }
}

const ease = (f) => f * f * (3 - 2 * f);
/** The full trick list. minFt = height above the ground you need to start it. */
export const TRICKS = Object.freeze([
  { id: 'wingover', key: '1', name: 'WINGOVER', minFt: 150, minV: 9.5, dur: 4.5, altLoss: 18, points: 50, blurb: 'Big alternating banks, the wing swinging past horizontal side to side.',
    motion: (f) => ({ bank: Math.sin(f * Math.PI * 3) * 1.35, turn: Math.sin(f * Math.PI * 3) * 0.6, speed: 1.15 }) },
  { id: 'spiral', key: '2', name: 'SPIRAL DIVE', minFt: 500, minV: 9, dur: 6, altLoss: 75, points: 80, blurb: 'Nose-down high-G spiral, the ground spinning under you.',
    motion: (f) => ({ bank: 1.25 * Math.sin(f * Math.PI), turn: 1.6 * Math.sin(f * Math.PI), speed: 1.8, pitch: -0.6 * Math.sin(f * Math.PI) }) },
  { id: 'sat', key: '3', name: 'SAT', minFt: 600, minV: 9, dur: 5, altLoss: 70, points: 120, blurb: 'Spin around a point between you and the wing — you go backward, it goes forward.',
    motion: (f) => ({ bank: 1.0, turn: 2.6, speed: 0.35, yaw: f * Math.PI * 6, roll: 0.9 }) },
  { id: 'heli', key: '4', name: 'HELICOPTER', minFt: 800, minV: 8, dur: 6, altLoss: 60, points: 150, blurb: 'The wing flies flat and backward, turning like a rotor over your head.',
    motion: (f) => ({ bank: 0.1, turn: 0.4, speed: 0.12, yaw: f * Math.PI * 4, pitch: 0.2 }) },
  { id: 'ears', key: '5', name: 'BIG EARS', minFt: 100, minV: 7, dur: 6, altLoss: 22, points: 20, blurb: 'Fold the wingtips in to come down fast in a straight line — a real descent technique.',
    motion: () => ({ bank: 0, speed: 0.9 }) },
  { id: 'bstall', key: '6', name: 'B-LINE STALL', minFt: 1000, minV: 8, dur: 5, altLoss: 45, points: 100, blurb: 'Pull the B-lines: the wing creases and you drop straight down at 9 m/s.',
    motion: (f) => ({ bank: 0, speed: 0.15, pitch: 0.25 * Math.sin(f * Math.PI) }) },
  { id: 'loop', key: '7', name: 'LOOP', minFt: 1500, minV: 10, dur: 5, altLoss: 85, points: 250, blurb: 'Over the top: you swing all the way past the wing and back around.',
    motion: (f) => ({ bank: 0, speed: 1.2, pitch: ease(f) * Math.PI * 2 }) },
  { id: 'tumble', key: '8', name: 'INFINITY TUMBLE', minFt: 1800, minV: 10.8, dur: 6, altLoss: 160, points: 400, risk: true, blurb: 'Loop after loop around the wing. Enter fast with the motor off, or the wing collapses — throw your reserve (R).',
    motion: (f) => ({ bank: 0, speed: 1.3, pitch: f * Math.PI * 6 }) },
  { id: 'footdrag', key: '9', name: 'FOOT DRAG', minFt: 0, minV: 0, special: true, points: 100, blurb: 'Skim the grass or the water: hold 9 under 4 ft for two seconds without landing.' },
  { id: 'touchgo', key: '0', name: 'TOUCH & GO', minFt: 0, minV: 0, special: true, points: 60, blurb: 'Kiss the ground running and power straight back up.' },
]);
export function trickByKey(k) { return TRICKS.find((t) => t.key === k) || null; }

/** A GPX track from [{lat, lon, ele, t}] — for any GPS app. */
export function toGPX(points, name = 'Blueback Sky Run') {
  const esc = (s) => String(s).replace(/[<&>]/g, (c) => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' }[c]));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Blueback Gaming" xmlns="http://www.topografix.com/GPX/1/1">\n<trk><name>${esc(name)}</name><trkseg>\n${points.map((p) => `<trkpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}"><ele>${p.ele.toFixed(1)}</ele><time>${new Date(p.t).toISOString()}</time></trkpt>`).join('\n')}\n</trkseg></trk>\n</gpx>\n`;
}
/** Great-circle distance in metres. */
export function haversine(a, b) { const R = 6371000, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
