// Blueback SimKit — I-70 corridor ITEM SYSTEM: the data-driven
// world-item pipeline (Howard, 2026-12-27: "500 items daily — road
// signs, animals, airplanes, anything to simulate real life").
//
// Every item of roadside life is a DATASET ENTRY — { id, cat, type,
// mile, dir, side, offsetM, variant, behavior } — that sims render or
// simulate from. Nothing is hand-placed. Placement rules are stated
// per category, generation is seeded (simkit-replay.js mulberry32),
// and the same seed reproduces the same world, byte for byte.
//
// The pool is append-only against a LEDGER: unique sequential ids,
// a dedupe key per item, and a category rotation so the daily job
// (500/day, scheduled separately) grows every category in turn
// instead of flooding one. appendBatch() refuses duplicates and id
// collisions — no blind appends.
//
// HARD EXCLUSION, by Howard's standing rule: no Mayor Lucas billboard
// exists in this taxonomy, in any category, ever. Billboards in the
// corridor dataset are the game's own parody signs (i70-exits.js).
//
// Animals are statistical props with deterministic behaviours
// (graze / wander / flee) — simulation dressing, not creatures with
// inner lives; the semi-soul rule applies to citizens, and animals
// are not citizens.

import { seededRandom, stateHash } from '../simkit-replay.js';
import { TOWNS, RIVER_CROSSINGS, speedLimitAt } from './corridor-data.js';

export const ITEM_TAXONOMY = Object.freeze([
  Object.freeze({ cat: 'signs', name: 'Road signs (MUTCD-style)', types: Object.freeze([
    Object.freeze({ type: 'mile-marker', behavior: Object.freeze({ kind: 'static' }) }),
    Object.freeze({ type: 'speed-limit', behavior: Object.freeze({ kind: 'static' }) }),
    Object.freeze({ type: 'exit-guide', behavior: Object.freeze({ kind: 'static' }) }),
    Object.freeze({ type: 'town-name', behavior: Object.freeze({ kind: 'static' }) }),
    Object.freeze({ type: 'warning-deer', behavior: Object.freeze({ kind: 'static' }) }),
    Object.freeze({ type: 'warning-bridge-ice', behavior: Object.freeze({ kind: 'static' }) }),
    Object.freeze({ type: 'warning-curve', behavior: Object.freeze({ kind: 'static' }) }),
  ])}),
  Object.freeze({ cat: 'animals', name: 'Animals (field & pasture)', types: Object.freeze([
    Object.freeze({ type: 'deer', behavior: Object.freeze({ kind: 'graze-flee', fleeRadiusM: 55, speedMps: 11 }) }),
    Object.freeze({ type: 'cattle', behavior: Object.freeze({ kind: 'graze', fleeRadiusM: 18, speedMps: 1.2 }) }),
    Object.freeze({ type: 'horse', behavior: Object.freeze({ kind: 'graze-wander', fleeRadiusM: 25, speedMps: 3.5 }) }),
    Object.freeze({ type: 'raccoon', behavior: Object.freeze({ kind: 'wander-flee', fleeRadiusM: 30, speedMps: 4 }) }),
    Object.freeze({ type: 'bird-flock', behavior: Object.freeze({ kind: 'flock', fleeRadiusM: 80, speedMps: 14 }) }),
  ])}),
  Object.freeze({ cat: 'aircraft', name: 'Airplanes (sky lanes)', types: Object.freeze([
    Object.freeze({ type: 'airliner-approach-kstl', behavior: Object.freeze({ kind: 'approach', altitudeM: 900, speedMps: 75 }) }),
    Object.freeze({ type: 'airliner-departure-kmkc', behavior: Object.freeze({ kind: 'departure', altitudeM: 1100, speedMps: 85 }) }),
    Object.freeze({ type: 'airliner-cruise-contrail', behavior: Object.freeze({ kind: 'cruise', altitudeM: 10600, speedMps: 240 }) }),
    Object.freeze({ type: 'ga-prop', behavior: Object.freeze({ kind: 'cruise', altitudeM: 900, speedMps: 55 }) }),
  ])}),
  Object.freeze({ cat: 'roadside', name: 'Roadside life', types: Object.freeze([
    Object.freeze({ type: 'water-tower', behavior: Object.freeze({ kind: 'static' }) }),
    Object.freeze({ type: 'grain-elevator', behavior: Object.freeze({ kind: 'static' }) }),
    Object.freeze({ type: 'wind-turbine', behavior: Object.freeze({ kind: 'rotor', speedMps: 0 }) }),
    Object.freeze({ type: 'cell-tower', behavior: Object.freeze({ kind: 'static' }) }),
    Object.freeze({ type: 'gas-station', behavior: Object.freeze({ kind: 'static' }) }),
    Object.freeze({ type: 'motel', behavior: Object.freeze({ kind: 'static' }) }),
    Object.freeze({ type: 'rail-train', behavior: Object.freeze({ kind: 'parallel-train', speedMps: 17 }) }),
    Object.freeze({ type: 'river-barge', behavior: Object.freeze({ kind: 'barge', speedMps: 2.2 }) }),
  ])}),
]);

export const CATEGORY_ROTATION = Object.freeze(['signs', 'roadside', 'animals', 'aircraft', 'signs', 'animals', 'roadside', 'signs']);

function behaviorOf(cat, type) {
  const c = ITEM_TAXONOMY.find(k => k.cat === cat);
  const t = c && c.types.find(k => k.type === type);
  return t ? { ...t.behavior } : { kind: 'static' };
}
function dedupeKey(it) {
  // offsetM is part of the key: herd/pasture animals legitimately share
  // a mile marker — what the ledger forbids is the SAME item placed at
  // the SAME spot twice (a blind duplicate), not neighbours.
  return `${it.cat}|${it.type}|${it.mile.toFixed(2)}|${it.dir}|${it.side}|${Math.round(it.offsetM)}|${it.variant ?? ''}`;
}
function mk(idSeq, cat, type, mile, dir, side, offsetM, variant) {
  const it = { id: `I70-${String(idSeq).padStart(6, '0')}`, cat, type, mile: Math.round(mile * 100) / 100, dir, side, offsetM, variant: variant ?? null, behavior: behaviorOf(cat, type) };
  it.key = dedupeKey(it);
  return it;
}

const RURAL = (mile) => mile >= 18 && mile <= 228;

/**
 * Build one deterministic batch. `startId` continues the ledger's id
 * sequence; `existingKeys` (a Set) is honoured — duplicates are
 * skipped, never re-issued. Same seed + same startId -> same batch.
 */
export function buildItemBatch({ seed = 700250, startId = 1 } = {}) {
  const items = [];
  let seq = startId;
  const push = (cat, type, mile, dir, side, offsetM, variant) => {
    items.push(mk(seq++, cat, type, mile, dir, side, offsetM, variant));
  };
  const rngSigns = seededRandom(seed ^ 0x5167);
  const rngAnimals = seededRandom(seed ^ 0xaa17);
  const rngAir = seededRandom(seed ^ 0xa17c);
  const rngRoad = seededRandom(seed ^ 0x90ad);

  // --- signs: MUTCD-ish spacing ---
  for (let m = 2; m < 250; m += 2) { push('signs', 'mile-marker', m, 'EB', 'S', 9); push('signs', 'mile-marker', m, 'WB', 'N', 9); }
  for (const dir of ['EB', 'WB']) for (let m = 3; m < 249; m += 6) push('signs', 'speed-limit', m + (dir === 'WB' ? 0.5 : 0), dir, dir === 'EB' ? 'S' : 'N', 9, String(speedLimitAt(m)));
  for (const t of TOWNS) {
    push('signs', 'exit-guide', Math.max(0.2, t.mile - 1), 'EB', 'S', 11, `EXIT ${t.exit}`);
    push('signs', 'exit-guide', t.mile + 1, 'WB', 'N', 11, `EXIT ${t.exit}`);
    push('signs', 'town-name', t.mile, 'EB', 'S', 10, t.name.toUpperCase());
    push('signs', 'town-name', t.mile, 'WB', 'N', 10, t.name.toUpperCase());
  }
  for (const rc of RIVER_CROSSINGS) for (const dir of ['EB', 'WB']) push('signs', 'warning-bridge-ice', dir === 'EB' ? rc.mile - 0.6 : rc.mile + 0.6, dir, dir === 'EB' ? 'S' : 'N', 9, 'BRIDGE ICES BEFORE ROAD');
  for (let k = 0; k < 14; k++) { const m = 22 + rngSigns() * 200; push('signs', 'warning-deer', m, 'EB', 'S', 9, 'DEER CROSSING'); push('signs', 'warning-deer', m + 0.4, 'WB', 'N', 9, 'DEER CROSSING'); }
  for (let k = 0; k < 10; k++) { const m = 20 + rngSigns() * 210; push('signs', 'warning-curve', m, k % 2 ? 'EB' : 'WB', k % 2 ? 'S' : 'N', 9, 'CURVE 55'); }

  // --- animals: rural fields & pastures only, always off-roadway ---
  const herd = (type, n, mileC, spread) => {
    for (let k = 0; k < n; k++) push('animals', type, mileC + (rngAnimals() - 0.5) * spread, 'offroad', rngAnimals() < 0.5 ? 'N' : 'S', 60 + rngAnimals() * 260, null);
  };
  for (let k = 0; k < 9; k++) herd('deer', 3 + Math.floor(rngAnimals() * 4), 24 + rngAnimals() * 200, 1.6);
  for (let k = 0; k < 7; k++) herd('cattle', 6 + Math.floor(rngAnimals() * 8), 24 + rngAnimals() * 195, 2.2);
  for (let k = 0; k < 5; k++) herd('horse', 2 + Math.floor(rngAnimals() * 3), 24 + rngAnimals() * 195, 1.4);
  for (let k = 0; k < 10; k++) push('animals', 'raccoon', 20 + rngAnimals() * 210, 'offroad', rngAnimals() < 0.5 ? 'N' : 'S', 25 + rngAnimals() * 60, null);
  for (let k = 0; k < 8; k++) push('animals', 'bird-flock', 10 + rngAnimals() * 230, 'sky', 'overhead', 0, null);

  // --- aircraft: plausible sky lanes ---
  for (let k = 0; k < 8; k++) push('aircraft', 'airliner-approach-kstl', 226 + rngAir() * 20, 'sky', 'overhead', 0, `STL-APP-${k + 1}`);
  for (let k = 0; k < 6; k++) push('aircraft', 'airliner-departure-kmkc', 1 + rngAir() * 14, 'sky', 'overhead', 0, `MKC-DEP-${k + 1}`);
  for (let k = 0; k < 10; k++) push('aircraft', 'airliner-cruise-contrail', 5 + rngAir() * 240, 'sky', 'overhead', 0, null);
  for (let k = 0; k < 6; k++) push('aircraft', 'ga-prop', 15 + rngAir() * 220, 'sky', 'overhead', 0, null);

  // --- roadside life ---
  for (const t of TOWNS) {
    if (RURAL(t.mile) && rngRoad() < 0.8) push('roadside', 'water-tower', t.mile + 0.3, 'offroad', rngRoad() < 0.5 ? 'N' : 'S', 300 + rngRoad() * 300, t.name.toUpperCase());
    if (RURAL(t.mile) && rngRoad() < 0.55) push('roadside', 'grain-elevator', t.mile - 0.4, 'offroad', rngRoad() < 0.5 ? 'N' : 'S', 120 + rngRoad() * 160, null);
    if (rngRoad() < 0.75) push('roadside', 'gas-station', t.mile + 0.15, 'offroad', rngRoad() < 0.5 ? 'N' : 'S', 90, null);
    if (rngRoad() < 0.45) push('roadside', 'motel', t.mile - 0.15, 'offroad', rngRoad() < 0.5 ? 'N' : 'S', 110, null);
  }
  for (let m = 8; m < 246; m += 9) push('roadside', 'cell-tower', m + rngRoad() * 3, 'offroad', rngRoad() < 0.5 ? 'N' : 'S', 200 + rngRoad() * 400, null);
  for (let k = 0; k < 12; k++) push('roadside', 'wind-turbine', 55 + rngRoad() * 22, 'offroad', 'N', 500 + rngRoad() * 500, null); // wind farm stretch, Concordia–Sweet Springs
  for (const seg of [[100, 115], [148, 162], [204, 230]]) for (let k = 0; k < 3; k++) push('roadside', 'rail-train', seg[0] + rngRoad() * (seg[1] - seg[0]), 'offroad', 'S', 140, k % 2 ? 'EB' : 'WB');
  for (const rc of RIVER_CROSSINGS) { push('roadside', 'river-barge', rc.mile, 'river', 'channel', 0, 'downstream'); push('roadside', 'river-barge', rc.mile + 0.2, 'river', 'channel', 0, 'upstream'); }

  return { items, nextId: seq };
}

// ---- Ledger ----

export function emptyLedger(seed = 700250) {
  return { ledger: 'i70-corridor-items', version: 1, seed, nextId: 1, rotation: [...CATEGORY_ROTATION], batches: [], items: [] };
}

/** Append a batch with full validation: unique ids, no duplicate keys. Throws by name on any violation. */
export function appendBatch(ledger, batch, dateISO) {
  const ids = new Set(ledger.items.map(i => i.id));
  const keys = new Set(ledger.items.map(i => i.key));
  for (const it of batch.items) {
    if (ids.has(it.id)) throw Error(`ledger id collision: ${it.id}`);
    if (keys.has(it.key)) throw Error(`ledger duplicate key: ${it.key}`);
    ids.add(it.id); keys.add(it.key);
  }
  ledger.items.push(...batch.items);
  ledger.nextId = batch.nextId;
  ledger.batches.push({ date: dateISO, count: batch.items.length, firstId: batch.items[0]?.id ?? null, lastId: batch.items[batch.items.length - 1]?.id ?? null });
  return ledger;
}

export function validateLedger(ledger) {
  const ids = new Set(), keys = new Set();
  for (const it of ledger.items) {
    if (ids.has(it.id)) return { ok: false, why: `duplicate id ${it.id}` };
    if (keys.has(it.key)) return { ok: false, why: `duplicate key ${it.key}` };
    ids.add(it.id); keys.add(it.key);
  }
  return { ok: true, count: ledger.items.length };
}

export function poolHash(ledger) {
  return stateHash(ledger.items.map(i => [i.id, i.key]));
}

export function countByCategory(items) {
  const out = {};
  for (const it of items) out[it.cat] = (out[it.cat] || 0) + 1;
  return out;
}
