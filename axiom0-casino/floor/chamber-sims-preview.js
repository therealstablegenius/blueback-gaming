// PREVIEW-READY BUILDS — one module the Chamber preview (and any host
// page) can embed to run the real action sims. Every export is the actual
// game core, not a mock: as each sim verified, its preview tab runs this.
// No Q&A decks are exported from here — the deck modules stay off the
// primary path by design (Howard, 2026-12-26).
export { KenworthTriples, KW, KENWORTH_DISCLAIMER } from './kenworth-triples.js';
export { Helicopter, HELI, HELI_DISCLAIMER, heliGround } from './heli-core.js';
export { Checkride, WEATHERS, RWY, fidelityBattery, measureTakeoff, measureStall, FLIGHT_DISCLAIMER } from './chamber-flight.js';
export { DiscoveryFlight, DISCOVERY_ROUTE, DISCOVERY_PILOT, APPROACH_TOLERANCES, DISCOVERY_DISCLAIMER } from './discovery-flight.js';
export { ChairSim, referenceCut, STYLES, GUARDS, CHAIR_DISCLAIMER } from './barber-chair.js';
export { CrossingSim, UnderpassSim, CROSSING, UNDERPASS } from './truth-ave-action.js';
export { EvidenceSim, TrialSim, BAYS, TRIAL } from './court-action.js';
export { WalkaroundSim, TowerSim, STATIONS, TOWER, KMKC_DISCLAIMER } from './kmkc-action.js';
export { DeckSim, DECK } from './swim-action.js';
export { MACHINES, machineById, primaryRoutes, GRADE_PRICE } from './chamber-machines.js';
export { CreditLedger, splitPrice, SPLIT } from './chamber-economy.js';
export { CHAMBER, LIVERIES, sponsorInventory } from './chamber-brand.js';
