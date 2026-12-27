// KC3D CITIZEN STANDING — the ConsequenceLedger pattern (SimKit v2) applied
// to the city: the player's standing with each neighbourhood, kept as an
// append-only journal of named entries, never a bare number that moves for
// reasons nobody can read. Every lab system in the city (barbershop, works
// yard, rec centre, courthouse) applies its outcomes here, so work done on
// Troost is remembered on Troost — and a bad day at the courthouse is
// remembered there too. Standing gates what work citizens offer: strangers
// get walk-in work; a known pair of hands gets the regulars, the key jobs,
// and the benefit of the doubt.
//
// Local only: the journal serialises to this device and nowhere else. No
// personal data — the citizens are the game's statistical semi-souls
// (wake-on-talk profiles), and the player is a role, not a record.
import { EventBus } from './simkit-core.js';
import { ALL_DISTRICTS as DISTRICTS } from './kc-grid.js';

export const STANDING_SCHEMA = 'blueback-simkit-1';
export const STANDING_MIN = -100, STANDING_MAX = 100;

/** Standing bands, named the way the street names them. */
export const BANDS = Object.freeze([
  { min: 60, id: 'family', label: 'Family — they save you a chair and a plate' },
  { min: 30, id: 'known-good', label: 'Known good — your name travels ahead of you' },
  { min: 5, id: 'known', label: 'Known — faces nod when you pass' },
  { min: -15, id: 'stranger', label: 'Stranger — walk-in work only' },
  { min: -45, id: 'watched', label: 'Watched — doors open slower' },
  { min: -100, id: 'cold', label: 'Cold — the block has decided, for now' },
]);
export const bandFor = (value) => BANDS.find((b) => value >= b.min) || BANDS[BANDS.length - 1];

/**
 * What a district offers at a given standing. Every lab system reads its
 * offers through here, so the gate is one rule, stated once.
 */
export function offersFor(value) {
  const band = bandFor(value);
  return {
    band: band.id,
    walkIns: true,                                  // always: the city never fully closes
    regulars: value >= 5,                           // regulars ask for you by name
    keyJobs: value >= 30,                           // the work that matters to the block
    benefitOfDoubt: value >= 30,                    // one mistake is a story, not a verdict
    vouched: value >= 60,                           // citizens vouch for you to other districts
  };
}

export class CitizenStanding {
  constructor({ bus = new EventBus(), journal = [], now = () => Date.now() } = {}) {
    this.bus = bus;
    this.now = now;
    this.journal = journal.map((e) => ({ ...e })); // append-only; corrections are new entries
    this.byDistrict = new Map();
    for (const e of this.journal) this.#tally(e);
  }
  #tally(e) {
    const cur = this.byDistrict.get(e.district) || 0;
    this.byDistrict.set(e.district, Math.max(STANDING_MIN, Math.min(STANDING_MAX, cur + e.delta)));
  }
  /** Standing in one district (by DISTRICTS id), 0 if the journal is silent there. */
  of(district) { return this.byDistrict.get(district) || 0; }
  /** Citywide reputation: the mean of districts the player has actually touched. */
  get citywide() {
    if (!this.byDistrict.size) return 0;
    return Math.round([...this.byDistrict.values()].reduce((a, b) => a + b, 0) / this.byDistrict.size);
  }
  band(district) { return bandFor(this.of(district)); }
  offers(district) { return offersFor(this.of(district)); }
  /**
   * Apply one named outcome. `source` is the system ('barbershop',
   * 'works-yard', 'rec-swim', 'courthouse'), `reason` is the sentence the
   * report card will quote. Returns the journal entry.
   */
  apply({ district, delta, source, reason }) {
    if (!DISTRICTS.some((d) => d.id === district)) throw Error('Unknown district: ' + district);
    if (!Number.isFinite(delta)) throw Error('Standing delta must be a number');
    const entry = { t: this.now(), district, delta: Math.round(delta), source: String(source), reason: String(reason).slice(0, 200) };
    this.journal.push(entry);
    this.#tally(entry);
    this.bus.emit('standing', { ...entry, value: this.of(district), band: this.band(district).id });
    return entry;
  }
  /** The standing panel's rows: every district, touched or not, in map order. */
  panel() {
    return DISTRICTS.map((d) => {
      const value = this.of(d.id), band = bandFor(value);
      return { id: d.id, name: d.name, value, band: band.id, bandLabel: band.label, offers: offersFor(value) };
    });
  }
  /** Journal entries for one district, newest last — the evidence behind the number. */
  history(district) { return this.journal.filter((e) => e.district === district); }
  serialize() { return JSON.stringify({ schema: STANDING_SCHEMA, journal: this.journal }); }
  static restore(json, opts = {}) {
    try {
      const d = JSON.parse(json);
      if (!d || !Array.isArray(d.journal)) return new CitizenStanding(opts);
      return new CitizenStanding({ ...opts, journal: d.journal.filter((e) => e && DISTRICTS.some((x) => x.id === e.district) && Number.isFinite(e.delta)) });
    } catch { return new CitizenStanding(opts); }
  }
}
