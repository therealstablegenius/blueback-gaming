/**
 * PACE — eases the drawing resolution down on a device that runs slow, and back up when there is room. It drives the
 * AXIOM frame-time governor (engine/axiom/src/quality.js, shipped alone as axiom-quality.js). It only decides how many
 * pixels are drawn: the canvas, HUD and buttons keep their size, and it never sees the game's clock, rules or random numbers.
 *  - A device that keeps up is never changed. The line is 15% past PACE.fps, about 28 frames a second, so screens held to
 *    30 (low-power mode) are left alone.
 *  - It climbs back only if the frame time, scaled up by the pixels it would add, still fits. That is the worst case, so
 *    the picture does not pump. When that never fits it may try once after a long calm spell; if that fails, never again.
 *  - If the lowest step hardly helps, the slowness is not in the drawing: full resolution returns and it stops.
 */
export const PACE = Object.freeze({ fps: 32, floor: 0.75, settle: 2000, judge: 4000, gain: 0.9, guess: 30000 }); // milliseconds, except fps, floor (share of full resolution) and gain

/** full: the game's own pixel ratio. apply(ratio) changes it. */
export function createPace({ QualityGovernor, full, apply }) {
  let ratio = full, stopped = null, slowAt = 0, atFloor = 0, guess = 0; // guess: 0 not tried, 1 being tried, 2 failed
  class Governor extends QualityGovernor {
    lower() {
      if (guess === 1 && this.clock - this.lastRaise < 5000) guess = 2;
      if (this.scale >= 1) slowAt = this.ema;
      if (this.scale > PACE.floor) super.lower(); else this.slow = 0;
      this.scale = Math.max(PACE.floor, this.scale);
    }
    raise() {
      const line = this.budget * 1.15, up = Math.min(1, this.scale / 0.9) / this.scale;
      if (this.ema * up * up > line * 0.97) { if (guess === 2 || this.calm < PACE.guess) return; guess = 1; }
      super.raise();
    }
  }
  const governor = new Governor({ targetFps: PACE.fps, tier: 'low' }); // no tier below low, so only the resolution moves
  const settle = () => { governor.hold = Math.max(governor.hold, PACE.settle); governor.ema = null; governor.slow = 0; };
  const set = (r) => { if (Math.abs(r - ratio) > 1e-3) { apply(r); ratio = r; } };
  const stop = (why) => { stopped = why; set(full); };
  settle();
  return {
    get ratio() { return ratio; }, get stopped() { return stopped; },
    /** ms: real time since the last frame. playing: false in menus, loading and cards. Call just before drawing: a change clears the canvas. */
    frame(ms, playing = true) {
      if (stopped) return;
      if (!playing || !(ms > 0) || ms > 500) { settle(); return; } // not a sign of a slow device, and the next frames may still be catching up
      governor.sample(ms); set(full * governor.scale);
      if (governor.scale > PACE.floor) { atFloor = 0; return; }
      if (governor.ema === null || atFloor < 0 || (atFloor += ms) < PACE.judge) return;
      if (governor.ema > slowAt * PACE.gain) stop('no gain'); else atFloor = -1; // it helped, so it stays
    },
    stop,
  };
}
