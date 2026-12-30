// Truth Logistics — trucks that remember [BUILD-COMPLETED,
// 2026-12-28, from Howard's approved upgrade (3) and tweak (3)].
//
// Every tractor carries a persistent record: hours, miles, wear, and
// squawks (faults). Squawks are FOUND, not announced (Howard's
// tweak): they exist on the truck whether anyone looks or not, and
// the pre-trip walk-around is how they surface. Catching one yourself
// pays a clean-inspection bonus on the Career Ladder pattern; rolling
// out on an uninspected truck with a live squawk is what draws a
// roadside inspection under the Law Enforcement Engine (the world
// layer prices that stop with the engine's own evaluateViolation —
// see kc-truth-logistics.js and truth-career.js's safety record).
//
// Pure logic, seeded randomness only (simkit-replay discipline): the
// same truck with the same history rolls the same squawks.

import { seededRandom } from '../simkit-replay.js';

export const INSPECTION_ITEMS = Object.freeze([
  Object.freeze({ id: 'cab', label: 'Cab & controls', systems: Object.freeze(['gauges', 'mirrors', 'defroster']) }),
  Object.freeze({ id: 'lights', label: 'Lights & reflectors', systems: Object.freeze(['marker lights', 'brake lights', 'reflectors']) }),
  Object.freeze({ id: 'tires', label: 'Tires & wheels', systems: Object.freeze(['steer tire', 'drive tires', 'trailer tires', 'lug nuts']) }),
  Object.freeze({ id: 'brakes', label: 'Brakes & air', systems: Object.freeze(['air compressor', 'brake chambers', 'air lines']) }),
  Object.freeze({ id: 'coupling', label: 'Coupling & fifth wheel', systems: Object.freeze(['fifth wheel', 'kingpin', 'safety chains']) }),
  Object.freeze({ id: 'trailer', label: 'Trailer doors & seals', systems: Object.freeze(['door seals', 'door latches', 'mudflaps']) }),
  Object.freeze({ id: 'load', label: 'Load securement', systems: Object.freeze(['load bars', 'straps', 'bulkhead']) }),
]);

const SQUAWK_TEXT = Object.freeze({
  'gauges': 'fuel gauge reads a quarter low against the stick',
  'mirrors': 'passenger mirror cracked at the corner',
  'defroster': 'defroster fan squeals on high',
  'marker lights': 'one trailer marker light out, left rear',
  'brake lights': 'brake light flickers on a hard pedal',
  'reflectors': 'rear reflector tape peeling at the seam',
  'steer tire': 'steer tire worn to 4/32 on the inside shoulder',
  'drive tires': 'one drive tire 15 psi low',
  'trailer tires': 'trailer tire has a slow leak at the valve stem',
  'lug nuts': 'two lug nuts on axle 3 want a re-torque',
  'air compressor': 'air build-up is slow off idle',
  'brake chambers': 'pushrod travel long on the left drive chamber',
  'air lines': 'gladhand seal weeps at the trailer',
  'fifth wheel': 'fifth wheel jaw has play you can feel',
  'kingpin': 'kingpin shows wear at the shoulder',
  'safety chains': 'safety chain hook bent open a quarter inch',
  'door seals': 'rear door seal torn at the hinge side',
  'door latches': 'left door latch needs a second pull',
  'mudflaps': 'right mudflap torn half through',
  'load bars': 'one load bar bent at the foot',
  'straps': 'a strap is frayed at the ratchet',
  'bulkhead': 'bulkhead board cracked along the grain',
});
const SYSTEMS = Object.freeze(Object.keys(SQUAWK_TEXT));
const systemItem = (system) => INSPECTION_ITEMS.find((i) => i.systems.includes(system))?.id || 'cab';

/** A fresh memory record for a unit (fleet or personal rig). */
export function newUnitMemory(unit, seed = 1227) {
  return { unit, hours: 0, miles: 0, wear: 0, squawks: [], lastServiceHours: 0, inspections: 0, cleanInspections: 0, seed };
}

const rngFor = (mem, salt) => seededRandom((mem.seed ^ Math.imul([...(mem.unit + salt)].reduce((a, c) => a + c.charCodeAt(0), 0), 0x9e3779b9) ^ Math.floor(mem.hours * 10)) >>> 0);

/** Accrue running: hours, miles, wear (wear is 0..1 over ~25k mi). */
export function accrue(mem, miles) {
  mem.miles += miles;
  mem.hours += miles / 55;
  mem.wear = Math.min(1, mem.wear + miles / 25000);
  return mem;
}

/**
 * Roll for new squawks after a run (called when a unit reaches a
 * hub). Chance grows with wear; a well-kept truck (recent service)
 * rolls less. Returns the squawks added.
 */
export function rollSquawks(mem, rng = rngFor(mem, 'arrive')) {
  const sinceService = mem.hours - mem.lastServiceHours;
  const p = 0.05 + mem.wear * 0.45 + Math.min(0.2, sinceService / 2000);
  const added = [];
  if (rng() < p) {
    const n = rng() < 0.18 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const system = SYSTEMS[Math.floor(rng() * SYSTEMS.length)];
      if (mem.squawks.some((s) => s.system === system)) continue;
      const sq = { id: 'sq_' + mem.unit + '_' + Math.floor(mem.hours) + '_' + k, system, text: SQUAWK_TEXT[system], item: systemItem(system), found: false, roadside: system === 'steer tire' || system === 'brake chambers' || system === 'air lines' || system === 'marker lights' };
      mem.squawks.push(sq); added.push(sq);
    }
  }
  return added;
}

/**
 * The pre-trip walk-around. itemsChecked is a list of INSPECTION_ITEMS
 * ids the driver actually checked. Squawks on checked systems are
 * FOUND (they stay on the truck until serviced — found is not fixed);
 * squawks on skipped systems stay hidden and live.
 * Bonus (Howard's tweak, Career Ladder pattern): finding a squawk
 * yourself pays 25 play credits; a full seven-item check that finds
 * nothing pays 15 — the company pays for verified-clean trucks.
 */
export function inspect(mem, itemsChecked) {
  const checked = new Set(itemsChecked);
  const full = INSPECTION_ITEMS.every((i) => checked.has(i.id));
  const found = [], missed = [];
  for (const sq of mem.squawks) (checked.has(sq.item) ? found : missed).push(sq);
  for (const sq of found) sq.found = true;
  mem.inspections++;
  if (full && found.length === 0) mem.cleanInspections++;
  const bonus = found.length ? 25 : full ? 15 : 0;
  return Object.freeze({ found: Object.freeze(found), missedCount: missed.length, full, bonus, clean: full && found.length === 0 });
}

/** Undisclosed roadside-relevant squawks — the inspection-stop risk. */
export const roadsideExposure = (mem) => mem.squawks.filter((s) => !s.found && s.roadside);

/** Service at the depot: clears every squawk, eases wear, costs play credits. */
export function service(mem) {
  const cost = 40 + 30 * mem.squawks.length;
  const cleared = mem.squawks.length;
  mem.squawks = [];
  mem.wear = Math.max(0, mem.wear - 0.35);
  mem.lastServiceHours = mem.hours;
  return Object.freeze({ cost, cleared });
}

/** One-line board summary for a unit. */
export const memoryLine = (mem) => `${mem.unit} · ${Math.round(mem.hours).toLocaleString('en-US')} h · ${Math.round(mem.miles).toLocaleString('en-US')} mi · wear ${Math.round(mem.wear * 100)}% · ${mem.squawks.length} squawk${mem.squawks.length === 1 ? '' : 's'} (${mem.squawks.filter((s) => s.found).length} found)`;
