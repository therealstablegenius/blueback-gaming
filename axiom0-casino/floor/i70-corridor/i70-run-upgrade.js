// I-70 Run — upgrade binding (staged; NOT wired into floor/i70.js).
//
// What I-70 Run is today (audited 2026-12-27 from the itch package
// source, ~/workspace/itch-uploads/i70-run/, byte-identical to the
// floor build it was packaged from):
//   - floor/i70.js (56,205 B): a requestAnimationFrame presentation
//     game. Its loop reads performance.now() directly (variable dt),
//     and its traffic spawns with Math.random() (i70.js lines ~309-311:
//     direction, lane and speed all rolled). As a SIMULATION core that
//     is Grade 0 on the aerospace ladder: no fixed step, no seed, no
//     replay — two runs can never be compared.
//   - Its DATA, however, is genuinely surveyed: i70-route.js carries
//     the MoDOT measured centerline (250.06 mi, 0.25-mi samples) and
//     i70-exits.js the real exit list. The data was never the problem.
//
// The upgrade therefore has two halves, and this file is the first:
//   1. DATASET UNIFICATION (this module): I-70 Run and the corridor
//      draw towns/exits/zones from corridor-data.js, which transcribes
//      (and in-repo will re-export) i70-route.js + i70-exits.js. One
//      source of truth; the corridor battery pins the town table.
//   2. DETERMINISTIC TRAFFIC (corridor-traffic.js): the conserved
//      1,000-driver fixed-step population replaces spawn-and-pray
//      ambient traffic wherever a surface wants real traffic. For the
//      game itself, makeTrafficCar() below adapts a corridor vehicle
//      into the exact object shape i70.js's renderer already consumes
//      ({ s, v, r, dir, semi }), so the owner's wiring pass is a
//      spawner swap, not a rewrite.
//
// What this file does NOT do: edit i70.js. That file is the I-70 Run
// owner's live game; rewiring its loop to the fixed-step kernel is
// their Release Cue pass, with this binding staged and tested beside
// it. Grade claim, honestly: dataset binding Grade 2-ready; the game
// core stays Grade 0 until that wiring pass lands and its battery
// runs. No higher number is claimed here.

import { TOWNS, SPEED_ZONES, RIVER_CROSSINGS, speedLimitAt } from './corridor-data.js';
import { VEHICLE_TYPES } from './corridor-traffic.js';

export const I70_RUN_UPGRADE = Object.freeze({
  auditedFrom: 'itch package ~/workspace/itch-uploads/i70-run/ (floor build of 2026-12-22)',
  coreGradeBefore: 0,
  coreGradeAfter: 0, // unchanged until the owner's wiring pass — see header
  datasetGradeAfter: 2,
  loopFindings: Object.freeze([
    'requestAnimationFrame loop, performance.now() variable dt (i70.js ~572-596)',
    'traffic spawn rolls Math.random() for dir/lane/speed (i70.js ~309-311)',
    'no seed, no replay, no state hash — runs are incomparable',
  ]),
  datasetFindings: Object.freeze([
    'i70-route.js: MoDOT measured centerline, 250.06 mi, retrieved 2026-12-22 — surveyed data, keep',
    'i70-exits.js: 150+ real exits + STOPS towns + RIVERS crossings — keep, corridor transcribes from it',
    'stl-landmarks.js: true-catenary Gateway Arch set piece — keep; corridor-landmarks.js anchors to it',
  ]),
});

/** Towns/zones/crossings for I-70 Run, from the one corridor dataset. */
export function runDataset() {
  return { towns: TOWNS, speedZones: SPEED_ZONES, riverCrossings: RIVER_CROSSINGS, speedLimitAt };
}

/**
 * Adapt corridor vehicle i into i70.js's traffic-car shape.
 * i70.js lanes: r is the lateral lane offset; dir is travel direction;
 * s is metres along route; v is m/s. semi flags the big rigs.
 */
export function makeTrafficCar(sim, i) {
  const LANE_OUT = 5.4, LANE_IN = 1.9; // lateral offsets as used by the game's lane constants
  return {
    s: sim.x[i],
    v: sim.v[i],
    r: sim.lane[i] === 0 ? LANE_OUT : LANE_IN,
    dir: sim.dir[i],
    semi: sim.type[i] === VEHICLE_TYPES[1].id || sim.type[i] === VEHICLE_TYPES[2].id,
    corridorId: i,
  };
}
