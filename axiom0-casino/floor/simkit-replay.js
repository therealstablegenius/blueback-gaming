// Blueback SimKit — deterministic replay & state-hash harness (VV&A / kernel).
// Aerospace-grade spec, Grade 1: "the same input log replays to the same
// state hash, proven by test." This module is that proof mechanism for every
// sim built on SimKit: a seeded PRNG, a canonical state hash, and a fixed-
// step replay runner. Classroom models only — a matching hash proves the
// core is deterministic, not that its physics are calibrated to real machines.
import {fixedStepper, CONFIG} from './simkit-core.js';

// mulberry32: small, fast, fully deterministic seeded PRNG. Same seed ->
// same stream on every engine, which is the property replay depends on.
export function seededRandom(seed = 1) {
  let a = (Number.isFinite(seed) ? Math.trunc(seed) : 1) >>> 0;
  if (a === 0) a = 0x9e3779b9;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic starting phase in [0, 2*pi) derived from a seed — replaces
// any Math.random() start state in a sim core.
export function seededPhase(seed = 1) { return seededRandom(seed)() * Math.PI * 2; }

// Canonical JSON: object keys sorted recursively, numbers rounded to a
// stated quantum (default 1e-6) so harmless float formatting noise cannot
// change the hash, while any real state change (>= quantum) must.
export function canonicalState(value, quantum = 1e-6) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return String(value);
    const r = Math.round(value / quantum) * quantum;
    return Object.is(r, -0) ? 0 : r;
  }
  if (Array.isArray(value)) return value.map(v => canonicalState(v, quantum));
  if (value && typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value).sort()) out[k] = canonicalState(value[k], quantum);
    return out;
  }
  return value;
}

// FNV-1a 32-bit over the canonical JSON string. Fast, dependency-free, and
// stable across engines (string + integer ops only).
export function stateHash(state, quantum = 1e-6) {
  const s = JSON.stringify(canonicalState(state, quantum));
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

// Replay an input log through a step function on the fixed-step kernel.
// inputLog: array of per-step inputs (one entry per fixed dt step).
// Returns the final state, its hash, the step count and wall time, so a
// test can assert hash equality across runs and budget the cost.
export function replay({ start, step, inputLog = [], dt = CONFIG.fixedDt, quantum = 1e-6 }) {
  if (typeof start !== 'function' || typeof step !== 'function') throw Error('replay needs start() and step()');
  const state = start();
  const t0 = performance.now();
  const run = fixedStepper((stepDt) => {
    // fixedStepper calls step once per fixed dt; consume one log entry each call.
    const input = inputLog[run.steps] ?? {};
    step(state, input, stepDt);
    run.steps++;
  }, { dt, maxFrame: dt }); // maxFrame = dt: exactly one log entry per elapsed call below
  // Drive the stepper one fixed step at a time so log alignment is exact.
  run.steps = 0;
  for (let i = 0; i < inputLog.length; i++) run(dt);
  const ms = performance.now() - t0;
  return { state, hash: stateHash(state, quantum), steps: run.steps, ms };
}

// Convenience: run the same log twice and report whether the hashes match.
export function verifyDeterminism(args, runs = 2) {
  const results = [];
  for (let i = 0; i < runs; i++) results.push(replay(args));
  const hashes = results.map(r => r.hash);
  return { deterministic: hashes.every(h => h === hashes[0]), hashes, steps: results[0].steps, ms: results.map(r => Math.round(r.ms * 100) / 100) };
}
