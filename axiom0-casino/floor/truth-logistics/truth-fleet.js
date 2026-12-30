// Blueback SimKit — Truth Logistics fleet simulation.
//
// 200 Freightliner-class tractors in Truth livery, rostered once and
// never created or destroyed (the corridor conservation law, applied to
// a company): atHub + onRoad == 200 at every step, forever.
//
// Discipline is the corridor package's (i70-corridor/corridor-traffic.js):
// fixed-step (1/60) deterministic surface, seeded PRNG only (simkit-
// replay.js), SoA typed arrays, zero allocation inside the step, time of
// day arrives as an input. The fleet does NOT replace corridor traffic —
// company rigs are an identified subset layered on the same route
// discipline; on the I-70 KC–STL leg they run inside the corridor's
// measured 250.06 mi dataset.
//
// Trailer configurations (Howard, 2026-12-27: "Double and triple bottom
// even mix with single trailer"): singles, doubles and triples in even
// thirds — 67 / 67 / 66 — across the roster AND the dispatched on-road
// subset (dispatch is config-blind round-robin per hub, so the road mix
// tracks the roster mix; the battery measures it).
//
// Articulation: in route space each trailer follows at a fixed
// arc-length offset behind its hitch point (exact on a 1-D route; the
// host renderer maps route arc-length to the road polyline, so trailers
// track the road through curves with true off-tracking via each
// trailer's own hitch chain). trailerOffsetsM() gives the host the
// hitch chain for any unit. Longer combinations get longer following
// gaps, lower accel and a smaller turnFactor (data table) — the host
// uses turnFactor on city streets.
//
// Performance honesty: only ON_ROAD units integrate motion each step.
// AT_HUB units are roster/statistical — a dwell countdown and a yard
// slot — exactly like citizens are statistical until they wake. The
// battery reports the measured step cost and the live on-road count.

import { seededRandom } from '../simkit-replay.js';
import { COMPANY, CONFIGS, CONFIG_ORDER, CONFIG_COUNTS, HUBS, HUB_ORDER, ROUTES, routesFrom } from './truth-logistics-data.js';

export const FLEET_SIZE = 200;
export const STATE = Object.freeze({ AT_HUB: 0, ON_ROAD: 1 });
const MPH = 0.44704;
const MI_M = 1609.344;

// Deterministic roster: unit i gets config by interleaved thirds
// (i mod 3 over CONFIG_ORDER, capped by CONFIG_COUNTS), home hub by the
// HUBS rosterHome table filled in HUB_ORDER. Driver is a semi-soul
// citizen reference: an index into the home city's population process
// (KC 50,000 / STL 75,000 live; CHI 100,000 / OKC 75,000 per Howard's
// 2026-12-27 population spec) — an index, not a person; the citizen
// materialises wake-on-talk at stops, same as corridor drivers.
export const CITY_POPULATION = Object.freeze({ kc: 50000, stl: 75000, chi: 100000, okc: 75000 });

export function buildRoster(seed = 1227) {
  const rng = seededRandom(seed);
  const counts = { single: 0, double: 0, triple: 0 };
  const roster = [];
  const hubQueues = [];
  for (const h of HUB_ORDER) for (let k = 0; k < HUBS[h].rosterHome; k++) hubQueues.push(h);
  for (let i = 0; i < FLEET_SIZE; i++) {
    let cfg = CONFIG_ORDER[i % 3];
    if (counts[cfg] >= CONFIG_COUNTS[cfg]) cfg = CONFIG_ORDER.find((c) => counts[c] < CONFIG_COUNTS[c]);
    counts[cfg]++;
    const home = hubQueues[i];
    roster.push(Object.freeze({
      unit: 'TL-' + String(i + 1).padStart(3, '0'),
      index: i,
      config: cfg,
      homeHub: home,
      driverCitizen: Math.floor(rng() * CITY_POPULATION[home]),
      driverHome: home,
    }));
  }
  return Object.freeze(roster);
}

export function createFleet({ seed = 1227, dispatchShare = 0.36 } = {}) {
  const roster = buildRoster(seed);
  const rng = seededRandom(seed ^ 0x54524c47);
  const n = FLEET_SIZE;
  const sim = {
    roster, seed, t: 0, steps: 0, dispatchShare,
    state: new Uint8Array(n),          // STATE.*
    route: new Int16Array(n),          // ROUTES index or -1
    dir: new Int8Array(n),             // +1 from->to, -1 to->from
    s: new Float64Array(n),            // metres along current route
    v: new Float64Array(n),            // m/s
    dwell: new Float64Array(n),        // seconds remaining at hub
    hub: new Int16Array(n),            // HUB_ORDER index where the unit sits (AT_HUB)
    cfg: new Uint8Array(n),            // CONFIG_ORDER index
    rngState: new Uint32Array(n),
    order: new Int32Array(n),          // scratch, no per-step allocation
    targetOnRoad: Math.round(n * dispatchShare),
  };
  for (let i = 0; i < n; i++) {
    sim.cfg[i] = CONFIG_ORDER.indexOf(roster[i].config);
    sim.hub[i] = HUB_ORDER.indexOf(roster[i].homeHub);
    sim.route[i] = -1; sim.dir[i] = 1; sim.s[i] = 0; sim.v[i] = 0;
    sim.rngState[i] = (Math.imul(i + 1, 0x9e3779b9) ^ seed) >>> 0 || 1;
    // Stagger first dispatch across the first hours so step 1 is a
    // working company, not a 200-truck convoy leaving at once.
    sim.dwell[i] = rng() * 6 * 3600;
  }
  // Pre-dispatch the target share so the world opens with rigs already
  // spread along every route, in the roster's config mix.
  let dispatched = 0;
  for (let i = 0; dispatched < sim.targetOnRoad && i < n * 3; i++) {
    const u = i % n;
    if (sim.state[u] === STATE.ON_ROAD) continue;
    dispatch(sim, u, rng, true);
    dispatched++;
  }
  return sim;
}

function unitRandom(sim, i) {
  let x = sim.rngState[i];
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
  sim.rngState[i] = x || 1;
  return x / 4294967296;
}

function dispatch(sim, u, rng, scatter = false) {
  const hubId = HUB_ORDER[sim.hub[u]];
  const options = routesFrom(hubId);
  if (!options.length) return false;
  const route = options[Math.floor(unitRandom(sim, u) * options.length)];
  const ri = ROUTES.indexOf(route);
  sim.route[u] = ri;
  sim.dir[u] = route.from === hubId ? 1 : -1;
  const lenM = route.lengthMi * MI_M;
  sim.s[u] = scatter ? unitRandom(sim, u) * lenM : (sim.dir[u] > 0 ? 0 : lenM);
  const cfg = CONFIGS[CONFIG_ORDER[sim.cfg[u]]];
  sim.v[u] = route.limitMph * MPH * cfg.desiredFactor * (0.92 + unitRandom(sim, u) * 0.1);
  sim.state[u] = STATE.ON_ROAD;
  return true;
}

// Hitch chain: arc-length offsets (metres behind the tractor's front
// reference) of each trailer's centre, for the host renderer.
export function trailerOffsetsM(configId) {
  const c = CONFIGS[configId];
  const out = [];
  let cursor = 7.3 + 1.1 + c.trailerLenM / 2; // tractor + gap + first trailer centre
  for (let k = 0; k < c.trailers; k++) {
    out.push(cursor);
    cursor += c.trailerLenM / 2 + 1.6 + c.trailerLenM / 2; // pup + dolly gap + next pup
  }
  return out;
}
export const unitLengthM = (configId) => CONFIGS[configId].totalLenM;

// Fixed step. dt from the kernel discipline (1/60 s of sim time per
// step at real-time rate; hosts may call with a time-scale via steps).
export function stepFleet(sim, dt = 1 / 60) {
  sim.t += dt; sim.steps++;
  const n = FLEET_SIZE;
  // Pass 1: hub dwell + dispatch to hold the target on-road share.
  let onRoad = 0;
  for (let i = 0; i < n; i++) if (sim.state[i] === STATE.ON_ROAD) onRoad++;
  for (let i = 0; i < n; i++) {
    if (sim.state[i] !== STATE.AT_HUB) continue;
    sim.dwell[i] -= dt;
    if (sim.dwell[i] <= 0 && onRoad < sim.targetOnRoad) {
      if (dispatch(sim, i, null)) onRoad++;
    }
  }
  // Pass 2: per-route following. Group by (route, dir) using the
  // scratch order array; each unit follows the unit ahead with a gap
  // scaled by BOTH lengths — triples hold the longest gaps.
  for (let r = 0; r < ROUTES.length; r++) {
    const lenM = ROUTES[r].lengthMi * MI_M;
    for (const d of [1, -1]) {
      let m = 0;
      for (let i = 0; i < n; i++) if (sim.state[i] === STATE.ON_ROAD && sim.route[i] === r && sim.dir[i] === d) sim.order[m++] = i;
      // insertion sort by progress along direction of travel (small m)
      for (let a = 1; a < m; a++) {
        const u = sim.order[a]; const key = d > 0 ? sim.s[u] : -sim.s[u];
        let b = a - 1;
        while (b >= 0 && (d > 0 ? sim.s[sim.order[b]] : -sim.s[sim.order[b]]) < key) { sim.order[b + 1] = sim.order[b]; b--; }
        sim.order[b + 1] = u;
      }
      for (let a = 0; a < m; a++) {
        const u = sim.order[a];
        const cfg = CONFIGS[CONFIG_ORDER[sim.cfg[u]]];
        const lim = ROUTES[r].limitMph * MPH * cfg.desiredFactor;
        let target = lim;
        if (a > 0) {
          const ahead = sim.order[a - 1];
          const aheadCfg = CONFIGS[CONFIG_ORDER[sim.cfg[ahead]]];
          const gap = Math.abs(sim.s[ahead] - sim.s[u]) - (aheadCfg.totalLenM / 2 + cfg.totalLenM / 2);
          const want = 14 + sim.v[u] * 1.1; // seconds-of-travel margin, metres
          if (gap < want) target = Math.min(target, sim.v[ahead] * Math.max(0.25, gap / want));
          if (gap < 4) target = 0;
        }
        if (sim.v[u] < target) sim.v[u] = Math.min(target, sim.v[u] + cfg.accel * dt);
        else sim.v[u] = Math.max(target, sim.v[u] - cfg.brake * dt);
        sim.s[u] += sim.dir[u] * sim.v[u] * dt;
        if ((d > 0 && sim.s[u] >= lenM) || (d < 0 && sim.s[u] <= 0)) {
          // Arrive: become an at-hub unit at the destination hub.
          const dest = d > 0 ? ROUTES[r].to : ROUTES[r].from;
          sim.state[u] = STATE.AT_HUB;
          sim.hub[u] = HUB_ORDER.indexOf(dest);
          sim.route[u] = -1; sim.s[u] = 0; sim.v[u] = 0;
          sim.dwell[u] = 2 * 3600 + unitRandom(sim, u) * 10 * 3600;
        }
      }
    }
  }
  return sim;
}

export function fleetCounts(sim) {
  let atHub = 0, onRoad = 0;
  const roadCfg = { single: 0, double: 0, triple: 0 };
  const hubCounts = { okc: 0, kc: 0, stl: 0, chi: 0 };
  for (let i = 0; i < FLEET_SIZE; i++) {
    if (sim.state[i] === STATE.ON_ROAD) { onRoad++; roadCfg[CONFIG_ORDER[sim.cfg[i]]]++; }
    else { atHub++; hubCounts[HUB_ORDER[sim.hub[i]]]++; }
  }
  return { atHub, onRoad, total: atHub + onRoad, roadCfg, hubCounts };
}

export { COMPANY };
