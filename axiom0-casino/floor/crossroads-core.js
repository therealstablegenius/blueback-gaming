/**
 * CROSSROADS: The Ninth Frequency — the rules. No DOM, no Three.js, so the tests can play it.
 * The story is Howard's (crossroads-book.js). What his script asks the player to do is built here, and only that:
 * search the studio, track a frequency, keep the photographs from moving while you look away, cross between 1956 and now,
 * walk Troost as G, travel the other Kansas City, weigh nine witnesses, decode seven transmissions, outrun the flood, choose.
 * Lines marked GAME TEXT are short words the game needs that the script leaves open (what a witness says, what a dial reads).
 * They are ours, kept apart, and say nothing the script does not.
 */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SAVE = 'crossroads.act', CHOICE = 'crossroads.choice'; // the choice is carried into Slaughterhouse 9 and G in Yo Troost

/** Real places (latitude, longitude) for every act's map anchor in the scene breakdown. */
export const PLACES = Object.freeze({
  studio: { name: 'Crossroads · 19th Street', lat: 39.0888, lon: -94.5818 },
  gallery: { name: 'Crossroads near 18th Street', lat: 39.0905, lon: -94.5809 },
  vine: { name: '18th and Vine', lat: 39.0912, lon: -94.5634 },
  troost31: { name: '31st and Troost', lat: 39.0703, lon: -94.5715 },
  armour: { name: 'Armour Boulevard and Troost', lat: 39.0640, lon: -94.5714 },
  troost39: { name: '39th and Troost', lat: 39.0571, lon: -94.5713 },
  prospect: { name: 'Prospect Avenue', lat: 39.0771, lon: -94.5525 },
  troostMid: { name: 'Troost Avenue', lat: 39.0703, lon: -94.5715 },
  independence: { name: 'Independence Avenue', lat: 39.1101, lon: -94.5577 },
});
/** Act V: the nine districts his script names, in his order. */
export const DISTRICTS = Object.freeze([
  { id: 'crossroads', name: 'Crossroads', lat: 39.0888, lon: -94.5818 },
  { id: 'downtown', name: 'Downtown and City Hall', lat: 39.0998, lon: -94.5783 },
  { id: 'bottoms', name: 'West Bottoms', lat: 39.1030, lon: -94.6010 },
  { id: 'market', name: 'River Market', lat: 39.1095, lon: -94.5830 },
  { id: 'swblvd', name: 'Southwest Boulevard', lat: 39.0868, lon: -94.5960 },
  { id: 'troost', name: 'Troost Avenue', lat: 39.0703, lon: -94.5715 },
  { id: 'prospect', name: 'Prospect Avenue', lat: 39.0771, lon: -94.5525 },
  { id: 'independence', name: 'Independence Avenue', lat: 39.1101, lon: -94.5577 },
  { id: 'i70', name: 'I-70 and connecting corridors', lat: 39.0990, lon: -94.5640 },
]);

/** Act I: the handheld frequency detector. Strength 0..1 from distance; it clicks faster as it climbs. */
export function signal(d, reach = 140) { return clamp(1 - d / reach, 0, 1) ** 1.6; }
export const ticks = (s) => (s <= 0 ? 0 : 1 + s * 11); // clicks a second

/**
 * Act II: the figures in the photographs move only when the player looks away.
 * look: the player's facing (radians, -z forward like the camera), at: player x,z. Returns whether each figure may move.
 */
export function seen(px, pz, yaw, fx, fz, cone = 0.62, flash = false) {
  if (flash) return true; const a = Math.atan2(-(fx - px), -(fz - pz)); let d = (a - yaw) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
  return Math.abs(d) < cone;
}
export class Gallery {
  constructor({ figures = 6, photos = 3 } = {}) { this.left = photos; this.isaiah = false; this.out = false; this.charge = 1; this.flash = 0; this.caught = 0; this.figures = figures; }
  /** Intermittent camera flashes: one every 2.2 s at most. Returns true when it fires. */
  fire() { if (this.charge < 1) return false; this.charge = 0; this.flash = 0.35; return true; }
  step(dt) { this.charge = Math.min(1, this.charge + dt / 2.2); this.flash = Math.max(0, this.flash - dt); }
  get lit() { return this.flash > 0; }
  get done() { return this.left === 0 && this.isaiah && this.out; }
}

/** Act III: two Kansas Citys at once. Memories show only in the layer they belong to. */
export const MEMORIES = Object.freeze([ // GAME TEXT: where each piece of the missing person's last night was left
  { id: 'm1', layer: 1956, label: 'A ticket stub at the club door', dx: -14, dz: -10 },
  { id: 'm2', layer: 2026, label: 'A missing-person flyer on the pole', dx: 12, dz: -22 },
  { id: 'm3', layer: 1956, label: 'A man waiting for a streetcar that no longer runs', dx: 22, dz: 8 },
  { id: 'm4', layer: 2026, label: 'The same corner, the same coat, on a phone video', dx: -20, dz: 18 },
]);
export class Layers {
  constructor() { this.year = 2026; this.got = new Set(); }
  flip() { this.year = this.year === 2026 ? 1956 : 2026; return this.year; }
  can(m) { return m.layer === this.year && !this.got.has(m.id); }
  take(m) { if (!this.can(m)) return false; this.got.add(m.id); return true; }
  get pieces() { return this.got.size; } // each memory reveals another piece of the hidden street map
  get done() { return this.got.size === MEMORIES.length; }
}

/** Act IV: G's sight. Some people on Troost are false versions; in G's sight they cast no shadow. */
export const DISTURBANCES = Object.freeze([ // GAME TEXT: the three places on the walk south his script names
  { at: 'troost31', label: 'The streetlight that flickers in time with your steps' },
  { at: 'armour', label: 'A doorway on Armour that opens onto another year' },
  { at: 'troost39', label: 'A bus stop where the same woman has waited since morning' },
]);

/** Act VI: nine witnesses. Some offer truthful memories; others, fabricated histories designed to alter who Malcolm is. */
export const WITNESSES = Object.freeze([ // GAME TEXT: their memories; true means it matches what the player has seen
  { who: 'A bus driver', memory: 'You rode my route every night in 1999. Always got off at the same stop and never paid.', true: false },
  { who: 'A woman outside her home', memory: 'You carried my groceries up these steps the winter the power went out.', true: true },
  { who: 'A man at the barbershop', memory: 'You had that scar before you could walk. Your daddy said you were born with it.', true: false },
  { who: 'A deacon locking the church', memory: 'You were at the radio station the night the lights went out on 19th Street.', true: true },
  { who: 'A teenager on a bike', memory: 'My uncle says you died in a fire on Prospect. He went to the funeral.', true: false },
  { who: 'A woman at the laundromat', memory: 'You asked me about a photograph from 1956. You looked scared of it.', true: true },
  { who: 'A man waiting for the bus', memory: 'You never had a mother. You told me so yourself.', true: false },
  { who: 'A corner-store clerk', memory: 'Imani came in looking for you. She said the map had you inside a wall.', true: true },
  { who: 'An old man on a porch', memory: 'You found G on Troost. Everybody who finds G was already looking.', true: true },
]);
export class Witnesses {
  constructor() { this.heard = new Map(); }
  /** keep: true makes the memory permanent; false lets it go. */
  judge(i, keep) { if (i < 0 || i >= WITNESSES.length || this.heard.has(i)) return false; this.heard.set(i, !!keep); return true; }
  get done() { return this.heard.size === WITNESSES.length; }
  get kept() { return [...this.heard].filter(([, k]) => k).map(([i]) => i); }
  /** How much of Malcolm is still Malcolm: true memories kept and false ones refused. 0..9. */
  get self() { let s = 0; for (const [i, k] of this.heard) if (k === WITNESSES[i].true) s++; return s; }
}

/** Act VII: seven intercepted transmissions. Tune the dial onto each and hold it there. */
export const TRANSMISSIONS = Object.freeze([88.3, 90.1, 93.7, 96.5, 99.9, 102.1, 105.9]); // GAME TEXT: where each sits on the dial
export class Chamber {
  constructor() { this.power = 0; this.breakers = [false, false, false]; this.decoded = 0; this.dial = 87.5; this.hold = 0; this.memories = 0; this.water = 0; this.flooding = false; this.out = false; this.drowned = false; }
  throwBreaker(i) { if (this.breakers[i]) return false; this.breakers[i] = true; this.power = this.breakers.filter(Boolean).length / 3; return true; }
  get lit() { return this.power >= 1; }
  get target() { return TRANSMISSIONS[this.decoded]; }
  /** Turn the dial by d MHz. Holding within 0.25 for 1.2 s decodes the transmission. Returns 'decoded' when one lands. */
  tune(d, dt) { if (!this.lit || this.decoded >= 7) return ''; this.dial = clamp(this.dial + d, 87.5, 108); if (Math.abs(this.dial - this.target) < 0.25) { this.hold += dt; if (this.hold >= 1.2) { this.hold = 0; this.decoded++; return 'decoded'; } } else this.hold = 0; return ''; }
  static near(dial, target) { return clamp(1 - Math.abs(dial - target) / 4, 0, 1); }
  get ready() { return this.decoded >= 7; }
  /** Groundwater rises once the seventh transmission lands: 90 seconds from the floor to the ceiling. */
  step(dt) { if (this.ready && !this.out) { this.flooding = true; this.water = Math.min(1, this.water + dt / 90); if (this.water >= 1) this.drowned = true; } }
}

/** Act VIII: the three choices, as written. Regardless of the decision, the supernatural boundaries remain unstable. */
export const CHOICES = Object.freeze(['remember', 'forget', 'cross']);
export function carry(choice, self) { return { choice: CHOICES.includes(choice) ? choice : 'remember', self: clamp(self | 0, 0, 9), at: Date.now() }; }
