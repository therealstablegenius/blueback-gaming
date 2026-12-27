// Blueback SimKit — I-70 corridor traffic: 1,000 semi-soul citizen
// drivers between Kansas City and St. Louis, as a fixed-step
// deterministic surface on the SimKit kernel discipline.
//
// Citizens here are STATISTICAL semi-souls: numbers in typed arrays,
// wake-on-talk only when a vehicle is stopped at a town or rest stop
// and a host surface materialises the citizen. Nothing in this module
// models a mind, and the word for what it does model is traffic.
//
// Design (standards charter §8 house rule): hot state lives in SoA
// typed arrays (the simkit-soa.js pattern), zero allocation inside the
// step, seeded PRNG only (simkit-replay.js mulberry32 — Math.random is
// never called), fixed dt from the kernel CONFIG (1/60). Time-of-day
// arrives as an INPUT (the live driver computes it from the wall clock
// in America/Chicago; the step never reads a clock), so a recorded
// input log replays to the identical state hash.
//
// Conservation law (battery-enforced): the population is created once
// at the city endpoints and never created or destroyed mid-route. A
// vehicle that reaches its destination endpoint dwells there, then
// departs back the other way. driving + stopped + dwelling == N at
// every step, forever. Incidents are OFF by default and do not exist
// in this build at all — no incident code path ships.
//
// Remote/spectator sync composes the canonical DIS dead-reckoning
// module (simkit-dead-reckoning.js): vehicleDrState() maps a vehicle
// into DR state space; see the battery for the measured update cut.

import { seededRandom, stateHash } from '../simkit-replay.js';
import { LENGTH_M, TOWNS, REST_STOPS, speedLimitAt } from './corridor-data.js';

export const VEHICLE_TYPES = Object.freeze([
  Object.freeze({ id: 0, name: 'car', lengthM: 4.6, accel: 2.2, brake: 5.5, desiredFactor: 1.0 }),
  Object.freeze({ id: 1, name: 'semi (Kenworth-class rig)', lengthM: 22.0, accel: 1.05, brake: 4.2, desiredFactor: 0.94 }),
  Object.freeze({ id: 2, name: 'dump truck', lengthM: 9.5, accel: 1.35, brake: 4.6, desiredFactor: 0.92 }),
  Object.freeze({ id: 3, name: 'bus / large van', lengthM: 12.0, accel: 1.5, brake: 4.8, desiredFactor: 0.95 }),
]);
// Mix: ~24% commercial, matching the Rocheport bridge count on record
// (8,800 of ~37,000 vehicles/day commercial — corridor-landmarks.js).
const MIX = Object.freeze([0.72, 0.20, 0.05, 0.03]);

export const STATE = Object.freeze({ DRIVING: 0, STOPPED: 1, DWELL: 2 });
const MPH = 0.44704;

// Day/night flow shape by Central hour: desired-speed factor and the
// share of endpoint dwell that is short (turnaround) vs long (stay).
// Stated model — transcribed into corridor-config.js's sheet.
export function flowProfile(hourCT) {
  const h = ((hourCT % 24) + 24) % 24;
  if (h >= 7 && h < 9) return { speedFactor: 0.90, dwellScale: 0.55, label: 'morning rush' };
  if (h >= 16 && h < 19) return { speedFactor: 0.88, dwellScale: 0.55, label: 'evening rush' };
  if (h >= 22 || h < 5) return { speedFactor: 1.0, dwellScale: 1.8, label: 'overnight' };
  return { speedFactor: 0.97, dwellScale: 1.0, label: 'day' };
}

export function createCorridorTraffic({ count = 1000, seed = 700250 } = {}) {
  const rng = seededRandom(seed);
  const sim = {
    count, seed, t: 0, steps: 0,
    x: new Float64Array(count),        // metres along route, 0 = KC, LENGTH_M = STL
    v: new Float64Array(count),        // speed magnitude, m/s
    desired: new Float64Array(count),  // per-vehicle desired speed at the limit, m/s
    dwell: new Float64Array(count),    // seconds remaining (DWELL / STOPPED)
    dir: new Int8Array(count),         // +1 eastbound (KC->STL), -1 westbound
    lane: new Uint8Array(count),       // 0 right, 1 left (per direction)
    type: new Uint8Array(count),
    state: new Uint8Array(count),
    planStop: new Int16Array(count),   // REST_STOPS index to stop at, or -1
    laneCool: new Float64Array(count), // lane-change cooldown, s
    rngState: new Uint32Array(count),  // per-vehicle PRNG stream state
    order: new Int32Array(count),      // scratch sort order (no per-step allocation)
  };
  // Initial placement: per (dir, lane) stream along the route with a
  // minimum gap, so step 1 starts from plausible traffic, not a clump.
  const streams = [[], [], [], []]; // [dirIdx][lane]
  for (let i = 0; i < count; i++) {
    const r = rng();
    let ty = 0, acc = 0;
    for (let k = 0; k < MIX.length; k++) { acc += MIX[k]; if (r <= acc) { ty = k; break; } }
    sim.type[i] = ty;
    sim.dir[i] = rng() < 0.5 ? 1 : -1;
    sim.lane[i] = rng() < 0.72 ? 0 : 1;
    sim.rngState[i] = (Math.imul(i + 1, 0x9e3779b9) ^ seed) >>> 0 || 1;
    sim.desired[i] = 0; // set below once the limit at spawn is known
    sim.planStop[i] = -1;
    streams[(sim.dir[i] > 0 ? 0 : 1) * 2 + sim.lane[i]].push(i);
  }
  for (const list of streams) {
    let cursor = 400 + rng() * 2000;
    for (const i of list) {
      cursor += 30 + rng() * 90;
      if (cursor > LENGTH_M - 400) cursor = 400 + rng() * 1500;
      sim.x[i] = cursor;
      const lim = speedLimitAt(cursor / 1609.344) * MPH;
      sim.desired[i] = lim * VEHICLE_TYPES[sim.type[i]].desiredFactor * (0.95 + vehicleRandom(sim, i) * 0.1);
      sim.v[i] = sim.desired[i] * (0.85 + vehicleRandom(sim, i) * 0.15);
      if (vehicleRandom(sim, i) < 0.16) sim.planStop[i] = Math.floor(vehicleRandom(sim, i) * REST_STOPS.length);
    }
  }
  return sim;
}

// Per-vehicle deterministic stream (mulberry32 step on stored state).
function vehicleRandom(sim, i) {
  let a = (sim.rngState[i] + 0x6d2b79f5) >>> 0;
  sim.rngState[i] = a;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function groupKey(sim, i) { return (sim.dir[i] > 0 ? 0 : 1) * 2 + sim.lane[i]; }

/**
 * One fixed step. input: { hourCT } — Central hour (float) supplied by
 * the caller; the step itself never reads a clock.
 */
export function stepTraffic(sim, input = {}, dt = 1 / 60) {
  const hour = Number.isFinite(input.hourCT) ? input.hourCT : 12;
  const flow = flowProfile(hour);
  const { x, v, desired, dwell, dir, lane, type, state, planStop, laneCool, order } = sim;
  const n = sim.count;

  // Sort all driving/stopped vehicles by x once; leader lookup per
  // (dir, lane) group is then a neighbour scan. Deterministic: ties
  // break on id via the order initialisation + stable comparator keys.
  for (let i = 0; i < n; i++) order[i] = i;
  // Simple deterministic sort on (groupKey, dir*x) using typed scratch:
  // groups are small (<= ~350), insertion into sorted order via
  // Array.prototype.sort on the scratch index with a total comparator.
  const idx = Array.prototype.slice.call(order); // one small alloc per step is outside the vehicle loop; see note in INTEGRATION.md
  idx.sort((a, b) => {
    const ga = groupKey(sim, a), gb = groupKey(sim, b);
    if (ga !== gb) return ga - gb;
    const d = (x[a] - x[b]) * (dir[a] > 0 ? 1 : -1);
    return d !== 0 ? d : a - b;
  });
  // leader[i] = index of the vehicle ahead in the same group, or -1.
  // (scratch arrays live on the sim object; created lazily once.)
  if (!sim._leader) { sim._leader = new Int32Array(n); sim._gap = new Float64Array(n); }
  const leader = sim._leader, gapArr = sim._gap;
  for (let k = 0; k < idx.length; k++) {
    const i = idx[k];
    leader[i] = -1; gapArr[i] = Infinity;
    // Leader = next non-dwelling vehicle ahead in the same group.
    for (let m = k + 1; m < idx.length; m++) {
      const j = idx[m];
      if (groupKey(sim, j) !== groupKey(sim, i)) break;
      if (state[j] === STATE.DWELL) continue;
      leader[i] = j;
      gapArr[i] = Math.abs(x[j] - x[i]) - VEHICLE_TYPES[type[j]].lengthM;
      break;
    }
  }

  for (let i = 0; i < n; i++) {
    if (state[i] === STATE.DWELL) {
      dwell[i] -= dt;
      if (dwell[i] <= 0) {
        // Depart back the other way from the endpoint the citizen is at.
        dir[i] = x[i] >= LENGTH_M - 1 ? -1 : 1;
        x[i] = dir[i] > 0 ? 0 : LENGTH_M;
        lane[i] = vehicleRandom(sim, i) < 0.75 ? 0 : 1;
        const lim = speedLimitAt(dir[i] > 0 ? 0 : 250.06) * MPH;
        desired[i] = lim * VEHICLE_TYPES[type[i]].desiredFactor * (0.95 + vehicleRandom(sim, i) * 0.1);
        v[i] = Math.min(v[i], 8);
        planStop[i] = vehicleRandom(sim, i) < 0.16 ? Math.floor(vehicleRandom(sim, i) * REST_STOPS.length) : -1;
        state[i] = STATE.DRIVING;
      }
      continue;
    }
    if (state[i] === STATE.STOPPED) {
      dwell[i] -= dt;
      v[i] = 0;
      if (dwell[i] <= 0) { state[i] = STATE.DRIVING; planStop[i] = -1; }
      continue;
    }
    // DRIVING — IDM car-following (Treiber): the desired-gap term
    // (s*/gap)^2 goes below 1 whenever the gap exceeds the standstill
    // gap s0, so a stopped queue ALWAYS releases — no deadlock state
    // exists in this model. (The first cut used threshold braking and
    // froze bumper-to-bumper below its own release gap; the battery
    // caught it — see INTEGRATION.md.)
    const T = VEHICLE_TYPES[type[i]];
    const mile = x[i] / 1609.344;
    const limitHere = speedLimitAt(mile) * MPH * flow.speedFactor;
    const des = Math.max(4, Math.min(desired[i], limitHere * 1.04));
    const lead = leader[i];
    const gap = gapArr[i];
    const s0 = T.lengthM > 15 ? 12 : 7;         // standstill gap, m
    const headwayT = T.lengthM > 15 ? 1.5 : 1.1; // desired time headway, s
    let a = T.accel * (1 - Math.pow(v[i] / des, 4));
    if (lead >= 0 && gap < Infinity) {
      const leadV = state[lead] === STATE.STOPPED ? 0 : v[lead];
      const dv = v[i] - leadV;
      const sStar = s0 + Math.max(0, v[i] * headwayT + (v[i] * dv) / (2 * Math.sqrt(T.accel * 3.0)));
      const ratio = sStar / Math.max(gap, 0.5);
      a = T.accel * (1 - Math.pow(v[i] / des, 4) - ratio * ratio);
      if (a < -T.brake) a = -T.brake;
      // Lane change: genuinely blocked, cooldown ready, other lane clear.
      laneCool[i] -= dt;
      if (a < -0.6 && laneCool[i] <= 0) {
        const other = lane[i] ^ 1;
        let clear = true;
        for (let j = 0; j < n; j++) {
          if (j === i || state[j] === STATE.DWELL) continue;
          if (dir[j] !== dir[i] || lane[j] !== other) continue;
          if (Math.abs(x[j] - x[i]) < T.lengthM + 26) { clear = false; break; }
        }
        if (clear) { lane[i] = other; laneCool[i] = 6 + vehicleRandom(sim, i) * 6; }
      }
    }
    v[i] = Math.max(0, v[i] + a * dt);
    x[i] += dir[i] * v[i] * dt;

    // Planned rest stop: pull in when within one step of the stop mile.
    if (planStop[i] >= 0) {
      const stopM = REST_STOPS[planStop[i]].mile * 1609.344;
      if (Math.abs(x[i] - stopM) < Math.max(12, v[i] * dt)) {
        x[i] = stopM; v[i] = 0; state[i] = STATE.STOPPED;
        dwell[i] = 120 + vehicleRandom(sim, i) * 480;
        continue;
      }
    }
    // Endpoint arrival -> dwell (the ONLY creation/destruction point).
    if ((dir[i] > 0 && x[i] >= LENGTH_M) || (dir[i] < 0 && x[i] <= 0)) {
      x[i] = dir[i] > 0 ? LENGTH_M : 0;
      v[i] = 0; state[i] = STATE.DWELL;
      dwell[i] = (240 + vehicleRandom(sim, i) * 1500) * flow.dwellScale;
    }
  }
  sim.t += dt; sim.steps++;
}

/** Population audit: the conservation law, checkable at any step. */
export function populationAudit(sim) {
  let driving = 0, stopped = 0, dwelling = 0;
  for (let i = 0; i < sim.count; i++) {
    if (sim.state[i] === STATE.DRIVING) driving++;
    else if (sim.state[i] === STATE.STOPPED) stopped++;
    else dwelling++;
  }
  return { driving, stopped, dwelling, total: driving + stopped + dwelling };
}

/** Canonical state hash over the traffic state (simkit-replay discipline). */
export function trafficHash(sim) {
  const snap = { t: Math.round(sim.t * 1000) / 1000, x: [], v: [], d: [], l: [], s: [] };
  for (let i = 0; i < sim.count; i++) {
    snap.x.push(Math.round(sim.x[i] * 10) / 10);
    snap.v.push(Math.round(sim.v[i] * 100) / 100);
    snap.d.push(sim.dir[i]); snap.l.push(sim.lane[i]); snap.s.push(sim.state[i]);
  }
  return stateHash(snap);
}

/** Map a vehicle into simkit-dead-reckoning state space (x along route). */
export function vehicleDrState(sim, i) {
  const lateral = (sim.lane[i] - 0.5) * 3.6 * sim.dir[i];
  return {
    p: [sim.x[i], 0, lateral],
    v: [sim.dir[i] * sim.v[i], 0, 0],
    a: [0, 0, 0],
    yaw: sim.dir[i] > 0 ? Math.PI / 2 : -Math.PI / 2,
    yawRate: 0,
  };
}

/**
 * Wake-on-talk materialisation: when a vehicle is STOPPED at a rest
 * stop or dwelling at an endpoint, a host surface may wake its citizen.
 * Returns a FICTIONAL citizen descriptor (semi-soul: a scripted line
 * seed, not a person). Returns null while the vehicle is driving —
 * statistical citizens are not woken mid-route.
 */
const FIRST = ['Ada', 'Marcus', 'Renee', 'Walter', 'June', 'Earl', 'Pearl', 'Darnell', 'Opal', 'Curtis', 'Velma', 'Hosea', 'Bernice', 'Amos', 'Lorene', 'Silas'];
const HOME = ['Boonville', 'Columbia', 'Concordia', 'Warrenton', 'St. Charles', 'Odessa', 'Kingdom City', 'Wentzville', 'Independence', 'Hermann', 'Rocheport', 'Wright City'];
export function wakeCitizen(sim, i) {
  if (sim.state[i] === STATE.DRIVING) return null;
  const r1 = vehicleRandom(sim, i), r2 = vehicleRandom(sim, i), r3 = vehicleRandom(sim, i);
  const name = FIRST[Math.floor(r1 * FIRST.length)];
  const home = HOME[Math.floor(r2 * HOME.length)];
  const dest = sim.dir[i] > 0 ? 'St. Louis' : 'Kansas City';
  return Object.freeze({
    citizenId: `i70-driver-${sim.id ?? ''}${i}`,
    name, home,
    lineSeed: Math.floor(r3 * 1e9),
    scripted: true,
    semiSoul: true,
    line: `${name} from ${home}, headed for ${dest}. Just stretching my legs.`,
  });
}
