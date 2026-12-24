/**
 * I-70 PACE — keeps the drive smooth on phones and slow machines with the AXIOM frame-time governor
 * (engine/axiom/src/quality.js, shipped as axiom-quality.js). It only changes how many pixels are drawn.
 * It never touches the drive, traffic, scoring or the run record, and it leaves the choice of look to i70-kit.js.
 * A device that keeps up is never changed. Past the game's own slow line (about 28 frames a second) resolution
 * steps down, and it comes back after a calm spell. If fewer pixels do not help, the slowness is not in the
 * drawing: full resolution returns and this stops for the visit.
 */
export const PACE = Object.freeze({ fps: 32, floor: 0.75, judge: 4000, gain: 0.9 }); // the governor acts 15% past fps, so 30 fps screens are left alone

export function createPace({ QualityGovernor, full, apply }) {
  let ratio = full, average = null, slowAt = 0, atFloor = 0, off = null;
  const set = (r) => { if (Math.abs(r - ratio) > 1e-3) { ratio = r; apply(r); } };
  const governor = new QualityGovernor({ targetFps: PACE.fps, tier: 'low', onScale(scale) { // 'low' has no tier below it, so only resolution moves
    if (!slowAt) slowAt = average;
    set(Math.max(Math.min(full, PACE.floor), full * scale));
    if (scale === 1) { slowAt = 0; atFloor = 0; }
  } });
  return {
    get ratio() { return ratio; }, get off() { return off; },
    /** Real milliseconds since the last frame. Call before drawing: changing the resolution clears the picture. */
    frame(ms) {
      if (off || !(ms > 0) || ms > 500) return; // a hidden tab or one long stall is not a slow machine
      try {
        average = average === null ? ms : average + (ms - average) * 0.08;
        governor.sample(ms);
        if (governor.scale > 0.6 + 1e-3) { atFloor = 0; return; }
        if ((atFloor += ms) < PACE.judge) return;
        if (average > slowAt * PACE.gain) { off = 'no gain'; set(full); } else atFloor = -Infinity; // it helped: keep it
      } catch (e) { off = 'failed'; set(full); console.warn('I-70 pace stopped; full resolution kept.', e.message); }
    },
  };
}
