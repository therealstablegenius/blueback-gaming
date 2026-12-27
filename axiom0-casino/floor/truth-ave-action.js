// TRUTH AVE — the drills as ACTION sims (Grade 1), replacing the Q&A
// decks in truth-ave-drills.js. No questions: you cross the street, and
// you drive the underpass. Both run on fixed steps with input logs that
// replay to the same hash, and both grade what your hands did.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fnv = (h, str) => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => { let x = seed >>> 0 || 1; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); };

// ---------------------------------------------------------------------------
// PEDESTRIAN — Troost Ave at E 33rd St. Four lanes of traffic, gaps that
// open and close. You walk. Getting hit ends the drill; near misses are
// counted, not forgiven.
// ---------------------------------------------------------------------------
export const CROSSING = Object.freeze({ lanes: [-7.5, -2.5, 2.5, 7.5], laneDir: [1, 1, -1, -1], laneSpeed: [9, 11, 10, 12], width: 44, walkSpeed: 1.5 });
export class CrossingSim {
  constructor({ seed = 33 } = {}) {
    this.r = rng(seed); this.t = 0; this.hash = 2166136261;
    this.px = 0; this.pz = -11;               // near curb at z=-11, far curb z=+11
    this.cars = [];
    for (let l = 0; l < 4; l++) { let x = -CROSSING.width / 2 + this.r() * 10; for (let k = 0; k < 4; k++) { this.cars.push({ lane: l, x, len: 4.4 }); x += 11 + this.r() * 9; } }
    this.state = 'walking'; this.nearMisses = 0;
  }
  step(dt, input = {}) {
    if (this.state !== 'walking') return this;
    this.t += dt;
    const vx = clamp(input.x || 0, -1, 1) * CROSSING.walkSpeed, vz = clamp(input.z || 0, -1, 1) * CROSSING.walkSpeed;
    this.px = clamp(this.px + vx * dt, -CROSSING.width / 2, CROSSING.width / 2);
    this.pz = clamp(this.pz + vz * dt, -11.5, 11.5);
    for (const c of this.cars) {
      c.x += CROSSING.laneDir[c.lane] * CROSSING.laneSpeed[c.lane] * dt;
      if (c.x > CROSSING.width / 2 + 6) c.x = -CROSSING.width / 2 - 6;
      if (c.x < -CROSSING.width / 2 - 6) c.x = CROSSING.width / 2 + 6;
      const dz = Math.abs(this.pz - CROSSING.lanes[c.lane]), dx = Math.abs(this.px - c.x);
      if (dz < 1.1 && dx < c.len / 2 + 0.35) { this.state = 'hit'; }
      else if (dz < 1.6 && dx < c.len / 2 + 1.6 && !c.nearCounted) { c.nearCounted = true; this.nearMisses++; }
      if (dx > 7) c.nearCounted = false;
    }
    if (this.pz >= 11) this.state = 'across';
    this.hash = fnv(this.hash, `${this.px.toFixed(3)},${this.pz.toFixed(3)},${this.t.toFixed(2)}`);
    return this;
  }
  score() {
    if (this.state === 'hit') return 0;
    if (this.state !== 'across') return null;
    return Math.max(20, Math.round(100 - this.t * 1.2 - this.nearMisses * 9));
  }
  reportCard() {
    return { decisions: [
      { label: 'read the gaps', ok: this.state === 'across', note: this.state === 'across' ? `Across in ${this.t.toFixed(1)} s.` : this.state === 'hit' ? 'The street won this one. Watch the far lane first.' : 'Still in the street.' },
      { label: 'kept clear of the metal', ok: this.nearMisses <= 2, note: `${this.nearMisses} near miss(es).` },
    ], score: this.score(), state: { px: +this.px.toFixed(2), pz: +this.pz.toFixed(2), cars: this.cars.map(c => ({ lane: c.lane, x: +c.x.toFixed(1) })), state: this.state, hash: this.hash } };
  }
}

// ---------------------------------------------------------------------------
// LOW BRIDGE — the Independence Ave underpass. You stack the load (an
// action: every crate you add is height you carry), then you drive her
// through. Too tall strikes the bridge; too wide a line scrapes the wall.
// ---------------------------------------------------------------------------
export const UNDERPASS = Object.freeze({ clearanceM: 3.35, truckM: 2.9, crateM: 0.28, maxCrates: 4, bridgeZ: 0, bridgeHalf: 3.2, wallX: 4.1 });
export class UnderpassSim {
  constructor() {
    this.t = 0; this.hash = 2166136261; this.crates = 0;
    this.x = 0; this.z = 42; this.yaw = Math.PI; this.speed = 0; this.steer = 0; // facing -z, toward the bridge
    this.state = 'loading'; this.strike = false; this.scrapes = 0; this._inBridge = false;
  }
  get loadHeight() { return UNDERPASS.truckM + this.crates * UNDERPASS.crateM; }
  stack(n = 1) { if (this.state !== 'loading') return { ok: false, note: 'Loading happens before you roll.' }; this.crates = clamp(this.crates + n, 0, UNDERPASS.maxCrates); return { ok: true, crates: this.crates, height: +this.loadHeight.toFixed(2) }; }
  unstack() { if (this.state !== 'loading') return { ok: false }; this.crates = clamp(this.crates - 1, 0, UNDERPASS.maxCrates); return { ok: true, crates: this.crates }; }
  roll() { if (this.state === 'loading') this.state = 'driving'; return { ok: true }; }
  step(dt, input = {}) {
    if (this.state !== 'driving') return this;
    this.t += dt;
    const cmd = clamp(input.throttle || 0, -1, 1);
    this.speed = clamp(this.speed + cmd * 2.2 * dt - this.speed * 0.25 * dt, -2, 9);
    this.steer += (clamp(input.steer || 0, -1, 1) * 0.4 - this.steer) * Math.min(1, dt * 6);
    this.yaw += Math.tan(this.steer) * this.speed / 4.2 * dt;
    this.x += Math.sin(this.yaw) * this.speed * dt; this.z += Math.cos(this.yaw) * this.speed * dt;
    const inB = Math.abs(this.z - UNDERPASS.bridgeZ) < UNDERPASS.bridgeHalf;
    if (inB && !this._inBridge) {
      this._inBridge = true;
      if (this.loadHeight > UNDERPASS.clearanceM) { this.strike = true; this.state = 'struck'; this.speed = 0; }
    }
    if (!inB) this._inBridge = false;
    if (inB && Math.abs(this.x) > UNDERPASS.wallX) { this.scrapes++; this.x = Math.sign(this.x) * UNDERPASS.wallX; this.speed *= 0.6; }
    if (this.z < -30 && !this.strike) this.state = 'through';
    if (Math.abs(this.x) > 14 || this.z > 60) { this.state = 'lost'; }
    this.hash = fnv(this.hash, `${this.x.toFixed(3)},${this.z.toFixed(3)},${this.yaw.toFixed(3)},${this.speed.toFixed(2)},${this.crates}`);
    return this;
  }
  score() {
    if (this.strike) return 0;
    if (this.state !== 'through') return null;
    return Math.max(15, Math.round(100 - this.scrapes * 18 - this.t * 0.7 + this.crates * 4)); // carrying more, clean, pays more
  }
  reportCard() {
    return { decisions: [
      { label: 'judged the stack', ok: !this.strike, note: this.strike ? `${this.loadHeight.toFixed(2)} m of truck against ${UNDERPASS.clearanceM} m of bridge. The bridge does not move.` : `Load height ${this.loadHeight.toFixed(2)} m against ${UNDERPASS.clearanceM} m of clearance.` },
      { label: 'held the line', ok: this.scrapes === 0, note: `${this.scrapes} wall scrape(s).` },
      { label: 'through', ok: this.state === 'through', note: this.state === 'through' ? `Through in ${this.t.toFixed(1)} s.` : 'Not through yet.' },
    ], score: this.score(), state: { x: +this.x.toFixed(2), z: +this.z.toFixed(2), speed: +this.speed.toFixed(2), crates: this.crates, state: this.state, hash: this.hash } };
  }
}
