// Configuration control for the I-70 KCMO<->STL corridor surface
// (aerospace-grade spec Grade 4 discipline, same pattern as
// simkit-flight-config.js / simkit-yard-config.js): every stated
// number the corridor's behaviour depends on is declared ONCE, here,
// in a frozen, hashable document, and the battery
// (tests/test-corridor.mjs) verifies the live code against this
// sheet. Drift fails by name — that failure is the point.
//
// Discipline rules (battery-enforced, mirroring the flight sheet):
//  1. CORRIDOR_SPEC is frozen; its canonical document hash is pinned
//     in the battery. Any edit moves the hash.
//  2. A stated-value change MUST bump `version` and append a
//     change-log entry for that version in the same edit.
//  3. Every tolerance row names the battery that proves it.
// No grade is claimed here; grades are the sims program register's
// call. The traffic model is an uncalibrated classroom model.
import { canonicalState, stateHash } from '../simkit-replay.js';

export const CORRIDOR_SPEC = Object.freeze({
  specId: 'blueback-i70-corridor',
  version: '1.0.0',
  model: Object.freeze({
    lengthMi: 250.06,
    fixedDt: 1 / 60,                 // kernel CONFIG.fixedDt (simkit-core.js)
    population: 1000,                // semi-soul citizen drivers, conserved
    lanesPerDirection: 2,
    mix: Object.freeze([0.72, 0.20, 0.05, 0.03]), // car, semi, dump, bus
    speedZonesMph: Object.freeze([60, 70, 65, 60]),
    planStopProbability: 0.16,
    restDwellS: Object.freeze([120, 600]),
    endpointDwellBaseS: Object.freeze([240, 1740]),
    incidents: 'off — no incident code path ships',
    deadReckoning: Object.freeze({ posThresholdM: 1.0, yawThresholdRad: 0.0524, heartbeatS: 5.0 }), // DIS defaults, simkit-dead-reckoning.js DR_DEFAULTS
  }),
  tolerances: Object.freeze([
    Object.freeze({ id: 'population-conservation', observable: 'driving+stopped+dwelling over 7,200 steps', stated: '== 1000 at every audit', tolerance: 'exact', battery: 'tests/test-corridor.mjs' }),
    Object.freeze({ id: 'determinism', observable: 'trafficHash after 3,600 scripted steps, two runs', stated: 'identical hashes', tolerance: 'exact', battery: 'tests/test-corridor.mjs' }),
    Object.freeze({ id: 'no-midroute-creation', observable: 'vehicle count by state transitions', stated: 'state changes only at endpoints/rest stops', tolerance: 'exact', battery: 'tests/test-corridor.mjs' }),
    Object.freeze({ id: 'step-cost', observable: 'mean step cost, 1,000 vehicles, this machine', stated: 'reported; budget < 2.0 ms/step', tolerance: '2.0 ms', battery: 'tests/test-corridor.mjs' }),
    Object.freeze({ id: 'dataset-integrity', observable: 'towns strictly increasing in mile; landmarks carry source+date', stated: '27 towns, 20 landmarks', tolerance: 'exact', battery: 'tests/test-corridor.mjs' }),
    Object.freeze({ id: 'items-determinism', observable: 'item pool hash for seed 700250, two builds', stated: 'identical; ids unique; ledger dedupe holds', tolerance: 'exact', battery: 'tests/test-corridor.mjs' }),
    Object.freeze({ id: 'dr-cut', observable: 'dead-reckoning updates vs 5 Hz truth over 120 s sample', stated: '>= 80% fewer updates, max err <= 1.0 m + one-step travel', tolerance: 'stated', battery: 'tests/test-corridor.mjs' }),
  ]),
  changeLog: Object.freeze([
    Object.freeze({ version: '1.0.0', date: '2026-12-27', note: 'Initial configuration-controlled spec sheet for the KCMO-STL corridor surface: route/town dataset transcribed from the game\'s MoDOT-sourced i70-route.js / i70-exits.js; 1,000-driver conserved-population traffic model; item taxonomy v1 with first corridor batch; I-70 Run graded honestly (core Grade 0 as shipped; dataset binding staged). STL map expansion not yet landed in repo (checked 2026-12-27 01:20 CST) — STL anchor is the integration point, see INTEGRATION.md.' }),
  ]),
});

export function corridorSpecHash(spec = CORRIDOR_SPEC) {
  return stateHash(canonicalState(spec));
}
export function corridorSpecDocument(spec = CORRIDOR_SPEC) {
  return JSON.stringify(canonicalState(spec));
}
