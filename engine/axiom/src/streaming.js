/**
 * Distance-based world streaming. Engine-agnostic: the game supplies load(cell, signal) and unload(handle).
 * Cells load inside `radius` and unload outside `radius * keep`, so walking along a border never thrashes.
 */
export class WorldStreamer {
  constructor({ cells, load, unload, radius = 100, keep = 1.25, concurrency = 3, lookAhead = 1.5, onError = console.error, retryMs = 4000, now = () => performance.now() }) {
    Object.assign(this, { load, unload, radius, keep, concurrency, lookAhead, onError, retryMs, now });
    this.cells = cells.map((c) => ({ size: 0, ...c, state: 'idle', handle: null, retryAt: 0 }));
    this.active = 0; this.stopped = false;
  }
  #distance(c, x, z) { return Math.max(0, Math.hypot(c.x - x, c.z - z) - c.size); }
  /** Call each frame, or a few times a second, with the viewer position and velocity (m, m/s). */
  update(x, z, vx = 0, vz = 0) {
    if (this.stopped) return;
    this.at = [x, z, vx, vz];
    const ax = x + vx * this.lookAhead, az = z + vz * this.lookAhead, wanted = [];
    for (const c of this.cells) {
      const here = this.#distance(c, x, z), ahead = this.#distance(c, ax, az), d = Math.min(here, ahead);
      if (c.state === 'ready' && d > this.radius * this.keep) { this.unload(c.handle, c); c.handle = null; c.state = 'idle'; }
      else if (c.state === 'loading' && d > this.radius * this.keep) c.abort.abort();
      else if (c.state === 'idle' && d <= this.radius && this.now() >= c.retryAt) wanted.push([here * .5 + ahead * .5, c]);
    }
    wanted.sort((a, b) => a[0] - b[0]);
    for (const [, c] of wanted) { if (this.active >= this.concurrency) break; this.#start(c); }
  }
  async #start(c) {
    c.state = 'loading'; c.abort = new AbortController(); this.active++;
    const signal = c.abort.signal;
    try {
      const h = await this.load(c, signal);
      if (signal.aborted) { this.unload(h, c); c.state = 'idle'; }
      else { c.handle = h; c.state = 'ready'; }
    } catch (e) {
      c.state = 'idle';
      if (!signal.aborted) { c.retryAt = this.now() + this.retryMs; this.onError(e, c); }
    } finally { this.active--; }
    if (this.at && !this.stopped) this.update(...this.at);
  }
  counts() { const n = { idle: 0, loading: 0, ready: 0 }; for (const c of this.cells) n[c.state]++; return n; }
  /** True when every cell in range is loaded; use it for loading screens and screenshot tests. */
  settled() { return !this.stopped && this.active === 0 && !!this.at && this.cells.every((c) => c.state === 'ready' || this.#distance(c, this.at[0], this.at[1]) > this.radius); }
  dispose() { if (this.stopped) return; this.stopped = true; for (const c of this.cells) { if (c.state === 'loading') c.abort.abort(); if (c.state === 'ready') { this.unload(c.handle, c); c.handle = null; c.state = 'idle'; } } }
}
