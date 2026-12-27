// Blueback SimKit — shared step-refinement (convergence) harness.
// Simulation Standards cycle 2026-12-26 (16th) — VV&A area, charter §7.
// Aerospace-grade spec, Grade 3 verification: "halve the step, the answer
// must move less than the stated tolerance" (ASME V&V 10 calculation-
// verification discipline, as the protocol charter §7 maps it). Before
// this cycle that check existed exactly once, as a one-off inside the
// physics battery (yard braking, dt 1/60 -> 1/120, <1%). Every other
// Grade 3 claim would have had to re-invent it. This module is the one
// shared instrument: given a sim's start/step pair and a time-based
// input function, it runs the same scenario at a ladder of step sizes,
// extracts stated scalar observables from the final state, and reports
// the successive relative moves, the observed convergence order, and a
// pass/fail verdict against a stated per-observable tolerance.
//
// Input is a function of TIME, inputAt(t), not a per-step log: a log
// indexed by step number means a different physical scenario at each
// dt, which would make the comparison meaningless. Callers whose input
// is naturally a step log must restate it as a function of time first
// (piecewise-constant in t is the house style).
//
// Honesty: this is calculation verification — it proves the code's
// discrete answer is converging to the model's own continuous answer
// as dt shrinks. It does NOT calibrate any model to a real machine,
// and it does not by itself grant any grade: it is the instrument a
// Grade 3 battery uses for its step-refinement row (charter Part 3,
// CAS Verification factor).
//
// No allocation discipline note: this is a TEST-TIME harness, not a
// step-loop module. It allocates freely (fresh states per level) and
// must never be called inside a fixed-step loop.

// Run one scenario at one step size. duration must be an integer
// multiple of dt (within 1e-9) so every level covers the same physical
// time; otherwise the comparison is invalid and this throws by name.
export function runAtDt({ start, step, inputAt, duration, dt, observables }) {
  if (typeof start !== 'function' || typeof step !== 'function') throw Error('runAtDt needs start() and step()');
  if (typeof inputAt !== 'function') throw Error('runAtDt needs inputAt(t) — a function of time, not a step log');
  if (typeof observables !== 'function') throw Error('runAtDt needs observables(state)');
  if (!(dt > 0) || !(duration > 0)) throw Error('runAtDt needs dt > 0 and duration > 0');
  const stepsFloat = duration / dt;
  const steps = Math.round(stepsFloat);
  if (Math.abs(stepsFloat - steps) > 1e-9) throw Error(`duration ${duration} is not an integer multiple of dt ${dt}`);
  const state = start();
  const t0 = performance.now();
  for (let i = 0; i < steps; i++) step(state, inputAt(i * dt), dt);
  const ms = performance.now() - t0;
  const obs = observables(state);
  if (!obs || typeof obs !== 'object') throw Error('observables(state) must return an object of finite numbers');
  for (const [k, v] of Object.entries(obs)) {
    if (!Number.isFinite(v)) throw Error(`observable "${k}" is not finite: ${v}`);
  }
  return { dt, steps, state, obs, ms };
}

// Relative move between two observable values. Denominator is
// max(|fine|, scale): scale is the stated characteristic magnitude for
// that observable (callers supply it via `scales`), so an observable
// that legitimately crosses zero is judged against its own scale, not
// against a near-zero denominator. Without a scale, |fine| is used
// and a zero fine value with a non-zero coarse value is move = Infinity.
export function relativeMove(coarse, fine, scale) {
  const denom = Number.isFinite(scale) && scale > 0 ? Math.max(Math.abs(fine), scale) : Math.abs(fine);
  if (denom === 0) return coarse === fine ? 0 : Infinity;
  return Math.abs(fine - coarse) / denom;
}

// Full refinement study.
//   levels: step-size divisors relative to baseDt, e.g. [1, 2, 4]
//     runs dt = baseDt/1, baseDt/2, baseDt/4. Must be strictly
//     increasing positive integers (each level halves-or-better).
//   tolerances: { observableName: maxAllowedRelativeMove } — the move
//     between the two FINEST levels must be <= tolerance. Observables
//     without a stated tolerance are reported but not judged (their
//     verdict entry is null) — a battery must state its tolerances.
//   scales: { observableName: characteristicMagnitude } (see above).
// Returns { runs, moves, orders, verdict, pass, ms } where moves[i]
// is the per-observable move between levels i and i+1, orders[i] is
// the observed order log2(move[i-1]/move[i]) where defined, verdict
// maps each tolerated observable to true/false on the finest pair,
// and pass is true iff every stated tolerance holds.
export function refinementStudy({ name = 'unnamed', start, step, inputAt, duration, baseDt = 1 / 60, levels = [1, 2, 4], tolerances = {}, scales = {}, observables }) {
  if (!Array.isArray(levels) || levels.length < 2) throw Error('refinementStudy needs at least two levels');
  for (let i = 0; i < levels.length; i++) {
    if (!Number.isInteger(levels[i]) || levels[i] <= 0) throw Error(`level ${levels[i]} is not a positive integer divisor`);
    if (i > 0 && levels[i] <= levels[i - 1]) throw Error('levels must be strictly increasing');
  }
  const t0 = performance.now();
  const runs = levels.map((lv) => runAtDt({ start, step, inputAt, duration, dt: baseDt / lv, observables }));
  const keys = Object.keys(runs[0].obs);
  for (const r of runs) {
    const ks = Object.keys(r.obs);
    if (ks.length !== keys.length || !ks.every((k) => keys.includes(k))) throw Error('observables changed shape between levels — a study must extract the same observables at every dt');
  }
  const moves = [];
  for (let i = 0; i + 1 < runs.length; i++) {
    const m = {};
    for (const k of keys) m[k] = relativeMove(runs[i].obs[k], runs[i + 1].obs[k], scales[k]);
    moves.push(m);
  }
  const orders = [];
  for (let i = 1; i < moves.length; i++) {
    const o = {};
    for (const k of keys) {
      const a = moves[i - 1][k], b = moves[i][k];
      o[k] = (a > 0 && b > 0 && Number.isFinite(a) && Number.isFinite(b)) ? Math.log2(a / b) : null;
    }
    orders.push(o);
  }
  const finest = moves[moves.length - 1];
  const verdict = {};
  let pass = true;
  for (const k of keys) {
    if (Object.prototype.hasOwnProperty.call(tolerances, k)) {
      verdict[k] = finest[k] <= tolerances[k];
      if (!verdict[k]) pass = false;
    } else verdict[k] = null;
  }
  return { name, runs, moves, orders, verdict, pass, ms: performance.now() - t0 };
}
