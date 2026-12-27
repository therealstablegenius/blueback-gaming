/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Module: Register-aware scheduler for the 1,000-cue KC meltdown bank.
 * Keeps playback strictly inside the local sandbox; no route or release hooks.
 */

export const REGISTER_PROFILES = Object.freeze({
  DEEP:             { pan: -0.25, rate: 0.86, pitch: 0.82, holdMs: 2600 },
  SEXY:             { pan:  0.30, rate: 0.92, pitch: 0.94, holdMs: 2400 },
  CLEAN:            { pan:  0.00, rate: 1.04, pitch: 1.02, holdMs: 1800 },
  COOL:             { pan:  0.18, rate: 0.98, pitch: 0.97, holdMs: 2000 },
  HARD:             { pan: -0.65, rate: 1.16, pitch: 1.06, holdMs: 1450 },
  DISGUSTING:       { pan:  0.72, rate: 0.88, pitch: 0.78, holdMs: 2250 },
  DEEP_SEXY:        { pan: -0.15, rate: 0.89, pitch: 0.88, holdMs: 2500 },
  CLEAN_HARD:       { pan:  0.00, rate: 1.12, pitch: 1.04, holdMs: 1550 },
  COOL_DISGUSTING:  { pan:  0.48, rate: 0.95, pitch: 0.86, holdMs: 2100 },
  TERTIARY_SPLIT:   { pan:  0.95, rate: 1.24, pitch: 1.12, holdMs: 1150 },
});

export function createCueScheduler(bank, { seed = 101 } = {}) {
  let cursor = Math.abs(seed) % Math.max(1, bank.length);
  const history = [];

  function next({ meltdownIndex = 0.5, registerFilter = null } = {}) {
    const pool = registerFilter
      ? bank.filter((c) => c.register === registerFilter)
      : bank;
    const source = pool.length ? pool : bank;

    const bandIndex = Math.floor(meltdownIndex * (source.length - 1));
    const cue = source[(bandIndex + cursor) % source.length];
    cursor = (cursor + 7) % Math.max(1, bank.length);

    const profile = REGISTER_PROFILES[cue.register] || REGISTER_PROFILES.CLEAN;
    const packet = {
      ...cue,
      pan: meltdownIndex > 0.82 ? -profile.pan : profile.pan,
      rate: profile.rate,
      pitch: profile.pitch,
      holdMs: profile.holdMs,
      meltdownIndex,
    };

    history.push(packet.cueId);
    if (history.length > 128) history.shift();
    return packet;
  }

  return { next, history };
}
