// Fixed-step clock. It counts steps against total elapsed time, so how the time is split into frames
// does not change how many steps run. Catch-up is bounded; time beyond the bound is dropped and reported.
export class FixedClock {
  constructor({ hz = 60, maxCatchUpSteps = 15 } = {}) {
    if (!Number.isFinite(hz) || hz <= 0 || hz > 1000) throw new RangeError('hz must be above 0 and at most 1000');
    if (!Number.isInteger(maxCatchUpSteps) || maxCatchUpSteps < 1) throw new RangeError('maxCatchUpSteps must be a positive whole number');
    this.hz = hz; this.step = 1 / hz; this.maxCatchUpSteps = maxCatchUpSteps;
    this.tick = 0; this.elapsed = 0; this.droppedSeconds = 0;
  }
  /** Add seconds of real time. Returns the steps to run now and how far the next one has progressed (alpha, 0 to 1). */
  advance(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('advance() needs a finite number of seconds, 0 or more');
    this.elapsed += seconds;
    const due = Math.floor(this.elapsed * this.hz + 1e-6) - this.tick, steps = Math.min(due, this.maxCatchUpSteps), dropped = (due - steps) / this.hz;
    this.elapsed -= dropped; this.droppedSeconds += dropped; this.tick += steps;
    return { steps, alpha: Math.min(1, Math.max(0, this.elapsed * this.hz - this.tick)), dropped, droppedSeconds: this.droppedSeconds, tick: this.tick };
  }
}

/** Small seeded generator (mulberry32) for repeatable scenes. Not for wagering or security. */
export function seededRandom(seed) {
  if (!Number.isInteger(seed)) throw new TypeError('The seed must be a whole number');
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
