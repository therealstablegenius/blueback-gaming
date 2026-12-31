// Truth Logistics — driver career ladder + company safety record
// [BUILD-COMPLETED, 2026-12-28, from Howard's approved upgrade (4),
// tweak (4) and tweak (6)].
//
// The ladder runs on the ON THE BEAT Career Ladder pattern (XP table,
// rank gates, specialization discipline) with trucking's own shape:
//   - Ranks: Yard Hand -> Hostler -> Driver -> Senior Driver ->
//     Line-Haul Driver -> Master Driver.
//   - Endorsements are ROUTE-SHAPED (Howard's tweak): DOUBLES is
//     earned on the corridor (5 clean deliveries on the I-70 KC-STL
//     leg, either direction); TRIPLES is earned on the Grand Circuit
//     freight run (a clean delivery on each of its four legs:
//     KC->STL, STL->CHI, CHI->OKC, OKC->KC). A driver hauls only
//     what they're endorsed for; singles are open to every rank.
//   - The depot board shows semi-soul drivers with visible ranks.
//     The benchmark is Wendell Brooks — the Truth Logistics corridor
//     driver from the living city's own citizen record
//     (npc_hp_logistics_wendell, "Truth Logistics semi driver
//     working the corridor lanes"). His line is the standard the
//     board measures against; he is a semi-soul citizen (statistical,
//     wake-on-talk), not a player account.
//
// The COMPANY SAFETY RECORD (tweak 6) is a depot-level stat: stops,
// citations, inspections and clean deliveries per hub and company-
// wide, kept on the hub board. Its pattern feed is what the Chief's
// review queue reads — company-level patterns (a hub stacking
// citations, a config stacking roadside failures), not only
// individual tickets. The Chief's Desk (rollout stage 6) consumes
// chiefQueueFeed(); nothing here writes to the player's own driving
// record — company paper stays company paper.

import { CONFIG_ORDER } from './truth-logistics-data.js';

export const CAREER_RANKS = Object.freeze([
  Object.freeze({ id: 'yard-hand', label: 'Yard Hand', minXp: 0 }),
  Object.freeze({ id: 'hostler', label: 'Hostler', minXp: 150 }),
  Object.freeze({ id: 'driver', label: 'Driver', minXp: 400 }),
  Object.freeze({ id: 'senior-driver', label: 'Senior Driver', minXp: 900 }),
  Object.freeze({ id: 'line-haul', label: 'Line-Haul Driver', minXp: 1600 }),
  Object.freeze({ id: 'master-driver', label: 'Master Driver', minXp: 2600 }),
]);

export const XP_AWARDS = Object.freeze({
  delivery: 55,          // a delivered load
  cleanDelivery: 25,     // delivered with no citation or failed inspection on the run
  squawkFound: 20,       // pre-trip caught a squawk yourself
  cleanInspection: 10,   // full walk-around, truck verified clean
  corridorRun: 15,       // any completed KC-STL corridor leg
});

/** The Grand Circuit freight legs, as fleet route + direction pairs. */
export const CIRCUIT_LEGS = Object.freeze([
  Object.freeze({ route: 'kc-stl', dir: 1, label: 'KC -> St. Louis' }),
  Object.freeze({ route: 'stl-chi', dir: 1, label: 'St. Louis -> Chicago' }),
  Object.freeze({ route: 'okc-chi', dir: -1, label: 'Chicago -> Oklahoma City' }),
  Object.freeze({ route: 'okc-kc', dir: -1, label: 'Oklahoma City -> KC' }),
]);
export const CORRIDOR_ROUTE = 'kc-stl';
export const DOUBLES_CORRIDOR_CLEAN = 5;

export function newDriverProfile(id = 'player') {
  return {
    id, xp: 0, deliveries: 0, cleanDeliveries: 0, earnings: 0,
    corridorClean: 0, circuitLegs: [], endorsements: [],
    inspections: 0, squawksFound: 0,
  };
}

export const rankOf = (profile) => [...CAREER_RANKS].reverse().find((r) => profile.xp >= r.minXp) || CAREER_RANKS[0];
export const hasEndorsement = (profile, kind) => profile.endorsements.includes(kind);

/** Config gate: singles open; doubles/triples need their endorsement. */
export function canHaul(profile, config) {
  if (config === 'single') return { ok: true };
  if (config === 'double') return hasEndorsement(profile, 'doubles') ? { ok: true } : { ok: false, reason: 'Doubles endorsement required — earn it on the corridor: ' + DOUBLES_CORRIDOR_CLEAN + ' clean KC–STL deliveries.' };
  if (config === 'triple') return hasEndorsement(profile, 'triples') ? { ok: true } : { ok: false, reason: 'Triples endorsement required — earn it on the Grand Circuit freight run: a clean delivery on each of its four legs.' };
  return { ok: false, reason: 'unknown configuration ' + config };
}

/**
 * Record a completed delivery. route/dir identify the fleet leg;
 * clean means no citation and no failed inspection on the run.
 * Awards XP and progresses both endorsements. Returns what changed.
 */
export function recordDelivery(profile, { route, dir = 1, config = 'single', clean = true, pay = 0 } = {}) {
  const events = [];
  profile.deliveries++;
  profile.earnings += pay;
  let xp = XP_AWARDS.delivery;
  if (clean) { profile.cleanDeliveries++; xp += XP_AWARDS.cleanDelivery; }
  if (route === CORRIDOR_ROUTE) {
    xp += XP_AWARDS.corridorRun;
    if (clean) {
      profile.corridorClean++;
      if (profile.corridorClean >= DOUBLES_CORRIDOR_CLEAN && !hasEndorsement(profile, 'doubles')) { profile.endorsements.push('doubles'); events.push('endorsement:doubles'); }
    }
  }
  const leg = CIRCUIT_LEGS.find((l) => l.route === route && l.dir === dir);
  if (leg && clean && !profile.circuitLegs.includes(leg.label)) {
    profile.circuitLegs.push(leg.label);
    if (CIRCUIT_LEGS.every((l) => profile.circuitLegs.includes(l.label)) && !hasEndorsement(profile, 'triples')) { profile.endorsements.push('triples'); events.push('endorsement:triples'); }
  }
  const before = rankOf(profile);
  profile.xp += xp;
  const after = rankOf(profile);
  if (after.id !== before.id) events.push('rank:' + after.id);
  return Object.freeze({ xpAwarded: xp, rank: after, events: Object.freeze(events) });
}

export function recordInspection(profile, { found = 0, clean = false } = {}) {
  profile.inspections++;
  profile.squawksFound += found;
  let xp = 0;
  if (found > 0) xp += XP_AWARDS.squawkFound;
  if (clean) xp += XP_AWARDS.cleanInspection;
  profile.xp += xp;
  return xp;
}

/* ---------------- the depot board (semi-soul drivers) --------------- */

/** The benchmark line — Wendell Brooks, from the citizen record. */
export const BENCHMARK_DRIVER = Object.freeze({
  name: 'Wendell Brooks', unit: 'corridor', rank: 'Line-Haul Driver',
  cleanDeliveries: 212, endorsements: Object.freeze(['doubles', 'triples']),
  note: 'Benchmark — the corridor standard. Truth Logistics semi driver, corridor lanes (citizen record npc_hp_logistics_wendell).',
});

/**
 * Board lines for semi-soul fleet drivers, derived deterministically
 * from the fleet roster: a driver's shown stats are a stable function
 * of their unit, so the board never flickers between visits. These
 * are statistical citizens (wake-on-talk), shown by unit + home hub.
 */
export function driverBoard(roster, limit = 6) {
  const rows = roster.map((u) => {
    const h = [...u.unit].reduce((a, c) => a + c.charCodeAt(0), 0);
    const clean = 40 + ((h * 37) % 160);
    return { name: u.unit + ' · ' + u.homeHub.toUpperCase() + ' driver', unit: u.unit, rank: clean > 170 ? 'Line-Haul Driver' : clean > 120 ? 'Senior Driver' : clean > 80 ? 'Driver' : 'Hostler', cleanDeliveries: clean, endorsements: clean > 120 ? ['doubles', 'triples'] : clean > 80 ? ['doubles'] : [] };
  }).sort((a, b) => b.cleanDeliveries - a.cleanDeliveries).slice(0, limit);
  return Object.freeze([BENCHMARK_DRIVER, ...rows]);
}

/* ---------------- company safety record (tweak 6) ------------------ */

export const SAFETY_EVENTS = Object.freeze(['stop', 'citation', 'inspection-pass', 'inspection-fail', 'clean-delivery', 'squawk-found']);

export function newSafetyRecord() {
  const blank = () => ({ stops: 0, citations: 0, inspectionsPassed: 0, inspectionsFailed: 0, cleanDeliveries: 0, squawksFound: 0 });
  return { company: blank(), hubs: { okc: blank(), kc: blank(), stl: blank(), chi: blank() }, log: [] };
}

export function recordSafety(rec, hub, type, note = '') {
  const bump = (b) => {
    if (type === 'stop') b.stops++;
    else if (type === 'citation') b.citations++;
    else if (type === 'inspection-pass') b.inspectionsPassed++;
    else if (type === 'inspection-fail') b.inspectionsFailed++;
    else if (type === 'clean-delivery') b.cleanDeliveries++;
    else if (type === 'squawk-found') b.squawksFound++;
  };
  bump(rec.company); if (rec.hubs[hub]) bump(rec.hubs[hub]);
  rec.log.push({ hub, type, note, at: Date.now() });
  if (rec.log.length > 400) rec.log.splice(0, rec.log.length - 400);
  return rec;
}

/** Depot-level stat line for the hub board. */
export const safetyLine = (b) => `stops ${b.stops} · citations ${b.citations} · inspections ${b.inspectionsPassed} passed / ${b.inspectionsFailed} failed · clean deliveries ${b.cleanDeliveries}`;

/**
 * What the Chief's review queue reads: company-level PATTERNS.
 * A hub with 3+ citations, a company inspection-failure rate over
 * 25% on 8+ inspections, or any hub whose stops outrun its clean
 * deliveries 2:1 — each becomes one queue entry naming the pattern,
 * never a person's name.
 */
export function chiefQueueFeed(rec) {
  const out = [];
  for (const [hub, b] of Object.entries(rec.hubs)) {
    if (b.citations >= 3) out.push({ kind: 'company-pattern', scope: hub, note: `${hub.toUpperCase()} depot: ${b.citations} citations on company paper — pattern review for the Chief.` });
    if (b.stops >= 4 && b.cleanDeliveries < b.stops / 2) out.push({ kind: 'company-pattern', scope: hub, note: `${hub.toUpperCase()} depot: ${b.stops} stops against ${b.cleanDeliveries} clean deliveries — stops outrunning clean work 2:1.` });
  }
  const c = rec.company, insp = c.inspectionsPassed + c.inspectionsFailed;
  if (insp >= 8 && c.inspectionsFailed / insp > 0.25) out.push({ kind: 'company-pattern', scope: 'company', note: `Company-wide: ${c.inspectionsFailed} of ${insp} roadside inspections failed — a maintenance pattern, not a driver.` });
  return Object.freeze(out);
}

export { CONFIG_ORDER };
