// SemiCabDevKit — INTEGRATION ADAPTER (Howard's dev-kit cab,
// hand-delivered 2026-12-27 01:29 CST, saved verbatim at
// ~/workspace/stl-corridor-work/devkit-cab/index.html — that file is
// NOT edited by this layer and never will be from this seat).
//
// What this adapter does, per Howard's wiring notes:
//   - Feeds the cab's five canvas screens + HUD from REAL SimKit rig
//     state (the Kenworth Triple Bottom yard rig today; the corridor
//     player rig when the corridor surface wires it) instead of the
//     file's demo data generators.
//   - Replaces the telemetry waveform's Math.random jitter with a
//     deterministic seeded source. The sims' no-Math.random rule
//     binds this integrated layer, not Howard's standalone file.
//   - Maps the cab's keyboard inputs into the yard rig's input shape
//     and records them in a step-indexed input log, so a run driven
//     from this seat replays deterministically like every other sim.
//
// HONEST WIRING STATE (read before believing any screen):
//   Howard's file is a closured module script — it exports nothing,
//   so no external module can reach its drawScreens() today. This
//   adapter therefore delivers (a) the complete feed contract with
//   per-field provenance, proven against the real rig class by
//   tests/test-cab-adapter.mjs, and (b) the page-assembly contract:
//   the build that assembles the cab page loads this adapter and
//   binds the demo generators to rigToCabFeed(). Until that assembly
//   pass runs, the standalone dev-kit still draws its demo data —
//   by design, and this file says so rather than claiming otherwise.
//   Screen-by-screen status is in SCREEN_FEED_STATUS below.
//
// RELIABILITY FLAG (Howard's note, carried verbatim into the build
// requirements): his file imports Three.js from the unpkg CDN at
// runtime. The casino/corridor build MUST vendor the Three.js
// module into the asset set; the live site never depends on a
// third-party CDN being up. See CAB_REGISTRY_ENTRY.threeRuntime.

import { seededRandom, stateHash } from '../simkit-replay.js';

export const CAB_REGISTRY_ENTRY = Object.freeze({
  id: 'semi-cab-devkit',
  groupName: 'SemiCabDevKit',          // his THREE.Group name
  wheelChild: 'SteeringWheel',         // his named child group
  kind: 'cab-view',
  grade: 1,                            // dev-kit seat; the rigs it views carry their own grades
  surfaces: Object.freeze([
    Object.freeze({ route: '/i70-run', role: 'driver seat for the KCMO–STL corridor run; the corridor player vehicle is viewed from this cab' }),
    Object.freeze({ route: 'kenworth-triples', role: 'cab view for the Kenworth Triple Bottom yard rig (simkit-dynamics hitch-chain model)' }),
  ]),
  sourceFile: 'devkit-cab/index.html — Howard, verbatim, 2026-12-27; never edited by the integration layer',
  threeRuntime: 'VENDOR REQUIRED: source file imports three from unpkg CDN at runtime; casino build vendors the module into the asset set instead',
  inputBindingNote: 'steer sign: adapter defines A/Left = +1 = left; the wiring pass must confirm the yard rig steer sign on screen before the cab is called driven (open check, named here, not assumed)',
});

/** Per-screen truth table: what reads real state via this adapter,
 *  what the adapter supplies but his demo renderer does not yet
 *  consume, and what stays demo until the assembly pass. */
export const SCREEN_FEED_STATUS = Object.freeze([
  Object.freeze({ screen: 'cluster', feed: 'REAL via adapter', detail: 'speed from rig.s.speed; air/CAN status from rig.s.psi interlocks; gear is a disclosed speed-band derivation (the yard rig carries no gear state)' }),
  Object.freeze({ screen: 'telemetry', feed: 'REAL via adapter', detail: 'waveform sample source replaced: torque / brake-line / lat-accel channels computed from rig input + state, micro-noise from a seeded PRNG — no Math.random anywhere in this layer' }),
  Object.freeze({ screen: 'diagnostics', feed: 'REAL via adapter', detail: 'per-trailer loads from rig.loads, air psi from rig.s.psi, per-hitch articulation computed from rig part yaws, brake-line pressure a disclosed derivation from brake input x system psi' }),
  Object.freeze({ screen: 'hud', feed: 'REAL via adapter', detail: 'speed + steer angle from rig state/input; lead-vehicle gap joins when a corridor context is passed (corridor-traffic leader state)' }),
  Object.freeze({ screen: 'center-nav', feed: 'ADAPTER-READY, demo-drawn', detail: 'adapter supplies {mile, nextTown, distanceMi, destination} from corridor-data; his demo renderer draws a static road strip and does not consume data yet' }),
  Object.freeze({ screen: 'lidar', feed: 'DEMO', detail: 'his renderer draws fixed lane geometry + one target box; no perception feed exists in the yard/corridor models to supply — named demo, not dressed up' }),
]);

const MPH_PER_MS = 2.23694;
const wrapDeg = (rad) => { let d = rad * 57.29578; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };

/** 12-speed AMT presentation bands over road speed (mph). Disclosed
 *  derivation — the yard rig models no gearbox. */
export function gearForSpeed(mph) {
  if (mph < 0.5) return 'N';
  if (mph < -0.5) return 'R';
  const bands = [4, 8, 13, 19, 26, 34, 43, 52, 61, 70, 79];
  for (let g = 0; g < bands.length; g++) if (mph < bands[g]) return `${g + 1}A`;
  return '12A';
}

/**
 * Map a KenworthTriples-shaped rig (duck-typed: { s:{speed, psi, art,
 * parts:[{kind,yaw}], stopped, reason}, loads, coupled, fuel,
 * massFactor, hash }) plus the current input and an optional corridor
 * context into the cab's screen payload. Every field carries its
 * provenance in `sources` — 'rig' (read from state), 'derived'
 * (computed, disclosed), 'corridor' (traffic state), 'demo' (none —
 * absent fields are null, never faked).
 */
export function rigToCabFeed(rig, input = {}, corridorCtx = null) {
  const s = rig.s;
  const speedMph = s.speed * MPH_PER_MS;
  const joints = [];
  for (let i = 1; i < s.parts.length; i++) joints.push(Math.round(wrapDeg(s.parts[i].yaw - s.parts[i - 1].yaw) * 10) / 10);
  const brakeLinePsi = input.brake ? Math.round(s.psi * 0.9) : 0; // derivation: full application ≈ system pressure less valve drop
  const canStatus = s.psi < 40 ? 'SPRING BRAKES SET' : s.psi < 60 ? 'LOW AIR — THROTTLE INHIBITED' : 'DEV-CAN OK';
  const feed = {
    cluster: { speedMph: Math.round(speedMph * 10) / 10, gear: gearForSpeed(speedMph), canStatus, fuelL: Math.round(rig.fuel) },
    telemetry: { torquePct: Math.round(Math.abs(input.throttle || 0) * 100 * (rig.massFactor || 1) * 10) / 10, brakeLinePsi, latAccelG: Math.round(((input.steer || 0) * s.speed * s.speed / 55) * 100) / 100 },
    diagnostics: {
      airPsi: Math.round(s.psi * 10) / 10,
      brakeLinePsi,
      trailerLoadsKg: rig.loads.slice(0, rig.coupled),
      tareKgPerTrailer: 6800,
      articulationDeg: joints,
      maxArticulationDeg: Math.round((s.art || 0) * 10) / 10,
      jackknifeWarnDeg: 35, jackknifeLimitDeg: 65,
      rigStopped: !!s.stopped, stopReason: s.reason || null,
    },
    hud: { speedMph: Math.round(speedMph), steerDeg: Math.round((input.steer || 0) * 37.2 * 10) / 10, lead: corridorCtx?.lead ?? null },
    nav: corridorCtx ? { mile: corridorCtx.mile, nextTown: corridorCtx.nextTown, distanceMi: corridorCtx.distanceMi, destination: corridorCtx.destination } : null,
    rigHash: rig.hash, rigT: Math.round(rig.t * 1000) / 1000,
    sources: { speed: 'rig', psi: 'rig', loads: 'rig', articulation: 'rig (per-hitch from part yaws)', gear: 'derived (speed bands; rig has no gear state)', brakeLinePsi: 'derived (brake input x system psi)', lead: corridorCtx?.lead ? 'corridor' : 'demo (no corridor context passed)', nav: corridorCtx ? 'corridor' : 'demo (no corridor context passed)' },
  };
  return feed;
}

/** Deterministic telemetry waveform source — the Math.random
 *  replacement. Same seed + same feed sequence -> same waveform. */
export function createTelemetrySampler(seed = 700250) {
  const rng = seededRandom(seed ^ 0x7e1e);
  return function sample(feed) {
    const base = feed.cluster.speedMph;
    const wave = Math.sin(feed.rigT * 4) * 4;              // his demo's sine term, kept — but t is now sim time, not wall clock
    const noise = (rng() - 0.5) * 3;                        // his demo's ±1.5 jitter, seeded instead of Math.random
    const load = feed.telemetry.torquePct * 0.04 - feed.telemetry.brakeLinePsi * 0.01;
    return Math.round((base + wave + noise + load) * 1000) / 1000;
  };
}

/** His key map, normalised into the yard rig's input shape:
 *  W/Up throttle, S/Down brake, A/Left steer +1, D/Right steer -1
 *  (his steerIn convention), F = air compressor (the rig's `air`
 *  input; his demo has no air control — the binding is the
 *  adapter's, disclosed here). */
export function cabInputFromKeys(keys) {
  const down = (code) => !!keys[code];
  return {
    throttle: (down('KeyW') || down('ArrowUp')) ? 1 : 0,
    brake: (down('KeyS') || down('ArrowDown')) ? 1 : 0,
    steer: ((down('KeyA') || down('ArrowLeft')) ? 1 : 0) - ((down('KeyD') || down('ArrowRight')) ? 1 : 0),
    air: down('KeyF'),
  };
}

// ---- Deterministic input log (replay discipline) ----

/** Sparse step-indexed log: an entry is written only when the input
 *  changes. Replaying inputAt() per fixed step into rig.step()
 *  reproduces the run — the battery proves it against the real rig. */
export function createInputLog(seed = 700250) {
  return { seed, entries: [], _last: null };
}
export function recordInput(log, step, input) {
  const cur = { throttle: input.throttle || 0, brake: input.brake ? 1 : 0, steer: input.steer || 0, air: input.air ? 1 : 0 };
  const last = log._last;
  if (!last || last.throttle !== cur.throttle || last.brake !== cur.brake || last.steer !== cur.steer || last.air !== cur.air) {
    log.entries.push({ step, ...cur });
    log._last = cur;
  }
  return log;
}
export function inputAt(log, step) {
  let cur = { throttle: 0, brake: 0, steer: 0, air: 0 };
  for (const e of log.entries) { if (e.step > step) break; cur = { throttle: e.throttle, brake: e.brake, steer: e.steer, air: e.air }; }
  return { throttle: cur.throttle, brake: !!cur.brake, steer: cur.steer, air: !!cur.air };
}
export function inputLogHash(log) {
  return stateHash(log.entries.map(e => [e.step, e.throttle, e.brake, e.steer, e.air]));
}
