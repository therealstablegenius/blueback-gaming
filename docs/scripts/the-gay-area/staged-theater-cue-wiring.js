// Part 3: Wiring Into Your Staged Meltdown Kit (Without Touching Locked Flags)
// As supplied 2026-12-27. Imports the cue bank under its canonical name
// './kc_meltdown_cues_1000.js' (the bank is filed as staged-cue-bank-1000.js;
// the integration pass reconciles the filename).

import { buildCueBank1000, pickCue } from './kc_meltdown_cues_1000.js';

const CUE_BANK = buildCueBank1000(); // 1,000 cues

export function nextTheaterCue({ meltdownIndex, step, mode = 'auto' }) {
  const register =
    mode !== 'auto'
      ? mode
      : meltdownIndex > 0.82
        ? 'DISGUSTING'
        : meltdownIndex > 0.65
          ? 'HARD'
          : meltdownIndex > 0.45
            ? 'DEEP_SEXY'
            : 'COOL';

  return pickCue(CUE_BANK, { register, meltdownIndex, seed: step });
}
