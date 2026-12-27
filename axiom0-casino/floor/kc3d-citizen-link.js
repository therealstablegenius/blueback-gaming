// KC3D CITIZEN LINK — one citizenry for every game in the city.
//
// The citizens are Kansas City in 3D's semi-souls: statistical profiles with
// wake-on-talk dialogue (kc-souls.js) — deterministic, named, with jobs,
// streets, temperaments and a local memory book. This link is the single
// connection every system reads and writes through:
//
//   • The Yard Court (and the courthouse arcs here) draw defendants,
//     witnesses and jurors from the citizenry — real profiles, not extras.
//   • Outcomes WRITE BACK: a case becomes a memory in the citizen's book,
//     moves the player's standing in the citizen's home district, and
//     surfaces in the citizen's later dialogue (kc-souls line() reads the
//     memory book when asked what they remember).
//   • Every lab system registers its participants here — the man whose
//     fade you fixed on Troost on Tuesday can be Thursday's witness,
//     because there is one registry, not one cast per game.
//
// Memory and standing live on this device only. Semi-souls are statistical
// profiles with scripted/wake-on-talk lines — nothing here is or claims to
// be a sentient person.
import { EventBus } from './simkit-core.js';
import { DISTRICTS, STL_DISTRICTS, ALL_DISTRICTS } from './kc-grid.js';
import { soul, describe, line, whereNow, MemoryBook, roll, POP } from './kc-souls.js';

const STREETS = ['Troost Ave', 'Prospect Ave', 'The Paseo', 'Independence Ave', 'Main St', 'Wornall Rd', 'Holmes St', 'Woodland Ave', 'E 31st St', 'E 63rd St', 'Swope Pkwy', 'Grand Blvd'];
export const districtOf = (id) => {const list=id<50000?DISTRICTS:STL_DISTRICTS;return list[Math.floor(roll(id,77)*list.length)].id;};
export const streetOf = (id) => {const list=id<50000?STREETS:['Grand Blvd','Kingshighway Blvd','Delmar Blvd','Jefferson Ave','Broadway','Gravois Ave','Natural Bridge Ave'];return list[Math.floor(roll(id,78)*list.length)];};

export class CitizenLink {
  constructor({ standing = null, bus = new EventBus(), memory = new MemoryBook(), day = 1 } = {}) {
    this.standing = standing; this.bus = bus; this.memory = memory; this.day = day;
    this.registry = new Map(); // `${system}:${id}` -> {system, id, role}
    this.journal = [];         // every registration and outcome, in order
  }
  /** A citizen, whole: profile, home district, street, memories, standing there. */
  profile(id) {
    const s = soul(id); if (!s) return null;
    const district = districtOf(id);
    return {
      id, soul: s, name: s.name, job: s.job, workplace: s.workplace,
      district, districtName: (ALL_DISTRICTS.find((d) => d.id === district) || {}).name || district,
      street: streetOf(id), describe: describe(s), where: whereNow(s, 12, this.day),
      memories: this.memory.of(id),
      standingHere: this.standing ? this.standing.of(district) : 0,
      systems: this.metAt(id),
    };
  }
  /**
   * Register a participant. Every lab system calls this for every citizen
   * it touches — client, crew, swimmer, witness — so the registry is the
   * whole city's cast list, and metAt() can prove the overlap.
   */
  register(system, id, role) {
    if (!soul(id)) throw Error('No such citizen: ' + id);
    const key = system + ':' + id;
    const entry = { system, id, role, day: this.day };
    this.registry.set(key, entry);
    this.journal.push({ kind: 'register', ...entry });
    this.bus.emit('citizen', { kind: 'register', system, id, role });
    return entry;
  }
  /** Which systems this citizen has appeared in, and as what. */
  metAt(id) {
    return [...this.registry.values()].filter((e) => e.id === id).map((e) => ({ system: e.system, role: e.role }));
  }
  /** All registered participants, optionally for one system. */
  participants(system = null) {
    return [...this.registry.values()].filter((e) => !system || e.system === system);
  }
  /** Citizen ids whose home district is `district` (deterministic scan of the roll). */
  idsInDistrict(district, limit = POP) {
    const out = [];
    for (let id = 0; id < POP && out.length < limit; id++) if (districtOf(id) === district) out.push(id);
    return out;
  }
  /**
   * Draw a court panel from the citizenry: a defendant from the case
   * district, witnesses from the same streets, jurors from across the city.
   * Deterministic in the seed — the same case always empanels the same
   * people, and nobody serves two roles in one case.
   */
  drawPanel(seed, { district, witnesses = 2, jurors = 6 } = {}) {
    const locals = this.idsInDistrict(district);
    if (locals.length < witnesses + 2) throw Error('District too small to empanel: ' + district);
    const pickFrom = (pool, k, salt) => pool[Math.floor(roll(seed, salt) * pool.length)];
    const used = new Set();
    const take = (pool, salt) => { let c = pickFrom(pool, 0, salt); let guard = 0; while (used.has(c) && guard++ < 500) c = pool[(pool.indexOf(c) + 1) % pool.length]; used.add(c); return c; };
    const defendant = take(locals, 101);
    const witnessIds = Array.from({ length: witnesses }, (_, i) => take(locals, 202 + i));
    const citywide = [];
    const offset=district.startsWith('stl-')?50000:0, size=offset?75000:50000;const pool=Array.from({length:size},(_,i)=>i+offset);for (let i = 0; i < jurors; i++) citywide.push(take(pool, 303 + i));
    return { defendant, witnesses: witnessIds, jurors: citywide };
  }
  /**
   * How the court weighs a citizen's word: temperament (grit, openness)
   * read off the profile, shaded by their history — a citizen who has
   * already been through a case in this city gives more guarded testimony.
   */
  credibility(id) {
    const s = soul(id); if (!s) return 0;
    let c = (s.temperament.grit * 0.55 + s.temperament.openness * 0.45) / 100;
    const courtMemories = this.memory.of(id).filter((m) => /court|case|verdict|witness|juror|defendant/i.test(m.text)).length;
    if (courtMemories) c = Math.max(0.1, c - 0.08 * courtMemories);
    return Math.round(c * 100) / 100;
  }
  /**
   * Write an outcome back to a citizen: it becomes a memory in their book
   * (their later dialogue can recall it), and it moves the player's
   * standing in the citizen's home district by `standingDelta`.
   * Returns the memory, the standing entry, and the line the citizen says
   * about it afterwards — the consequence, in their own voice.
   */
  recordOutcome(id, { text, standingDelta = 0, source = 'courthouse' } = {}) {
    const s = soul(id); if (!s) throw Error('No such citizen: ' + id);
    this.memory.add(id, text, this.day);
    const district = districtOf(id);
    const entry = standingDelta && this.standing
      ? this.standing.apply({ district, delta: standingDelta, source, reason: text })
      : null;
    const memories = this.memory.of(id);
    const afterwards = line(s, 'remember', false, memories);
    const rec = { kind: 'outcome', id, district, text, standingDelta, day: this.day };
    this.journal.push(rec);
    this.bus.emit('citizen', { kind: 'outcome', id, district, standingDelta });
    return { memory: memories[memories.length - 1], standingEntry: entry, afterwards };
  }
  serialize() { return JSON.stringify({ journal: this.journal, registry: [...this.registry.values()] }); }
}
