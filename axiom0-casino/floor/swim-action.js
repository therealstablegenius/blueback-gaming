// THE REC ON SWOPE — the deck as an ACTION sim (Grade 1), replacing the
// swim scenario deck as the primary experience. The five-point safety
// checklist is not answered, it is WORKED: walk to the gate and latch it,
// kneel at the edge and test the water, go to the office phone and call
// for cover, climb the chair, pick up the ring and hang it ready. Only
// then does the session open. Then the deck is yours to watch: swimmers
// move, one of them will tire, and spotting is a thing you do with your
// feet and your eyes — get to the rail nearest them and call it. The
// rescue is a throw you aim. A missed critical still ends the session on
// the deck, credited as a save — the lab's own framing, now in actions.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fnv = (h, str) => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => { let x = seed >>> 0 || 1; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); };

export const DECK = Object.freeze({
  points: Object.freeze({
    gate: Object.freeze({ id: 'gate', name: 'Latch the gate', x: -14, z: -8, secs: 1.5, critical: true }),
    water: Object.freeze({ id: 'water', name: 'Test the water at the edge', x: 0, z: -8, secs: 2, critical: false }),
    office: Object.freeze({ id: 'office', name: 'Call the office for cover', x: 14, z: -8, secs: 3, critical: true }),
    chair: Object.freeze({ id: 'chair', name: 'Take the chair', x: 10, z: 0, secs: 2, critical: true }),
    ring: Object.freeze({ id: 'ring', name: 'Hang the ring ready', x: -10, z: 0, secs: 1.5, critical: false }),
  }),
  pool: Object.freeze({ x: 0, z: 4, w: 26, d: 10 }),
});
export class DeckSim {
  constructor({ seed = 21, swimmers = 6 } = {}) {
    this.r = rng(seed); this.t = 0; this.hash = 2166136261;
    this.x = 0; this.z = -10; this.working = null; this.workT = 0;
    this.checks = new Set(); this.open = false; this.ended = null;
    this.swimmers = Array.from({ length: swimmers }, (_, i) => ({ id: i, x: -10 + i * 4, z: DECK.pool.z + (this.r() - 0.5) * 6, ph: this.r() * 6.28, sp: 0.5 + this.r() * 0.5, tired: false }));
    this.distressAt = 26 + this.r() * 10; this.distressed = null; this.spotLatency = null; this.rescued = false; this.thrown = null;
  }
  get nearPoint() { return Object.values(DECK.points).find(p => Math.hypot(this.x - p.x, this.z - p.z) <= 2.0) || null; }
  step(dt, input = {}) {
    this.t += dt;
    if (!this.working) {
      this.x = clamp(this.x + clamp(input.x || 0, -1, 1) * 4.2 * dt, -16, 16);
      this.z = clamp(this.z + clamp(input.z || 0, -1, 1) * 4.2 * dt, -11, 2);
    } else {
      this.workT += dt;
      const p = DECK.points[this.working];
      if (this.workT >= p.secs) { this.checks.add(p.id); this.working = null; this.workT = 0; if (this.checks.size >= 5) this.open = true; }
    }
    if (this.open && !this.ended) {
      for (const s of this.swimmers) { s.ph += dt * s.sp; s.x += Math.sin(s.ph) * dt * 1.1; s.z += Math.cos(s.ph * 0.7) * dt * 0.5; s.x = clamp(s.x, -DECK.pool.w / 2, DECK.pool.w / 2); s.z = clamp(s.z, DECK.pool.z - DECK.pool.d / 2, DECK.pool.z + DECK.pool.d / 2); }
      if (!this.distressed && this.t >= this.distressAt) { this.distressed = this.swimmers[Math.floor(this.r() * this.swimmers.length)]; this.distressed.tired = true; this.distressT = this.t; }
      if (this.distressed && !this.rescued && this.t - this.distressT > 30) this.ended = 'too-late';
    }
    this.hash = fnv(this.hash, `${this.x.toFixed(2)},${this.z.toFixed(2)},${[...this.checks].join('/')},${this.open},${this.distressed?.id ?? '-'}`);
    return this;
  }
  work() {
    const p = this.nearPoint;
    if (!p) return { ok: false, note: 'Walk to a checklist point first.' };
    if (this.checks.has(p.id)) return { ok: false, note: 'Done.' };
    this.working = p.id; this.workT = 0;
    return { ok: true, point: p.id, action: p.name };
  }
  /** Try to open the session early: the critical checks are not a
   *  formality — missing one ends the session on the deck, as a save. */
  openSession() {
    const missing = Object.values(DECK.points).filter(p => p.critical && !this.checks.has(p.id));
    if (missing.length) { this.ended = 'deck-save'; return { ok: false, ended: 'deck-save', note: `Session ended on the deck: ${missing.map(p => p.name).join(', ')} never got done. That is the checklist working — a save, not a failure.` }; }
    if (this.checks.size >= 5) { this.open = true; return { ok: true }; }
    return { ok: false, note: 'The non-critical points are still open — finish the list, then open.' };
  }
  spot() {
    if (!this.distressed || this.rescued) return { ok: false, note: 'Nothing to spot.' };
    const d = Math.hypot(this.x - this.distressed.x, this.z - (this.distressed.z - 7));
    if (d > 6) return { ok: false, note: 'Too far to call it — get to the rail nearest them.' };
    this.spotLatency = this.t - this.distressT;
    return { ok: true, latency: +this.spotLatency.toFixed(1) };
  }
  throwRing(aimX) {
    if (!this.distressed || this.spotLatency === null) return { ok: false, note: 'Spot them first — then throw.' };
    const err = Math.abs(aimX - this.distressed.x);
    this.thrown = { aimX, err: +err.toFixed(2) };
    if (err <= 2.2) { this.rescued = true; this.ended = 'rescued'; return { ok: true, err: this.thrown.err }; }
    return { ok: false, err: this.thrown.err, note: 'The ring lands wide — throw again.' };
  }
  reportCard() {
    return { decisions: [
      { label: 'checklist worked, not recited', ok: this.checks.size >= 5, note: `${this.checks.size} of 5 points physically done.` },
      { label: 'session opened honestly', ok: this.open || this.ended === 'deck-save', note: this.ended === 'deck-save' ? 'Ended on the deck by a missed critical — a save.' : this.open ? 'All points done; the water opened.' : 'Never opened.' },
      { label: 'the spot', ok: this.spotLatency !== null && this.spotLatency <= 12, note: this.spotLatency === null ? 'The tired swimmer was never spotted.' : `Spotted ${this.spotLatency.toFixed(1)} s after they tired.` },
      { label: 'the throw', ok: this.rescued, note: this.thrown ? `Ring error ${this.thrown.err} m.` : 'The ring never flew.' },
    ], ended: this.ended, state: { t: +this.t.toFixed(1), hash: this.hash, checks: [...this.checks], open: this.open } };
  }
}
