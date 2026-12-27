// THE MACHINE REGISTRY — every simulator asset in the game, as data.
// Afrosphere Chamber of Commerce / Blueback Simulator Line. Each entry:
// the machine, its Aerospace-Grade (AEROSPACE-GRADE-SPEC.md — the grade
// listed is the highest whose test battery passes in this build), its
// PRIMARY ROUTE and what that route opens (primary routes open action
// sims, never quizzes — a deck-first route names the action sim it now
// resolves to), where it lives in the world, the rig it resolves through
// the RigRegistry, its DRAFT seat price in play credits, its unlock gate,
// its citizen operator, and its sponsor signage slots (draft inventory).
import { LIVERIES, VENUE_SLOTS, liveryOf } from './chamber-brand.js';

export const GRADE_PRICE = Object.freeze({ 1: 25, 2: 40, 3: 60, 4: 100 }); // DRAFT play-credit seat price by grade
const M = (e) => Object.freeze({ brand: 'Afrosphere Chamber of Commerce', currency: 'play credits', crew: null, jobs: null, rideAlong: false, ...e, livery: liveryOf(e.id), slots: (liveryOf(e.id)?.slots || []) });

export const MACHINES = Object.freeze([
  M({ id: 'kenworth-triples', name: 'Kenworth Triple Bottom', kind: 'sim', core: 'kenworth-triples.js',
    grade: { before: 1, now: 2, basis: 'Grade 2 systems proven: per-trailer loads change pull and stopping within the stated band, coupling/uncoupling at the hitches, air interlock, backing scored.' },
    route: { path: '/kenworth', opens: 'chamber-sims.html?machine=kenworth-triples — the triples rig, driven' },
    home: { system: 'kc3d-works', place: 'City Works Yard', district: 'west-bottoms' }, rig: 'kenworth-triples',
    priceCredits: 40, unlock: { standing: 0, note: 'Yard runs open to all; the River Market route run wants the walk-around done.' }, operator: { role: 'works crew lead', system: 'kc3d-works' } }),
  M({ id: 'dump-single', name: 'City Works Dump Truck', kind: 'sim', core: 'dump-sim.js (dump program)',
    grade: { before: 0, now: 2, basis: 'Grade 2 per the dump program\u2019s own record: interlock pair, bed hydraulics with mass transfer, load-dependent braking, wear and inspection hold.' },
    route: { path: '/dump-sim', opens: 'dump-sim.html — the dump truck sim, a full driven shift (dump program build)' },
    home: { system: 'kc3d-works', place: 'City Works Yard', district: 'west-bottoms' }, rig: 'dump-single',
    crew: Object.freeze({ driver: 'named citizen driver (citizen link)', spotter: 'named citizen spotter (citizen link)' }),
    jobs: 'City Works loop — works jobs on live city routes, run by the crew',
    rideAlong: true,
    priceCredits: 40, unlock: { standing: 0 }, operator: { role: 'works crew', system: 'kc3d-works' } }),
  M({ id: 'afrosphere-one', name: 'Afrosphere One — Helicopter', kind: 'sim', core: 'heli-core.js',
    grade: { before: 0, now: 2, basis: 'Grade 2 systems: the audit\u2019s density gap is closed — the rotor breathes the shared ISA standard atmosphere (standards/isa-atmosphere.js); hover collective tracks 1/σ within 2% at ISA sea level, 2,000 m and a hot-day density altitude, and past the OGE hover ceiling (~7,900 m density altitude) the hover is honestly unavailable — at a hot-day 8,167 m density altitude she settles at full collective. The fix also recalibrated the hover trim to the dynamics\u2019 own equilibrium (0.456 = G/maxLift). Ground effect and torque coupling measured, VRS state modeled, deterministic hash.' },
    route: { path: '/heli', opens: 'chamber-sims.html?machine=afrosphere-one — the helicopter, flown from the KMKC pad' },
    home: { system: 'kmkc-air', place: 'KMKC Helipad', district: 'river-market' }, rig: 'afrosphere-one',
    priceCredits: 40, unlock: { standing: 0, note: 'The City Hall roof pad wants a clean KMKC pad record first.' }, operator: { role: 'rotary instructor', system: 'kmkc-air' } }),
  M({ id: 'chamber-flight', name: 'Chamber Flight — the Hangar at KMKC', kind: 'sim', core: 'chamber-flight.js on jet-core.js',
    grade: { before: 2, now: 3, basis: 'Grade 3 fidelity battery passes 12/12: liftoff within +8% of Vr for all five aircraft, takeoff roll grows in thin air, SJ50 stall pinned at its measured break. Two documented deviations were found and recorded by the battery, not hidden: the Mule\u2019s table Vr (62 kt) sat below its own stall speed and the Longbow\u2019s (118 kt) measured +8.05% — both Vr values corrected in jet-core.js (76 / 124 kt); the SJ50 header\u2019s ~67 kt stall figure measures 76 kt in the model and is pinned as a deviation for Howard. The battery also exposed two pre-existing kernel breaks at HEAD (a duplicate-declaration SyntaxError and an external-force overwrite in aerospace-core.js) that had frozen all kernel-mode flight; both root-fixed.' },
    route: { path: '/flight', opens: 'chamber-sims.html?machine=chamber-flight — a checkride in the aircraft you pick' },
    home: { system: 'kmkc-air', place: 'KMKC Hangar', district: 'river-market' }, rig: null,
    priceCredits: 60, unlock: { standing: 5, note: 'Gusty-front checkrides want standing 5 (regulars) at KMKC.' }, operator: { role: 'flight instructor', system: 'kmkc-air' } }),
  M({ id: 'discovery-flight', name: 'Discovery Flight — Wheeler Downtown Airport', kind: 'experience', core: 'discovery-flight.js on jet-core.js + kmkc-action.js',
    grade: { before: 0, now: 1, basis: 'Grade 1 experience loop on the Grade 3 flight core: walkaround performed as actions, both modes flown end-to-end in tests (circuit waypoints in order, landing at Wheeler), instructor takeover proven outside approach tolerances.' },
    route: { path: '/discovery-flight', opens: 'chamber-sims.html?machine=discovery-flight — a discovery flight out of KMKC, guest ride or first lesson' },
    home: { system: 'kmkc-air', place: 'KMKC — Wheeler Downtown Airport', district: 'river-market' }, rig: null,
    crew: Object.freeze({ pilot: 'citizen pilot (citizen link — standing and memory like the other crews)' }),
    jobs: 'Discovery circuit: downtown, the riverfront, the stadiums district, the Truth Ave corridor from the air, home to Wheeler',
    rideAlong: true,
    priceCredits: 60, unlock: { standing: 0, note: 'Guest mode open to all; first-lesson mode is the same seat — the pilot instructs.' }, operator: { role: 'discovery pilot (citizen)', system: 'kmkc-air' } }),
  M({ id: 'sky-run', name: 'Sky Run Paramotor', kind: 'sim', core: 'paramotor-core.js (shipped page)',
    grade: { before: 2, now: 2, basis: 'Full sim as shipped: fuel, thermals, tricks, reserve, kernel track. Branded and registered this pass; no increment built.' },
    route: { path: '/sky-run', opens: 'paramotor.html — the powered paraglider over Missouri' },
    home: { system: 'estates', place: 'Bluff House field', district: 'river-market' }, rig: null,
    priceCredits: 40, unlock: { standing: 0 }, operator: { role: 'field host', system: 'estates' } }),
  M({ id: 'apex-300', name: 'Apex 300 — KC3D Fly Mode', kind: 'sim', core: 'aero-models.js DuctedCraft on kc-flight.js',
    grade: { before: 2, now: 2, basis: 'Full sim as shipped in KC3D: kernel track, density-coupled fans, 300 mph cap. Branded and registered this pass.' },
    route: { path: '/kc-3d', opens: 'kc-3d.html — the city, with the Apex on its kernel track' },
    home: { system: 'kc3d', place: 'Kansas City in 3D', district: 'downtown' }, rig: null,
    priceCredits: 40, unlock: { standing: 0 }, operator: { role: 'city host', system: 'kc3d' } }),
  M({ id: 'the-chair', name: 'The Chair — Barber Workstation', kind: 'sim', core: 'barber-chair.js in kc3d-barber.js',
    grade: { before: 0, now: 1, basis: 'Grade 1 operable chair: stroke-worked tools on a hair field, graded from the result on the head. The deck workflow is retired as the core loop.' },
    route: { path: '/the-chair', opens: 'chamber-sims.html?machine=the-chair — the chair, worked by hand inside a ShopDay' },
    home: { system: 'kc3d-barber', place: 'The Chair on Troost', district: '35th-prospect' }, rig: null,
    priceCredits: 25, unlock: { standing: 0 }, operator: { role: 'barber (citizen)', system: 'kc3d-barber' } }),
  M({ id: 'truth-ave-crossing', name: 'Truth Ave — Crossing at 33rd', kind: 'action', core: 'truth-ave-action.js CrossingSim',
    grade: { before: 0, now: 1, basis: 'The pedestrian drill, converted: you walk the four lanes at Troost & 33rd. No questions remain in it.' },
    route: { path: '/crossing-drill', opens: 'chamber-sims.html?machine=truth-ave-crossing — the crossing, walked' },
    home: { system: 'truth-ave', place: 'Troost Ave at E 33rd St', district: '35th-prospect' }, rig: null,
    priceCredits: 10, unlock: { standing: 0 }, operator: { role: 'street host', system: 'truth-ave' } }),
  M({ id: 'truth-ave-underpass', name: 'Truth Ave — the Low Bridge', kind: 'action', core: 'truth-ave-action.js UnderpassSim',
    grade: { before: 0, now: 1, basis: 'The low-bridge drill, converted: stack the load by hand, then drive the Independence Ave underpass.' },
    route: { path: '/low-bridge', opens: 'chamber-sims.html?machine=truth-ave-underpass — the underpass, driven' },
    home: { system: 'truth-ave', place: 'Independence Ave underpass', district: 'northeast' }, rig: null,
    priceCredits: 15, unlock: { standing: 0 }, operator: { role: 'street host', system: 'truth-ave' } }),
  M({ id: 'court-evidence', name: 'Yard Court — Evidence Handling', kind: 'action', core: 'court-action.js EvidenceSim',
    grade: { before: 0, now: 1, basis: 'The evidence decks, converted: items are grabbed, inspected, sealed and shelved by hand; custody breaks are actions. The /court-evidence route is repointed here — the deck page is off the primary path.' },
    route: { path: '/court-evidence', opens: 'chamber-sims.html?machine=court-evidence — the intake table, worked (repointed from the deck page)' },
    home: { system: 'yard-court', place: 'Courthouse basement, records level', district: 'city-hall' }, rig: null,
    priceCredits: 20, unlock: { standing: 0 }, operator: { role: 'court clerk (citizen)', system: 'yard-court' } }),
  M({ id: 'trial-actions', name: 'Yard Court — Trial Actions', kind: 'action', core: 'court-action.js TrialSim',
    grade: { before: 0, now: 1, basis: 'The courthouse decks, converted: witnesses called in your order, exhibits in their windows, objections in theirs; the verdict is computed from the record.' },
    route: { path: '/trial', opens: 'chamber-sims.html?machine=trial-actions — a trial, worked' },
    home: { system: 'yard-court', place: 'The Yard Court', district: 'city-hall' }, rig: null,
    priceCredits: 25, unlock: { standing: 0 }, operator: { role: 'Judge Howard (citizen bench)', system: 'yard-court' } }),
  M({ id: 'kmkc-walkaround', name: 'KMKC — the Walkaround', kind: 'action', core: 'kmkc-action.js WalkaroundSim',
    grade: { before: 0, now: 1, basis: 'The walkaround deck, converted: stations are walked and worked; findings are in the world to be found and handled.' },
    route: { path: '/walkaround', opens: 'chamber-sims.html?machine=kmkc-walkaround — the Skylark, walked' },
    home: { system: 'kmkc-air', place: 'KMKC apron', district: 'river-market' }, rig: null,
    priceCredits: 20, unlock: { standing: 0 }, operator: { role: 'line crew (citizen)', system: 'kmkc-air' } }),
  M({ id: 'kmkc-tower', name: 'KMKC — the Tower', kind: 'action', core: 'kmkc-action.js TowerSim',
    grade: { before: 0, now: 1, basis: 'The ATC decks, converted: live traffic on a scope, vectored home by your hand; separation is physics, not a quiz.' },
    route: { path: '/tower', opens: 'chamber-sims.html?machine=kmkc-tower — the tower scope, worked' },
    home: { system: 'kmkc-air', place: 'KMKC tower', district: 'river-market' }, rig: null,
    priceCredits: 25, unlock: { standing: 0 }, operator: { role: 'tower chief (citizen)', system: 'kmkc-air' } }),
  M({ id: 'rec-deck', name: 'The Rec on Swope — Deck Actions', kind: 'action', core: 'swim-action.js DeckSim',
    grade: { before: 0, now: 1, basis: 'The swim deck, converted: the five-point checklist is physically worked, the spot is made on foot, the ring is thrown by hand.' },
    route: { path: '/rec-deck', opens: 'chamber-sims.html?machine=rec-deck — the deck, worked' },
    home: { system: 'kc3d-swim', place: 'The Rec on Swope', district: 'blue-hills' }, rig: null,
    priceCredits: 15, unlock: { standing: 0 }, operator: { role: 'deck lead (citizen)', system: 'kc3d-swim' } }),
]);

/** Ticketed experiences (Afrosphere Chamber of Commerce catalog,
 *  kc3d-tickets-catalog.js) with their DRAFT in-game seat prices. The
 *  real-money rail stays behind kc3d-tickets' sales gate, untouched;
 *  these prices are the in-game play-credit economy only. */
export const EXPERIENCE_PRICES = Object.freeze({
  'ride-works': 20, 'ride-rec': 15, 'courthouse-gallery': 20,
  'remote-rig-class': 80, 'remote-rig-free': 50, 'river-passenger': 25,
  'helm-school': 45, 'chair-guest': 20, 'history-tour': 15,
  'discovery-flight': 60,
});
export const EXPERIENCE_UNLOCKS = Object.freeze({
  'remote-rig-free': Object.freeze({ standing: 30, note: 'Free drive opens at standing 30 (key jobs) AND after the instructor class has run — the catalog\u2019s own rule.' }),
  'helm-school': Object.freeze({ standing: 5, note: 'Regulars (standing 5) and up.' }),
});

export const machineById = (id) => MACHINES.find(m => m.id === id) || null;
export function primaryRoutes() { return MACHINES.map(m => ({ id: m.id, path: m.route.path, opens: m.route.opens })); }
export { LIVERIES, VENUE_SLOTS };
