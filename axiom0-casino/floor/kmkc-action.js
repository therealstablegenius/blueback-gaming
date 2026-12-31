// KMKC — the walkaround and the tower as ACTION sims (Grade 1),
// replacing the walkaround/ATC decks in simkit-aviation.js and the
// scenario layer in kmkc-scenarios.js as the primary experience.
// The walkaround is walked: you move around the Skylark and work each
// station with your hands — open the cowl, drain the sump, crouch at the
// tire — and the findings are in the world to be found, not in a list of
// answers. The tower is worked: traffic arrives, and you vector it home
// with headings, altitudes and speeds. Fictional field, fictional traffic;
// a game, not flight training.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const fnv = (h, str) => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => { let x = seed >>> 0 || 1; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); };
export const KMKC_DISCLAIMER = 'Fictional airfield simulator. Checks, calls and clearances are invented for the game; no real procedures, limits or instruction are given or implied.';

// ---------------------------------------------------------------------------
// WALKAROUND — stations around the aircraft, each with its action and its
// duration. Findings: a nest in the cowl (only if you open it), a soft
// tire (only at the tire, crouched), water in the fuel (only if you drain
// and look). What you find, you act on: clear it, pump it, drain it
// again. Depart with a critical finding open and the runup tells you.
// ---------------------------------------------------------------------------
export const STATIONS = Object.freeze([
  Object.freeze({ id: 'prop', name: 'Prop & spinner', x: 0, z: -6, action: 'work the prop through', secs: 2 }),
  Object.freeze({ id: 'cowl', name: 'Cowl — open her up', x: 2.5, z: -4, action: 'open the cowl', secs: 3, finding: 'nest', findingText: 'A bird\u2019s nest packed against the baffling.' }),
  Object.freeze({ id: 'wing-l', name: 'Left wing & surfaces', x: -6, z: 0, action: 'walk the surfaces', secs: 3 }),
  Object.freeze({ id: 'tire', name: 'Left tire — crouch', x: -2, z: 2, action: 'crouch and thumb the tire', secs: 2, finding: 'soft-tire', findingText: 'The left tire is soft — she\u2019d pull on the roll.' }),
  Object.freeze({ id: 'sump', name: 'Fuel sump — drain', x: 3, z: 3, action: 'drain the sump', secs: 3, finding: 'water', findingText: 'Water beads in the sample. Drain her again.' }),
  Object.freeze({ id: 'tail', name: 'Tail & rudder', x: 0, z: 7, action: 'work the rudder', secs: 2 }),
]);
export class WalkaroundSim {
  constructor() {
    this.t = 0; this.hash = 2166136261;
    this.x = 0; this.z = -10; this.working = null; this.workT = 0;
    this.done = new Set(); this.found = new Set(); this.cleared = new Set();
    this.departed = false; this.runup = null;
  }
  get near() { return STATIONS.find(s => Math.hypot(this.x - s.x, this.z - s.z) <= 2.2) || null; }
  step(dt, input = {}) {
    this.t += dt;
    if (!this.working) {
      this.x = clamp(this.x + clamp(input.x || 0, -1, 1) * 3.4 * dt, -10, 10);
      this.z = clamp(this.z + clamp(input.z || 0, -1, 1) * 3.4 * dt, -12, 11);
    } else {
      this.workT += dt;
      const st = STATIONS.find(s => s.id === this.working);
      if (this.workT >= st.secs) {
        this.done.add(st.id);
        if (st.finding && !this.cleared.has(st.finding)) this.found.add(st.finding);
        this.working = null; this.workT = 0;
      }
    }
    this.hash = fnv(this.hash, `${this.x.toFixed(2)},${this.z.toFixed(2)},${[...this.done].join('/')},${[...this.cleared].join('/')}`);
    return this;
  }
  work() {
    const st = this.near;
    if (!st) return { ok: false, note: 'Walk to a station first.' };
    if (this.done.has(st.id) && !st.finding) return { ok: false, note: 'Done already.' };
    this.working = st.id; this.workT = 0;
    return { ok: true, station: st.id, action: st.action };
  }
  /** Act on a found problem, at its station: clear the nest, pump the
   *  tire, drain the sump again. */
  remedy() {
    const st = this.near;
    if (!st?.finding || !this.found.has(st.finding) || this.cleared.has(st.finding)) return { ok: false, note: 'Nothing here waits on you.' };
    this.cleared.add(st.finding); this.found.delete(st.finding);
    if (st.finding === 'water') this.done.delete('sump'); // draining again is the remedy — the station reopens
    return { ok: true, cleared: st.finding };
  }
  depart() {
    this.departed = true;
    const open = STATIONS.filter(s => s.finding && this.found.has(s.finding)).map(s => s.finding);
    const missed = STATIONS.filter(s => s.finding && !this.done.has(s.id)).map(s => s.finding);
    this.runup = open.length || missed.length
      ? { rough: true, note: `The runup runs rough — ${[...open, ...missed].join(', ')} never got handled. She stays on the ground.` }
      : { rough: false, note: 'Runup clean. She\u2019s yours.' };
    return { ok: !this.runup.rough, ...this.runup };
  }
  reportCard() {
    return { decisions: [
      { label: 'every station worked', ok: this.done.size >= STATIONS.length, note: `${this.done.size} of ${STATIONS.length} stations.` },
      { label: 'findings handled', ok: this.cleared.size >= 2 && !this.found.size, note: `Cleared: ${[...this.cleared].join(', ') || 'none'}; open: ${[...this.found].join(', ') || 'none'}.` },
      { label: 'runup', ok: this.runup ? !this.runup.rough : false, note: this.runup?.note || 'Never called for the runup.' },
    ], state: { t: +this.t.toFixed(1), hash: this.hash, done: [...this.done], cleared: [...this.cleared] } };
  }
}

// ---------------------------------------------------------------------------
// TOWER — KMKC arrivals on a radar scope. Select a callsign, give it a
// heading, an altitude, a speed — fly your traffic down the funnel and
// across the threshold. Separation is 3 km at the same altitude; the
// scope keeps score the way the sky would.
// ---------------------------------------------------------------------------
export const TOWER = Object.freeze({ sepKm: 3, threshold: Object.freeze({ x: 0, z: -46 }), landWindow: Object.freeze({ alt: 90, spd: 34 }) }); // scope unit = 100 m; alt in metres
export class TowerSim {
  constructor({ seed = 11, goal = 4 } = {}) {
    this.r = rng(seed); this.t = 0; this.hash = 2166136261;
    this.traffic = []; this.landed = 0; this.violations = 0; this.goal = goal; this.spawned = 0; this.nextAt = 0;
    this._violating = false;
  }
  spawn() {
    const side = this.r() < 0.5 ? -1 : 1;
    const a = { cs: 'BLUE ' + (20 + (++this.spawned)), x: side * (26 + this.r() * 10), z: 34 + this.r() * 12, hdg: side < 0 ? 2.6 : -2.6, alt: 900 + this.r() * 500, spd: 62, cmdHdg: null, cmdAlt: null, cmdSpd: null, landed: false };
    this.traffic.push(a); return a;
  }
  vector(cs, { hdg, alt, spd } = {}) {
    const a = this.traffic.find(t => t.cs === cs && !t.landed);
    if (!a) return { ok: false, note: 'No such traffic.' };
    if (hdg !== undefined) a.cmdHdg = hdg;
    if (alt !== undefined) a.cmdAlt = clamp(alt, 0, 1600);
    if (spd !== undefined) a.cmdSpd = clamp(spd, 26, 80);
    return { ok: true, cs };
  }
  step(dt) {
    this.t += dt;
    if (this.spawned < this.goal + 2 && this.t >= this.nextAt) { this.spawn(); this.nextAt = this.t + 14; }
    for (const a of this.traffic) {
      if (a.landed) continue;
      if (a.cmdHdg !== null) { const d = wrap(a.cmdHdg - a.hdg); a.hdg += clamp(d, -0.5 * dt, 0.5 * dt); if (Math.abs(d) < 0.02) a.cmdHdg = null; }
      if (a.cmdAlt !== null) { a.alt += clamp(a.cmdAlt - a.alt, -22 * dt, 22 * dt); if (Math.abs(a.cmdAlt - a.alt) < 2) a.cmdAlt = null; }
      if (a.cmdSpd !== null) { a.spd += clamp(a.cmdSpd - a.spd, -6 * dt, 6 * dt); if (Math.abs(a.cmdSpd - a.spd) < 0.5) a.cmdSpd = null; }
      a.x += Math.sin(a.hdg) * a.spd * dt / 100; a.z += -Math.cos(a.hdg) * a.spd * dt / 100; // scope units: 1 = 100 m
      const dThresh = Math.hypot(a.x - TOWER.threshold.x, a.z - TOWER.threshold.z);
      if (dThresh < 1.6) {
        if (a.alt <= TOWER.landWindow.alt && a.spd <= TOWER.landWindow.spd) { a.landed = true; this.landed++; }
        else if (a.alt < 140) { a.landed = true; this.violations++; a.hard = true; } // came across fast and struck in
      }
      if (Math.abs(a.x) > 60 || Math.abs(a.z) > 60) { a.landed = true; a.lost = true; }
    }
    let violating = false;
    const live = this.traffic.filter(a => !a.landed);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const dKm = Math.hypot(live[i].x - live[j].x, live[i].z - live[j].z) * 0.1; // scope unit = 100 m
      if (dKm < TOWER.sepKm && Math.abs(live[i].alt - live[j].alt) < 300) violating = true;
    }
    if (violating && !this._violating) this.violations++;
    this._violating = violating;
    this.hash = fnv(this.hash, `${this.t.toFixed(2)},${this.landed},${this.violations},${live.map(a => a.cs + a.x.toFixed(1)).join('/')}`);
    return this;
  }
  get done() { return this.landed + this.traffic.filter(a => a.lost || a.hard).length >= this.goal && this.traffic.every(a => a.landed); }
  reportCard() {
    return { decisions: [
      { label: 'traffic home', ok: this.landed >= this.goal, note: `${this.landed} landed of ${this.goal} wanted.` },
      { label: 'separation kept', ok: this.violations === 0, note: `${this.violations} violation event(s).` },
    ], landed: this.landed, violations: this.violations, state: { t: +this.t.toFixed(1), hash: this.hash, traffic: this.traffic.map(a => ({ cs: a.cs, x: +a.x.toFixed(1), z: +a.z.toFixed(1), alt: Math.round(a.alt), spd: Math.round(a.spd), landed: a.landed })) } };
  }
}
